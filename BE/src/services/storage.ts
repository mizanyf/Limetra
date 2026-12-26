import fs from "fs/promises";
import path from "path";

export interface StorageProvider {
  save(key: string, data: Buffer): Promise<string>;
  read(key: string): Promise<Buffer | null>;
  remove(key: string): Promise<void>;
}

function getLocalUploadRoot(): string {
  if (process.env.UPLOAD_DIR) {
    return path.resolve(process.env.UPLOAD_DIR);
  }
  // Works both from src/services and dist/services
  return path.resolve(__dirname, "../../uploads");
}

function resolveSafePath(rootDir: string, key: string): string {
  const cleaned = key.replace(/\\/g, "/").replace(/^\/+/, "");
  const resolved = path.resolve(rootDir, cleaned);
  if (!resolved.startsWith(rootDir + path.sep)) {
    throw new Error("Invalid storage key path.");
  }
  return resolved;
}

class LocalStorageProvider implements StorageProvider {
  private rootDir = getLocalUploadRoot();

  async save(key: string, data: Buffer): Promise<string> {
    const filePath = resolveSafePath(this.rootDir, key);
    await fs.mkdir(path.dirname(filePath), { recursive: true });
    await fs.writeFile(filePath, data);
    return key;
  }

  async read(key: string): Promise<Buffer | null> {
    try {
      const filePath = resolveSafePath(this.rootDir, key);
      return await fs.readFile(filePath);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code === "ENOENT") return null;
      throw err;
    }
  }

  async remove(key: string): Promise<void> {
    try {
      const filePath = resolveSafePath(this.rootDir, key);
      await fs.unlink(filePath);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (code !== "ENOENT") {
        console.error("LocalStorageProvider.remove error:", err);
      }
    }
  }
}

// Abstraction point: swap to S3/R2 provider later without changing route handlers
export const storage: StorageProvider = new LocalStorageProvider();
