const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),destination=process.argv[2];
assert(destination,'Usage: node scripts/package-ui-preview.cjs OUTPUT');
const source=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(source.includes('v5.2-ui-polish-2026-11-27'));assert(!source.includes('<base '));
const preview=source.replace('<head>','<head>\n    <base href="../../">\n    <meta name="robots" content="noindex, nofollow">')
    .replace('<title>Tonglen Visual Lab</title>','<title>Tonglen · UI-Politur</title>')
    .replace('rel="manifest" href="manifest.json"','rel="manifest" href="preview/ui-polish/manifest.json"');
const scripts=html=>[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g)].map(item=>item[1]);
assert.deepEqual(scripts(source),scripts(preview));fs.mkdirSync(destination,{recursive:true});
fs.writeFileSync(path.join(destination,'index.html'),preview);
fs.writeFileSync(path.join(destination,'manifest.json'),JSON.stringify({name:'Tonglen · UI-Politur',short_name:'Tonglen',id:'./',start_url:'./',scope:'./',display:'standalone',background_color:'#0a0a0a',theme_color:'#0a0a0a',icons:[{src:'../../icon.png',sizes:'1228x1228',type:'image/png'}]},null,2)+'\n');
console.log('Preview scripts exactly match the UI-polish source.');
