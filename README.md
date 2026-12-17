# Cyclo’Fix — Espace client (Étape 1 : Comptes clients)

Application web de gestion des comptes clients pour l’atelier de réparation de vélos **Cyclo’Fix** (rue de la Savoureuse à Belfort).

Cette première étape permet aux clients de créer un compte, se connecter, rester connectés pendant 2 heures (multi-appareils, résistant aux redémarrages du serveur), se déconnecter proprement, modifier leur mot de passe et réinitialiser un mot de passe oublié grâce à un code temporaire à 6 chiffres communiqué par téléphone au comptoir (outil dédié à Karim dans Swagger sur `/api-docs`).

---

## 1. Ce qu’il faut installer avant de commencer (Prérequis)

Pour faire tourner l’application sur un ordinateur (Windows, macOS ou Linux), installez ces deux logiciels gratuits :

1. **Node.js** (version 18 ou plus récente, qui inclut `npm`) : <https://nodejs.org/>
2. **PostgreSQL** (version 14 ou plus récente) : <https://www.postgresql.org/download/>

Pour vérifier dans un terminal qu’ils sont bien installés :

```bash
node -v
npm -v
psql --version
```

---

## 2. Installation pas à pas (guide simple pour démarrer de zéro)

### Étape 1 — Récupérer le projet et installer les dépendances

Ouvrez un terminal dans le dossier du projet `cyclofix`, puis lancez :

```bash
npm install
```

### Étape 2 — Créer la base de données PostgreSQL

Assurez-vous que PostgreSQL est démarré sur votre ordinateur, puis créez une base nommée `cyclofix` :

```bash
createdb cyclofix
```

*(Si PostgreSQL vous demande un utilisateur précis, par exemple `postgres` : `createdb -U postgres cyclofix` — ou via `psql -U postgres -c "CREATE DATABASE cyclofix;"`.)*

### Étape 3 — Configurer le fichier `.env`

Copiez le fichier d’exemple `.env.example` pour créer votre fichier `.env` :

```bash
cp .env.example .env
```

Ouvrez ensuite le fichier `.env` avec un éditeur de texte et adaptez-le à votre installation PostgreSQL (`pg` lit automatiquement les variables `PG*` via `new Pool()`) :

| Variable | Rôle | Exemple de valeur |
| :--- | :--- | :--- |
| `PGHOST` | Hôte du serveur PostgreSQL | `localhost` |
| `PGPORT` | Port du serveur PostgreSQL | `5432` |
| `PGUSER` | Utilisateur PostgreSQL | `postgres` |
| `PGPASSWORD` | Mot de passe de l’utilisateur PostgreSQL | `le-mot-de-passe-choisi-a-l-installation` |
| `PGDATABASE` | Nom de la base de données créée à l’étape 2 | `cyclofix` |
| `PORT` | Port HTTP sur lequel l’application écoute | `3000` |
| `SESSION_SECRET` | Secret servant à signer les cookies de session | `remplacer-par-un-long-secret-aleatoire` |
| `CLE_COMPTOIR` | **Clé du comptoir** réservée à Karim pour lire les codes à 6 chiffres dans `/api-docs` | `remplacer-par-la-cle-du-comptoir` |

> **Important :** Le fichier `.env` contient les vrais secrets du serveur et ne doit jamais être publié sur GitHub (il est ignoré dans `.gitignore`). Seul `.env.example` est partagé dans le dépôt.

### Étape 4 — Créer les tables et les comptes d’exemple

Une fois le fichier `.env` rempli, lancez la commande suivante qui exécute automatiquement `db/schema.sql` :

```bash
npm run db:init
```

*(Alternative équivalente directement avec `psql` : `psql -U postgres -d cyclofix -f db/schema.sql`.)*

### Étape 5 — Lancer l’application

```bash
npm start
```

Ouvrez ensuite votre navigateur sur :

- **Site client :** <http://localhost:3000>
- **Documentation Swagger & Outil de Karim :** <http://localhost:3000/api-docs>

---

## 3. Comptes d’exemple pour essayer l’application

L’initialisation de la base (`npm run db:init`) crée deux comptes clients prêts à l’emploi (seules les empreintes `bcrypt` sont stockées en base) :

| Client | Adresse email | Mot de passe |
| :--- | :--- | :--- |
| **Paul Martin** | `paul.martin@exemple.fr` | `VeloBelfort90` |
| **Claire Dupont** | `claire.dupont@exemple.fr` | `Savoureuse2026` |

*(La connexion est insensible aux majuscules dans l’email : `Paul.Martin@exemple.fr` connecte au même compte que `paul.martin@exemple.fr`.)*

