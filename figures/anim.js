// Gym figure animations v3: anatomical figure (7.5 heads, separate muscle heads with fibres, worked ones red) and real
// machines. Same API as v2: AN.EX, AN.frame(id,k) -> SVG string (viewBox 0 0 200 160), AN.phase(ms). Pure JS, no deps.
// Everything is drawn in body units and written as relative integers in a scale(.1) group to keep each frame small.
const AN=(()=>{
const L={t:41,ua:26.5,fa:21.5,th:35,sh:34.5}; // bone lengths, body height 140
const INK="#2b2622",LINE="#8f8271",FAR=[5,-3.5];
const C=Math.cos,SN=Math.sin,R=Math.round,rad=d=>d*Math.PI/180,dir=a=>[SN(rad(a)),C(rad(a))];
const add=(p,v,k=1)=>[p[0]+v[0]*k,p[1]+v[1]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
const mix=(a,b,k)=>a+(b-a)*k,mp=(a,b,k)=>[mix(a[0],b[0],k),mix(a[1],b[1],k)],unit=(a,b)=>{const l=len(a,b)||1;return[(b[0]-a[0])/l,(b[1]-a[1])/l]};
const lerp=(A,B,k)=>{const o={};for(const q in A){const a=A[q],b=B[q]===undefined?a:B[q];o[q]=Array.isArray(a)?a.map((v,i)=>mix(v,b[i],k)):typeof a==="number"?mix(a,b,k):a}return o};
let G=""; // id prefix of the current figure (gradients must stay unique on the page)

// ---------- paths ----------
// relative integers in tenths of a unit; the numbers are glued with a blank only where the sign does not separate them
const nn=v=>v<0?""+v:" "+v;
const cub=(x,y,a,b,c,d,e,f)=>"c"+(a-x)+nn(b-y)+nn(c-x)+nn(d-y)+nn(e-x)+nn(f-y);
// smooth curve through points; third value 1 = sharp corner, 2 = tight tip. Written flat: it runs ~150x per frame.
function curve(ps,open){const N=ps.length;
  if(!open){let a=0;for(let i=0;i<N;i++){const p=ps[i],q=ps[i+1<N?i+1:0];a+=p[0]*q[1]-q[0]*p[1]}if(a<0)ps=ps.slice().reverse()} // same winding, so unions never punch holes
  let x=R(ps[0][0]*10),y=R(ps[0][1]*10),d="M"+x+nn(y),M=open?N-1:N,tx,ty;
  const tan=i=>{const a=open?ps[i?i-1:0]:ps[(i+N-1)%N],c=open?ps[i+1<N?i+1:i]:ps[(i+1)%N],u=c[0]-a[0],v=c[1]-a[1],l=Math.sqrt(u*u+v*v)||1,w=ps[i][2],q=w===1?0:w===2?5/3/l:10/3/l;tx=u*q;ty=v*q};
  tan(0);for(let i=0;i<M;i++){const b=ps[i],k=i+1<N?i+1:0,c=ps[k],u=c[0]-b[0],v=c[1]-b[1],l=Math.sqrt(u*u+v*v),ax=tx*l,ay=ty*l;tan(k);
    const e=R(c[0]*10),f=R(c[1]*10);d+=cub(x,y,R(b[0]*10+ax),R(b[1]*10+ay),R(c[0]*10-tx*l),R(c[1]*10-ty*l),e,f);x=e;y=f}
  return open?d:d+"z"}
function poly(ps,open){let x=R(ps[0][0]*10),y=R(ps[0][1]*10),d="M"+x+nn(y);for(let i=1;i<ps.length;i++){const e=R(ps[i][0]*10),f=R(ps[i][1]*10);d+="l"+(e-x)+nn(f-y);x=e;y=f}return open?d:d+"z"}
const pth=(d,fill,st,w,x)=>`<path d="${d}" fill="${fill}"${st?` stroke="${st}" stroke-width="${R((w||.6)*10)}"`:""}${x||""}/>`;

// ---------- muscles ----------
// "start|side A|side B|end", points "<bone>a,b": T = torso (x forward, y up), limbs = (along, front). Fibres run start -> end.
const cache={};
// focus look: the body becomes one grey, see-through shape and the worked muscles lie on top of it at full colour
let foc=false,reds="";
const red=s=>foc?(reds+=s,""):s;
const DIM={"#2b2622":"#25282c","#8f8271":"#3d4248","#b3a592":"#4b5057","#d9cdbd":"#5b6168","#bdb1a1":"#4d5258","#e3d8c9":"#6b7179","#dfd4c5":"#6b7179","#ece4d8":"#737982","#c9beaf":"#565c63","#4b3a2c":"#2f3338","#6b5542":"#4a4f56","#6d6154":"#3d4248","#fff":"#b9bec4",
  "#454d56":"#3b4046","#343a41":"#33373c","#525b65":"#444a51","#2c3137":"#272a2e","#6d7884":"#4a5057","#59626c":"#42474d","#434b54":"#2f3338","#f6f2ea":"#8d939a","#cfc9c0":"#767c83"};
// what lies in front of a worked muscle turns see-through there: the muscle is laid over it once more, half clear (through()); helpers on the arm stay lighter than the trunk muscle behind them
let lit=[];
const through=()=>lit.map(d=>`<g opacity=".72">${d}</g>`).join("");
const body=(f,mid="")=>{if(!foc)return f();reds="";const s=f().replace(/#[0-9a-f]{3,6}/g,c=>DIM[c]||c);if(reds){if(lit.length)reds=`<g opacity=".6">${reds}</g>`;lit.push(reds.replace(/ stroke="#8e1d15"/g,""))}return`<g opacity=".78">${s}</g>`+mid+reds};
const gear=s=>foc&&s?`<g opacity=".62">${s}</g>`:s||"";
function parse(s){return cache[s]||(cache[s]=s.split("|").map(g=>g.trim().split(/\s+/).map(t=>{const c=t.endsWith("!"),v=t.slice(1,c?-1:undefined).split(",");return[t[0],+v[0],+v[1],c]})))}
const pts=(B,s)=>parse(s)[0].map(q=>{const p=B[q[0]](q[1],q[2]);if(q[3])p.push(1);return p});
// a drawing layer: ink outline of all parts, skin, then muscles with fibres
function layer(B,m,far){let op=1;const ink=[],lns=[],o={mus:"",red:"",fn:"",fr:"",ff:""};return{
  open(s,i,j){const q=pts(B,s);ink.push(curve(q));lns.push(curve(q.slice(i,j),1))},
  skin(s){lns.push(0);ink.push(typeof s==="string"&&s[0]!=="M"?curve(pts(B,s)):s)},
  raw(s,v){o[foc&&v?"red":"mus"]+=s},use(b){B=b},fade(v){op=v},keys(k){m=k},
  // k: muscle key, s: definition, g: bulge factor, n: fibre count, out: part of the silhouette
  mu(k,s,g,n,out){const[a,A,Z,e]=parse(s).map(q=>q.map(t=>B[t[0]](t[1],t[2]))),S=a[0],E=e[0];
    if(g&&g!==1){const grow=P=>P.map(p=>{const l=len(S,E)||1,u=unit(S,E),h=(p[0]-S[0])*u[1]-(p[1]-S[1])*u[0];return add(p,[u[1],-u[0]],h*(g-1))});A.splice(0,9,...grow(A));Z.splice(0,9,...grow(Z))}
    const v=m[k]||0;if(far&&!v&&!out)return;const c=curve([[...S,a[0][3]?1:2],...A,[...E,e[0][3]?1:2],...Z.slice().reverse()]);if(out){ink.push(c);lns.push(0)}
    o[foc&&v?"red":"mus"]+=`<path d="${c}" fill="url(#${G}${v>=1?"r":v?"p":far?"f":"m"})"${v?' stroke="#8e1d15"':""}/>`;
    if(far)return;for(let i=1;i<=(n==null?2:n);i++){const q=i/((n==null?2:n)+1),e=A.length-1,a=A[0],z=Z[0],b=A[e],y=Z[e],ax=mix(a[0],z[0],q)*10,ay=mix(a[1],z[1],q)*10,bx=mix(b[0],y[0],q)*10,by=mix(b[1],y[1],q)*10,
        X=mix(S[0]*10,ax,.45),Y=mix(S[1]*10,ay,.45),U=mix(E[0]*10,bx,.45),V=mix(E[1]*10,by,.45),f=e?.3:0,x0=R(X),y0=R(Y),
        l="M"+x0+nn(y0)+cub(x0,y0,R(ax+(ax-(X+bx)/2)*f),R(ay+(ay-(Y+by)/2)*f),R(bx+(bx-(U+ax)/2)*f),R(by+(by-(V+ay)/2)*f),R(U),R(V));
      if(v)o.fr+=l;else o.fn+=l}},
  line(s){o.ff+=curve(pts(B,s),1)},
  out(){const d=ink.join(""),fr=o.fr?pth(o.fr,"none","#a3231a",.4):"";if(foc&&o.red)red(`<g stroke-width="3.5"${op<1?` opacity="${R(op*100)/100}"`:""}>${o.red}${fr}</g>`);return(d?pth(ink.map((q,i)=>lns[i]||q).join(""),"none",INK,1.5)+pth(d,far?"#bdb1a1":"#d9cdbd"):"")+(op<1?`<g opacity="${R(op*100)/100}">`:"")+`<g stroke="${LINE}" stroke-width="3.5">${o.mus}</g>`+
    (o.fn?pth(o.fn,"none","#b3a592",.26):"")+(foc?"":fr)+(o.ff?pth(o.ff,"none",LINE,.45):"")+(op<1?"</g>":"")}}}
const defs=()=>{const g=(n,a,b,c)=>`<radialGradient id="${G}${n}" cx=".4" cy=".32" r=".75"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
  if(foc)return`<defs>${g("m","#7c828a","#676d75","#51565d")}${g("f","#5c6168","#50555c","#44494f")}${g("r","#ff6450","#ea3626","#b81e14")}${g("p","#bd6a62","#9c4c45","#7b3a35")}</defs>`;
  return`<defs>${g("m","#f3ece1","#e3d8c9","#c5b7a4")}${g("f","#cfc4b5","#c0b4a4","#a99b89")}${g("r","#f4604e","#dc3527","#a92018")}${g("p","#f7a596","#ea7c6d","#cf5a4c")}</defs>`};

// ---------- skeleton ----------
const frm=(a,b,L0)=>{const u=unit(a,b),q=len(a,b)/L0,f=(s,o)=>[a[0]+u[0]*s*q+u[1]*o,a[1]+u[1]*s*q-u[0]*o];f.u=u;f.n=[u[1],-u[0]];return f};
// third joint of a two-bone chain; sg +1 bends to the front (knee), -1 to the back (elbow)
function ik(a,b,l1,l2,sg){const d=Math.min(len(a,b),l1+l2-.01),u=unit(a,b),x=(d*d+l1*l1-l2*l2)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x));return[a[0]+u[0]*x+u[1]*h*sg,a[1]+u[1]*x-u[0]*h*sg]}
// side-view pose -> joints and bone frames. t = torso lean (+ forward), b = spine flexion, nk = head tilt
function solve(p){const H=p.hip,t=p.t||0,b=p.b||0,Y0=8,Y1=34;
  const T=(x,y)=>{ // spine is straight, then an arc between Y0 and Y1, then straight
    let a=t,c=[0,0];const go=(l,an)=>{c=[c[0]+SN(rad(an))*l,c[1]-C(rad(an))*l]};
    if(y<=Y0||!b)go(y,a);else{go(Y0,a);const l=Math.min(y,Y1)-Y0,n=5;for(let i=0;i<n;i++)go(l/n,t+b*(l/(Y1-Y0))*((i+.5)/n));a=t+b*l/(Y1-Y0);if(y>Y1)go(y-Y1,a)}
    return[H[0]+c[0]+C(rad(a))*x,H[1]+c[1]+SN(rad(a))*x]};
  const S=T(...(p.sp||[0,L.t])),lu=L.ua*(p.us||1),hd=rad(p.hd||0),o=p.EW;let W=p.gr||add(add(S,dir(p.ua),lu),dir(p.fa),L.fa),E=p.gr?ik(S,W,lu,L.fa,-1):add(S,dir(p.ua),lu);
  if(p.gr)for(let i=0;i<9;i++){const u=unit(E,W);W=add(p.gr,[u[0]*C(hd)-u[1]*SN(hd),u[0]*SN(hd)+u[1]*C(hd)],-4.8);E=ik(S,W,lu,L.fa,-1)}
  if(o){const at=([x,y,l])=>[S[0]+x-.2*l*(p.nr||1),S[1]+y+.14*l*(p.nr||1)];E=at(o[0]);W=at(o[1])} // forward, down, outward
  if(p.KA){const at=([x,y,l])=>[H[0]+x-.2*l*(p.nr||1),H[1]+y+.14*l*(p.nr||1)],[K,A]=p.KA.map(at);return{H,S,E,W,K,A,T,p,ht:t+b+(p.nk||0),U:frm(S,E,L.ua),F:frm(E,W,L.fa),Q:frm(H,K,L.th),G:frm(K,A,L.sh)}}
  const A=p.foot||add(add(H,dir(p.th),L.th),dir(p.sh),L.sh),K=p.foot?ik(H,A,L.th,L.sh,1):add(H,dir(p.th),L.th);
  return{H,S,E,W,K,A,T,p,ht:t+b+(p.nk||0),U:frm(S,E,L.ua),F:frm(E,W,L.fa),Q:frm(H,K,L.th),G:frm(K,A,L.sh)}}
const shift=(P,d)=>{const o={...P};for(const j of["H","S","E","W","K","A"])o[j]=add(P[j],d);for(const j of["T","U","F","Q","G"]){const f=P[j];o[j]=(a,b)=>add(f(a,b),d);o[j].u=f.u;o[j].n=f.n}return o};
const bend=(a,b)=>Math.acos(Math.max(-1,Math.min(1,a.u[0]*b.u[0]+a.u[1]*b.u[1])))/Math.PI; // 0 straight .. 1 folded

// ---------- side view parts ----------
function leg(P,m,far){const y=layer(P,m,far),kn=bend(P.Q,P.G),K=P.K,f=unit([0,0],add(P.Q.n,P.G.n)),ft=rad(P.p.ft||0),
  X=(a,b)=>[P.A[0]+C(ft)*a-SN(ft)*b,P.A[1]+SN(ft)*a+C(ft)*b]; // foot: a toward the toes, b toward the sole
  y.skin("Q-5,6 Q3,8.7 Q12,9.2 Q21,8.1 Q28,6.2 Q34,5 Q38,2 Q38,-2 Q34,-4.9 Q27,-6 Q18,-7.8 Q8,-9 Q-1,-9.2 Q-7,-3");
  y.skin("G-2,3.8 G4,4.8 G12,4.5 G22,3.4 G30,2.7 G36,2.8 G37,0 G36,-2.5 G30,-2.5 G24,-3.5 G17,-6 G10,-7.4 G4,-6 G-2,-4.2");
  const pc=add(K,f,3.4+kn*1.2),pn=[f[1],-f[0]];y.skin(curve([add(K,f,-4),add(add(K,f,1),pn,5),add(add(K,f,4.4+kn),pn,3),add(add(K,f,4.4+kn),pn,-3),add(add(K,f,1),pn,-5)]));
  y.mu("hams","Q6,-7|Q14,-5 Q24,-3.8|Q14,-8.4 Q24,-6.6|Q33.5,-4.4",1+kn*.3,1);
  y.mu("hams","Q5,-4.5|Q14,-1.4 Q25,-1.2|Q14,-6.3 Q25,-5|Q33.5,-2.6",1+kn*.2);
  if(m.add)y.mu("add","Q1,-2|Q11,2 Q21,1.2|Q11,-4.6 Q21,-3.4|Q32,-.8",1,3);
  y.mu("quads","Q2,2|Q11,5.4 Q22,5|Q12,-2 Q24,-1.3|Q32,2.4",1,3);
  y.mu("quads","Q-2,5.5|Q10,9.4 Q20,8.4|Q10,4.4 Q20,4.4|Q31,5",1,2);
  y.mu("quads","Q21,7.4|Q27.5,7|Q27,3.6|Q33,4.2",1,1);
  y.mu("calves","G8,-1|G16,-.6 G22,-1|G17,-4.8 G23,-3.3|G30,-1.9",1,1);
  y.mu("","G4,1|G12,1.6 G20,.9|G12,-1 G20,-.7|G31,-.5",1,1);
  y.mu("","G3,3.4|G11,4.6 G20,3.4|G11,1.4 G20,.9|G31,1.9",1,1);
  y.mu("calves","G-1.5,-2.8|G6,-.6 G13,-1.6|G6,-6.7 G13,-7|G20.5,-4.2",1+(P.p.cf||0),2,1);
  y.line("G20,-4.2 G27,-2.6 G34,-2.4");
  let s=y.out();
  s+=pth(curve([add(pc,pn,2.5),add(pc,f,1.5),add(pc,pn,-2.5),add(pc,f,-1.7)]),far?"#c9beaf":"#ece4d8",LINE,.4);
  // trainer
  s+=pth(curve([X(-3.4,-4),X(-6.2,1.5),X(-6.4,5.2),X(0,5),X(8,5.2),X(15,5),X(16.4,3.4),X(14.5,.8),X(8,-1.2),X(3.6,-4.6)]),far?"#59626c":"#6d7884",INK,.75)
    +pth(curve([X(-6.6,4.4),X(-6.2,6.6),X(0,6.7),X(8,6.5),X(15.4,6.6),X(16.8,4.3),X(12,4.9),X(4,4.5)]),far?"#cfc9c0":"#f6f2ea",INK,.6);
  if(!far)s+=pth(poly([X(4,-1.8),X(6.4,-3.2)],1)+poly([X(6,-.9),X(8.2,-2.1)],1)+poly([X(8,0),X(10,-1.1)],1),"none","#f6f2ea",.7)+pth(curve([X(-5.4,0),X(-1,1.6),X(3,1)],1),"none","#434b54",.5);
  return s}

// dark training shorts on pelvis + thigh, with the gluteus maximus readable on top
function shorts(P,m,far){const B=P,d=(far?"":curve(pts(B,"T9.2,7! T1,7.6 T-7,8.6! T-10.4,2 T-9.6,-4.6 T0,-8 T8.4,-3"))+curve(pts(B,"T9.1,7! T9.3,2 Q3,9! Q13,8.9! Q12,0! T-4,0! T-2,7!")))+curve(pts(B,"Q-5,6.4 Q3,8.7 Q13,8.9! Q14.5,1 Q13.5,-8.2! Q8,-9 Q-1,-9.4 Q-7,-3"));
  const g=curve(pts(B,"T-6.2,7.4! T-.5,5.6 Q4,1.5 Q10.5,-2.2! Q8.5,-8.3 Q2,-9.6 T-10,2"));
  let s=pth(d,INK,INK,1.5)+pth(d,far?"#343a41":"#454d56");if(far)return s;
  s+=m.glutes?red(pth(g,`url(#${G}${m.glutes>=1?"r":"p"})`,"#8e1d15",.4)+pth([.3,.6].map(q=>curve([mp(B.T(-6,6.6),B.Q(3,0),q*.6),mp(B.T(-8,2),B.Q(6,-1),q),mp(B.Q(6,-8.4),B.Q(10,-2.6),q)],1)).join(""),"none","#a3231a",.4))
    :pth(g,"#525b65","#343a41",.45);
  return s+pth(curve(pts(B,"T9,5 T1,5.6 T-7.6,6.6"),1),"none","#2c3137",.5)+pth(curve(pts(B,"Q11.6,8.6 Q12.8,1 Q11.8,-8.2"),1),"none","#2c3137",.5)}

function head(P,far){const a=rad(P.ht),c=P.T(2.6,57.6),n=P.p.nk||0,o=n?add(P.T(1,49),[SN(a)*8.8+C(a)*1.6,-C(a)*8.8+SN(a)*1.6]):c;
  const h=(x,y)=>[o[0]+C(a)*x+SN(a)*y,o[1]+SN(a)*x-C(a)*y],B={h};return{h,
  face:curve(pts(B,"h0,9.4 h5,8.2 h7.6,4.6 h7.7,2.2 h8.2,.6 h9.9,-1.7 h8.3,-2.8 h8.8,-4.2 h8.2,-5.4 h8.4,-7.4 h6.4,-9.3 h2.5,-8.2 h-1.5,-5.6 h-5,-6 h-7.6,-2 h-8,2 h-6,7.2")),
  top(){return pth(curve(pts(B,"h7.4,5.4! h6,8.8 h0,10 h-6.2,8 h-9.1,2.4 h-8.4,-2 h-6.4,-4.6! h-4.4,-3.6! h-3.7,0 h-2.2,2.4! h-.4,-.6! h.6,2.6 h2.2,5.4! h5,6")),"#4b3a2c",INK,.45)
    +pth(curve(pts(B,"h-2,2 h-.5,2.4 h-.1,.2 h-1.3,-2.6 h-2.8,-1.6 h-3.2,.6")),"#e3d8c9",INK,.4)+pth(curve(pts(B,"h-1,1.2 h-2.2,.6 h-1.8,-1"),1),"none",LINE,.4)
    +pth(curve(pts(B,"h4.6,1 h5.8,2 h7.2,1.5 h6.4,.5")),"#fff",INK,.35)+circ(h(6.4,1.2),.55,INK,INK,0)+pth(curve(pts(B,"h3.8,3.2 h5.8,3.9 h7.6,3.2"),1),"none","#4b3a2c",.9)
    +pth(curve(pts(B,"h6.2,-4.7 h8.2,-4.3"),1),"none",INK,.5)+pth(curve(pts(B,"h7.4,-.9 h7,-2.2 h8.2,-2.6"),1)+curve(pts(B,"h-2,-3.6 h0,-6.2 h3,-7.4"),1)+curve(pts(B,"h3.6,-1.4 h3,-3.6 h4.6,-5.6"),1),"none",LINE,.4)}}}

function torso(P,m){const y=layer(P,m),h=head(P);
  y.skin("T8,-3 T9,4 T8.6,11 T9,19 T10.4,26 T12.4,30.5 T12.2,35 T9.2,39.4 T5,42.6 T-3,44.6 T-7.4,41.6 T-9.9,35.5 T-9.5,28 T-7.4,19 T-6.2,12 T-7.6,6 T-10,1 T-9,-5 T0,-8");
  y.skin(curve([...pts(P,"T5.6,41 T4.4,45.5"),h.h(3.4,-6.6),h.h(-5.6,-2.5),...pts(P,"T-5,47.5 T-7.6,42.4 T-2,39")]));y.skin(h.face);y.skin("U-5.2,0 U-3.6,4.2 U2,5.7 U7,4 U7,-4.4 U2,-5.8 U-3.4,-4.6");
  y.mu("lowback","T-6.6,20|T-3.6,14 T-3.4,8|T-6.4,13 T-7,7.5|T-5.6,3",1,2);
  const ab=q=>y.raw(`<path d="${curve(pts(P,q))}" fill="url(#${G}${m.abs?"r":"m"})"${m.abs?' stroke="#8e1d15"':""}/>`,m.abs);
  ab("T5.2,26.4! T9.8,26.6! T9.3,24 T9,21.9! T5,21.8! T4.7,24");ab("T5,21.2! T8.9,21.3! T8.9,19 T8.6,16.7! T4.7,16.6! T4.5,19");ab("T4.7,16! T8.5,16.1! T8.5,14 T8.4,11.7! T4.6,11.6! T4.3,14");ab("T4.6,11! T8.4,11.1! T8.7,6 T7.6,-1! T5,6");
  y.mu("obliques","T-3,21|T2,23 T5,17 T4.8,11|T-3.6,17 T-2.6,12 T-.5,8|T4.8,6.5",1,3);
  y.mu("serratus","T1,28.6|T4.5,27.6|T3.4,25|T7,24.6",1,0);y.mu("serratus","T0,25.6|T3.4,24.6|T2.2,22|T6,21.2",1,0);y.mu("serratus","T-1,22.6|T2,21.6|T1,19.4|T4.8,18.4",1,0);
  y.mu("lats","U7,-1.6|T2,31 T-1.2,23|T-7.4,34.5 T-8.8,26|T-6.2,14",1,4);
  y.mu("upperback","U3,-3|T-2.6,34.6|T-4.4,39.6|T-9.4,34.6",1,2);
  y.mu("traps","T-4,50|T-.6,45 T-3.6,41.8 T-7,37.6|T-5.6,46.4 T-8.2,41.4 T-9.9,36|T-9.4,28.5",1,2);
  y.mu("chest","U8,1.6|T3,40.6 T8.4,39.6|T4,29.6 T10,28.2|T12.3,33",1,4,1);
  const N=(a,b)=>[...a,...b];y.raw("");
  let s=y.out(); // sternomastoid + collarbone
  const e=h.h(-2,-3.4);s+=pth(curve([e,mp(e,P.T(4.6,42.4),.5).map((v,i)=>v+(i?0:.8)),P.T(4.6,42.4)],1)+curve(pts(P,"T5,42 T1.6,43.2 T-1.6,42.6"),1),"none",LINE,.55);
  return s+h.top()}

function arm(P,m,far){const y=layer(P,m,far),e=bend(P.U,P.F),ew=P.p.EW,qu=ew?len(P.S,P.E)/L.ua:1,qf=ew?len(P.E,P.W)/L.fa:1;if(Math.min(qu,qf)<.6)y.fade(Math.max(0,(Math.min(qu,qf)-.35)*4));
  const up="U6,5.2 U10,4.8 U15,4.6 U21,3.8 U27,3.4 U29,0 U27,-3.5 U21,-4 U14,-5 U9,-5.4 U5,-5.8 U2,-5.9 U-3.4,-4.6 U-5.2,0 U-3.6,4.2 U2,5.7";if(qu<.35)y.skin(curve([P.U(-3,5),P.U(-3,-5),add(P.E,P.U.n,-4.4),add(P.E,P.U.u,4),add(P.E,P.U.n,4.4)]));else far?y.skin(up):y.open(up,0,11);
  if(qf<.4)y.skin(curve([P.F(0,4.2),add(P.E,P.F.u,-4),P.F(0,-4.2),add(P.W,P.F.n,-3),add(P.W,P.F.u,3),add(P.W,P.F.n,3)]));else y.skin("F-2.4,2 F3,4 F8,3.8 F15,2.7 F21,2.2 F24,1.9 F24,-1.9 F21,-2.1 F14,-2.9 F7,-3.8 F2,-3.6 F-3,-2");
  y.mu("triceps","U4,-4.6|U11,-3.6 U17,-3.2|U10,-6 U17,-5.2|U24,-3.4",1.15-e*.2,1,1);
  y.mu("triceps","U6,-2.4|U12,0 U17,-.6|U12,-4.2 U17,-3.6|U22.5,-2.4",1,2);
  y.mu("triceps","U16,-1|U20,-.6|U20,-2.6|U25,-1.6",1,0);
  y.mu("biceps","U13,.8|U18,1.8 U22,1.8|U18,-.6 U22,-.4|U26.5,1",1,1);
  y.mu("biceps","U7,3.4|U13,5 U19,4.6|U13,1.2 U19,1.3|U26,2.3",1+e*.75,3,1);
  const D=m.delts||0,M={fd:m.fdelt||D,sd:m.sdelt||D,rd:m.rdelt||D};
  const z=layer(P,M,far);
  z.mu("fd","U-4.4,1.4|U0,5.7 U6,4.9|U0,2.1 U6,1.5|U13,.4",1,2);z.mu("rd","U-4.4,-1.4|U0,-2.1 U6,-1.6|U0,-5.9 U6,-4.7|U13,-.5",1,2);z.mu("sd","U-5.1,0|U0,2.2 U6,1.6|U0,-2.2 U6,-1.7|U13.4,0",1,1);
  y.mu("forearm","F0,-2.2|F7,-1.6 F13,-1.2|F7,-3.8 F13,-3|F20.5,-1.4",1,1);
  y.mu("forearm","F0,0|F7,1.2 F13,1|F7,-1.8 F13,-1.4|F20.5,0",1,2);
  y.mu("forearm","U20.5,.9|F3,4.1 F9,3.6|F3,1 F9,1|F19,1.9",1,2,1);
  const zs=z.out();let cap="";
  if(qu<.6&&!far){const v=Math.max(M.sd,M.rd,M.fd),c=curve([[-5.4,1],[-4,-4.6],[.6,-7],[5.4,-5],[7,0],[4.6,4.6],[0,5.6],[-4,4.8]].map(q=>add(P.S,q)));if(v)cap=red(`<g opacity="${R(Math.min(1,(.6-qu)*4)*100)/100}">`+pth(c,`url(#${G}${v>=1?"r":"p"})`,"#8e1d15",.5)+pth([-2,1,4].map(x=>curve([add(P.S,[x*.5,-6]),add(P.S,[x*1.3,-1]),add(P.S,[x*.7,4.6])],1)).join(""),"none","#a3231a",.4)+"</g>")} // shoulder seen end-on
  return y.out()+zs+cap+hand(P,far)}
// closed fist at wrist w; frame f = forearm frame, p.hd turns it
function fist(w,f,far,hd){const a=rad(hd||0),u=add([f.u[0]*C(a),f.u[1]*C(a)],f.n,-SN(a)),n=add([f.n[0]*C(a),f.n[1]*C(a)],f.u,SN(a)),B={h:(x,y)=>add(add(w,u,x),n,y)};
  return pth(curve(pts(B,"h-1,2 h2,3.3 h5.5,3.9 h8.4,2.8 h9,-.4 h8,-3.2 h4.6,-3.7 h1.5,-2.7 h-1,-2")),far?"#bdb1a1":"#e3d8c9",INK,.75)
    +(far?"":pth(curve(pts(B,"h4.4,-3.5 h4,-1 h4.8,.6"),1)+curve(pts(B,"h6.4,-3.4 h6.2,-1 h6.8,.6"),1)+curve(pts(B,"h1.6,2.2 h4.6,.8 h7.6,1.2 h8.6,.2"),1),"none","#6d6154",.5))}
const hand=(P,far)=>fist(P.W,P.F,far,P.p.hd);
// grip point in the middle of the fist
const grip=P=>{const a=Math.atan2(P.F.u[1],P.F.u[0])+rad(P.p.hd||0);return add(P.W,[C(a),SN(a)],4.8)};

// ---------- front / back view (seated) ----------
// p: az = arm azimuth in the horizontal plane (0 out to the side, 90 straight ahead), or abd = abduction with the forearm
// pointing ahead; el = elbow bend. z is depth away from the viewer; the camera looks slightly down, so depth lifts points.
const VZB=.24,VZF=.42;
function solveF(p,back){const H=p.hip,f=back?1:-1,VZ=back?VZB:VZF,V=(x,y,z=0)=>[H[0]+x,H[1]-y-z*VZ],S3=[14.2,40.6,0],up=p.up||0;let E3,W3;
  if(p.abd!=null){const a=rad(p.abd);E3=[S3[0]+SN(a)*L.ua,S3[1]+up-C(a)*L.ua,f*2];W3=[E3[0]-1.5,E3[1]+1,f*L.fa]}
  else{const a=rad(p.az),b=rad(p.az+(p.el||0));E3=[S3[0]+C(a)*L.ua,S3[1]-2,f*SN(a)*L.ua];W3=[E3[0]+C(b)*L.fa,E3[1]+1,f*SN(b)*L.fa]}
  const S=V(S3[0],S3[1]+up),E=V(...E3),W=V(...W3),kx=back?10.5:14,Kn=V(kx,-5,f*4),A=V(kx+1.5,-38,f*2),X=q=>[2*H[0]-q[0],q[1]];
  const R0={q:len(S,E)/L.ua,qf:len(E,W)/L.fa,M:(x,y)=>V(x,y+(x>9?up*.8*Math.min(1,(x-9)/5):0)),U:frm(S,E,L.ua),F:frm(E,W,L.fa),G:frm(Kn,A,L.sh),S,E,W,K:Kn,A};
  return{H,V,p,E3,W3,back,sides:[mirror(H[0],R0),R0]}}
// the other half of the body: joints and bone frames mirrored at x = c
function mirror(c,r){const X=q=>[2*c-q[0],q[1]],o={...r};for(const j in r){const g=r[j];if(typeof g==="function"){const q=(a,b)=>X(g(a,b));if(g.u){q.u=[-g.u[0],g.u[1]];q.n=[-g.n[0],g.n[1]]}o[j]=q}else if(Array.isArray(g))o[j]=Array.isArray(g[0])?g.map(X):X(g)}return o}
const BACK={torso:"M0,52 M4.4,50 M5.2,46.6 M9,44.4 M13,43 M15,38 M15,32 M13.6,23 M11,13.5 M12,6.5 M13.8,-1 M12.4,-6.5 M0,-8",
  front:"M0,52 M4.6,50 M5.2,46.4 M9,44.2 M13,43 M15.2,38 M14.9,32 M13.7,25 M11.2,14 M11.8,7 M13.6,0 M12.4,-6.5 M0,-8"};
const half=(P,s)=>curve([...pts(P.sides[1],s),...pts(P.sides[0],s).reverse().slice(1,-1)]);
function armF(P,b,m,back){const y=layer(b,m),up="U4,5.8 U9,5.4 U15,5 U21,4.2 U27,3.8 U29,0 U27,-3.8 U21,-4.6 U14,-5.9 U8,-6 U4,-5.6 U-3,-4 U-5,0 U-3,4.4";if(b.q<.6)y.fade(Math.max(0,(b.q-.35)*4));if(b.q<.35){y.skin(curve([b.U(0,5),b.U(0,-5),add(b.E,b.U.n,-4.2),add(b.E,b.U.u,4),add(b.E,b.U.n,4.2)]))}else y.open(up,0,11);
  if(b.qf<.4)y.skin(curve([b.F(0,4.4),add(b.E,b.F.u,-4),b.F(0,-4.4),add(b.W,b.F.n,-3),add(b.W,b.F.u,3),add(b.W,b.F.n,3)]));else y.skin("F-2.4,2.4 F3,4.9 F8,4.6 F15,3.1 F21,2.4 F24,2 F24,-2 F21,-2.3 F14,-3.4 F7,-4.6 F2,-4.3 F-3,-2");
  const fm=(...q)=>{if(b.sv){const o=Math.min(1,(b.qf-.12)*4);if(o>0){y.fade(o);y.mu(...q);y.fade(1)}}else if(b.qf>=.4)y.mu(...q)};
  if(back){y.mu("triceps","U3,-2.6|U11,.6 U17,.9|U10,-6.2 U17,-5.5|U23,-1.4",1,2);y.mu("triceps","U6,2.6|U12,5.2 U17,4.6|U12,.8 U17,1|U22.5,1.4",1,2);y.mu("","U17,.2|U21,1.2|U21,-1.2|U26,0",1,0);
    fm("forearm","U20,3.6|F3,4.6 F9,4.2|F3,2 F9,2|F19,1.9",1,1,1);fm("forearm","F0,1|F7,2.2 F13,1.8|F7,-.6 F13,-.4|F21,.3",1,2);fm("forearm","F.5,-.8|F7,-.8 F13,-.6|F7,-4 F13,-3.1|F20.5,-1.4",1,1);
    y.line("U25,1.8 U27.4,1.4 U27.6,-1.2 U25.4,-2")}
  else{y.mu("triceps","U7,-3.6|U13,-2.6 U18,-2.4|U12,-5.4 U18,-4.6|U24,-2.8",1,1);y.mu("biceps","U15,2.6|U19,3.8 U22,3.6|U19,1.4 U22,1.6|U26,2",1,0);y.mu("biceps","U6,.4|U13,4.4 U19,3.4|U12,-3 U19,-2.4|U26,.4",1+bend(b.U,b.F)*.3,3);
    fm("forearm","U21,3|F3,4.4 F9,3.9|F3,1 F9,1.2|F19,1.8",1,1,1);fm("forearm","F1,-1|F7,1 F13,.8|F7,-1.8 F13,-1.2|F21,0",1,1);fm("forearm","F0,-2.2|F7,-1.6 F13,-1.2|F7,-4 F13,-3|F20,-1.2",1,1)}
  return y.out()}
function shank(P,b,m,back){const y=layer(b,m);y.skin("G-6,4 G-3,6 G2,5.8 G10,6.6 G18,5.2 G28,3.2 G37,2.9 G37,-2.9 G28,-3.1 G20,-4.8 G12,-6.8 G5,-5.8 G0,-5.8 G-5,-5.4 G-7,0");
  if(back){y.mu("calves","G1,2|G8,6 G14,5.6|G8,.3 G15,.3|G20,2.6",1,2);y.mu("calves","G1,-2|G8,-.1 G15,-.1|G9,-6.3 G16,-5.4|G21.5,-2.6",1,2);y.mu("calves","G17,0|G23,3.4|G23,-3.4|G31,0",1,2);y.line("G30,1.4 G36,1.2");y.line("G30,-1.4 G36,-1.2")}
  else{y.mu("calves","G3,-4|G9,-2.8 G15,-2.6|G9,-6.5 G15,-5.8|G22,-3.6",1,1);y.mu("","G2,4|G10,6.2 G18,4.6|G10,3.6 G18,2.8|G29,2.2",1,1);y.mu("","G4,1.4|G11,3.5 G20,2.6|G11,0 G20,0|G32,-.8",1,2);y.line("G4,-1 G16,-1.6 G30,-2")}
  const sg=b===P.sides[0]?-1:1,a=b.A,X=(x,v)=>[a[0]+sg*x,a[1]+(v>0?v*(b.sv||1):v)];
  return y.out()+(back?pth(curve([X(-3.8,-4),X(3.8,-4),X(4.6,2),X(5,6),X(-4.4,6),X(-4.4,2)]),"#6d7884",INK,.75)+pth(curve([X(5.2,4.6),X(5.2,7),X(-4.6,7),X(-4.6,4.6)]),"#f6f2ea",INK,.55)+pth(curve([X(0,-4),X(0,4)],1),"none","#434b54",.5)
    :pth(curve([X(-3.6,-4),X(3.6,-4),X(5.4,3),X(8,8.4),X(6,10.8),X(-2,10.8),X(-4.2,8),X(-4,2)]),"#6d7884",INK,.75)+pth(curve([X(8.4,8.6),X(7,11.6),X(-2.6,11.6),X(-4.4,8.6),X(1.6,10.2)]),"#f6f2ea",INK,.55)+pth([-1,1.4,3.8].map(v=>poly([X(-2,v),X(3+v*.3,v+.4)],1)).join(""),"none","#f6f2ea",.7))}
function bodyF(P,m,back){const y=layer(P.sides[1],m),both=(k,s,g,n,o)=>P.sides.forEach(b=>{y.use(b);y.mu(k,s,g,n,o)}),c=P.H[0],V=P.V;
  y.skin(half(P,back?BACK.torso:BACK.front));P.sides.forEach(b=>{y.use(b);y.skin("U-5,0 U-3,4.4 U3,5.6 U8,4 U8,-4 U3,-5 M11,36 M10,42")});
  const D=m.delts||0,ms={...m,fd:m.fdelt||D,sd:m.sdelt||D,rd:m.rdelt||D};y.keys(ms);
  if(back){both("lowback","M1.2,21|M3.4,15 M4,9|M.5,14 M.5,9|M2,2",1,1);both("","M11.8,20|M11.9,14 M11.8,10|M6.4,15 M5.8,10|M9,6",1,2);
    both("lats","M13.6,34.5|M14.9,29 M12.6,20 M8,13|M7,28 M4.4,21 M1.6,14|M1,8",1,4);
    both("upperback","M6,28.4|M10,31.6|M11,28.2|U7,-4.4",1,1);both("upperback","M4.4,33.4|M7.4,38.2 M12,38.6|M6.6,30 M11.6,32.4|U4,-2.6",1,3);
    both("traps","M.5,16|M3.8,25 M6,32|M.4,24 M.4,31|M8.6,38.8",1,2);both(m.upperback?"upperback":"traps","M.4,38.6|M5,40 M9,41|M.4,32.6 M5,35.4|M12,41",1,3);both("traps","M.6,52|M4,49 M6,45.8 M9.4,43.7|M.4,44 M2.6,41.4 M7,40.8|M13.4,42",1,3);
    both("rd","M6.8,40|M10.6,42.4 U0,3.8 U6,3|M10,37 U1,-5 U7,-4.2|U12.6,.2",1,4);both("sd","M11.8,43|U-2,5.2 U5,6|U-1,3.4 U5,2.8|U13,2.2",1,1);
    P.sides.forEach(b=>{y.use(b);y.line("M0,50 M0,10")})}
  else{both("","M4.8,49|M6.8,46.2|M5,44|M12.4,43.2",1,1);both("","M12.6,22|M11.4,14 M11.6,8|M7.4,19 M6.4,12|M6.8,2",1,3);
    for(const[a,b]of[[29,27],[25.6,23.6],[22.2,20.2]])both("","M"+(14-(29-a)*.12)+","+a+"|M11.6,"+(a+.4)+"|M11.4,"+(b-1.2)+"|M8.4,"+(b-.6),1,0);
    P.sides.forEach(b=>{y.use(b);for(const q of["M.5,27.8! M6.2,27.4! M6.4,25 M6,22.8! M.5,22.6!","M.5,22! M6,22.2! M6.2,20 M5.9,17.4! M.5,17.2!","M.5,16.6! M5.9,16.8! M6,14.4 M5.8,12! M.5,11.8!","M.5,11.2! M5.8,11.4! M5.4,5 M2,-2! M.5,-2!"])y.raw(`<path d="${curve(pts(b,q))}" fill="url(#${G}${m.abs?"r":"m"})"/>`)});
    both("chest","U9,-.6|M12,41.4 M6,41.8 M1.6,40|M13,32 M8,28.6 M1.8,29.4|M.6,35",1,5);
    P.sides.forEach(b=>{y.use(b);y.line("M1.4,42.2 M6,43 M12,42.8");y.line("M1.6,42.4 M3,46 M5.2,51")})}
  // neck stays under the head
  const tr=y.out(),h=(x,v)=>[c+x,(P.hy==null?P.H[1]-58:P.hy)-v],B={h};let s="";
  const face=curve(pts(B,"h0,9.5 h5.4,7.6 h7,2.6 h6.6,-2 h4.9,-6.8 h2,-9.2 h-2,-9.2 h-4.9,-6.8 h-6.6,-2 h-7,2.6 h-5.4,7.6"));
  s+=pth(curve(pts(B,"h6.6,1.8 h8.2,2.2 h7.9,-1.4 h6.6,-2.2"))+curve(pts(B,"h-6.6,1.8 h-8.2,2.2 h-7.9,-1.4 h-6.6,-2.2")),"#d9cdbd",INK,.5)+pth(face,INK,INK,1.2)+pth(face,"#dfd4c5");
  s+=(back?pth(curve(pts(B,"h0,10.1 h5.8,8.2 h7.5,2.8 h6.6,-2.6 h5,-5.4! h2.4,-6.2 h-2.4,-6.2 h-5,-5.4! h-6.6,-2.6 h-7.5,2.8 h-5.8,8.2")),"#4b3a2c",INK,.45)+pth(curve(pts(B,"h1,8.6 h3.8,5.6 h4.6,1"),1)+curve(pts(B,"h-1.6,8 h-4,4.4 h-4.4,0"),1),"none","#6b5542",.5)
    :pth(curve(pts(B,"h0,10.1 h5.8,8.2 h7.5,2.8 h6.9,1! h6,4.8! h3,6 h-3,6.2 h-6,4.8! h-6.9,1! h-7.5,2.8 h-5.8,8.2")),"#4b3a2c",INK,.45)
    +[-1,1].map(q=>pth(curve([h(q*1.5,.8),h(q*3,1.7),h(q*4.6,.9),h(q*3,.1)]),"#fff",INK,.3)+circ(h(q*3,.9),.65,INK,INK,0)+pth(curve([h(q*1.3,2.8),h(q*3.2,3.6),h(q*5.2,2.6)],1),"none","#4b3a2c",.85)).join("")
    +pth(curve(pts(B,"h-.9,1.4 h-1,-1.6 h-1.6,-2.8 h0,-3.5 h1.6,-2.8"),1),"none","#8f8271",.5)+pth(curve(pts(B,"h-2.4,-5.4 h0,-5.1 h2.4,-5.4"),1),"none",INK,.55));return P.hf?s+tr:tr+s}
function deltsF(P,m){const y=layer(P.sides[1],m),D=m.delts||0,both=(k,s,g,n)=>P.sides.forEach(b=>{y.use(b);y.mu(k,s,g,n)});y.keys({fd:m.fdelt||D,sd:m.sdelt||D});
    both("fd","M8.6,42.4|M12.6,43.4 U4,2.6|M11.6,38.6 U5,-2.6|U13,.4",1,3);both("sd","M12.6,43.4|U-2,5.2 U5,5.5|U-1,2.6 U5,2.2|U13.4,2",1,2);return y.out()}
function shortsF(P,back,m={}){const d=half(P,"M0,8.4 M6,8.2 M11.8,8.2! M12.6,5 M14.4,-1 M13,-7.4 M0,-8.6");let s=pth(d,INK,INK,1.4)+pth(d,"#454d56");
  if(back){const g=P.sides.map(b=>curve(pts(b,"M1,4! M7,5 M12.4,0 M11,-6.6 M4,-7.4 M.6,-3")));s+=m.glutes?red(g.map(d=>pth(d,`url(#${G}r)`,"#8e1d15",.4)).join("")+pth(P.sides.map(b=>[3,6.5].map(x=>curve(pts(b,`M${x-1.6},3.6 M${x+1},0 M${x+3.4},-5`),1)).join("")).join(""),"none","#a3231a",.4)):g.map(d=>pth(d,"#525b65","#343a41",.45)).join("")}
  else if(m.abd)s+=red(P.sides.map(b=>pth(curve(pts(b,"M8,9.6 M11.6,8.4 M14.4,2 M14.2,-5 M11.6,-3 M9.4,3")),`url(#${G}r)`,"#8e1d15",.4)+pth(curve(pts(b,"M10,8 M12,3 M13,-3"),1),"none","#a3231a",.4)).join("")); // outer hip
  return s+pth(curve([...pts(P.sides[0],"M11.8,6.2 M5,6.2"),...pts(P.sides[1],"M5,6.2 M11.8,6.2")],1),"none","#2c3137",.5)}
// thighs coming toward the viewer, seen over the knee
function thighF(P,b,m){const y=layer(b,m),D=(x,v)=>add(b.K,[b===P.sides[0]?-x:x,-v]);b.k=D;
  y.skin("k-9,9 k-2,11.5 k5,10 k7.6,3 k6.4,-4 k0,-6.4 k-6,-4.6 k-8.6,2");y.mu("quads","k3,10.4|k6.8,6|k2.4,5|k4.4,-.4",1,1);y.mu("quads","k-2,11|k1.6,7|k-3.2,7|k-.4,2.6",1,1);y.mu("quads","k-6,9|k-3.4,5|k-7.4,3|k-4,-1.6",1,1);
  let s=y.out();s+=pth(curve(pts(b,"k-3,0 k0,2.6 k3,0 k0,-3.4")),"#ece4d8",LINE,.45);
  const q=curve(pts(b,"k-10,12 k0,14 k6.6,11 k8.4,5! k2,8.4 k-5,8 k-9.6,4!"));return s+pth(q,"#454d56",INK,.75)}

// ---------- equipment ----------
const GREY="#8b929a",DK="#3b4148",seg=(a,b,w,c)=>pth(poly([a,b],1),"none",c,w,'');
const tube=(a,b,w=4,c="#aeb5bc")=>seg(a,b,w+1.4,INK)+seg(a,b,w,c)+seg(add(a,[-w*.16,-w*.16]),add(b,[-w*.16,-w*.16]),w*.28,"#e8ecef");
const path=(ps,w=4,c="#aeb5bc")=>pth(poly(ps,1),"none",INK,w+1.4,'')+pth(poly(ps,1),"none",c,w,'')+pth(poly(ps.map(p=>add(p,[-w*.16,-w*.16])),1),"none","#e8ecef",w*.28);
const circ=(p,r,f,st=INK,w=.7)=>`<circle cx="${R(p[0]*10)}" cy="${R(p[1]*10)}" r="${R(r*10)}" fill="${f}" stroke="${st}" stroke-width="${R(w*10)}"/>`;
const bolt=p=>circ(p,1,"#e8ecef",INK,.4);
// upholstered pad seen from the side: a -> b is its length, w its thickness (to the left of a -> b), dp its depth
function pad(a,b,w,dp=FAR){const u=unit(a,b),q=w<0?-1:1,W=w*q,n=[u[1]*q,-u[0]*q],o=W/2,A=add(add(a,u,o),n,o),B=add(add(b,u,-o),n,o),j='';let s="";
  if(dp){const d=poly([A,B,add(B,dp),add(A,dp)]);s=pth(d,INK,INK,W+1.5)+pth(d,"#5a636c","#5a636c",W)}
  return s+seg(A,B,W+(dp?.5:1.5),INK)+seg(A,B,W-(dp?.5:0),DK)+seg(add(A,n,-o*.45),add(B,n,-o*.45),.5,"#69727c")}
// weight stack with guide rods and selector pin; lift = how far the picked plates have risen
function stack(x,y,w,n,pin,lift,top){const h=3.6;let s=seg([x+w*.28,top],[x+w*.28,y+n*h],1.1,"#c9ced3")+seg([x+w*.72,top],[x+w*.72,y+n*h],1.1,"#c9ced3")+seg([x+w/2,top],[x+w/2,y-lift],.8,INK);
  const bl=(a,b,o,f)=>{const t=y+a*h-o,z=y+b*h-o;let d="";for(let i=a+1;i<b;i++)d+=poly([[x,y+i*h-o],[x+w,y+i*h-o]],1);return pth(poly([[x,t],[x+w,t],[x+w,z],[x,z]]),f,INK,.7)+pth(d,"none",INK,.8)};s+=bl(pin,n,0,"#474e56")+bl(0,pin,lift,"#59616a");
  const Y=y+(pin-.5)*h-lift-.2;return s+seg([x+w/2,y-lift-1.6],[x+w/2,y-lift],2.4,"#c9ced3")+seg([x+w*.62,Y],[x+w+2.4,Y],1.1,"#e3b23c")+circ([x+w+2.6,Y],1.2,"#e3b23c",INK,.4)}
const wheel=(p,r=4.2)=>circ(p,r,"#cfd4d9")+circ(p,r*.62,"none","#7b838b",.5)+circ(p,1,INK);
const cable=ps=>pth(poly(ps,1),"none",INK,.8);
const disc=(p,r=13)=>circ(p,r,"#3f464d")+circ(p,r*.86,"none","#5b646d",.8)+circ(p,r*.5,"#4d555d","#2b3036",.5)+circ(p,r*.2,"#cfd4d9")+circ(p,r*.08,INK);
const roller=(p,r=4.6,d=FAR)=>seg(p,add(p,d),2*r+1.4,INK)+seg(p,add(p,d),2*r,"#5a636c")+circ(p,r,DK)+circ(p,r*.35,"#aeb5bc",INK,.4);
// dumbbell in profile (axis angle a, in the picture plane) or end-on (axis across the view)
const bell=(p,a)=>{const u=[C(rad(a)),SN(rad(a))];return seg(add(p,u,-7),add(p,u,7),2.6,INK)+seg(add(p,u,-7),add(p,u,7),1.5,"#c9ced3")},
  heads=(p,a)=>{const u=[C(rad(a)),SN(rad(a))],n=[-u[1],u[0]],q=(x,y)=>add(add(p,u,x),n,y);return[-1,1].map(g=>pth(poly([q(g*5.4,-5),q(g*6.6,-6.4),q(g*11.4,-6.4),q(g*12.8,-5),q(g*12.8,5),q(g*11.4,6.4),q(g*6.6,6.4),q(g*5.4,5)]),"#454d55",INK,.8)+seg(q(g*7.6,-5.4),q(g*7.6,5.4),.5,"#6c7680")+seg(q(g*10.4,-5.4),q(g*10.4,5.4),.5,"#6c7680")).join("")},
  hexa=(p,r=6.4)=>pth(poly([0,1,2,3,4,5].map(i=>[p[0]+C(i*1.0472)*r,p[1]+SN(i*1.0472)*r])),"#454d55",INK,.8)+circ(p,r*.5,"#565f68","#2b3036",.5);
// weight tower: frame, stack, top pulley; x = left edge, y = top
const tower=(x,y,lift,fl=150,pin=6)=>path([[x,fl],[x,y],[x+25,y],[x+25,fl]],3.6)+stack(x+3.6,fl-58,17.8,15,pin,lift,y+6)+wheel([x+12.5,y+5],3.6)+tube([x-4,fl],[x+29,fl],4);
const bench=(x0,x1,y)=>pad([x1,y],[x0,y],6)+tube([mix(x0,x1,.45),y+8],[mix(x0,x1,.45),149],5)+tube([x0+2,150],[x1-2,150],4);
const bar=(g,a=-1.2,b=2.2)=>seg(add(g,FAR,a),add(g,FAR,b),3.4,INK)+seg(add(g,FAR,a),add(g,FAR,b),2.2,"#c9ced3");
const onArc=(c,R0,a)=>[c[0]+R0*SN(rad(a)),c[1]-R0*C(rad(a))]; // a clockwise from up
const ground=`<g transform="scale(.1)"><path d="M-200 1520h2400v300H-200z" fill="#e2d9c8"/><path d="M-200 1520h2400" stroke="#b9ad99" stroke-width="7"/></g>`;
const shadow=(x,w,y=153)=>`<ellipse cx="${R(x*10)}" cy="${R(y*10)}" rx="${R(w*10)}" ry="26" fill="#b9ad99" opacity=".6"/>`;

// ---------- exercises ----------
const r45=(a,c)=>[70+.7071*(a+c),116+.7071*(c-a)];
const lever=(c,g,far)=>path([c,add(mp(c,g,.62),unit(c,g).reverse().map((v,i)=>i?-v:v),6),add(g,[-1,-6])],4,far?"#9aa1a9":undefined)+tube(add(g,[-1,-6]),add(g,[1,6]),3,"#4a5158");
const lever2=(P,d)=>path([[73,92],add(mp([73,92],P.gr,.55),unit([73,92],P.gr).reverse().map((v,i)=>i?v:-v),-9),P.gr].map(q=>add(q,d)),3.6,d[0]?"#9aa1a9":undefined);
const DB=P=>Math.atan2(P.F.n[1],P.F.n[0])/Math.PI*180;
const kneel=P=>{const K=P.K,a=add(K,[4,6]),b=add(K,[-34,6]);return pad(a,b,6)+tube([a[0]-2,a[1]+9],[168,a[1]+9],4)+wheel([168,a[1]+9],4)};
// pec deck / rear delt machine: frame, side stack; P.lv = the two swing arms with their handles
function deck(P,k){const V=P.V,c=P.H[0],b=P.p.az!=null&&P.back,z=30,y=V(0,84,z)[1];
  const W=P.W3,E=P.E3,t=4.8/L.fa,D=W.map((v,i)=>v+(v-E[i])*t);
  P.lv=[-1,1].map(q=>{const pv=V(q*8,77,b?16:4),x=q*D[0],a=V(x,77,D[2]*.8),g=V(x,D[1]+9,D[2]),e=V(x,D[1]-9,D[2]);return tube(pv,a,3.4)+wheel(pv,4.4)+path([a,g],3)+tube(g,e,2.4,"#4a5158")}).join("");
  return shadow(100,75)+stack(169,88,17,16,7,k*14,26)+path([V(0,-49,z),V(0,84,z)],6)+path([[c,148],[190,148]],4.4,"#9aa1a9")+path([V(0,84,z),[184,y],[190,y+6],[190,149]],4.4)+path([[165,149],[165,y+2]],3.6)+wheel([177.5,y+6],4)+wheel(V(6,79,z),4)}
const EX={
  legpress:{m:{quads:1,glutes:1,hams:.5},vw:[1.13,-2,-20.5],A:{a:43},B:{a:66.5},
    pose:p=>({hip:[70,116],t:-52,nk:14,foot:r45(p.a,-5),ft:-135,gr:[78,126],hd:15}),
    bk:(P,p)=>{const a=p.a+6.9,q=(x,c)=>r45(a+x,c),F=o=>add(o,FAR);
      return shadow(95,80)+path([F(r45(-14,17)),F(r45(113,17))],3.6,"#9aa1a9")+path([[52,150],[170,150]],4)+tube(F([165,150]),F(r45(108,17)),4,"#9aa1a9")
      +pad(P.T(-9.6,4),P.T(-10.6,52),5.5)+tube([30,150],P.T(-15.6,30),3.6)+tube([24,150],[58,150],4)
      +tube(F(q(16,17)),F(q(1,-12)),3,"#9aa1a9")+pth(poly([q(0,-25),q(0,13),F(q(0,13)),F(q(0,-25))]),"#59616a",INK,.8)},
    fr:(P,p)=>{const a=p.a+6.9,q=(x,c)=>r45(a+x,c);
      return tube([58,150],[62,134],4)+pad(add(P.H,[17,8]),add(P.H,[-9,14]),5)+tube([75,132],grip(P),2.6)+body(()=>hand(P))
      +path([r45(-14,17),r45(113,17)],4)+tube([165,150],r45(108,17),4.4)+tube([58,150],r45(-10,17),4)
      +tube(q(2,-23),q(2,14),3.6)+tube(q(2,-8),q(24,15),3)+tube(q(2,14),q(26,14),3.4)+wheel(q(5,17),3)+wheel(q(23,17),3)+disc(q(16,3),12.5)+bolt(r45(-4,17))+bolt([165,147])}},
  reardelt:{view:"back",m:{rdelt:1,upperback:1,traps:.5},A:{hip:[80,105],az:74,el:14},B:{hip:[80,105],az:3,el:6},
    bk:(P,p,k)=>deck(P,k)+pad(P.V(-9,18,12),P.V(-9,50,12),-18,null)+P.lv,
    fr:P=>pad(P.V(14,-5),P.V(-14,-5),7,[0,-2])+tube(P.V(0,-15),P.V(0,-46),6)+tube(P.V(-20,-48),P.V(20,-48),4.4)},
  fly:{view:"front",m:{chest:1,fdelt:.5},A:{hip:[80,105],az:3,el:14},B:{hip:[80,105],az:81,el:30},
    bk:(P,p,k)=>deck(P,k)+tube(P.V(0,-12),P.V(0,-48),6)+tube(P.V(-18,-49),P.V(18,-49),4.4)+pad(P.V(-11,2),P.V(-11,56),-22,[0,-2])+pad(P.V(-14,-8),P.V(14,-8),-6,null)+(k<.5?P.lv:""),
    ar:(P,p,k)=>k<.5?"":P.lv},
  lateral:{view:"front",m:{sdelt:1,fdelt:.5,traps:.5},A:{hip:[84,105],abd:14},B:{hip:[84,105],abd:86,up:2},
    bk:(P,p,k)=>{const V=P.V,c=P.H[0];return shadow(104,86)+tower(162,34,k*13)+tube([c-34,150],[164,150],4.4)+tube([c,150],V(0,71),5.4)+path([V(-24,43,10),V(-24,52,10),V(24,52,10),V(24,43,10)],4.4)+path([V(0,71),[164,V(0,71)[1]]],3.6)
      +pad(V(-11,2),V(-11,57),-22,[0,-2])+pad(V(-14,-8),V(14,-8),-6,null)+P.sides.map((b,i)=>tube(V(i?24:-24,43,10),V(i?16:-16,42),3.4)+wheel(V(i?18:-18,43),5.4)+path([V(i?18:-18,43),b.U(6,10),b.U(24,10)],3.2)).join("")},
    ar:P=>P.sides.map((b,i)=>pad(b.U(15,7),b.U(30,7),i?6:-6,null)+tube(add(b.W,[-6,4]),add(b.W,[6,4]),2.6,"#4a5158")).join("")},
  inclinemach:{m:{chest:1,fdelt:.5,triceps:.5},A:{a:0,us:.8},B:{a:1,us:1},
    pose:p=>{const c=[38,26],g=onArc(c,52.4,mix(145,108,p.a));return{hip:[72,111],t:-30,nk:16,sp:[mix(-1.5,1.5,p.a),41],gr:g,us:p.us,foot:[108,145.5],hd:-12}},
    bk:(P,p,k)=>shadow(78,70)+tower(4,20,k*13)+tube([22,150],[112,150],4)+tube([42,150],[42,26],5)+path([[16.5,22],[42,22]],3.4)+tube([42,108],P.T(-15,20),3.4)+wheel([38,26],5)+lever([38,26],add(P.gr,FAR),1)
      +pad(P.T(-10.5,3),P.T(-11,53),5.5)+bench(58,90,121),
    md:P=>lever([38,26],P.gr)},
  pulldown:{m:{lats:1,biceps:.5,upperback:.5,rdelt:.5},A:{gr:[86,23],t:-8,sp:[0,44],us:1},B:{gr:[90,70],t:-18,sp:[-2,40],us:.8},
    pose:(p,k)=>({...p,gr:[p.gr[0]+5*SN(k*3.1416),p.gr[1]],hip:[76,111],nk:-p.t*.4,foot:[106,145.5]}),
    bk:(P,p,k)=>shadow(105,78)+tower(148,12,k*14)+path([[160,8],[93,8]],4.4)+tube([62,150],[150,150],4)+bench(56,90,121)+wheel([93,11],4)+cable([[97,12],[160,14]]),
    md:P=>{const g=add(P.gr,FAR,.5);return cable([[93,15],add(g,[0,-4])])+pth(poly([add(g,[-2.4,0]),add(g,[0,-5]),add(g,[2.4,0])]),"none",INK,.9)+bar(P.gr,-2.4,3.4)},
    fr:P=>tube([122,149],[122,98],4)+tube([122,99],[102,99],3.2)+roller([102,98],5)},
  cablerow:{m:{lats:1,upperback:1,biceps:.5,rdelt:.5},A:{gr:[112,96],t:14,b:8,sp:[2,40]},B:{gr:[76,103],t:-5,b:0,sp:[-2.5,40.5]},
    pose:p=>({...p,hip:[54,121],foot:[115,125],ft:-72,nk:-p.t*.6}),
    bk:(P,p,k)=>shadow(100,86)+tower(158,28,k*13)+tube([22,150],[160,150],4)+pad([76,131],[30,131],6)+tube([40,139],[40,149],4.4)+tube([70,139],[70,149],4.4)+tube([150,150],[150,92],4.4)+wheel([150,96],4.4)+pad([119,136],[127.6,109],-3.2,[7,-5])+tube([129,130],[138,150],3.6),
    md:P=>{const g=P.gr;return cable([[146,96],add(g,[9,0])])+pth(poly([add(g,[9,0]),add(g,[1,-5]),add(g,[1,5])]),"none",INK,2.6)+pth(poly([add(g,[9,0]),add(g,[1,-5]),add(g,[1,5])]),"none","#c9ced3",1.4)+bolt(add(g,[9,0]))}},
  hammer:{m:{biceps:1,forearm:1},A:{ua:-3,fa:7},B:{ua:7,fa:142},
    pose:p=>({...p,hip:[96,76],t:0,foot:[96,145.5],hd:0}),bk:(P,p)=>shadow(100,30)+bell(add(P.gr,FAR),DB(P))+heads(add(P.gr,FAR),DB(P)),
    md:P=>bell(P.gr,DB(P)),fr:P=>heads(P.gr,DB(P))},
  legcurl:{m:{hams:1,calves:.5},A:{sh:82},B:{sh:-24},
    pose:p=>({hip:[74,101],t:-17,nk:8,th:93,sh:p.sh,ft:mix(-8,-14,0)-p.sh*.75-8,gr:[93,88]}),
    bk:(P,p,k)=>shadow(85,74)+tower(6,34,k*14)+tube([20,150],[122,150],4)+tube([112,150],add(P.K,FAR),4.4)+tube([44,150],[52,104],4)+pad(P.T(-10.5,2),P.T(-11,50),5.5)+bench(58,94,111)+roller(P.G(27,-8),4.8),
    md:P=>tube(P.K,P.G(27,-8),3.4)+roller(P.G(27,-8),4.8)+wheel(P.K,5)+tube(add(P.K,[2,0]),[104,86],3)+roller(P.Q(27,12.2),4.6)+bar(P.gr,-.6,1.6)},
  legext:{m:{quads:1},A:{sh:-12},B:{sh:84},
    pose:p=>({hip:[74,101],t:-15,nk:6,th:93,sh:p.sh,ft:-p.sh*.9-4,gr:[80,112],hd:10}),
    bk:(P,p,k)=>shadow(85,74)+tower(6,34,k*14)+tube([20,150],[122,150],4)+tube([104,150],add(P.K,FAR),4.4)+tube([44,150],[52,104],4)+pad(P.T(-10.5,2),P.T(-11,50),5.5)+bench(58,97,111),
    md:P=>tube(P.K,P.G(28,7.6),3.4)+roller(P.G(28,7.6),4.8)+wheel(P.K,5)+tube([80,117],P.gr,2.6)},
  calfseat:{m:{calves:1},A:{ft:-20},B:{ft:28},
    pose:p=>{const a=rad(p.ft),b=[118,138];return{hip:[74,103],t:3,foot:[b[0]-C(a)*11+SN(a)*5.2,b[1]-SN(a)*11-C(a)*5.2],ft:p.ft,cf:p.ft>0?p.ft/140:0,gr:null}},
    fix:P=>{P.p.gr=add(P.K,[-1,-17])},
    bk:(P,p)=>shadow(105,70)+tube([44,150],[170,150],4)+bench(56,92,113)+tube(add([156,150],FAR),add([156,108],FAR),4)+pth(poly([[111,140.4],[133,140.4],add([133,140.4],FAR),add([111,140.4],FAR)]),"#5a636c",INK,.8)+tube([113,141.8],[131,141.8],3.4)+tube([126,143],[126,150],4),
    md:P=>{const c=[156,108],a=add(P.K,[-2,-11]);return tube(a,add(a,[2,-9]),2.8)+path([c,[138,a[1]-5],a],4)+pad(add(P.K,[-9,-8.4]),add(P.K,[6,-8.4]),5.4)+bar(P.gr,-.4,1.6)},
    fr:P=>{const a=add(P.K,[-2,-11]);return tube([156,150],[156,108],4.4)+disc([139,a[1]-5],12.5)+wheel([156,108],4.4)}},
  inclinedb:{m:{chest:1,fdelt:.5,triceps:.5},A:{gr:[57,78],us:.72},B:{gr:[52,37],us:1},
    pose:p=>({...p,hip:[84,113],t:-53,nk:12,foot:[121,145.5]}),
    bk:P=>shadow(82,62)+tube([30,150],[112,150],4)+tube([46,150],[84,122],4)+tube([60,140],P.T(-15.6,32),4)+pad(P.T(-10.5,4),P.T(-11,56),5.5)+bench(72,102,123)+hexa(add(P.gr,FAR,2)),
    md:P=>hexa(add(P.gr,FAR,.9),6)+bar(P.gr,-.4,1),fr:P=>hexa(add(P.gr,FAR,-.75))},
  pullup:{m:{lats:1,biceps:.5,upperback:.5,rdelt:.5},vw:[.85,0,0],A:{y:112,sp:[0,44.5],us:1,t:2},B:{y:78,sp:[-1,40],us:.84,t:-8},
    pose:(p,k)=>({...p,hip:[96-4*SN(k*3.1416),p.y],th:6,sh:-86,ft:140,gr:[110,26],nk:-p.t}),
    bk:(P,p,k)=>shadow(130,85,178)+tower(176,9,14-k*14,176)+tube([70,176],[176,176],4.4)+path([[188,6],[119,6],[115,22]],4.4,"#9aa1a9")+path([add([168,176],FAR),add([168,10],FAR)],4.4,"#9aa1a9")+kneel(P),
    md:P=>path([[168,176],[168,9],[114,9],P.gr],4.4)+bar(P.gr,-2,3.4),fr:()=>pth(poly([[128,164],[150,164],[150,176],[128,176]]),"#9aa1a9",INK,.8)+pth(poly([[128,164],[150,164],[154,161],[132,161]]),DK,INK,.8)},
  preacher:{m:{biceps:1,forearm:.5},A:{fa:62},B:{fa:152},
    pose:p=>({hip:[66,111],t:16,b:8,ua:50,fa:p.fa,sp:[2,40],foot:[96,145.5],nk:-8}),
    bk:(P,p,k)=>shadow(100,78)+tower(150,40,k*13)+tube([44,150],[152,150],4)+path([[110,122],[150,122]],3.4)+bench(48,82,121)+tube([112,150],add(P.U(22,-13),[2,0]),5)+pad(add(P.U(3,-6.4),FAR,.4),add(P.U(31,-6.4),FAR,.4),-6,FAR)+tube(add(P.E,FAR),add(P.gr,FAR),3),
    md:P=>pad(P.U(3,-5.6),P.U(31,-5.6),-6,null)+tube(P.E,P.F(24,-4),3)+tube(P.F(24,-4),P.gr,2.6)+bar(P.gr,-.8,1.8)+wheel(P.E,4.6)+bolt(P.E)},
  pushdown:{m:{triceps:1},A:{fa:114},B:{fa:8},
    pose:p=>({...p,hip:[84,76.4],t:9,ua:-3,foot:[86,145.5],nk:-4}),
    bk:(P,p,k)=>shadow(118,64)+tower(150,12,k*15)+path([[162,8],[120,8]],4.4)+wheel([120,11],4)+cable([[124,12],[162,14]]),
    md:P=>{const g=add(P.gr,FAR,.5);return cable([[118,15],add(g,[0,-5])])+pth(poly([add(g,[-2,0]),add(g,[0,-5]),add(g,[2,0])]),"none",INK,1)+bar(P.gr,-.9,1.9)}},
  goblet:{m:{quads:1,glutes:1,hams:.5},A:{hip:[92,77.8],t:1},B:{hip:[71,113],t:33,b:-4},
    pose:p=>({...p,foot:[94,145.5],gl:1,nk:-p.t*.6}),fix:P=>{P.p.gr=P.T(14.5,33.5)},
    bk:P=>shadow(98,34),md:P=>{const g=add(P.gr,[2.4,6]);return bell(g,90)+heads(g,90)}},
  dbrdl:{m:{hams:1,glutes:1,lowback:.5},A:{hip:[96,77.6],t:1,x:9},B:{hip:[76,83],t:70,b:4,x:-8},
    pose:p=>({...p,foot:[97,145.5],nk:-p.t*.35}),fix:P=>{P.p.gr=add(P.S,[P.p.x,50.9])},
    bk:P=>shadow(100,34)+hexa(add(P.gr,FAR,2)),md:P=>hexa(add(P.gr,FAR,.9),6)+bar(P.gr,-.4,1),fr:P=>hexa(add(P.gr,FAR,-.75))},
  abcrunch:{m:{abs:1,obliques:.5},A:{t:-10,b:0,a:16},B:{t:8,b:52,a:62},
    pose:p=>({...p,hip:[80,109],gr:onArc([73,92],52,p.a),nk:p.b*.25,foot:[110,143],ft:-6}),
    bk:(P,p,k)=>shadow(85,72)+tower(6,30,k*13)+tube([18,150],[134,150],4)+tube([54,150],[54,62],5)+pad([69,112],[62,72],6)+bench(62,98,119)+tube([126,150],[120,132],4)+roller([118.4,131],4.4)+lever2(P,FAR),
    md:P=>lever2(P,[0,0])+bar(P.gr,-.6,1.4),fr:P=>wheel([73,92],5)}
};

// ---------- second view: the side pose turned toward the viewer (or away from the viewer) ----------
// o: c = middle line, vz = how far the camera looks down, x0 = side x that keeps its height,
// ex / wx / kx / ax = how far elbow, wrist, knee and ankle sit from the middle ([start, end] when that changes)
function turn(P,o,k){const f=o.back?-1:1,c=o.c||100,at=a=>a.length?mix(a[0],a[1],k):a,V=(X,q)=>[c+X,q[1]+f*o.vz*(q[0]-o.x0)],
  H=V(0,P.H),dy=H[1]-9-V(0,P.T(0,9))[1],sh=V(0,P.S)[1]-V(0,P.T(0,L.t))[1],cl=v=>Math.max(0,Math.min(1,v)),
  M=(x,y)=>y<=9?[c+x,H[1]-y]:add(V(x,P.T(0,y)),[0,dy+sh*cl((x-9)/5)*cl((y-20)/15)]), // the pelvis always faces the viewer
  S=M(14.2,40.6),E=V(at(o.ex),P.E),W=V(at(o.wx),P.W),K=V(at(o.kx),P.K),A=V(at(o.ax),P.A),Hp=[c+7.2,H[1]+1],
  up=g=>{if(g.u[1]>=0)return g;const q=(a,b)=>g(a,-b);q.u=g.u;q.n=[-g.n[0],-g.n[1]];return q}, // keep "outside" outside when a bone points up
  ft=rad(P.p.ft||0),X=(a,b)=>[P.A[0]+C(ft)*a-SN(ft)*b,P.A[1]+SN(ft)*a+C(ft)*b],fv=(w,a,b)=>V(at(o.ax)+w,X(a,b)),so=-SN(ft)*f,
  r={q:len(S,E)/L.ua,qf:len(E,W)/L.fa,qt:len(Hp,K)/L.th,M,U:frm(S,E,L.ua),F:frm(E,W,L.fa),Q:up(frm(Hp,K,L.th)),G:up(frm(K,A,L.sh)),S,E,W,K,A,
    sv:o.back?1:cl((fv(0,16,5)[1]-A[1])/10.8*.9+.1)*.75+.25,k:(x,y)=>[K[0]+x,K[1]-y],under:P.K[1]<P.H[1]-6};
  r.sole=so>.1?["h1","h2","b1","t1","t2","t3","b2"].map((_,i)=>fv(...[[-3.6,-5,6],[3.8,-5,6],[6.6,9,6],[6,14,5],[2,17,4],[-2.4,14,5],[-4.6,8,6]][i])):0;
  const hd=head(P).h(0,0);return{H,V,M,back:o.back,hy:V(0,hd)[1]+dy,hf:o.back&&P.ht>35,near:f*(P.A[0]-P.K[0])>6,P,sides:[mirror(c,r),r]}}
// whole thigh from the front or from behind, with the leg of the shorts
function thighT(P,b,m){const bk=P.back,y=layer(b,m),e=mix(5.6,7,Math.max(0,1-b.qt));
  y.skin("Q-4,8 Q5,9.6 Q15,9.2 Q26,7.2 Q34,5.8 Q37,0 Q34,-5.6 Q26,-6.6 Q15,-8 Q5,-7.8 Q-4,-6");y.skin(curve([[-e,0],[-e*.7,e*.8],[0,e],[e*.7,e*.8],[e,0],[e*.8,-e*.8],[0,-e],[-e*.8,-e*.8]].map(v=>b.k(...v))));
  if(bk||b.under){y.mu(bk?"":"glutes","Q-2,7|Q7,9.2 Q14,8|Q4,0 Q10,-1|Q17,3",1,2);y.mu("","Q1,-5|Q9,-3.4 Q16,-3.6|Q9,-7.6 Q16,-7.4|Q26,-5.6",1,1);
    y.mu("hams","Q6,1.6|Q14,7.8 Q24,6.8|Q14,1.4 Q24,1.8|Q35.5,5",1,3);y.mu("hams","Q6,.6|Q14,.8 Q24,.6|Q14,-6.2 Q24,-5.8|Q36,-4.4",1,3);if(b.under)y.mu("quads","Q8,8.6|Q16,9.6 Q25,8.4|Q16,6.8 Q25,6|Q33,5.6",1,1)}
  else{m.add?y.mu("add","Q-1,-2|Q8,.4 Q17,-.8|Q8,-8 Q17,-7|Q31,-4.6",1,3):y.mu("","Q1,-2|Q9,-1 Q14,-1.6|Q9,-7.6 Q15,-7|Q24,-5",1,2);if(m.hams&&foc&&!m.quads)y.mu("hams","Q6,0|Q14,7.6 Q25,6|Q14,-6.6 Q25,-5.4|Q34,0",1,5);
    y.mu("quads","Q5,6.2|Q14,9.2 Q23,8.2|Q14,3.8 Q23,3.6|Q32,4.4",1,3);y.mu("quads","Q15,-3|Q23,-.2 Q29,.2|Q22,-6.6 Q30,-6.6|Q35,-2.6",1,2);y.mu("quads","Q3,2.4|Q12,5.2 Q22,4.4|Q12,-1.6 Q22,-.6|Q31.5,1.4",1,3)}
  let s=y.out();if(!bk&&!b.under)s+=pth(curve(pts(b,"k-3,0 k-2.2,2.8 k0,3.6 k2.2,2.8 k3,0 k0,-3.6")),"#ece4d8",LINE,.45);
  return s+pth(curve(pts(b,"Q-6,9 Q4,11 Q13,10.4! Q14.6,0 Q13,-9! Q4,-8.8 Q-6,-5")),"#454d56",INK,.75)}
const sole=(P,b)=>b.sole?pth(curve(b.sole),"#6d7884",INK,.75)+pth(curve(b.sole.map(q=>mp(q,mp(b.sole[0],b.sole[4],.5),.26))),"#cfc9c0","#434b54",.4):"";
const legT=(P,m)=>P.sides.map(b=>{const g=shank(P,b,m,P.back),t=thighT(P,b,m);return(P.near?t+g:g+t)+sole(P,b)}).join("");
// machine parts seen from the front; P.V(X, [side x, side y]) puts a point of the side drawing at X from the middle
const roll=(P,X,q,w=8)=>{const a=P.V(-X,q),b=P.V(X,q);return seg(a,b,w+1.4,INK)+seg(a,b,w,DK)+seg(add(a,[0,-w*.22]),add(b,[0,-w*.22]),w*.2,"#69727c")};
const rest=(P,h=56,w=11)=>pad(P.M(-w,2),P.M(-w,h),-2*w,[0,-2]);
const seat=(P,q,y=149)=>{const a=P.V(0,q);return tube([a[0],a[1]+3],[a[0],y],5)+pad(add(a,[-14,0]),add(a,[14,0]),-6,[0,-2])};
const rail=(P,X,q,w,c)=>tube(P.V(-X,q),P.V(X,q),w,c);
const both=f=>f(-1)+f(1);
const edge=(p,r=12.5,w=2.4)=>pth(poly([[p[0]-w,p[1]-r],[p[0]+w,p[1]-r],[p[0]+w,p[1]+r],[p[0]-w,p[1]+r]]),"#3f464d",INK,.8)+seg([p[0],p[1]-r+1.5],[p[0],p[1]+r-1.5],.6,"#6c7680");
// dumbbell whose axis points at the viewer: two end faces, n = side direction of the axis
const bellT=(P,X,g,n,front)=>{const a=P.V(X,add(g,n,-9)),b=P.V(X,add(g,n,9));return front?hexa(b,6.4):hexa(a,5.8)+seg(a,b,3,INK)+seg(a,b,1.8,"#c9ced3")};
const ALT={
  legpress:{full:1,vz:.3,x0:96,ex:22,wx:[25,25],kx:[15,12],ax:11,
    bk:(P,p)=>shadow(100,60)+rest(P,56,12)+tube([84,150],[116,150],4)+both(q=>tube(P.V(q*31,r45(-14,17)),P.V(q*31,r45(100,17)),4,"#9aa1a9"))+rail(P,31,r45(-6,17),3.4)+pad(P.V(-13,[68,127]),P.V(13,[68,127]),-5,null),
    ar:P=>both(q=>tube(P.V(q*25,add(P.P.p.gr,[0,9])),P.V(q*25,add(P.P.p.gr,[0,-4])),2.6)),
    fr:(P,p)=>{const a=p.a+6.9,g=(x,c)=>r45(a+x,c),V=P.V,d=poly([V(-25,g(0,-25)),V(25,g(0,-25)),V(25,g(0,13)),V(-25,g(0,13))]);
      return(foc?`<g opacity=".55">${pth(d,"#8b929a",INK,.9)}</g>`:pth(d,"#8b929a",INK,.9,' fill-opacity=".35"'))+both(q=>tube(V(q*31,r45(104,17)),[100+q*31,150],4.4))+rail(P,31,r45(104,17),4.4)+rail(P,38,g(16,3),3.2)+both(q=>edge(V(q*39,g(16,3)))+edge(V(q*34,g(16,3)),10.5))+tube([62,150],[138,150],4)}},
  inclinemach:{c:80,vz:.26,x0:108,ex:[27,23],wx:[21,15],kx:13,ax:14,
    bk:(P,p,k)=>shadow(104,84)+tower(160,24,k*13)+path([[80,14],[172,14],[172,24]],3.6)+tube([46,150],[164,150],4.4)+tube([80,150],[80,12],5)+rest(P)+seat(P,[92,121])+rail(P,24,[38,26],4.4)+both(q=>wheel(P.V(q*24,[38,26]),4.4)),
    ar:(P,p,k)=>both(q=>{const g=P.V(q*mix(21,15,k),p.gr||P.P.p.gr);return path([P.V(q*24,[38,26]),add(g,[q*7,-15]),add(g,[q*6,-3])],3.8)+tube(add(g,[q*8,0]),add(g,[-q*7,0]),3,"#4a5158")})},
  pulldown:{back:1,vz:.16,x0:92,ex:[25,27],wx:[30,27],kx:12,ax:12,
    bk:(P,p,k)=>{const g=P.V(0,P.P.p.gr),e=x=>mix(30,27,k)+x;return shadow(100,52)+tower(87.5,10,k*14)+tube([74,150],[126,150],4)+roll(P,17,[102,98],8)+cable([[100,16],add(g,[0,-4])])+path([add(g,[-e(8),5]),add(g,[-e(1),0]),add(g,[e(1),0]),add(g,[e(8),5])],2.6,"#c9ced3")+bolt(add(g,[0,-3]))},
    fr:P=>seat(P,[72,121])+tube([80,150],[120,150],4)},
  cablerow:{back:1,vz:.16,x0:54,ex:[16,27],wx:[5,8],kx:13,ax:10,
    bk:(P,p,k)=>shadow(100,50)+tower(87.5,20,k*13)+both(q=>pad(P.V(q*10,[121,134]),P.V(q*10,[127,108]),-11,null))+tube([84,150],[116,150],4)+cable([P.V(0,[150,96]),P.V(0,P.P.p.gr)]),
    fr:P=>seat(P,[50,130])+tube([84,150],[116,150],4)},
  hammer:{vz:.12,x0:96,ex:17.5,wx:[19,17],kx:8.8,ax:9.6,
    bk:()=>shadow(100,32),ar:(P,p,k)=>both(q=>bellT(P,q*mix(19,18,k),grip(P.P),P.P.F.n)),fr:(P,p,k)=>both(q=>bellT(P,q*mix(19,18,k),grip(P.P),P.P.F.n,1))},
  legcurl:{c:80,vz:.42,x0:104,ex:19,wx:17,kx:11,ax:10.5,
    bk:(P,p,k)=>shadow(104,84)+tower(160,34,k*14)+tube([46,150],[164,150],4.4)+rest(P)+seat(P,[84,111])+both(q=>tube(P.V(q*21,[96,114]),[80+q*21,150],4)),
    ar:P=>roll(P,17,P.P.Q(27,12.2),8)+both(q=>wheel(P.V(q*21,P.P.K),4.6)+tube(P.V(q*21,P.P.K),P.V(q*21,P.P.G(27,-8)),3.4))+roll(P,20,P.P.G(27,-8),8)+both(q=>tube(P.V(q*17,[93,92]),P.V(q*17,[93,84]),2.8))},
  legext:{c:80,vz:.42,x0:104,ex:21,wx:20,kx:11,ax:10.5,
    bk:(P,p,k)=>shadow(104,84)+tower(160,34,k*14)+tube([46,150],[164,150],4.4)+rest(P)+seat(P,[86,111])+both(q=>tube(P.V(q*22,[96,114]),[80+q*22,150],4)+tube(P.V(q*20,[80,119]),P.V(q*20,[80,108]),2.8)),
    ar:P=>both(q=>wheel(P.V(q*22,P.P.K),4.6)+tube(P.V(q*22,P.P.K),P.V(q*22,P.P.G(28,7.6)),3.4))+roll(P,21,P.P.G(28,7.6),8)},
  calfseat:{back:1,vz:.12,x0:100,ex:19,wx:12,kx:11.5,ax:10.5,
    bk:(P,p)=>{const a=add(P.P.K,[-2,-11]);return shadow(100,52)+tube([100,150],P.V(0,[156,108]),4.6)+rail(P,30,[139,a[1]-5],3.2)+both(q=>edge(P.V(q*31,[139,a[1]-5]))+edge(P.V(q*26,[139,a[1]-5]),10))+roll(P,17,add(P.P.K,[-1,-9]),6)+rail(P,20,[120,142],4)+both(q=>tube(P.V(q*20,[120,142]),[100+q*20,150],3.6))+tube([76,150],[124,150],4)},
    fr:P=>seat(P,[68,113])},
  inclinedb:{vz:.3,x0:121,ex:[29,21],wx:[25,15],kx:14,ax:16,
    bk:P=>shadow(100,46)+tube([78,150],[122,150],4)+rest(P)+seat(P,[92,124]),
    ar:(P,p,k)=>both(q=>{const g=P.V(q*mix(25,15,k),P.P.p.gr);return bell(g,0)+heads(g,0)})},
  pullup:{back:1,c:118,vz:.14,x0:100,ex:[24,27],wx:[24,24],kx:9.5,ax:8.5,
    bk:(P,p,k)=>shadow(118,62,178)+tower(105.5,24,14-k*14,176)+path([[84,176],[84,9],[152,9],[152,176]],4.4)+tube([78,176],[158,176],4.4)+both(q=>path([P.V(q*24,[166,12]),P.V(q*24,P.P.p.gr),P.V(q*30,add(P.P.p.gr,[0,3]))],3)),
    fr:P=>{const a=P.V(0,add(P.P.K,[-12,7]));return pad(add(a,[-17,0]),add(a,[17,0]),-5.5,[0,-2])+tube(add(a,[17,3]),[150,a[1]+3],3.6)+wheel([152,a[1]+3],3.8)}},
  preacher:{c:80,vz:.3,x0:100,ex:13,wx:[13,12],kx:17,ax:17,
    bk:(P,p,k)=>shadow(104,84)+tower(160,40,k*13)+tube([50,150],[164,150],4.4)+seat(P,[66,121]),
    md:P=>{const V=P.V,U=P.P.U,a=U(1,-6),b=U(31,-6),d=poly([V(-22,a),V(22,a),V(22,b),V(-22,b)]);return tube(add(V(0,b),[0,2]),[80,150],5)+pth(d,DK,INK,1)+pth(poly([add(V(-20,a),[0,2]),add(V(20,a),[0,2])],1),"none","#69727c",.6)},
    ar:(P,p,k)=>both(q=>wheel(P.V(q*24,P.P.E),4.4)+path([P.V(q*24,P.P.E),P.V(q*24,P.P.F(22,-2)),P.V(q*17,P.P.p.gr||grip(P.P))],3.2))+rail(P,18,grip(P.P),2.6,"#4a5158")},
  pushdown:{back:1,vz:.12,x0:86,ex:17.5,wx:[10,12],kx:8.8,ax:9.6,
    bk:(P,p,k)=>{const g=P.V(0,grip(P.P));return shadow(100,50)+tower(87.5,8,k*15)+tube([76,150],[124,150],4)+cable([[100,14],add(g,[0,-4])])+tube(add(g,[-18,0]),add(g,[18,0]),2.6,"#c9ced3")}},
  goblet:{vz:.16,x0:94,ex:[15,13],wx:4.6,kx:[9.5,19],ax:13.5,
    bk:()=>shadow(100,36),ar:P=>{const g=P.V(0,add(P.P.p.gr,[2.4,6]));return bell(g,90)+heads(g,90)}},
  dbrdl:{back:1,vz:.16,x0:97,ex:[17.5,16],wx:[18,14],kx:8.8,ax:9.4,
    bk:(P,p,k)=>shadow(100,36)+both(q=>{const g=P.V(q*mix(18,14,k),P.P.p.gr);return bell(g,0)+heads(g,0)})},
  abcrunch:{c:80,vz:.26,x0:110,ex:[17,19],wx:11,kx:11,ax:10,
    bk:(P,p,k)=>shadow(104,84)+tower(160,30,k*13)+tube([46,150],[164,150],4.4)+tube([80,150],P.V(0,[54,62]),5)+pad(P.V(-11,[69,112]),P.V(-11,[62,66]),-22,[0,-2])+seat(P,[92,119])+rail(P,21,[68,92],3.6),
    ar:P=>both(q=>{const a=P.V(q*21,[73,92]),g=P.V(q*11,P.P.p.gr);return path([a,add(mp(a,g,.6),[q*7,0]),add(g,[q*5,0])],3.4)+tube(add(g,[q*6,0]),add(g,[-q*4,0]),2.8,"#4a5158")+wheel(a,4.6)}),
    fr:P=>roll(P,16,[119,131],7)},
  // the three machines whose first view is from the front or back: side view
  fly:{m:{chest:1,fdelt:.5},A:{az:4,el:14},B:{az:82,el:26},
    pose:p=>({...p,hip:[84,105],t:-4,foot:[117,145.5],EW:swing(p)}),
    bk:(P,p,k)=>shadow(92,78)+tower(8,26,k*14)+tube([22,150],[134,150],4.4)+tube([56,150],[56,16],5)+path([[20,18],[92,18]],4.4)+tube([56,96],P.T(-15,20),3.4)+pad(P.T(-10.5,2),P.T(-11,54),5.5)+bench(70,102,115)+arc(P,1),
    md:()=>"",fr:P=>arc(P)},
  reardelt:{m:{rdelt:1,upperback:1,traps:.5},A:{az:76,el:14},B:{az:2,el:6},
    pose:p=>({...p,hip:[80,105],t:3,foot:[108,145.5],EW:swing(p)}),
    bk:(P,p,k)=>shadow(108,78)+tower(156,26,k*14)+tube([44,150],[166,150],4.4)+tube([126,150],[126,16],5)+path([[86,18],[168,18]],4.4)+tube([126,84],P.T(14,30),3.4)+pad(P.T(12.6,48),P.T(12.6,14),5.5)+bench(62,96,115)+arc(P,1),
    fr:P=>arc(P)},
  lateral:{m:{sdelt:1,fdelt:.5,traps:.5},A:{abd:14},B:{abd:86,up:2},
    pose:p=>{const a=rad(p.abd);return{hip:[84,105],t:-3,foot:[117,145.5],sp:[0,L.t+(p.up||0)],EW:[[1,C(a)*L.ua,SN(a)*L.ua],[L.fa,C(a)*L.ua-1,SN(a)*L.ua-1.5]]}},
    bk:(P,p,k)=>shadow(92,78)+tower(8,34,k*13)+tube([22,150],[134,150],4.4)+tube([56,150],[56,38],5)+path([[20,40],[56,40]],4.4)+tube([56,96],P.T(-15,20),3.4)+pad(P.T(-10.5,2),P.T(-11,54),5.5)+bench(70,102,115)+tube([56,58],add(P.S,[-6,-2]),3.4),
    fr:P=>{const a=mp(P.S,P.E,.62),n=add(a,[0,6]);return wheel(add(P.S,[-8,-1]),4.6)+path([add(P.S,[-8,-1]),add(P.E,[-9,2]),add(P.E,[2,7])],3.2)+roller(add(P.E,[2,6.6]),4.2,[8,-1])+tube(add(P.gr,[0,-5]),add(P.gr,[0,5]),2.6,"#4a5158")}}
};
// arms swinging in the horizontal plane, seen from the side: [forward, down, outward] of elbow and wrist
function swing(p){const a=rad(p.az),b=rad(p.az+p.el),E=[SN(a)*L.ua,2,C(a)*L.ua];return[E,[E[0]+SN(b)*L.fa,1,E[2]+C(b)*L.fa]]}
// swing arm of the pec deck / rear delt machine, from the pivot above the head down to the handle
function arc(P,far){const Q=far?shift(solve({...P.p,nr:-1}),FAR):P,g=grip(Q),a=add([88,20],far?FAR:[-3,3]),b=[g[0],a[1]+(g[1]-a[1])*.28];return path([a,b,add(g,[0,-9])],3.2,far?"#9aa1a9":undefined)+tube(add(g,[0,-9]),add(g,[0,9]),2.6,"#4a5158")+wheel(a,4)}

// ease in-out over a 3 s loop: 1.2 s up, .3 s hold, 1.2 s down, .3 s hold
function phase(t){const c=t%3000,e=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;return c<1200?e(c/1200):c<1500?1:c<2700?1-e((c-1500)/1200):0}
// the loop runs up and down the same poses, so finished frames are kept (60 steps per figure)
const seen=new Map();
// ---------- the rest of the exercises that can be added to a day ----------
const post=(x,y,fl=150)=>tube([x,fl],[x,y],5),seatUp=P=>pad(P.T(-10.5,3),P.T(-11,53),5.5);
// chest press: handles hang from a pivot above the lifter and swing forward. load = weight stack or plates on the arm
const CP=[92,14],cpArm=(g,d,far)=>path([add(CP,d),add(mp(CP,g,.55),add([7,0],d)),add(g,[d[0]*.2,-5])],4,far?"#9aa1a9":undefined);
const press=load=>({m:{chest:1,fdelt:.5,triceps:.5},A:{a:186,us:.74},B:{a:161,us:1},
  pose:p=>({hip:[74,111],t:-9,nk:5,gr:onArc(CP,64,p.a),us:p.us,foot:[109,145.5],hd:-6}),
  bk:(P,p,k)=>shadow(80,72)+(load?disc(add(mp(CP,P.gr,.34),add(FAR,[6,0])),12):tower(4,20,k*13))+tube([load?34:22,150],[114,150],4)+post(44,14)+path([[load?44:16.5,14],CP],4)+tube([44,104],P.T(-15,20),3.4)+seatUp(P)+bench(58,92,121)+cpArm(add(P.gr,FAR),FAR,1)+wheel(add(CP,FAR),4),
  md:P=>cpArm(P.gr,[0,0])+bar(P.gr,-.8,1.4)+wheel(CP,4.6)+(load?disc(add(mp(CP,P.gr,.34),[4,1]),12):"")});
const pressT=load=>({c:load?100:80,vz:.26,x0:109,ex:[27,23],wx:[21,16],kx:13,ax:14,
  bk:(P,p,k)=>(load?shadow(100,52)+tube([72,150],[128,150],4.4):shadow(104,84)+tower(160,24,k*13)+path([[80,12],[172,12],[172,24]],3.6)+tube([46,150],[164,150],4.4))+tube([P.H[0],150],[P.H[0],12],5)+rest(P)+seat(P,[92,121])+rail(P,26,CP,4.4)+both(q=>wheel(P.V(q*26,CP),4.2)),
  ar:(P,p,k)=>both(q=>{const g=P.V(q*mix(21,16,k),P.P.p.gr),a=P.V(q*26,CP);return path([a,add(g,[q*8,-14]),add(g,[q*8,0])],3.8)+tube(add(g,[q*8,0]),add(g,[-q*7,0]),3,"#4a5158")+(load?edge(add(mp(a,g,.36),[q*5,0]),11):"")})});
const HK=[.616,.788],hkAt=(a,o=0)=>[139-HK[0]*a+HK[1]*o,119-HK[1]*a-HK[0]*o]; // hack squat: a along the rails from the ankle, o toward the toes
const hold=p=>P=>{P.p.gr=P.T(...p)};
// seated with the knees moving apart / together: g = how far the thigh points outward
const open=p=>{const g=rad(p.g),K=[C(g)*34.5,.5,SN(g)*34.5];return{hip:[80,108],t:-12,nk:6,KA:[K,[K[0]+2,34.5,K[2]]],gr:[88,114],hd:8}};
const hipM=(m,A0,B0,inn)=>({m,A:{g:A0},B:{g:B0},pose:open,
  bk:(P,p,k)=>shadow(85,74)+tower(4,34,k*12)+tube([20,150],[128,150],4)+tube([46,150],[56,104],4)+seatUp(P)+bench(60,98,118),
  md:P=>{const a=add(P.K,inn?[-5,-10]:[-8,-6]);return path([[92,121],[104,128],add(P.K,[-2,9])],3.8)+(inn?pad(a,add(a,[13,0]),-5,null):pth(curve([[-9,-6],[8,-6],[9,6],[-8,7]].map(q=>add(P.K,q))),DK,INK,1))+bar(P.gr,-.4,1.2)}});
const hipT=(A0,B0,inn)=>{const w=g=>7.2+SN(rad(g))*34.5,kx=[w(A0),w(B0)];return{c:80,vz:.3,x0:104,ex:20,wx:17,kx,ax:kx,
  bk:(P,p,k)=>shadow(104,84)+tower(160,34,k*12)+tube([46,150],[164,150],4.4)+rest(P)+seat(P,[88,118]),
  ar:(P,p,k)=>both(q=>{const a=add(P.V(q*mix(...kx,k),P.P.K),[0,1]),x=a[0]+q*(inn?-8.6:8.6);return path([[80+q*6,134],[x,138],[x,a[1]+6]],3.6)+pth(poly([[x-2.8,a[1]-9],[x+2.8,a[1]-9],[x+2.8,a[1]+9],[x-2.8,a[1]+9]]),DK,INK,.9)})}};
Object.assign(EX,{
  chestpress:press(0),hscpress:press(1),
  shpress:{m:{sdelt:1,fdelt:1,triceps:.5},A:{a:113,us:.76},B:{a:62,us:1},
    pose:p=>({hip:[76,111],t:-7,nk:5,gr:onArc([38,44],46,p.a),us:p.us,foot:[111,145.5],hd:-8}),
    bk:(P,p,k)=>shadow(80,72)+tower(4,20,k*13)+tube([22,150],[114,150],4)+post(44,32)+path([[16.5,22],[44,22],[44,34]],3.4)+tube([44,104],P.T(-15,20),3.4)+seatUp(P)+bench(60,94,121)+path([add([38,44],FAR),add(P.gr,FAR)],3.8,"#9aa1a9"),
    md:P=>path([[38,44],add(P.gr,[-9,2]),P.gr],3.8)+bar(P.gr,-.8,1.4)+wheel([38,44],5)},
  hacksquat:{m:{quads:1,glutes:.5},A:{a:66.4},B:{a:35},vw:[1,-4,0],
    pose:p=>({hip:hkAt(p.a,-14),t:-38,nk:12,foot:[139,119],ft:-38}),fix:hold([15,37]),
    bk:P=>{const r=(a,o)=>hkAt(a,o);return shadow(102,82)+tube(r(130,-32),r(2,-32),4.4)+tube(r(126,-32),[r(126,-32)[0],150],4)+tube([r(126,-32)[0]-6,150],[170,150],4)+disc(add(P.T(-17,8),FAR),12)+pad(P.T(-10.5,-7),P.T(-11,56),5.5)
      +pth(poly([r(-6.4,-13),r(-6.4,22),add(r(-6.4,22),FAR),add(r(-6.4,-13),FAR)]),"#5a636c",INK,.8)+tube(r(-8.4,-13),r(-8.4,22),3.6)+tube(r(-9,18),[158,150],4)+tube(r(-9,-10),[139,150],4)+pad(add(P.T(-8,46.5),FAR),add(P.T(7,47.5),FAR),5,null)},
    md:P=>pad(P.T(-8,46.5),P.T(7,47.5),5.4,null)+tube(P.T(8,46),P.T(17,36),2.8),fr:P=>disc(P.T(-18,8),12)},
  calfstand:{m:{calves:1},vw:[.85,0,0],A:{ft:-20},B:{ft:28},
    pose:p=>{const a=rad(p.ft),f=[104-C(a)*11+SN(a)*5.2,165-SN(a)*11-C(a)*5.2];return{hip:[f[0]-1,f[1]-68.4],t:1,foot:f,ft:p.ft,cf:p.ft>0?p.ft/140:0}},fix:hold([15,36]),
    bk:(P,p,k)=>shadow(125,82,178)+tower(164,24,k*14,176)+tube([74,176],[178,176],4.4)+post(152,40,176)+path([add([152,62],FAR),add(P.T(8,48),FAR)],4,"#9aa1a9")+pad(add(P.T(-8,46),FAR),add(P.T(8,46),FAR),5,null)+pth(poly([[98,167],[122,167],[122,176],[98,176]]),"#5a636c",INK,.8),
    md:P=>path([[152,62],[132,P.S[1]-8],P.T(8,48)],4.2)+pad(P.T(-8,46),P.T(9,46),5.6,null)+tube(P.T(14,46),P.T(15,34),2.8)+wheel([152,62],5)},
  revcurl:{m:{forearm:1,biceps:.5},A:{ua:-2,fa:12},B:{ua:5,fa:136},
    pose:p=>({...p,hip:[96,76],t:0,foot:[96,145.5],hd:0}),bk:P=>shadow(100,32)+disc(add(P.gr,FAR,2.4),9),md:P=>bar(P.gr,-1.6,3),fr:P=>circ(add(P.gr,FAR,-1.7),2.2,"#c9ced3")},
  inclinecurl:{m:{biceps:1,forearm:.5},A:{ua:-7,fa:-2},B:{ua:1,fa:126},
    pose:p=>({...p,hip:[86,113],t:-36,nk:10,foot:[122,145.5],hd:0}),
    bk:P=>shadow(86,62)+tube([36,150],[114,150],4)+tube([48,150],[86,122],4)+tube([60,141],P.T(-15.6,30),4)+pad(P.T(-10.5,4),P.T(-11,56),5.5)+bench(74,104,123)+hexa(add(P.gr,FAR,2)),
    md:P=>hexa(add(P.gr,FAR,.9),6)+bar(P.gr,-.4,1),fr:P=>hexa(add(P.gr,FAR,-.75),6)},
  ohext:{m:{triceps:1},vw:[.85,6,0],A:{ua:150,fa:282},B:{ua:146,fa:148},
    pose:p=>({...p,hip:[92,104],t:14,foot:[92,171.5],nk:4,far:{foot:[112,171.5]},hd:0}),
    bk:(P,p,k)=>shadow(80,82,178)+tower(6,24,k*14,176)+tube([4,176],[132,176],4.4)+path([[18,20],[44,20],[44,34]],4)+wheel([44,40],4)+cable([[46,43],add(P.gr,[-4,4])])+seg(add(P.gr,[-5,5]),P.gr,3.4,"#3a4148"),
    md:P=>seg(add(P.gr,[-3,4]),add(P.gr,[4,-5]),4,INK)+seg(add(P.gr,[-3,4]),add(P.gr,[4,-5]),2.8,"#59616a")+circ(add(P.gr,[4.4,-5.6]),3,"#2f353b")},
  hipabd:hipM({glutes:1,abd:1},8,42,0),hipadd:hipM({add:1},42,8,1),
  shrug:{m:{traps:1},A:{y:40},B:{y:47.5},
    pose:p=>({hip:[96,76],t:0,foot:[96,145.5],ua:-1,fa:3,sp:[0,p.y],hd:0}),bk:P=>shadow(100,30)+bell(add(P.gr,FAR),DB(P))+heads(add(P.gr,FAR),DB(P)),md:P=>bell(P.gr,DB(P)),fr:P=>heads(P.gr,DB(P))},
  ropehammer:{m:{biceps:1,forearm:1},A:{ua:-3,fa:22},B:{ua:5,fa:138},
    pose:p=>({...p,hip:[82,76],t:-2,foot:[84,145.5],hd:0}),
    bk:(P,p,k)=>shadow(112,68)+tower(146,12,k*14)+tube([112,150],[150,150],4)+wheel([138,143],4)+cable([[136,140],add(P.gr,[5,5])]),
    md:P=>seg(add(P.gr,[6,6]),add(P.gr,P.F.n,-7),4,INK)+seg(add(P.gr,[6,6]),add(P.gr,P.F.n,-7),2.8,"#59616a"),fr:P=>circ(add(P.gr,P.F.n,7),3.2,"#2f353b")},
  rdl:{...EX.dbrdl,bk:P=>shadow(100,40)+disc(add(P.gr,FAR,2.6),12),md:P=>bar(P.gr,-1.8,3),fr:P=>circ(add(P.gr,FAR,-1.9),2.4,"#c9ced3")},
  bridge:{m:{glutes:1,hams:.5},A:{t:-90},B:{t:-124},vw:[1.12,-6,-18],
    pose:p=>{const a=rad(p.t);return{hip:[51-SN(a)*41,138.5+C(a)*41],t:p.t,nk:-86-p.t,foot:[123,145.5],ua:84,fa:88,hd:0}},
    bk:()=>shadow(84,78)+pad([6,152],[146,152],4,null)},
  kickback:{m:{glutes:1,hams:.5},A:{th:14,sh:4},B:{th:-30,sh:-44},
    pose:p=>({...p,hip:[84,78],t:22,nk:-12,far:{foot:[88,145.5]},gr:[130,66],ft:mix(0,24,(14-p.th)/44)}),
    bk:(P,p,k)=>shadow(106,74)+tower(146,12,k*14)+tube([112,150],[150,150],4)+wheel([138,143],4)+tube([132,66],[148,66],3)+tube([132,58],[132,74],3)+cable([[135,141],add(P.A,[3,-3])]),
    fr:P=>seg(P.G(31,4),P.G(31,-4),4.6,INK)+seg(P.G(31,4),P.G(31,-4),3.2,"#4a5158")}
});
const barT=(P,y,w,plate)=>rail(P,w,y,2.8,"#c9ced3")+(plate?both(q=>edge(P.V(q*(w-4),y),plate)+edge(P.V(q*(w-8),y),plate)):"");
Object.assign(ALT,{
  chestpress:pressT(0),hscpress:pressT(1),
  shpress:{c:80,vz:.2,x0:111,ex:[27,22],wx:[24,16],kx:13,ax:14,
    bk:(P,p,k)=>shadow(104,84)+tower(160,24,k*13)+path([[80,20],[172,20],[172,24]],3.6)+tube([46,150],[164,150],4.4)+tube([80,150],[80,20],5)+rest(P)+seat(P,[92,121])+rail(P,30,[38,44],4.2)+both(q=>path([P.V(q*30,[38,44]),add(P.V(q*mix(24,16,k),P.P.p.gr),[q*8,0])],3.8)+wheel(P.V(q*30,[38,44]),4.4)),
    ar:(P,p,k)=>both(q=>{const g=P.V(q*mix(24,16,k),P.P.p.gr);return tube(add(g,[q*8,0]),add(g,[-q*7,0]),3,"#4a5158")})},
  hacksquat:{full:1,vz:.3,x0:110,ex:23,wx:17,kx:[13,18],ax:13,
    bk:P=>shadow(100,54)+both(q=>tube(P.V(q*24,hkAt(130,-32)),P.V(q*24,hkAt(2,-32)),4.2)+edge(P.V(q*33,P.P.T(-17,8)),12))+rail(P,24,hkAt(128,-32),4)+pad(P.M(-13,-4),P.M(-13,58),-26,[0,-2])+tube([68,150],[132,150],4.4),
    ar:P=>both(q=>pad(P.M(q*8,46),P.M(q*20,45),-6,null)),
    fr:P=>{const V=P.V,a=V(-25,hkAt(-6.4,-13)),b=V(25,hkAt(-6.4,-13)),c=V(25,hkAt(-6.4,22)),d=V(-25,hkAt(-6.4,22));return(foc?`<g opacity=".5">${pth(poly([a,b,c,d]),"#8b929a",INK,.9)}</g>`:pth(poly([a,b,c,d]),"#8b929a",INK,.9,' fill-opacity=".4"'))+both(q=>tube(V(q*21,hkAt(-9,18)),[100+q*21,150],4))}},
  calfstand:{back:1,c:118,vz:.12,x0:100,ex:22,wx:17,kx:8.8,ax:9.4,
    bk:(P,p,k)=>shadow(118,60,178)+tower(105.5,20,k*14,176)+tube([86,176],[150,176],4.4)+both(q=>path([P.V(q*12,[152,62]),P.M(q*17,48)],4))+pth(poly([P.V(-22,[98,167]),P.V(22,[98,167]),P.V(22,[98,176]),P.V(-22,[98,176])]),"#5a636c",INK,.8),
    fr:P=>both(q=>pad(P.M(q*9,46),P.M(q*21,44),-6,null))},
  revcurl:{vz:.12,x0:96,ex:17.5,wx:17,kx:8.8,ax:9.6,bk:()=>shadow(100,40),ar:P=>barT(P,P.P.p.gr||grip(P.P),40,9)},
  inclinecurl:{vz:.3,x0:121,ex:21,wx:[23,20],kx:13,ax:15,
    bk:P=>shadow(100,46)+tube([78,150],[122,150],4)+rest(P)+seat(P,[92,124]),
    ar:(P,p,k)=>both(q=>{const g=P.V(q*mix(23,20,k),grip(P.P));return bell(g,0)+heads(g,0)})},
  ohext:{ab:1,c:118,vz:.12,x0:96,ex:[16,13],wx:[5,9],kx:8.8,ax:9.6,
    bk:(P,p,k)=>shadow(118,60,178)+tower(105.5,24,k*14,176)+tube([86,176],[150,176],4.4)+cable([[118,30],P.V(0,grip(P.P))])+both(q=>seg(P.V(0,add(grip(P.P),[-5,3])),P.V(q*mix(5,9,k),grip(P.P)),3.2,"#3a4148"))},
  hipabd:hipT(8,42,0),hipadd:hipT(42,8,1),
  shrug:{back:1,vz:.12,x0:96,ex:18,wx:19.5,kx:8.8,ax:9.6,bk:P=>shadow(100,32)+both(q=>bellT(P,q*19.5,grip(P.P),P.P.F.n)),fr:P=>both(q=>bellT(P,q*19.5,grip(P.P),P.P.F.n,1))},
  ropehammer:{vz:.12,x0:84,ex:17.5,wx:[7,14],kx:8.8,ax:9.6,bk:()=>shadow(100,36),
    ar:(P,p,k)=>{const g=grip(P.P),c=P.V(0,add(g,[10,12]));return cable([[100,146],c])+both(q=>seg(c,P.V(q*mix(7,14,k),add(g,P.P.F.n,7)),3.4,"#59616a"))+tube([88,150],[112,150],4)+wheel([100,145],4)}},
  rdl:{back:1,vz:.16,x0:97,ex:[18,18],wx:[18,17],kx:8.8,ax:9.4,bk:P=>shadow(100,46)+barT(P,P.P.p.gr,46,12)}
});
// ---------- end of the rest
// ---------- grip close-ups ----------
// gripView(id) -> SVG (viewBox 0 0 200 84) in three parts: both hands as the lifter sees them, where the thumb goes, wrist right / wrong.
// gripText(id) -> one Hungarian line. null = the hands do not matter in that exercise. The thumb is amber everywhere.
const AMB="#e2a03a";
const GRIP={ // [hand, what is held, text]
  chestpress:["over","handle","Tenyér előre, a hüvelykujjak egymás felé néznek és körbeérik a fogantyút. A csukló egyenes."],
  inclinemach:["over","handle","Tenyér előre, a hüvelykujjak egymás felé néznek és körbeérik a fogantyút. Tolás közben ne forgasd a kezed."],
  inclinedb:["over","db","Tenyér előre (a lábad felé), a hüvelykujjak egymás felé. Végig így marad, ne forgasd a súlyzót."],
  pulldown:["over","bar","Tenyér előre, a vállszélességnél kicsit szélesebben. Hüvelykujj a rúd köré; ha úgy jobban érzed a hátad, felülre is teheted."],
  pullup:["over","bar","Tenyér előre, vállszélesen. A hüvelykujj legyen a fogantyú körül, így nem csúszol le."],
  cablerow:["neut","v","A két tenyér egymás felé néz, a hüvelykujj van felül. Fogd körbe a fogantyút, de a könyököd húzzon, ne a kezed."],
  reardelt:["neut","post","A két tenyér egymás felé néz, hüvelykujj felül. Lazán fogd, a vállad hátulja húzzon."],
  fly:["neut","post","A két tenyér egymás felé néz, hüvelykujj felül. Ne szorítsd, a könyököd zárja az ölelést."],
  hammer:["neut","dbv","A két tenyér végig egymás felé néz, hüvelykujj felül, mintha kalapácsot fognál."],
  ohext:["neut","rope","A két tenyér egymás felé néz, a kötél vastag vége a hüvelykujjad fölött van."],
  ropehammer:["neut","rope","A két tenyér végig egymás felé néz, a kötél vastag vége a hüvelykujjad fölött van."],
  inclinecurl:["under","db","Tenyér felfelé, a hüvelykujjak kifelé néznek. A csukló ne hajoljon hátra."],
  preacher:["under","bar","Tenyér felfelé, a hüvelykujjak kifelé néznek és körbeérik a rudat."],
  revcurl:["over","bar","Tenyér lefelé, a hüvelykujjak egymás felé néznek. A csukló végig egyenes, ne lógjon le."],
  pushdown:["over","bar","Tenyér lefelé, a hüvelykujjak egymás felé néznek. A csukló egyenes, csak az alkar mozog."],
  dbrdl:["over","db","A tenyered a combod felé néz, a hüvelykujjak egymás felé. Fogd erősen, a karod csak lóg."]};
function gripView(id){const g=GRIP[id];if(!g)return null;const fc=A.look==="focus",key="grip"+id+(fc?"f":"");if(seen.has(key))return seen.get(key);
  const SK=fc?"#8d959d":"#e9dccb",SH=fc?"#747c84":"#d3c3ae",LN="#2b2e33",DET=fc?"#555c63":"#8d7d6a",ME="#c9ced3",n=v=>Math.round(v*100)/100,
  sm=(q,open)=>{q=q.split(" ").map(s=>s.split(",").map(Number));const N=q.length,at=i=>open?q[Math.max(0,Math.min(N-1,i))]:q[(i+N)%N];let d="M"+q[0].join(" ");
    for(let i=0;i<(open?N-1:N);i++){const a=at(i-1),b=at(i),c=at(i+1),e=at(i+2);d+="C"+[b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1]].map(n).join(" ")}return d+(open?"":"Z")},
  sh=(q,f,w=.9)=>`<path d="${sm(q)}" fill="${f}" stroke="${LN}" stroke-width="${w}"/>`,ln=(q,c=DET,w=.6)=>`<path d="${sm(q,1)}" fill="none" stroke="${c}" stroke-width="${w}"/>`,
  rod=(x1,y1,x2,y2,w,c=ME)=>`<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${LN}" stroke-width="${w+1.6}"/><path d="M${x1} ${y1}L${x2} ${y2}" stroke="${c}" stroke-width="${w}"/>`+(c===ME?`<path d="M${x1-(x1===x2?w*.2:0)} ${y1-(y1===y2?w*.2:0)}L${x2-(x1===x2?w*.2:0)} ${y2-(y1===y2?w*.2:0)}" stroke="#f2f4f5" stroke-width="${w*.22}"/>`:""),
  box=(x,y,w,h,f="#454c54")=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="2" fill="${f}" stroke="${LN}" stroke-width=".9"/>`,
  at=(x,y,s,f,q,r=0)=>`<g transform="translate(${x} ${y})${r?` rotate(${r})`:""} scale(${f?-s:s} ${s})">${q}</g>`,
  // hands are drawn around the held bar at 0,0: forearm below, thumb side on the left
  arm="-7.4,40 -7,30 -6.2,21 -8.6,15",
  finger=(x,y,h,w=6.1,f=SK)=>`<rect x="${n(x-w/2)}" y="${y}" width="${w}" height="${h}" rx="${n(w*.46)}" fill="${f}" stroke="${LN}" stroke-width=".8"/>`,
  // back of the hand toward you, bar behind it, fingers over the top, thumb under the bar and round
  backH=held=>[sh("-8,15 -12.6,10.5 -15.4,5 -15,-1.5 -11.6,-5.2 -8,-3.4 -8.6,2 -5,9",AMB),held,
    sh("-6.6,44 -6.4,30 -6,21 -8.4,14 -11,7 -12.6,1 -11,-3.4 0,-4.6 10.6,-2.6 12.6,2 11.4,10 7.4,18 6.4,24 7,32 7.4,44",SK),
    [[-9,-7.6],[-3,-8.8],[3.1,-8.4],[9,-6.6]].map(q=>finger(q[0],q[1],9.4)).join(""),ln("-8.4,4 -5,13"),ln("-2.6,3 -1.8,13"),ln("3.2,3 1.6,13"),ln("8.4,4 4.6,13"),ln("-5,22 0,23.2 5,22"),
    sh("-8.4,17 -12.2,12.4 -14.8,7.6 -15.2,4.2 -11.4,3.4 -9.4,7 -6.6,12",AMB),`<path d="${sm("-15.2,4 -15,-1.4 -11.8,-5",1)}" fill="none" stroke="${LN}" stroke-width=".7" stroke-dasharray="1.6 1.4"/>`].join(""),
  // palm toward you: fingers come over the bar, the thumb closes over them
  palmH=held=>[sh("-6.6,44 -6.4,30 -6.2,22 -11.6,15 -13.4,7 -12,-3 0,-5 11.6,-3 13,4 11.6,13 7.2,20 6.4,26 7,34 7.4,44",SH),held,
    [[-9.2,-8.6,17],[-3,-9.8,18.6],[3.2,-9.4,17.6],[9.2,-7.6,14.6]].map(q=>finger(...q)+ln(`${q[0]-2},${q[1]+7.6} ${q[0]},${q[1]+8.2} ${q[0]+2},${q[1]+7.6}`)).join(""),
    ln("-5,23 0,24.2 5,23"),ln("7.6,12 6.4,17 3,20"),sh("-5.4,22 -11.4,18.4 -15.4,12 -15.6,5.4 -11,.6 -3.6,-.4 1.4,.8 1.2,4.8 -4,6.2 -8.4,7.4 -7.4,12 -3.4,17",AMB),ln("-1.6,.6 .2,2.2 -1,4.6",LN,.5),ln("-10.4,3.4 -9.4,6",LN,.45)].join(""),
  // upright handle, palm facing inward: back of the hand outside, thumb on top across the handle
  neutH=held=>[[-8.4,-2.6,3.2,8.4].map((y,i)=>`<rect x="-7.6" y="${y-1}" width="9" height="5.8" rx="2.7" fill="${SH}" stroke="${LN}" stroke-width=".8"/>`).join(""),held,
    sh("-1.4,44 -1.6,32 -.6,22 -1.2,14 .6,4 1.4,-6 3.6,-10.4 8.4,-10.2 11.6,-5 12.6,4 12,14 11.4,22 12,32 12.6,44",SK),ln("5.2,-8 6.8,-2 7.4,8"),ln("1.6,23 6,24.2 10.4,23"),
    sh("7,12.4 2,9.4 -1.4,3.4 -5.6,-1.6 -8.8,-5.4 -7.8,-9 -3.8,-9 .6,-5.6 4.6,-2.4 8.4,3",AMB),ln("-7.6,-6 -5.8,-6.2 -5,-8.2",LN,.5)].join("");
  const kind=g[0],held=g[1],one=(f,w)=>held==="bar"?"":held==="handle"?rod(-17,0,17,0,6):held==="db"?rod(-19,0,19,0,5)+box(-28,-11,9,22)+box(19,-11,9,22)
      :held==="dbv"?rod(0,-15,0,15,5)+box(-10,-24,20,9)+box(-10,16,20,9):held==="rope"?rod(0,-14,0,20,5,"#4d545c")+box(-5,-20,10,9,"#2f353b"):rod(0,-19,0,21,6),
   H=kind==="over"?backH:kind==="under"?palmH:neutH,sx=held==="bar"?25:held==="db"?24.6:kind==="neut"?19:23,sc=held==="db"?.82:.96;
  let s="";
  // part 1: both hands. "thumb side left" is the right hand; the left hand is its mirror image. Underhand turns the thumbs out.
  const cy=34,out=kind==="under";
  if(held==="bar")s+=rod(5,cy,95,cy,5.6);if(held==="v")s+=`<path d="M50 ${cy-24}L31 ${cy-12}M50 ${cy-24}L69 ${cy-12}" stroke="${LN}" stroke-width="5"/><path d="M50 ${cy-24}L31 ${cy-12}M50 ${cy-24}L69 ${cy-12}" stroke="${ME}" stroke-width="3.4"/>`;
  if(held==="handle")s+=rod(6,cy-18,6,cy,4)+rod(94,cy-18,94,cy,4);
  if(held==="rope")s+=`<path d="M31 ${cy+14}Q40 ${cy+36} 50 ${cy+38}Q60 ${cy+36} 69 ${cy+14}" fill="none" stroke="#4d545c" stroke-width="4"/>`;
  s+=at(50+sx,cy,sc,out,H(one()))+at(50-sx,cy,sc,!out,H(one()));
  if(kind==="over"&&held==="bar")s+="";
  s=`<g clip-path="url(#gr${id}a)">${s}</g><g clip-path="url(#gr${id}b)">`;
  // part 2: the closed grip seen from the finger side
  s+=kind==="neut"?at(126,36,.96,0,palmH(rod(-17,0,17,0,held==="rope"?5:6,held==="rope"?"#4d545c":ME)),90):at(126,34,.96,0,palmH(rod(-19,0,19,0,6)));s+="</g>";
  // part 3: wrist in line with the forearm (right) and bent back (wrong)
  const side=(x,a)=>{const w=[x,48],fist=`<g transform="translate(${w[0]} ${w[1]}) rotate(${a})">${sh("-4.6,2 -5.4,-5 -5.8,-12 -4.2,-17 1.6,-18.4 5.4,-15 5.6,-9.6 4.4,-4 4.2,2",SK)}<circle cx="1.4" cy="-11.6" r="3.2" fill="${ME}" stroke="${LN}" stroke-width=".9"/>${sh("-1.6,-3.4 2.2,-5.6 6.2,-8 7,-11.2 4.8,-12.4 2.2,-9.6 -1,-7.8 -3,-5.4",AMB,.8)}</g>`;
    return sh(`${x-5.2},72 ${x-4.8},60 ${x-4.4},50 ${x-3.4},45.6 ${x+3.4},45.6 ${x+4.2},50 ${x+5},60 ${x+5.6},72`,SK)+fist+(a?"":`<path d="M${x+.8} 70V22" stroke="#2f7d46" stroke-width="1.1" stroke-dasharray="3 2"/>`)};
  s+=side(164,0)+side(187,-42);
  const cp=(q,x,w)=>`<clipPath id="gr${id}${q}"><rect x="${x}" y="0" width="${w}" height="70"/></clipPath>`,clip=cp("",0,200)+cp("a",0,101)+cp("b",103,46),t=(x,q,c="#4f4a43",y=80)=>`<text x="${x}" y="${y}" font-size="7.4" text-anchor="middle" font-family="sans-serif" fill="${c}">${q}</text>`;
  s=`<svg viewBox="0 0 200 84" xmlns="http://www.w3.org/2000/svg">${clip}<g clip-path="url(#gr${id})" stroke-linejoin="round" stroke-linecap="round">${s}</g><path d="M102 8V72M150 8V72" stroke="#d6cdbd" stroke-width=".8"/>${t(50,"te \u00edgy l\u00e1tod")}${t(126,"h\u00fcvelykujj")}${t(175,"csukl\u00f3","#4f4a43",12)}${t(164,"j\u00f3","#2f7d46")}${t(187,"rossz","#b3261e")}</svg>`;
  seen.set(key,s);return s}
const gripText=id=>GRIP[id]?GRIP[id][2]:null;
// ---------- end of grips
// views(id) -> the two views of an exercise, its usual one first; frame(id, k) draws the usual one, frame(id, k, view) the one asked for
const views=id=>{const x=EX[id];return x?x.view?[x.view,"side"]:ALT[id]?["side",ALT[id].back?"back":"front"]:["side"]:null};
function frame(id,k,v){if(!EX[id])return null;foc=A.look==="focus";const n=R(Math.max(0,Math.min(1,+k||0))*60),q=id+n+(foc?"f":"")+(v||"");let s=seen.get(q);if(!s){if(seen.size>760)seen.clear();seen.set(q,s=draw(id,n/60,v))}return s}
function draw(id,k,v){const main=EX[id],two=v&&v!==views(id)[0],x=two&&main.view?ALT[id]:main,o=two&&!main.view?ALT[id]:0,m=x.m;lit=[];G=(foc?"f":"g")+Object.keys(EX).indexOf(id).toString(36)+(two?"b":"");
  const q=lerp(x.A,x.B,k),p=x.pose?x.pose(q,k):q,hk=(h,P)=>gear(h?h(P,q,k):"");let s;
  if(x.view){const back=x.view==="back",P=solveF(p,back),all=f=>P.sides.map(f).join(""),fists=()=>all(b=>fist(b.W,b.F));
    s=hk(x.bk,P)+(back?body(()=>fists()+all(b=>armF(P,b,m,1))+all(b=>shank(P,b,m,1))+bodyF(P,m,1)+shortsF(P,1))
      :body(()=>bodyF(P,m)+shortsF(P)+all(b=>shank(P,b,m)+thighF(P,b,m))+all(b=>armF(P,b,m))+deltsF(P,m))+hk(x.ar,P)+body(fists))+hk(x.fr,P)+through()}
  else{let P=solve(p);if(x.fix){x.fix(P);P=solve(P.p)}if(!P.gr)P.gr=grip(P);
    if(o){const T=turn(P,o,k),all=f=>T.sides.map(f).join(""),fists=()=>all(b=>fist(b.W,b.F));
      s=hk(o.bk,T)+(o.back?body(()=>fists()+all(b=>armF(T,b,m,1))+legT(T,m)+bodyF(T,m,1)+shortsF(T,1,m))
        :o.ab?body(()=>fists()+all(b=>armF(T,b,m,1))+deltsF(T,m)+bodyF(T,m)+shortsF(T)+legT(T,m)) // hands behind the head
        :body(()=>bodyF(T,m)+shortsF(T,0,m)+legT(T,m))+hk(o.md,T)+body(()=>all(b=>armF(T,b,m))+deltsF(T,m))+hk(o.ar,T)+body(fists))+hk(o.fr,T)+through()}
    else{const f=shift(p.EW||p.KA||p.far?solve({...P.p,nr:-1,...p.far}):P,FAR);P.far=f;
      s=hk(x.bk,P)+body(()=>(x.far!==0?arm(f,m,1)+leg(f,m,1)+shorts(f,m,1):"")+torso(P,m)+leg(P,m)+shorts(P,m))+hk(x.md,P)+body(()=>arm(P,m),x.fr?"":through())+hk(x.fr,P)+(x.fr?through():"")}}
  const vw=x.vw,tag=v?{side:"oldalr&#243;l",front:"el&#246;lr&#337;l",back:"h&#225;tulr&#243;l"}[v]:x.view==="back"?"hátulról":"";
  return`<svg viewBox="0 0 200 160" xmlns="http://www.w3.org/2000/svg">${defs()}${ground}<g transform="${vw&&!(o&&o.full)?`translate(${vw[1]} ${vw[2]}) scale(${R(vw[0]*100)/1000})`:"scale(.1)"}" stroke-linejoin="round" stroke-linecap="round">${s}</g>${tag?`<text x="6" y="14" font-size="9" font-family="sans-serif" fill="#6f675d">${tag}</text>`:""}</svg>`}
// look: "full" = natural body, "focus" = grey see-through body, only the worked muscles in colour
const A={EX,frame,phase,views,grip:gripView,gripText,look:"full"};return A})();
if(typeof module!=="undefined")module.exports=AN;
