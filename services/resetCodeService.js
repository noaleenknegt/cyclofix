const crypto = require("crypto");
const bcrypt = require("bcrypt");
const pool = require("../db/pool");
const { normalizeEmail } = require("./validationService");
const { BCRYPT_ROUNDS } = require("./userService");

const RESET_CODE_TTL_MINUTES = 15;
const MAX_FAILED_ATTEMPTS = 5;

function generateSixDigitCode() {
  return crypto.randomInt(0, 1_000_000).toString().padStart(6, "0");
}

function timingSafeCodeEqual(expected, provided) {
  if (typeof expected !== "string" || typeof provided !== "string") {
    return false;
  }
  const bufA = Buffer.from(expected, "utf8");
  const bufB = Buffer.from(provided, "utf8");
  if (bufA.length !== bufB.length) {
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

async function requestResetCode(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userRes = await client.query(
      `SELECT id FROM users WHERE LOWER(email) = $1`,
      [normalized]
    );

    if (userRes.rows.length > 0) {
      const userId = userRes.rows[0].id;

      await client.query(
        `UPDATE password_reset_codes
         SET invalidated_at = NOW()
         WHERE user_id = $1
           AND used_at IS NULL
           AND invalidated_at IS NULL`,
        [userId]
      );

      const code = generateSixDigitCode();
      await client.query(
        `INSERT INTO password_reset_codes (user_id, code, expires_at)
         VALUES ($1, $2, NOW() + ($3 * INTERVAL '1 minute'))`,
        [userId, code, RESET_CODE_TTL_MINUTES]
      );
    }

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function getActiveCodeForCounter(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const { rows } = await pool.query(
    `SELECT u.email, prc.code, prc.expires_at
     FROM users u
     JOIN password_reset_codes prc ON prc.user_id = u.id
     WHERE LOWER(u.email) = $1
       AND prc.used_at IS NULL
       AND prc.invalidated_at IS NULL
       AND prc.expires_at > NOW()
       AND prc.failed_attempts < $2
     ORDER BY prc.created_at DESC
     LIMIT 1`,
    [normalized, MAX_FAILED_ATTEMPTS]
  );

  if (rows.length === 0) {
    return null;
  }

  return {
    email: rows[0].email,
    code: rows[0].code,
    expiresAt: rows[0].expires_at,
  };
}

async function resetPasswordWithCode({ email, code, newPassword }) {
  const normalized = normalizeEmail(email);
  const newPasswordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const userRes = await client.query(
      `SELECT id FROM users WHERE LOWER(email) = $1`,
      [normalized]
    );

    if (userRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false };
    }

    const userId = userRes.rows[0].id;

    const codeRes = await client.query(
      `SELECT id, code, expires_at, used_at, invalidated_at, failed_attempts
       FROM password_reset_codes
       WHERE user_id = $1
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [userId]
    );

    if (codeRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { ok: false };
    }

    const activeRow = codeRes.rows[0];
    const isExpired = new Date(activeRow.expires_at) <= new Date();
    const isUsedOrInvalidated =
      activeRow.used_at !== null ||
      activeRow.invalidated_at !== null ||
      activeRow.failed_attempts >= MAX_FAILED_ATTEMPTS;

    if (isExpired || isUsedOrInvalidated) {
      await client.query("ROLLBACK");
      return { ok: false };
    }

    if (!timingSafeCodeEqual(activeRow.code, code)) {
      const nextAttempts = activeRow.failed_attempts + 1;
      const shouldInvalidate = nextAttempts >= MAX_FAILED_ATTEMPTS;
      await client.query(
        `UPDATE password_reset_codes
         SET failed_attempts = $1,
             invalidated_at = CASE WHEN $2::BOOLEAN THEN NOW() ELSE invalidated_at END
         WHERE id = $3`,
        [nextAttempts, shouldInvalidate, activeRow.id]
      );
      await client.query("COMMIT");
      return { ok: false };
    }

    await client.query(
      `UPDATE password_reset_codes SET used_at = NOW() WHERE id = $1`,
      [activeRow.id]
    );
    await client.query(
      `UPDATE users SET password_hash = $1 WHERE id = $2`,
      [newPasswordHash, userId]
    );
    await client.query(
      `DELETE FROM sessions WHERE (sess->>'userId')::INTEGER = $1`,
      [userId]
    );

    await client.query("COMMIT");
    return { ok: true };
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  RESET_CODE_TTL_MINUTES,
  MAX_FAILED_ATTEMPTS,
  requestResetCode,
  getActiveCodeForCounter,
  resetPasswordWithCode,
};
