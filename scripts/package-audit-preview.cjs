#!/usr/bin/env node
'use strict';

// Build a separate Pages preview. The production document and audio stay put.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const repo = path.resolve(__dirname, '..');
const destination = process.argv[2];
const variant = process.argv[3] || 'ui-audit';
const variants = {
    'ui-audit': {build:'v5.2-ui-audit-2026-09-08', title:'Tonglen · Audit-Test', shortName:'Tonglen Test'},
    'unified-visuals': {build:'v5.3-unified-experimental-2026-11-04', title:'Tonglen · Unified Visuals', shortName:'Tonglen Spatial'}
};
const config = variants[variant];
assert(destination && config, 'Usage: node scripts/package-audit-preview.cjs OUTPUT_DIRECTORY [ui-audit|unified-visuals]');
const source = fs.readFileSync(path.join(repo, 'index.html'), 'utf8');
assert(!source.includes('<base '), 'Review asset resolution before adding a second base URL.');
assert(source.includes(config.build), 'Expected the reviewed build for ' + variant);
const preview = source
    .replace('<head>', `<head>\n    <base href="../../">\n    <meta name="robots" content="noindex, nofollow">\n    <meta name="apple-mobile-web-app-title" content="${config.shortName}">`)
    .replace('<title>Tonglen Visual Lab</title>', `<title>${config.title}</title>`)
    .replace('rel="manifest" href="manifest.json"', `rel="manifest" href="preview/${variant}/manifest.json"`);
const scripts = html => [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(match => match[1]);
assert.deepEqual(scripts(preview), scripts(source), 'Preview must use the exact audited app code.');
const manifest = {
    name: config.title, short_name: config.shortName,
    id: './', start_url: './', scope: './', display: 'standalone',
    background_color: '#0a0a0a', theme_color: '#0a0a0a',
    icons: [{ src: '../../icon.png', sizes: '1228x1228', type: 'image/png' }]
};
fs.mkdirSync(destination, { recursive: true });
fs.writeFileSync(path.join(destination, 'index.html'), preview);
fs.writeFileSync(path.join(destination, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log('Preview packaged; application scripts are byte-identical to the audited source.');
