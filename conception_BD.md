# Conception de la base de données SmartCampus AI

## 1. Source de vérité et statut

Le modèle décrit ici est celui de `backend/prisma/schema.prisma` dans l'arbre de travail audité. Il décrit la structure attendue par Prisma, pas l'état courant d'une base PostgreSQL. Aucune connexion à une base n'est faite par ce document et la présence d'une migration ne prouve pas son application.

Le diagramme relationnel PNG est généré à partir de la source éditable [modele-relationnel-bd.svg](docs/images/modele-relationnel-bd.svg). Le diagramme de cas d'utilisation est également disponible en [PNG](docs/images/use-case-diagram.png) et en [source SVG](docs/images/use-case-diagram.svg). Les diagrammes représentent respectivement les 24 modèles Prisma actuels et la vision fonctionnelle globale du projet. `System_design.jpeg` reste l'architecture cible.

## 2. Inventaire des modèles

Le schéma comprend 24 modèles :

| Domaine | Modèles |
|---|---|
| Catalogue académique | `Etablissement`, `Formation`, `Specialite`, `Programme`, `Matiere`, `ProgrammeMatiere`, `ConditionAdmission`, `Prerequis`, `Tarif` |
| Comptes | `User`, `ProfilAcademique`, `Candidat`, `Responsable` |
| Sessions et conversations | `VisitorSession`, `Conversation`, `Message` |
| Démarches | `Preinscription`, `Equivalence`, `RendezVous`, `Entretien` |
| Documents | `Document`, `DocumentVersion`, `TraitementDocument`, `DocumentChunk` |

Le diagramme expose les attributs scalaires, types Prisma, nullabilité, clés et liens déclarés. Les clés primaires sont signalées `PK`, les clés uniques `UQ` et les clés étrangères `FK`. Les enums du schéma couvrent les rôles, statuts de publication/candidature, états des démarches, statuts documentaires, traitements et rôles de message. La source DOT et le SVG sont fournis pour conserver une version éditable du diagramme.

Le diagramme est généré à partir du schéma Prisma actuel : il ne doit pas être interprété comme la réalisation de toutes les fonctionnalités du backlog. Les identifiants `SA` absents dans la numérotation des tâches désignent des Epics et ne sont pas des tâches manquantes.

## 3. Relations principales et actions référentielles

Les cardinalités ci-dessous déduisent le côté un-à-plusieurs d'après la FK, son caractère nullable et les contraintes `@unique`/`@@id` du schéma. `1` désigne une relation obligatoire du côté FK ; `0..1` une FK nullable/unique ; `0..N` une collection inverse. Les actions décrites sont celles déclarées dans les relations Prisma et générées dans la migration initiale.

| Relation | Cardinalité | Suppression déclarée |
|---|---|---|
| Etablissement → Formation | 1 → 0..N | Cascade |
| Formation → Specialite | 1 → 0..N | Cascade |
| Formation → ConditionAdmission | 1 → 0..N | Cascade |
| Formation → Prerequis | 1 → 0..N | Cascade |
| Formation → Tarif | 1 → 0..N | Cascade |
| Specialite → Programme | 1 → 0..N | Cascade |
| Programme → ProgrammeMatiere | 1 → 0..N | Cascade |
| Matiere → ProgrammeMatiere | 1 → 0..N | Cascade |
| User → ProfilAcademique | 1 → 0..1 | Cascade |
| User → Candidat | 1 → 0..1 | Cascade |
| User → Responsable | 1 → 0..1 | Cascade |
| Etablissement → Responsable | 1 → 0..N | Cascade |
| User → VisitorSession | 1 → 0..N ; `VisitorSession.userId` est facultatif | SetNull |
| User → Conversation | 1 → 0..N ; `Conversation.userId` est facultatif | SetNull |
| VisitorSession → Conversation | 1 → 0..N ; `Conversation.visitorSessionId` est facultatif | SetNull |
| Conversation → Message | 1 → 0..N | Cascade |
| Candidat → Preinscription | 1 → 0..N | Cascade |
| Formation → Preinscription | 1 → 0..N | Restrict |
| Preinscription → Equivalence | 1 → 0..N | Cascade |
| Preinscription → RendezVous | 1 → 0..N | Cascade |
| Responsable → RendezVous | 1 → 0..N | Restrict |
| RendezVous → Entretien | 1 → 0..1 | Cascade |
| Etablissement → Document | 1 → 0..N | Cascade |
| User → Document via `uploadedBy` | 0..1 uploader par document ; 1 → 0..N documents | SetNull |
| Document → DocumentVersion | 1 → 0..N | Cascade |
| DocumentVersion → TraitementDocument | 1 → 0..N | Cascade |
| DocumentVersion → DocumentChunk | 1 → 0..N | Cascade |

La liaison `ProgrammeMatiere` matérialise le N:N entre programmes et matières à l'aide d'une clé primaire composée. Les versions de document sont uniques par `(documentId, version)` et les chunks par `(documentVersionId, chunkIndex)`. `User.email`, les codes d'établissement et de matière, les FKs 1:1 et `Entretien.rendezVousId` portent les contraintes d'unicité déclarées dans le schéma.

## 4. Relations obligatoires à conserver

