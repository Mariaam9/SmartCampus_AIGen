# SmartCampus AI — Conception et état technique

Ce document distingue l'architecture effectivement présente dans le dépôt des fonctions envisagées dans le backlog. Les mentions « prévue » ou « non disponible » ne signifient pas que le parcours a été implémenté.

## Diagrammes

- [Cas d'utilisation](docs/images/use-case-diagram.png) — source éditable : [use-case-diagram.svg](docs/images/use-case-diagram.svg).
- [Modèle relationnel](docs/images/modele-relationnel-bd.png) — source éditable : [modele-relationnel-bd.svg](docs/images/modele-relationnel-bd.svg).
- [Architecture actuelle et composants séparés](docs/images/System_design.jpeg) — illustration existante (aucune source SVG éditable fournie dans le projet).

## Portée des diagrammes et lecture du backlog

Le diagramme de cas d’utilisation est volontairement **général** : il présente les acteurs et les grands parcours déjà représentés dans le code (visiteur, candidat, responsable et administrateur), sans détailler les tâches du backlog. Les fonctions non disponibles dans les contrôleurs ne sont pas présentées comme opérationnelles.

Le backlog transmis comporte 19 lots fonctionnels (Epics). Les numéros `SA` absents de la séquence des tâches correspondent aux identifiants des Epics ; ils ne constituent pas des tâches manquantes à créer. Le diagramme et la documentation ne déduisent donc aucune tâche supplémentaire de ces écarts de numérotation.

Le modèle relationnel représente les 24 modèles actuellement déclarés dans `backend/prisma/schema.prisma`, et non l’ensemble des besoins futurs du backlog.

## Architecture vérifiée dans le dépôt

| Élément | État constaté | Remarque |
|---|---|---|
| Interface web | React, TypeScript et Vite | Le navigateur appelle le Backend NestJS ; Vite fournit le serveur de développement et son proxy local. |
| API métier | NestJS | Préfixe global `/api`; Prisma est utilisé pour les accès PostgreSQL. |
| Persistance | PostgreSQL via Prisma | Le Compose présent démarre uniquement PostgreSQL. |
| Service FastAPI | Présent, isolé | Routes visibles : `/`, `/api/v1/health` et `/api/v1/test`. Aucun appel Backend vers FastAPI n'est présent dans le parcours de conversation vérifié. |
| pgvector, embeddings, RAG, LangGraph et Ollama | Préparation/dépendances ou architecture cible | Leur présence dans une image Docker, une dépendance ou un document ne prouve pas une intégration dans l'application. Aucun parcours applicatif d'indexation/recherche/réponse RAG n'a été trouvé. |

## Parcours réellement exposés

- Visiteur : création de session puis gestion de conversations avec `x-visitor-token`.
- Candidat : inscription et connexion, profil authentifié, conversations JWT et transfert optionnel de conversations visiteur lors de l'inscription ou de la connexion.
- Responsable : connexion, profil authentifié et établissement associé via `GET /api/auth/me`.
- Admin : création d'un Responsable, consultation de l'endpoint de diagnostic des établissements et accès à ses routes de vérification.
- Catalogue : consultation publique et routes de gestion présentes. Les routes de gestion catalogue ne disposent actuellement pas de garde JWT/rôle : ne pas les considérer comme une interface d'administration sécurisée.

Les API documentaires, de préinscription, d'équivalence, de rendez-vous, de gestion des candidats et de dialogue IA ne sont pas exposées par les contrôleurs actuellement présents. Les détails figurent dans [documentation_api.md](documentation_api.md).

## Références

- Modèle de données : [conception_BD.md](conception_BD.md) et `backend/prisma/schema.prisma`.
- Installation locale : [Readme.md](Readme.md) et [guide d'équipe](docs/guides/Test_sprint1.md).
- Backlog : le PDF de référence transmis pour l'équipe est externe au dépôt et constitue une spécification, pas une preuve d'implémentation.
