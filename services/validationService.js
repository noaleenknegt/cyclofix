const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SIX_DIGITS_REGEX = /^[0-9]{6}$/;
const MAX_BCRYPT_BYTES = 72;

function normalizeEmail(email) {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

function isValidEmail(email) {
  const normalized = normalizeEmail(email);
  return normalized.length > 0 && normalized.length <= 255 && EMAIL_REGEX.test(normalized);
}

function validatePasswordRules(password) {
  if (typeof password !== "string" || password.length === 0) {
    return {
      valid: false,
      message: "Le mot de passe est obligatoire.",
    };
  }
  if (password.length < 10 || !/\d/.test(password)) {
    return {
      valid: false,
      message: "Le mot de passe doit contenir au moins 10 caractères, dont au moins un chiffre.",
    };
  }
  if (Buffer.byteLength(password, "utf8") > MAX_BCRYPT_BYTES) {
    return {
      valid: false,
      message: "Le mot de passe ne doit pas dépasser 72 caractères.",
    };
  }
  return { valid: true };
}

function validateRegistration({ firstName, lastName, email, password, confirmPassword }) {
  const cleanFirstName = typeof firstName === "string" ? firstName.trim() : "";
  const cleanLastName = typeof lastName === "string" ? lastName.trim() : "";
  const rawEmail = typeof email === "string" ? email.trim() : "";
  const normalizedEmail = normalizeEmail(email);

  const errors = {};

  if (!cleanFirstName) {
    errors.firstName = "Le prénom est obligatoire.";
  } else if (cleanFirstName.length > 100) {
    errors.firstName = "Le prénom ne doit pas dépasser 100 caractères.";
  }

  if (!cleanLastName) {
    errors.lastName = "Le nom est obligatoire.";
  } else if (cleanLastName.length > 100) {
    errors.lastName = "Le nom ne doit pas dépasser 100 caractères.";
  }

  if (!rawEmail) {
    errors.email = "L'adresse email est obligatoire.";
  } else if (!isValidEmail(normalizedEmail)) {
    errors.email = "Veuillez saisir une adresse email valide.";
  }

  const pwdCheck = validatePasswordRules(password);
  if (!pwdCheck.valid) {
    errors.password = pwdCheck.message;
  }

  if (typeof confirmPassword !== "string" || confirmPassword.length === 0) {
    errors.confirmPassword = "Veuillez confirmer votre mot de passe.";
  } else if (password !== confirmPassword) {
    errors.confirmPassword = "Les deux mots de passe ne correspondent pas.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      firstName: cleanFirstName,
      lastName: cleanLastName,
      email: rawEmail,
      normalizedEmail,
    },
  };
}

function validatePasswordChange({ currentPassword, newPassword, confirmPassword }) {
  const errors = {};

  if (typeof currentPassword !== "string" || currentPassword.length === 0) {
    errors.currentPassword = "Le mot de passe actuel est obligatoire.";
  }

  const pwdCheck = validatePasswordRules(newPassword);
  if (!pwdCheck.valid) {
    errors.newPassword = pwdCheck.message;
  }

  if (typeof confirmPassword !== "string" || confirmPassword.length === 0) {
    errors.confirmPassword = "Veuillez confirmer le nouveau mot de passe.";
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Les deux nouveaux mots de passe ne correspondent pas.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

function validatePasswordReset({ email, code, newPassword, confirmPassword }) {
  const rawEmail = typeof email === "string" ? email.trim() : "";
  const normalizedEmail = normalizeEmail(email);
  const cleanCode = typeof code === "string" ? code.trim() : "";
  const errors = {};

  if (!rawEmail || !isValidEmail(normalizedEmail)) {
    errors.email = "Veuillez saisir une adresse email valide.";
  }

  if (!SIX_DIGITS_REGEX.test(cleanCode)) {
    errors.code = "Le code doit être composé de 6 chiffres.";
  }

  const pwdCheck = validatePasswordRules(newPassword);
  if (!pwdCheck.valid) {
    errors.newPassword = pwdCheck.message;
  }

  if (typeof confirmPassword !== "string" || confirmPassword.length === 0) {
    errors.confirmPassword = "Veuillez confirmer le nouveau mot de passe.";
  } else if (newPassword !== confirmPassword) {
    errors.confirmPassword = "Les deux nouveaux mots de passe ne correspondent pas.";
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    values: {
      email: rawEmail,
      normalizedEmail,
      code: cleanCode,
    },
  };
}

function sanitizeRedirectPath(redirectPath) {
  if (typeof redirectPath !== "string") return "/compte";
  const trimmed = redirectPath.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.startsWith("/connexion") ||
    trimmed.startsWith("/inscription") ||
    trimmed.startsWith("/deconnexion")
  ) {
    return "/compte";
  }
  return trimmed;
}

module.exports = {
  normalizeEmail,
  isValidEmail,
  validatePasswordRules,
  validateRegistration,
  validatePasswordChange,
  validatePasswordReset,
  sanitizeRedirectPath,
};
