# Mise à jour ISA / ISB — données du 12/12/2026

Base : archive develop 4c0a82d (seed inchangé dans ea2fc00 selon le contrôle antérieur). SHA256 seed avant : `5a6218376cdbb5ca8b2b1ff3f26213dd89a205c5e7dda393be6348f8f5785d15`. Ne remplacer que si le fichier actuel correspond ou après revue du diff.

- 85 modules ISA dans les cinq programmes existants : 15, 15, 17, 20, 18. Les options comptent comme modules proposés, pas comme modules obligatoires. Aucun nouveau programme, spécialité ou formation. Année 6 inchangée.
- 31 tarifs annuels ISB, 7 lignes non rattachées conservées dans le CSV source (à valider). Les quatre parcours Gestion sont nommés dans les libellés de tarif, sans nouvelle relation Prisma. Correspondances nominales proposées, y compris Business Law, à confirmer avec ISB.
- Sources d’origine : Plan d’études architecture.xlsx ; Document_enregistrement_ISB_modifiable.pdf, page 1, DC-RF-01. Les données bancaires du PDF ne sont pas reprises.
- Pas de migration, pas de modification IA ni RAG, pas de changement des comptes. `team.py sync` reconstruit et peuple la BD ; il n’indexe pas automatiquement ces nouvelles données dans le RAG.
- Attendu sur base neuve : 3 établissements, 32 formations, 22 spécialités, 46 programmes, 881 matières et liens, 59 tarifs publiés. Sur une base historique, des lignes supplémentaires peuvent exister.
- `git diff --check`, `python3 infrastructure/team.py sync`, `python3 infrastructure/team.py check`. Tester deux fois le seed avec les mêmes fichiers pour vérifier l’idempotence. Ne pas supprimer de volume.
