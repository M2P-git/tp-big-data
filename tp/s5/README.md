# S5 : Spark et PySpark, en pratique

**Question de Salma :** « Le top des marques a pris presque deux minutes sur le cluster. Demain, je veux cinq analyses, avec des filtres différents. Faut-il écrire cinq jobs MapReduce ? »

Toute la séance se fait dans un seul notebook, [`spark_s5.ipynb`](spark_s5.ipynb), avec une seule session Spark : ne redémarrez pas le noyau entre deux parties.

**Spark lit HDFS, comme MapReduce en S4.** Le profil `spark` contient les machines de stockage du cluster (un NameNode, quatre DataNodes), et le service `hdfs-donnees` y copie les données du TP au démarrage. Vous ne lisez plus un fichier du dossier du notebook : les URI sont `hdfs://namenode:8020/qissaria/...`.

**Pour comprendre ce que fait Spark, sans cluster :** le dossier [`simulation_spark/`](simulation_spark/) contient un notebook guidé qui rejoue, sur les 20 lignes de la simulation MapReduce de S4, le parcours d'une requête : driver et executors, DataFrame et partitions, transformations et actions, plans, stages, tâches, shuffle, RDD et lignage, avec une animation par étape (lecture, pause, étape par étape). Il ne demande que Python (ou Docker).

## Avant la séance : les images

Le profil `spark` utilise deux images : `apache/hadoop:3.5.0` (le NameNode et les DataNodes, déjà téléchargée pour S3) et `quay.io/jupyter/pyspark-notebook:2026-10-19` (environ 7 Go, la même que le cluster du projet EFM). Téléchargez-les chez vous, pas en classe :

```bash
git pull
docker compose --profile spark pull
```

## Mettre à jour le dépôt et démarrer Spark et HDFS

Dans PowerShell (ou un terminal), à la racine du dépôt :

```bash
git pull                                              # le profil spark, tp/s5 et hadoop/charger_donnees.sh
docker compose --profile socle --profile hadoop stop  # libère le port 8888 et la mémoire
docker compose --profile spark up -d                  # HDFS, Spark, Jupyter, puis le chargement des données
python scripts/verifier_env.py --spark
```

Si `git pull` refuse parce que vous avez modifié des fichiers du dépôt (vos réponses de S4, par exemple) : `git stash`, puis `git pull`, puis `git stash pop`.

Ce que vous devez voir, une fois le chargement terminé :

```
[OK       ] master Spark spark://spark-master:7077
[OK       ] 2 worker(s) vivant(s), 4 cœurs
[OK       ] Jupyter (driver) : PySpark 4.2.0
[OK       ] HDFS : 4 DataNode(s) vivant(s)
[OK       ] clickstream_petit.csv dans HDFS
[OK       ] catalogue_petit.csv dans HDFS
[OK       ] catalogue_doublon.csv dans HDFS
[OK       ] rayons.csv dans HDFS
[OK       ] clickstream_aout.csv dans HDFS
[OK       ] data/clickstream_aout.csv présent (source du chargement dans HDFS)
```

Le premier chargement du clickstream (1,5 Go, 1,4 Gio) prend une à deux minutes ; `docker compose logs -f hdfs-donnees` montre où il en est. Vous pouvez commencer le notebook avec l'échantillon (partie 1) pendant ce temps.

La première fois, Docker peut recréer les conteneurs HDFS (leur configuration a changé depuis S4) : c'est normal, le cluster repart à neuf et `hdfs-donnees` y recharge les données du TP. Les anciennes sorties MapReduce de S4, si vous les aviez laissées dans HDFS, sont alors perdues.

Le profil lance dix conteneurs (HDFS et Spark ensemble) : donnez 7 Go à Docker si possible (6 Go minimum) et fermez les onglets inutiles du navigateur pendant les calculs.

Ouvrez ensuite <http://localhost:8888>, puis `tp/s5/spark_s5.ipynb`.

| Adresse | Ce que vous y voyez |
|---|---|
| <http://localhost:8888> | Jupyter : le notebook, dont le noyau est le **driver** |
| <http://localhost:8080> | le master Spark : deux workers, puis votre application |
| <http://localhost:4040> | votre application, tant que la session est ouverte : Jobs, Stages, SQL, Executors |
| <http://localhost:9870> | HDFS : le NameNode, les DataNodes, les blocs et leurs copies |

## Les machines du profil spark

| Conteneur | Rôle |
|---|---|
| `namenode` | la **machine de stockage** qui connaît les fichiers et l'emplacement des blocs |
| `datanode` (× 4) | les **disques** de HDFS : chaque bloc est rangé en 3 copies sur 3 DataNodes |
| `hdfs-donnees` | copie une fois les données du TP dans HDFS, puis s'arrête (visible au démarrage seulement) |
| `spark-master` | attribue les cœurs et la mémoire aux applications ; ne voit jamais les données |
| `spark-worker` (× 2) | lance un **executor** de 2 cœurs pour votre application |
| `jupyter-spark` | le notebook : son noyau Python est le **driver**, qui découpe le travail en tâches |

