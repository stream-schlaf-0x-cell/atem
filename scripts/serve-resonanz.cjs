// Optional development preview, no package install. Only listen on this machine.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const root=path.resolve(__dirname,'..');
const assets=new Set(['','index.html','manifest.json','icon.png',
    'assets/type/forum-latin.woff2','assets/type/tenor-sans-latin.woff2','assets/type/Forum-OFL.txt','assets/type/Tenor-Sans-OFL.txt',
    'audio/e-flat-tibetan-singing-bowl-struck-38746.mp3','audio/flowing-water-loop-1-183953.mp3',
    'audio/yrrpheus_coherence.mp3','audio/yrrpheus_coherence 5.5.mp3']);
const types={'.html':'text/html; charset=utf-8','.json':'application/manifest+json','.png':'image/png','.mp3':'audio/mpeg','.woff2':'font/woff2','.txt':'text/plain; charset=utf-8'};
function range(header,size){
    if(!header)return null;
    const m=/^bytes=(\d*)-(\d*)$/.exec(header);
    if(!m||(!m[1]&&!m[2]))return false;
    const start=m[1]?Number(m[1]):Math.max(0,size-Number(m[2]));
    const end=m[1]&&m[2]?Math.min(size-1,Number(m[2])):size-1;
    return Number.isSafeInteger(start)&&Number.isSafeInteger(end)&&start>=0&&start<=end&&start<size?[start,end]:false;
}
function serve(req,res){
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'}).end();return;}
    let name;try{name=decodeURIComponent(new URL(req.url,'http://localhost').pathname.slice(1));}catch(_){res.writeHead(400).end();return;}
    if(!assets.has(name)){res.writeHead(404).end();return;}
    const file=path.join(root,name||'index.html');
    fs.stat(file,(error,stat)=>{
        if(error||!stat.isFile()){res.writeHead(404).end();return;}
        const bounds=range(req.headers.range,stat.size);
        if(bounds===false){res.writeHead(416,{'Content-Range':'bytes */'+stat.size}).end();return;}
        const headers={'Content-Type':types[path.extname(file)],'Accept-Ranges':'bytes','X-Content-Type-Options':'nosniff',
            'Cache-Control':'no-cache','Permissions-Policy':'camera=(), microphone=(self)','Content-Length':stat.size};
        if(bounds){headers['Content-Range']='bytes '+bounds[0]+'-'+bounds[1]+'/'+stat.size;headers['Content-Length']=bounds[1]-bounds[0]+1;}
        res.writeHead(bounds?206:200,headers);
        if(req.method==='HEAD'){res.end();return;}
        const stream=fs.createReadStream(file,bounds?{start:bounds[0],end:bounds[1]}:{});
        stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
    });
}
if(require.main===module){
    const port=Number(process.env.PORT)||4173;
    http.createServer(serve).on('error',error=>{console.error(error.message);process.exitCode=1;})
        .listen(port,'127.0.0.1',()=>console.log('Tonglen · Resonanz: http://localhost:'+port+'/ (Ctrl+C to stop)'));
}
module.exports={assets,range,serve};
