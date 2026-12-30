import { Pool } from "pg";
import dotenv from "dotenv";

dotenv.config();

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured in BE/.env");
}

const requiresSsl =
  /sslmode=require/i.test(databaseUrl) ||
  process.env.PGSSLMODE === "require";

export const pool = new Pool({
  connectionString: databaseUrl,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  ...(requiresSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});

pool.on("error", (err) => {
  console.error("[Limetra DB] Unexpected idle PostgreSQL client error:", err.message);
});

export async function initDatabase(): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name VARCHAR(120) NOT NULL,
      brand_name VARCHAR(160) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      auth_provider VARCHAR(32) NOT NULL DEFAULT 'local',
      role VARCHAR(32) NOT NULL DEFAULT 'brand',
      email_verified BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT FALSE;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(32) NOT NULL DEFAULT 'local';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_key TEXT;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_updated_at TIMESTAMPTZ;
    UPDATE users SET auth_provider = 'google' WHERE password_hash = '' AND auth_provider = 'local';

    CREATE TABLE IF NOT EXISTS system_settings (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      kill_switch_enabled BOOLEAN NOT NULL DEFAULT FALSE,
      kill_switch_reason TEXT,
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    INSERT INTO system_settings (id, kill_switch_enabled)
    VALUES (1, FALSE)
    ON CONFLICT (id) DO NOTHING;

    CREATE TABLE IF NOT EXISTS campaigns (
      id VARCHAR(40) PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL,
      total_budget BIGINT NOT NULL CHECK (total_budget > 0),
      secret_ceiling BIGINT NOT NULL CHECK (secret_ceiling > 0),
      target_cpe INTEGER NOT NULL CHECK (target_cpe > 0),
      deliverables JSONB NOT NULL DEFAULT '[]'::jsonb,
      usage_rights_days INTEGER NOT NULL DEFAULT 30,
      status VARCHAR(32) NOT NULL DEFAULT 'ACTIVE',
      max_rounds INTEGER NOT NULL DEFAULT 5,
      allow_non_cash_tradeoff BOOLEAN NOT NULL DEFAULT TRUE,
      trade_off_rules JSONB NOT NULL DEFAULT '[{"id":"to_1","label":"+30 hari paid ads","description":"Perpanjang izin iklan berbayar 30 hari dengan kompensasi non-tunai.","cashAdjustment":0,"enabled":true}]'::jsonb,
      auto_escalate_above_percent INTEGER NOT NULL DEFAULT 135,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS campaign_team_members (
      id VARCHAR(40) PRIMARY KEY,
      campaign_id VARCHAR(40) NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role_title VARCHAR(120) NOT NULL,
      scope TEXT NOT NULL,
      access_level VARCHAR(32) NOT NULL DEFAULT 'Editor',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS platform_scope VARCHAR(100) NOT NULL DEFAULT 'TikTok & Instagram';
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS publish_window VARCHAR(100) NOT NULL DEFAULT '14 Hari pasca-approval';
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS notify_hitl BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS notify_escalation BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS auto_pdf_draft BOOLEAN NOT NULL DEFAULT TRUE;
    ALTER TABLE campaigns ADD COLUMN IF NOT EXISTS manual_takeover_active BOOLEAN NOT NULL DEFAULT FALSE;

    CREATE TABLE IF NOT EXISTS negotiations (
      id VARCHAR(40) PRIMARY KEY,
      campaign_id VARCHAR(40) NOT NULL REFERENCES campaigns(id) ON DELETE CASCADE,
      creator_handle VARCHAR(120) NOT NULL,
      token VARCHAR(96) NOT NULL UNIQUE,
      status VARCHAR(32) NOT NULL DEFAULT 'INVITED',
      public_avg_engagement INTEGER NOT NULL DEFAULT 10000,
      creator_asked_amount BIGINT NOT NULL DEFAULT 0,
      current_offer_amount BIGINT NOT NULL DEFAULT 0,
      rounds_used INTEGER NOT NULL DEFAULT 0,
      trade_off_applied TEXT,
      approval_note TEXT,
      approved_at TIMESTAMPTZ,
      reject_reason TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS deliverables JSONB NOT NULL DEFAULT '[]'::jsonb;
    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS brief TEXT;
    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS contract_source VARCHAR(16) NOT NULL DEFAULT 'AUTO';
    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS custom_contract_key TEXT;
    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS custom_contract_filename VARCHAR(255);
    ALTER TABLE negotiations ADD COLUMN IF NOT EXISTS custom_contract_uploaded_at TIMESTAMPTZ;
    CREATE UNIQUE INDEX IF NOT EXISTS negotiations_campaign_creator_handle_lower_key
      ON negotiations (campaign_id, LOWER(creator_handle));

    CREATE TABLE IF NOT EXISTS negotiation_messages (
      id VARCHAR(40) PRIMARY KEY,
      negotiation_id VARCHAR(40) NOT NULL REFERENCES negotiations(id) ON DELETE CASCADE,
      sender VARCHAR(24) NOT NULL,
      body TEXT NOT NULL,
      asked_amount BIGINT,
      offer_amount BIGINT,
      blocked BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id VARCHAR(40) PRIMARY KEY,
      campaign_id VARCHAR(40) REFERENCES campaigns(id) ON DELETE SET NULL,
      negotiation_id VARCHAR(40) REFERENCES negotiations(id) ON DELETE SET NULL,
      type VARCHAR(64) NOT NULL,
      severity VARCHAR(24) NOT NULL DEFAULT 'INFO',
      creator_handle VARCHAR(120),
      action_taken VARCHAR(64) NOT NULL,
      detail TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS master_kols (
      id VARCHAR(40) PRIMARY KEY,
      handle VARCHAR(120) NOT NULL UNIQUE,
      niche VARCHAR(80) NOT NULL,
      public_avg_engagement INTEGER NOT NULL CHECK (public_avg_engagement >= 0),
      reference_rate BIGINT NOT NULL CHECK (reference_rate > 0),
      max_limit BIGINT NOT NULL CHECK (max_limit > 0),
      calibration_status VARCHAR(24) NOT NULL DEFAULT 'TERKALIBRASI',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE master_kols ADD COLUMN IF NOT EXISTS calibration_status VARCHAR(24) NOT NULL DEFAULT 'TERKALIBRASI';

    CREATE TABLE IF NOT EXISTS password_reset_codes (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email VARCHAR(255) NOT NULL,
      code VARCHAR(6) NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN NOT NULL DEFAULT FALSE,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE password_reset_codes ADD COLUMN IF NOT EXISTS failed_attempts INTEGER NOT NULL DEFAULT 0;

    CREATE TABLE IF NOT EXISTS email_verification_tokens (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      email VARCHAR(255) NOT NULL,
      token VARCHAR(96) NOT NULL UNIQUE,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id VARCHAR(40) PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title VARCHAR(180) NOT NULL,
      message TEXT NOT NULL,
      type VARCHAR(32) NOT NULL DEFAULT 'INFO',
      link TEXT,
      is_read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}
