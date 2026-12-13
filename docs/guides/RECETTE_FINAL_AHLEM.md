# SmartCampus AI — livraison Omar + Ahlem, Sprint 2

> Ce document décrit la livraison **commune complète**. L’intégration locale du ZIP Ahlem contient le RAG et les outils d’évaluation. L’installateur commun, le worker et les scripts d’indexation d’Omar nécessitent sa livraison séparée. Pour exécuter les tests disponibles dans ce projet, suivre la [recette SA-52/SA-56](RECETTE_SPRINT2_AHLEM.md).

## Périmètre

Omar : SA-41/42, SA-44/45/46, SA-48/49/50 (corrections documentaires déjà validées sur le PC de Mariem), extension de synchronisation du catalogue SQL. Ahlem : SA-53/54/55/57/58 (corrections RAG existantes, récupération structurée depuis le même index, évaluation réelle). OCR : hors Sprint 2.

La livraison ne contient ni seed de remplacement, ni migration, ni fichier `.env`, ni dump, ni corpus privé, ni nouveaux services Docker. Elle ne remplace pas les tâches de Hadil ou Mariem. Le fichier commun `routes.py` possède deux variantes : l'installateur conserve automatiquement la variante avec l'endpoint de comparaison académique si cet endpoint est déjà installé. Aucune action Git.

## Architecture

Un seul worker (`document_worker.py`) avec son verrou PostgreSQL existant. Les documents PDF/DOCX sont traités comme auparavant. Quand la file documentaire est disponible, le même worker vérifie le catalogue public et réutilise `chunk_document`, `generate_embeddings` et `save_document_chunks`. Modèle E5 multilingual small, dimension 384, CPU, PostgreSQL 17 + pgvector, Qwen3 1.7B inchangés.

`catalogue_indexer.py` lit uniquement les tables académiques autorisées. Une fiche de liste par établissement et une fiche par formation publiée ; sections avec identifiants de provenance. Les fiches système `SMARTCAMPUS_CATALOGUE_AUTO_V1` utilisent les tables `documents`, `document_versions`, `traitements_documents`, `document_chunks`. Pas de fichier physique à importer : `catalogue://...` est une référence interne. Les responsables ne peuvent pas créer/modifier ces fiches système par l'API documentaire. Les dossiers candidat ne sont jamais lus. Les versions et tentatives sont historisées, une empreinte stable évite la réindexation inutile, les nouveaux vecteurs remplacent les anciens après succès. Les échecs restent non publiés et sont retentés au prochain passage. Les modifications de catalogue ne sont pas instantanément visibles : passage périodique (60 secondes par défaut après une passe, ou après les jobs documentaires) + calcul d'embeddings. Les tarifs/conditions invalides ou dépubliés et les formations non publiées sont exclus à la recherche. Les changements de contenu peuvent être visibles avec retard jusqu'à la détection du changement. Ne pas désactiver le worker en exploitation. Les anciens documents officiels, y compris le document de test IIT, sont conservés.

Ahlem : recherche vectorielle existante et filtrage par établissement, type de preuve, année pour les questions structurées explicites et reconnues. Pour ces questions, réponse extractive ou comptage à partir des passages indexés; aucun entraînement LLM ni conversion de devises. Les questions documentaires continuent par le RAG/Qwen. En cas de données ambiguës/manquantes, abstention. Les formulations complexes, multilingues et les seuils de retrieval restent à évaluer. La réponse du chatbot principal peut être produite directement par l'outil catalogue de Hadil : ce n'est pas le test du RAG. Le benchmark fourni interroge donc directement FastAPI.

## Installation (Ubuntu / WSL, depuis la racine du projet)

Docker doit être démarré, version commune de develop récupérée, données de référence déjà installées (3,32,22,46,881,881,59). Conserver `.env` et volumes de l'environnement `smartcampus-team`. Sur une installation neuve, `python3 infrastructure/team.py sync` initialise le catalogue. Le ZIP ne remplace pas cette étape. Il fonctionne avec les 8 migrations de develop ou les 10 migrations après Hadil/Mariem. Ne jamais réinitialiser la BD. Précontrôle sur une copie de référence, pas sur un dépôt divergent.

```bash
cd ~/Bureau/SmartCampus_AIGen
PROJECT="$PWD"
# Adapter le chemin du ZIP si téléchargement Windows : /mnt/c/Users/<utilisateur>/Downloads/...
ZIP="$HOME/Téléchargements/SmartCampus_Omar_Ahlem_Final_Sprint2.zip"
DEST="$HOME/Bureau/SmartCampus_Omar_Ahlem_Final_Sprint2"
mkdir -p "$DEST"
unzip "$ZIP" -d "$DEST"
python3 "$DEST/apply_omar_ahlem.py" --project "$PROJECT"
```

En cas de STOP, envoyer les écarts et ne pas forcer. Si OK :

