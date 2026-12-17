// Downloads every card image into Cards/, sorted by card type. Run with: node main.js
const fs = require('fs');
const path = require('path');
const download = require('image-downloader');

const { data } = JSON.parse(fs.readFileSync(path.join(__dirname, 'api-v7.min.json')));
const DELAY_MS = 200; // YGOPRODeck allows 20 requests a second; stay well under it.

const folderFor = (type) =>
  type.includes('onster') ? path.join('Monster', type.replace(/ /g, '_')) : type.replace(/ /g, '_');

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function start() {
  for (const card of data) {
    const url = card.card_images[0]?.image_url;
    if (!url) continue;

    const name = card.name.replace(/[/\\?%*:|"<>]/g, '');
    const level = card.level ? `_lvl${card.level}` : '';
    const attribute = card.attribute ? `_${card.attribute}` : '';
    // Absolute: image-downloader resolves relative paths against its own folder in node_modules.
    const folder = path.join(__dirname, 'Cards', folderFor(card.type));
    const dest = path.join(folder, `${name}__${level}${attribute}_${card.race}${path.extname(url)}`);

    // Each image is pulled once: a rerun only fetches what is missing.
    if (fs.existsSync(dest)) continue;

    try {
      fs.mkdirSync(folder, { recursive: true });
      await download.image({ url, dest });
    } catch (error) {
      console.error(card.name, error.message);
    }
    await wait(DELAY_MS);
  }
}

start();
