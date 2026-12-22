import {mkdir, readFile, writeFile} from "node:fs/promises";
import {join} from "node:path";
import {projects} from "./projects.js";

const name="Manav Mehta";
const role="Designer & developer";
const description="Manav Mehta is a designer, developer, and MIT Manipal student. Explore Playroom, campus fintech, product design, and research across 11 interactive islands.";
const workDescription="Projects, design work, research, and awards by Manav Mehta, a designer and developer studying Computer Science and Financial Technology at MIT Manipal.";
const shareAlt="Manav Mehta, designer and developer, beside the moonlit 3D islands of his interactive portfolio.";
export const productionDefault="https://manavmehta.vercel.app";

const personLinks=[
  ["GitHub","https://github.com/ManavMehta-Official"],
  ["LinkedIn","https://www.linkedin.com/in/manav-mehta-79b264296/"],
  ["Dribbble","https://dribbble.com/manav_mehta"],
  ["X","https://x.com/manavmehta__"]
];

const e=value=>String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const json=value=>JSON.stringify(value).replaceAll("<","\\u003c");
const link=([label,href])=>`<a href="${e(href)}">${e(label)}</a>`;
function httpsOrigin(value){
  const url=new URL(value.includes("://")?value:"https://"+value);
  if(url.protocol!=="https:"||url.username||url.password||url.pathname!=="/"||url.search||url.hash){
    throw new Error("The portfolio URL must be an HTTPS origin with no path.");
  }
  return url.origin;
}
function origins(env){
  const canonical=httpsOrigin(env.PORTFOLIO_SITE_URL||productionDefault);
  const preview=env.VERCEL_ENV==="preview";
  const branch=env.VERCEL_BRANCH_URL||env.VERCEL_URL;
  return {canonical,shared:preview&&branch?httpsOrigin(branch):canonical,preview,analytics:env.VERCEL_ENV==="production"};
}

function webHead({canonical,shared,preview,analytics},path,title,summary,schema){
  const image=shared+"/assets/portfolio-share.jpg";
  return [
    `<meta name="description" content="${e(summary)}">`,
    '<meta name="theme-color" content="#151932">',
    `<meta name="robots" content="${preview?"noindex, follow":"index, follow, max-image-preview:large"}">`,
    `<link rel="canonical" href="${e(canonical+path)}">`,
    '<link rel="icon" href="/favicon-48.png" type="image/png" sizes="48x48" media="(prefers-color-scheme: light)">',
    '<link rel="icon" href="/favicon-dark-48.png" type="image/png" sizes="48x48" media="(prefers-color-scheme: dark)">',
    '<link rel="icon" href="/favicon.svg" type="image/svg+xml" sizes="any">',
    '<link rel="apple-touch-icon" href="/apple-touch-icon.png" sizes="180x180">',
    ...Object.entries({"og:type":"website","og:site_name":name,"og:locale":"en_IN","og:title":title,
      "og:description":summary,"og:url":shared+path,"og:image":image,
      "og:image:type":"image/jpeg","og:image:width":"1200","og:image:height":"630","og:image:alt":shareAlt})
      .map(([key,value])=>`<meta property="${key}" content="${e(value)}">`),
    ...Object.entries({"twitter:card":"summary_large_image","twitter:title":title,"twitter:description":summary,
      "twitter:image":image,"twitter:image:alt":shareAlt}).map(([key,value])=>`<meta name="${key}" content="${e(value)}">`),
    `<script type="application/ld+json">${json(schema)}</script>`,
    ...(analytics?[
      '<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments);};</script>',
      '<script defer src="/_vercel/insights/script.js"></script>'
    ]:[])
  ].join("\n  ");
}

