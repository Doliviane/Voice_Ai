# AssistoSolution Dashboard

Dashboard demo multi-cabinets pour une assistante vocale IA medicale.

## Lancer en local

```bash
npm ci
npm run dev
```

Puis ouvrir http://localhost:3000.

## Comptes demo

| Entreprise ID | Email | Mot de passe |
| --- | --- | --- |
| `assistosolution-berlin` | `dolivia@example.com` | `demo123` |
| `assistosolution-berlin` | `anna@assisto-clinic.de` | `demo123` |
| `saint-laurent-paris` | `marie@saint-laurent.fr` | `demo123` |

## Checks finaux

```bash
npm run test:final
```

Cette commande lance :

- `npm run lint`
- `npm run build`

## Deploiement

La configuration Vercel est dans `vercel.json`.

La checklist production, domaine, securite et tests manuels est dans `DEPLOYMENT.md`.
