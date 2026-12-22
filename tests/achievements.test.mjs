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
 assert.equal((all.match(/data-award-exhibit=/g)??[]).length,7);
 for(const name of ["Mayank Arora","Divyansh Singh Chouhan","Yashovardhan Singh"])assert(all.includes(name));
 const credentials=all.split('data-award-exhibit="3"')[1].split('data-award-exhibit="4"')[0];
 assert.equal((credentials.match(/<li data-credential>/g)??[]).length,8);
 assert.doesNotMatch(all,/\b(?:UC-[0-9a-f]|YOGBJXWK|K5WRCSGO|CV\.pdf|resume\.pdf)/i);
});


const exhibit=(id)=>read("index.html").split('data-award-exhibit="'+id+'"')[1].split("</section>")[0];
test("M#, VaultOne and Freshline are three separate exhibits",()=>{
 const m=read("main.js");
 assert.match(m,/"Certificates","M#","VaultOne","Freshline"/);
 assert.match(exhibit(4),/17-member Core Committee and a 29-member Organizing Committee/);
 assert.match(exhibit(4),/Build checkpoints/);
 assert.doesNotMatch(exhibit(4),/VaultOne|Freshline|More campus work/);
 for(const name of ["Dhruv Tewtia","Anmol Singh","Mayank Arora","Manav Mehta","Sai Darshith","Shrey Vashishth"])assert(exhibit(5).includes(name));
 assert.match(exhibit(6),/Vansh Jaju[\s\S]*?Mayank Arora/);
});
test("Each podium finish gives its national context and credits the right team",()=>{
 for(const i of [0,1,2])assert.match(exhibit(i),/National-level (event|competition)/);
 for(const i of [0,2])assert.match(exhibit(i),/Ananya Bharadwaj[\s\S]*?Nekhilesh Agarwal/);
 assert.match(exhibit(1),/data-mayank-recap[^>]*target="_blank" rel="noopener noreferrer"/);
 assert.match(read("style.css"),/\.award-podium\s*\{\s*background:transparent;border:0/);
});

test("The campus exhibits render genuine demo screenshots and make the sample data clear",()=>{
 const main=read("main.js"),build=read("build.mjs");
 for(const path of ["vaultone-calculator.webp","vaultone-landing.webp","freshline-checkout.webp","freshline-sales-report.webp"]){
  assert(main.includes('new URL("./assets/'+path+'"'));
  assert(build.includes(path));
  const asset=readFileSync(new URL("../assets/"+path,import.meta.url));
  assert.equal(asset.subarray(8,12).toString(),"WEBP");
 }
 assert.match(main,/attachAwardScreens\(copy,awardProjectScreens\[selected\]\)/);
 assert.match(main,/not a live deposit offer/);
});
test("Frame credits Vansh Jaju in the article reused by its detail view",()=>{
 const frame=read("index.html").split('<article id="frame"')[1].split("</article>")[0];
 assert.match(frame,/Built with Vansh Jaju/);
});

test("Award screenshots keep their ratios below the teammate credits",()=>{
 const main=read("main.js"),style=read("style.css");
 assert.match(main,/container\.append\(media\)/);
 assert.match(main,/img\.width=width;img\.height=height/);
 assert.match(style,/#dcontent \.award-product-shot img\{[^}]*height:auto;max-height:none/);
});

test("Manav appears once and first in each gallery team",()=>{
 for(const id of [0,1,2,5,6]){
  const roster=exhibit(id).split('class="award-credits"')[1];
  assert.match(roster,/<ul><li>Manav Mehta<\/li>/);
  assert.equal((roster.match(/<li>Manav Mehta<\/li>/g)??[]).length,1);
 }
});
test("Both pictured projects link to their real public codebases",()=>{
 assert.match(exhibit(5),/href="https:\/\/github\.com\/Anmol-240958212\/FD_Module" target="_blank"/);
 assert.match(exhibit(6),/href="https:\/\/github\.com\/ManavMehta-Official\/super-market-automation" target="_blank"/);
});

test("Uploaded photos map to the four correct Achievements exhibits",()=>{
 const main=read("main.js"),build=read("build.mjs");
 for(const [id,shot] of [[0,"inceptio-entrepreneurship-results.webp"],[1,"tccam-team.webp"],[2,"inceptio-marketing-results.webp"],[4,"msharp-techshila-small.webp"]]){
  const media=main.split("const awardProjectScreens={")[1].split("\n"+id+":[")[1].split("\n ],")[0];
  assert(media.includes(shot),shot);
 }
 assert.equal((main.match(/new URL\("\.\/assets\/inceptio-team\.webp"/g)??[]).length,1);
 for(const path of ["msharp-techshila-small.webp","msharp-techshila-group.webp","tccam-delegate-badge.webp","tccam-venue.webp","tccam-certificate.webp","inceptio-entrepreneurship-results.webp","inceptio-team.webp","inceptio-marketing-results.webp"]){
  assert(build.includes(path));
  assert.equal(readFileSync(new URL("../assets/"+path,import.meta.url)).subarray(8,12).toString(),"WEBP");
 }
});

test("TCCAM links directly to Mayank’s post and carries the new team photo",()=>{
 assert.match(exhibit(1),/data-mayank-recap href="https:\/\/www\.linkedin\.com\/posts\/angeloarise_malpemeen-tccam-casecompetition-ugcPost-7473707259366121472-Vc2k\/" target="_blank"/);
 assert.match(read("main.js"),/new URL\("\.\/assets\/tccam-team\.webp"/);
 assert.match(read("build.mjs"),/tccam-team\.webp/);
 assert.equal(readFileSync(new URL("../assets/tccam-team.webp",import.meta.url)).subarray(8,12).toString(),"WEBP");
});
test("Certificates form one list without subheadings and retain all issuers and dates",()=>{
 const wall=read("index.html").split('data-award-exhibit="3"')[1].split('data-award-exhibit="4"')[0];
 assert.equal((wall.match(/<ul class="award-record-list"/g)??[]).length,1);
 assert.doesNotMatch(wall,/<h[45]>(?:Recognition|Course &amp; training credentials|Hackathon participation)<\/h[45]>/);
 assert.equal((wall.match(/<time datetime="\d{4}-\d{2}"/g)??[]).length,8);
 assert.equal((wall.match(/class="award-record-copy"/g)??[]).length,10);
});

test("Achievements never shows the Browse awards shortcut in either sailing mode",()=>{
 const main=read("main.js");
 assert.match(main,/el\("browse-exhibits"\)\.hidden=isAwards;/);
 assert.doesNotMatch(main,/Browse awards/);
 assert.doesNotMatch(read("style.css"),/\[data-awards\] #browse-exhibits/);
});
