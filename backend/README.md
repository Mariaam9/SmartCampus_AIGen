# Backend SmartCampus AI

Le Backend est une API NestJS utilisant Prisma et PostgreSQL. Le préfixe global des routes est `/api`; l'API écoute par défaut sur le port défini par `PORT`, ou sur `3000`.

## Configuration locale

Créer `backend/.env` localement avec `DATABASE_URL` et `JWT_SECRET`. Utiliser des valeurs propres à l'environnement et ne jamais committer ce fichier ou recopier ses valeurs dans la documentation. Prisma lit aussi la configuration de `backend/prisma.config.ts`.

PostgreSQL est démarré séparément via `infrastructure/docker-compose.yaml`. Ce Compose ne démarre que PostgreSQL.

## Installer et démarrer

Depuis `backend` :

```bash
npm ci
npx prisma generate
npm run start:dev
```

`npx prisma generate` régénère le client à partir du schéma ; il n'applique pas de migration. La commande `npx prisma migrate status` permet d'inspecter le statut, sans l'appliquer.

## Migrations et seed

L'arbre de travail courant conserve la migration initiale. Deux fichiers SQL de migrations ultérieures sont supprimés localement ; cette situation ne dit pas ce qui est présent dans une branche distante ou enregistré sur une base de données. Une migration historique supprimerait la relation obligatoire `Responsable.etablissementId` : n'appliquez aucune migration sans comparer la branche, le SQL et le registre de la base.

Le seed est configuré explicitement dans Prisma et n'est pas exécuté au démarrage. Il réalise des upserts, met à jour certains comptes Responsable de démonstration et supprime un ensemble ciblé d'anciens comptes de démonstration. Il peut également créer un Admin selon l'environnement. Examinez son effet avant toute exécution.

## Principaux modules

- `src/auth` : inscription Candidat, login, JWT, profil `/api/auth/me` et création d'un Responsable réservée à ADMIN.
- `src/visitor` : sessions et conversations par `x-visitor-token`.
- `src/conversations` : conversations personnelles des Candidats et contrôleur historique visiteur.
- `src/catalogue` : lecture publique et opérations de gestion catalogue.
- `src/app.controller.ts` : diagnostic établissements sous `GET /api/test/database`, réservé à ADMIN.

**Limite de sécurité :** les routes de gestion catalogue sous `/api/api/gestion/...` ne possèdent actuellement pas de guard JWT/rôle. Elles ne sont pas réservées à un Responsable ou Admin malgré leur nom.

Voir [la documentation API à la racine](../documentation_api.md) pour URL effectives, paramètres et réponses connues.

## Tests

Scripts disponibles : `npm test`, `npm run test:e2e`, `npm run build`, `npm run lint`. Les tests unitaires de services utilisent des mocks. Le script `test-complet-api.ps1` réalise des écritures et suppressions temporaires sur la base configurée et génère des rapports ; réservez-le à une base de test jetable. Sa base URL historique est à revoir au regard du préfixe catalogue actuel.
