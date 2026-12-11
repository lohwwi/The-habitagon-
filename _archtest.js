// Sandbox test: load core game logic, run revealArchetype over mixes, verify all 12 reachable.
const { readFileSync } = require("fs");
const vm = require("vm");
const html = readFileSync("D:/Habitagon/index.html", "utf8");
const src = html.slice(html.indexOf("<script>")+8, html.lastIndexOf("</script>"));
const core = src.slice(0, src.indexOf("/* ---------- Boot ---------- */"));
class StubEl {
  constructor(){ this.innerHTML=""; this.textContent=""; this.scrollTop=0; this.style={}; this.dataset={}; this.children=[];
    this.classList={_s:new Set(),add(c){this._s.add(c)},remove(c){this._s.delete(c)},toggle(){},contains(c){return this._s.has(c)}}; this._attrs={}; }
  setAttribute(k,v){ this._attrs[k]=v; } getAttribute(k){ return this._attrs[k]??null; }
  removeAttribute(k){ delete this._attrs[k]; } appendChild(c){ return c; }
  addEventListener(){} removeEventListener(){} querySelector(){ return new StubEl(); }
  querySelectorAll(){ return []; } focus(){}
}
const els={};
const sandbox={
  document:{ getElementById:id=>els[id]||(els[id]=new StubEl()), createElement:()=>new StubEl(), createElementNS:()=>new StubEl(), addEventListener(){} },
  window:{ addEventListener(){}, setTimeout:f=>f(), location:{reload(){}} },
  localStorage:{ getItem:()=>null, setItem(){}, removeItem(){} },
  alert(){}, performance:{now:()=>Date.now()}, requestAnimationFrame(){}, setTimeout:f=>f(),
  Math, JSON, console, Object, Array, Map, Set, String, Number, parseInt, parseFloat, isNaN, RegExp, Function, Symbol, Promise, Error
};
vm.createContext(sandbox);
vm.runInContext(core, sandbox, { filename:"habitagon.js" });
const driver = `
openQuestion=(t,x,y,n,cb)=>cb("YES",y); showReveal=()=>{}; refreshPlayers=()=>{}; updateHUD=()=>{};
updateScoreboard=()=>{}; highlightMoves=()=>{}; clearHighlights=()=>{}; renderPlayersLayer=()=>{};
setStatus=()=>{}; log=()=>{};
G=freshState(); G.teams=TEAM_DEFS.slice(0,2); G.board=new Map(); buildBoard();
G.board.clear(); // revealArchetype doesn't need the board
function mkT(m,c,y){ return { id:99,name:"T",animal:"Owl",reason:"",team:TEAM_DEFS[0],hab:0,
  tokens:{Magenta:m,Cyan:c,Yellow:y},skills:[],pos:{q:0,r:0},home:{q:0,r:0},frozen:false,skipNext:false,immune:false }; }
const found=new Set();
const rows=[];
const cases=[
  ["Pure Mag (10,0,0)",10,0,0],["Pure Cyan (0,10,0)",0,10,0],["Pure Yellow (0,0,10)",0,0,10],
  ["Mag 60/25/15 (12,5,3)",12,5,3],           // 60% mag, 35pts ahead -> Lion? 60<65 -> blend!
  ["Mag 70% close 2nd (14,5,1)",14,5,1],      // 70% & 20+ ahead -> Lion
  ["Mag 65% near 2nd (13,6,1)",13,6,1],       // 65% but 16pts ahead -> NOT Lion -> ratio pick
  ["Mag+Cyan 50/50 (5,5,0)",5,5,0],
  ["Mag+Cyan 70/30 (7,3,0)",7,3,0],
  ["Mag+Cyan 30/70 (3,7,0)",3,7,0],
  ["Mag+Yellow 50/50 (5,0,5)",5,0,5],
  ["Mag+Yellow 70/30 (7,0,3)",7,0,3],
  ["Mag+Yellow 30/70 (3,0,7)",3,0,7],
  ["Cyan+Yellow 50/50 (0,5,5)",0,5,5],
  ["Cyan+Yellow 70/30 (0,7,3)",0,7,3],
  ["Cyan+Yellow 30/70 (0,3,7)",0,3,7],
  ["3-way balanced (3,3,3)",3,3,3],
  ["3-way (4,3,3)",4,3,3],
  ["Slight mag lead (5,4,3)",5,4,3],
  ["Slight cyan lead (3,5,4)",3,5,4],
  ["Slight yellow lead (3,4,5)",3,4,5],
  ["Low dominance (4,4,2)",4,4,2]
];
for(const [label,m,c,y] of cases){
  const r=revealArchetype(mkT(m,c,y));
  const tot=m+c+y;
  const pct=v=>Math.round((v/tot)*100)+"%";
  found.add(r.id);
  rows.push(label+" -> "+r.id+"  M:"+pct(m)+" C:"+pct(c)+" Y:"+pct(y)+"  blend:"+r.color);
}
out=rows.join("\n")+"\n\nREACHED "+found.size+"/12: "+[...found].sort().join(", ");
`;
sandbox.__out=null;
try{
  const res = vm.runInContext(driver.replace(/^/,"").replace("out=rows.join","__out=rows.join"), sandbox, { filename:"archtest.js" });
  console.log(sandbox.__out);
}catch(e){ console.log("ERROR: "+e.message); }
