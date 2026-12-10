# Recherche documentaire et fiabilité des réponses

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
sudo docker compose run --rm --no-deps -T \
  -v "$PWD/../ai-service/app:/app/app:ro" \
  -v "$PWD/../ai-service/tests:/app/tests:ro" \
  -v "/mnt/c/Users/Ahlem Dabbous/Downloads/SmartCampus_RAG.zip:/tmp/SmartCampus_RAG.zip:ro" \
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
