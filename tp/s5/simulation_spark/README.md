# Simuler Spark pas à pas

> **Salma :** « En MapReduce, j'écrivais `map` et `reduce` sur les lignes du fichier. Avec Spark, j'écris `df.groupBy("event_type").count()` et le résultat arrive. Où sont passés map et reduce ? Que se passe-t-il, sur le cluster, quand j'exécute une ligne ? Y a-t-il du MapReduce derrière ? »

Un notebook qui rejoue, avec les **mêmes 20 lignes** que la [simulation MapReduce](../../s4/simulation_mapreduce/), ce que Spark fait quand on lui pose une question. Un « mini-Spark » écrit en Python imite PySpark : on écrit le même code que sur le vrai cluster (`spark.read.csv`, `filter`, `groupBy`, `agg`, `explain`, `show`, `sc.textFile`, `reduceByKey`…), et il montre ce qui, d'habitude, est caché :

1. qui fait quoi : **driver** (votre programme), **master**, **workers**, **executors** ;
2. ce qu'est un **DataFrame** : des lignes avec un schéma (Rows), rangées en **partitions**, et ce qui change par rapport aux lignes de texte de MapReduce ;
3. **transformations** (rien n'est calculé) et **actions** (un job est lancé) ;
4. le **parcours de la requête** : plan logique, plan optimisé (Catalyst), plan physique, **stages** coupés aux shuffles, **tâches** ;
5. le **stage 0** ligne par ligne (le « map » et l'agrégation partielle), le **shuffle**, le **stage 1** (le « reduce »), le retour au driver ;
6. pourquoi Spark **n'utilise pas** Hadoop MapReduce, et où se trouvent pourtant map et reduce ;
7. le **RDD** : partitions, dépendances étroites et larges, **lignage**, recalcul d'une partition perdue ; le **cache** ;
8. **6 exemples**, du filtre seul au « top », chacun avec ses questions puis sa solution repliée, vérifiés automatiquement.

Chaque étape a une **animation** avec ses boutons : lecture, pause, étape précédente ou suivante, curseur, vitesse, et « pause à chaque étape » (cochée) pour s'arrêter à la fin de chaque étape.

Aucun cluster n'est nécessaire : la simulation n'utilise que Python.

| Fichier | Rôle |
| --- | --- |
| `simulation_spark.ipynb` | le notebook guidé |
| `animations/scenes.js` | les animations, lues par le notebook (gardez ce dossier à côté du notebook) |
| `Dockerfile` | une image avec JupyterLab et le notebook, pour tout lancer avec Docker |

## Lancer avec Docker

Depuis ce dossier (`tp/s5/simulation_spark`) :

```bash
docker build -t simulation-spark .
```

Puis, pour que **vos réponses restent sur votre disque** (le dossier est monté dans le conteneur) :

PowerShell (Windows) :

```powershell
docker run --rm -p 127.0.0.1:8888:8888 -v "${PWD}:/work" simulation-spark
```

Bash (Linux, macOS, Git Bash) :

```bash
docker run --rm -p 127.0.0.1:8888:8888 -v "$(pwd):/work" simulation-spark
```

Ouvrez ensuite <http://localhost:8888> : le notebook s'ouvre directement. Arrêtez avec `Ctrl + C` dans le terminal. Si le port 8888 est déjà pris (par le Jupyter du TP, par exemple), remplacez `127.0.0.1:8888:8888` par `127.0.0.1:8889:8888` et ouvrez <http://localhost:8889>.

Le serveur n'a ni mot de passe ni jeton : c'est pourquoi le port n'est publié que sur `127.0.0.1`, c'est-à-dire sur votre machine seulement.

## Lancer sans Docker

Avec Python 3.9 ou plus récent :

```bash
pip install jupyterlab
jupyter lab simulation_spark.ipynb
```

Le notebook fonctionne aussi dans le Jupyter du TP, dans VS Code ou dans Google Colab. Gardez le dossier `animations/` à côté du notebook : sinon, les animations ne s'affichent pas (dans Colab, envoyez aussi ce dossier).

## Comment travailler

- Exécutez les cellules **dans l'ordre**, de haut en bas (`Maj + Entrée`). La première cellule de code, repliée, contient le mini-Spark : il faut l'exécuter, la lire est facultatif.
- Lancez chaque animation, et laissez la case « pause à chaque étape » cochée : lisez la légende, puis ▶ pour continuer.
- Pour chaque exemple, répondez d'abord aux questions « Avant de dérouler » (une à deux minutes), puis dépliez le bloc replié (barre bleue à gauche de la cellule, ou « … ») et exécutez-le. Regardez le plan (`explain`) et le journal : combien de stages, où est le filtre, où est le shuffle.
- `detail=True` (dans `show`, `collect`, `count`) affiche le journal complet du job ; `lancer_job(df)` le lance sans rien afficher, puis `job.dag()`, `job.stage_0()`, `job.shuffle()`, `job.stage_1()`, `job.driver()` le lisent phase par phase. Ces fonctions n'existent que dans la simulation.

## Et sur le vrai cluster ?

Le même code tourne dans le notebook du [TP S5](../README.md) (`spark_s5.ipynb`), sur le cluster Spark et HDFS du dépôt : les stages et les tâches se lisent alors dans l'interface web de Spark (port 4040).
