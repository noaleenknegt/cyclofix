const swaggerSpec = {
  openapi: "3.0.3",
  info: {
    title: "Cyclo'Fix — Documentation des routes & Outil du comptoir",
    version: "1.0.0",
    description: [
      "Documentation complète de toutes les adresses du serveur Cyclo'Fix qui reçoivent ou renvoient des données, y compris **l'outil du comptoir pour Karim**.",
      "",
      "### Mode d'emploi rapide pour Karim (mot de passe oublié d'un client)",
      "1. Cliquez sur le bouton **Authorize** à droite et saisissez la **clé du comptoir** (`CLE_COMPTOIR` définie dans la configuration `.env` du serveur).",
      "2. Ouvrez la route **`GET /api/comptoir/code-reinitialisation`** ci-dessous et cliquez sur **Try it out**.",
      "3. Saisissez l'adresse email du client qui appelle et cliquez sur **Execute**.",
      "4. Lisez au client son code à 6 chiffres (`code`) ainsi que son heure limite de validité (`expiresAtLocal`).",
    ].join("\n"),
  },
  tags: [
    {
      name: "Comptoir (Outil de Karim)",
      description:
        "Consultation sécurisée du code temporaire à 6 chiffres lorsqu'un client appelle l'atelier.",
    },
    {
      name: "Comptes & Authentification",
      description:
        "Pages et formulaires d'accueil, d'inscription, de connexion et de déconnexion.",
    },
    {
      name: "Espace client",
      description:
        "Consultation du profil client et modification du mot de passe (session requise).",
    },
    {
      name: "Mot de passe oublié",
      description:
        "Demande d'un code temporaire à 6 chiffres (valable 15 minutes, usage unique) et réinitialisation du mot de passe.",
    },
  ],
  components: {
    securitySchemes: {
      CounterApiKey: {
        type: "apiKey",
        in: "header",
        name: "X-Counter-Key",
        description:
          "Clé secrète du comptoir configurée dans la variable d'environnement CLE_COMPTOIR.",
      },
      SessionCookie: {
        type: "apiKey",
        in: "cookie",
        name: "cyclofix.sid",
        description:
          "Cookie de session HTTPOnly créé lors de la connexion ou de l'inscription (valable 2 heures).",
      },
    },
    schemas: {
      CounterResetCodeResponse: {
        type: "object",
        required: ["email", "code", "expiresAt", "expiresAtLocal"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "paul.martin@exemple.fr",
          },
          code: {
            type: "string",
            pattern: "^[0-9]{6}$",
            example: "482910",
            description: "Code à 6 chiffres à lire au client par téléphone.",
          },
          expiresAt: {
            type: "string",
            format: "date-time",
            example: "2026-12-16T14:15:00.000Z",
            description: "Date et heure de fin de validité au format ISO 8601 (UTC).",
          },
          expiresAtLocal: {
            type: "string",
            example: "16/12/2026 15:15:00",
            description: "Date et heure de fin de validité formatées (heure de Belfort / Paris).",
          },
        },
      },
      ErrorJson: {
        type: "object",
        required: ["error"],
        properties: {
          error: {
            type: "string",
            example: "Clé du comptoir invalide ou manquante.",
          },
        },
      },
      RegisterInput: {
        type: "object",
        required: ["firstName", "lastName", "email", "password", "confirmPassword"],
        properties: {
          firstName: {
            type: "string",
            maxLength: 100,
            example: "Julie",
            description: "Prénom du client (obligatoire).",
          },
          lastName: {
            type: "string",
            maxLength: 100,
            example: "Bernard",
            description: "Nom du client (obligatoire).",
          },
          email: {
            type: "string",
            format: "email",
            maxLength: 255,
            example: "julie.bernard@exemple.fr",
            description: "Adresse email du client (insensible à la casse, unique).",
          },
          password: {
            type: "string",
            minLength: 10,
            example: "MonVelo2026",
            description: "Mot de passe : au moins 10 caractères, dont au moins un chiffre.",
          },
          confirmPassword: {
            type: "string",
            minLength: 10,
            example: "MonVelo2026",
            description: "Confirmation identique au mot de passe.",
          },
        },
      },
      LoginInput: {
        type: "object",
        required: ["email", "password"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "paul.martin@exemple.fr",
          },
          password: {
            type: "string",
            example: "VeloBelfort90",
          },
          redirect: {
            type: "string",
            example: "/compte",
            description: "Chemin interne optionnel vers lequel rediriger après connexion.",
          },
        },
      },
      ChangePasswordInput: {
        type: "object",
        required: ["currentPassword", "newPassword", "confirmPassword"],
        properties: {
          currentPassword: {
            type: "string",
            example: "VeloBelfort90",
            description: "Mot de passe actuel du client.",
          },
          newPassword: {
            type: "string",
            minLength: 10,
            example: "NouveauVelo90",
            description: "Nouveau mot de passe (au moins 10 caractères dont au moins un chiffre).",
          },
          confirmPassword: {
            type: "string",
            minLength: 10,
            example: "NouveauVelo90",
            description: "Confirmation du nouveau mot de passe.",
          },
        },
      },
      ForgotPasswordInput: {
        type: "object",
        required: ["email"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "paul.martin@exemple.fr",
          },
        },
      },
      ResetPasswordInput: {
        type: "object",
        required: ["email", "code", "newPassword", "confirmPassword"],
        properties: {
          email: {
            type: "string",
            format: "email",
            example: "paul.martin@exemple.fr",
          },
          code: {
            type: "string",
            pattern: "^[0-9]{6}$",
            example: "482910",
            description: "Code temporaire à 6 chiffres communiqué par Karim.",
          },
          newPassword: {
            type: "string",
            minLength: 10,
            example: "NouveauVelo90",
            description: "Nouveau mot de passe (au moins 10 caractères dont au moins un chiffre).",
          },
          confirmPassword: {
            type: "string",
            minLength: 10,
            example: "NouveauVelo90",
            description: "Confirmation du nouveau mot de passe.",
          },
        },
      },
    },
  },
  paths: {
    "/api/comptoir/code-reinitialisation": {
      get: {
        tags: ["Comptoir (Outil de Karim)"],
        summary: "Récupérer le code à 6 chiffres actif d'un client et son heure de fin",
        description:
          "Permet à Karim, muni de la clé du comptoir (`X-Counter-Key`), d'obtenir le code temporaire actif (non expiré et non utilisé) associé à l'email d'un client ainsi que son heure de fin de validité.",
        security: [{ CounterApiKey: [] }],
        parameters: [
          {
            name: "email",
            in: "query",
            required: true,
            description: "Adresse email du client (insensible à la casse).",
            schema: {
              type: "string",
              format: "email",
              example: "paul.martin@exemple.fr",
            },
          },
        ],
        responses: {
          200: {
            description: "Code actif trouvé pour ce client.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/CounterResetCodeResponse" },
              },
            },
          },
          400: {
            description: "Paramètre email manquant ou mal formé.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorJson" },
              },
            },
          },
          401: {
            description: "Clé du comptoir manquante ou invalide.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorJson" },
              },
            },
          },
          404: {
            description: "Aucun code de réinitialisation actif pour cet email.",
            content: {
              "application/json": {
                schema: { $ref: "#/components/schemas/ErrorJson" },
              },
            },
          },
        },
      },
    },
    "/": {
      get: {
        tags: ["Comptes & Authentification"],
        summary: "Afficher la page d'accueil",
        responses: {
          200: {
            description: "Page HTML d'accueil rendue avec EJS.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/inscription": {
      get: {
        tags: ["Comptes & Authentification"],
        summary: "Afficher le formulaire de création de compte",
        responses: {
          200: {
            description: "Page HTML du formulaire d'inscription.",
            content: { "text/html": { schema: { type: "string" } } },
          },
          302: {
            description: "Redirection vers /compte si le client est déjà connecté.",
          },
        },
      },
      post: {
        tags: ["Comptes & Authentification"],
        summary: "Créer un nouveau compte client et ouvrir sa session",
        description:
          "Vérifie les champs obligatoires et les règles du mot de passe (au moins 10 caractères dont 1 chiffre), hache le mot de passe avec bcrypt, crée le compte et connecte immédiatement le client.",
        requestBody: {
          required: true,
          content: {
            "application/x-www-form-urlencoded": {
              schema: { $ref: "#/components/schemas/RegisterInput" },
            },
            "application/json": {
              schema: { $ref: "#/components/schemas/RegisterInput" },
            },
          },
        },
        responses: {
          302: {
            description:
              "Compte créé avec succès : session ouverte en base PostgreSQL et redirection vers /compte.",
          },
          400: {
            description:
              "Données invalides : réaffiche le formulaire HTML avec les erreurs en conservant prénom, nom et email.",
            content: { "text/html": { schema: { type: "string" } } },
          },
          409: {
            description:
              "Email déjà utilisé : réaffiche le formulaire HTML avec le message « Un compte existe déjà avec cet email. ».",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/connexion": {
      get: {
        tags: ["Comptes & Authentification"],
        summary: "Afficher le formulaire de connexion",
        parameters: [
          {
            name: "redirect",
            in: "query",
            required: false,
            description: "Page interne demandée avant redirection vers la connexion.",
            schema: { type: "string", example: "/compte" },
          },
          {
            name: "notice",
            in: "query",
            required: false,
            description: "Code de notification (`logged_out` ou `password_reset`).",
            schema: { type: "string", enum: ["logged_out", "password_reset"] },
          },
        ],
        responses: {
          200: {
            description: "Page HTML de connexion.",
            content: { "text/html": { schema: { type: "string" } } },
          },
          302: {
            description: "Redirection vers /compte si déjà connecté.",
          },
        },
      },
      post: {
        tags: ["Comptes & Authentification"],
        summary: "Authentifier un client et créer une session de 2 heures",
        description:
          "Vérifie l'email (insensible à la casse) et le mot de passe en temps constant. En cas d'échec, renvoie systématiquement « Email ou mot de passe incorrect. » sans révéler si l'email existe.",
        requestBody: {
          required: true,
          content: {
            "application/x-www-form-urlencoded": {
              schema: { $ref: "#/components/schemas/LoginInput" },
            },
            "application/json": {
              schema: { $ref: "#/components/schemas/LoginInput" },
            },
          },
        },
        responses: {
          302: {
            description:
              "Connexion réussie : redirection vers la page demandée (ou /compte par défaut) avec cookie de session.",
          },
          401: {
            description:
              "Identifiants invalides : page HTML affichant « Email ou mot de passe incorrect. ».",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/deconnexion": {
      post: {
        tags: ["Comptes & Authentification"],
        summary: "Fermer la session courante et effacer le cookie",
        description:
          "Supprime définitivement la session en base PostgreSQL et efface le cookie navigateur, puis redirige vers /connexion avec le message « Vous êtes déconnecté ».",
        security: [{ SessionCookie: [] }],
        responses: {
          302: {
            description: "Session détruite et redirection vers /connexion?notice=logged_out.",
          },
        },
      },
    },
    "/compte": {
      get: {
        tags: ["Espace client"],
        summary: "Afficher l'espace personnel du client connecté",
        description:
          "Affiche le prénom, le nom, l'adresse email et la date de création du compte, ainsi que le lien de changement de mot de passe et le bouton de déconnexion.",
        security: [{ SessionCookie: [] }],
        responses: {
          200: {
            description: "Page HTML de l'espace client.",
            content: { "text/html": { schema: { type: "string" } } },
          },
          302: {
            description: "Redirection vers /connexion si l'utilisateur n'est pas connecté.",
          },
        },
      },
    },
    "/compte/mot-de-passe": {
      get: {
        tags: ["Espace client"],
        summary: "Afficher le formulaire de changement de mot de passe",
        security: [{ SessionCookie: [] }],
        responses: {
          200: {
            description: "Page HTML du formulaire de changement de mot de passe.",
            content: { "text/html": { schema: { type: "string" } } },
          },
          302: {
            description:
              "Redirection vers /connexion?redirect=%2Fcompte%2Fmot-de-passe si non connecté.",
          },
        },
      },
      post: {
        tags: ["Espace client"],
        summary: "Modifier le mot de passe du client connecté",
        description:
          "Vérifie le mot de passe actuel et les règles du nouveau mot de passe, met à jour le hash bcrypt, conserve la session de l'appareil courant et ferme toutes les autres sessions ouvertes sur ce compte.",
        security: [{ SessionCookie: [] }],
        requestBody: {
          required: true,
          content: {
            "application/x-www-form-urlencoded": {
              schema: { $ref: "#/components/schemas/ChangePasswordInput" },
            },
            "application/json": {
              schema: { $ref: "#/components/schemas/ChangePasswordInput" },
            },
          },
        },
        responses: {
          302: {
            description:
              "Mot de passe mis à jour (redirection vers /compte?notice=password_changed) ou redirection vers /connexion si non connecté.",
          },
          400: {
            description:
              "Mot de passe actuel erroné ou nouveau mot de passe non conforme : réaffiche le formulaire HTML avec les erreurs.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/mot-de-passe-oublie": {
      get: {
        tags: ["Mot de passe oublié"],
        summary: "Afficher le formulaire de demande de code à 6 chiffres",
        responses: {
          200: {
            description: "Page HTML de demande de réinitialisation.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
      post: {
        tags: ["Mot de passe oublié"],
        summary: "Générer un code temporaire à 6 chiffres (valable 15 minutes)",
        description:
          "Si un compte correspond à l'email saisi, invalide tout ancien code actif et enregistre un nouveau code à 6 chiffres valable 15 minutes. Redirige dans tous les cas vers le formulaire de saisie du code avec le message discret « Si un compte existe avec cet email, un code a été créé. Appelez-nous au 03 84 00 00 00. ».",
        requestBody: {
          required: true,
          content: {
            "application/x-www-form-urlencoded": {
              schema: { $ref: "#/components/schemas/ForgotPasswordInput" },
            },
            "application/json": {
              schema: { $ref: "#/components/schemas/ForgotPasswordInput" },
            },
          },
        },
        responses: {
          302: {
            description:
              "Redirection vers /mot-de-passe-oublie/reinitialiser avec le message d'information.",
          },
          400: {
            description: "Format d'email invalide.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
    "/mot-de-passe-oublie/reinitialiser": {
      get: {
        tags: ["Mot de passe oublié"],
        summary: "Afficher le formulaire de saisie du code à 6 chiffres et du nouveau mot de passe",
        parameters: [
          {
            name: "email",
            in: "query",
            required: false,
            description: "Email pré-rempli depuis l'étape précédente.",
            schema: { type: "string", format: "email" },
          },
        ],
        responses: {
          200: {
            description: "Page HTML de réinitialisation du mot de passe.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
      post: {
        tags: ["Mot de passe oublié"],
        summary: "Valider le code à 6 chiffres et enregistrer le nouveau mot de passe",
        description:
          "Vérifie le code (valable 15 minutes, usage unique). En cas de succès, enregistre le nouveau mot de passe, marque le code comme utilisé, ferme toutes les sessions ouvertes du compte et redirige vers /connexion avec « Mot de passe changé, connectez-vous. ». Un code faux, expiré ou déjà utilisé renvoie le même refus générique.",
        requestBody: {
          required: true,
          content: {
            "application/x-www-form-urlencoded": {
              schema: { $ref: "#/components/schemas/ResetPasswordInput" },
            },
            "application/json": {
              schema: { $ref: "#/components/schemas/ResetPasswordInput" },
            },
          },
        },
        responses: {
          302: {
            description:
              "Mot de passe réinitialisé : redirection vers /connexion?notice=password_reset.",
          },
          400: {
            description:
              "Code refusé (faux, trop vieux ou déjà utilisé) ou règles du mot de passe non respectées.",
            content: { "text/html": { schema: { type: "string" } } },
          },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
