# MangaTranslatorExtension

A google chrome extension meant to translate manga panels on the current webpage.

Setup:

To get started, run setup.sh using the following command in terminal:
`./setup.sh`
This only needs to be run once


Running:

Start the backend server with the following command:
`python manga-image-translator/server/main.py --use-gpu --nonce None`
if this command doesn't work, try these other two as well
`python manga-image-translator/server/main.py --use-gpu-limited --nonce None`
`python manga-image-translator/server/main.py --nonce None`
