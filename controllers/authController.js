const userService = require("../services/userService");
const sessionService = require("../services/sessionService");
const resetCodeService = require("../services/resetCodeService");
const {
  isValidEmail,
  validateRegistration,
  validatePasswordReset,
  sanitizeRedirectPath,
} = require("../services/validationService");
const {
  SESSION_COOKIE_NAME,
  setNoStoreHeaders,
} = require("../middleware/authMiddleware");

const LOGIN_NOTICES = {
  logged_out: "Vous êtes déconnecté",
  password_reset: "Mot de passe changé, connectez-vous.",
};

const RESET_NOTICES = {
  code_requested:
    "Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00.",
};

function showHome(req, res) {
  return res.render("accueil", {
    pageTitle: "Accueil — Cyclo'Fix",
  });
}

function showRegister(req, res) {
  setNoStoreHeaders(res);
  return res.render("inscription", {
    pageTitle: "Créer un compte — Cyclo'Fix",
    errors: {},
    globalError: null,
    values: { firstName: "", lastName: "", email: "" },
  });
}

async function handleRegister(req, res, next) {
  setNoStoreHeaders(res);
  try {
    const { firstName, lastName, email, password, confirmPassword } = req.body || {};
    const validation = validateRegistration({
      firstName,
      lastName,
      email,
      password,
      confirmPassword,
    });

    if (!validation.valid) {
      return res.status(400).render("inscription", {
        pageTitle: "Créer un compte — Cyclo'Fix",
        errors: validation.errors,
        globalError: "Veuillez corriger les erreurs indiquées ci-dessous.",
        values: {
          firstName: validation.values.firstName,
          lastName: validation.values.lastName,
          email: validation.values.email,
        },
      });
    }

    const { user, conflict } = await userService.createUser({
      firstName: validation.values.firstName,
      lastName: validation.values.lastName,
      email: validation.values.normalizedEmail,
      password,
    });

    if (conflict) {
      return res.status(409).render("inscription", {
        pageTitle: "Créer un compte — Cyclo'Fix",
        errors: {
          email: "Un compte existe déjà avec cet email.",
        },
        globalError: "Un compte existe déjà avec cet email.",
        values: {
          firstName: validation.values.firstName,
          lastName: validation.values.lastName,
          email: validation.values.email,
        },
      });
    }

    await sessionService.startAuthenticatedSession(req, user.id);
    return res.redirect("/compte");
  } catch (err) {
    return next(err);
  }
}

function showLogin(req, res) {
  setNoStoreHeaders(res);
  const noticeKey = typeof req.query.notice === "string" ? req.query.notice : "";
  const noticeMessage = LOGIN_NOTICES[noticeKey] || null;
  const redirect = sanitizeRedirectPath(req.query.redirect);

  return res.render("connexion", {
    pageTitle: "Se connecter — Cyclo'Fix",
    error: null,
    notice: noticeMessage,
    values: { email: "" },
    redirect,
  });
}

async function handleLogin(req, res, next) {
  setNoStoreHeaders(res);
  try {
    const { email, password, redirect } = req.body || {};
    const rawEmail = typeof email === "string" ? email.trim() : "";
    const targetPath = sanitizeRedirectPath(redirect);

    const user = await userService.authenticateUser(rawEmail, password);
    if (!user) {
      return res.status(401).render("connexion", {
        pageTitle: "Se connecter — Cyclo'Fix",
        error: "Email ou mot de passe incorrect.",
        notice: null,
        values: { email: rawEmail },
        redirect: targetPath,
      });
    }

    await sessionService.startAuthenticatedSession(req, user.id);
    return res.redirect(targetPath);
  } catch (err) {
    return next(err);
  }
}

async function handleLogout(req, res, next) {
  setNoStoreHeaders(res);
  try {
    await sessionService.destroySession(req);
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });
    return res.redirect("/connexion?notice=logged_out");
  } catch (err) {
    return next(err);
  }
}

function showForgotPassword(req, res) {
  setNoStoreHeaders(res);
  return res.render("mot-de-passe-oublie", {
    pageTitle: "Mot de passe oublié — Cyclo'Fix",
    error: null,
    values: { email: "" },
  });
}

async function handleForgotPassword(req, res, next) {
  setNoStoreHeaders(res);
  try {
    const rawEmail =
      req.body && typeof req.body.email === "string" ? req.body.email.trim() : "";

    if (!rawEmail || !isValidEmail(rawEmail)) {
      return res.status(400).render("mot-de-passe-oublie", {
        pageTitle: "Mot de passe oublié — Cyclo'Fix",
        error: "Veuillez saisir une adresse email valide.",
        values: { email: rawEmail },
      });
    }

    await resetCodeService.requestResetCode(rawEmail);

    const params = new URLSearchParams({
      email: rawEmail,
      notice: "code_requested",
    });
    return res.redirect(`/mot-de-passe-oublie/reinitialiser?${params.toString()}`);
  } catch (err) {
    return next(err);
  }
}

function showResetPassword(req, res) {
  setNoStoreHeaders(res);
  const rawEmail = typeof req.query.email === "string" ? req.query.email.trim() : "";
  const noticeKey = typeof req.query.notice === "string" ? req.query.notice : "";
  const noticeMessage = RESET_NOTICES[noticeKey] || null;

  return res.render("reinitialiser-mot-de-passe", {
    pageTitle: "Entrer mon code — Cyclo'Fix",
    notice: noticeMessage,
    globalError: null,
    errors: {},
    values: { email: rawEmail, code: "" },
  });
}

async function handleResetPassword(req, res, next) {
  setNoStoreHeaders(res);
  try {
    const { email, code, newPassword, confirmPassword } = req.body || {};
    const validation = validatePasswordReset({
      email,
      code,
      newPassword,
      confirmPassword,
    });

    if (!validation.valid) {
      return res.status(400).render("reinitialiser-mot-de-passe", {
        pageTitle: "Entrer mon code — Cyclo'Fix",
        notice: null,
        globalError: "Veuillez vérifier les informations saisies.",
        errors: validation.errors,
        values: {
          email: validation.values.email,
          code: validation.values.code,
        },
      });
    }

    const result = await resetCodeService.resetPasswordWithCode({
      email: validation.values.normalizedEmail,
      code: validation.values.code,
      newPassword,
    });

    if (!result.ok) {
      return res.status(400).render("reinitialiser-mot-de-passe", {
        pageTitle: "Entrer mon code — Cyclo'Fix",
        notice: null,
        globalError: "Le code saisi est invalide.",
        errors: {
          code: "Code refusé. Vérifiez votre saisie ou demandez un nouveau code.",
        },
        values: {
          email: validation.values.email,
          code: "",
        },
      });
    }

    await sessionService.destroySession(req);
    res.clearCookie(SESSION_COOKIE_NAME, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
    });

    return res.redirect("/connexion?notice=password_reset");
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  showHome,
  showRegister,
  handleRegister,
  showLogin,
  handleLogin,
  handleLogout,
  showForgotPassword,
  handleForgotPassword,
  showResetPassword,
  handleResetPassword,
};
