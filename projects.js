export const projects=[["playroom","Playroom","Web engineering","A game night from one link.","A browser arcade I built to make game nights easier. Open a private room, share one link, and play without installs or accounts.","I wanted friends to spend less time getting into a room and more time playing, with layouts that make turns and actions easy to follow on a phone.",[["Play Playroom","https://playroom-alpha.vercel.app/"],["Source on GitHub","https://github.com/ManavMehta-Official/playroom"]],"games"],["frame","Frame","Applied machine learning","Can a plot and poster improve a box-office estimate?","Frame explores a box-office return proxy using film metadata, plot summaries, and poster imagery.","I compared multiple inputs against simpler baselines. It’s a research prototype, not a prediction of investor profit.",[["Explore the code","https://github.com/ManavMehta-Official/multi-modal-movie-ROI"]],"film"],["bitepay","BitePay","Campus fintech","A digital food wallet built for Revels 2026.","Our Student Council Dev team replaced paper food coupons with a digital wallet and QR checkout at participating stalls.","Step inside the food court to see how the wallet and checkout worked.",[["Read Pragun’s rollout notes","https://pragunkakkar.vercel.app/blogs#:~:text=Next%20came%20my%20biggest%20project%20yet"],["See the wallet design","https://dribbble.com/shots/27096719-BitePay-Digital-Wallet-Payments"]],"phone"],["studio","Design Studio","Product design","Interfaces for the things people do every day.","A fold-out gallery of six selected Dribbble shots, from concert passes and campus payments to property tools and public services.","My style starts with the next action: clear type, generous spacing, and color that tells you where to look. Each shot takes a different everyday task and makes it easier to understand.",[["Browse design work","https://dribbble.com/manav_mehta"]],"studio"],["notes","Case Studies","Fintech research","The Quiet Shift: How Slice Is Winning UPI Mindshare","I looked at how college-age users choose their everyday UPI app, and where those habits diverge from the big national market-share charts.","An observational working paper, not a national survey. The original paper is attached to my LinkedIn post.",[["Read the paper on LinkedIn","https://www.linkedin.com/posts/manav-mehta-79b264296_fintech-payments-upi-activity-7411609480016326656-T3lM"]],"notes"],["skyclub","SkyClub India","Travel technology","Finding affordable flights, from a little island airfield.","SkyClub India is my project for finding affordable domestic and international flights. This island is its home in the portfolio.","Follow the runway to the hangar to see the parked aircraft.",[["Open SkyClub India","https://skyclub-india.vercel.app/"]],"aviation"],["home","The Lighthouse","About the maker","Hello, I’m Manav Mehta.","I study Computer Science and Financial Technology at MIT Manipal (class of 2028). I build web products, design interfaces, and study how people use money and technology.","I lead Student Council Dev at MIT Manipal. Step inside for my experience, achievements, and social links.",[["Twitter / X","https://x.com/manavmehta__"],["GitHub","https://github.com/ManavMehta-Official"],["LinkedIn","https://www.linkedin.com/in/manav-mehta-79b264296/"],["Dribbble","https://dribbble.com/manav_mehta"]],"home"],["deccan","Deccan","Admin tools","A head start for building internal admin portals.","A reusable admin template with a user directory, invitations, audit history, and a dashboard that shows recent activity.","Built with Next.js, PostgreSQL, and Drizzle. It’s a starting point for single-tenant internal tools, not a hosted demo.",[["Source on GitHub","https://github.com/ManavMehta-Official/deccan"]],"admin"],["oviya","House of Oviya","Craft and storefront design","A home for handcrafted Indian décor.","A storefront for handcrafted Indian décor, from pooja chowkis and torans to wooden serveware.","The pavilion takes its layered pink petals from the House of Oviya lotus mark.",[["Browse all collections","https://www.houseofoviya.com/collections"]],"lotus"],["scdev","Student Council Dev","Campus technology","Building tools for student life at MIT Manipal.","A look at our team, the tools we’ve built, and the campus workflows they make easier.","Step into Techshila to meet the team. Open the laptop to explore our work.",[],"campus"],["achievements","Achievements","Awards & certificates","A gallery of the work behind the wins.","Podium finishes, competition recognition, and credentials I’ve earned along the way.","Step into the pavilion to see the stories and the teammates behind the awards.",[],"awards"]];

// Each neighborhood maps the project keys to their chart colors and water labels.
export const oviyaCollections=[
 ["Pooja Chowki","pooja-chowki"],
 ["Shubh Labh","shubh-labh"],
 ["Tealight","tealight"],
 ["Toran","toran"],
 ["Wooden Serveware","wooden-serveware"]
].map(([name,slug])=>({name,slug,href:"https://www.houseofoviya.com/collections?category="+slug}));

export const chartGroups=[
 {id:"design",label:"Design & play",x:-32,z:0,projects:["playroom","bitepay","studio"]},
 {id:"products",label:"Products & tools",x:15,z:-42,projects:["deccan","oviya","skyclub"]},
 {id:"research",label:"Campus & research",x:18,z:39,projects:["scdev","frame","notes","achievements"]}
];

export const scDevTeam=[
 [
  "Manav",
  "Manav Mehta",
  "https://www.linkedin.com/in/manav-mehta-79b264296/",
  "MM",
  "#234a76",
  "#dceafa"
 ],
 [
  "Praket",
  "Praket Reddy Ragannagari",
  "https://www.linkedin.com/in/praket-reddy-ragannagari-05bb89367/",
  "PR",
  "#355244",
  "#e6efe7"
 ],
 [
  "Pragun",
  "Pragun Kakkar",
  "https://www.linkedin.com/in/pragun-kakkar-b3bab1330/",
  "PK",
  "#705028",
  "#f4e8cb"
 ],
 [
  "Sarthak",
  "Sarthak Sharma",
  "https://www.linkedin.com/in/sarthak-sharma-07280b220/",
  "SS",
  "#524273",
  "#eae4f2"
 ],
 [
  "Lakshya",
  "Lakshya Singhi",
  "https://www.linkedin.com/in/lakshya-singhi-a3108736a/",
  "LS",
  "#793d42",
  "#f6e5e3"
 ]
].map(([name,fullName,href,initials,ink,tint])=>({name,fullName,href,initials,ink,tint}));

// Follow the coast clockwise from Design Studio, then end at the harbor’s central Lighthouse.
export const guidedTourOrder=Object.freeze([3,7,8,5,1,10,4,9,2,0,6]);
