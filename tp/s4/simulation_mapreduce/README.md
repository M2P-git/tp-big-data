# Simuler MapReduce pas à pas

> **Salma :** « Le fichier du clickstream est découpé sur plusieurs machines. Comment une seule question, “combien d'événements de chaque type ?”, peut-elle être calculée par toutes ces machines à la fois ? »

Deux notebooks qui rejouent **à la main** ce que Hadoop fait sur un cluster, avec un fichier assez petit pour tout voir :

1. un fichier de **20 lignes** du clickstream de Qissaria ;
2. HDFS le découpe en **4 blocs** de 5 lignes, copiés sur **4 machines** (réplication 3) ;
3. YARN lance le job : client, ResourceManager, ApplicationMaster, NodeManagers, conteneurs ;
4. on écrit **deux fonctions**, `map` et `reduce`, puis on regarde, machine par machine, chaque phase : **map** (un appel par ligne), **partitionnement** sur le disque local, **shuffle** (chaque reducer télécharge sa partition), **reduce** (un appel par clé), le **combiner**, et ce que change **Hadoop Streaming** ;
5. **10 exercices** sur les mêmes données, vérifiés automatiquement.

Aucun cluster n'est nécessaire : la simulation n'utilise que Python.

| Fichier | Rôle |
| --- | --- |
| `simulation_mapreduce_guide.ipynb` | **version guidée** : pour chaque exercice, des questions de réflexion, puis la solution commentée dans un bloc replié à dérouler et à exécuter |
| `simulation_mapreduce.ipynb` | **version à compléter** : les mêmes exercices, map et reduce à écrire soi-même |
| `animations/scenes.js` | les animations, une par étape, lues par les notebooks : lecture, pause, étape précédente ou suivante, curseur, vitesse, « pause à chaque étape » |
| `Dockerfile` | une image avec JupyterLab et les deux notebooks, pour tout lancer avec Docker |

## Lancer avec Docker

Depuis ce dossier (`tp/s4/simulation_mapreduce`) :

```bash
docker build -t simulation-mapreduce .
```

Puis, pour que **vos réponses restent sur votre disque** (le dossier est monté dans le conteneur) :

PowerShell (Windows) :

```powershell
docker run --rm -p 127.0.0.1:8888:8888 -v "${PWD}:/work" simulation-mapreduce
```

Bash (Linux, macOS, Git Bash) :

```bash
docker run --rm -p 127.0.0.1:8888:8888 -v "$(pwd):/work" simulation-mapreduce
```

Ouvrez ensuite <http://localhost:8888> : la version guidée s'ouvre directement ; l'autre notebook est dans le panneau de fichiers, à gauche. Arrêtez avec `Ctrl + C` dans le terminal.

Le serveur n'a ni mot de passe ni jeton : c'est pourquoi le port n'est publié que sur `127.0.0.1`, c'est-à-dire sur votre machine seulement. Sans l'option `-v`, le conteneur utilise la copie du notebook rangée dans l'image, et vos réponses sont perdues à l'arrêt.

## Lancer sans Docker

Avec Python 3.9 ou plus récent :

```bash
pip install jupyterlab
jupyter lab simulation_mapreduce_guide.ipynb
```

Le notebook fonctionne aussi dans le Jupyter du TP (`docker compose --profile socle up -d`), dans VS Code ou dans Google Colab. Gardez le dossier `animations/` à côté du notebook : sinon, les animations ne s'affichent pas (dans Colab, envoyez aussi ce dossier).

## Comment travailler

- Lancez chaque animation avec ▶ ; la case « pause à chaque étape » (cochée) l'arrête à la fin de chaque étape, le temps de lire la légende.
- Exécutez les cellules **dans l'ordre**, de haut en bas (`Maj + Entrée`). La première cellule de code, repliée, contient le moteur de la simulation : il faut l'exécuter, la lire est facultatif.
- La cellule de l'étape 1 crée le fichier `qissaria_20.csv` à côté du notebook.
- Pour chaque exercice, répondez d'abord aux cinq questions : **clé** (par quoi je regroupe), **valeur** (ce dont reduce a besoin), **filtre** (quelles lignes je garde), **reduce** (somme, maximum, moyenne…), **format** du résultat.
- **Version guidée :** lisez la question, répondez aux questions « Avant de dérouler » (une à deux minutes), puis dépliez le bloc replié (barre bleue à gauche de la cellule, ou « … ») et exécutez-le. Comparez avec ce que vous aviez prévu.
- **Version à compléter :** `verifier(n, resultat)` affiche ✅ ou ❌ sans donner la réponse. Mettez `detail=True` dans `executer_job` pour voir ce que fait chaque machine.

## Pour aller plus loin

Les mêmes fonctions s'écrivent en scripts `mapper.py` et `reducer.py` pour Hadoop Streaming : voir la fin des exemples guidés du notebook et le [TP S4](../README.md), qui les lance sur le vrai cluster avec `mapred streaming`.
