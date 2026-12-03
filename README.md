# Big Data et bases de données NoSQL : dépôt des TP

Module 1, cycle d'ingénieurs 3e année, filière intelligence artificielle (CI3 AI), année 2026-2027.
Enseignant : Dr Paul Menounga Mbilong.

Ce dépôt contient tout ce qu'il faut pour les manipulations : l'environnement Docker, les données de Qissaria (notre place de marché fictive), les notebooks et les scripts. Le cours lui-même est dans le support Quarto.

## Contenu

| Séance | Thème | Dossier | Environnement |
| --- | --- | --- | --- |
| S1 | Pourquoi le Big Data ? | [`tp/s1`](tp/s1) | papier, sans ordinateur |
| S2 | Une machine ne suffit plus | [`tp/s2`](tp/s2) | profil `socle` (Jupyter) |
| S3 | HDFS, stocker sur plusieurs machines | [`tp/s3`](tp/s3) | profil `hadoop` |
| S4 | MapReduce et YARN | [`tp/s4`](tp/s4) | profil `hadoop` |
| S5 | Spark et PySpark | [`tp/s5`](tp/s5) | profil `spark` (Spark **et** HDFS) |

```
.
├── compose.yaml            # tous les services, rangés par profils
├── hadoop/hadoop.env       # configuration du cluster Hadoop
├── data/                   # données (gros fichiers hors git) et échantillons
├── scripts/                # génération de données, vérification du poste
├── projet-efm/             # projet de fin de module : sujets, fiches, cluster
└── tp/                     # une séance par dossier
```

## Projet de fin de module (EFM)

Le dossier [`projet-efm`](projet-efm) contient les dix sujets du projet, leurs fiches détaillées et le cluster sur lequel tourne votre projet. Commencez par son [README](projet-efm/README.md).

## Prérequis

- Docker Desktop récent (Windows, macOS ou Linux). Processeur x86 de préférence : sur ARM, le cluster Hadoop tourne en émulation (lent, voir « Images utilisées »).
- 8 Go de RAM (on ne lance qu'un profil à la fois ; en S5, HDFS et Spark tournent ensemble : compter 7 Go pour Docker si possible, 6 Go minimum) et 25 Go de disque libre (images, clickstream et ses 3 copies dans HDFS).
- Python 3.9 ou plus sur la machine, pour les scripts de vérification et de génération.
- Git.

Sous Windows, Docker Desktop tourne dans WSL2. Si le PC rame, limiter la mémoire de WSL2 dans `%UserProfile%\.wslconfig` :

```ini
[wsl2]
memory=6GB
```

puis `wsl --shutdown` et relancer Docker Desktop.

## Démarrage

```bash
python scripts/verifier_env.py                 # tout doit être OK ou ATTENTION
docker compose --profile socle up -d           # S2 : Jupyter sur http://localhost:8888
docker compose --profile hadoop up -d          # S3, S4 : HDFS sur :9870, YARN sur :8088
python scripts/verifier_env.py --cluster       # vérifier le cluster Hadoop
docker compose --profile spark up -d           # S5 : Spark + HDFS ; master :8080, Jupyter :8888, HDFS :9870
python scripts/verifier_env.py --spark         # vérifier le cluster Spark et les données dans HDFS
```

| Commande | Effet |
| --- | --- |
| `docker compose --profile hadoop stop` | arrête, les données HDFS sont conservées |
| `docker compose --profile hadoop start` | redémarre là où on s'était arrêté |
| `docker compose --profile spark up -d` | S5 : Spark, le NameNode, les 4 DataNodes, et le chargement des données dans HDFS |
| `docker compose --profile spark stop` | arrête Spark et HDFS, sans rien effacer |
| `docker compose --profile hadoop down` | arrête **et efface** le cluster |
| `docker compose logs -f hdfs-donnees` | le chargement des données dans HDFS (profil `spark`) |
| `docker compose exec namenode bash` | terminal dans le NameNode (commandes `hdfs`, `mapred`) |

## Données

Voir [`data/README.md`](data/README.md). Le gros fichier du mois (`clickstream_aout.csv`, 1,5 Go) est sur la clé USB, ou se génère :

```bash
python scripts/generer_clickstream.py --taille 1.5G --sortie data/clickstream_aout.csv
```

En S3 et S4, vous copiez vous-même le fichier dans HDFS (checkpoint 2 de S3). En S5, le profil `spark` contient déjà HDFS : le service `hdfs-donnees` y copie l'échantillon et le clickstream d'août au premier démarrage, et ne recopie rien ensuite. Vérifiez avec `docker compose exec namenode hdfs dfs -ls -h /qissaria/echantillon`.

## Dépannage

| Symptôme | Piste |
| --- | --- |
| `port is already allocated` | un autre programme utilise le port : le fermer, ou `docker ps` pour trouver le conteneur |
| DataNodes à 0 dans `dfsadmin -report` | attendre 30 s après le démarrage ; sinon `docker compose logs datanode` |
| Le job MapReduce reste en *ACCEPTED* | pas assez de mémoire pour YARN : arrêter Jupyter et fermer le navigateur |
| Le noyau Jupyter meurt en S2 | c'est voulu au checkpoint 2 ; sinon, vérifier la mémoire de Docker |
| `docker compose` inconnu | Docker trop ancien : mettre à jour Docker Desktop |

## Images utilisées

| Image | Rôle | Remarque |
| --- | --- | --- |
| `apache/hadoop:3.5.0` | NameNode, DataNodes, ResourceManager, NodeManager, chargement de HDFS | image officielle Apache, Ubuntu 24.04, Java 17, **amd64 seulement** : sur un processeur ARM (Mac M1 ou plus récent, Windows ARM), Docker l'émule, ce qui est nettement plus lent |
| `quay.io/jupyter/pyspark-notebook` | Jupyter, pandas, PySpark | projet Jupyter Docker Stacks |
