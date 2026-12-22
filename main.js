import * as T from "three";
import {nightSky,waterShader,seaVertexShader,waveGLSL,waterHeight} from "./night.js";
import {planTourLeg,advanceTourLeg,sidewaysMooring,newCameraRig,updateCameraRig,arrivalPose,fitIslandChart,placeChartLabels,stepSteering,startDeparture,departureFrame,closestCameraShore,nearbyIslandIndex,exhibitPose,placeExhibitPills,placeGalleryPills,galleryFootprints,placeKeeperOverlays,keeperMeowDelay,joystickInput,islandCueIndex,islandCueBearing,placeIslandCue,moveHull,planHullRecoil,advanceHullRecoil} from "./navigation.js";
import {projects,chartGroups,oviyaCollections,scDevTeam,guidedTourOrder} from "./projects.js";
import {island,illum,boat,batchStatic,distantShore,lighthouseLamp,lighthouseAngle,bankAngle,waterWake,cherryFall,harborWildlife,constrainToLagoon,setIslandDaylight,playroomLogo,islandCollision} from "./scenery.js";
const el=id=>document.getElementById(id);
const themeKey="portfolio-daylight";
const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
const portrait=()=>innerWidth<661;
const world=el("world"), frame=el("scene"), markers=el("beacons"), dialog=el("details");
const cardSource=el("project-cards").content,directory=el("project-directory");
let directoryFocus;
document.querySelectorAll("[data-project-directory]").forEach(link=>link.onclick=e=>{
 e.preventDefault();
 if(directory.open)return;
 directoryFocus=link;
 if(!el("projectlist").childElementCount)buildProjectDirectory();
 directory.showModal();el("close-directory").focus();
});
el("close-directory").onclick=()=>directory.close();
directory.addEventListener("close",()=>directoryFocus?.focus({preventScroll:true}));
const playroomGames=[
 {name:"Poker",path:"poker",image:new URL("./assets/playroom-poker.webp",import.meta.url),alt:"A Playroom Hold’em hand on the flop, with the board and action buttons visible",copy:"Host a Texas Hold’em table, invite friends, and play with non-redeemable chips. The table shows whose turn it is and which actions are available."},
 {name:"Chess",path:"chess",image:new URL("./assets/playroom-chess.webp",import.meta.url),alt:"A Playroom chess match underway with pieces developed from both sides",copy:"Play a friend online or take turns on one device. Select a piece to see its legal moves, then choose a highlighted square."},
 {name:"Ludo",path:"ludo",image:new URL("./assets/playroom-ludo.webp",import.meta.url),alt:"The Playroom Ludo board mid-match with pegs on the track and the die showing a roll",copy:"Start a room for two to four players. Roll the die, choose a peg, and race to bring all four home."},
 {name:"Four in a Row",path:"four-in-a-row",image:new URL("./assets/playroom-four-in-a-row.webp",import.meta.url),alt:"Playroom Four in a Row with discs mid-match",copy:"Drop discs into the grid and connect four horizontally, vertically, or diagonally before your opponent."},
 {name:"Business",path:"city-circuit",image:new URL("./assets/playroom-business.webp",import.meta.url),alt:"Playroom Business with players and properties on the city board",copy:"Buy and trade properties, collect rent, and build up your holdings in a city board game for two to four friends."},
 {name:"Battleship",path:"fleet-guess",image:new URL("./assets/playroom-battleship.webp",import.meta.url),alt:"The Playroom Fleet Guess board during a match",copy:"Hide your ships, then take turns guessing squares on your opponent’s grid. Playroom calls this game Fleet Guess."}
];
const playroomOverview={
 what:"Playroom is a browser arcade for playing familiar games with friends, from quick rounds of Four in a Row to Ludo, Chess, and play-chip Poker.",
 why:"I built it because getting everyone into the same game should take one link, not an app install, a new account, or a pile of setup steps.",
 how:"Open a game, create a private room, and send the invite link. The interface shows whose turn it is and what they can do next. Chess also works on one device."
};
const studioShots=[
 {short:"Ticket Passes",title:"Artist-Centric Digital Ticket Passes",category:"Event experience",copy:"Concert passes with artist photography, distinct colors, and a ticket-stub layout.",link:"https://dribbble.com/shots/27104901-Artist-Centric-Digital-Ticket-Passes",image:new URL("./assets/studio-tickets.webp",import.meta.url),alt:"Artist-Centric Digital Ticket Passes by Manav Mehta"},
 {short:"BitePay",title:"BitePay — Digital Wallet Payments",category:"Fintech design",copy:"A campus dining wallet that puts QR payments, daily allowance, and recent spending in one place.",link:"https://dribbble.com/shots/27096719-BitePay-Digital-Wallet-Payments",image:new URL("./assets/studio-bitepay.webp",import.meta.url),alt:"BitePay — Digital Wallet Payments by Manav Mehta"},
 {short:"PropertyTech",title:"PropertyTech — Aspirational Onboarding & Identity Experience",category:"Onboarding",copy:"A split-screen property sign-up that pairs architectural photography with a short form. The imagery sets the tone without competing with the sign-up action.",link:"https://dribbble.com/shots/27020649-PropertyTech-Aspirational-Onboarding-Identity-Experience",image:new URL("./assets/studio-onboarding.webp",import.meta.url),alt:"PropertyTech — Aspirational Onboarding & Identity Experience by Manav Mehta"},
 {short:"Quiz Interface",title:"Minimalist Quiz Interface: Political Assessment Component",category:"Questionnaire design",copy:"A one-question-at-a-time assessment with a five-point response scale and a visible progress indicator. Keeping each screen focused makes the next action clear.",link:"https://dribbble.com/shots/27020659-Minimalist-Quiz-Interface-Political-Assessment-Component",image:new URL("./assets/studio-quiz.webp",import.meta.url),alt:"Minimalist Quiz Interface: Political Assessment Component by Manav Mehta"},
 {short:"Property Bento",title:"Premium Property Management & Real Estate Bento Box Grid",category:"Dashboard design",copy:"A modular dashboard that groups occupancy, payouts, and move-out tasks into separate panels, so each kind of work has a clear place.",link:"https://dribbble.com/shots/27409414-Premium-Property-Management-Real-Estate-Bento-Box-Grid",image:new URL("./assets/studio-property.webp",import.meta.url),alt:"Premium Property Management & Real Estate Bento Box Grid by Manav Mehta"},
 {short:"Public Services",title:"Modernizing the Government Service Experience",category:"Public service design",copy:"A search-first public-service portal concept. Instead of making people know which department runs a service, the interface gives them one place to start.",link:"https://dribbble.com/shots/27195399-Modernizing-the-Government-Service-Experience",image:new URL("./assets/studio-services.webp",import.meta.url),alt:"Modernizing the Government Service Experience by Manav Mehta"}
];
const scAppMarks={
 swvista:new URL("./assets/sc-logo-swvista.webp",import.meta.url),
 bitepay:new URL("./assets/sc-logo-bitepay.webp",import.meta.url),
 perm:new URL("./assets/sc-logo-perm.webp",import.meta.url),
 revels:new URL("./assets/sc-logo-revels.webp",import.meta.url)
};
const scPortraits={
 Manav:new URL("./assets/sc-team-manav.webp",import.meta.url),
 Pragun:new URL("./assets/sc-team-pragun.webp",import.meta.url),
 Lakshya:new URL("./assets/sc-team-lakshya.webp",import.meta.url),
 Praket:new URL("./assets/sc-team-praket.webp",import.meta.url),
 Sarthak:new URL("./assets/sc-team-sarthak.webp",import.meta.url)
};
const projectArtwork={
 bitepay:new URL("./assets/bitepay.webp",import.meta.url),
 deccan:new URL("./assets/deccan-admin-dashboard.webp",import.meta.url),
 frame:new URL("./assets/frame-pipeline.svg",import.meta.url)
};
let focusBack=null;
function node(tag,cls,text){
 const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;
}
function buildProjectDirectory(){
 const list=el("projectlist"),fragment=document.createDocumentFragment();
 const order=["playroom","studio","bitepay","deccan","scdev","frame","notes","skyclub","oviya","achievements","home"];
 const images={
  bitepay:new URL("./assets/portfolio-bitepay-card.webp",import.meta.url),
  frame:new URL("./assets/portfolio-frame-camera.webp",import.meta.url),
  deccan:new URL("./assets/portfolio-deccan-chart.webp",import.meta.url),
  notes:new URL("./assets/portfolio-telescope.webp",import.meta.url),
  skyclub:new URL("./assets/portfolio-plane.webp",import.meta.url),
  oviya:new URL("./assets/portfolio-oviya-logo.webp",import.meta.url),
  achievements:new URL("./assets/portfolio-trophy.webp",import.meta.url),
  home:new URL("./assets/portfolio-lighthouse.webp",import.meta.url)
 };
 const stub="M20 0H34C36 10 45 17 56 17H92C103 17 112 10 114 0H154C156 10 165 17 176 17H212C223 17 232 10 234 0H249Q269 0 269 20V416Q269 435 250 435H19Q0 435 0 416V20Q0 0 20 0Z";
 const ticketClips=[137,445,754].map(x=>'<path d="'+stub+'" transform="translate('+x+' 42)"/>').join("");
 const studioTickets='<svg viewBox="126 32 910 454" focusable="false"><defs><clipPath id="project-ticket-cutouts">'+ticketClips+'</clipPath></defs><image href="'+studioShots[0].image+'" width="1160" height="479" clip-path="url(#project-ticket-cutouts)"/></svg>';
 const seats=[[289,193,124,47,14],[18,245,126,48,13],[559,245,125,48,13],[18,567,126,47,13],[560,567,124,47,13],[289,623,124,50,14],[384,663,24,15,7]];
 const holeCards=[[317,242],[352,242],[69,295],[104,295],[565,295],[600,295],[59,518],[94,518],[573,518],[608,518],[311,567],[353,567]];
 const pokerClips='<rect x="48" y="244" width="607" height="378" rx="189"/>'+seats.map(([x,y,w,h,r])=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'"/>').join("")+holeCards.map(([x,y])=>'<rect x="'+x+'" y="'+y+'" width="'+(y===567?38:34)+'" height="'+(y===567?55:47)+'" rx="5"/>').join("");
 // Cut out the table and its attached seats from the real Playroom demo hand.
 const pokerTable='<svg viewBox="10 185 681 500" focusable="false"><defs><clipPath id="project-poker-cutout">'+pokerClips+'</clipPath></defs><image href="'+playroomGames[0].image+'" width="1030" height="785" clip-path="url(#project-poker-cutout)"/></svg>';
 const blurbs={
  playroom:"A browser arcade for friends. One link, no accounts or installs.",
  studio:"Six interface designs, from concert passes to public services.",
  bitepay:"A digital food wallet and QR checkout for Revels 2026.",
  deccan:"Starter templates for admin dashboards and e-commerce.",
  scdev:"Meet the team building digital tools for MIT Manipal.",
  frame:"What film metadata, plots, and posters can tell us about box office.",
  notes:"How college-age users choose their everyday UPI app.",
  skyclub:"A web project for finding affordable flights.",
  oviya:"A storefront for handcrafted Indian décor.",
  achievements:"Competition wins, certificates, and the teams behind them.",
  home:"My experience, interests, and links around the web."
 };
 for(const key of order){
  const index=projects.findIndex(project=>project[0]===key);
  const [,title,category]=projects[index];
  const tile=node("button","project-tile");tile.type="button";
  tile.dataset.project=key;tile.setAttribute("aria-haspopup","dialog");
  const label="project-tile-title-"+key;tile.setAttribute("aria-labelledby",label);
  const top=node("span","project-tile-top");
  const arrow=node("span","project-tile-arrow");arrow.setAttribute("aria-hidden","true");
  arrow.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18 18 6M8 6h10v10"/></svg>';
  top.append(node("span","project-tile-category",category),arrow);
  const heading=node("span","project-tile-title",title);heading.id=label;
  tile.append(top,heading,node("span","project-tile-copy",blurbs[key]));
  const media=node("span","project-tile-media");
  media.setAttribute("aria-hidden","true");
  if(images[key]){
   const img=node("img");img.alt="";img.decoding="async";
   img.loading=key==="playroom"||key==="studio"?"eager":"lazy";img.src=images[key];
   media.append(img);
  }else if(key==="scdev"){
   media.classList.add("project-tile-marks");
   for(const mark of Object.values(scAppMarks)){
    const img=node("img");img.src=mark;img.alt="";img.decoding="async";img.loading="lazy";media.append(img);
   }
  }else{
   media.classList.add("project-tile-vector");
   media.innerHTML=key==="playroom"?pokerTable:studioTickets;
  }
  tile.append(media);
  tile.onclick=()=>showCard(index,undefined,tile);
  fragment.append(tile);
 }
 list.append(fragment);
}
function detailHeading(title){
 const head=node("div","detail-intro");
 const h=node("h3","",title);h.id="dtitle";
 const longTitle=title.length>34;
 const parts=longTitle?title.match(/^(.+?)(?: — |: | & )(.+)$/):null;
 if(parts){
  h.textContent=parts[1];
  head.toggleAttribute("data-long-title",parts[1].length>24);
  h.append(document.createTextNode(" "),node("span","detail-title-subtitle",parts[2]));
 }else{
  head.toggleAttribute("data-long-title",longTitle);
 }
 head.append(h);return head;
}
function detailSection(title,copy){
 const s=node("section","detail-section");s.append(node("h4","",title),node("p","",copy));return s;
}
function detailImage(src,alt,caption){
 const f=node("figure","detail-media"),img=node("img");
 img.src=src;img.alt=alt;img.decoding="async";f.append(img);
 if(caption)f.append(node("figcaption","",caption));return f;
}
function detailLink(title,url){
 const a=node("a","detail-link",title);a.href=url;return a;
}
function displayDetails(article,view,kicker,trigger=document.activeElement){
 if(!dialog.open)focusBack=trigger;
 for(const [i,img] of Array.from(article.querySelectorAll(".detail-media img")).entries()){
  if(i>0)img.loading="lazy";
 }
 dialog.dataset.view=view;
 el("details-kicker").textContent=kicker;
 el("dcontent").replaceChildren(article);el("dcontent").scrollTop=0;if(!dialog.open)dialog.showModal();el("close").focus({preventScroll:true});
}
function showPlayroomGame(i,trigger=document.activeElement){
 const game=playroomGames[i];if(!game)return;
 const a=node("article","entry playroom-game-card portfolio-detail");
 a.append(detailHeading(game.name+" on Playroom"));
 const layout=node("div","detail-grid");
 layout.append(detailImage(game.image,game.alt,"Playroom gameplay · demo match"));
 const body=node("div","detail-notes");
 body.append(detailSection("How it plays",game.copy),detailSection("What Playroom is",playroomOverview.what),detailSection("Why I built it",playroomOverview.why));
 body.append(detailLink("Play "+game.name,"https://playroom-alpha.vercel.app/"+game.path+"/"));
 layout.append(body);a.append(layout);displayDetails(a,"playroom","Playroom / Game gallery",trigger);
}
function showPlayroomOverview(trigger=document.activeElement){
 const a=node("article","entry portfolio-detail");
 a.append(detailHeading("Playroom"));
 const layout=node("div","detail-grid");
 layout.append(detailImage(playroomGames[3].image,playroomGames[3].alt,"Four in a Row · a round in progress"));
 const body=node("div","detail-notes");
 body.append(detailSection("What it is",playroomOverview.what),detailSection("Why I built it",playroomOverview.why),detailSection("How it works",playroomOverview.how));
 body.append(detailLink("Open Playroom","https://playroom-alpha.vercel.app/"),detailLink("Source on GitHub",projects[0][6][1][1]));
 layout.append(body);a.append(layout);displayDetails(a,"playroom","Playroom / Project details",trigger);
}
function showStudioShot(i,trigger=document.activeElement){
 const shot=studioShots[i];if(!shot)return;
 const a=node("article","entry portfolio-detail");
 a.append(detailHeading(shot.title));
 const layout=node("div","detail-grid");
 layout.append(detailImage(shot.image,shot.alt,"Original Dribbble shot"));
 const body=node("div","detail-notes");
 body.append(detailSection("Design intent",shot.copy),detailLink("View on Dribbble",shot.link));
 layout.append(body);a.append(layout);displayDetails(a,"studio","Design Studio / "+String(i+1).padStart(2,"0"),trigger);
}
function showDeccanEcommerce(trigger){
 const a=node("article","entry portfolio-detail");a.append(detailHeading("Deccan Ecommerce"));
 const layout=node("div","detail-grid"),body=node("div","detail-notes detail-project-copy");
 layout.append(detailImage(new URL("./assets/deccan-ecommerce-catalog.webp",import.meta.url),"Illustration of the Deccan Ecommerce catalog with sample categories, prices, stock and featured items","Catalog illustration · sample products"));
 body.append(
  detailSection("What it is","A back-office template for running a product catalog. It brings products, categories, stock, pricing and images into one place."),
  detailSection("How it works","Admins can filter and edit products, organize their images and choose a cover photo. The media library keeps product images easy to find and reuse."),
  detailLink("View Deccan Ecommerce on GitHub","https://github.com/ManavMehta-Official/deccan-ecommerce")
 );
 layout.append(body);a.append(layout);displayDetails(a,"project","Deccan / Ecommerce",trigger);
}
const inceptioTeamPhoto={src:new URL("./assets/inceptio-team.webp",import.meta.url),width:554,height:1200,alt:"The three Team Pioneers members posing together indoors.",caption:"Team Pioneers · Inceptio 8.0"};
const awardProjectScreens={
0:[
  {src:new URL("./assets/inceptio-entrepreneurship-results.webp",import.meta.url),width:587,height:1200,alt:"Inceptio Entrepreneurship Challenge results naming Team Pioneers the winner.",caption:"Entrepreneurship Challenge · First place"},
  inceptioTeamPhoto
 ],
1:[
  {src:new URL("./assets/tccam-team.webp",import.meta.url),width:1440,height:1080,wide:true,alt:"Four TCCAM Case-A-Thon teammates taking a group photo at the event.",caption:"Our Case-A-Thon team · Magnify 2026"},
  {src:new URL("./assets/tccam-certificate.webp",import.meta.url),width:1440,height:810,alt:"Certificate of Merit awarded to Manav Mehta for second place at Case-A-Thon 2026.",caption:"TCCAM Case-A-Thon · Second-place certificate"},
  {src:new URL("./assets/tccam-delegate-badge.webp",import.meta.url),width:900,height:1200,alt:"Manav’s blue Magnify Case-A-Thon delegate badge.",caption:"Magnify 2026 · Delegate badge"},
  {src:new URL("./assets/tccam-venue.webp",import.meta.url),width:900,height:1200,alt:"Competition tables under the Magnify banner inside the venue.",caption:"Magnify 2026 · Event venue"}
 ],
2:[
  {src:new URL("./assets/inceptio-marketing-results.webp",import.meta.url),width:587,height:1200,alt:"Inceptio Marketing Challenge results listing Team Pioneers in third place.",caption:"Marketing Challenge · Third place"},
  inceptioTeamPhoto
 ],
4:[
  {src:new URL("./assets/msharp-techshila-small.webp",import.meta.url),width:1440,height:1080,alt:"Six people posing at the M# Hackathon entrance under the TechShila sign.",caption:"M# Hackathon · Outside TechShila"},
  {src:new URL("./assets/msharp-techshila-group.webp",import.meta.url),width:1440,height:1080,alt:"A group photo in front of TechShila during the M# Hackathon.",caption:"M# Hackathon · Group photo at TechShila"}
 ],
5:[
  {src:new URL("./assets/vaultone-calculator.webp",import.meta.url),width:1440,height:1097,alt:"VaultOne fixed-deposit calculator with a ₹5 lakh sample principal, 36-month term and a maturity estimate.",caption:"Fixed-deposit calculator · fictional rates and sample inputs"},
  {src:new URL("./assets/vaultone-landing.webp",import.meta.url),width:1328,height:1110,alt:"VaultOne’s dark green landing screen with an illustrative savings and transactions dashboard.",caption:"VaultOne landing screen · coursework prototype"}
 ],
6:[
  {src:new URL("./assets/freshline-checkout.webp",import.meta.url),width:1440,height:1080,alt:"Freshline clerk checkout with sample groceries in the bill and the amount due.",caption:"Freshline checkout · synthetic basket"},
  {src:new URL("./assets/freshline-sales-report.webp",import.meta.url),width:1440,height:1080,alt:"Freshline manager’s sales report with simulated revenue, cost and gross profit.",caption:"Freshline sales report · synthetic transactions"}
 ]
};
function attachAwardScreens(container,shots){
 if(!shots?.length)return;
 const media=node("div","award-product-media");
 const eventPhotos=Number(container.dataset.awardExhibit)<5;
 if(eventPhotos)media.classList.add("award-event-media");
 if(container.dataset.awardExhibit==="5")media.append(node("p","award-product-context","Coursework demo. The figures and rates shown are examples, not a live deposit offer."));
 for(const {src,width,height,wide,alt,caption} of shots){
  const figure=node("figure","award-product-shot"),img=node("img");
  if(eventPhotos&&(wide||width/height>1.55))figure.classList.add("award-event-wide");
  img.width=width;img.height=height;img.alt=alt;img.decoding="async";img.loading="lazy";img.src=src;figure.append(img,node("figcaption","",caption));media.append(figure);
 }
 // Images follow team credits and links in the content order.
 container.append(media);
}
const awardExhibits=["1st Place","2nd Place","3rd Place","Certificates","M#","VaultOne","Freshline"];
function showAwards(selected,trigger){
 const a=node("article","entry portfolio-detail");
 const source=cardSource.getElementById("achievements"),gallery=source.querySelector(".award-gallery");
 if(selected===undefined){
  a.append(detailHeading("Achievements"),source.querySelector(".awards-intro").cloneNode(true),gallery.cloneNode(true));
 }else{
  const exhibit=gallery.querySelector('[data-award-exhibit="'+selected+'"]');
  if(!exhibit)return;
  const copy=exhibit.cloneNode(true),title=copy.querySelector("h4");
  a.append(detailHeading(title.textContent));
  title.remove();
  attachAwardScreens(copy,awardProjectScreens[selected]);
  const layout=node("div","award-gallery award-gallery-single");layout.append(copy);a.append(layout);
 }
 displayDetails(a,"achievements",selected===undefined?"Awards, certificates & campus work":"Achievements / "+awardExhibits[selected],trigger);
}
function showCard(i,selected,trigger=document.activeElement){
 if(projects[i]?.[0]==="achievements"){showAwards(selected,trigger);return;}
 if(i===0){showPlayroomOverview(trigger);return;}
 const p=projects[i],source=cardSource.getElementById(p[0]).cloneNode(true);
 const title=i===4?p[3]:i===6?"Manav Mehta":source.querySelector("h3").textContent;
 if(i===4)source.querySelector(".case-subtitle")?.remove();
 const a=node("article","entry portfolio-detail");
 a.append(detailHeading(title));
 source.querySelector(".eyebrow").remove();source.querySelector("h3").remove();
 const layout=node("div","detail-grid"),body=node("div","detail-notes detail-project-copy");
 if(i===1){
  const visuals=node("div","detail-media frame-visuals");
  visuals.append(
   detailImage(projectArtwork.frame,"Diagram showing film metadata, plot text and optional poster features feeding Frame’s box-office return and downside estimates","Project pipeline · inputs and outputs"),
   detailImage(new URL("./assets/frame-benchmark.svg",import.meta.url),"Exploratory benchmark ROI error: metadata only 2.32, median baseline 2.38, and full multimodal 2.39; lower is better","Model comparison · 391 films in the reused temporal benchmark")
  );
  layout.append(visuals);
 }
 if(i===2)layout.append(detailImage(projectArtwork.bitepay,"BitePay mobile wallet design with the balance card and Scan action","BitePay · wallet interface design"));
 if(i===3)layout.append(detailImage(studioShots[0].image,studioShots[0].alt,"Selected work · digital ticket passes"));
 if(p[0]==="deccan")layout.append(detailImage(projectArtwork.deccan,"Deccan Admin overview with user counts, 14-day activity charts, and recent audit events","Deccan · admin dashboard"));
 body.append(...source.childNodes);layout.append(body);a.append(layout);
 if(p[0]==="scdev"){
  const team=body.querySelector("[data-sc-team]");
  for(const app of body.querySelectorAll("[data-sc-brand]")){
   const logo=node("img","sc-project-brand");logo.src=scAppMarks[app.dataset.scBrand];logo.alt=app.dataset.scBrand==="perm"?"MIT Manipal Student Council":"";logo.decoding="async";
   app.prepend(logo);
  }
  for(const person of scDevTeam){
   const tag=node("a","sc-team-member");tag.href=person.href;tag.target="_blank";tag.rel="noopener noreferrer";
   const portrait=scPortraits[person.name];
   if(portrait){
    const img=node("img","sc-team-photo");img.src=portrait;img.alt="";img.decoding="async";img.width=40;img.height=40;
    tag.append(img);
   }else{
    const marker=node("span","sc-team-photo-placeholder");
    marker.title="LinkedIn profile • photo unavailable";
    marker.innerHTML='<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>';
    tag.append(marker);
   }
   const copy=node("span","sc-member-copy");copy.append(node("strong","",person.fullName));
   const arrow=node("span","sc-team-arrow");arrow.innerHTML='<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg>';
   tag.append(copy,arrow);team?.append(tag);
  }
 }
 const view=i===2?"bitepay":i===4?"case-study":i===5?"skyclub":i===6?"lighthouse":p[0]==="scdev"?"scdev":"project";
 displayDetails(a,view,p[1]+" / "+(i===2?"Revels 2026":i===4?"Research paper":i===6?"About me":"Project details"),trigger);
}
el("close").addEventListener("click",()=>dialog.close());
dialog.addEventListener("close",()=>focusBack?.focus?.({preventScroll:true}));
function init(){
 const scene=new T.Scene();scene.background=new T.Color(0x141f43);scene.fog=new T.FogExp2(0x242e51,.0082);const sky=nightSky(scene);

 const lights=illum(scene);
 const dayButton=el("day-night");
 let dayMode="day";
 try{if(localStorage.getItem(themeKey)==="night")dayMode="night"}catch{}
 let blendDay=location.hash==="#world"?Number(dayMode==="day"):0;
 const atlasAmbient=new T.Color(0x9eb4e0),atlasKey=new T.Color(0xaac5ed);
 const dayColors={night:[0x4a4569,0xa9a6da,0x4a3448,0xb2a4d8,0xffa468,0x252540].map(c=>new T.Color(c)),
  day:[0xb3bdaf,0xccd0de,0x8d8b97,0xffd8a5,0xe5c7a8,0xb9c1ae].map(c=>new T.Color(c))};
 function applyDayLabel(){
  const day=dayMode==="day";world.dataset.lighting=dayMode;dayButton.ariaPressed=String(day);
  // Keep the toggle's accessible name stable; aria-pressed conveys the mode.
  dayButton.title=day?"Switch to night":"Switch to day";
  el("day-text").textContent=day?"Day":"Night";
 }
 applyDayLabel();
 dayButton.onclick=()=>{dayMode=dayMode==="day"?"night":"day";applyDayLabel();try{localStorage.setItem(themeKey,dayMode)}catch{}};
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:"low-power"});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.03;
 frame.append(renderer.domElement);renderer.domElement.setAttribute("aria-hidden","true");
 const camera=new T.PerspectiveCamera(55,1,.2,340), ortho=new T.OrthographicCamera(-1,1,1,-1,.1,340);
 const seaUniforms={t:{value:0},mapMode:{value:0},daylight:{value:blendDay},beaconOrigin:{value:new T.Vector2()},beaconDir:{value:new T.Vector2()}};
 const touchGPU=matchMedia("(pointer: coarse)");
 const seaSegments=innerWidth<661||touchGPU.matches?136:180;
 const sea=new T.Mesh(new T.PlaneGeometry(262,262,seaSegments,seaSegments),new T.ShaderMaterial({uniforms:seaUniforms,
 vertexShader:seaVertexShader,
 fragmentShader:waterShader}));
 sea.rotation.x=-Math.PI/2;sea.position.y=-.045;scene.add(sea);
 const islands=new T.Group();scene.add(islands);const land=projects.map((_,i)=>island(islands,i));const roofBox=new T.Box3();
 const cueLandmarks=land.map((a,i)=>{
  const center=a.cabinet.focus.getWorldPosition(new T.Vector3());
  const roof=center.clone();let silhouette=a.cabinet.focus.parent;
  if(i===6){
   a.object.traverse(o=>{if(o.userData.facet==="lighthouse")silhouette=o;});
   center.set(a.center.x,4.0,a.center.z);roof.set(a.center.x,0,a.center.z);
  }
  roof.y=roofBox.setFromObject(silhouette).max.y;
  return {center,roof};
 });
 land.forEach(a=>a.cabinet.prepare());const shores=land.map((_,i)=>islandCollision(i));

 distantShore(islands);batchStatic(islands);const lanternHalos=[],lamps=[],shorelines=[];islands.traverse(o=>{if(o.userData.billboard)lanternHalos.push(o);if(o.userData.duskOpacity!==undefined)lamps.push(o);if(o.userData.shorelineOpacity!==undefined)shorelines.push(o)});
 const foodCourtSign=land[2].object.getObjectByName("bitepay-mit-logo-sign");
 if(foodCourtSign){
  new T.TextureLoader().load(new URL("./assets/mit-food-court-sign.webp",import.meta.url),texture=>{
   texture.colorSpace=T.SRGBColorSpace;
   texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
   const sign=new T.Mesh(new T.PlaneGeometry(.735,.49),new T.MeshBasicMaterial({map:texture,toneMapped:false}));
   sign.name="bitepay-mit-emblem-plate";sign.position.z=.056;foodCourtSign.add(sign);
  });
 }
 const petals=reduced?null:cherryFall(scene,islands,{compact:portrait()});
 const wildlife=harborWildlife(scene,waterHeight);
 const beacon=lighthouseLamp(land[6]);
 seaUniforms.beaconOrigin.value.set(land[6].center.x,land[6].center.z);
 const vessel=boat(scene),wake=waterWake(scene,waveGLSL);
 let mode=location.hash==="#world"?"sail":"intro",previousChart="sail",last=performance.now(),speed=0,heading=-2.73, target=null,docked=-1,drag=null,tourLeg=null,bank=0,yawRate=0,recoil=null,lastRender=0,renderKey="",layout=0;
 const spawn=new T.Vector3(11,0,47), pos=spawn.clone(), pivot=new T.Vector3(0,0,5), camPos=new T.Vector3(12,11.5,60), focus=new T.Vector3(-.8,2.1,24), keys=new Set(), seen=new Set();
 const atlas=el("chart-atlas"),plot=el("chart-plot"),chartBoat=el("chart-boat-mark");
 const coastLines=plot.querySelector(".chart-coast-lines"),leaderLayer=plot.querySelector(".chart-leaders");
 const makeSvg=name=>document.createElementNS("http://www.w3.org/2000/svg",name);
 const chartLeaders=projects.map(()=>{const p=makeSvg("path");leaderLayer.append(p);return p;});
 const pins=projects.map((p,i)=>{
  const b=document.createElement("button");b.type="button";b.className="chart-destination";
  const tick=makeSvg("svg");tick.classList.add("chart-visited-check");tick.setAttribute("viewBox","0 0 24 24");
  tick.setAttribute("aria-hidden","true");tick.setAttribute("hidden","");
  const mark=makeSvg("path");mark.setAttribute("d","m5 12 4 4L19 6");tick.append(mark);
  b.append(tick,document.createTextNode(p[1]));
  b.addEventListener("click",()=>visitFromChart(i));markers.append(b);
  const group=chartGroups.find(group=>group.projects.includes(p[0]));
  b.dataset.chartGroup=group?.id??"home";
  b.setAttribute("aria-description",group?.label??"The center of the harbor");
  return b;
 });
 const regionNodes=chartGroups.map(({label,id,x,z})=>{
  const element=document.createElement("span");element.className="chart-region";element.dataset.chartGroup=id;
  element.textContent=label.replace(" & "," &\n");
  el("chart-regions").append(element);
  const key=document.createElement("span");key.dataset.chartGroup=id;key.textContent=label;
  el("chart-groups-key").append(key);
  return {element,key,x,z,id};
 });
 let chartContourLayout=-1,chartPaintLayout=-1;
 let chase=newCameraRig(heading), lastView=null, departure=null, approach=null;
 let openBuilding=null,nearby=-1,departed=-1;
 const meow=el("cat-meow");
 const keeperProfiles=projects[6][6].filter(([label])=>label!=="Dribbble");

 const galleryTextures=new WeakSet();
 let mouseAt=null;
 const arrival=el("arrival"),islandPanel=el("island-panel"),stick=el("boat-joystick");
 const mobileCards=matchMedia("(max-width: 660px), (pointer: coarse)");
 let stickPointer=null,stickSteer=0,stickDrive=0,stickOrigin=null;
 const islandCue=el("island-cue"),cueName=el("island-cue-name"),cueArrow=islandCue.querySelector("svg"),cueForward=new T.Vector3(),cueProjection=new T.Vector3(),cueRoof=new T.Vector3();
 let cueIndex=-1;
 let panelMotion=null;
 const exhibitPins=el("exhibit-pins");
 let exhibitLayout=0,exhibitLayoutAt=0;
 const invalidateExhibitLayout=()=>{exhibitLayout++;exhibitLayoutAt=performance.now();};
 let touring=false,tourScrollAt=0,touchStart=null,wheelSum=0,lastWheel=0;
 const opening=el("opening"), header=world.querySelector("header"), controls=header.querySelector(".actions");
 const camGoal=new T.Vector3(), lookGoal=new T.Vector3(), roomFocus=new T.Vector3(), work=new T.Vector3(), arrivalEye=new T.Vector3(), arrivalLook=new T.Vector3();
 const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
 const inWorld=()=>world.getBoundingClientRect().bottom>0&&world.getBoundingClientRect().top<innerHeight;
 // Resolution affects only the GPU buffer. Keep the CSS canvas, chart and
 // exhibit coordinates in CSS pixels even when the resolution adapts.
 const qualitySteps=[1,.87,.74], renderPhone=()=>worldWidth<=660||touchGPU.matches;
 let worldWidth=0,worldHeight=0,bufferRatio=0,qualityStep=0;
 let sampleFrames=0,sampleTime=0,fastSamples=0,GPUWorkSince=0;
 let previousTick=0,paintedLayout=-1,lastLighting=NaN,chartLit=null,worldOnScreen=true;
 const readDPR=()=>devicePixelRatio||1;
 let sampledDPR=readDPR();
 function resizeBuffer(){
  if(!worldWidth||!worldHeight)return;
  const compact=renderPhone(), pixelBudget=compact?1000000:2900000;
  const base=Math.min(readDPR(),compact?1.12:1.4,Math.sqrt(pixelBudget/(worldWidth*worldHeight)));
  bufferRatio=base*qualitySteps[qualityStep];
  renderer.setDrawingBufferSize(worldWidth,worldHeight,bufferRatio);
 }
 function resize(){
  const w=world.clientWidth,h=world.clientHeight;
  if(!w||!h||(worldWidth===w&&worldHeight===h&&sampledDPR===readDPR()))return;
  worldWidth=w;worldHeight=h;sampledDPR=readDPR();
  layout++;invalidateExhibitLayout();resizeBuffer();
  camera.aspect=w/h;camera.updateProjectionMatrix();fitIslandChart(ortho,land,w/h,land[6].center);
 }
 function samplePerformance(now,span){
  if(reduced||mode==="intro"||mode==="chart"||span<=0||span>160){
   sampleFrames=sampleTime=fastSamples=0;return;
  }
  sampleTime+=span;sampleFrames++;
  if(sampleFrames<30||sampleTime<1600)return;
  const average=sampleTime/sampleFrames;
  sampleTime=sampleFrames=0;
  if(now-GPUWorkSince<2100)return;
  if(average>25&&qualityStep<qualitySteps.length-1){
   qualityStep++;fastSamples=0;
  }else if(average<=18.5&&qualityStep>0){
   if(++fastSamples<3)return;
   qualityStep--;fastSamples=0;
  }else{
   fastSamples=0;return;
  }
  GPUWorkSince=now;resizeBuffer();
 }
 new ResizeObserver(resize).observe(world);resize();
 addEventListener("resize",resize,{passive:true});
 touchGPU.addEventListener("change",resizeBuffer);
 new IntersectionObserver(([entry])=>{worldOnScreen=entry.isIntersecting;}).observe(world);
 const topInset=()=>{world.style.setProperty("--touch-card-top",Math.ceil(header.getBoundingClientRect().height+8)+"px");invalidateExhibitLayout();};
 new ResizeObserver(topInset).observe(header);topInset();
 new ResizeObserver(invalidateExhibitLayout).observe(islandPanel);
 function paintChart(){
  chartPaintLayout=layout;
  const width=world.clientWidth,height=world.clientHeight;
  const screen=(x,z)=>{
   work.set(x,0,z).project(ortho);
   return {x:(work.x+1)*width*.5,y:(1-work.y)*height*.5};
  };
  const pixels=width/(ortho.right-ortho.left);
  const special=[2.64,.24,2.87,-.40,1.38,.34,1.57,-1.60,-.04,2.13,.83];
  const stops=land.map(({center},i)=>{
   const b=pins[i];b.hidden=false;
   const visited=seen.has(i);b.toggleAttribute("data-visited",visited);
   b.firstElementChild.toggleAttribute("hidden",!visited);
   b.setAttribute("aria-description",(visited?"Visited. ":"")+(chartGroups.find(group=>group.id===b.dataset.chartGroup)?.label??"The center of the harbor"));
   return {...screen(center.x,center.z),width:b.offsetWidth+6,height:b.offsetHeight+10,rx:pixels*7.25,ry:pixels*5.95,preferred:special[i]};
  });
  const regions=regionNodes.map(({element,x,z,id})=>{
   element.hidden=false;
   return {...screen(x,z),width:element.offsetWidth,height:element.offsetHeight,priority:id==="products"?1:0};
  });
  const short=height<640;
  const {tags,labels}=placeChartLabels({stops,regions,width,height,top:short?59:84,bottom:short?73:84});
  plot.setAttribute("viewBox",`0 0 ${width} ${height}`);
  tags.forEach(({x,y},i)=>{
   const b=pins[i],from=stops[i];
   b.style.left=x+"px";b.style.top=y+"px";
   const dx=x-from.x,dy=y-from.y,dist=Math.hypot(dx,dy)||1;
   const near=Math.min(.62,1/dist*(from.ry+3));
   const line=chartLeaders[i];line.setAttribute("d",`M${(from.x+dx*near).toFixed(1)},${(from.y+dy*near).toFixed(1)} L${x.toFixed(1)},${y.toFixed(1)}`);
  });
  labels.forEach((loc,i)=>{
   const {element:el,key}=regionNodes[i];el.hidden=!loc;key.hidden=!!loc;
   if(loc){el.style.left=loc.x+"px";el.style.top=loc.y+"px";}
  });
  el("chart-groups-key").hidden=labels.every(Boolean);
  world.toggleAttribute("data-chart-key-visible",labels.some(loc=>!loc));
  const own=screen(pos.x,pos.z);
  chartBoat.style.left=T.MathUtils.clamp(own.x,17,width-17)+"px";
  chartBoat.style.top=T.MathUtils.clamp(own.y,short?65:85,height-73)+"px";
  chartBoat.style.setProperty("--chart-boat-angle",`${Math.PI-heading}rad`);
  // Inset lines trace the same rock outlines used by the boat collision, not unrelated wallpaper.
  if(chartContourLayout!==layout){
   chartContourLayout=layout;
   const fragment=document.createDocumentFragment();
   for(const [i,shore] of shores.entries()){
    if(i>=land.length)continue;
    for(const [level,grow] of [.15,.27,.44].entries()){
     const p=makeSvg("path");p.classList.add("chart-depth-line");
     p.dataset.depth=level;
     const points=shore.contours[0].filter((_,k)=>k%2===0).map(([x,z],k)=>{
      const f=1+grow*(1+.13*Math.sin(k*.21+i));
      const q=screen(shore.x+(x-shore.x)*f,shore.z+(z-shore.z)*f);
      return q.x.toFixed(1)+","+q.y.toFixed(1);
     });
     p.setAttribute("d","M"+points.join("L")+"Z");fragment.append(p);
    }
   }
   coastLines.replaceChildren(fragment);
  }
 }
 function ui(){
  controls.inert=mode==="intro";
  el("statusbar").hidden=mode!=="sail";el("touch").hidden=mode!=="sail";if(mode!=="sail")resetStick();if(mode!=="sail"||target!==null)nearby=-1;syncIslandCard();el("exhibit-controls").hidden=mode!=="room";
  el("chart-label").textContent=mode==="chart"?"Back to sea":"Chart";
  const chart=mode==="chart";
  atlas.hidden=!chart;markers.hidden=!chart;
  world.toggleAttribute("data-chart-open",chart);
  el("chart").setAttribute("aria-expanded",String(chart));
  if(chart)paintChart();
  if(mode!=="sail"){cueIndex=-1;islandCue.hidden=true;}
  exhibitPins.hidden=mode!=="room";
  el("island-count").textContent=seen.size+"/"+projects.length;
 }
 function adjacentIsland(i,delta){
  if(touring){
   const stop=guidedTourOrder.indexOf(i);
   return stop<0?null:(guidedTourOrder[stop+delta]??null);
  }
  const neighbor=i+delta;
  return i>=0&&land[neighbor]?neighbor:null;
 }
 function syncIslandCard(){
  const preview=mode==="sail",i=mode==="land"?docked:preview?nearby:-1;
  const notice=preview&&i>=0?"Near "+projects[i][1]+". Press Enter to step inside.":"";
  const status=el("approach-announcement");
  if(status.textContent!==notice)status.textContent=notice;
  arrival.hidden=i<0;
  islandPanel.hidden=i<0&&mode!=="room";
  islandPanel.toggleAttribute("data-wide",[0,3].includes(mode==="room"?docked:i));
  islandPanel.dataset.spot=mode==="room"?"room":preview?"near":"land";
  if(islandPanel.hidden&&panelMotion){panelMotion.cancel();panelMotion=null;islandPanel.style.overflow="";}
  el("arr-navigation").hidden=mode!=="land";
  if(i<0)return;
  arrival.toggleAttribute("data-nearby",preview);
  const p=projects[i];
  el("arr-type").textContent=p[2];el("arr-title").textContent=p[1];el("arr-hook").textContent=p[3];
  el("arr-description").textContent=p[4];
  const next=adjacentIsland(i,1),prev=adjacentIsland(i,-1);
  el("tour-scroll-hint").hidden=preview||!touring||next===null;
  el("prev").disabled=prev===null;el("next").disabled=next===null;
 }
 function measurePanel(){
  const edge=mobileCards.matches?"top":"bottom";
  return {height:islandPanel.getBoundingClientRect().height,edge,inset:parseFloat(getComputedStyle(islandPanel)[edge])};
 }
 function resizeIntoRoom(before){
  if(reduced||!before.height)return;
  const after=measurePanel();
  islandPanel.style.overflow="clip";
  const from={height:before.height+"px"},to={height:after.height+"px"};
  if(before.edge===after.edge&&Number.isFinite(before.inset)&&Number.isFinite(after.inset)){
   from[before.edge]=before.inset+"px";to[after.edge]=after.inset+"px";
  }
  const motion=islandPanel.animate([from,to],{duration:425,easing:"cubic-bezier(.22,.76,.27,1)"});
  panelMotion=motion;
  motion.onfinish=()=>{
   if(panelMotion===motion){panelMotion=null;islandPanel.style.overflow="";}
  };
 }
 function enterHarbor(withTour=false){
  if(mode!=="intro")return;
  opening.inert=true;
  world.dataset.opening=reduced?"closed":"leaving";
  sail();
  world.tabIndex=-1;world.focus({preventScroll:true});
  if(withTour)startGuidedTour();
  if(reduced)opening.hidden=true;
  else setTimeout(()=>{opening.hidden=true;world.dataset.opening="closed";},1670);
 }
 el("opening-tour").onclick=e=>{e.stopPropagation();enterHarbor(true)};
 opening.addEventListener("click",e=>{
  if(e.defaultPrevented||e.target.closest(".opening-links"))return;
  enterHarbor();
 });
 function scrollTour(direction){
  if(mode==="intro"&&direction>0){enterHarbor(true);return true}
  if(!touring||mode!=="land"||performance.now()<tourScrollAt)return false;
  if(!direction)return false;
  const next=adjacentIsland(docked,Math.sign(direction));
  if(next===null)return false;
  route(next);return true;
 }
 world.addEventListener("wheel",e=>{
  if(e.ctrlKey||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!(mode==="intro"||touring&&mode==="land"))return;
  const now=performance.now(),dy=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?world.clientHeight:1);
  if(now-lastWheel>220||Math.sign(wheelSum)!==Math.sign(dy))wheelSum=0;
  lastWheel=now;wheelSum+=dy;
  if(Math.abs(wheelSum)>=16){scrollTour(wheelSum);wheelSum=0}
  e.preventDefault();
 },{passive:false});
 world.addEventListener("touchstart",e=>{
  if(e.touches.length!==1||!(mode==="intro"||touring&&mode==="land")||e.target.closest("button,a")){touchStart=null;return}
  touchStart=[e.touches[0].clientX,e.touches[0].clientY];
 },{passive:true});
 world.addEventListener("touchend",e=>{
  if(!touchStart)return;
  const [x,y]=touchStart;touchStart=null;
  const t=e.changedTouches[0],dy=y-t.clientY;
  if(Math.abs(dy)>46&&Math.abs(dy)>Math.abs(x-t.clientX)*1.25&&scrollTour(dy)&&e.cancelable)e.preventDefault();
 },{passive:false});
 world.addEventListener("touchcancel",()=>touchStart=null);
 if(mode==="intro"){
  world.dataset.opening="open";
  opening.hidden=false;controls.inert=true;
 }
 function sail(keepBuilding=false){recoil=null;if(!keepBuilding)clearBuilding();touring=false;if(mode==="intro"){pos.copy(spawn);heading=-2.73}mode="sail";target=null;speed=0;drag=null;ui()}
 function route(i){
  if(!land[i])return;
  if(mode==="land"&&docked===i)return;
  resetStick();clearBuilding();recoil=null;
  const dock=land[i].dock;
  if(reduced){arrive(i,true,sidewaysMooring(dock,Math.sign(pos.x-dock.x)||1));return}
  if(mode==="intro")pos.copy(spawn);
  if(pos.distanceToSquared(dock)<1.05**2){arrive(i,true,sidewaysMooring(dock,Math.sign(pos.x-dock.x)||1));return}
  tourLeg=planTourLeg(pos,dock,shores,heading);
  mode="sail";target=tourLeg?i:null;ui();
  el("tips").textContent=tourLeg?"Sailing to "+projects[i][1]+" · steer to take over":"WASD or arrows · Space to boost";
 }
 function arrive(i,focusTitle=true,mooring=null){
  mooring??=sidewaysMooring(land[i].dock,Math.sign(pos.x-land[i].dock.x)||1);
  tourScrollAt=performance.now()+600;docked=i;seen.add(i);nearby=-1;departed=-1;
  target=null;speed=0;recoil=null;drag=null;keys.clear();pos.copy(mooring?.position??land[i].dock);
  if(mooring){heading=mooring.heading;yawRate=0}
  mode="land";ui();
  if(focusTitle)el("arr-title").focus({preventScroll:true});
 }
 function clearBuilding(){
  meow.hidden=true;
  if(!openBuilding)return;
  highlightExhibit(null);openBuilding.cabinet.setOpen(0);openBuilding=null;exhibitPins.replaceChildren();
 }
 function goInside(before=measurePanel()){
  if(mode!=="land")return;
  const p=projects[docked],cabinet=land[docked].cabinet,isFrame=docked===1,isBitePay=docked===2,isPlayroom=docked===0,isStudio=docked===3,isLab=docked===4,isSky=docked===5,isHome=docked===6,isDeccan=p[0]==="deccan",isOviya=p[0]==="oviya",isSCDev=p[0]==="scdev",isAwards=p[0]==="achievements";
  const names=isAwards?awardExhibits:isFrame?["Frame"]:isBitePay?["QR checkout"]:isPlayroom?playroomGames.map(game=>game.name):isStudio?studioShots.map(shot=>shot.short):isLab?[p[3]]:isSky?[p[1]]:isDeccan?["Admin Dashboard","Deccan Ecommerce"]:isOviya?oviyaCollections.map(({name})=>name):isSCDev?[...scDevTeam.map(({name})=>name),"Campus projects"]:isHome?["Ginger cat",...keeperProfiles.map(([label])=>label)]:p[6].map(([label])=>label);
  const props=cabinet.furnish(names.length);
  const open={cabinet,props,names,isFrame,isBitePay,isPlayroom,isStudio,isLab,isSky,isHome,isDeccan,isOviya,isSCDev,isAwards,meowUntil:0,nextMeow:isHome?performance.now()+1800+Math.random()*2500:Infinity,progress:reduced?1:0,closing:false,buttons:[],highlight:-1,pinsLayout:-1,meowPlacement:null,leaders:[],pickables:props.filter((_,i)=>!isHome||i!==0).map(a=>a.object)};
  exhibitPins.removeAttribute("data-revealed");
  openBuilding=open;mode="room";ui();exhibitPins.replaceChildren();
  el("exhibit-controls").toggleAttribute("data-playroom",isPlayroom);
  el("exhibit-controls").toggleAttribute("data-studio",isStudio);
  el("exhibit-controls").toggleAttribute("data-case-lab",isLab);
  el("exhibit-controls").toggleAttribute("data-airfield",isSky);
  el("exhibit-controls").toggleAttribute("data-keeper",isHome);
  el("exhibit-controls").toggleAttribute("data-deccan",isDeccan);
  el("exhibit-controls").toggleAttribute("data-scdev",isSCDev);
   el("exhibit-controls").toggleAttribute("data-awards",isAwards);
  el("exhibit-controls").removeAttribute("data-show-workspace-list");
  el("browse-exhibits").textContent=isOviya?"Collections":isSCDev?"Workspace":"Exhibits";
  el("browse-exhibits").hidden=isAwards;
  const story=el("studio-story");story.hidden=!isStudio;
  const leaders=document.createElementNS("http://www.w3.org/2000/svg","svg");
  leaders.classList.add("exhibit-leaders");leaders.setAttribute("aria-hidden","true");exhibitPins.append(leaders);
  el("exhibit-hint").textContent=isPlayroom
   ?"I built Playroom so friends could start game night with a single link. It runs right in the browser, with no app or account needed."
   :isStudio?"Six projects, one approach: make the next step obvious."
   :isFrame?"Select the vintage film camera to explore the project.":isBitePay?"Open the QR checkout to see how volunteers used BitePay at Revels.":isLab?"A working paper on Slice and how college-age users choose UPI apps.":isSky?"A runway, a parked plane, and a project about finding affordable flights.":isHome?"A warm place to stay. Find me around the web below.":isDeccan?"Two templates: one for the admin workspace, one for managing a product catalog.":isOviya?"Explore five handcrafted collections inside the lotus.":isSCDev?"Meet the team at their desks, or open the laptop for our campus projects.":isAwards?"Explore the awards, certificates, and campus projects.":"Pick an object to explore.";
  const instruction=el("exhibit-instruction");instruction.hidden=!isPlayroom;
  instruction.textContent=isPlayroom?"Choose a game to see it in action.":"";
  el("exhibit-title").dataset.mobileTitle=p[1];
  el("exhibit-title").textContent=docked===6?"Inside the keeper’s cottage":isSky?"SkyClub India hangar":"Inside "+p[1];
  names.forEach((label,i)=>{
   if(isHome&&i===0)return;
   const pin=document.createElement("button");
   pin.type="button";pin.dataset.exhibitIndex=i;pin.title=label;pin.setAttribute("aria-label",isSCDev&&i<scDevTeam.length?"Open "+scDevTeam[i].fullName+" on LinkedIn":label);if(open.isFrame||open.isBitePay||open.isPlayroom||open.isStudio||open.isLab||open.isSky||open.isHome||open.isDeccan||open.isOviya||open.isSCDev||open.isAwards){
    pin.className="game-exhibit-hit";
    if(isSCDev)pin.dataset.scRole=i===0?"lead":i===scDevTeam.length?"projects":"teammate";
    const arrow=document.createElement("span");arrow.setAttribute("aria-hidden","true");
    if(open.isBitePay||open.isDeccan||open.isOviya||open.isAwards)arrow.innerHTML='<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M7 17 17 7M8 7h9v9"/></svg>';
    else arrow.textContent="↗";
    pin.append(isLab?"UPI Paper":label==="Four in a Row"?"4 in a Row":label);
    if(!isSky&&(!isHome||i>0))pin.append(arrow);
   }else pin.textContent="+";
   pin.onclick=()=>{if(openBuilding===open&&!open.closing)openExhibit(i,pin);};pin.hidden=true;
   exhibitPins.append(pin);open.buttons[i]=pin;
   const guide=document.createElementNS("http://www.w3.org/2000/svg","line");
   guide.style.display="none";leaders.append(guide);open.leaders[i]=guide;
  });
  if(isStudio&&!galleryTextures.has(cabinet)){
   galleryTextures.add(cabinet);
   const loader=new T.TextureLoader();
   studioShots.forEach((shot,i)=>loader.load(String(shot.image),texture=>{
    texture.colorSpace=T.SRGBColorSpace;
    texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    cabinet.setArt(i,texture,texture.image.width/texture.image.height);
   }));
  }
  cabinet.setOpen(open.progress);
  resizeIntoRoom(before);
  el("exhibit-title").focus({preventScroll:true});
 }
 function openExhibit(index,trigger){
  if(openBuilding.isPlayroom)showPlayroomGame(index,trigger);
  else if(openBuilding.isStudio)showStudioShot(index,trigger);
  else if(openBuilding.isHome){
   const profile=keeperProfiles[index-1];
   if(profile)window.open(profile[1],"_blank","noopener,noreferrer");
  }
  else if(openBuilding.isOviya){
   const collection=oviyaCollections[index];
   if(collection)window.open(collection.href,"_blank","noopener,noreferrer");
  }
  else if(openBuilding.isSCDev&&scDevTeam[index])window.open(scDevTeam[index].href,"_blank","noopener,noreferrer");
  else if(openBuilding.isDeccan&&index===1)showDeccanEcommerce(trigger);
  else showCard(docked,index,trigger);
 }
 function showRoomPicker(){
  const o=openBuilding;if(mode!=="room"||!o||o.closing||o.isAwards)return;
  const a=node("article","entry portfolio-detail room-picker");
  a.append(detailHeading(projects[docked][1]));
  a.append(node("p","room-picker-intro",el("exhibit-hint").textContent));
  if(o.isStudio){
   const story=el("studio-story").cloneNode(true);story.removeAttribute("id");story.className="room-picker-story";
   a.append(story);
  }
  const grid=node("div","room-picker-grid");
  o.names.forEach((label,i)=>{
   if(o.isHome&&i===0)return;
   const item=node("button","",label);item.type="button";
   item.onclick=()=>{if(openBuilding===o)openExhibit(i,el("browse-exhibits"));};grid.append(item);
  });
  a.append(grid);
  displayDetails(a,"picker",o.isPlayroom?"Playroom / Games":o.isStudio?"Design Studio / Artwork":o.isOviya?"House of Oviya / Collections":o.isSCDev?"Techshila / Workspace":"Island / Exhibits",el("browse-exhibits"));
 }
 el("browse-exhibits").onclick=showRoomPicker;
 function highlightExhibit(index){
  const o=openBuilding;
  if(!o||!(o.isFrame||o.isBitePay||o.isPlayroom||o.isStudio||o.isLab||o.isSky||o.isHome||o.isDeccan||o.isOviya||o.isSCDev||o.isAwards))return;
  const next=index??-1;
  if(o.highlight===next)return;
  const last=o.highlight;
  o.props[last]?.setHighlighted?.(false);
  o.buttons[last]?.removeAttribute("data-highlighted");
  o.highlight=next;
  o.props[next]?.setHighlighted?.(true);
  o.buttons[next]?.setAttribute("data-highlighted","");
 }
 function leaveBuilding(){
  if(!openBuilding||openBuilding.closing)return;
  meow.hidden=true;
  const folding=!reduced&&openBuilding.progress>0;
  if(folding){
   openBuilding.closing=true;highlightExhibit(null);
   openBuilding.buttons.forEach(b=>b.hidden=true);
  }
  if(touring){
   if(!folding)clearBuilding();
   mode="land";ui();el("arr-title").focus({preventScroll:true});
   return;
  }
  resumeSailing(folding);
 }
 function updateBuilding(dt){
  if(!openBuilding)return;
  const o=openBuilding;
  const next=T.MathUtils.clamp(o.progress+(o.closing?-dt/.66:dt/.93),0,1);
  if(next!==o.progress){o.progress=next;o.cabinet.setOpen(next);}
  if(o.closing&&o.progress===0)clearBuilding();
 }
 function updateKeeperMeow(o,now){
  if(now>=o.nextMeow&&!dialog.open&&!directory.open){
   o.meowUntil=now+2300;o.nextMeow=now+keeperMeowDelay();
  }
  meow.hidden=!o.meowPlacement||now>=o.meowUntil||dialog.open||directory.open;
 }
 function positionExhibits(view,now){
  const o=openBuilding;
  if(mode!=="room"||!o||o.closing)return;
  if(o.pinsLayout===exhibitLayout){
   if(o.isHome)updateKeeperMeow(o,now);
   return;
  }
  // The floor, exhibit anchors, camera and responsive panel all animate. A
  // collision solve during any of them can choose a different side on every
  // frame. Publish one finished layout, then reflow only on a real resize.
  if(view!==camera||o.progress<1||panelMotion||!camPos.equals(camGoal)||!focus.equals(lookGoal)||
   (!reduced&&now-exhibitLayoutAt<90))return;
  const width=world.clientWidth,height=world.clientHeight;
  const worldRect=world.getBoundingClientRect();
  const block=(element)=>{
   const r=element.getBoundingClientRect();
   return {left:r.left-worldRect.left,right:r.right-worldRect.left,top:r.top-worldRect.top,bottom:r.bottom-worldRect.top};
  };
  const pinSizes=o.buttons.map(button=>{
   const wasHidden=button.hidden;button.hidden=false;
   const size={width:button.offsetWidth,height:button.offsetHeight};button.hidden=wasHidden;
   return size;
  });
  const anchors=o.props.map(({anchor},i)=>{
   anchor.getWorldPosition(work).project(view);
   return {x:(work.x+1)*width/2,y:(1-work.y)*height/2,hidden:work.z>=1,...pinSizes[i]};
  });
  let blockers=[block(islandPanel),block(header)],positions;
  const gallery=o.isOviya||o.isFrame||o.isBitePay||o.isSCDev||o.isAwards;
  if(o.isHome){
   const faces=o.props.map(({plaque})=>{
    if(!plaque)return null;
    const points=[[-.31,-.30],[-.31,.30],[.31,-.30],[.31,.30]].map(([x,y])=>{
     plaque.localToWorld(work.set(x,y,.109)).project(view);
     return {x:(work.x+1)*width/2,y:(1-work.y)*height/2};
    });
    return {left:Math.min(...points.map(p=>p.x)),right:Math.max(...points.map(p=>p.x)),
     top:Math.min(...points.map(p=>p.y)),bottom:Math.max(...points.map(p=>p.y))};
   });
   const {spots,bubble}=placeKeeperOverlays({anchors,faces,cat:anchors[0],width,height,blockers});
   positions=spots;o.meowPlacement=bubble;
   if(bubble){meow.style.left=bubble.x+"px";meow.style.top=bubble.y+"px";}
   updateKeeperMeow(o,now);
  }else if(gallery){
   const art=galleryFootprints(o.props,view,width,height,work);
   positions=placeGalleryPills(anchors,art,width,height,blockers);
   if(o.isSCDev){
    // Once needed in this room, retain the accessible list. Its appearance
    // can enlarge the card, so solve around the final card before publishing.
    const controls=el("exhibit-controls");
    if(positions.some(p=>!p)&&!controls.hasAttribute("data-show-workspace-list")){
     controls.setAttribute("data-show-workspace-list","");
     blockers=[block(islandPanel),block(header)];
     positions=placeGalleryPills(anchors,art,width,height,blockers);
    }
   }
  }else positions=placeExhibitPills(anchors,width,height,blockers);
  positions.forEach((p,i)=>{
   const button=o.buttons[i],guide=o.leaders[i],anchor=anchors[i];
   if(!button||!guide)return;
   button.hidden=!p;
   guide.style.display=p?.shifted?"":"none";
   if(!p)return;
   button.style.left=p.x+"px";button.style.top=p.y+"px";
   if(p.shifted){
    guide.setAttribute("x1",anchor.x);guide.setAttribute("y1",anchor.y);
    const dx=anchor.x-p.x,dy=anchor.y-p.y;
    const ratio=gallery?Math.min(1,1/Math.max(Math.abs(dx)/(anchor.width/2),Math.abs(dy)/(anchor.height/2))):0;
    guide.setAttribute("x2",p.x+dx*ratio);guide.setAttribute("y2",p.y+dy*ratio);
   }
  });
  o.pinsLayout=exhibitLayout;
  // First publication starts one opacity-only fade; resize never resets it.
  if(!exhibitPins.hasAttribute("data-revealed"))exhibitPins.setAttribute("data-revealed","");
 }
 function startGuidedTour(){touring=true;route(guidedTourOrder[0])}
 el("startTour").onclick=startGuidedTour;
 function closeChart(){
  if(mode!=="chart")return;
  mode=previousChart;ui();el("chart").focus({preventScroll:true});
 }
 function visitFromChart(i){
  route(i);
  if(mode==="sail")world.focus({preventScroll:true});
 }
 el("chart").onclick=()=>{
  if(mode==="chart"){closeChart();return;}
  touring=false;clearBuilding();previousChart="sail";target=null;mode="chart";speed=0;keys.clear();ui();
  el("chart-title").focus({preventScroll:true});
 };
 el("chart-dismiss").onclick=closeChart;
 el("chart-tour").onclick=()=>{startGuidedTour();if(mode==="sail")world.focus({preventScroll:true});};
 function enterIsland(){
  const before=measurePanel();
  if(mode==="sail"&&nearby>=0)arrive(nearby,false);
  goInside(before);
 }
 el("inside").onclick=enterIsland;
 el("card").onclick=()=>{const i=mode==="land"?docked:nearby;if(i>=0)showCard(i);};
 function stepIsland(delta){const next=adjacentIsland(docked,delta);if(next!==null)route(next);}
 el("prev").onclick=()=>stepIsland(-1);el("next").onclick=()=>stepIsland(1);
 function resumeSailing(keepBuilding=false){
  if(docked>=0)departed=docked;
  sail(keepBuilding);
  el("tips").textContent="WASD or arrows · Space to boost";
  world.focus({preventScroll:true});
 }
 el("depart").onclick=()=>resumeSailing();
 el("out").onclick=leaveBuilding;

 function steerStart(){touring=false;if(mode==="chart"){mode="sail";ui()}target=null;el("tips").textContent="WASD or arrows · Space to boost"}
 const codes=new Set(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","KeyW","KeyA","KeyS","KeyD","Space"]);
 addEventListener("keydown",e=>{
  if(dialog.open||directory.open||!inWorld()||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.target.matches("input,textarea,select"))return;
  if(mode==="intro"){
   if(e.key==="PageDown"){e.preventDefault();if(!e.repeat)enterHarbor(true);return}
   const linkKey=e.target.closest("a,button")&&(e.key==="Enter"||e.key===" ");
   if(!e.repeat&&!linkKey&&!["Tab","Shift","Control","Alt","Meta","Escape"].includes(e.key)){e.preventDefault();enterHarbor()}
   return;
  }
  if(e.key==="Enter"&&!e.repeat&&(mode==="land"||mode==="sail"&&nearby>=0)&&
    !e.target.closest("a,button,input,textarea,select,summary,[role=button],[role=link],[contenteditable]")){
   e.preventDefault();enterIsland();return;
  }
  if(mode==="chart"&&e.key==="Escape"){e.preventDefault();closeChart();return;}
  if(mode==="room"&&e.key==="Escape"){e.preventDefault();leaveBuilding();return;}
  if(!codes.has(e.code)||!["chart","sail"].includes(mode)||(e.code==="Space"&&e.target.matches("a,button")))return;
  e.preventDefault();steerStart();keys.add(e.code)
 });
 addEventListener("keyup",e=>keys.delete(e.code));addEventListener("blur",()=>{keys.clear();drag=null});
 function applyStick(e){
  const a=joystickInput(e.clientX-stickOrigin.x,e.clientY-stickOrigin.y,stickOrigin.radius);
  stick.style.setProperty("--stick-x",a.x.toFixed(2)+"px");stick.style.setProperty("--stick-y",a.y.toFixed(2)+"px");
  stickSteer=a.steer;stickDrive=a.drive;
 }
 function resetStick(){
  const id=stickPointer;stickPointer=null;stickOrigin=null;stickSteer=0;stickDrive=0;
  stick.removeAttribute("data-held");
  for(const name of ["--stick-x","--stick-y","--stick-base-x","--stick-base-y"])stick.style.removeProperty(name);
  if(id!==null&&world.hasPointerCapture(id))world.releasePointerCapture(id);
 }
 function startStick(e,fromWater=false){
  if(mode!=="sail"||stickPointer!==null||e.button!==0||dialog.open||directory.open)return false;
  if(fromWater&&(!mobileCards.matches||e.pointerType!=="touch"))return false;
  const r=stick.getBoundingClientRect(),home=el("touch").getBoundingClientRect(),radius=r.width/2;
  if(!radius)return false;
  const x=r.left+radius,y=r.top+radius;
  if(fromWater&&Math.hypot(e.clientX-x,e.clientY-y)>radius+36)return false;
  const bounds=world.getBoundingClientRect();
  const centerX=fromWater?T.MathUtils.clamp(e.clientX,bounds.left+radius+8,bounds.right-radius-8):x;
  const centerY=fromWater?T.MathUtils.clamp(e.clientY,bounds.top+radius+8,home.top+radius):y;
  e.preventDefault();steerStart();drag=null;stickPointer=e.pointerId;
  // A nearby touch starts neutral even when the painted base is kept inside the HUD.
  stickOrigin={x:fromWater?e.clientX:x,y:fromWater?e.clientY:y,radius:r.width*.317};
  stick.setAttribute("data-held","");
  stick.style.setProperty("--stick-base-x",(centerX-home.left-radius)+"px");
  stick.style.setProperty("--stick-base-y",(centerY-home.top-radius)+"px");
  world.setPointerCapture(e.pointerId);applyStick(e);
  return true;
 }
 stick.onpointerdown=e=>startStick(e);
 // Keep capture on the world, independent of either footer and the movable stick.
 world.addEventListener("pointermove",e=>{if(e.pointerId===stickPointer)applyStick(e);});
 for(const event of ["pointerup","pointercancel","lostpointercapture"]){
  world.addEventListener(event,e=>{
   if(e.pointerId===stickPointer&&(event!=="lostpointercapture"||e.target===world))resetStick();
  });
 }
 addEventListener("blur",resetStick);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)resetStick()});
 mobileCards.addEventListener("change",resetStick);
 const c=renderer.domElement,ray=new T.Raycaster(),pointer=new T.Vector2();
 function pickExhibit(e){
  if(mode!=="room"||!openBuilding||openBuilding.pinsLayout!==exhibitLayout||openBuilding.closing||dialog.open||directory.open)return null;
  const r=c.getBoundingClientRect();
  pointer.set(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height);
  ray.setFromCamera(pointer,camera);
  const hit=ray.intersectObjects(openBuilding.pickables,true)[0];
  if(!hit)return null;
  let o=hit.object;
  while(o&&o.userData.exhibitIndex===undefined)o=o.parent;
  return o?.userData.exhibitIndex??null;
 }
 c.addEventListener("click",e=>{const i=pickExhibit(e);if(i!==null){const pin=openBuilding.buttons[i];const trigger=pin&&!pin.hidden?pin:el("browse-exhibits").hidden?el("exhibit-title"):el("browse-exhibits");trigger.focus({preventScroll:true});openExhibit(i,trigger);}});
 function refreshExhibitHover(){
  if(mode!=="room"||openBuilding?.closing||dialog.open||directory.open){
   if(c.style.cursor)c.style.cursor="";
   highlightExhibit(null);return;
  }
  const under=mouseAt?document.elementFromPoint(mouseAt.clientX,mouseAt.clientY):null;
  const pill=under?.closest("[data-exhibit-index]");
  const focused=document.activeElement?.matches("#exhibit-pins button:focus-visible")?document.activeElement:null;
  const onModel=under===c?pickExhibit(mouseAt):null;
  const index=pill?Number(pill.dataset.exhibitIndex):onModel??(focused?Number(focused.dataset.exhibitIndex):null);
  c.style.cursor=onModel===null?"":"pointer";
  highlightExhibit(index);
 }
 world.addEventListener("pointermove",e=>{mouseAt=e.pointerType==="touch"?null:{clientX:e.clientX,clientY:e.clientY};refreshExhibitHover();},{passive:true});
 world.addEventListener("pointerleave",()=>{mouseAt=null;refreshExhibitHover();});
 addEventListener("blur",()=>{mouseAt=null;});
 addEventListener("keydown",e=>{if(e.key==="Tab")mouseAt=null;});
 c.onpointerdown=e=>{if(mode!=="sail"||stickPointer!==null||e.button!==0||startStick(e,true))return;touring=false;c.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,steer:0,drive:0};target=null};
 c.onpointermove=e=>{if(!drag)return;drag.steer=T.MathUtils.clamp((e.clientX-drag.x)/50,-1,1);drag.drive=T.MathUtils.clamp((drag.y-e.clientY)/45,-1,1)};
 c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>drag=null;
 const down=(...k)=>k.some(x=>keys.has(x));
 function updateIslandCue(view){
  if(mode!=="sail"||dialog.open||directory.open){islandCue.hidden=true;cueIndex=-1;return;}
  const next=islandCueIndex(land,pos,cueIndex);
  if(next<0){cueIndex=-1;islandCue.hidden=true;return;}
  if(next!==cueIndex){cueIndex=next;cueName.textContent=projects[next][1];}
  islandCue.hidden=false;
  view.getWorldDirection(cueForward);
  const {center,roof}=cueLandmarks[next],bearing=islandCueBearing(pos,center,cueForward);
  const w=world.clientWidth,h=world.clientHeight,r=world.getBoundingClientRect();
  const compact=mobileCards.matches;
  // The mobile approach controls moved to the footer; only the header sets the upper boundary.
  const top=header.getBoundingClientRect().bottom-r.top+8;
  const bottom=h-(compact?80:34);
  const panel=!islandPanel.hidden&&!compact?islandPanel.getBoundingClientRect():null;
  const blocker=panel&&{left:panel.left-r.left,right:panel.right-r.left,top:panel.top-r.top,bottom:panel.bottom-r.top};
  const facing=cueProjection.copy(center).applyMatrix4(view.matrixWorldInverse).z<-.15;
  if(facing){
   cueRoof.copy(roof).project(view);
   cueProjection.copy(center).project(view);
  }else{
   cueProjection.set(cueProjection.x/Math.max(Math.abs(cueProjection.x),1)*1.25,-1.25,0);
  }
  const {x,y}=placeIslandCue({
   facing,bearing,width:w,height:h,labelWidth:islandCue.offsetWidth,labelHeight:islandCue.offsetHeight,
   roofX:(cueRoof.x+1)*w/2,roofY:(1-cueRoof.y)*h/2,top,bottom,blocker
  });
  islandCue.style.left=x.toFixed(1)+"px";islandCue.style.top=y.toFixed(1)+"px";
  const cueBox=cueArrow.getBoundingClientRect();
  const dx=(cueProjection.x+1)*w/2-(cueBox.left+cueBox.width/2-r.left);
  const dy=(1-cueProjection.y)*h/2-(cueBox.top+cueBox.height/2-r.top);
  const angle=Math.hypot(dx,dy)>2?Math.atan2(dx,-dy):bearing;
  cueArrow.style.transform="rotate("+angle.toFixed(4)+"rad)";
 }
 let firstFrame=true;
 function loop(now){
  requestAnimationFrame(loop);
  const frameSpacing=previousTick?now-previousTick:0;previousTick=now;
  if(!worldOnScreen||document.hidden){
   last=now;sampleTime=sampleFrames=fastSamples=0;return;
  }
  const overlayOpen=dialog.open||directory.open;
  if(overlayOpen){
   sampleTime=sampleFrames=fastSamples=0;
   if(paintedLayout===layout){last=now;return;}
  }
  const goalDay=mode==="intro"?0:Number(dayMode==="day");
  const key=mode+":"+layout+":"+(mode==="room"?docked:"")+":"+dayMode;
  const interval=mode==="intro"?31:13.5;
  if(key===renderKey&&now-lastRender<interval)return;
  if((mode==="chart"||(reduced&&mode==="intro"))&&key===renderKey&&blendDay===goalDay){last=now;return}
  if(!overlayOpen&&mode!=="intro"&&mode!=="chart")samplePerformance(now,frameSpacing);
  renderKey=key;lastRender=now;
  const dt=Math.max(0,Math.min(.095,(now-last)/1000));last=now;
  updateBuilding(dt);
  const time=reduced?0:now/1000;
  openBuilding?.cabinet.updateInterior?.(time,reduced);
  blendDay=reduced?goalDay:T.MathUtils.damp(blendDay,goalDay,3.7,dt);
  if(Math.abs(blendDay-goalDay)<.003)blendDay=goalDay;
  const dusk=(1-blendDay)**1.6, atlasMode=mode==="chart";
  if(lastLighting!==blendDay||chartLit!==atlasMode){
   lastLighting=blendDay;chartLit=atlasMode;
   const color=(dest,i)=>dest.copy(dayColors.night[i]).lerp(dayColors.day[i],blendDay);
   lights.key.position.set(-24,18+10*blendDay,12);
   color(scene.fog.color,0);color(lights.ambient.color,1);color(lights.ambient.groundColor,2);
   color(lights.key.color,3);color(lights.rim.color,4);color(scene.background,5);
   lights.ambient.intensity=1.12+.62*blendDay;lights.key.intensity=2.08+1.15*blendDay;lights.rim.intensity=.56-.12*blendDay;
   if(mode==="chart"){
    lights.ambient.color.copy(atlasAmbient);lights.ambient.groundColor.setHex(0x343b6c);
    lights.key.color.copy(atlasKey);lights.ambient.intensity=.94+.26*blendDay;
    lights.key.intensity=.96+.32*blendDay;lights.rim.intensity=.27;
   }
   setIslandDaylight(mode==="chart"?.16+.22*blendDay:blendDay);
   sky.material.uniforms.daylight.value=blendDay;seaUniforms.daylight.value=blendDay;
   for(const line of shorelines)line.material.opacity=line.userData.shorelineOpacity*(.49+.51*blendDay);
   for(const lamp of lamps)lamp.material.opacity=lamp.userData.duskOpacity*(.13+.87*dusk);
  }
  sky.material.uniforms.driftTime.value=time;
  if(mode==="sail"&&!overlayOpen){
   if(target!==null&&tourLeg){
    const glide=advanceTourLeg(tourLeg,dt,speed,heading,yawRate,pos);
    ({speed,heading,yawRate}=glide);
    if(glide.done)arrive(target,true,tourLeg.mooring);
   }else{
    const turn=(Number(down("ArrowLeft","KeyA"))-Number(down("ArrowRight","KeyD")))-(drag?.steer??0)-stickSteer;
    const throttle=Number(down("ArrowUp","KeyW"))-Number(down("ArrowDown","KeyS"))+(drag?.drive??0)+stickDrive;
    const steer=stepSteering(yawRate,T.MathUtils.clamp(turn,-1,1)*2.23,dt);yawRate=steer.rate;
    if(recoil){
     if(advanceHullRecoil(pos,heading,recoil,dt,shores))recoil=null;
     heading=moveHull(pos,heading,heading+steer.delta,0,shores).heading;
    }else{
     speed=T.MathUtils.damp(speed,Math.max(-.52,Math.min(1,throttle))*(down("Space")?22:13),throttle?4:3,dt);
     const hull=moveHull(pos,heading,heading+steer.delta,speed*dt,shores);heading=hull.heading;
     if(hull.blocked){
      if(Math.abs(speed)>.10||Math.abs(steer.delta)>.002)recoil=planHullRecoil(pos,heading,shores);
      speed=0;
     }
    }
   }
   if(constrainToLagoon(pos)&&target===null)speed*=.62;
   if(mode==="sail"&&target===null){
    if(departed>=0&&pos.distanceToSquared(land[departed].center)>13**2)departed=-1;
    const next=nearbyIslandIndex(land,pos,nearby,departed);
    if(next!==nearby){
     if(next<0&&arrival.contains(document.activeElement))world.focus({preventScroll:true});
     nearby=next;syncIslandCard();
    }
   }
  }
  if(mode!=="sail"||dialog.open)yawRate=stepSteering(yawRate,0,dt).rate;
  wake.update(time,pos,heading,speed,!reduced&&mode==="sail",blendDay);
  const turnRate=mode==="sail"?yawRate:0;
  bank=reduced?0:bankAngle(bank,turnRate,mode==="sail"?speed:0,dt);
  const fx=Math.sin(heading),fz=Math.cos(heading);
  const heightAt=(x,z)=>waterHeight(pos.x+x,pos.z+z,time);
  const head=heightAt(fx*1.2,fz*1.2),tail=heightAt(-fx*1.15,-fz*1.15);
  const pitch=reduced?0:Math.max(-.19,Math.min(.19,Math.atan2(tail-head,2.35)))-Math.max(0,speed)*.001;
  const waveRoll=reduced?0:Math.max(-.10,Math.min(.10,(heightAt(fz*.6,-fx*.6)-heightAt(-fz*.6,fx*.6))*.55));
  vessel.visible=mode!=="chart";
  vessel.position.set(pos.x,.036+(head+tail)*.5,pos.z);
  vessel.rotation.set(pitch,heading,bank+waveRoll,"YXZ");
  vessel.userData.updateDriver?.(time,{reduced,speed,turnRate});
  land[0].casinoLighting.update(time,dusk,reduced);
  const sweep=lighthouseAngle(time);
  beacon.rotation.y=sweep;beacon.visible=mode!=="chart"&&dusk>.006;
  beacon.userData.shaft.material.uniforms.brightness.value=dusk;beacon.userData.spot.intensity=168*dusk;
  seaUniforms.beaconDir.value.set(Math.sin(sweep),Math.cos(sweep));
  seaUniforms.t.value=time;seaUniforms.mapMode.value=mode==="chart"?1:0;
  let view=camera;
  let frameFov=55;
  if(mode==="intro"){
   const drift=reduced?0:Math.sin(time*.30)*.32;
   camPos.set((portrait()?18.2:22.6)+drift,portrait()?13.4:15.6,portrait()?69:71.5);
   focus.set(portrait()?-3.4:-6.8,portrait()?4.5:5.2,portrait()?16:9.1);
   frameFov=portrait()?52:49;
   camera.position.copy(camPos);camera.lookAt(focus);
  }else if(mode==="chart"){
   view=ortho;
  }else{
   if(mode==="land"||mode==="room"){
    const a=land[docked];arrivalPose(a.center,a.dock,portrait(),camGoal,lookGoal);
    if(openBuilding){
     a.cabinet.focus.getWorldPosition(roomFocus);
     if(a.cabinet.interiorPose)a.cabinet.interiorPose(camGoal,lookGoal,openBuilding.progress,portrait(),camera.aspect);
     else exhibitPose(camGoal,lookGoal,roomFocus,openBuilding.progress,portrait(),openBuilding.isHome,openBuilding.isOviya);
    }
   }
   else{
    if(lastView!=="sail"){
     chase=newCameraRig(heading);approach=null;
    }
    // Keep the same island until the camera has nearly returned to chase.
    // This prevents a cut between two competing shores.
    if(!approach||chase.dock<=.006)approach=closestCameraShore(land,pos);
    const shoreRange=approach?pos.distanceTo(approach.center):Infinity;
    frameFov=updateCameraRig(chase,{boat:pos,heading,turnRate,speed,shoreRange,portrait:portrait(),reduced,dt,approach,arrivalEye,arrivalLook},camGoal,lookGoal);
   }
   if(!lastView||lastView==="chart"||reduced){
    camPos.copy(camGoal);focus.copy(lookGoal);departure=null;
   }else if(mode==="sail"){
    if(lastView==="land"||lastView==="room"||lastView==="intro")departure=startDeparture(camPos,focus,camera.fov,camGoal,lookGoal);
    if(departure){
     const done=departure.elapsed>=departure.duration;
     frameFov=departureFrame(departure,camGoal,lookGoal,frameFov,dt,camPos,focus);
     if(done)departure=null;
    }else{camPos.copy(camGoal);focus.copy(lookGoal);}
   }else{
    departure=null;
    const follow=1-Math.exp(-3.0*dt);
    const roomFollow=mode==="room"?1-Math.exp(-8.5*dt):follow;
    camPos.lerp(camGoal,roomFollow);focus.lerp(lookGoal,roomFollow);
    frameFov=camera.fov+(frameFov-camera.fov)*follow;
    if(mode==="room"&&openBuilding?.progress===1&&Math.abs(frameFov-55)<.025&&
     camPos.distanceToSquared(camGoal)<.0004&&focus.distanceToSquared(lookGoal)<.0004){
     // Sub-pixel remainder: settle to the exact pose used by the static pins.
     camPos.copy(camGoal);focus.copy(lookGoal);frameFov=55;
    }
   }
   camera.position.copy(camPos);camera.lookAt(focus);
  }
  lastView=mode;
  if(view===camera&&Math.abs(camera.fov-frameFov)>.001){camera.fov=frameFov;camera.updateProjectionMatrix()}
  wildlife.update(time,mode!=="chart",!reduced);
  petals?.update(time,view.position,mode==="sail"||mode==="land"||mode==="room"||mode==="intro",blendDay);
  for(const halo of lanternHalos)halo.quaternion.copy(view.quaternion);sky.visible=mode!=="chart";sky.position.copy(view.position);renderer.render(scene,view);
  if(firstFrame){
   firstFrame=false;
   document.dispatchEvent(new Event("harbor:ready"));
  }
  paintedLayout=layout;
  updateIslandCue(view);
  positionExhibits(view,now);
  if(mode==="room")refreshExhibitHover();
  if(mode==="chart"&&chartPaintLayout!==layout)paintChart();
 }
 ui();requestAnimationFrame(loop);
}
try{init()}catch(err){el("opening").hidden=true;delete world.dataset.opening;world.querySelector(".actions").inert=false;el("fallback").hidden=false;el("startTour").hidden=true;el("chart").hidden=true;el("day-night").hidden=true;document.dispatchEvent(new Event("harbor:error"));console.warn("3D world unavailable",err)}
