# SmartCampus AI

## Plateforme agentique d'orientation universitaire

SmartCampus AI est une plateforme intelligente d'orientation et d'accompagnement universitaire destinée aux candidats des établissements IIT, ISA et ISB.

**Technologies :** React, TypeScript, NestJS, FastAPI, Prisma, PostgreSQL 17, pgvector, Ollama, Qwen3 1.7B et Docker.

## 1. Structure du projet

```text
SmartCampus_AIGen/
├── frontend/              # React + TypeScript
├── backend/               # NestJS + Prisma
├── ai-service/            # FastAPI + LLM
├── infrastructure/        # Docker Compose + catalogue
├── SmartCampusBenchmark/  # Benchmark des LLM
├── docs/                  # Documentation et diagrammes
└── Readme.md
```

## 2. Prérequis

### Linux / Ubuntu

- Git
- Docker Engine
- Docker Compose V2
- Python 3

### Windows

Installer WSL2 depuis PowerShell en mode administrateur :

```powershell
wsl --install -d Ubuntu
```

Redémarrer Windows si nécessaire, puis installer Docker Desktop.

Dans Docker Desktop, activer :

- Settings → General → Use the WSL 2 based engine.
- Settings → Resources → WSL Integration → Ubuntu.

Toutes les commandes suivantes doivent être exécutées dans le terminal Ubuntu (WSL), et non dans PowerShell.

Vérifier les installations :

```bash
git --version
docker --version
docker compose version
python3 --version
```

## 3. Récupération du projet

```bash
git clone https://github.com/Mariaam9/SmartCampus_AIGen.git
cd SmartCampus_AIGen
git switch develop
git pull --ff-only origin develop
```

Pour tester une fonctionnalité avant sa fusion, sélectionner la branche correspondante contenant les fichiers Docker et le catalogue.

## 4. Configuration

### Backend

Créer le fichier :

```bash
nano backend/.env
```

Ajouter :

```dotenv
DATABASE_URL="postgresql://smartcampus:CHANGE_ME@localhost:5434/smartcampus"

ADMIN_EMAIL=admin@smartcampus.tn
ADMIN_PASSWORD=CHANGE_ADMIN_PASSWORD
ADMIN_NOM=Admin
ADMIN_PRENOM=SmartCampus

JWT_SECRET=CHANGE_JWT_SECRET

AI_SERVICE_URL=http://localhost:8000
AI_SERVICE_TIMEOUT_MS=330000
```

Générer la clé JWT :

```bash
openssl rand -hex 32
```

Remplacer les valeurs d'exemple. Le mot de passe administrateur doit contenir au moins 12 caractères.

### Infrastructure

```bash
cd infrastructure

test -f .env || cp .env.example .env

nano .env
```

Configuration pour une nouvelle installation :

```dotenv
POSTGRES_DB=smartcampus
POSTGRES_USER=smartcampus
POSTGRES_PASSWORD=CHANGE_ME
POSTGRES_PORT=5434

SMARTCAMPUS_DATABASE_URL=postgresql://smartcampus:CHANGE_ME@postgres:5432/smartcampus

SMARTCAMPUS_OLLAMA_URL=http://host.docker.internal:11434
```

Utiliser le même mot de passe PostgreSQL dans les deux fichiers.

Pour une installation existante, conserver le port et les identifiants déjà configurés.

Docker Compose adapte automatiquement les adresses du Backend et de PostgreSQL au réseau interne Docker.

## 5. Installation d'Ollama et du LLM

Installer Ollama directement sur Linux ou Windows :

https://ollama.com/download

Telecharger le modele :

```bash
ollama pull qwen3:1.7b
ollama list
```

Ollama doit etre accessible depuis Docker via :

```dotenv
SMARTCAMPUS_OLLAMA_URL=http://host.docker.internal:11434
```

### Linux / Ubuntu

Identifier l'adresse de l'interface Docker :

```bash
ip -4 addr show docker0
```

Configurer le service Ollama :

```bash
sudo systemctl edit ollama
```

Ajouter en adaptant l'adresse si necessaire :

```ini
[Service]
Environment="OLLAMA_HOST=172.17.0.1:11434"
```

```bash
sudo systemctl daemon-reload
sudo systemctl restart ollama
OLLAMA_HOST=172.17.0.1:11434 ollama pull qwen3:1.7b
OLLAMA_HOST=172.17.0.1:11434 ollama list
```

### Windows / WSL2

