# SICTIAM — Avancement des communes

Première version du tableau de bord SICTIAM (dépôt source privé). Interface en français, 28 communes, fiche par commune et carte administrative interactive.

## Consulter la page

**Version publique :** https://sictiam-avancement.deluxeniche33.chatgpt.site

Accessible sans connexion via ChatGPT Sites. Le dépôt GitHub reste privé.

Ouvrir `index.html` dans un navigateur. Aucun serveur ni connexion au réseau de l’entreprise n’est nécessaire. Conserver le dossier `assets` à côté du fichier HTML.

Pour une prévisualisation HTTP :

```sh
python -m http.server 8765 --bind 127.0.0.1
```

Ouvrir ensuite `http://127.0.0.1:8765`.

## Données et limites

- Export ponctuel des copies locales auditées ; aucune connexion automatique au serveur.
- Serveur prioritaire pour les bases client ; COMMUNAS_2 pour les communes encore absentes du serveur. Biot exclue.
- Livrable retenu lorsque ses armoires concordent avec TRAITE ; écarts et exceptions signalés sur les fiches.
- Longueurs recalculées sur les géométries exploitables, EPSG:3944 et ellipsoïde GRS80. Les unions retirent les superpositions exactes au sein de chaque commune et catégorie.
- Référence client : `RESEAU SOUTERRAIN FIGURATIF`. Traité géoréférencé : réseau souterrain géoréférencé de la source retenue. Ces périmètres ne sont pas soustraits sans validation.
- Le reste à lever et le pourcentage d’avancement restent indisponibles. Absence de données et zéro sont distingués ; les métrages partiels sont signalés.
- Les métrages par armoire concernent tous les types de câble et ne sont pas additionnés en total communal.
- `A TRAITER` signifie traitement à effectuer, pas nécessairement terrain restant.

## Contenu du dépôt

Uniquement le code de la page, les agrégats et les contours administratifs simplifiés issus de `06_Communes`. Aucun shapefile, GeoPackage, projet QGIS, tracé de réseau, identité de technicien ou chemin du serveur n’est inclus.

Le dépôt doit rester privé. La version publique est hébergée sur ChatGPT Sites, indépendamment de GitHub Pages.

## Mise à jour de la publication

1. Vérifier les fichiers web `index.html` et `assets/` dans la branche `main`.
2. Après validation, synchroniser ces quatre fichiers avec le Site SICTIAM Avancement (répertoire statique `dist/`), puis publier une nouvelle version.
3. Vérifier le lien public et les données affichées. Les commits GitHub seuls ne déclenchent pas de mise à jour automatique du Site.

Les agrégats présents dans `assets/data.js` sont téléchargeables par les visiteurs de la page publique. Ne pas ajouter de données internes sensibles au paquet web.

L’export des données est effectué localement à partir du projet de suivi. Le script d’export et les fichiers sources restent dans REPOSITORIO, en dehors du dépôt web.
