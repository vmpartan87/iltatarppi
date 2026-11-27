/* ===== Pelimatematiikka (jaettu pelin ja simulaation kesken) ===== */
const SYM = { MATO:0, KOUKKU:1, KOHO:2, JIGI:3, VAAPPU:4, AHVEN:5, KUHA:6, HAUKI:7, TAIMEN:8, WILD:9, BONUS:10 };
const SYM_NAMES = ['Mato','Koukku','Koho','Jigi','Vaappu','Ahven','Kuha','Hauki','Taimen','Kultalippa','Bonuskela'];
const N_SYM = 11, REELS = 5, ROWS = 3, N_LINES = 20;

// Voitot rivipanoksen kerrannaisina: [3 samaa, 4 samaa, 5 samaa]. Taimen maksaa myös kahdesta.
const PAY = [
  [6, 20, 100],    // Mato
  [6, 20, 100],    // Koukku
  [8, 30, 150],    // Koho
  [10, 40, 150],   // Jigi
  [12, 50, 200],   // Vaappu
  [25, 80, 300],   // Ahven
  [35, 120, 500],  // Kuha
  [50, 200, 1000], // Hauki
  [80, 400, 2000], // Taimen
  [100, 500, 5000],// Wild
  [0, 0, 0]
];
const PAY2_TAIMEN = 5;

const LINES = [
  [1,1,1,1,1],[0,0,0,0,0],[2,2,2,2,2],[0,1,2,1,0],[2,1,0,1,2],
  [0,0,1,0,0],[2,2,1,2,2],[1,0,0,0,1],[1,2,2,2,1],[1,0,1,0,1],
  [1,2,1,2,1],[0,1,0,1,0],[2,1,2,1,2],[1,1,0,1,1],[1,1,2,1,1],
  [0,1,1,1,0],[2,1,1,1,2],[0,0,1,2,2],[2,2,1,0,0],[0,2,0,2,0]
];

// Symbolien määrät keloittain (järjestys: SYM-indeksi)
const COUNTS = [
  [6,6,6,6,6,5,5,4,2,1,2],
  [7,6,6,6,6,5,4,4,2,2,2],
  [6,7,6,6,6,5,4,3,3,3,2],
  [7,7,6,6,6,5,4,3,2,3,2],
  [7,7,7,6,6,5,4,4,2,1,2]
];

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}

// Rakennetaan kelanauhat: sekoitus siemenellä, erikoissymbolit vähintään 3 pykälän päässä toisistaan
function buildStrip(counts, seed){
  const rnd = mulberry32(seed);
  for(let attempt=0; attempt<4000; attempt++){
    const arr=[]; counts.forEach((c,s)=>{for(let i=0;i<c;i++)arr.push(s);});
    for(let i=arr.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]];}
    const n=arr.length; let ok=true;
    for(let i=0;i<n&&ok;i++){
      const a=arr[i];
      for(let d=1; d<=3; d++){
        const b=arr[(i+d)%n];
        if(a>=SYM.WILD && b>=SYM.WILD && d<=3) ok=false;       // erikoiset erilleen
        if(a===b && d===1 && a>=SYM.AHVEN) ok=false;             // arvokalat eivät vierekkäin
        if(a===b && d<=2 && a<SYM.AHVEN && rnd()<0.6) ok=false;  // pinot harvinaisia
      }
    }
    if(ok) return arr;
  }
  throw new Error('strip');
}
const STRIPS = COUNTS.map((c,i)=>buildStrip(c, 7001+i*97));

// Yhden linjan voitto (rivipanoksina). Palauttaa {sym,count,pay} tai null
function evalLine(s){ // s = 5 symbolia vasemmalta oikealle
  let wildRun=0; while(wildRun<5 && s[wildRun]===SYM.WILD) wildRun++;
  let best=null;
  if(wildRun>=3){ best={sym:SYM.WILD,count:wildRun,pay:PAY[SYM.WILD][wildRun-3]}; }
  if(wildRun<5){
    const t=s[wildRun];
    if(t!==SYM.BONUS){
      let n=wildRun+1; while(n<5 && (s[n]===t || s[n]===SYM.WILD)) n++;
      let pay=0;
      if(n>=3) pay=PAY[t][n-3]; else if(n===2 && t===SYM.TAIMEN) pay=PAY2_TAIMEN;
      if(pay>0 && (!best || pay>best.pay)) best={sym:t,count:n,pay};
    }
  }
  return best;
}

