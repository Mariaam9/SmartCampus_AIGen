# Catalogue commun — SmartCampus AI

Même catalogue de référence pour les quatre membres, dans leur PostgreSQL Docker local. Pas de cloud, pas de VPN, pas de synchronisation en temps réel. Conserver le volume `infrastructure_postgres_data`.

## Projet existant
Depuis `infrastructure/`, exécuter `bash catalogue.sh update`. Sauvegarde PostgreSQL avant tout peuplement, vérification du schéma existant, compilation des images et mise à jour des seules données académiques par une transaction Prisma. Les comptes, conversations, dossiers et volumes ne sont pas réinitialisés. Ne jamais lancer le seed global sur cette base. Vérifier que personne ne modifie le catalogue simultanément. Les données contrôlées précédemment sont attendues dans l'état de l'audit du 6/12/2026.

## Nouveau clone
`bash catalogue.sh init` génère les deux fichiers .env locaux s'ils sont tous deux absents, crée l'extension pgvector, applique les migrations existantes, exécute le seed initial et lance les services. Refuse une base non vide. Aucun fichier .env existant écrasé. Les identifiants admin sont dans backend/.env, ne pas partager. Les comptes de démonstration historiques du seed sont inchangés ; réservés au développement. Ollama local reste celui de la configuration actuelle, le service IA n'est pas modifié. Aucune garantie de réponse du LLM tant que son intégration n'est pas réalisée.

## Test de reproductibilité
`bash catalogue.sh test` crée une base temporaire distincte dans PostgreSQL Docker, active pgvector, applique les deux migrations existantes et lance deux fois le seed catalogue-only. Vérifie 3 établissements, 32 formations, 22 regroupements/spécialités, 46 programmes, 796 matières et associations, 28 tarifs publiés et zéro compte. Supprime uniquement la base temporaire créée par le script. `bash catalogue.sh verify` affiche les compteurs de la base actuelle sans modification.

Sur une base existante issue de l'audit : 796 matières liées et 20 anciennes matières orphelines attendues, 28 tarifs publiés et deux archives ; autres ajouts historiques éventuels conservés. Ne pas confondre égalité du catalogue de référence et copie de l'historique personnel.

## Limites
Les données manquantes sont détaillées dans A_VERIFIER.md. Les crédits et coefficients non communiqués restent NULL. Les options et versions alternatives sont identifiées dans les descriptions, sans modifier le modèle Prisma. Les identifiants de matières non publiés sont des codes techniques internes. Les chiffres calculés sont indicatifs. Les scripts ont été préparés pour Docker ; l'environnement de livraison ne possède pas le moteur Docker, ni les dépendances npm complètes. Les tests réels Docker et navigateur doivent être exécutés sur le poste de l'équipe. Ne pas utiliser `docker compose down -v` ni `prisma migrate reset`.
