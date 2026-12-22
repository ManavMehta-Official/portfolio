import {createServer} from "node:http";
import {readFile} from "node:fs/promises";
import {resolve,extname,sep} from "node:path";
const base=resolve("dist"), types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"text/javascript; charset=utf-8",".jpg":"image/jpeg",".png":"image/png",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".xml":"application/xml; charset=utf-8",".txt":"text/plain; charset=utf-8"};
createServer(async (req,res)=>{
 try {
 const name=decodeURIComponent(new URL(req.url,"http://localhost").pathname), path=resolve(base,"."+name+(name.endsWith("/")?"index.html":""));
 if(!path.startsWith(base+sep)){res.writeHead(403).end();return}
 const b=await readFile(path);res.writeHead(200,{"Content-Type":types[extname(path)]??"application/octet-stream"}).end(b);
 }catch{res.writeHead(404,{"Content-Type":"text/plain"}).end("Not found. Run npm run build first.")}
}).listen(4173,"127.0.0.1",()=>console.log("The Coast: http://127.0.0.1:4173"));
