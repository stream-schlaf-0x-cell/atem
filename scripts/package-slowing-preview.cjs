const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const destination = process.argv[2];
assert(destination, 'Usage: node scripts/package-slowing-preview.cjs OUTPUT');
const source = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
assert(source.includes('content="v5.2-atemverlangsamung-'));
assert(!source.includes('<base '));
const preview = source.replace('<head>', '<head>\n    <base href="../../">\n    <meta name="robots" content="noindex, nofollow">')
    .replace('<title>Tonglen Visual Lab</title>', '<title>Tonglen · Atemverlangsamung</title>')
    .replace('rel="manifest" href="manifest.json"', 'rel="manifest" href="preview/atemverlangsamung/manifest.json"');
const scripts = html => Array.from(html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g), match => match[1]);
assert.deepEqual(scripts(preview), scripts(source), 'Preview must use the exact tested inline application code');
fs.mkdirSync(destination, {recursive: true});
fs.writeFileSync(path.join(destination, 'index.html'), preview);
fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify({
    name: 'Tonglen · Atemverlangsamung', short_name: 'Tonglen Test', id: './', start_url: './', scope: './',
    display: 'standalone', background_color: '#0a0a0a', theme_color: '#0a0a0a',
    icons: [{src: '../../icon.png', sizes: '1228x1228', type: 'image/png'}]
}, null, 2) + '\n');
