# SmartCampus AI — guide de démarrage d'équipe

Ce guide décrit un démarrage local à partir des fichiers présents. Les paramètres locaux ne sont pas partagés par le dépôt. Ne copiez pas de mot de passe, token ou clé secrète dans ce document ou dans Git.

## 1. Composants et outils

| Composant | Technologie constatée | Lancement |
|---|---|---|
| Frontend | React, TypeScript, Vite | `cd frontend && npm ci && npm run dev` |
| Backend | NestJS, Prisma | `cd backend && npm ci && npx prisma generate && npm run start:dev` |
| Base | PostgreSQL via Docker Compose | Compose depuis la racine du dépôt |
| AI service | FastAPI | Lancement Python séparé dans `ai-service/` |

Le Compose présent ne démarre que PostgreSQL. Il ne démarre pas le Frontend, le Backend, FastAPI ou Ollama.

## 2. Configuration locale

### Compose/PostgreSQL

À la racine du dépôt :

```bash
cp .env.example .env
```

Choisir localement la base, l'utilisateur, le mot de passe et le port hôte. Le `.env.example` actuel indique le port `5433`; si `POSTGRES_PORT` est absent, `infrastructure/docker-compose.yaml` utilise `5434`. Ces deux valeurs sont des comportements par défaut différents : la valeur du `.env` utilisé par Compose détermine le port local effectif.

### Backend

Créer `backend/.env` localement. Prisma et le service NestJS attendent `DATABASE_URL`; le module JWT requiert `JWT_SECRET`. Utiliser des valeurs aléatoires et privées :

```env
DATABASE_URL="postgresql://<UTILISATEUR>:<MOT_DE_PASSE>@localhost:<PORT>/<BASE>"
JWT_SECRET=<SECRET_LOCAL_LONG_ET_ALEATOIRE>
```

L'exemple emploie des placeholders et doit être complété par le développeur. Les anciennes éditions de ce guide contenaient des valeurs de démonstration en clair ; elles ont été retirées de cette version. Si ces valeurs ont été utilisées ailleurs, leur renouvellement est à traiter dans la configuration, hors de ce guide.

### FastAPI

Le service utilise `ai-service/requirements.txt`. Son en-tête suggère Python 3.12, mais aucun fichier de verrouillage de version Python n'est présent. Le fichier de configuration du service ne montre actuellement aucune connexion à Ollama ni au Backend.

## 3. Démarrer PostgreSQL

Depuis la racine :

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yaml up -d
docker compose --env-file .env -f infrastructure/docker-compose.yaml ps
```

Le port interne du conteneur est `5432`; le port hôte suit `POSTGRES_PORT`. Pour un client SQL depuis le conteneur :

```bash
docker exec -it smartcampus-postgres psql -U <UTILISATEUR> -d <BASE>
```

Les noms physiques des tables sont en `snake_case`, par exemple `"formations"` et `"responsables"`, conformément aux `@@map` Prisma. `Responsable.etablissementId` est obligatoire dans le modèle et dans la migration initiale.

L'image PostgreSQL choisie inclut le support pgvector, mais le schéma ne contient pas de colonne vectorielle et le code applicatif n'implémente pas de recherche vectorielle. Ne déduisez pas d'un paquet ou d'une image que l'extension ou un pipeline RAG est utilisé.

## 4. Migrations et seed — vérifier avant exécution

`backend/prisma.config.ts` associe le seed à la commande explicite Prisma ; le démarrage NestJS ne lance pas automatiquement le seed.

Le seed effectue des upserts, met à jour les comptes Responsable de démonstration ciblés (y compris leurs mots de passe), supprime quelques anciens comptes de démonstration et peut créer un compte Admin selon les variables locales. Il peut donc modifier et supprimer des données existantes.

Dans l'arbre de travail documenté, le fichier SQL de migration présent est la migration initiale `20261118212508_init_database`. Les deux fichiers SQL ultérieurs sont supprimés localement. L'historique Git de référence et les bases des membres peuvent différer. Une version historique de la migration `20261122175717_remove_responsable_etablissement` supprime la colonne métier obligatoire ; n'appliquez pas de migration sans vérifier son SQL, la branche et le registre de la base.

`npx prisma migrate status` lit le statut et ne l'applique pas. Toute commande `migrate dev`, `migrate deploy`, `db push`, seed ou reset est une opération distincte qui peut modifier le schéma ou les données ; vérifier la stratégie d'équipe avant de l'exécuter.

## 5. Démarrer chaque service

### Backend

```bash
cd backend
npm ci
npx prisma generate
npm run start:dev
```

Par défaut, le Backend écoute `http://localhost:3000`; les contrôleurs utilisent le préfixe global `/api`.

### Frontend

Dans un autre terminal :

```bash
cd frontend
npm ci
npm run dev
```

Par défaut, Vite sert `http://localhost:5173`. Le proxy local envoie `/api` à `VITE_BACKEND_URL` ou `http://localhost:3000`.

### FastAPI

Dans un troisième terminal :

```bash
cd ai-service
python -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Dans PowerShell, activez l'environnement virtuel avec la commande Windows correspondante. FastAPI expose `/`, `/api/v1/health` et `/api/v1/test`; le code ne contient actuellement pas de route de dialogue, d'indexation ou de recherche RAG. La documentation Swagger FastAPI est disponible par défaut à `/docs` lorsque le service tourne.

## 6. API et autorisations constatées

- Inscription Candidat et login : routes publiques.
- Création Responsable : `POST /api/auth/register/responsable`, JWT ADMIN requis et établissement existant obligatoire.
- `GET /api/auth/me` : JWT requis ; le Responsable reçoit son établissement associé.
- `GET /api/test/database` : JWT ADMIN requis.
- Conversations Candidat : JWT et rôle CANDIDAT.
- Conversations Visiteur : en-tête `x-visitor-token`.
- Catalogue : attention, le préfixe effectif est `/api/api/...`, et les routes `/gestion` ne sont pas protégées par rôle.

Le détail des réponses, DTO, URL effectives et API absentes est dans [documentation_api.md](../../documentation_api.md).

## 7. Contrôles disponibles

Depuis `backend` : `npm test`, `npm run test:e2e`, `npm run build`, `npm run lint`. Depuis `frontend` : `npm run lint`, `npx tsc --noEmit -p tsconfig.app.json`, `npm run build`. L'existence d'une commande n'est pas un résultat de test.

Le script `backend/test-complet-api.ps1` crée, modifie et supprime des lignes temporaires et écrit des rapports. Ne le lancez pas contre une base partagée ou précieuse ; son chemin d'API catalogue historique doit d'abord être revu. Les captures Postman sous `test_api/` sont historiques.

## 8. État des intégrations IA

La liste des dépendances AI comprend LangGraph, pgvector, PyMuPDF, python-docx et Sentence Transformers. Leur déclaration ne prouve pas leur utilisation. Dans l'état actuel du code, aucune chaîne d'appel NestJS→FastAPI, réponse IA, indexation documentaire, embedding ou recherche RAG n'a été trouvée. Ces éléments restent à intégrer ou à confirmer dans une autre branche.
