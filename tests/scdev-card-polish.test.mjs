import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const read=path=>readFileSync(new URL("../"+path,import.meta.url));
test("SC Dev portraits and marks load from local portfolio assets",()=>{
 const main=read("main.js").toString(),html=read("index.html").toString();
 for(const name of ["logo-swvista","logo-bitepay","logo-perm","logo-revels","team-manav","team-pragun","team-lakshya","team-praket","team-sarthak"]){
  assert.ok(main.includes("./assets/sc-"+name+".webp"));
  assert.equal(read("assets/sc-"+name+".webp").subarray(8,12).toString(),"WEBP");
 }
 assert.doesNotMatch(html,/class="sc-project-icon"/);
 assert.match(html,/class="detail-link sc-story-link"/);
 assert.doesNotMatch(main,/SC Dev teammate/);
 assert.match(main,/sc-team-photo-placeholder/);
 assert.match(main,/MIT Manipal Student Council/);
 assert.match(main,/updateInterior\?\.\(time,reduced\)/);
});
test("Lighthouse gives the three places distinct medal treatments",()=>{
 const html=read("index.html").toString(),css=read("style.css").toString();
 assert.match(css,/linear-gradient\(155deg,var\(--metal-light\)/);
 assert.match(html,/medal-glint/);
 for(const place of ["1","2","3"]){
  assert.match(html,new RegExp('profile-award-rank" data-place="'+place+'"'));
  assert.ok(css.includes('data-place="'+place+'"'));
 }
});

test("Finalist and Recognition share the raised award treatment",()=>{
 const html=read("index.html").toString(),css=read("style.css").toString();
 for(const award of ["finalist","recognition"]){
  assert.match(html,new RegExp('data-award="'+award+'"><svg'));
  assert.ok(css.includes('data-award="'+award+'"'));
 }
 assert.match(css,/:is\(\[data-place\],\[data-award\]\)/);
});
