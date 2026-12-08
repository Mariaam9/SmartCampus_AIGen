# API SmartCampus AI — état réel du dépôt

## 1. Portée et méthode de lecture

Ce document décrit les routes visibles dans les contrôleurs NestJS et FastAPI actuels. Les chemins ci-dessous sont déduits des décorateurs et du préfixe global configuré par `backend/src/main.ts`. Ils n'ont pas été confirmés par un appel HTTP dans un serveur démarré.

NestJS applique le préfixe global `/api`. Les routes du contrôleur catalogue et d'un contrôleur historique Conversations déclarent aussi un préfixe `api` : leur URL effective commence donc par `/api/api`. Les URL ne doivent pas être simplifiées en `/api/...` sans changement du code.

Le pipe NestJS global transforme les entrées, rejette les propriétés inconnues et valide les DTO. Sauf `POST /api/auth/login`, les POST utilisent le statut NestJS par défaut `201`; GET/PATCH/DELETE retournent normalement `200` si la méthode réussit. Les exceptions listées ci-dessous viennent du code ; les erreurs non spécialisées ne sont pas décrites comme un format JSON garanti.

## 2. Authentification et comptes

### `POST /api/auth/register/candidat`

- **Contrôleur :** `AuthController.registerCandidat`.
- **Accès :** public ; inscription autonome Candidat.
- **Corps :** `{ "email": string, "password": string, "nom": string, "prenom": string, "telephone"?: string }`.
- **En-tête facultatif :** `x-visitor-token` pour tenter de rattacher les conversations de cette session au compte créé.
- **Réponse :** `{ message, user, transferredConversations }`; l'utilisateur retourné ne contient pas `passwordHash`.
- **Erreurs :** `400` validation DTO ; `409` si l'e-mail est déjà utilisé ; `401` si le token visiteur fourni est invalide, expiré ou déjà converti.
- **État :** implémentée dans le code ; exécution avec une base réelle non vérifiée dans le cadre de cette documentation.

### `POST /api/auth/login`

- **Contrôleur :** `AuthController.login`.
- **Accès :** public.
- **Corps :** `{ "email": string, "password": string }`.
- **En-tête facultatif :** `x-visitor-token`; le rattachement de conversation ne concerne que le rôle Candidat.
- **Réponse :** `200` avec `{ message, access_token, user, transferredConversations }`.
- **Erreurs :** `400` validation ; `401` identifiants invalides.
- **État :** implémentée.

### `GET /api/auth/me`

- **Contrôleur :** `AuthController.getProfile`.
- **Accès :** `Authorization: Bearer <JWT>` requis ; tout rôle existant.
- **Paramètres/corps :** aucun.
- **Réponse :** `{ message, user }` pour Admin et Candidat. Pour Responsable, la réponse inclut aussi `responsable` avec le profil, l'établissement et les formations retournées par la requête Prisma.
- **Erreurs :** `401` token absent/invalide/expiré ou utilisateur supprimé ; `404` profil Responsable ou établissement associé introuvable.
- **État :** implémentée.

### `POST /api/auth/register/responsable`

- **Contrôleur :** `AuthController.registerResponsable`.
- **Accès :** `Authorization: Bearer <JWT>` et rôle `ADMIN` obligatoires.
- **Corps :** `{ "email": string, "password": string, "nom": string, "prenom": string, "telephone"?: string, "etablissementId": integer, "fonction"?: string, "service"?: string }`.
- **Réponse :** `201` avec `{ message, user }` ; `passwordHash` n'est pas sélectionné.
- **Erreurs :** `401` sans JWT valide ; `403` si le rôle n'est pas ADMIN ; `400` validation ; `404` établissement absent ; `409` e-mail déjà utilisé.
- **État :** implémentée ; l'affectation requiert un établissement existant.

### `GET /api/auth/admin-test` et `GET /api/auth/candidat-test`

- **Contrôleur :** `AuthController`.
- **Accès :** JWT obligatoire ; respectivement rôle `ADMIN` et `CANDIDAT`.
- **Réponse :** message de succès et identité authentifiée.
- **Erreurs :** `401` authentification invalide ; `403` rôle incorrect.
- **État :** routes de vérification implémentées, pas des fonctions métier.

### `GET /api/test/database`

- **Contrôleur :** `AppController.testDatabase`.
- **Accès :** JWT et rôle `ADMIN` obligatoires.
- **Réponse :** tableau des établissements triés par code ; chaque entrée sélectionne `id`, `code`, `nom` et les formations `id`, `nom`, `niveau`, `duree`.
- **Erreurs :** `401` authentification manquante/invalide ; `403` mauvais rôle.
- **État :** implémentée dans le code ; elle ne fournit pas de CRUD des établissements.

### Routes non présentes

