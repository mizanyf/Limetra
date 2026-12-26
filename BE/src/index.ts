import cors from "cors";
import dotenv from "dotenv";
import express, { Request, Response } from "express";
import { initDatabase, pool } from "./config/db";
import { seedDefaults } from "./config/seed";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler";
import adminRouter from "./routes/admin";
import authRouter from "./routes/auth";
import campaignsRouter from "./routes/campaigns";
import negotiateRouter from "./routes/negotiate";
import negotiationsRouter from "./routes/negotiations";
import notificationsRouter from "./routes/notifications";

dotenv.config();

const app = express();
app.set("trust proxy", 1);
const port = Number(process.env.PORT) || 4000;
const frontendOrigins = (process.env.FRONTEND_URL || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

if (process.env.NODE_ENV === "production" && frontendOrigins.length === 0) {
  throw new Error(
    "FRONTEND_URL harus diisi pada BE/.env saat NODE_ENV=production (hindari fallback localhost)."
  );
}
if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is not configured in BE/.env");
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || frontendOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      const corsErr = new Error("Origin tidak diizinkan oleh CORS.") as Error & { status?: number };
      corsErr.status = 403;
      callback(corsErr);
    },
    credentials: true,
  })
);
app.use(express.json());

app.get("/api/health", async (_req: Request, res: Response) => {
  try {
    await pool.query("SELECT 1");
    res.status(200).json({
      status: "ok",
      service: "limetra-backend",
      database: "connected",
      timestamp: new Date().toISOString(),
    });
  } catch {
    res.status(503).json({
      status: "error",
      service: "limetra-backend",
      database: "disconnected",
      timestamp: new Date().toISOString(),
    });
  }
});

app.use("/api/auth", authRouter);
app.use("/api/negotiate", negotiateRouter);
app.use("/api/campaigns", campaignsRouter);
app.use("/api/negotiations", negotiationsRouter);
app.use("/api/notifications", notificationsRouter);
app.use("/api/admin", adminRouter);

// Global JSON 404 & Error middleware
app.use(notFoundHandler);
app.use(errorHandler);

async function start() {
  try {
    await initDatabase();
    const seedDemo = process.env.SEED_DEMO_DATA === "true" || (process.env.SEED_DEMO_DATA === undefined && process.env.NODE_ENV !== "production");
    if (seedDemo) {
      await seedDefaults();
    }
    app.listen(port, () => {
      console.log(`Limetra backend running on http://localhost:${port}`);
    });
  } catch (err) {
    console.error("Failed to start backend:", err);
    process.exit(1);
  }
}

start();
