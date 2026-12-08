# Guide de vérification — API NestJS du catalogue

Ce document concerne uniquement les routes du catalogue visibles dans `backend/src/catalogue`. Il ne décrit pas une API sécurisée de gestion Admin : les opérations `/gestion` ne sont actuellement protégées ni par JWT ni par rôle.

## Routes effectives

NestJS applique le préfixe global `/api` et le contrôleur catalogue est déclaré avec le préfixe `api`. Les routes effectives commencent donc par `/api/api` :

- `GET /api/api/formations` et `GET /api/api/formations/:id` : consultation des formations publiées ;
- `GET /api/api/specialites`, `/programmes`, `/matieres`, `/conditions-admission`, `/prerequis`, `/tarifs` et variantes `/:id` : consultation publique filtrée ;
- `GET /api/api/agent/catalogue` : données catalogue prévues pour un agent ;
- `GET /api/api/gestion/:resource` et `GET /api/api/gestion/:resource/:id` : consultation de gestion incluant les états non publics ;
- `POST`, `PATCH` et `DELETE /api/api/gestion/:resource...` : opérations de gestion ;
- `GET /api/api/programmes/:id/matieres` et les routes `/gestion/programmes/:id/matieres` : lecture ou modification d'associations.

Les ressources acceptées sont `formations`, `specialites`, `programmes`, `matieres`, `conditions-admission`, `prerequis` et `tarifs`. Les listes acceptent pagination, recherche, tri et filtres prévus par `ListQueryDto`. Les DTO refusent les champs inconnus via le `ValidationPipe` global.

## Sécurité

Les GET publics limitent les résultats selon le statut de publication et, pour tarifs/conditions, la période de validité. Les routes `/gestion` renvoient aussi les données de gestion et exécutent les écritures **sans garde JWT ni contrôle de rôle** dans le contrôleur actuel. Le fait que le Frontend n'affiche pas les formulaires n'empêche pas l'appel direct. Ne pas exposer ces routes à un réseau non fiable.

Cette documentation ne modifie ni ne corrige la sécurité. L'implémentation doit être revue dans `backend/src/catalogue/catalogue.controller.ts` avant tout déploiement.

## Exécuter les contrôles

Les tests unitaires existants se trouvent dans `backend/src/catalogue/catalogue.service.spec.ts` et utilisent un Prisma simulé. Depuis `backend` :

```bash
npm test -- --runInBand src/catalogue/catalogue.service.spec.ts
npm run build
```

La présence d'un test ne confirme pas qu'il a été exécuté dans l'environnement courant. Aucun résultat d'exécution n'est affirmé dans ce guide.

Le script `backend/test-complet-api.ps1` crée, modifie et supprime des enregistrements temporaires, puis génère des rapports sur disque. Sa base doit être jetable et dédiée aux tests. Son URL de base historique ne correspond pas au préfixe catalogue actuel ; ne pas le lancer avant mise à jour et validation séparées. Les captures Postman `test_api/` sont des preuves anciennes, pas une validation des URL actuelles.

Pour la liste complète des routes, paramètres et limites, voir [documentation_api.md](documentation_api.md) depuis la racine du dépôt.