```bash
python3 "$DEST/apply_omar_ahlem.py" --project "$PROJECT" --apply
cd "$PROJECT"
git diff --check
python3 - <<'PY'
import sys
sys.path.insert(0, 'infrastructure')
import team
team.config()
team.dc('up', '-d', '--build', '--no-deps', 'backend', 'ai-service', 'frontend')
PY
```

Les sauvegardes de fichiers sont dans `~/SmartCampus_Backups/sprint2-omar-ahlem/`. Le rebuild des trois services est recommandé pour une remise commune, sans reseed ni nouvelle migration. Pas de `docker compose down -v`, `prisma migrate reset`, `git add`, commit, push ou merge.

## Recette

1. Vérifier le modèle d'embedding existant et les services :

```bash
docker exec smartcampus-team-ai-service python -c "from app.services.embedding_service import get_embedding_info; print(get_embedding_info())"
docker exec smartcampus-team-frontend npm run build
docker exec -e SC_DOCUMENT_WORKER=0 smartcampus-team-ai-service python -m unittest tests.test_rag tests.test_rag_focus tests.test_catalogue_indexing -v
```

Attendu : 35 tests (21 précédents + 14 nouveaux) si l'environnement réel est conforme. 23 tests purs (14 nouveaux + 9 FocusTests) exécutés avec frontières DB/ML simulées pendant la préparation ; les tests API, le client Prisma, le vrai PostgreSQL/pgvector et Ollama ne sont pas disponibles dans l'environnement de préparation.

2. Le worker commence automatiquement à indexer le catalogue dès le démarrage. Contrôler l'index sans lancer un autre worker :

```bash
docker exec smartcampus-team-ai-service python -m app.scripts.index_catalogue --wait --timeout 1800
```

Attendu pour le catalogue actuel : 35 fiches système (32 formations + 3 établissements), 0 pending, 0 obsolete, 0 invalid_vectors, chaque établissement couvert. Le nombre de chunks dépend du contenu et du chunker, il n'est pas prédéterminé. Si le délai est dépassé : `docker logs --tail 100 smartcampus-team-ai-service`. Ne pas recréer les tables.

3. Vérifier l'idempotence, puis la synchronisation d'un ajout, d'une modification, d'un retrait :

```bash
docker exec smartcampus-team-ai-service python -m app.scripts.index_catalogue --wait --verify-idempotence --timeout 1800
docker exec smartcampus-team-ai-service python -m app.scripts.test_catalogue_sync --run
```

Le second test crée un établissement et une formation fictifs temporaires, change la durée, archive puis nettoie uniquement cet établissement en `finally`. En cas de terminaison forcée, le code unique affiché `RECETTE_...` permet de repérer le résidu ; ne pas supprimer de données existantes. Ne pas faire de modifications catalogue en parallèle pendant ces deux tests. Ne pas exécuter sur une BD de production.

4. Recette documentaire Omar (crée puis retire des documents de test) :

```bash
python3 tests/sprint2_omar/recette.py
```

5. Benchmark réel Ahlem (15 scénarios gelés sur le catalogue de référence, aucune écriture métier) :

```bash
python3 tests/sprint2_omar_ahlem/benchmark_rag_db.py --output /tmp/benchmark_catalogue_rag.json --strict
```

Rapport JSON : hit@10 et MRR de la recherche brute `/search`, couverture des réponses et des citations, abstentions, erreurs HTTP, latence. Le résultat lexical ne prouve pas la faithfulness sémantique. Le test ne suppose pas que les 15 cas passent ; les échecs sont rapportés, pas masqués. `--strict` retourne un code non nul si un cas de réponse échoue. Une vérification qualitative des sources est indispensable. Le benchmark historique de 70 questions et l'évaluateur d'Ahlem sont inclus, mais l'archive exacte `SmartCampus_RAG.zip` n'a pas été fournie : elle reste nécessaire pour reproduire son benchmark historique. Ne pas réutiliser ses scores comme des mesures du nouveau catalogue.

6. Non-régression Hadil/Mariem : si intégrées, les recettes existantes restent disponibles. Le test Mariem crée des données fictives conservées (voir son guide), ne pas le relancer uniquement pour cette livraison sans nécessité.

## Limites / critères de clôture

La préparation du ZIP ne valide pas l'exécution réelle de la synchronisation ni les métriques RAG. Valider les tests ci-dessus sur le PC local avant de clôturer les SA. Le catalogue publié peut contenir des réserves (devise ISB non confirmée, année 6 ISA absente, tarifs non mappés). Ces lacunes ne doivent pas être inventées. L'index reproduit les sources du catalogue public, pas les documents PDF originaux non importés. Chaque ordinateur reconstruit son propre index sur sa BD locale ; aucune réplication de fichiers privés. Les fichiers du corpus officiel complémentaire doivent être importés et publiés séparément. Le scan par hash est un choix d'architecture de développement local, pas une garantie de cohérence temps réel ou de sécurité de production.
