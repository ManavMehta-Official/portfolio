import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {scDevTeam} from "../projects.js";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("Techshila connects five teammates and the laptop displays campus work",()=>{
 assert.deepEqual(scDevTeam.map(p=>p.name),["Manav","Praket","Pragun","Sarthak","Lakshya"]);
 assert.deepEqual(scDevTeam.map(p=>new URL(p.href).pathname),[
  "/in/manav-mehta-79b264296/","/in/praket-reddy-ragannagari-05bb89367/","/in/pragun-kakkar-b3bab1330/",
  "/in/sarthak-sharma-07280b220/","/in/lakshya-singhi-a3108736a/",
 ]);
 const article=read("index.html").match(/<article id="scdev"[\s\S]*?<\/article>/)?.[0];
 for(const project of ["SWVista","BitePay","Perm Portal","Revels Ticket Scanner"])assert.ok(article.includes(project));
 assert.match(article,/data-sc-team/);
 const main=read("main.js");
 assert.match(main,/isSCDev\?\[\.\.\.scDevTeam\.map\(\(\{name\}\)=>name\),"Campus projects"\]/);
 assert.match(main,/window\.open\(scDevTeam\[index\]\.href,"_blank","noopener,noreferrer"\)/);
});
