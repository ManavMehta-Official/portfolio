import {readFileSync} from "node:fs";
import {test} from "node:test";
import assert from "node:assert/strict";
import {projects} from "../projects.js";

test("SkyClub India replaces Chess Cove and links to the live app",()=>{
 assert.deepEqual(projects.slice(4,7).map(([id])=>id),["notes","skyclub","home"]);
 assert.equal(projects[5][1],"SkyClub India");
 const liveUrl="https://skyclub-india.vercel.app/";
 assert.deepEqual(projects[5][6],[["Open SkyClub India",liveUrl]]);
 const html=readFileSync(new URL("../index.html",import.meta.url),"utf8");
 const entry=html.match(/<article id="skyclub"[\s\S]*?<\/article>/)?.[0];
 assert.match(entry,/<h3>SkyClub India<\/h3>/);
 assert.equal(entry?.match(/\bhref="([^"]+)"/)?.[1],liveUrl);
 assert.doesNotMatch(entry,/link will be added/);
 assert.doesNotMatch(html,/Chess Cove|id="chess"/);
});