// grid[reel][row]
function evalGrid(grid){
  const wins=[]; let total=0;
  for(let l=0;l<N_LINES;l++){
    const s=LINES[l].map((row,r)=>grid[r][row]);
    const w=evalLine(s);
    if(w){ wins.push({line:l, sym:w.sym, count:w.count, pay:w.pay}); total+=w.pay; }
  }
  const bonusPos=[];
  for(let r=0;r<REELS;r++)for(let y=0;y<ROWS;y++) if(grid[r][y]===SYM.BONUS) bonusPos.push([r,y]);
  return {wins, total, bonusPos, bonus: bonusPos.length};
}

function spinStops(rnd){ return STRIPS.map(st=>Math.floor(rnd()*st.length)); }
function gridFromStops(stops){
  return stops.map((p,r)=>{const st=STRIPS[r];return [st[p%st.length],st[(p+1)%st.length],st[(p+2)%st.length]];});
}

/* ===== Kalastusbonus ===== */
const CASTS_FOR = {3:3, 4:4, 5:6};
// laji: nimi, painoväli kg, vinous (isompi = pienet yleisempiä), kilohinta (× panos / kg), sitkeys
const FISH = {
  ahven: {name:'Ahven', min:0.12, max:1.3, skew:2.5, rate:6,  fight:0.55},
  kuha:  {name:'Kuha',  min:0.6,  max:7.5, skew:2.5, rate:4,  fight:0.8},
  hauki: {name:'Hauki', min:0.8,  max:13,  skew:3,   rate:3,  fight:1.0},
  taimen:{name:'Taimen',min:1.0,  max:8,   skew:2.5, rate:10, fight:1.15},
  jatti: {name:'Jättihauki', min:14, max:21, skew:1, rate:12, fight:1.5},
  kulta: {name:'Kultakala', min:8, max:12, skew:1, rate:0, fight:1.45},  // jackpot: voitto aina JACKPOT_MULT × panos
  hopea: {name:'Hopeakala', min:8, max:12, skew:1, rate:0, fight:1.45}   // minijackpot: voitto aina MINI_MULT × panos
};
// Jackpot-kalat käyttäytyvät täsmälleen samoin; hopeakala vain näyttäytyy kymmenen kertaa useammin kuin kultakala.
const JACKPOT_MULT = 1000, MINI_MULT = 200, GOLD_CHANCE = 1 / 30, SILVER_CHANCE = 10 * GOLD_CHANCE;
function rollJackpot(key, rnd){ const f = FISH[key], w = Math.round((f.min + (f.max - f.min) * rnd()) * 100) / 100;
  return {key, name:f.name, weight:w, mult:key === 'kulta' ? JACKPOT_MULT : MINI_MULT, fight:f.fight, big:true, jackpot:key, mini:key === 'hopea'}; }
const ZONES = [
  {id:'kaislikko', name:'Kaislikko', from:0,    to:0.42, mix:{ahven:.66, hauki:.24, kuha:.10}},
  {id:'karikko',   name:'Karikko',   from:0.42, to:0.78, mix:{ahven:.44, kuha:.36, hauki:.18, taimen:.02}},
  {id:'syvanne',   name:'Syvänne',   from:0.78, to:1.01, mix:{ahven:.36, kuha:.41, hauki:.18, taimen:.044, jatti:.006}}
];
const SHOAL_BOOST = 1.35;
function zoneOf(power){ return ZONES.find(z=>power>=z.from && power<z.to) || ZONES[2]; }
function rollFish(zone, inShoal, rnd){
  let u=rnd(), key='ahven';
  for(const k in zone.mix){ if(u<zone.mix[k]){key=k;break;} u-=zone.mix[k]; }
  const f=FISH[key];
  let w=f.min+(f.max-f.min)*Math.pow(rnd(), f.skew);
  if(inShoal) w=Math.min(w*SHOAL_BOOST, f.max*1.15);
  w=Math.round(w*100)/100;
  return {key, name:f.name, weight:w, mult:Math.round(w*f.rate*100)/100, fight:f.fight};
}

