const crypto = require("crypto");
const userService = require("../services/userService");

const SESSION_COOKIE_NAME = "cyclofix.sid";

function setNoStoreHeaders(res) {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
}

async function attachCurrentUser(req, res, next) {
  res.locals.currentUser = null;
  res.locals.currentPath = req.path;

  if (!req.session || !req.session.userId) {
    return next();
  }

  try {
    const user = await userService.findById(req.session.userId);
    if (!user) {
      delete req.session.userId;
      return next();
    }

    req.user = user;
    res.locals.currentUser = user;
    setNoStoreHeaders(res);
    return next();
  } catch (err) {
    return next(err);
  }
}

function requireAuth(req, res, next) {
  setNoStoreHeaders(res);

  if (req.user) {
    return next();
  }

  if (req.method === "GET" && req.originalUrl && req.originalUrl !== "/compte") {
    const target = encodeURIComponent(req.originalUrl);
    return res.redirect(`/connexion?redirect=${target}`);
  }

  return res.redirect("/connexion");
}

function redirectIfAuthenticated(req, res, next) {
  if (req.user) {
    return res.redirect("/compte");
  }
  return next();
}

function verifySameOrigin(req, res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return next();
  }

  const origin = req.get("origin");
  const host = req.get("host");

  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).send("Requête cross-origin refusée.");
      }
    } catch {
      return res.status(403).send("En-tête Origin invalide.");
    }
  }

  return next();
}

function requireCounterKey(req, res, next) {
  setNoStoreHeaders(res);

  const expectedKey = process.env.CLE_COMPTOIR;
  if (!expectedKey) {
    return res.status(500).json({
      error: "La clé du comptoir n'est pas configurée sur le serveur.",
    });
  }

  const providedKey = req.get("x-counter-key") || "";
  const expectedBuf = Buffer.from(expectedKey, "utf8");
  const providedBuf = Buffer.from(providedKey, "utf8");

  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return res.status(401).json({
      error: "Clé du comptoir invalide ou manquante.",
    });
  }

  return next();
}

module.exports = {
  SESSION_COOKIE_NAME,
  setNoStoreHeaders,
  attachCurrentUser,
  requireAuth,
  redirectIfAuthenticated,
  verifySameOrigin,
  requireCounterKey,
};
