# Frontend SmartCampus AI

Application React 19 avec TypeScript, React Router et Vite. Les styles sont configurés avec Tailwind CSS et PostCSS. L'application est en français ; elle comprend les espaces Visiteur, Candidat, Responsable et Admin.

## Démarrage

```bash
npm ci
npm run dev
```

Vite démarre normalement sur `http://localhost:5173`. Dans le mode de développement, son proxy `/api` pointe vers `VITE_BACKEND_URL` ou `http://localhost:3000`. Le client API utilise `VITE_API_BASE_URL` si elle est définie, sinon `/api`.

Contrôles disponibles :

```bash
npm run lint
npx tsc --noEmit -p tsconfig.app.json
npm run build
```

## Appels actuellement utilisés

- Auth : inscription Candidat, login, `/api/auth/me`.
- Visiteur : session et conversations avec `x-visitor-token`.
- Candidat : conversations avec JWT.
- Responsable : établissement et formations via les données du profil authentifié.
- Admin : établissements via `/api/test/database` et création d'un Responsable via `/api/auth/register/responsable`.
- Catalogue public : les chemins passés au client sont préfixés par `/api`; le contrôleur actuel ajoute aussi `/api`, donc les URL effectives du catalogue ont `/api/api/...`.

Les protections d'écran du Frontend ne remplacent jamais les permissions Backend. Les routes de gestion catalogue ne sont pas protégées par rôle côté Backend ; l'interface ne les active donc pas.

## Limites d'intégration

Les messages sont persistés par le Backend mais aucun appel du parcours actuel ne produit de réponse IA. La gestion documentaire, les démarches de préinscription/équivalence/rendez-vous, l'entretien et la gestion complète utilisateurs/établissements ne disposent pas des APIs correspondantes constatées. L'interface signale ces fonctions comme non disponibles sans simuler de résultat.

Pour les URL, DTO, rôles et réponses, consulter [documentation_api.md](../documentation_api.md). Pour le lancement des services, consulter [Readme.md](../Readme.md).
