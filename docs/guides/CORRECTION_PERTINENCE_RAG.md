# Correction de la version locale — pertinence et prompts

Base exacte : SmartCampus_AIGen_Local.zip. Les cinq fichiers sources remplacés par le correctif précédent correspondaient encore à Guardrails ; les modules relevance étaient absents. Le mot « enseignement » était classé comme matières, et la priorité catalogue empêchait le routeur de corriger cette erreur.

## Corrections

- Priorité documentaire FR/EN/AR pour langue d’enseignement et durée de stage. Contrôle du plan catalogue, du dispatcher NestJS, de la boucle agentique et du RAG FastAPI. Même si le modèle propose catalogue ou si un plan ancien est transmis à la boucle, la langue ne peut pas être traitée par le catalogue.
- Filtrage des preuves par formation et établissement ; les certifications DELF/IELTS ne prouvent pas la langue d’enseignement. Abstention si preuve insuffisante.
- Renforcement des prompts AGENT_POLICY et SYSTEM_PROMPT : pertinence, preuves exactes et conservation des qualifications, choix d’outil et arrêt conditionnel. Les deux prompts sont envoyés avec role=system. Les garde-fous déterministes et la validation JSON restent en place.
- Certaines demandes mixtes (langue + frais par exemple) demandent des questions séparées, sans inventer de réponse. Ce n’est pas une solution universelle de compréhension sémantique.

## Tests exécutés sur la version locale corrigée

69 tests Node purs et 49 tests Python ciblés : 118 réussis. Test de la formulation exacte, faux choix du LLM, ancien plan, absence de RAG et preuve présente/absente. Les preuves et sorties LLM sont simulées. Non exécutés : compilation complète NestJS/React, test Hadil sur dist, tests API RAG et indexation nécessitant les dépendances absentes (psycopg, sentence-transformers), Docker, PostgreSQL réel, Qwen3 et E5 réels. Aucun fait officiel sur la langue d’enseignement n’est ajouté.

## Installation

Utiliser le patch avec vérification SHA-256 et sauvegarde, plutôt que remplacer le dossier Git. Le ZIP complet part de l’archive locale et conserve tous les autres fichiers. Comme l’archive locale excluait les .env et .env.example, ils ne sont pas inclus ; conserver les fichiers de configuration du PC. Aucune migration, réinitialisation de données ni réindexation n’est nécessaire pour ces changements de code. Ne pas exécuter team.py sync pour ce seul correctif.

Les questions mixtes non couvertes, l’authentification interne FastAPI et le workflow d’éligibilité/entretien final restent distincts.