Le calcul et le stockage sont donc séparés, comme dans un vrai cluster : les executors lisent leurs blocs **sur les DataNodes**, par le réseau. Le master Spark ne voit jamais une ligne de données, et le notebook ne transporte que les petits résultats (`show`, `count`).

## Les données

Elles sont dans **HDFS**, pas dans le dossier du notebook. Le service `hdfs-donnees` les a copiées au démarrage ; il ne recopie rien si elles sont déjà là.

| Chemin dans HDFS | Source dans le dépôt | Sert à |
|---|---|---|
| `/qissaria/echantillon/clickstream_petit.csv` | `data/echantillon/clickstream_petit.csv` | 18 lignes, tout vérifier à la main : 9 vues, 3 paniers, 6 achats |
| `/qissaria/clickstream/clickstream_aout.csv` | `data/clickstream_aout.csv` (1,5 Go, clé USB ou générateur) | le même calcul que le job MapReduce de S4 : 12 blocs de 128 Mo, 3 copies |
| `/qissaria/echantillon/catalogue_petit.csv`, `catalogue_doublon.csv` | `data/echantillon/` | les jointures, et le piège de la clé dupliquée |
| `/qissaria/echantillon/rayons.csv` | `data/echantillon/` | le rapport par rayon (petite table diffusée) |

Regardez HDFS avec les commandes de S3 (depuis la racine du dépôt) :

```bash
docker compose exec namenode hdfs dfs -ls -h -R /qissaria
docker compose exec namenode hdfs dfs -du -h /qissaria/clickstream
docker compose exec namenode hdfs fsck /qissaria/clickstream/clickstream_aout.csv -files -blocks -locations
```

`-du` affiche deux tailles : les données (1.4 G) et la place occupée par les 3 copies (4.2 G), en unités binaires (Gio). `fsck` montre les 12 blocs et les DataNodes qui en gardent une copie : c'est exactement ce que lit Spark.

Les résultats écrits par Spark (le Parquet de la partie 3) vont dans **HDFS**, sous `/qissaria/parquet/clickstream_aout`, eux aussi en 3 copies.

## Ce que vous devez obtenir

| Étape | Résultat |
|---|---|
| Lecture du petit journal (HDFS) | 9 colonnes `string`, 18 lignes, une marque `NULL` ; 1 bloc HDFS, 3 copies |
| RDD et DataFrame | `cart` 3, `purchase` 6, `view` 9 dans les deux cas |
| Compteur de jobs | 1, 1, 1, 1, 2, 3 |
| Plan | `FileScan csv [event_type,brand]` (avec `Location: ... hdfs://namenode:8020/qissaria/...`), `partial_count`, `Exchange hashpartitioning(brand, 4)`, `count` |
| Mois d'août (HDFS) | 12 partitions = 12 blocs ; view 10 280 795, cart 514 288, purchase 178 620 ; novatek 10 080 achats, comme en S4 |
| SQL | les mêmes comptes qu'en DataFrame ; `exceptAll` : `0 0` |
| Jointures | interne 17, gauche 18 ; avec le catalogue en double : 25 |
| Parquet dans HDFS | 30 dossiers `jour=...`, 123 Mo de données, 369 Mo sur les disques (3 copies) ; le 15 août : 376 544 événements |

## Fin de séance

Dernière cellule du notebook : `spark.stop()`. Puis :

```bash
docker compose --profile spark stop      # arrête Spark et HDFS ; rien n'est effacé
```

Le Parquet reste dans les conteneurs HDFS, comme le cluster de S3 restait jusqu'à S4. `docker compose --profile spark down` **efface** les conteneurs, donc HDFS et le Parquet.

## Dépannage

| Symptôme | Piste |
|---|---|
| `port is already allocated` sur 8888 | le Jupyter de S2 tourne encore : `docker compose --profile socle stop` |
| `clickstream_aout.csv` absent de HDFS | le chargement n'est pas fini : `docker compose logs -f hdfs-donnees`. Si le fichier source manque : clé USB, ou `python scripts/generer_clickstream.py --taille 1.5G --sortie data/clickstream_aout.csv`, puis `docker compose restart hdfs-donnees` |
| `Path does not exist: hdfs://namenode:8020/qissaria/...` | HDFS n'est pas prêt, ou le chargement a échoué : `docker compose exec namenode hdfs dfs -ls /qissaria`, puis `docker compose logs hdfs-donnees` |
| Le NameNode ne répond pas | attendre 30 s ; `docker compose logs namenode` ; un DataNode à 0 dans `dfsadmin -report` : `docker compose logs datanode` |
| La cellule de la session ne rend pas la main | une autre application garde les 4 cœurs : `spark.stop()` dans l'autre notebook, ou redémarrer son noyau |
| Un executor meurt (*ExecutorLostFailure*) | pas assez de mémoire pour Docker : fermer le navigateur, ne lancer qu'un profil (HDFS et Spark tiennent ensemble dans 6 à 7 Go, à condition de ne pas ouvrir cinquante onglets) |
