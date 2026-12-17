<h1 align="center">
  $${\color{#EFB52E}𝐘𝐔𝐆𝐈𝐎𝐇 \space 𝐂𝐀𝐑𝐃 \space 𝐃𝐎𝐖𝐍𝐋𝐎𝐀𝐃𝐄𝐑}$$
</h1>
<p align="center">
  Download every Yu-Gi-Oh! card, or browse them all in a local web UI.
</p>

## Card browser

A Next.js web UI for the whole Yu-Gi-Oh! database: search by name, filter by type, attribute, race, level, archetype and ATK, sort, open full card details, and download card images one at a time or as ZIP batches of 200.

Card images come from [YGOPRODeck](https://ygoprodeck.com/api-guide/). As their guide asks, each image is fetched once, rate limited, and cached locally in `.image-cache/`. The hero artwork in `public/hero/` was downloaded from the same source; card art is copyright of its owners.

## Card downloader

`main.js` downloads every Yu-Gi-Oh! card, sorted into folders by card type.

Both the browser and the downloader share the same dataset, `api-v7.min.json`.
