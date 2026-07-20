# Mise en production AssistoSolution

## Checks locaux

```bash
npm ci
npm run test:final
```

`npm run test:final` lance le lint puis le build Next.js.

## Deployment Vercel

1. Pousser le projet sur GitHub.
2. Dans Vercel, importer le repository.
3. Choisir le dossier racine `assisto-dashboard` si le repository contient plusieurs dossiers.
4. Garder le preset `Next.js`.
5. Vercel utilisera `vercel.json` :
   - install : `npm ci`
   - build : `npm run build`
   - dev : `npm run dev`
6. Lancer le premier deploy.
7. Tester l'URL `*.vercel.app`.

## Connexion domaine

Dans Vercel, ouvrir le projet puis `Settings > Domains`.

Pour un domaine racine, par exemple `assistosolution.com` :

```txt
Type: A
Name: @
Value: valeur indiquee par Vercel
```

Pour un sous-domaine, par exemple `www.assistosolution.com` :

```txt
Type: CNAME
Name: www
Value: valeur indiquee par Vercel
```

Ensuite :

1. Attendre la propagation DNS.
2. Verifier le domaine dans Vercel.
3. Verifier que SSL est actif.
4. Ajouter une redirection canonique si `www` et domaine racine sont tous les deux connectes.

Docs utiles :

- https://vercel.com/docs/domains/set-up-custom-domain
- https://vercel.com/docs/domains/troubleshooting
- https://nextjs.org/docs/app/getting-started/deploying

## Securite frontend

Le projet configure dans `next.config.ts` :

- `Content-Security-Policy`
- `Strict-Transport-Security`
- `X-Frame-Options`
- `X-Content-Type-Options`
- `Referrer-Policy`
- `Permissions-Policy`
- suppression de `X-Powered-By`

Avant une vraie production medicale, remplacer l'auth mock par :

- mots de passe hashes cote serveur
- cookies httpOnly securises
- base de donnees multi-tenant
- validation serveur stricte
- journalisation des actions sensibles

## Tests finaux manuels

- Login avec le bon `enterpriseId`
- Refus login si email et entreprise ne correspondent pas
- Dashboard filtre par cabinet
- Appels : recherche, filtres, pagination
- Rendez-vous : creation, modification, filtres
- Activity Feed : page dediee et activites recentes
- Notifications fake realtime
- Profile : edit, avatar, changement mot de passe
- Settings : tous les onglets, dark/light, accent color
- Build Vercel sans erreur