---

## 4. Mode d’emploi de l’outil du comptoir pour Karim (mot de passe oublié)

Lorsqu’un client a oublié son mot de passe :

1. Le client clique sur **« Mot de passe oublié ? »** (`/mot-de-passe-oublie`), saisit son email et appelle l’atelier au `03 84 00 00 00`.
2. Au comptoir, Karim ouvre **<http://localhost:3000/api-docs>**.
3. Karim clique sur le bouton **Authorize** en haut à droite, colle la **clé du comptoir** (`CLE_COMPTOIR` définie dans `.env`) et valide.
4. Karim ouvre **`GET /api/comptoir/code-reinitialisation`**, clique sur **Try it out**, tape l’email du client et clique sur **Execute**.
5. La page lui affiche le code actif à **6 chiffres** (`code`) ainsi que son heure limite de validité (`expiresAtLocal`, valable **15 minutes** et utilisable **une seule fois**).
6. Le client saisit ce code et son nouveau mot de passe (deux fois) sur le site, puis se reconnecte.

---

## 5. Organisation du code (pour l’équipe suivante)

```text
cyclofix/
├── server.js
├── package.json
├── .env.example
├── db/
│   ├── pool.js
│   ├── schema.sql
│   └── init.js
├── services/
│   ├── validationService.js
│   ├── userService.js
│   ├── sessionService.js
│   ├── resetCodeService.js
│   └── swaggerSpec.js
├── middleware/
│   └── authMiddleware.js
├── controllers/
│   ├── authController.js
│   ├── accountController.js
│   └── counterController.js
├── routes/
│   ├── webRoutes.js
│   └── counterRoutes.js
├── views/
│   ├── partials/
│   ├── accueil.ejs
│   ├── inscription.ejs
│   ├── connexion.ejs
│   ├── compte.ejs
│   ├── changer-mot-de-passe.ejs
│   ├── mot-de-passe-oublie.ejs
│   ├── reinitialiser-mot-de-passe.ejs
│   └── erreur.ejs
└── public/
    ├── css/style.css
    └── js/forms.js
```

---

## 6. Choix techniques et de sécurité retenus

Conformément aux consignes (*« choisissez ce qui est le plus simple et le plus sûr, et écrivez votre choix dans le README »*) :

- **Moteur de templates EJS :** Rendu HTML 100 % côté serveur avec échappement automatique (`<%= ... %>`) contre les failles XSS, sans framework JavaScript côté navigateur.
- **Hachage des mots de passe avec `bcrypt` (facteur de coût 12) :** Irréversible et salé automatiquement, avec contrôle de la limite de 72 octets UTF-8 pour éviter toute troncature silencieuse.
- **Protection contre l’énumération d’emails et les attaques temporelles :**
  - Lors d’une tentative de connexion sur un email inexistant, le serveur exécute un `bcrypt.compare` sur un hash factice de coût 12 afin d’égaliser le temps de réponse avec un compte existant, et renvoie systématiquement `« Email ou mot de passe incorrect. »`.
  - Lors d’une demande de réinitialisation de mot de passe, la réponse est identique que l’email soit client ou non.
- **Expiration stricte des sessions au bout de 2 heures (`rolling: false`, `disableTouch: true`) :** Adapté aux ordinateurs publics de la médiathèque ; le cookie est `HttpOnly` + `SameSite=Lax`, et les pages authentifiées envoient `Cache-Control: no-store` pour empêcher le retour arrière dans l’historique du navigateur après déconnexion.
- **Régénération d’identifiant de session (`session.regenerate`) :** Effectuée à chaque connexion, inscription et changement de mot de passe pour prévenir la fixation de session, tout en supprimant en base PostgreSQL les sessions des autres appareils lors d’un changement de mot de passe (et toutes les sessions lors d’une réinitialisation par code).
- **Protection des codes à 6 chiffres contre le force-brute :** Générés avec `crypto.randomInt`, comparés en temps constant (`crypto.timingSafeEqual`), à usage unique, valables 15 minutes, invalidés dès qu’un nouveau code est demandé, et automatiquement révoqués au bout de 5 tentatives erronées (sans jamais indiquer au visiteur si le code est faux, expiré ou déjà utilisé).
- **Protection de la clé du comptoir :** Stockée uniquement dans `.env` (`CLE_COMPTOIR`), transmise via l’en-tête HTTP `X-Counter-Key`, vérifiée en temps constant avec `crypto.timingSafeEqual`, et non persistée dans le navigateur sur Swagger UI (`persistAuthorization: false`).