`POST /api/auth/logout` n'existe pas dans le Backend ; le Frontend efface localement la session. Les routes `/api/candidates/me`, `/api/candidates/:id` et `/api/candidates` ne sont pas présentes. Les données académiques du schéma ne prouvent pas qu'une API de profil académique existe.

## 3. Visiteur — session et conversations

Les routes `VisitorController` utilisent l'en-tête `x-visitor-token`, vérifié par `VisitorAuthGuard` sur les opérations après création de session. Ce token n'est pas un JWT.

| Méthode et URL exacte | Accès et corps | Réponse/code principal | État |
|---|---|---|---|
| `POST /api/visitor/session` | Public ; aucun corps requis | `201` : `visitorToken`, `expiresAt` | Implémentée |
| `GET /api/visitor/test` | `x-visitor-token` requis | `200` : état et session visiteur | Route de vérification |
| `POST /api/visitor/conversations` | Token visiteur | `201` : conversation créée | Implémentée |
| `GET /api/visitor/conversations` | Token visiteur | `200` : conversations de la session avec compteur calculé des messages | Implémentée |
| `GET /api/visitor/conversations/:id` | Token visiteur ; `id` entier | `200` : conversation et messages | Implémentée ; mauvaise propriété/introuvable : `404` |
| `POST /api/visitor/conversations/:id/messages` | Token visiteur ; corps `{ "contenu": string }` | `201` : message `USER` persistant | Implémentée ; session incorrecte : `401`; conversation étrangère/introuvable : `404`; corps invalide : `400` |

L'envoi visiteur n'appelle pas le service FastAPI et ne crée pas de réponse `ASSISTANT`. Les sessions sont créées pour une durée définie dans le service ; le garde renouvelle l'activité lorsque le token est utilisé.

## 4. Candidat — conversations

Le contrôleur `onversations.controller.ts` (nom de fichier actuel) déclare `@Controller("conversations")`. Ces routes ont donc le préfixe `/api/conversations`.

| Méthode et URL | Accès | Corps/réponse | Erreurs/état |
|---|---|---|---|
| `POST /api/conversations` | JWT et rôle CANDIDAT | Pas de corps requis ; `201` conversation liée à l'utilisateur authentifié | `401` JWT invalide ; `403` mauvais rôle |
| `GET /api/conversations` | JWT et rôle CANDIDAT | `200` liste personnelle, dates, titre et compte Prisma des messages | `401`/`403`; implémentée |
| `GET /api/conversations/:id` | JWT et rôle CANDIDAT | `200` conversation personnelle et messages triés chronologiquement | `404` si non trouvée ou autre propriétaire ; implémentée |
| `POST /api/conversations/:id/messages` | JWT, rôle CANDIDAT et propriété de conversation | Corps `{ "content"?: string, "contenu"?: string }`; l'un des champs doit fournir du texte non vide et ≤ 5000 caractères. `201` message `USER`. | `400` message invalide/trop long ; `404` conversation non possédée/introuvable ; `401`/`403`; implémentée sans réponse IA |

Le Backend ne propose pas ici de `GET /api/conversations/:id/messages` séparé ni de `DELETE /api/conversations/:id`. Les messages sont inclus dans la réponse de consultation détaillée.

### Contrôleur historique à préfixe doublé

`conversations.controller.ts` déclare `@Controller("api/conversations")` et est aussi monté par le préfixe global `/api`. Il expose par conséquent :

- `POST /api/api/conversations` : création d'une session/conversation visiteur et retour du `sessionToken` ;
- `POST /api/api/conversations/:conversationId/messages` : corps compatible avec `content`, en-tête `x-session-token` ;
- `GET /api/api/conversations/:conversationId/messages` : en-tête `x-session-token`.

Ce contrôleur historique n'a pas `JwtAuthGuard` ou `VisitorAuthGuard` au niveau du contrôleur. Le service vérifie le token pour les opérations de messages, mais le contrat coexiste avec le flux `/api/visitor/...` et n'est pas équivalent. Il est documenté comme présent, sans le qualifier de route sécurisée par rôle.

## 5. Catalogue académique

`CatalogueController` est défini sous `@Controller('api')`; avec le préfixe global, les routes commencent par **`/api/api`**. Ressources admises : `formations`, `specialites`, `programmes`, `matieres`, `conditions-admission`, `prerequis`, `tarifs`.

### Routes exposées

