# Eunomia SIRH (démo)

Application web statique : aucun serveur ni base de données. Tous les fichiers doivent rester dans le même dossier, à la racine du site.

## Héberger sur GitHub Pages
1. Créer un dépôt sur github.com (par exemple eunomia-sirh), public.
2. « Add file » puis « Upload files » : glisser tous les fichiers de ce zip (pas le dossier, les fichiers), puis « Commit changes ».
3. Settings > Pages > Source : « Deploy from a branch », branche main, dossier / (root), Save.
4. Après une ou deux minutes, le site est en ligne à l'adresse https://<compte>.github.io/eunomia-sirh/

## Héberger sur Lovable, Netlify ou Vercel
Importer le dépôt GitHub ou déposer le dossier tel quel : c'est un site statique, sans étape de build. Dossier de publication : la racine.

## Bon à savoir
Les données saisies (tickets, occurrences, demandes…) sont enregistrées dans le navigateur de chaque utilisateur (localStorage) : elles ne sont pas partagées entre personnes.
Le fichier index.html pèse environ 4,6 Mo : GitHub l'accepte sans problème par l'upload web (limite 25 Mo).