`Responsable.etablissementId Int` est non nullable. `Responsable.etablissement` pointe vers `Etablissement`, et `Etablissement.responsables` fournit la relation inverse. `@@index([etablissementId])` est déclaré. La migration initiale crée la colonne `NOT NULL`, sa FK vers `etablissements(id)` et son index.

`VisitorSession` contient `id`, `sessionToken`, `createdAt`, `expiresAt`, `lastActivityAt`, `messageCount Int @default(0)` et `userId?`. Le champ `messageCount` est un entier initialisé à zéro par défaut.

## 5. Limites et contraintes non garanties

- `Conversation.userId` et `Conversation.visitorSessionId` sont tous deux facultatifs. Les parcours applicatifs vérifiés créent une conversation avec une seule de ces relations et le transfert visiteur vers candidat renseigne `userId` tout en mettant `visitorSessionId` à `null`. Aucune contrainte SQL CHECK ne garantit toutefois cet invariant pour toutes les écritures : une conversation sans propriétaire ou avec les deux relations renseignées reste structurellement possible.
- `VisitorSession.userId` est facultatif afin de permettre le rattachement à un compte. L'unicité de cette relation n'est pas imposée.
- La présence des modèles `Document`, `Preinscription`, `Equivalence`, `RendezVous` et `Entretien` ne signifie pas que leurs API ou parcours métier sont implémentés.
- Le schéma ne comporte pas de type colonne vectoriel ni de champ d'embedding. `DocumentChunk.metadata` est un JSON ; cela ne constitue pas une recherche vectorielle.
- Les actions de cascade sont celles du modèle et de la migration SQL initiale ; elles ne prouvent pas l'état physique d'une base non interrogée.

## 6. Besoins métier à modéliser

Le diagramme relationnel distingue les 24 modèles Prisma actuels des besoins du backlog qui n'ont pas encore de structure explicite dans le schéma. Ils ne sont pas représentés comme des tables existantes et leurs clés ou cardinalités restent à concevoir :

- créneaux de disponibilité distincts des rendez-vous réservés (SA-75) ;
- association des pièces justificatives déposées par un candidat à son dossier ou à sa demande d'équivalence (SA-70) ;
- détails de comparaison des matières, taux indicatif et rapport d'équivalence (SA-71/72) ;
- banque de questions, réponses successives, progression et critères d'évaluation d'entretien (SA-78/80) ;
- association explicite des documents aux formations (SA-42) ;
- représentation et stockage des embeddings, à définir en fonction du choix de base vectorielle (SA-45/46).

Ces écarts sont des besoins à modéliser, pas des tables Prisma déjà présentes. Le backlog ne suffit pas à arrêter seul les cardinalités et attributs de ces futurs modèles.

## 7. Historique des migrations dans le dépôt

La migration initiale `20261118212508_init_database` crée les 24 tables, 10 enums, clés étrangères et index, dont la relation Responsable–Etablissement. Elle ne crée pas `VisitorSession.messageCount`.

La séquence des migrations et le schéma courant doivent être distingués :

| Migration | Effet décrit par son SQL | État dans l'arbre de travail audité |
|---|---|---|
| `20261122132003_add_visitor_session_message_count` | Ajoute `visitor_sessions.messageCount NOT NULL DEFAULT 0` | Le fichier SQL est présent dans l'arbre de travail et son effet correspond au champ du schéma courant. Son application dans une base n'est pas établie ici. |
| `20261122175717_remove_responsable_etablissement` | Supprime la FK, l'index et la colonne obligatoire `responsables.etablissementId` | Le fichier SQL est supprimé localement car son effet contredit le modèle métier. Cette absence ne permet pas de conclure si la migration est partagée ou appliquée dans un environnement. |

La migration initiale ne crée pas `VisitorSession.messageCount`; la migration dédiée l'ajoute. La migration de suppression de la relation Responsable–Etablissement ne doit pas faire partie d'une séquence destinée à conserver le schéma métier. L'état de chaque base, le registre `_prisma_migrations` et le partage des migrations doivent être vérifiés séparément avant toute opération. Ne pas appliquer une version qui supprimerait `etablissementId`.

## 8. Seed

Le seed est une commande explicite, pas une action automatique du démarrage NestJS. Il crée ou met à jour des données du catalogue et des comptes de démonstration, met à jour les comptes Responsable ciblés et supprime certains anciens comptes de démonstration identifiés par e-mail. Ne l'exécuter qu'après revue de son périmètre et de la base ciblée. Il ne faut pas le présenter comme un simple insert sans effet sur les données existantes.

## 9. Références

- Modèle : `backend/prisma/schema.prisma`.
- Migration initiale : `backend/prisma/migrations/20261118212508_init_database/migration.sql`.
- Config Prisma : `backend/prisma.config.ts`.
- Seed : `backend/prisma/seed.ts`.
- Compose PostgreSQL : `infrastructure/docker-compose.yaml`.
- [Diagramme relationnel PNG](docs/images/modele-relationnel-bd.png) et [source SVG](docs/images/modele-relationnel-bd.svg).
- [Diagramme de cas d'utilisation PNG](docs/images/use-case-diagram.png) et [source SVG](docs/images/use-case-diagram.svg).
