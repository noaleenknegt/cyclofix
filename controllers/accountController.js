const userService = require("../services/userService");
const sessionService = require("../services/sessionService");
const { validatePasswordChange } = require("../services/validationService");
const { setNoStoreHeaders } = require("../middleware/authMiddleware");

const ACCOUNT_NOTICES = {
  password_changed:
    "Votre mot de passe a été modifié. Vos connexions sur d'autres appareils ont été fermées.",
};

function formatDateFr(dateValue) {
  const date = new Date(dateValue);
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

function showAccount(req, res) {
  setNoStoreHeaders(res);
  const noticeKey = typeof req.query.notice === "string" ? req.query.notice : "";
  const noticeMessage = ACCOUNT_NOTICES[noticeKey] || null;

  return res.render("compte", {
    pageTitle: "Mon espace client — Cyclo'Fix",
    user: req.user,
    formattedCreatedAt: formatDateFr(req.user.createdAt),
    notice: noticeMessage,
  });
}

function showChangePassword(req, res) {
  setNoStoreHeaders(res);
  return res.render("changer-mot-de-passe", {
    pageTitle: "Changer mon mot de passe — Cyclo'Fix",
    errors: {},
    globalError: null,
  });
}

async function handleChangePassword(req, res, next) {
  setNoStoreHeaders(res);
  try {
    const { currentPassword, newPassword, confirmPassword } = req.body || {};
    const validation = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword,
    });

    if (!validation.valid) {
      return res.status(400).render("changer-mot-de-passe", {
        pageTitle: "Changer mon mot de passe — Cyclo'Fix",
        errors: validation.errors,
        globalError: "Veuillez corriger les erreurs indiquées ci-dessous.",
      });
    }

    const result = await userService.changePassword({
      userId: req.user.id,
      currentPassword,
      newPassword,
    });

    if (!result.ok) {
      const fieldErrors = result.field ? { [result.field]: result.error } : {};
      return res.status(400).render("changer-mot-de-passe", {
        pageTitle: "Changer mon mot de passe — Cyclo'Fix",
        errors: fieldErrors,
        globalError: result.error,
      });
    }

    await sessionService.startAuthenticatedSession(req, req.user.id);
    await sessionService.closeOtherUserSessions(req.user.id, req.sessionID);

    return res.redirect("/compte?notice=password_changed");
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  showAccount,
  showChangePassword,
  handleChangePassword,
};
