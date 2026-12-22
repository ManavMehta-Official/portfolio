import test from "node:test";
import assert from "node:assert/strict";
import {mkdtemp, readFile, rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {productionDefault, writeSeo} from "../seo.mjs";

const source=await readFile(new URL("../index.html",import.meta.url),"utf8");
async function withOutput(env,check){
 const output=await mkdtemp(join(tmpdir(),"portfolio-seo-"));
 try{
  await writeSeo(source,{env,output});
  await check(path=>readFile(join(output,path),"utf8"));
 }finally {await rm(output,{recursive:true,force:true});}
}

test("production metadata, readable project content and discovery files agree",async()=>{
 await withOutput({},async read=>{
  const head=await read("index.html");
  assert.match(head,/<title>Manav Mehta<\/title>/);
  assert.ok(head.includes(`rel="canonical" href="${productionDefault}/"`));
  assert.match(head,/portfolio-share\.jpg/);
  assert.match(head,/summary_large_image/);
  assert.match(head,/favicon\.svg/);
  const schema=JSON.parse(head.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)[1]);
  assert.equal(schema["@graph"][1].mainEntity.name,"Manav Mehta");
  assert.match(head,/href="\.\/work\/"/);
  const work=await read("work/index.html");
  assert.equal([...work.matchAll(/<article class="work-project"/g)].length,10);
  assert.match(work,/id="bitepay"/);
  assert.doesNotMatch(work,/type="module"|<canvas/);
  assert.match(await read("robots.txt"),/User-agent: \*\nAllow: \//);
  assert.ok((await read("sitemap.xml")).includes(`<loc>${productionDefault}/work/</loc>`));
 });
});

test("preview URLs are out of the index and cannot replace the production canonical",async()=>{
 await withOutput({VERCEL_ENV:"preview",VERCEL_BRANCH_URL:"portfolio-preview.vercel.app"},async read=>{
  const head=await read("index.html");
  assert.match(head,/name="robots" content="noindex, follow"/);
  assert.ok(head.includes(`rel="canonical" href="${productionDefault}/"`));
  assert.match(head,/https:\/\/portfolio-preview\.vercel\.app\/assets\/portfolio-share\.jpg/);
 });
});

test("Vercel Web Analytics is loaded once per document, in production only",async()=>{
 for(const env of [{VERCEL_ENV:"production"},{VERCEL_ENV:"preview"},{VERCEL_ENV:"development"},{}]){
  await withOutput(env,async read=>{
   for(const path of ["index.html","work/index.html"]){
    const html=await read(path);
    const analytics=html.match(/<script defer src="\/_vercel\/insights\/script\.js"><\/script>/g)??[];
    assert.equal(analytics.length,Number(env.VERCEL_ENV==="production"),path);
    if(analytics.length)assert.ok(html.indexOf("window.va=")<html.indexOf(analytics[0]));
   }
  });
 }
});
