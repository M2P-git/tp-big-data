# Simuler MapReduce pas à pas : JupyterLab avec les deux notebooks, rien d'autre.
# La simulation n'utilise que la bibliothèque standard de Python.
FROM python:3.12-slim

RUN pip install --no-cache-dir "jupyterlab>=4,<5"

WORKDIR /work
COPY simulation_mapreduce.ipynb simulation_mapreduce_guide.ipynb /work/
COPY animations/ /work/animations/

EXPOSE 8888

# Sans mot de passe ni jeton : à n'ouvrir que sur sa propre machine
# (le README publie le port sur 127.0.0.1 uniquement).
CMD ["jupyter", "lab", "--ip=0.0.0.0", "--port=8888", "--no-browser", "--allow-root", \
     "--IdentityProvider.token=", "--ServerApp.password=", \
     "--LabApp.default_url=/lab/tree/simulation_mapreduce_guide.ipynb"]
