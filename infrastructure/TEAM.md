# SmartCampus — environnement commun de développement local

Ce mode optionnel utilise les migrations et le catalogue versionnés dans Git. Chaque ordinateur a sa propre base `smartcampus` et ses propres volumes Docker. Il ne réplique pas les conversations, documents ou modifications faites dans une autre base. Ne pas utiliser en production.

## Avant la première utilisation

- Git, Python 3, Docker Engine ou Docker Desktop (conteneurs Linux), Compose V2, Ollama local déjà configuré pour les conteneurs, Qwen3 1.7B déjà téléchargé.
- Sauvegarder/commiter le travail en cours. Arrêter les anciens conteneurs SmartCampus depuis l'ancien dossier `infrastructure/` avec `docker compose stop`. Ne supprimer aucun volume.
- Cloner la version intégrée dans `develop` dans un **nouveau dossier** `SmartCampus_Equipe`, sur le même ordinateur. Ne pas copier les anciens `.env`, ni les dossiers de dépendances. La nouvelle configuration est générée automatiquement par `catalogue/init_env.py`.
- Depuis la racine du nouveau clone, exécuter `python3 infrastructure/team.py sync` (Linux) ou `python infrastructure/team.py sync` (Windows PowerShell).

Les conteneurs de ce mode commencent par `smartcampus-team-`. Les volumes `smartcampus-team_*` sont distincts des anciens volumes. Le port PostgreSQL hôte est celui généré dans le nouveau `.env` (5434 par défaut), les ports applicatifs restent 3000, 5173, 8000. Si ces ports sont occupés, arrêter les services qui les utilisent après les avoir identifiés. Les secrets DB/JWT restent propres à chaque ordinateur. Ne pas réutiliser un autre clone avec des secrets différents pour le même projet Compose et ses volumes.

## Commandes communes

Depuis la racine du nouveau clone :

| Action | Linux | Windows PowerShell |
|---|---|---|
| Initialisation / mise à jour après un pull | `python3 infrastructure/team.py sync` | `python infrastructure/team.py sync` |
| Redémarrage quotidien | `python3 infrastructure/team.py start` | `python infrastructure/team.py start` |
| Vérification | `python3 infrastructure/team.py check` | `python infrastructure/team.py check` |
| Arrêt | `python3 infrastructure/team.py stop` | `python infrastructure/team.py stop` |
| Logs | `python3 infrastructure/team.py logs` | `python infrastructure/team.py logs` |

Dans ce nouveau clone, ne pas lancer `docker compose` sans les options de `team.py` : cela utiliserait l'ancien projet Compose. Le script sélectionne les deux fichiers Compose et le projet `smartcampus-team` explicitement. Pour toute mise à jour de code, faire `git pull --ff-only origin develop` sur la branche develop propre, puis `sync`. Sur une branche de développement, intégrer les changements de develop avec Git avant `sync` si nécessaire.

`sync` vérifie la configuration, reconstruit les images (avec cache Docker), démarre PostgreSQL, arrête les services applicatifs, vérifie l'historique existant, sauvegarde la base déjà initialisée, applique les migrations versionnées, actualise le catalogue et garantit les cinq comptes de démonstration, puis relance les services. Il n'utilise pas `migrate reset` et ne supprime pas de volumes. Les champs académiques gérés par le seed peuvent être réactualisés et les mots de passe des cinq comptes de démo sont rétablis volontairement à chaque `sync`. Les autres comptes restent inchangés. En cas d'erreur, ne pas réinitialiser la base : les applications peuvent rester arrêtées, envoyer les logs. Les sauvegardes PostgreSQL sont privées dans `~/SmartCampus_Backups/smartcampus-team`; les fichiers documentaires ne sont pas inclus dans ces dumps.

`check` contrôle l'historique, l'état des migrations, pgvector, les profils et les hashes des cinq comptes, et affiche les effectifs du catalogue. Il ne constitue pas un test HTTP ou un contrôle exhaustif de dérive du schéma. Tester les connexions dans l'interface et les échanges RAG séparément.

## Comptes de démonstration

URL locale : http://localhost:5173

| Email | Mot de passe |
|---|---|
| test@gmail.com | test2026a |
| admin@smartcampus.tn | admin123456789@ |
| responsable.nau.iit@gmail.com | Demo@2026! |
| responsable.nau.isa@gmail.com | Demo@2026! |
| responsable.nau.isb@gmail.com | Demo@2026! |

Ces identifiants sont des fixtures publiques de test, pas des secrets de production. Les secrets aléatoires du seed standard restent séparés dans les `.env` non versionnés. Ne pas lancer `rotate_demo_passwords.sh` sur l'environnement de démonstration.

## Travail en équipe

Une seule source de vérité versionnée : `backend/prisma/schema.prisma`, `backend/prisma/migrations/` et `backend/prisma/seed.ts`. Ne jamais modifier une migration déjà appliquée, ni exécuter une copie SQL manuellement. Toute évolution du schéma doit ajouter une nouvelle migration relue avec l'équipe. Ne pas publier `.env`, dumps, volumes, uploads privés ou dépendances générées. Les modifications de données de référence doivent être versionnées dans le seed ou dans un import déterministe distinct. Les documents RAG ne sont pas automatiquement synchronisés par ce mode : fournir un corpus autorisé et une procédure d'import/indexation commune.

Pour une base réellement partagée en direct, choisir une seule instance d'intégration (backend + PostgreSQL + documents + IA), accessible par réseau privé. Ne pas connecter quatre backends locaux à la même base tout en laissant leurs documents dans quatre volumes différents. N'ouvrir ni PostgreSQL ni Ollama sur Internet.
