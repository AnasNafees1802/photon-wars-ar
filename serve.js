const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const T={'.html':'text/html','.js':'text/javascript','.json':'application/json','.svg':'image/svg+xml','.fbx':'application/octet-stream'};
http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p=='/')p='/index.html';const f=path.join(__dirname,p);
 if(!f.startsWith(__dirname)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}
 const h={'Content-Type':T[path.extname(f)]||'application/octet-stream','Cache-Control':'no-cache'};let s=fs.createReadStream(f);
 if(/gzip/.test(q.headers['accept-encoding']||'')){h['Content-Encoding']='gzip';r.writeHead(200,h);s.pipe(zlib.createGzip({level:6})).pipe(r)}else{r.writeHead(200,h);s.pipe(r)}}).listen(8766,()=>console.log('up'));
