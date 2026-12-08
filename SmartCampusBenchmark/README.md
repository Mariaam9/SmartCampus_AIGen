# SmartCampus AI — benchmark LLM (artefacts SA-31 à SA-34)

Ce dossier rassemble un notebook d'évaluation, un manifeste d'exécution, des banques de questions, des tableaux CSV et des figures. Il s'agit d'une expérimentation distincte du service FastAPI applicatif.

## Contenu

- `smartcampus_benchmark.ipynb` : notebook de préparation, exécution et analyse.
- `run_manifest.json` : environnement et paramètres de la dernière exécution consignée, avec date, versions de bibliothèques, modèles et empreintes d'entrées.
- `data/` : questions de benchmark SA-32 et gabarit de validation.
- `results/` : sélections SA-31, détails de comparaison SA-33 et analyses dialectales/fallback SA-34.
- `figures/` : visualisations exportées.

Le manifeste décrit une exécution consignée dans un environnement distinct (Python 3.13 et matériel GPU indiqués dans ce manifeste). Les tableaux et figures sont des résultats expérimentaux attachés à cet environnement ; ils ne prouvent pas une exécution reproductible ici.

## Portée et limites

Les artefacts permettent de consulter des résultats de sélection et d'évaluation de modèles. Ils ne démontrent pas que le Backend appelle un modèle, que FastAPI expose une route de génération, ou que les poids/modèles sont disponibles dans le dépôt. Dans l'état applicatif inspecté, FastAPI expose seulement `/`, `/api/v1/health` et `/api/v1/test`, et le Backend n'appelle pas ce service dans le parcours conversationnel.

Les résultats dépendent des modèles, licences, prompts, questions, paramètres, versions logicielles et matériel inscrits dans le manifeste/notebook. Avant d'en tirer une conclusion de déploiement, relire les méthodes du notebook, vérifier l'intégrité des CSV et reproduire l'expérience dans un environnement contrôlé.

Le notebook contient des commandes de téléchargement de modèles et peut nécessiter des accès réseau ou jetons de fournisseur lorsqu'il est exécuté. Ne publiez pas de token dans le notebook ni dans les sorties.
