# Correctif Ahlem — SA-52 et SA-56

Base : develop `ea2fc00`. Décompresser à la racine du projet existant, sur une branche de travail propre après sauvegarde et vérification des différences éventuelles depuis ce commit. Cette archive est indépendante de celle d'Omar : aucun fichier commun. Elle ne touche ni à l'orchestration de Hadil, ni aux migrations, ni au modèle Qwen3 1.7B / E5 / pgvector, ni aux paramètres de recherche existants.

## Changements

- Réponse ciblée pour les questions explicites sur une formation présente dans une liste documentée (exemple : « L'IIT propose-t-il une formation en Génie Informatique ? » → confirmation courte avec citation). Filtrage des licences lorsque la question demande les licences. Si la formation n'est pas dans la liste, pas de confirmation inventée. Mise en forme des listes sans écraser les retours à la ligne.
- Filtrage additionnel des passages d'un autre établissement quand la question mentionne explicitement IIT/ISA/ISB. Les documents généraux doivent mentionner un établissement demandé. Conserver l'abstention, les IDs et extraits complets des sources. Le LLM peut proposer facultativement une citation exacte courte ; elle n'est utilisée que dans les cas simples de langue/durée, si elle correspond à une ligne source complète et sans marque de restriction. Pas de paraphrase libre non vérifiée. Les autres réponses restent extractives : cette correction n'est pas un générateur général de synthèses, et les listes structurées non reconnues peuvent encore être trop longues.
- Benchmark SA-56 : conserver les métriques de recherche et de citations ; ajouter la couverture lexicale du texte réellement affiché et la liste des sources citées. Cette couverture est un indicateur reproductible, pas une mesure sémantique de faithfulness. Les 70 cas restent inchangés ; aucun résultat nouveau n'est inventé. Ne pas comparer un score de couverture lexicale à une précision de recherche.
- Ne pas modifier la persistance des sources ou le filtre SQL sans défaut constaté. Vérifier ces comportements avec des tests d'intégration. Les 9 nouveaux tests isolés passent dans l'environnement de préparation avec un LLM simulé ; la suite complète, Ollama réel et le benchmark restent à exécuter.

## Installation

Depuis la racine du dépôt, conserver les `.env`, Docker et Ollama démarrés. Après remplacement : `git status --short`, `git diff --check`.

| Action | Windows PowerShell | Ubuntu |
|---|---|---|
| Reconstruire | `python infrastructure/team.py sync` | `python3 infrastructure/team.py sync` |
| Vérifier | `python infrastructure/team.py check` | `python3 infrastructure/team.py check` |
| Tests RAG | `docker exec -e SC_DOCUMENT_WORKER=0 smartcampus-team-ai-service python -m unittest tests.test_rag tests.test_rag_focus -v` | même commande |

Attendu : 21 tests (12 existants + 9 nouveaux), si aucune autre modification n'est intervenue. Un échec doit être analysé avant validation. Aucun reset.

## Recette réelle

Le document Markdown `SmartCampus_Test_RAG_IIT` de Mariem permet de reproduire les questions ci-dessous s'il est toujours publié. Si absent, demander un corpus ou créer le document technique à partir du catalogue avec la procédure validée par Mariem ; ne pas utiliser de données académiques fictives comme sources officielles.

- « L'IIT propose-t-il une formation en Génie Informatique ? » → confirmation concise + source (si passage retrouvé et validé).
- « Quelles licences sont proposées par l'IIT ? » → licences seules + source (si passage retrouvé et validé).
- « Quelles sont les formations proposées par l'IIT ? » → liste lisible + source.
- « Quel est le prix exact des études à l'IIT ? » → abstention si montant absent des sources.
- Recharger la page, rouvrir la conversation et se reconnecter : vérifier que le texte et les sources restent visibles. Cliquer sur une source pour vérifier l'extrait et le titre.
- Avec une fiche complète publiée, poser la question sur la langue puis « Et quelles matières y sont enseignées ? ». Vérifier le bon contexte et les références.
- Sur des documents de test : vérifier brouillon, suppression, changement de version, doublons et séparation des établissements. Le script de recette d'Omar teste aussi les états documentaires ; attendre la correction d'Omar pour tester automatiquement son workflow.

## Reproduire le benchmark de 70 questions

Demander le corpus exact à Omar/Ahlem (nom de référence dans RAG_SA-51.md : SmartCampus_RAG.zip, peut être renommé). Mettre ce ZIP sous le nom `SmartCampus_RAG.zip` dans le dossier racine du projet **temporairement** (ne pas l'ajouter à Git). Puis depuis cette racine, Windows/Ubuntu :

```sh
docker cp SmartCampus_RAG.zip smartcampus-team-ai-service:/tmp/SmartCampus_RAG.zip
docker exec smartcampus-team-ai-service python -m app.scripts.evaluate_rag /tmp/SmartCampus_RAG.zip --with-llm
```

Pour sauvegarder le résultat sans perdre l'affichage :

Windows PowerShell : `docker exec smartcampus-team-ai-service python -m app.scripts.evaluate_rag /tmp/SmartCampus_RAG.zip --with-llm | Tee-Object -FilePath rag_results.jsonl`

Ubuntu : `set -o pipefail; docker exec smartcampus-team-ai-service python -m app.scripts.evaluate_rag /tmp/SmartCampus_RAG.zip --with-llm | tee rag_results.jsonl`

L'évaluation utilise les embeddings en mémoire et Ollama local, sans importer de documents dans PostgreSQL. Elle peut prendre du temps sur CPU. Fermer les applications gourmandes, ne pas lancer d'indexation en parallèle. Vérifier le code de sortie (PowerShell `$LASTEXITCODE`, Ubuntu `echo $?` juste après la commande), la présence du résumé, 70 cas, 60 répondables et 10 abstentions, et les erreurs. Ne pas modifier les seuils ou les cas de test uniquement pour obtenir 100 %. Comparer aux résultats de référence en distinguant citations, couverture du texte, erreurs et abstentions. Faire une revue humaine des réponses ciblées (fidélité, concision, pertinence). Retirer la copie temporaire du corpus du dépôt ou la déplacer hors projet avant un commit ; ne pas publier le rapport contenant des données privées sans autorisation. Ne pas déclarer la recette complète réussie tant que les résultats réels ne sont pas disponibles.