| Méthode et URL effective | Authentification/rôle | Paramètres et corps | Réponse/état |
|---|---|---|---|
| `GET /api/api/agent/catalogue` | Aucune garde | Aucun paramètre | Données catalogue pour l'agent ; implémentée |
| `GET /api/api/:resource` | Aucune garde | Query `page`, `limit`, `search`, `sortBy`, `order` et filtres disponibles selon ressource (`etablissementId`, `formationId`, `specialiteId`, `programmeId`, `niveau`, `statut`) | `{ data, pagination }`; ressources publiques filtrées sur publication/validité ; implémentée |
| `GET /api/api/:resource/:id` | Aucune garde | `resource`, `id` entier | Détail publié uniquement ; `404` si absent/non publié ; implémentée |
| `GET /api/api/programmes/:id/matieres` | Aucune garde | `id` entier | Matières liées aux programmes publics ; implémentée |
| `GET /api/api/gestion/:resource` | **Aucune authentification ni garde rôle** | Même famille de query, y compris brouillons/archives selon ressource | `{ data, pagination }`; implémentée, non sécurisée par rôle |
| `GET /api/api/gestion/:resource/:id` | **Aucune authentification ni garde rôle** | `resource`, `id` entier | Détail de gestion ; implémentée, non sécurisée par rôle |
| `POST /api/api/gestion/:resource` | **Aucune authentification ni garde rôle** | DTO catalogue, champs autorisés dépendent de la ressource | `201` nouvel enregistrement ; implémentée, non sécurisée par rôle |
| `PATCH /api/api/gestion/:resource/:id` | **Aucune authentification ni garde rôle** | DTO catalogue partiel | `200` enregistrement modifié ; implémentée, non sécurisée par rôle |
| `DELETE /api/api/gestion/:resource/:id` | **Aucune authentification ni garde rôle** | `resource`, `id` entier | `200` résultat de suppression ; implémentée, non sécurisée par rôle |
| `POST /api/api/gestion/programmes/:id/matieres` | **Aucune authentification ni garde rôle** | `{ "matiereId": integer, "semestre"?: integer, "coefficient"?: number }` | `201` association ; implémentée, non sécurisée par rôle |
| `DELETE /api/api/gestion/programmes/:id/matieres/:matiereId` | **Aucune authentification ni garde rôle** | IDs entiers | `200` ; implémentée, non sécurisée par rôle |

Le DTO valide les entiers, statuts, valeurs numériques, dates et champs déclarés. `ValidationPipe` rejette les propriétés inconnues. Erreurs courantes : `400` validation ou ressource inconnue, `404` enregistrement absent, `409` unicité Prisma ; les contraintes relationnelles peuvent être converties en `400`. Les réponses et statuts doivent être confirmés par des tests sur l'API si un contrat d'intégration strict est requis.

**Sécurité :** les routes `gestion` permettent actuellement les opérations de gestion sans authentification ni rôle ADMIN/RESPONSABLE. Le Frontend qui les masque ne constitue pas une protection. Ne pas exposer ces endpoints à des réseaux non fiables.

## 6. Service FastAPI

| Méthode et URL | Authentification | Résultat | État |
|---|---|---|---|
| `GET /` | Aucune | Message de service en fonctionnement | Présente |
| `GET /api/v1/health` | Aucune | Statut de santé FastAPI | Présente |
| `GET /api/v1/test` | Aucune | Message de test | Présente |

Les routes `/internal/agent/process`, `/internal/documents/index`, `/internal/documents/:id/index` et `/internal/rag/search` décrites dans les spécifications ne sont pas présentes dans `ai-service/app`. Aucun endpoint de génération LLM ou de recherche RAG n'a été vérifié.

## 7. Fonctionnalités prévues mais non disponibles dans les API actuelles

Les modèles Prisma ou documents de conception ne prouvent pas l'existence d'API. Les éléments suivants sont mentionnés dans le backlog ou la documentation, mais aucune route correspondante n'a été trouvée dans les contrôleurs inspectés :

- création, consultation, modification et suppression de documents, versions, fichiers et état d'indexation ;
- extraction, découpage, embeddings, recherche vectorielle, réponse IA avec sources et dialogue multi-tours ;
- actions métier avec confirmation ou refus ;
- consultation/modification du profil académique Candidat et listes/profils candidats ;
- préinscriptions, équivalences, rendez-vous et entretiens ;
- liste/gestion des utilisateurs et création/modification/suppression d'établissements ;
- logout côté Backend.

**Statut à utiliser :** « Prévue dans le backlog, non implémentée dans les API constatées. » Un déploiement ou une autre branche peut avoir évolué ; vérifier le code ciblé avant de conclure pour un environnement externe.

## 8. Sécurité, tests et limites

- Les permissions JWT/roles présentes sont appliquées côté serveur pour les routes Auth, conversations Candidat et diagnostic Admin.
- La session Visiteur utilise un token dédié en en-tête `x-visitor-token`.
- Les routes de gestion catalogue ne sont pas protégées : c'est un risque connu et non corrigé par cette documentation.
- Les erreurs `401`, `403` ou `500` lors d'un appel ne suffisent pas à conclure qu'une route n'existe pas ; l'existence est ici établie par les contrôleurs.
- Les tests et captures historiques ne démontrent pas à eux seuls la disponibilité d'une API dans un environnement courant.
- Voir `backend/src/auth`, `backend/src/visitor`, `backend/src/conversations` et `backend/src/catalogue` pour les DTO et implémentations.
