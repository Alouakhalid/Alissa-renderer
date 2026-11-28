"""Scene spec (JSON) -> one self-contained HTML file with a paused GSAP timeline (window.seek(t)).
Rules ported from Ali's motion work: no linear moves, anticipation + overshoot, squash and stretch,
camera drift, crossfades (never hard cuts), expression symbols, animated text exits, tracker rail, confetti."""
import json, sys, html, pathlib

W, H = 1080, 1920
STICK = """
<svg id="stick" viewBox="0 0 400 620" width="380" height="589" style="position:absolute;left:350px;bottom:24px;overflow:visible">
 <ellipse id="shadow" cx="200" cy="604" rx="90" ry="12" fill="rgba(0,0,0,.35)"/>
 <g id="sq"><g id="inner">
  <g id="legL"><line x1="200" y1="400" x2="200" y2="490"/><g id="shinL"><line x1="200" y1="490" x2="200" y2="580"/><circle cx="200" cy="582" r="10" class="fill"/></g></g>
  <g id="legR"><line x1="200" y1="400" x2="200" y2="490"/><g id="shinR"><line x1="200" y1="490" x2="200" y2="580"/><circle cx="200" cy="582" r="10" class="fill"/></g></g>
  <line x1="200" y1="180" x2="200" y2="400"/>
  <g id="armL"><line x1="200" y1="228" x2="200" y2="308"/><g id="foreL"><line x1="200" y1="308" x2="200" y2="378"/><circle cx="200" cy="380" r="12" class="hand"/></g></g>
  <g id="armR"><line x1="200" y1="228" x2="200" y2="308"/><g id="foreR"><line x1="200" y1="308" x2="200" y2="378"/><circle cx="200" cy="380" r="12" class="hand"/></g></g>
  <g id="headG"><circle cx="200" cy="128" r="52" class="head"/><g id="eyes"><circle cx="182" cy="122" r="7" class="eye"/><circle cx="218" cy="122" r="7" class="eye"/></g><path d="M178 148 Q200 166 222 148" class="mouth"/><path d="M146 100 Q200 40 254 100 Z" class="cap"/></g>
  <g id="syms" transform="translate(0,0)">
   <text id="q" x="270" y="60" class="sym" fill="#a5b4fc">?</text>
   <text id="ex" x="270" y="60" class="sym" fill="#67e8f9">!</text>
   <g id="bulb"><circle id="bulbglass" cx="200" cy="30" r="22" fill="#64748b"/><rect x="190" y="50" width="20" height="12" rx="3" fill="#94a3b8"/><g id="rays" stroke="#FFD93C" stroke-width="6" stroke-linecap="round"><line x1="200" y1="-12" x2="200" y2="-30"/><line x1="160" y1="2" x2="146" y2="-10"/><line x1="240" y1="2" x2="254" y2="-10"/></g></g>
  </g>
 </g></g>
</svg>"""

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:#05060d;font-family:'Cairo','Noto Sans Arabic','Noto Sans',Arial,sans-serif;color:#fff}
#stage{position:absolute;inset:0;overflow:hidden;background:radial-gradient(1200px 900px at 50% 20%,#14183a,#05060d)}
.float{position:absolute;border-radius:50%;opacity:.35}
.scene{position:absolute;inset:0;opacity:0}
.drift{position:absolute;inset:0}
.banner{position:absolute;left:-40px;right:-40px;top:150px;height:150px;transform:rotate(-2deg);display:flex;align-items:center;justify-content:center;font-weight:900;font-size:64px;letter-spacing:.5px;color:#fff;box-shadow:0 14px 40px rgba(0,0,0,.45)}
.head{position:absolute;left:70px;right:70px;top:360px;text-align:center;font-weight:900;font-size:104px;line-height:1.18}
.head .w{display:inline-block;margin:0 12px}
.head .kw{color:#05060d;background:linear-gradient(120deg,#22d3ee,#a5f3fc);padding:0 18px;border-radius:18px}
.items{position:absolute;left:80px;right:80px;top:690px;display:flex;flex-direction:column;gap:22px}
.it{padding:22px 36px;border-radius:32px;font-weight:800;font-size:52px;line-height:1.25;background:rgba(255,255,255,.08);border:3px solid var(--c);box-shadow:0 12px 30px rgba(0,0,0,.4);display:flex;gap:24px;align-items:center}
.it .n{min-width:78px;height:78px;border-radius:50%;background:var(--c);color:#05060d;display:flex;align-items:center;justify-content:center;font-size:48px;font-weight:900}
.cap{position:absolute;left:60px;right:60px;top:1150px;text-align:center;font-size:54px;font-weight:800;opacity:0}
.cap span{background:rgba(5,6,13,.78);padding:6px 26px;border-radius:24px;display:inline-block;border:2px solid rgba(255,255,255,.15)}
#tracker{position:absolute;left:60px;right:60px;top:70px;height:10px;display:flex;gap:10px}
#tracker i{flex:1;border-radius:6px;background:rgba(255,255,255,.18);position:relative;overflow:hidden}
#tracker i b{position:absolute;inset:0;background:#22d3ee;transform-origin:0 50%;transform:scaleX(0)}
#stick line{stroke:#f8fafc;stroke-width:14;stroke-linecap:round;fill:none}
#stick .head{fill:#0b1020;stroke:#f8fafc;stroke-width:14;position:static;font-size:0}
#stick .eye{fill:#f8fafc}#stick .mouth{stroke:#f8fafc;stroke-width:8;fill:none;stroke-linecap:round}
#stick .cap{fill:#22d3ee;stroke:none;position:static}
#stick .hand{fill:#22d3ee}#stick .fill{fill:#22d3ee}
#stick .sym{font-size:84px;font-weight:900;font-family:Cairo,Arial,sans-serif}
.conf{position:absolute;width:22px;height:22px;opacity:0}
#flash{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}
"""

JS = r"""
const SPEC=__SPEC__;
const POSES={idle:{aR:10,fR:8,aL:-10,fL:-8,h:0},point:{aR:-100,fR:-8,aL:-8,fL:-6,h:-4},think:{aR:-40,fR:-150,aL:-8,fL:-6,h:6},shrug:{aR:-38,fR:-70,aL:38,fL:70,h:0},cheer:{aR:-135,fR:-22,aL:135,fL:22,h:0},wave:{aR:-150,fR:-20,aL:-8,fL:-6,h:3},explain:{aR:-60,fR:-90,aL:60,fL:90,h:0}};
const set=(id,p)=>gsap.set(id,p);
['#armR','#armL'].forEach((s,i)=>set(s,{svgOrigin:'200 228'}));
set('#foreR',{svgOrigin:'200 308'});set('#foreL',{svgOrigin:'200 308'});
set('#legL',{svgOrigin:'200 400'});set('#legR',{svgOrigin:'200 400'});set('#shinL',{svgOrigin:'200 490'});set('#shinR',{svgOrigin:'200 490'});
set('#headG',{svgOrigin:'200 180'});set('#sq',{svgOrigin:'200 580'});
set('#legL',{rotation:5});set('#legR',{rotation:-5});
set('#q',{scale:0,svgOrigin:'290 40',opacity:0});set('#ex',{scale:0,svgOrigin:'290 40',opacity:0});
set('#bulb',{scale:0,svgOrigin:'200 30',opacity:0});set('#rays',{scale:0,svgOrigin:'200 30'});
const tl=gsap.timeline({paused:true});
const stage=document.getElementById('stage');
let t=0;const starts=[];SPEC.scenes.forEach(s=>{starts.push(t);t+=s.dur;});const TOTAL=t;
// floating shapes
const cols=['#22d3ee','#6366f1','#a78bfa','#34d399','#fbbf24'];
for(let i=0;i<9;i++){const d=document.createElement('div');d.className='float';const sz=40+((i*37)%90);d.style.cssText+=`width:${sz}px;height:${sz}px;background:${cols[i%5]};left:${(i*131)%1000}px;top:${(i*251)%1800}px;`;stage.prepend(d);
 tl.to(d,{y:(i%2?-1:1)*(40+i*6),x:(i%3-1)*30,duration:3.5,ease:'sine.inOut',yoyo:true,repeat:Math.ceil(TOTAL/3.5)},0);}
// tracker
const tr=document.getElementById('tracker');SPEC.scenes.forEach((s,i)=>{const e=document.createElement('i');e.innerHTML='<b></b>';tr.appendChild(e);
 tl.to(e.firstChild,{scaleX:1,duration:s.dur,ease:'none'},starts[i]);tl.fromTo(e,{scaleY:1},{scaleY:1.8,duration:.15,yoyo:true,repeat:1,ease:'back.out(2)'},starts[i]+s.dur-.3);});
function pose(name,at){const p=POSES[name]||POSES.idle;
 // anticipation dip then snap with overshoot
 tl.to('#inner',{y:6,duration:.12,ease:'power2.out'},at-.14);
 tl.to('#armR',{rotation:p.aR,duration:.26,ease:'back.out(2.4)'},at);tl.to('#armL',{rotation:p.aL,duration:.26,ease:'back.out(2.4)'},at);
 tl.to('#foreR',{rotation:p.fR,duration:.26,ease:'back.out(2.4)'},at);tl.to('#foreL',{rotation:p.fL,duration:.26,ease:'back.out(2.4)'},at);
 tl.to('#headG',{rotation:p.h,duration:.3,ease:'back.out(2)'},at);tl.to('#inner',{y:0,duration:.2,ease:'power3.out'},at);}
function jump(at){tl.to('#sq',{scaleY:.82,scaleX:1.1,duration:.14,ease:'power2.out'},at);tl.to('#sq',{scaleY:1.08,scaleX:.95,y:-150,duration:.26,ease:'power2.out'},at+.14);
 tl.to('#shadow',{scaleX:.6,opacity:.4,duration:.26},at+.14);tl.to('#sq',{y:0,scaleY:.86,scaleX:1.08,duration:.24,ease:'power2.in'},at+.4);tl.to('#shadow',{scaleX:1,opacity:1,duration:.24},at+.4);tl.to('#sq',{scaleY:1,scaleX:1,duration:.3,ease:'elastic.out(1,.5)'},at+.64);}
function symbol(id,at,hold){tl.to(id,{opacity:1,scale:1,rotation:9,duration:.4,ease:'back.out(2.6)'},at);tl.to(id,{rotation:-9,duration:.25,yoyo:true,repeat:1},at+.4);tl.to(id,{scale:0,opacity:0,duration:.25,ease:'power2.in'},at+hold);}
function bulb(at){tl.to('#bulb',{opacity:1,scale:1,duration:.4,ease:'back.out(2.5)'},at);tl.to('#bulbglass',{fill:'#FFD93C',duration:.2},at+.45);tl.to('#rays',{scale:1,duration:.4,ease:'back.out(2.5)'},at+.45);tl.to('#bulb',{y:-10,duration:.5,yoyo:true,repeat:3,ease:'sine.inOut'},at+.9);tl.to('#bulb',{scale:0,opacity:0,duration:.3},at+2.4);}
function confetti(at){const c=['#22d3ee','#6366f1','#fbbf24','#34d399','#f472b6'];for(let i=0;i<18;i++){const d=document.createElement('div');d.className='conf';d.style.background=c[i%5];d.style.left='540px';d.style.top='900px';if(i%2)d.style.borderRadius='50%';stage.appendChild(d);
 const a=(i/18)*Math.PI*2,r=300+((i*53)%260);tl.set(d,{opacity:1,x:0,y:0,rotation:0},at);tl.to(d,{x:Math.cos(a)*r,y:Math.sin(a)*r-120,rotation:i*40,duration:.55,ease:'power2.out'},at);tl.to(d,{y:'+=520',opacity:0,duration:.6,ease:'power2.in'},at+.55);}}
function shake(at){const f=[[10,-8],[-12,6],[7,-4],[-3,2],[0,0]];f.forEach((v,i)=>tl.to(stage,{x:v[0],y:v[1],duration:.04},at+i*.04));}
const GR={a:['#4f46e5','#06b6d4'],b:['#0891b2','#14b8a6'],c:['#1e1b4b','#4f46e5'],d:['#059669','#22c55e']};
const ACC=['#22d3ee','#a78bfa','#34d399','#fbbf24'];
SPEC.scenes.forEach((s,i)=>{const S=starts[i],D=s.dur;
 const sc=document.createElement('div');sc.className='scene';const dr=document.createElement('div');dr.className='drift';sc.appendChild(dr);
 const g=GR[s.mood||'a'];
 let h=`<div class="banner" style="background:linear-gradient(100deg,${g[0]},${g[1]})">${esc(s.banner||'')}</div>`;
 const words=(s.title||'').split(/\s+/).filter(Boolean);const kw=(s.keyword||'').toLowerCase();
 h+=`<div class="head" dir="auto">${words.map(w=>`<span class="w${kw&&w.toLowerCase().includes(kw)?' kw':''}">${esc(w)}</span>`).join(' ')}</div>`;
 if(s.items&&s.items.length)h+=`<div class="items" dir="auto">${s.items.map((x,k)=>`<div class="it" style="--c:${ACC[k%4]}"><span class="n">${k+1}</span><span>${esc(x)}</span></div>`).join('')}</div>`;
 if(s.caption)h+=`<div class="cap" dir="auto"><span>${esc(s.caption)}</span></div>`;
 dr.innerHTML=h;stage.insertBefore(sc,document.getElementById('stick'));
 // crossfade (no hard cuts)
 const inAt=Math.max(0,S-.2);
 tl.fromTo(sc,{opacity:0,scale:1.05},{opacity:1,scale:1,duration:.6,ease:'power2.out'},inAt);
 if(i<SPEC.scenes.length-1)tl.to(sc,{opacity:0,scale:.96,y:-26,duration:.55,ease:'power2.in'},S+D-.35);
 tl.fromTo(dr,{scale:1},{scale:1.035,duration:D,ease:'sine.inOut'},S);
 tl.fromTo(sc.querySelector('.banner'),{y:-260},{y:0,duration:.55,ease:'back.out(1.35)'},S+.15);
 tl.fromTo(sc.querySelectorAll('.head .w'),{y:60,opacity:0},{y:0,opacity:1,duration:.5,stagger:.09,ease:'power3.out'},S+.35);
 const kws=sc.querySelectorAll('.head .kw');if(kws.length)tl.fromTo(kws,{scale:.6},{scale:1,duration:.45,stagger:.09,ease:'back.out(1.7)'},S+.5);
 const its=sc.querySelectorAll('.it');its.forEach((e,k)=>{tl.fromTo(e,{x:(k%2?1:-1)*200,opacity:0,scale:.8},{x:0,opacity:1,scale:1,duration:.5,ease:'back.out(1.7)'},S+1.0+k*.5);tl.to(e,{scale:1.04,duration:.25,yoyo:true,repeat:1},S+1.5+k*.5);
  tl.to(e,{x:(k%2?1:-1)*180,opacity:0,duration:.35,ease:'power2.in'},S+D-.75+k*.05);});
 const cp=sc.querySelector('.cap');if(cp){tl.fromTo(cp,{y:30,opacity:0},{y:0,opacity:1,duration:.4,ease:'power3.out'},S+.9);tl.to(cp,{y:28,opacity:0,scale:.92,duration:.35,ease:'power2.in'},S+D-.8);}
 tl.to(sc.querySelectorAll('.head .w'),{y:-60,opacity:0,duration:.4,stagger:.05,ease:'power2.in'},S+D-.85);
 pose(s.pose||'idle',S+.3);
 tl.to('#inner',{y:-5,duration:.5,yoyo:true,repeat:Math.max(1,Math.floor((D-1)/.5)),ease:'sine.inOut'},S+.7);
 if(s.symbol==='question')symbol('#q',S+1.0,2);if(s.symbol==='exclaim')symbol('#ex',S+1.0,2);if(s.symbol==='bulb')bulb(S+1.1);
 if(s.jump)jump(S+1.2);if(s.confetti){confetti(S+1.7);shake(S+1.7);}
 });
function esc(x){return String(x).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
window.TOTAL=TOTAL;window.seek=(x)=>{tl.totalTime(Math.min(x,TOTAL),false)};
"""

def build(spec):
    # JS function declarations are hoisted, so esc() is fine to call before its definition
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}</style></head><body>
<div id="stage"><div id="tracker"></div>{STICK}<div id="flash"></div></div>
<script>{pathlib.Path(__file__).parent.joinpath('node_modules/gsap/dist/gsap.min.js').read_text()}</script>
<script>{JS.replace('__SPEC__', json.dumps(spec, ensure_ascii=False))}</script></body></html>"""

if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    pathlib.Path(sys.argv[2]).write_text(build(spec))
