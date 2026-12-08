# Vérification du service catalogue

Ce fichier documente les tests et les limites constatées dans l'état actuel du Backend. Il ne certifie pas qu'une commande a été exécutée dans l'environnement local.

## Tests suivis par Git

Le test ciblé `src/catalogue/catalogue.service.spec.ts` vérifie des règles du service catalogue et utilise un Prisma simulé. La suite comprend également les tests auth, contrôleur et le test e2e générique sous `backend/test/`. Aucun de ces fichiers n'est une preuve, à lui seul, d'un test d'intégration sur PostgreSQL.

Depuis le dossier `backend`, les commandes disponibles sont :

```bash
npm test -- --runInBand src/catalogue/catalogue.service.spec.ts
npm run build
```

## Contrats de routes actuels

`main.ts` applique `setGlobalPrefix("api")`; `CatalogueController` est annoté `@Controller('api')`. Les URL effectives ont donc le préfixe double : `http://localhost:3000/api/api/...`. Les URL `/api/formations` et `/api/gestion/...` montrées dans les anciennes captures et dans d'anciennes versions de ce guide sont obsolètes pour le code courant.

Ressources : `formations`, `specialites`, `programmes`, `matieres`, `conditions-admission`, `prerequis`, `tarifs`.

| Opération | URL effective | Accès |
|---|---|---|
| Catalogue public paginé | `GET /api/api/:resource` | Sans authentification ; seules les données publiques sont retournées. |
| Détail public | `GET /api/api/:resource/:id` | Sans authentification ; détail public uniquement. |
| Catalogue agent | `GET /api/api/agent/catalogue` | Sans authentification. |
| Consultation de gestion | `GET /api/api/gestion/:resource[/:id]` | **Sans authentification/guard de rôle**, malgré le nom gestion. |
| Création/modification/suppression | `POST/PATCH/DELETE /api/api/gestion/:resource...` | **Sans authentification/guard de rôle**. |
| Matières d'un programme | `GET /api/api/programmes/:id/matieres` | Sans authentification. |
| Associer/retirer une matière | `POST/DELETE /api/api/gestion/programmes/:id/matieres...` | **Sans authentification/guard de rôle**. |

Les query params disponibles comprennent `page`, `limit`, `search`, `sortBy`, `order` et des filtres dépendants de la ressource. Les listes renvoient `{ data, pagination }`. L'API utilise le `ValidationPipe` global et des validations de ressource/identifiant.

## Risque d'autorisation

Les routes `/api/api/gestion/...` ne possèdent pas les guards JWT/roles observés dans `catalogue.controller.ts`. Elles donnent accès aux brouillons/archives ou permettent des écritures. N'interprétez pas les routes publiques comme une gestion réservée à un rôle, et ne les exposez pas au-delà d'un environnement contrôlé.

## Script HTTP existant — attention, modifie la base

`test-complet-api.ps1` n'est pas un test en lecture seule. Il crée des enregistrements temporaires, les modifie, les supprime et écrit des rapports dans `backend/rapports-tests-api/`. Il prétend préserver les données préexistantes, mais utilise des écritures et doit être lancé uniquement contre une base de test jetable après vérification de sa cible.

En outre, son URL de base historique assemble `/api` avec les chemins `/gestion/...`, ce qui ne correspond pas au chemin `/api/api/...` déduit des contrôleurs actuels. Le script n'est pas déclaré compatible tant que son URL n'a pas été revue et que les routes ne sont pas protégées.

## Interprétation des anciennes captures

Les images `test_api/` montrent des requêtes Postman vers `/api/gestion/...` et des réponses ponctuelles. Elles ne garantissent ni le préfixe actuel ni l'état de l'API dans une autre branche ou un autre serveur. Leur date et leur commit d'origine ne sont pas identifiés par le dépôt.
