# Simuler YARN pas à pas

> **Salma :** « Quand je lance `mapred streaming`, qui décide sur quelle machine tourne chaque tâche ? Et si deux équipes lancent un job en même temps, qui passe d'abord ? Et si une machine tombe au milieu ? »

Un notebook qui rejoue ce que fait **YARN**, le gestionnaire de ressources de Hadoop, sur le cluster de la [simulation MapReduce](../simulation_mapreduce/) : 4 machines, les blocs B1 à B4 copiés 3 fois, un NodeManager de la taille de celui du TP sur chaque machine (3072 Mo, 2 vcores). Un « mini-YARN » écrit en Python fait avancer le temps seconde par seconde et montre ce qui, d'habitude, est caché :

1. le cluster vu par YARN : de la **mémoire** et des **cœurs** à prêter, les **battements de cœur** des NodeManagers ;
2. le **conteneur** : une demande arrondie au multiple de 256 Mo, refusée au-delà du maximum ;
3. le **cycle de vie d'une application** : client, **ResourceManager**, **ApplicationMaster**, **NodeManagers**, qui parle à qui et quand ;
4. la **localité** : les maps lancés près de leurs blocs, et ce qui se passe quand ces machines sont pleines ;
5. les **vagues** : plus de tâches que de place ;
6. plusieurs applications : **files** et **ordonnanceurs** (FIFO, Capacity, Fair) ;
7. une **machine qui tombe** : battements manqués, machine LOST, tâches relancées ;
8. **Spark sur YARN** : des executors dans des conteneurs ;
9. **6 exemples**, chacun avec ses questions puis sa solution repliée, vérifiés automatiquement.

Chaque étape a une **animation** avec ses boutons : lecture, pause, étape précédente ou suivante, curseur, vitesse, et « pause à chaque étape » (cochée) pour s'arrêter à la fin de chaque étape.

Aucun cluster n'est nécessaire : la simulation n'utilise que Python.

| Fichier | Rôle |
| --- | --- |
| `simulation_yarn.ipynb` | le notebook guidé |
| `animations/scenes.js` | les animations, lues par le notebook (gardez ce dossier à côté du notebook) |
| `Dockerfile` | une image avec JupyterLab et le notebook, pour tout lancer avec Docker |

## Lancer avec Docker

Depuis ce dossier (`tp/s4/simulation_yarn`) :

```bash
docker build -t simulation-yarn .
```

Puis, pour que **vos réponses restent sur votre disque** (le dossier est monté dans le conteneur) :

PowerShell (Windows) :

```powershell
docker run --rm -p 127.0.0.1:8888:8888 -v "${PWD}:/work" simulation-yarn
```

Bash (Linux, macOS, Git Bash) :

```bash
docker run --rm -p 127.0.0.1:8888:8888 -v "$(pwd):/work" simulation-yarn
```

Ouvrez ensuite <http://localhost:8888> : le notebook s'ouvre directement. Arrêtez avec `Ctrl + C` dans le terminal. Si le port 8888 est déjà pris (par le Jupyter du TP, par exemple), remplacez `127.0.0.1:8888:8888` par `127.0.0.1:8889:8888` et ouvrez <http://localhost:8889>.

Le serveur n'a ni mot de passe ni jeton : c'est pourquoi le port n'est publié que sur `127.0.0.1`, c'est-à-dire sur votre machine seulement.

## Lancer sans Docker

Avec Python 3.9 ou plus récent :

```bash
pip install jupyterlab
jupyter lab simulation_yarn.ipynb
```

Le notebook fonctionne aussi dans le Jupyter du TP, dans VS Code ou dans Google Colab. Gardez le dossier `animations/` à côté du notebook : sinon, les animations ne s'affichent pas (dans Colab, envoyez aussi ce dossier).

## Comment travailler

- Exécutez les cellules **dans l'ordre**, de haut en bas (`Maj + Entrée`). La première cellule de code, repliée, contient le mini-YARN : il faut l'exécuter, la lire est facultatif.
- Lancez chaque animation, et laissez la case « pause à chaque étape » cochée : lisez la légende, puis ▶ pour continuer.
- Pour chaque exemple, répondez d'abord aux questions « Avant de dérouler » (une à deux minutes), puis dépliez le bloc replié (barre bleue à gauche de la cellule, ou « … ») et exécutez-le. Regardez la chronologie : où tourne chaque conteneur, qui attend.
- Changez les réglages et relancez : taille des conteneurs, nombre de blocs, ordonnanceur, files, machine en panne. `Cluster`, `chronologie` et `panne` n'existent que dans la simulation.

## Et sur le vrai cluster ?

Le cluster Hadoop du [TP S4](../README.md) (`docker compose --profile hadoop up -d`) a un NodeManager réglé comme ceux de la simulation. On y lit la même chose avec `yarn node -list -showDetails`, `yarn application -list` et l'interface web du ResourceManager, <http://localhost:8088>.
