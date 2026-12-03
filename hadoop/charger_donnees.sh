#!/usr/bin/env bash
# Charge les données du TP dans HDFS, une seule fois (service hdfs-donnees du profil spark).
#
# Lancé par compose.yaml au démarrage du profil spark. Il attend que le NameNode réponde et
# qu'au moins un DataNode soit vivant, dépose dans HDFS les petits fichiers de data/echantillon/
# et le clickstream d'août (data/clickstream_aout.csv), puis s'arrête. S'il trouve déjà un
# fichier dans HDFS, il n'y touche pas : le relancer ne coûte que quelques secondes.
#
# Le journal se lit avec :  docker compose logs hdfs-donnees
set -u

ECHANTILLON=/qissaria/echantillon
CLICKSTREAM=/qissaria/clickstream/clickstream_aout.csv

attendre_hdfs() {
  echo "== Attente du NameNode..."
  local pret=0
  for _ in $(seq 1 90); do
    if hdfs dfs -ls / >/dev/null 2>&1; then pret=1; break; fi
    sleep 2
  done
  if [ "$pret" -ne 1 ]; then
    echo "ECHEC : le NameNode ne répond pas après 3 minutes." >&2
    exit 1
  fi
  hdfs dfsadmin -safemode wait >/dev/null 2>&1 || true

  echo "== Attente des DataNodes..."
  local vivants=0
  for _ in $(seq 1 90); do
    vivants=$(hdfs dfsadmin -report 2>/dev/null | grep -c '^Name:' || true)
    [ "${vivants:-0}" -ge 1 ] && break
    sleep 2
  done
  if [ "${vivants:-0}" -lt 1 ]; then
    echo "ECHEC : aucun DataNode vivant après 3 minutes (docker compose logs datanode)." >&2
    exit 1
  fi
  echo "== HDFS prêt : $vivants DataNode(s) vivant(s)."
}

# deposer <fichier local> <dossier HDFS> : ne recopie que si le fichier manque.
deposer() {
  local source=$1 dossier=$2 nom
  nom=$(basename "$source")
  hdfs dfs -mkdir -p "$dossier"
  if hdfs dfs -test -e "$dossier/$nom"; then
    echo "déjà dans HDFS : $dossier/$nom"
  else
    echo "copie de $source vers $dossier/"
    hdfs dfs -put -f "$source" "$dossier/"
  fi
}

attendre_hdfs

for fichier in clickstream_petit.csv catalogue_petit.csv catalogue_doublon.csv rayons.csv; do
  deposer "/data/echantillon/$fichier" "$ECHANTILLON"
done

if hdfs dfs -test -e "$CLICKSTREAM"; then
  echo "déjà dans HDFS : $CLICKSTREAM"
elif [ -f /data/clickstream_aout.csv ]; then
  echo "== Chargement du clickstream d'août (1,4 Gio, 12 blocs de 128 Mio, 3 copies)..."
  hdfs dfs -mkdir -p /qissaria/clickstream
  # On écrit sous un nom temporaire, puis on renomme : un arrêt en cours de copie ne
  # laisse jamais un fichier à moitié écrit sous le nom définitif.
  temporaire="/qissaria/clickstream/.chargement.$$"
  hdfs dfs -rm -f "$temporaire" >/dev/null 2>&1 || true
  hdfs dfs -put -f /data/clickstream_aout.csv "$temporaire"
  hdfs dfs -mv "$temporaire" "$CLICKSTREAM"
  echo "== clickstream chargé."
else
  echo "ATTENTION : data/clickstream_aout.csv est absent du dépôt." >&2
  echo "            La partie 2 du TP en a besoin : clé USB, ou" >&2
  echo "            python scripts/generer_clickstream.py --taille 1.5G --sortie data/clickstream_aout.csv" >&2
  echo "            puis : docker compose restart hdfs-donnees" >&2
fi

echo "== Contenu de HDFS pour le TP :"
hdfs dfs -ls -h /qissaria/echantillon
hdfs dfs -ls -h /qissaria/clickstream 2>/dev/null || true
echo "== Données prêtes. Le notebook lit hdfs://namenode:8020/qissaria/..."
