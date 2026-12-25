import { pool } from "../config/db";

export const KILL_SWITCH_ERROR =
  "Sistem negosiasi AI sedang dijeda oleh administrator (Kill-Switch aktif).";

export async function isKillSwitchEnabled(): Promise<boolean> {
  const res = await pool.query(
    "SELECT kill_switch_enabled FROM system_settings WHERE id = 1"
  );
  return Boolean(res.rows[0]?.kill_switch_enabled);
}