// Vonkale: varjona uiva iso kala, johon pitää osua tarkasti. Painot lajin yläpäästä, väsytys tavallista rajumpi.
const BIG = [{key:'hauki', p:.56, lo:7, hi:13}, {key:'kuha', p:.25, lo:4.5, hi:7.5}, {key:'taimen', p:.14, lo:5, hi:8}, {key:'jatti', p:.05, lo:14, hi:21}];
function rollBig(rnd){
  let u=rnd(), b=BIG[0]; for(const x of BIG){ if(u<x.p){b=x;break;} u-=x.p; }
  const f=FISH[b.key], w=Math.round((b.lo+(b.hi-b.lo)*Math.pow(rnd(),1.5))*100)/100;
  return {key:b.key, name:f.name, weight:w, mult:Math.round(w*f.rate*100)/100, fight:f.fight*1.12, big:true};
}
/* Väsytys: puhdas tilakone, jota sekä peli että testit käyttävät */
const castDist = power => 8 + 32 * power; // metriä
function fightInit(fish, dist){
  const F = FISH[fish.key], size = Math.max(0, Math.min(1, (fish.weight - F.min) / (F.max - F.min)));
  const k = fish.fight * (0.8 + 0.45 * size);
  return {k, d:dist, d0:dist, T:0.35, s:1, run:false, timer:1.2, over:0, slack:0, dir:1, done:null, lineOut:false};
}
function fightStep(st, reeling, dt, rnd){
  if(st.done) return st;
  st.timer -= dt; st.lineOut = false;
  if(st.timer <= 0){
    st.run = !st.run; st.dir = rnd() < .5 ? -1 : 1;
    st.timer = st.run ? (0.7 + rnd()*0.9) * Math.min(1.5, 0.7 + 0.5*st.k) * (0.45 + 0.55*st.s)
                      : (1.1 + rnd()*1.6) / Math.sqrt(st.k) * (1.3 - 0.3*st.s);
  }
  st.runAge = st.run ? (st.runAge || 0) + dt : 0;   // rynnistys voimistuu vähitellen, jotta siihen ehtii reagoida
  const pull = st.run ? (0.5 + 0.5*st.k) * (0.35 + 0.65*st.s) * Math.min(1, 0.25 + st.runAge / 0.45) : 0.1 * st.k;
  if(reeling){
    st.T += (0.48 + pull*0.85) * dt;
    st.d -= (7 / (0.7 + 0.5*st.k)) * (st.run ? 0.3 : 1) * (st.T > 1 ? 0.4 : 1) * dt;
  } else {
    const dT = pull*0.9 - 0.8;
    if(dT > 0 && st.T + dT*dt >= 0.92){ // jarru luistaa: siimaa lähtee, mutta se ei katkea
      st.T = st.T > 0.92 ? Math.max(0.92, st.T - 1.3*dt) : 0.92; st.d += pull*2.2*dt; st.lineOut = true;
    } else { st.T += dT*dt; if(st.run){ st.d += pull*1.1*dt; st.lineOut = true; } }
  }
  st.T = Math.max(0, Math.min(1.2, st.T)); st.d = Math.min(st.d, st.d0 + 6);
  st.s = Math.max(0, st.s - dt * (0.05 + 0.22*st.T) / (0.6 + 0.6*st.k));
  if(st.T >= 1) st.over += dt; else st.over = Math.max(0, st.over - dt*0.6);
  if(st.T < 0.06 && st.s > 0.15) st.slack += dt; else st.slack = Math.max(0, st.slack - dt);
  if(st.over > 0.85) st.done = 'snap';
  else if(st.slack > 2.4) st.done = 'off';
  else if(st.d <= 3) st.done = 'landed';
  return st;
}

if(typeof module!=='undefined') module.exports={SYM,SYM_NAMES,N_SYM,REELS,ROWS,N_LINES,PAY,PAY2_TAIMEN,LINES,COUNTS,STRIPS,evalLine,evalGrid,spinStops,gridFromStops,CASTS_FOR,FISH,ZONES,SHOAL_BOOST,zoneOf,rollFish,mulberry32,castDist,fightInit,fightStep,BIG,rollBig,JACKPOT_MULT,MINI_MULT,GOLD_CHANCE,SILVER_CHANCE,rollJackpot};
