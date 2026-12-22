import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {test} from "node:test";
const read=path=>readFileSync(new URL("../"+path,import.meta.url),"utf8");
test("the Lighthouse has a public résumé and recognizable social links",()=>{
 const home=read("index.html").match(/<article id="home"[\s\S]*?<\/article>/)[0];
 for(const title of ["Experience","Education","Achievements"])assert.match(home,new RegExp("<h4>"+title+"</h4>"));
 assert.match(home,/Development Team Lead/);
 assert.match(home,/Nov 2025/);
 assert.equal([...home.matchAll(/<a href="https:\/\/[^"]+" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true"/g)].length,4);
 assert.doesNotMatch(home,/@learner\.manipal\.edu|I’m part of the Student Council development team/);
 assert.match(read("main.js"),/isSky\?\[p\[1\]\]/);
});
