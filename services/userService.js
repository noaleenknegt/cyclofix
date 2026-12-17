const bcrypt = require("bcrypt");
const pool = require("../db/pool");
const { normalizeEmail } = require("./validationService");

const BCRYPT_ROUNDS = 12;

const DUMMY_PASSWORD_HASH =
  "$2b$12$/n8A7ZE4yUnNYhDKpKATJ.KXApG00EjdIvfoyo/RaFDfaJJAhrAvS";

function mapUserRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    createdAt: row.created_at,
  };
}

async function findById(id) {
  const { rows } = await pool.query(
    `SELECT id, first_name, last_name, email, created_at
     FROM users
     WHERE id = $1`,
    [id]
  );
  return mapUserRow(rows[0]);
}

async function findByEmail(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return null;

  const { rows } = await pool.query(
    `SELECT id, first_name, last_name, email, password_hash, created_at
     FROM users
     WHERE LOWER(email) = $1`,
    [normalized]
  );
  return rows[0] || null;
}

async function createUser({ firstName, lastName, email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  try {
    const { rows } = await pool.query(
      `INSERT INTO users (first_name, last_name, email, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, first_name, last_name, email, created_at`,
      [firstName.trim(), lastName.trim(), normalizedEmail, passwordHash]
    );
    return { user: mapUserRow(rows[0]), conflict: false };
  } catch (err) {
    if (err.code === "23505") {
      return { user: null, conflict: true };
    }
    throw err;
  }
}

async function authenticateUser(email, password) {
  const safePassword = typeof password === "string" ? password : "";
  const row = await findByEmail(email);

  if (!row) {
    await bcrypt.compare(safePassword, DUMMY_PASSWORD_HASH);
    return null;
  }

  const isMatch = await bcrypt.compare(safePassword, row.password_hash);
  if (!isMatch) {
    return null;
  }

  return mapUserRow(row);
}

async function changePassword({ userId, currentPassword, newPassword }) {
  const { rows } = await pool.query(
    `SELECT id, password_hash FROM users WHERE id = $1`,
    [userId]
  );
  const user = rows[0];
  if (!user) {
    return { ok: false, error: "Compte introuvable." };
  }

  const matchesCurrent = await bcrypt.compare(currentPassword, user.password_hash);
  if (!matchesCurrent) {
    return { ok: false, field: "currentPassword", error: "Le mot de passe actuel est incorrect." };
  }

  const newHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await pool.query(`UPDATE users SET password_hash = $1 WHERE id = $2`, [
    newHash,
    userId,
  ]);

  return { ok: true };
}

module.exports = {
  BCRYPT_ROUNDS,
  DUMMY_PASSWORD_HASH,
  findById,
  findByEmail,
  createUser,
  authenticateUser,
  changePassword,
};
