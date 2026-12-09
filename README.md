# MangaTranslatorExtension

A google chrome extension meant to translate manga panels on the current webpage.

`python -m venv venv`
`source venv/bin/activate`
`pip install -r requirements.txt`


uv venv --python 3.12 --seed .venv312
source .venv312/bin/activate

python -m pip install -r requirements.txt
python -m pip install --force-reinstall "numpy==1.26.4"
python -m pip check


`python manga-image-translator/server/main.py --use-gpu --nonce None`
`python manga-image-translator/server/main.py --use-gpu-limited --nonce None`
