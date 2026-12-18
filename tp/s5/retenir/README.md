# Ce qu'il faut retenir : Spark, Spark SQL, NoSQL

Trois notebooks de synthèse pour revoir la séance 5 (Spark) et la séance 7 (NoSQL) :

| Notebook | Contenu | Environnement |
|---|---|---|
| `01_spark_essentiel_dataframe.ipynb` | Driver, master, workers et executors ; la localité (« le calcul va aux données ») ; le plan, les jobs, les stages et les tâches ; les DataFrame pas à pas (15 exercices sur le clickstream d'août). Écrit le Parquet `/qissaria/retenir/aout_parquet` dans HDFS. | cluster Spark du TP S5 |
| `02_spark_sql.ipynb` | Spark SQL pas à pas (15 exercices : WHERE, GROUP BY, HAVING, CASE, JOIN, CTE, fenêtres). Relit le Parquet du 01 (le recrée s'il manque). | cluster Spark du TP S5 |
| `03_nosql_cassandra_mongodb.ipynb` | Pourquoi Cassandra ou MongoDB après HDFS et Spark ; requêtes CQL puis MongoDB pas à pas (14 exercices). | Cassandra et MongoDB, un nœud chacun |

Les notebooks ne contiennent pas les corrections : vous cherchez les réponses vous-mêmes, puis vérifiez avec les résultats attendus indiqués dans le notebook.

## Notebooks 01 et 02 (Spark)

Ces deux notebooks utilisent le même cluster que le TP S5. Depuis le dossier `depot-tp` :

```powershell
docker compose --profile spark up -d
```

Cette commande démarre HDFS (`namenode`, `datanode`), le chargement des données (`hdfs-donnees`), le master et les workers Spark, et le Jupyter du TP (`jupyter-spark`). Attendez que `hdfs-donnees` ait fini (il s'arrête tout seul), puis ouvrez :

- le notebook : <http://localhost:8888/lab/tree/tp/s5/retenir/01_spark_essentiel_dataframe.ipynb>
- l'application Spark, pendant qu'un calcul tourne : <http://localhost:4040>
- le master Spark : <http://localhost:8080>
- HDFS : <http://localhost:9870>

Ordre conseillé : d'abord le 01, puis le 02. Le 01 prend environ 6 minutes (écriture du Parquet comprise), le 02 environ 3 minutes, sur un portable de 4 cœurs.

Pour arrêter le cluster à la fin de la séance :

```powershell
docker compose --profile spark stop
```

## Notebook 03 (NoSQL)

Le notebook 03 a besoin de deux bases, **Cassandra** et **MongoDB**, qui ne font pas partie du `compose.yaml` du dépôt. Il se connecte aux machines `cassandra` et `mongo`, qui doivent être joignables par leur nom depuis le Jupyter qui lance le notebook.

Pour lancer le 03 :

1. Arrêter le cluster Spark si vous êtes dans une autre séance, pour libérer la mémoire.
2. Démarrer Cassandra et MongoDB sur le réseau du TP, par exemple :

   ```powershell
   docker run -d --name cassandra --network bigdata-nosql_cluster -p 9042:9042 cassandra:5.0
   docker run -d --name mongo --network bigdata-nosql_cluster -p 27017:27017 mongo:8.0
   ```

   Cassandra met une à deux minutes à démarrer. Le réseau `bigdata-nosql_cluster` n'existe que si le cluster du TP a été lancé au moins une fois.
3. Installer les pilotes Python dans le Jupyter (la première cellule du notebook le fait : `pip install cassandra-driver pymongo`).

> **À vérifier avant la séance.** Cette procédure n'est pas encore testée de bout en bout avec le `compose.yaml` public. Si le notebook 03 ne trouve pas `cassandra` ou `mongo`, c'est le réseau qui est en cause : vérifiez avec `docker network inspect bigdata-nosql_cluster` que les deux conteneurs y figurent.

## En cas de problème

- **Mémoire insuffisante** : arrêtez tous les services puis relancez seulement le profil nécessaire (`docker compose --profile spark stop`).
- **Le Parquet du 02 est absent** : le 02 le recrée à partir du CSV d'août, ce qui prend plus de temps.
- **Port 8888 déjà utilisé** : un autre Jupyter tourne. Arrêtez-le avec `docker compose --profile socle --profile hadoop --profile spark stop`.
