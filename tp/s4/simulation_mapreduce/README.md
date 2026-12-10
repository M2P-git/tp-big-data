# Simuler MapReduce pas à pas

> **Salma :** « Le fichier du clickstream est découpé sur plusieurs machines. Comment une seule question, “combien d'événements de chaque type ?”, peut-elle être calculée par toutes ces machines à la fois ? »

Un notebook qui rejoue **à la main** ce que Hadoop fait sur un cluster, avec un fichier assez petit pour tout voir :

1. un fichier de **20 lignes** du clickstream de Qissaria ;
2. HDFS le découpe en **4 blocs** de 5 lignes, copiés sur **4 machines** (réplication 3) ;
3. on écrit **deux fonctions**, `map` et `reduce` ;
4. on regarde, machine par machine, chaque phase : **map**, **shuffle**, **reduce**, puis le **combiner** ;
5. vous écrivez vous-mêmes les `map` et `reduce` de **10 exercices**, vérifiés automatiquement.

Aucun cluster n'est nécessaire : la simulation n'utilise que Python.

| Fichier | Rôle |
| --- | --- |
| `simulation_mapreduce.ipynb` | le notebook (exemples guidés, puis exercices à compléter) |
| `Dockerfile` | une image avec JupyterLab et le notebook, pour tout lancer avec Docker |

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

Ouvrez ensuite <http://localhost:8888> : le notebook s'ouvre directement. Arrêtez avec `Ctrl + C` dans le terminal.

Le serveur n'a ni mot de passe ni jeton : c'est pourquoi le port n'est publié que sur `127.0.0.1`, c'est-à-dire sur votre machine seulement. Sans l'option `-v`, le conteneur utilise la copie du notebook rangée dans l'image, et vos réponses sont perdues à l'arrêt.

## Lancer sans Docker

Avec Python 3.9 ou plus récent :

```bash
pip install jupyterlab
jupyter lab simulation_mapreduce.ipynb
```

Le notebook fonctionne aussi dans le Jupyter du TP (`docker compose --profile socle up -d`), dans VS Code ou dans Google Colab.

## Comment travailler

- Exécutez les cellules **dans l'ordre**, de haut en bas (`Maj + Entrée`). La première cellule de code, repliée, contient le moteur de la simulation : il faut l'exécuter, la lire est facultatif.
- La cellule de l'étape 1 crée le fichier `qissaria_20.csv` à côté du notebook.
- Pour chaque exercice, répondez d'abord aux cinq questions : **clé** (par quoi je regroupe), **valeur** (ce dont reduce a besoin), **filtre** (quelles lignes je garde), **reduce** (somme, maximum, moyenne…), **format** du résultat.
- `verifier(n, resultat)` affiche ✅ ou ❌ sans donner la réponse. Mettez `detail=True` dans `executer_job` pour voir ce que fait chaque machine.

## Pour aller plus loin

Les mêmes fonctions s'écrivent en scripts `mapper.py` et `reducer.py` pour Hadoop Streaming : voir la fin des exemples guidés du notebook et le [TP S4](../README.md), qui les lance sur le vrai cluster avec `mapred streaming`.
