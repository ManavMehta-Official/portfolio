import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {projects} from "../projects.js";

test("SkyClub India replaces Chess Cove at the same stop without a temporary link",()=>{
 assert.equal(projects.length,7);
 assert.deepEqual(projects.slice(4).map(([id])=>id),["notes","skyclub","home"]);
 assert.equal(projects[5][1],"SkyClub India");
 assert.deepEqual(projects[5][6],[]);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const entry=html.match(/<article id="skyclub"[\s\S]*?<\/article>/)?.[0];
 assert.match(entry,/<h3>SkyClub India<\/h3>/);
 assert.doesNotMatch(entry,/\bhref=/);
 assert.doesNotMatch(html,/Chess Cove|id="chess"/);
});
