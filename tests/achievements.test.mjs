import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {projects,chartGroups} from "../projects.js";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("Achievements is the eleventh destination and appears in the chart and portfolio directory",()=>{
 assert.equal(projects.length,11);
 assert.equal(projects[10][0],"achievements");
 assert(chartGroups.some(g=>g.projects.includes("achievements")));
 assert.match(read("index.html"),/Eleven islands\./);
 assert.match(read("index.html"),/>0\/11</);
 assert.match(read("main.js"),/const names=isAwards\?awardExhibits/);
});
test("Podium shades remain distinct and the two non-podium pills use one neutral palette",()=>{
 const style=read("style.css");
 for(let rank=1;rank<=3;rank++)assert(style.includes('data-place="'+rank+'"]'));
 assert.match(style,/\.profile-award-rank:is\(\[data-award="finalist"\],\[data-award="recognition"\]\)\{/);
 assert.doesNotMatch(style,/\.profile-award-rank\[data-award="(?:finalist|recognition)"\]\s*\{/);
});
test("The directory records all listed credentials without exposing a résumé or credential IDs",()=>{
 const all=read("index.html").split('<article id="achievements"')[1].split("</article>")[0];
 assert.equal((all.match(/data-award-exhibit=/g)??[]).length,5);
 for(const name of ["Mayank Arora","Divyansh Singh Chouhan","Yashovardhan Singh"])assert(all.includes(name));
 const credentials=all.split('data-award-exhibit="3"')[1].split("</section>")[0];
 assert.equal((credentials.match(/<li><strong>/g)??[]).length,8);
 assert.doesNotMatch(all,/\b(?:UC-[0-9a-f]|YOGBJXWK|K5WRCSGO|CV\.pdf|resume\.pdf)/i);
});

test("M# is a separate exhibit, credits the full committee and keeps coursework distinct",()=>{
 const h=read("index.html").split('data-award-exhibit="4"')[1].split("</article>")[0];
 assert.match(read("main.js"),/"Certificates","M#"/);
 assert.match(h,/one of 18 Core Committee members/);
 for(const label of ["GitHub","Build checkpoints","VaultOne","Freshline"])assert(h.includes(label));
 assert.doesNotMatch(h,/won|participants served|5,000\+/i);
});
