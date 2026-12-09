git clone git@github.com:zyddnys/manga-image-translator.git

cd manga-image-translator

uv venv --python 3.12 --seed .venv312
source .venv312/bin/activate
python -m pip install -r requirements.txt
python -m pip install --force-reinstall "numpy==1.26.4"
python -m pip check

cd ../
