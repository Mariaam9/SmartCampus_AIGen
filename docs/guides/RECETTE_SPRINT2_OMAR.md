# Correctif Omar — SA-40, SA-43, SA-47

> **Complément du 17 décembre 2026** : appliquer le ZIP via son script `appliquer.py` sur un worktree propre du dernier develop (commit de référence `829d670`). Suivre `COMMANDES.txt` pour la livraison Git ; les anciennes instructions d’installation ci-dessous sont historiques. Le traitement persistant direct FastAPI renvoie désormais HTTP 410. Ne pas utiliser `team.py sync` sur une base contenant des données réelles.

Base de travail : develop `ea2fc00`. Archive de remplacement, pas le projet complet. Ne pas appliquer par-dessus du travail non sauvegardé. Vérifier d'abord la branche et les éventuelles modifications intervenues depuis ce commit. Décompresser à la racine `SmartCampus_AIGen` en conservant les chemins et accepter le remplacement des fichiers concernés. Le ZIP ne modifie pas Prisma, les migrations, seed, .env, les fichiers Docker, les diagrammes, ni le code de chat d'Ahlem.

## Changements

- SA-40 : vérification de la portée du responsable pour toutes les routes documentaires ; affectation automatique de son établissement ; formation appartenant à cet établissement ; affichage, import, modification des métadonnées, versions, publication/dépublication, retrait, relance depuis le dashboard. Les documents généraux historiques sans établissement restent accessibles à leur auteur seulement dans la gestion administrative ; le rattachement à son établissement lors d'une modification est un choix à valider avec l'équipe. La consultation publique RAG des documents publiés reste indépendante des permissions de gestion. Les responsables ne créent plus de documents généraux par cette API.
- SA-43 : réutilisation des services existants d'extraction PDF textuel / DOCX / TXT / Markdown, chunking, E5-small et pgvector. Pas d'OCR (Sprint 3).
- SA-47 : création transactionnelle d'un traitement EN_ATTENTE pour ajout, modification de métadonnées, nouvelle version et suppression. Worker FastAPI sur la table existante, avec verrou PostgreSQL pour éviter deux workers simultanés et traitement séquentiel, historique, relance après ECHEC. Une nouvelle version ou modification place le document en BROUILLON ; publication explicite après TERMINE. Le retrait logique est immédiat ; les chunks sont nettoyés en arrière-plan. Les fichiers physiques et les anciennes métadonnées sont conservés. Une réindexation réussie retire les anciens chunks ; le stockage existant remplace les chunks de la version de manière transactionnelle. Les traitements worker interrompus peuvent être remis en attente au redémarrage. Ne pas appeler directement l'ancienne API FastAPI de traitement sur un document géré par le worker : utiliser NestJS et le dashboard. Ce dispositif vise le déploiement local mono-instance ; la résistance à tous les scénarios distribués et la reprise après coupure doivent encore être vérifiées.

**Changement de contrat** : `POST /api/documents/upload_files` retourne `QUEUED` et `queued` (succeeded = fichiers acceptés, pas indexés) ; consulter `GET /api/documents/{id}` → `versions[0].traitements[0]` jusqu'à TERMINE/ECHEC. `POST /api/documents/{id}/retry` relance le dernier traitement échoué (y compris nettoyage d'un document supprimé via son ID). L'UI liste les documents non supprimés et affiche les traitements du dernier état de chaque version. Ne pas publier avant la fin du traitement. Les anciens tests/scripts qui exigeaient SUCCESS immédiatement doivent être adaptés.

## Installation et validation

1. Sauvegarder le travail local, vérifier que develop et les fichiers concernés correspondent au commit de référence (ou intégrer les corrections en examinant les différences si la branche a avancé). Sur une branche de travail propre, décompresser le ZIP directement dans le dossier existant. Ne pas remplacer les fichiers d'un autre membre.
2. Depuis la racine : `git status --short` et `git diff --check`. Aucune nouvelle migration.
3. Démarrer Docker et Ollama, conserver les .env actuels. Avec l'environnement commun déjà initialisé, exécuter :

| Action | Windows PowerShell | Ubuntu |
|---|---|---|
| Reconstruire et démarrer | `python infrastructure/team.py sync` | `python3 infrastructure/team.py sync` |
| Vérifier | `python infrastructure/team.py check` | `python3 infrastructure/team.py check` |
| Compiler frontend | `docker exec smartcampus-team-frontend npm run build` | même commande |
| Recette API et BD | `python tests/sprint2_omar/recette.py` | `python3 tests/sprint2_omar/recette.py` |
| Logs du worker | `docker logs --tail 100 smartcampus-team-ai-service` | même commande |

Le build backend est déjà exécuté lors de la construction de son image. Si une commande échoue, ne pas continuer, ne pas réinitialiser la BD. Le script de recette utilise uniquement les comptes de démonstration et la base locale smartcampus-team. Il crée des documents de test marqués RECETTE_<identifiant>, les publie temporairement et les retire en fin de test. Les fichiers et historiques demeurent conservés. Si le script est interrompu, retirer uniquement les documents portant son identifiant. Les deux fixtures PDF/DOCX sont fictives, à ne jamais utiliser dans une base réelle. Le script n'a pas été exécuté ici (Docker absent).

## Recette manuelle frontend

URL http://localhost:5173/auth ; responsable IIT `responsable.nau.iit@gmail.com` / `Demo@2026!`. Ouvrir Documents officiels. Importer un document de test, attendre TERMINE, vérifier qu'il est en BROUILLON, publier ; modifier le nom, attendre la réindexation puis republier ; déposer une nouvelle version, vérifier l'historique, republier ; retirer uniquement ce document de test. Connecter responsable ISA `responsable.nau.isa@gmail.com` / `Demo@2026!` et vérifier qu'il ne voit pas les documents IIT. Ne pas supprimer les documents réels. Vérifier également qu'un brouillon n'apparaît pas dans le RAG.

## Limites et vérifications restantes

Ce ZIP propose les corrections de code. Le contrôle syntaxique TypeScript et Python ne remplace pas la compilation Nest/React ou l'intégration Docker/pgvector. Vérifier la reprise après arrêt/redémarrage d'un traitement et l'absence de doublons en plus de la recette. Le corpus officiel d'Omar doit être fourni séparément ; ce ZIP ne l'invente pas. Les PDF scannés restent hors périmètre. Le dépôt principal n'a pas été modifié. Ne pas déclarer les tâches Done avant la recette complète.
