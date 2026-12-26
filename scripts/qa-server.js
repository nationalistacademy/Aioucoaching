const http=require("node:http");
const fs=require("node:fs");
const path=require("node:path");
const root=path.resolve(__dirname,"..");
const dist=path.join(root,"frontend","dist");
const mime={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".ico":"image/x-icon",".webmanifest":"application/manifest+json"};
function safeFile(base,pathname){const target=path.resolve(base,"."+pathname);return target.startsWith(base+path.sep)?target:null;}
const server=http.createServer((req,res)=>{
 let pathname;try{pathname=decodeURIComponent(new URL(req.url,"http://127.0.0.1").pathname)}catch{res.writeHead(400).end("Bad request");return;}
 let file;
 if(pathname==="/")file=path.join(root,"index.html");
 else if(pathname==="/study"||pathname.startsWith("/study/")){const assetAt=pathname.indexOf("/assets/");file=assetAt>=0?safeFile(dist,pathname.slice(assetAt)):path.join(dist,"index.html");}
 else{
  file=safeFile(root,pathname);
  if((!file||!fs.existsSync(file)||!fs.statSync(file).isFile())&&pathname.startsWith("/assets/"))file=safeFile(dist,pathname);
  if(file&&fs.existsSync(file)&&fs.statSync(file).isDirectory())file=path.join(file,"index.html");
 }
 if(!file||!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404,{"content-type":"text/plain; charset=utf-8"}).end("Not found");return;}
 res.writeHead(200,{"content-type":mime[path.extname(file).toLowerCase()]||"application/octet-stream","cache-control":"no-store"});
 if(req.method==="HEAD"){res.end();return;}fs.createReadStream(file).pipe(res);
});
server.listen(Number(process.env.PORT||4173),"127.0.0.1",()=>process.stdout.write("AIOU QA server ready on 4173\n"));
