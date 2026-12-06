/* Сборка одностраничной игры: src/* -> index.html */
const fs = require('fs');
const path = require('path');

const root = __dirname;
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

const tpl = read('src/index.template.html');
const css = read('src/style.css');
const data = read('src/data.js');
const app = read('src/app.js');

const html = tpl
  .replace('/*__STYLE__*/', () => css)
  .replace('/*__DATA__*/', () => data)
  .replace('/*__APP__*/', () => app);

fs.writeFileSync(path.join(root, 'index.html'), html, 'utf8');
const kb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
console.log('index.html собран: ' + kb + ' КБ');
