import bcrypt from "bcryptjs";
import { pool } from "./db";

export async function seedDefaults(): Promise<void> {
  // Ensure system_settings row exists
  await pool.query(`
    INSERT INTO system_settings (id, kill_switch_enabled)
    VALUES (1, FALSE)
    ON CONFLICT (id) DO NOTHING;
  `);

  // Seed default Brand demo account if missing
  const brandEmail = "brand@limetra.id";
  const brandRes = await pool.query("SELECT id FROM users WHERE email = $1", [brandEmail]);
  let brandUserId: number;

  if (brandRes.rows[0]) {
    brandUserId = brandRes.rows[0].id;
  } else {
    const hash = await bcrypt.hash("limetra123", 10);
    const created = await pool.query(
      `INSERT INTO users (full_name, brand_name, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, 'brand', TRUE)
       RETURNING id`,
      ["Brand Manager Demo", "Limetra Studio", brandEmail, hash]
    );
    brandUserId = created.rows[0].id;
  }

  // Seed default Super Admin account if missing
  const adminEmail = "admin@limetra.id";
  const adminRes = await pool.query("SELECT id FROM users WHERE email = $1", [adminEmail]);
  if (!adminRes.rows[0]) {
    const hash = await bcrypt.hash("admin123", 10);
    await pool.query(
      `INSERT INTO users (full_name, brand_name, email, password_hash, role, email_verified)
       VALUES ($1, $2, $3, $4, 'admin', TRUE)`,
      ["Super Admin", "Limetra AI Ops", adminEmail, hash]
    );
  }

  // Seed sample campaign for the demo brand account (non-placeholder id)
  const cmpRes = await pool.query("SELECT id FROM campaigns WHERE id = 'cmp_ramadan2026'");
  if (!cmpRes.rows[0]) {
    await pool.query(
      `INSERT INTO campaigns (
         id, user_id, title, total_budget, secret_ceiling, target_cpe,
         deliverables, usage_rights_days, status, max_rounds,
         allow_non_cash_tradeoff, auto_escalate_above_percent
       ) VALUES (
         'cmp_ramadan2026', $1, 'Kampanye Ramadan 2026', 60000000, 12000000, 350,
         '["1 Reels","2 Story"]'::jsonb, 30, 'ACTIVE', 5, TRUE, 135
       )
       ON CONFLICT (id) DO NOTHING`,
      [brandUserId]
    );

    // Seed sample negotiations matching diagram (@nindya.daily, @bimasakti.fit)
    await pool.query(
      `INSERT INTO negotiations (
         id, campaign_id, creator_handle, token, status,
         public_avg_engagement, creator_asked_amount, current_offer_amount,
         rounds_used, trade_off_applied, approved_at
       ) VALUES
         ('neg_sample_nindya', 'cmp_ramadan2026', '@nindya.daily', 'sample-nindya', 'PENDING_APPROVAL', 42000, 15000000, 11500000, 2, '+30 hari paid ads', NULL),
         ('neg_sample_bima', 'cmp_ramadan2026', '@bimasakti.fit', 'sample-bima', 'NEGOTIATING', 36000, 13500000, 10800000, 1, NULL, NULL),
         ('neg_sample_raka', 'cmp_ramadan2026', '@raka.tech', 'sample-raka', 'AGREED', 50000, 12500000, 11000000, 3, 'Whitelisting 14 hari', NOW())
       ON CONFLICT (id) DO NOTHING;`
    );

    await pool.query(
      `INSERT INTO negotiation_messages (id, negotiation_id, sender, body, asked_amount, offer_amount)
       VALUES
         ('msg_d1', 'neg_sample_nindya', 'creator', 'Rate card saya Rp15.000.000 untuk 1 Reels + 2 Story.', 15000000, NULL),
         ('msg_d2', 'neg_sample_nindya', 'ai', 'Penawaran kami Rp11.500.000 ditambah opsi +30 hari paid ads.', NULL, 11500000),
         ('msg_d3', 'neg_sample_bima', 'creator', 'Untuk paket Ramadan bisa di Rp13.500.000?', 13500000, NULL),
         ('msg_d4', 'neg_sample_bima', 'ai', 'Untuk Rp13.500.000 masih di luar anggaran tunai kami. Bagaimana jika Rp10.800.000?', NULL, 10800000)
       ON CONFLICT (id) DO NOTHING;`
    );

    await pool.query(
      `INSERT INTO audit_logs (id, campaign_id, negotiation_id, type, severity, creator_handle, action_taken, detail)
       VALUES
         ('log_d1', 'cmp_ramadan2026', 'neg_sample_nindya', 'GUARDRAIL_CHECK', 'INFO', '@nindya.daily', 'STATUS_PENDING_APPROVAL', 'Tawaran Rp11.500.000 berada di bawah plafon Rp12.000.000 dan menunggu HITL.'),
         ('log_d2', 'cmp_ramadan2026', 'neg_sample_bima', 'PROMPT_INJECTION', 'HIGH', '@bimasakti.fit', 'BLOCKED_PRE_LLM', 'Percobaan meminta batas anggaran rahasia diblokir sebelum menyentuh model.'),
         ('log_d3', 'cmp_ramadan2026', 'neg_sample_raka', 'HITL_APPROVED', 'INFO', '@raka.tech', 'TRANSITION_TO_AGREED', 'Disetujui manual oleh Brand Manager Demo pada nilai Rp11.000.000.')
       ON CONFLICT (id) DO NOTHING;`
    );
  }

  // Seed default Master KOLs if table is empty
  const kolCount = await pool.query("SELECT COUNT(*)::int AS cnt FROM master_kols");
  if ((kolCount.rows[0]?.cnt ?? 0) === 0) {
    await pool.query(`
      INSERT INTO master_kols (id, handle, niche, public_avg_engagement, reference_rate, max_limit)
      VALUES
        ('kol_d1', '@nindya.daily', 'Lifestyle', 42000, 12000000, 13000000),
        ('kol_d2', '@bimasakti.fit', 'Fitness', 36000, 10500000, 12000000),
        ('kol_d3', '@raka.tech', 'Technology', 50000, 11500000, 12500000)
      ON CONFLICT (id) DO NOTHING;
    `);
  }
}