Installer Ollama sur Windows et le quitter avant
de configurer son adresse d'ecoute dans PowerShell :

```powershell
[Environment]::SetEnvironmentVariable("OLLAMA_HOST", "0.0.0.0:11434", "User")
```

Relancer Ollama depuis le menu Demarrer.
Dans un nouveau terminal PowerShell :

```powershell
ollama pull qwen3:1.7b
ollama list
```

Limiter l'acces au port 11434 avec le pare-feu Windows.
Ne pas exposer Ollama sur Internet.

Revenir ensuite dans le terminal Ubuntu WSL.

Aucune image Docker Ollama ni cle API externe necessaire.

## 6. Premier lancement

Depuis `infrastructure/` :

```bash
bash catalogue.sh init
```

Cette commande effectue automatiquement :

- Le démarrage de PostgreSQL.
- L'activation de pgvector.
- L'application des migrations Prisma.
- L'initialisation du catalogue universitaire.
- L'initialisation des comptes.
- Le démarrage des services.

Cette commande est réservée à une nouvelle base de données vide.

Vérifier les services :

```bash
docker compose ps

bash catalogue.sh verify
```

## 7. Accès à l'application

| Service | URL |
| --- | --- |
| SmartCampus | [http://localhost:5173](http://localhost:5173) |
| Connexion / Inscription | [http://localhost:5173/auth](http://localhost:5173/auth) |
| Candidat | [http://localhost:5173/chat](http://localhost:5173/chat) |
| Administrateur | [http://localhost:5173/admin](http://localhost:5173/admin) |
| Responsable | [http://localhost:5173/responsable](http://localhost:5173/responsable) |
| Backend | [http://localhost:3000](http://localhost:3000) |
| FastAPI / Swagger | [http://localhost:8000/docs](http://localhost:8000/docs) |

**Compte administrateur :**

- Email : `admin@smartcampus.tn`
- Mot de passe : valeur de `ADMIN_PASSWORD` dans `backend/.env`

Les candidats peuvent créer leur compte depuis l'interface d'inscription. Les comptes Responsables peuvent être créés par l'administrateur.

## 8. Commandes utiles

Toutes les commandes suivantes sont exécutées depuis `infrastructure/`.

### Démarrer le projet

```bash
docker compose up -d
```

### Reconstruire et démarrer

```bash
docker compose up -d --build
```

### Arrêter le projet

```bash
docker compose stop
```

### Consulter les logs

```bash
docker compose logs -f backend ai-service
```

### Reconstruire un service

```bash
docker compose up -d --build --no-deps frontend
```

Remplacer `frontend` par `backend` ou `ai-service` selon le service modifié.

### Compiler le Frontend

```bash
docker compose run --rm --no-deps frontend npm run build
```

### Vérifier le catalogue

```bash
bash catalogue.sh verify
```

### Mettre à jour le catalogue existant

```bash
bash catalogue.sh update
```

### Tester la reproductibilité du catalogue

```bash
bash catalogue.sh test
```

## 9. Catalogue universitaire

| Établissement | Formations | Programmes | Associations matières |
| --- | ---: | ---: | ---: |
| IIT | 13 | 22 | 569 |
| ISA | 1 | 6 | 0 |
| ISB | 18 | 18 | 227 |
| **Total** | **32** | **46** | **796** |

Le catalogue initial contient également 22 spécialités et 28 tarifs publiés.

Chaque membre dispose de sa propre base de données locale avec les mêmes données académiques initiales.

Les réponses conversationnelles sont fonctionnelles. L'intégration complète des agents IA, du catalogue et des documents reste en cours de développement.

## 10. Sécurité

- Ne jamais publier les fichiers `.env` sur GitHub.
- Ne jamais publier les mots de passe et les clés JWT.
- Ne pas utiliser `docker compose down -v`.
- Ne pas exécuter `prisma migrate reset` sur une base existante.
- Ne pas réexécuter le seed global sur une base existante.

## 11. Documentation

- [Conception](Conception.md)
- [Conception de la base de données](conception_BD.md)
- [Documentation API](documentation_api.md)
- [Guide API NestJS](GUIDE_API_NESTJS.md)
- [Documentation Backend](backend/README.md)
- [Documentation Frontend](frontend/README.md)
- [Catalogue universitaire](infrastructure/catalogue/README.md)
- [SA-51 — Lancer et tester la recherche RAG](docs/guides/RAG_SA-51.md)
