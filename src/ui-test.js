const {JSDOM}=require("jsdom");const fs=require("fs");
const html=fs.readFileSync(process.argv[2],"utf8");
const store={};let listener=null;const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const snap=()=>({docs:Object.entries(store).map(([id,v])=>({id,exists:true,data:()=>JSON.parse(JSON.stringify(v))}))});
const strip=v=>JSON.parse(JSON.stringify(v,(k,x)=>Array.isArray(x)?x.filter(e=>e!==null):x)); // db that drops nulls in arrays
const db={collection:()=>({doc:id=>({set:async b=>{await sleep(80);store[id]=strip(b);setTimeout(()=>listener&&listener(snap()),30)}}),onSnapshot:(f)=>{listener=f;setTimeout(()=>f(snap()),5)}})};
const dom=new JSDOM(html,{runScripts:"dangerously",pretendToBeVisual:true,beforeParse(w){w.claude={use:async n=>n==="db"?db:{id:async()=>"u1"}};w.navigator.vibrate=()=>{}}});
const w=dom.window,$=s=>w.document.querySelector(s),$$=s=>[...w.document.querySelectorAll(s)];
(async()=>{
  await sleep(100);
  const tab=$$("#tabs button").find(b=>b.textContent.includes("Felső B"));tab.click();
  const ex=()=>$$("#list .ex")[0];const rows=()=>[...ex().querySelectorAll(".setrow")];
  const fill=(k,kg,reps)=>{const [a,b]=rows()[k].querySelectorAll("input");a.value=kg;a.dispatchEvent(new w.Event("input"));b.value=reps;b.dispatchEvent(new w.Event("input"))};
  fill(0,20,12);rows()[0].querySelector(".tick").click();
  fill(1,20,11);rows()[1].querySelector(".tick").click();   // fast second tap while first save in flight
  fill(2,22,9);                                              // typed, not ticked yet
  await sleep(400);                                          // snapshots arrive
  const r2=rows()[2].querySelectorAll("input");console.assert(r2[0].value==="22"&&r2[1].value==="9","draft kept: "+r2[0].value+"/"+r2[1].value);
  rows()[2].querySelector(".tick").click();await sleep(400);
  const e=store.inclinedb.entries.at(-1);console.log(JSON.stringify(e.sets));
  console.assert(e.sets.length===3&&e.sets.map(s=>s.i+":"+s.kg+"x"+s.reps).join()==="0:20x12,1:20x11,2:22x9","stored");
  console.assert(ex().classList.contains("done"),"done class");
  rows()[1].querySelector(".tick").click();await sleep(400);   // untick middle set
  const e2=store.inclinedb.entries.at(-1);console.assert(e2.sets.map(s=>s.i).join()==="0,2","untick keeps slots "+JSON.stringify(e2.sets));
  console.assert(rows()[2].querySelector(".tick").getAttribute("aria-pressed")==="true"&&rows()[1].querySelector(".tick").getAttribute("aria-pressed")==="false","ui slots");
  console.assert(store.inclinedb.entries.length===1,"one entry per day");
  // one exercise open at a time; its big button logs the next set; finishing one opens the next
  console.assert($$("#list .ex.open").length===1&&$$("#list .ex.open .main").length===1,"one open card, one main button");
  console.assert(ex().classList.contains("open")&&rows()[1].classList.contains("next")&&ex().querySelector(".main"),"main button = next open set");
  console.assert(!$("#dock").hidden&&!$("#dockIn").hidden,"rest timer shows while resting");
  // skip reminder: ex 1 is unfinished (set 2 unticked), finishing ex 2 must flag it
  console.assert($("#skipBar").hidden,"no skip bar yet");
  const ex2=()=>$$("#list .ex")[1];for(let k=0;k<3;k++){ex2().querySelectorAll(".setrow")[k].querySelector(".tick").click();await sleep(250)}
  console.assert($$("#list .ex")[2].classList.contains("open"),"finished -> next one opens");
  console.assert(!$("#dock").hidden&&!$("#skipBar").hidden&&$("#skipGo").textContent.includes("Kihagytad"),"skip bar shown");
  console.assert(ex().classList.contains("skipped"),"skipped card red");
  $("#skipOk").click();console.assert($("#skipBar").hidden&&!ex().classList.contains("skipped"),"later hides it");
  // plan editor: remove, add, keyboard reorder, reset (Felső B tab still open)
  $("#editBtn").click();console.assert($$("#list .erows")[0].children.length===6,"edit rows "+$$("#list .erows")[0].children.length);
  [...$$("#list .erows")[0].querySelectorAll(".rm")][0].click();
  let rows0=()=>[...$$("#list .erows")[0].children].map(r=>r.dataset.id);
  console.assert(rows0().length===5&&!rows0().includes("inclinedb"),"removed "+rows0());
  $$("#list .eadd input")[0].value="shrug";$$("#list .eadd input")[0].dispatchEvent(new w.Event("input"));
  $$("#list .eadd .erows .btn")[0].click();console.assert(rows0().at(-1)==="shrug","added "+rows0());
  const hs=$$("#list .erows")[0].querySelectorAll(".handle");hs[hs.length-1].dispatchEvent(new w.KeyboardEvent("keydown",{key:"ArrowUp",bubbles:true}));
  console.assert(rows0().at(-2)==="shrug","moved up "+rows0());
  $("#editBtn").click();console.assert($$("#list .ex").length===6&&$$("#list .ex h2")[4].textContent.includes("Vállvonogatás"),"plan used in day view");
  $("#editBtn").click();[...$$("#list button")].find(b=>b.textContent.includes("Eredeti")).click();$("#editBtn").click();
  console.assert($$("#list .ex")[0].querySelector("h2").textContent.includes("Ferdepados"),"reset");
  // Kedd: seated calf + forearm, photos visible on the card
  [...$$("#tabs button")].find(b=>b.textContent.includes("Alsó A")).click();
  const names=$$("#list .ex h2").map(h=>h.textContent).join("|");
  console.assert(names.includes("Ülő vádli")&&!names.includes("Álló vádli")&&names.split("|").length===4,"kedd "+names);
  console.assert($$("#list .ex > .pic.anim2 .fig svg").length===8,"two views on every Kedd card");
  // every exercise has a live figure; the open card also shows how to hold it
  console.assert(w.eval("Object.keys(CAT).filter(i=>!AN.EX[i]).join()")==="","no figure: "+w.eval("Object.keys(CAT).filter(i=>!AN.EX[i]).join()"));
  w.eval('current="tue";openEx="pulldown";renderTabs();renderDay()');
  console.assert($$("#list .grip").length===1&&$("#ex-pulldown .grip svg")&&$("#ex-pulldown .how").textContent.includes("Fogás"),"grip on the open card");
  w.eval('current="wed";openEx="legpress";renderTabs();renderDay()');console.assert(!$("#list .grip"),"no grip on leg press");
  // a swap that has its own live figure shows it, not the old drawing
  w.eval('setSetting("swaps",{legpress:1});openEx="legpress";renderDay()');
  console.assert($$("#ex-legpress .fig").length===2&&$("#ex-legpress .fig").dataset.id==="goblet"&&!$("#ex-legpress .stack"),"swap uses the live figure");
  console.assert(w.eval("Object.entries(FIG).every(([a,f])=>AN.EX[f]&&CAT[a.slice(0,-4)].alt)"),"FIG ids exist");
  w.eval('setSetting("swaps",{});openEx=undefined;renderDay()');
  // progress: the Felső B incline DB press has today's entry only -> no trend yet, but the week box shows
  [...$$("#tabs button")].find(b=>b.textContent.includes("Felső B")).click();
  console.assert($("#weekBox .week")&&$("#weekBox .week").textContent.includes("edzés"),"week summary");
  const f=new w.Function("return [e1({sets:[{kg:100,reps:0}]}),e1({sets:[{kg:60,reps:10}]}),e1({kg:50})]")();
  console.assert(f[0]===100&&Math.abs(f[1]-80)<1e-9&&f[2]===50,"e1 "+f);
  w.eval('log.pulldown={entries:[{date:"2026-11-30",sets:[{i:0,kg:40,reps:10}]},{date:"2026-12-07",sets:[{i:0,kg:45,reps:10}]}]}');
  const tr=w.eval('trendFor("pulldown")');console.assert(tr&&tr.textContent.includes("+6.7 kg")&&tr.querySelectorAll("circle").length===2,"trend "+(tr&&tr.textContent));
  // starting weights: every exercise and swap has one (null = no added weight); a logged weight always wins
  const miss=w.eval('Object.values(CAT).flatMap(x=>[x.id].concat(x.alt?[x.id+"_alt"]:[])).filter(id=>!(id in START)||(START[id]&&!(START[id][0]>0))).join()');
  console.assert(miss==="","no starting weight: "+miss);
  const t0=w.eval('delete log.hammer;target(CAT.hammer,"hammer")');console.assert(t0.kg===6&&t0.per==="kézenként"&&t0.text.includes("6 kg kézenként"),"start "+JSON.stringify(t0));
  const t1=w.eval('log.hammer={entries:[{date:"2026-12-07",sets:[{i:0,kg:9,reps:10},{i:1,kg:9,reps:10},{i:2,kg:9,reps:10}]}]};target(CAT.hammer,"hammer")');
  console.assert(t1.kg===9&&!t1.per&&!t1.text.includes("Kezdő"),"logged wins "+JSON.stringify(t1));
  const t2=w.eval('delete log.hammer;target(CAT.bridge,"bridge")');console.assert(t2.kg===""&&t2.text.includes("súly nélkül"),"no weight "+JSON.stringify(t2));
  // assisted pull-up: kg is help, so a good day asks for less of it, and less help counts as stronger
  const pu=(...a)=>JSON.stringify({entries:a.map(([date,kg,reps])=>({date,kg,sets:[0,1,2].map(i=>({i,kg,reps}))}))});
  const put=(...a)=>w.eval("log.pullup="+pu(...a)+';target(CAT.pullup,"pullup")');
  const p1=put(["2026-11-30",35,12]);console.assert(p1.kg===32.5&&p1.up&&p1.text.includes("32.5 kg segítség"),"less help "+JSON.stringify(p1));
  const p2=put(["2026-11-30",35,9]);console.assert(p2.kg===35&&p2.reps[0]===10,"same help, +1 rep "+JSON.stringify(p2));
  const p3=put(["2026-11-30",2.5,12]);console.assert(p3.kg===0&&p3.text.includes("segítség nélkül"),"no help left "+JSON.stringify(p3));
  put(["2026-11-30",35,12],["2026-12-07",30,8]);const ptr=w.eval('trendFor("pullup")');
  console.assert(ptr.textContent.includes("30 kg segítség")&&ptr.textContent.includes("-5 kg")&&ptr.querySelector("span.up"),"help trend "+ptr.textContent);
  const g=w.eval('(()=>{const e=(kg,reps)=>({kg,sets:[{i:0,kg,reps}]});return [gain("pullup",[e(30,8)],e(35,12)),gain("pullup",[e(40,12)],e(35,8)),gain("pullup",[e(35,9)],e(35,8)),gain("pulldown",[e(40,10)],e(35,10))].map(Math.sign).join()})()');
  console.assert(g==="1,-1,1,1","gain "+g);w.eval("delete log.pullup");
  console.assert(w.eval("AN.look")==="focus","focus look by default");
  w.eval('setSetting("figLook","full")');console.assert(w.eval("AN.look")==="full","switch to full look");w.eval('setSetting("figLook","focus")');
  console.log("ui test done");process.exit(0)})();
