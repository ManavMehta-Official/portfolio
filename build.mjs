import {writeSeo} from "./seo.mjs";
import {readFile,mkdir,writeFile,copyFile,rm,cp} from "node:fs/promises";
const rd=p=>readFile(p,"utf8");
await rm("dist",{recursive:true,force:true});
await mkdir("dist/vendor",{recursive:true});
for(const f of ["three.module.min.js","three.core.min.js"]) await copyFile("node_modules/three/build/"+f,"dist/vendor/"+f);
await copyFile("node_modules/three/LICENSE","dist/vendor/THREE-LICENSE.txt");
await cp("assets","dist/assets",{recursive:true});
for(const f of ["main.js","scenery.js","projects.js","navigation.js","night.js","style.css","pageviews.js"]) await copyFile(f,"dist/"+f);
for(const f of ["favicon.svg","favicon-48.png","favicon-dark-48.png","favicon.ico","apple-touch-icon.png"]) await copyFile("assets/"+f,"dist/"+f);
const source=await rd("index.html");
const {canonical,description}=await writeSeo(source);
if(process.argv.includes("--portable")){
  const core=await rd("dist/vendor/three.core.min.js");
  const mod=await rd("dist/vendor/three.module.min.js");
  const scene=await rd("scenery.js"), data=await rd("projects.js"), nav=await rd("navigation.js"),night=await rd("night.js");
  let main=await rd("main.js");
  for(const [name,type] of [["portfolio-deccan-chart.webp","image/webp"],["portfolio-frame-camera.webp","image/webp"],["portfolio-plane.webp","image/webp"],["portfolio-telescope.webp","image/webp"],["portfolio-bitepay-card.webp","image/webp"],["portfolio-oviya-logo.webp","image/webp"],["portfolio-trophy.webp","image/webp"],["portfolio-lighthouse.webp","image/webp"],["mit-food-court-sign.webp","image/webp"],["bitepay.webp","image/webp"],["tickets.webp","image/webp"],["playroom-poker.webp","image/webp"],["playroom-chess.webp","image/webp"],["playroom-ludo.webp","image/webp"],["playroom-four-in-a-row.webp","image/webp"],["playroom-business.webp","image/webp"],["playroom-battleship.webp","image/webp"],["studio-tickets.webp","image/webp"],["studio-bitepay.webp","image/webp"],["studio-onboarding.webp","image/webp"],["studio-quiz.webp","image/webp"],["studio-property.webp","image/webp"],["studio-services.webp","image/webp"],["frame-pipeline.svg","image/svg+xml"],["frame-benchmark.svg","image/svg+xml"],["deccan-admin-dashboard.webp","image/webp"],["deccan-ecommerce-catalog.webp","image/webp"],["sc-logo-swvista.webp","image/webp"],["sc-logo-bitepay.webp","image/webp"],["sc-logo-perm.webp","image/webp"],["sc-logo-revels.webp","image/webp"],["sc-team-manav.webp","image/webp"],["sc-team-pragun.webp","image/webp"],["sc-team-lakshya.webp","image/webp"],["sc-team-praket.webp","image/webp"],["sc-team-sarthak.webp","image/webp"],["vaultone-calculator.webp","image/webp"],["vaultone-landing.webp","image/webp"],["freshline-checkout.webp","image/webp"],["freshline-sales-report.webp","image/webp"],["msharp-techshila-small.webp","image/webp"],["msharp-techshila-group.webp","image/webp"],["tccam-delegate-badge.webp","image/webp"],["tccam-venue.webp","image/webp"],["tccam-certificate.webp","image/webp"],["inceptio-entrepreneurship-results.webp","image/webp"],["inceptio-team.webp","image/webp"],["inceptio-marketing-results.webp","image/webp"],["tccam-team.webp","image/webp"]]){
    const data="data:"+type+";base64,"+(await readFile("assets/"+name)).toString("base64");
    main=main.replace('new URL("./assets/'+name+'",import.meta.url)',JSON.stringify(data));
  }
  const style=await rd("style.css");
  const json=x=>JSON.stringify(x).replaceAll("<","\\u003c");
  const js=`const blob=s=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}));
const core=blob(${json(core)}),lib=blob(${json(mod)}.replaceAll('./three.core.min.js',core));
const scenery=blob(${json(scene)}.replace('from "three"','from "'+lib+'"')),data=blob(${json(data)}),nav=blob(${json(nav)}.replace('from "three"','from "'+lib+'"')),night=blob(${json(night)}.replace('from "three"','from "'+lib+'"'));
import(blob(${json(main)}.replace('from "three"','from "'+lib+'"').replace('./scenery.js',scenery).replace('./projects.js',data).replace('./navigation.js',nav).replace('./night.js',night))).catch(e=>{console.error("Portable startup failed",e);document.dispatchEvent(new Event("harbor:error"))});`;
  const inlineIcon="data:image/svg+xml;base64,"+(await readFile("assets/favicon.svg")).toString("base64");
  const offline=source.replace("<!-- portfolio-seo -->",
    '<meta name="robots" content="noindex"><meta name="description" content="'+description+'"><link rel="icon" href="'+inlineIcon+'">')
    .replaceAll('href="./work/"','href="'+canonical+'/work/"');
  const html=offline.replace('<link rel="stylesheet" href="./style.css">',"<style>"+style+"</style>")
    .replace(/<script type="importmap">.*?<\/script>/,"")
    .replace('<link rel="modulepreload" href="./main.js">',"")
    .replace('<script id="harbor-code" type="text/plain" data-src="./main.js"></script>',
      ()=>'<script id="harbor-code" type="text/plain">'+js+'</script>');
  await writeFile("/tmp/Manav-The-Coast-3D.html","<!-- "+(await rd("dist/vendor/THREE-LICENSE.txt"))+" -->\n"+html);
}
