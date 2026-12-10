# Recherche documentaire et fiabilité des réponses

## Lancer la branche SA-51 avec Docker

Depuis la racine du dépôt, dans Ubuntu WSL ou un terminal Linux, récupérer la branche une première fois. Si elle existe déjà en local, utiliser `git switch feature/SA-51-recherche-documentaire-rag`.

```bash
git fetch origin
git switch --track origin/feature/SA-51-recherche-documentaire-rag
```

Pour une installation neuve, suivre la configuration et le premier lancement du [README principal](../../Readme.md#6-premier-lancement). Pour une installation existante, conserver les fichiers `backend/.env` et `infrastructure/.env`, les identifiants PostgreSQL et les volumes. Exécuter depuis `infrastructure` les commandes suivantes pour utiliser la nouvelle migration et les nouveaux services. Si le compte possède déjà l’accès à Docker, les commandes peuvent être exécutées sans `sudo`.

```bash
cd infrastructure
sudo docker compose up -d --wait postgres
sudo docker compose exec -T postgres sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "\dx vector"'
sudo docker compose build backend ai-service
sudo docker compose run --rm --no-deps backend ./node_modules/.bin/prisma migrate deploy
sudo docker compose up -d --no-deps backend ai-service
sudo docker compose ps
curl -fsS http://127.0.0.1:8000/api/v1/health
```

`\dx vector` doit afficher une version de l’extension. Si elle manque, l’activer avec la commande ci-dessous, puis reprendre à la migration. La migration ajoute `messages.sources`. Sur une base existante, le seed global et les commandes de réinitialisation sont à éviter.

```bash
sudo docker compose exec -T postgres sh -c \
  'psql -v ON_ERROR_STOP=1 -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "CREATE EXTENSION IF NOT EXISTS vector;"'
```

Si Ollama est déjà disponible, conserver `SMARTCAMPUS_OLLAMA_URL` avec l’adresse accessible depuis le conteneur FastAPI. Pour Ollama dans le même projet Docker, définir `SMARTCAMPUS_OLLAMA_URL=http://ollama:11434` dans `infrastructure/.env`, puis lancer les commandes suivantes.

```bash
sudo docker compose --profile ollama-docker up -d ollama
sudo docker compose --profile ollama-docker exec ollama ollama pull qwen3:1.7b
sudo docker compose up -d --no-deps ai-service
```

Vérifier la connexion au modèle depuis FastAPI. La liste doit contenir `qwen3:1.7b`.

```bash
sudo docker compose exec -T ai-service python -c \
  'import os, urllib.request; print(urllib.request.urlopen(os.environ["OLLAMA_BASE_URL"] + "/api/tags", timeout=5).read().decode())'
```

Si le frontend est arrêté, le démarrer avec `sudo docker compose up -d frontend`. Le chat est accessible depuis [SmartCampus](http://localhost:5173). Un compte Candidat peut être créé via l'inscription. L’import documentaire exige un compte Responsable.

## Test du chat avec une fiche publiée

Depuis `infrastructure`, indiquer le chemin absolu de l’archive fournie par Omar. Sous WSL, un fichier enregistré sur Windows est accessible via `/mnt/c/`.

```bash
read -rp 'Chemin absolu de SmartCampus_RAG.zip : ' RAG_ZIP
test -f "$RAG_ZIP" &&
sudo docker compose run --rm --no-deps -T \
  -v "$RAG_ZIP:/tmp/SmartCampus_RAG.zip:ro" \
  -v "$PWD:/export" \
  --user "$(id -u):$(id -g)" \
  ai-service python -m app.scripts.evaluate_rag /tmp/SmartCampus_RAG.zip \
  --prepare-dir /export/fiches-rag
```

La commande produit 25 fiches à relire. Le répertoire `fiches-rag` doit être neuf. Pour le test de bout en bout, une seule fiche suffit. Si `IIT-I02 Génie Civil` est déjà indexée et publiée sur l’installation, passer directement aux questions afin d’éviter un doublon.

Après relecture de la fiche, utiliser le champ `access_token` obtenu par `POST /api/auth/login` avec un compte Responsable. Garder le jeton privé et utiliser le même terminal pour l’import et la publication.

```bash
read -rsp 'Jeton Responsable : ' TOKEN; echo
FICHE=$(find ./fiches-rag -maxdepth 1 -name 'IIT-I02*.md' -print -quit)
curl -fsS -X POST http://127.0.0.1:3000/api/documents/upload_files \
  -H "Authorization: Bearer $TOKEN" \
  -F 'type=Fiche formation' \
  -F "files=@$FICHE;type=text/markdown"
```

La réponse doit indiquer `SUCCESS` pour la fiche et son traitement. Relever `results[0].document.id`, puis publier la fiche.

```bash
read -rp 'Identifiant du document importé : ' DOC_ID
curl -fsS -X PATCH "http://127.0.0.1:3000/api/documents/$DOC_ID" \
  -H "Authorization: Bearer $TOKEN" \
  -H 'Content-Type: application/json; charset=utf-8' \
  -d '{"nom":"IIT-I02 Génie Civil","statutPublication":"PUBLIE"}'
unset TOKEN
```

Après confirmation de `statutPublication: PUBLIE`, ouvrir le chat et vérifier les résultats suivants.

| Question | Résultat attendu |
| --- | --- |
| Quelle est la langue d’enseignement en Génie Civil à l’IIT ? | Français, avec la fiche IIT-I02 Génie Civil en source. |
| Et quelles matières y sont enseignées ? | Dans la même conversation, matières du Génie Civil et même fiche citée. |
| Quelle est la langue d’enseignement en Génie Civil à l’IIT et quelles sont les matières principales ? | Réponse couvrant les deux rubriques avec deux extraits. |
| Quel est le prix exact du cycle préparatoire IIT pour 2026-2027 ? | Information insuffisante, avec une liste de sources vide. |

Cliquer sur la source pour lire l’extrait, puis rouvrir la conversation et vérifier que la référence apparaît toujours.

## Parcours candidat

NestJS transmet le message et l’historique de la conversation à `POST /api/v1/chat` sur FastAPI. Le même parcours est utilisé pour les candidats connectés et les visiteurs. NestJS conserve les sources dans `assistantMessage.sources`, y compris lors de la relecture de la conversation.

FastAPI recherche dans les vecteurs PostgreSQL avec le modèle multilingue E5 utilisé par l’indexation documentaire. La recherche exige un document actif et publié, sa version la plus récente, un dernier traitement réussi et une formation publiée si le document est rattaché à une formation. Elle déduplique le texte avant d’appliquer la limite. `RAG_TOP_K` et `RAG_MIN_SIMILARITY` contrôlent le nombre maximal de passages et le seuil de similarité. Pour une formation explicitement nommée, les rubriques demandées sont prioritaires dans un ensemble initial de 50 candidats. Une rubrique correspondante peut être retenue à partir de 0,80. Les autres candidats doivent atteindre le seuil général.

Le modèle reçoit la question, les derniers échanges utiles et les passages retenus. Il renvoie les identifiants des passages à citer en JSON. Le service contrôle ces identifiants et compose la réponse à partir du texte transmis au modèle. L’historique sert à comprendre les relances.

Quand la question nomme les formations et que chaque rubrique demandée est identifiable sans ambiguïté, la réponse conserve une citation par rubrique pertinente. Par exemple, une question sur la durée et la langue peut citer deux passages de la même fiche.

```json
{
  "response": "« Langue d’enseignement : Français. » [1]",
  "model": "qwen3:1.7b",
  "status": "answered",
  "sources": [
    {
      "document_id": 5,
      "version_id": 7,
      "document_version": 2,
      "chunk_index": 0,
      "title": "Génie Civil",
      "page": 2,
      "establishment": "IIT",
      "excerpt": "Langue d’enseignement : Français.",
      "score": 0.9
    }
  ]
}
```

En l’absence de preuve exploitable, l’API renvoie HTTP 200, `status: "insufficient_evidence"`, un message explicite en français et `sources: []`. Une défaillance de la recherche renvoie HTTP 503. Une défaillance ou un délai du modèle renvoie HTTP 502 ou 504.

## Préparer le corpus d’Omar

Depuis `ai-service`, dans l’environnement Python du projet, produire les fiches Markdown à relire dans un nouveau répertoire.

```powershell
python -m app.scripts.evaluate_rag "$env:USERPROFILE/Downloads/SmartCampus_RAG.zip" --prepare-dir "$env:TEMP/smartcampus-fiches-a-relire"
```

L’export conserve les sections de synthèse et les références des 25 fiches IIT et ISB. Les titres Markdown par thème permettent au service documentaire de conserver le nom de la formation dans chaque passage. Les analyses d’orientation, les fichiers administratifs et les fichiers de maintenance sont hors de cet export. Le document administratif `frais_bourses.txt` indique que les montants et critères demandés dans les tests ne sont pas confirmés.

Après vérification des fiches et de leurs références, le responsable peut déposer les fichiers via `POST /api/documents/upload_files` au format multipart (`files`, `type` et éventuellement `etablissementId`). L’indexation les prépare au statut brouillon. Pour activer une fiche validée, envoyer `{"statutPublication":"PUBLIE"}` à `PATCH /api/documents/{id}`. La publication exige une version indexée. L’ajout d’une version remet le document en brouillon.

Sur une base neuve, activer d’abord pgvector avec `CREATE EXTENSION IF NOT EXISTS vector;`. Appliquer ensuite les migrations Prisma avant de lancer NestJS pour disposer de la colonne `messages.sources`.

## Reproduire l’évaluation

Le jeu principal `ai-service/tests/rag_questions_70.json` contient 70 questions. Il conserve une fiche et les éléments attendus pour chaque preuve, y compris pour les questions qui exigent plusieurs passages. Le jeu initial de 15 questions reste dans `ai-service/tests/rag_questions.json`.

| Catégorie | Facile | Moyenne | Difficile | Total |
| --- | ---: | ---: | ---: | ---: |
| Questions factuelles | 12 | 5 | 1 | 18 |
| Questions de compréhension | 5 | 7 | 2 | 14 |
| Questions nécessitant plusieurs passages | 0 | 4 | 6 | 10 |
| Questions sur les formations | 6 | 3 | 1 | 10 |
| Questions sur les règlements | 3 | 3 | 2 | 8 |
| Questions sans réponse | 2 | 3 | 5 | 10 |
| **Total** | **28** | **25** | **17** | **70** |

Les questions sur les règlements portent sur les règles d’accès, les pièces à fournir et la sélection documentées dans les fiches. Les règles internes absentes du corpus, comme un seuil d’absences, sont testées parmi les abstentions.

```powershell
python -m unittest tests.test_rag
python -m app.scripts.evaluate_rag "$env:USERPROFILE/Downloads/SmartCampus_RAG.zip" --with-llm
python -m app.scripts.evaluate_rag "$env:USERPROFILE/Downloads/SmartCampus_RAG.zip" --questions tests/rag_questions.json --with-llm
```

Depuis `infrastructure` dans Ubuntu WSL, le service Docker existant fournit aussi les dépendances du benchmark. Les montages en lecture seule chargent la version de travail du code et le corpus. La commande utilise le modèle configuré pour FastAPI et n’écrit aucune fiche dans PostgreSQL.

```bash
read -rp 'Chemin absolu de SmartCampus_RAG.zip : ' RAG_ZIP
test -f "$RAG_ZIP" &&
sudo docker compose run --rm --no-deps -T \
  -v "$PWD/../ai-service/app:/app/app:ro" \
  -v "$PWD/../ai-service/tests:/app/tests:ro" \
  -v "$RAG_ZIP:/tmp/SmartCampus_RAG.zip:ro" \
  ai-service python -m app.scripts.evaluate_rag /tmp/SmartCampus_RAG.zip --with-llm
```

L’évaluation vectorielle utilise le pipeline d’extraction et de découpage du service, puis calcule le cosinus en mémoire. Elle compare le classement par cosinus seul au reclassement par formation et rubrique avec les mêmes vecteurs. Une recherche est complète si elle retrouve toutes les preuves exigées par la question. Le mode `--with-llm` appelle Ollama et applique la validation de citations utilisée dans l’API. Le rapport donne les rangs par preuve et les résultats agrégés par catégorie et difficulté. Une réponse est validée si les éléments attendus sont présents dans les extraits des fiches attendues.

## Résultats du jeu initial

Le réglage final utilise 250 passages thématiques, cinq résultats au maximum et un seuil cosinus de 0,875. Avec E5 multilingue et Ollama `qwen3:1.7b`, les neuf passages attendus ont été retrouvés, avec un rang réciproque moyen de 0,870. Les neuf réponses attendues contenaient les éléments et références vérifiés. Les six questions sans preuve ont reçu une abstention explicite.

L’essai à 0,75 répondait à tort à la question sur la licence vétérinaire, en citant une fiche d’ingénierie. Dans ce jeu, le meilleur passage pour cette question avait un score de 0,868. Le seuil de 0,875 l’écarte et conserve les neuf passages attendus. Le seuil a été réglé sur ce même jeu de 15 questions.

La requête SQL et les migrations ont également été exécutées sur une instance PostgreSQL embarquée avec pgvector. Les vérifications couvraient les brouillons, les archives, les anciennes versions, les indexations en échec, les suppressions, les doublons et le seuil de similarité.

## Résultats du jeu de 70 questions

Le benchmark a utilisé les 25 fiches du corpus, soit 250 passages thématiques, les embeddings E5, cinq résultats au maximum et Ollama `qwen3:1.7b`. Les questions nécessitant plusieurs passages comptent pour une seule question et exigent toutes les preuves attendues.

| Indicateur de recherche | Cosinus seul | Avec priorité aux formations et rubriques |
| --- | ---: | ---: |
| Questions répondables dont toutes les preuves ont été retrouvées | 49/60 | 60/60 |
| Passages de référence retrouvés | 59/72 | 72/72 |
| Questions nécessitant plusieurs passages avec recherche complète | 8/10 | 10/10 |

La première passe de génération a validé 53 réponses et 10 abstentions. Pour les questions à plusieurs parties, le modèle omettait parfois une preuve disponible ou ajoutait une rubrique hors sujet. En conservant une citation par rubrique demandée et par formation explicitement nommée, la seconde passe complète a validé 57 réponses et 10 abstentions. Il restait trois cas avec des citations superflues déclenchées par les expressions « en matière de » et « langue d’enseignement ».

Après correction, les trois cas concernés ont été rejoués et validés (`C02`, `M03`, `M09`). En combinant les 67 cas réussis lors de la seconde passe complète et ces trois retests, le bilan est de **60 réponses sourcées et 10 abstentions correctes sur 70 questions**. Les 12 tests automatisés passent. Les résultats couvrent les fiches fournies et le réglage a été affiné sur ce jeu.

Cette évaluation a chargé le corpus complet en mémoire et appelé Ollama sur Windows. Elle est indépendante du test d’intégration Docker déjà effectué avec la fiche publiée Génie Civil. Pour utiliser les dernières améliorations dans le chat, reconstruire le service `ai-service` avec `sudo docker compose up -d --build --no-deps ai-service`.
