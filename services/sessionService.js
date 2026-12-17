const pool = require("../db/pool");

function regenerateSession(req) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function saveSession(req) {
  return new Promise((resolve, reject) => {
    req.session.save((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

function destroySession(req) {
  return new Promise((resolve, reject) => {
    if (!req.session) return resolve();
    req.session.destroy((err) => {
      if (err) return reject(err);
      resolve();
    });
  });
}

async function startAuthenticatedSession(req, userId) {
  await regenerateSession(req);
  req.session.userId = userId;
  await saveSession(req);
}

async function closeOtherUserSessions(userId, currentSid) {
  await pool.query(
    `DELETE FROM sessions
     WHERE (sess->>'userId')::INTEGER = $1
       AND sid <> $2`,
    [userId, currentSid]
  );
}

async function closeAllUserSessions(userId) {
  await pool.query(
    `DELETE FROM sessions
     WHERE (sess->>'userId')::INTEGER = $1`,
    [userId]
  );
}

module.exports = {
  regenerateSession,
  saveSession,
  destroySession,
  startAuthenticatedSession,
  closeOtherUserSessions,
  closeAllUserSessions,
};
