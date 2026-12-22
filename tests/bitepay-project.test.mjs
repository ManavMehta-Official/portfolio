import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
import {projects} from "../projects.js";
const read=name=>readFileSync(new URL("../"+name,import.meta.url),"utf8");
test("BitePay describes a deployed campus project, its operators and the design contribution",()=>{
 const html=read("index.html").split('<article id="bitepay"')[1].split("</article>")[0];
 for(const phrase of ["Revels 2026","QR checkout","Hospitality and Food Service","My contribution","1,500+","Pragun’s rollout notes"])assert(html.includes(phrase));
 assert(!html.includes("not a live payment app"));
 assert.equal(projects[2][2],"Campus fintech");
 assert.match(projects[2][4],/digital wallet and QR checkout/);
});
test("BitePay’s checkout exhibit uses the common label and project-detail rendering",()=>{
 const main=read("main.js");
 assert.match(main,/isBitePay=docked===2/);
 assert.match(main,/isBitePay\?\["QR checkout"\]/);
 assert.match(main,/i===2\?"bitepay"/);
 assert.match(main,/BitePay · wallet interface design/);
});