const projectOrder=["playroom","studio","bitepay","deccan","scdev","frame","notes","skyclub","oviya","achievements"];
const workProjects=projectOrder.map(id=>projects.find(project=>project[0]===id));
const extra={
  scdev:"Our team works on practical campus tools, including the BitePay event wallet, the Student Council permission portal, and the Revels scanner.",
  achievements:"National competition results include first place at NMIMS Inceptio 8.0 Entrepreneurship, second place at the TCCAM Case-A-Thon, and third place at NMIMS Inceptio Marketing. The interactive pavilion also credits the teams and shows certificates and selected campus projects."
};
const followups={
  deccan:[["Deccan Ecommerce on GitHub","https://github.com/ManavMehta-Official/deccan-ecommerce"]],
  scdev:[["Read a teammate’s campus project write-up","https://pragunkakkar.vercel.app/blogs"]]
};
function workPage(config,person){
  const {canonical}=config;
  const schema={
    "@context":"https://schema.org","@type":"CollectionPage","@id":canonical+"/work/#collection",
    url:canonical+"/work/",name:"Projects by Manav Mehta",description:workDescription,about:person,
    mainEntity:{"@type":"ItemList",itemListElement:workProjects.map(([id,title,,,summary],i)=>({
      "@type":"ListItem",position:i+1,item:{"@type":"CreativeWork",name:title,description:summary,url:canonical+"/work/#"+id}
    }))}
  };
  return `<!doctype html>
<html lang="en"><head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${name}</title>
  ${webHead(config,"/work/","Projects by Manav Mehta",workDescription,schema)}
  <link rel="stylesheet" href="/work.css">
</head><body>
  <a class="work-skip" href="#selected-work">Skip to projects</a>
  <header class="work-header">
    <a class="work-home" href="/"><img src="/favicon.svg" width="36" height="36" alt="">Manav Mehta</a>
    <a class="work-sail" href="/">Explore the 3D portfolio ↗</a>
  </header>
  <main class="work-main">
    <section class="work-intro" aria-labelledby="work-title">
      <p class="work-kicker">Designer &amp; developer</p>
      <h1 id="work-title">Manav Mehta</h1>
      <p>I study Computer Science and Financial Technology at MIT Manipal and lead its Student Council development team. I build web products, design interfaces, and research how people use money and technology.</p>
      <nav class="work-links" aria-label="Find me online">${personLinks.map(link).join(" ")}</nav>
    </section>
    <section aria-labelledby="selected-work">
      <h2 id="selected-work" tabindex="-1">Selected work</h2>
      <nav class="work-jump" aria-label="Jump to a project">${workProjects.map(([id,title])=>link([title,"#"+id])).join(" ")}</nav>
      <div class="work-grid">${workProjects.map(([id,title,category,hook,summary,,links])=>`
        <article class="work-project" id="${e(id)}">
          <p class="work-kicker">${e(category)}</p>
          <h3>${e(title)}</h3>
          <p class="work-hook">${e(hook)}</p>
          <p>${e(extra[id]||summary)}</p>
          ${(links.length||followups[id])?`<p class="work-links">${[...links,...(followups[id]||[])].map(link).join(" ")}</p>`:""}
        </article>`).join("")}
      </div>
    </section>
  </main>
  <footer class="work-footer"><a href="/">Back to the interactive world</a></footer>
</body></html>\n`;
}

export async function writeSeo(home,{env=process.env,output="dist"}={}){
  const out=path=>join(output,path);
  const config=origins(env);
  const {canonical}=config;
  const person={"@type":"Person","@id":canonical+"/#manav-mehta",name,url:canonical+"/",
    jobTitle:role,description:"Designer and developer studying Computer Science and Financial Technology at MIT Manipal.",
    sameAs:personLinks.map(([,href])=>href)};
  const schema={"@context":"https://schema.org","@graph":[
    {"@type":"WebSite","@id":canonical+"/#website",name,url:canonical+"/",publisher:{"@id":person["@id"]}},
    {"@type":"ProfilePage","@id":canonical+"/#profile",name,url:canonical+"/",description,
      isPartOf:{"@id":canonical+"/#website"},mainEntity:person}
  ]};
  if(!home.includes("<!-- portfolio-seo -->"))throw new Error("Missing portfolio SEO head marker");
  await mkdir(out("work"),{recursive:true});
  await Promise.all([
    writeFile(out("index.html"),home.replace("<!-- portfolio-seo -->",()=>webHead(config,"/",name,description,schema))),
    writeFile(out("work/index.html"),workPage(config,person)),
    writeFile(out("work.css"),await readFile(new URL("./work.css",import.meta.url))),
    writeFile(out("robots.txt"),`User-agent: *\nAllow: /\n\nSitemap: ${canonical}/sitemap.xml\n`),
    writeFile(out("sitemap.xml"),`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${e(canonical+"/")}</loc></url>\n  <url><loc>${e(canonical+"/work/")}</loc></url>\n</urlset>\n`)
  ]);
  return {description,canonical};
}
