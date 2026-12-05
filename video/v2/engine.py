"""Scene-graph spec (JSON) -> one self-contained HTML (paused GSAP timeline, window.seek/TOTAL/QA).
Usage: engine.py spec.json out.html"""
import base64, json, pathlib, sys

HERE = pathlib.Path(__file__).parent

THEMES = {
    "night_lab": {"vars": {"bg": "#14100d", "bg2": "#241a14", "line": "rgba(208,138,85,.07)", "line2": "#7a5a43", "paper": "#f3e6d3", "ink": "#2a1d14", "accent": "#d08a55", "accent2": "#3fc6e8", "hot": "#e8704a", "text": "#f6ead9"}, "motif": "grid"},
    "ocean": {"vars": {"bg": "#06141f", "bg2": "#0c2a3d", "line": "rgba(80,200,255,.08)", "line2": "#2f6f8f", "paper": "#e6f6ff", "ink": "#082033", "accent": "#2cc4ff", "accent2": "#7cf0c2", "hot": "#ff7a8a", "text": "#eaf8ff"}, "motif": "waves"},
    "sunrise": {"vars": {"bg": "#1b0f1f", "bg2": "#3a1b35", "line": "rgba(255,160,120,.08)", "line2": "#8a4a63", "paper": "#fff1e6", "ink": "#3a1b2e", "accent": "#ffb24a", "accent2": "#ff6f91", "hot": "#7be0ff", "text": "#fff3ea"}, "motif": "dots"},
    "forest": {"vars": {"bg": "#0b1a12", "bg2": "#15301f", "line": "rgba(140,230,150,.07)", "line2": "#4f7f5a", "paper": "#eef8e6", "ink": "#10281a", "accent": "#7ddf6b", "accent2": "#ffd55e", "hot": "#ff8a5c", "text": "#f0fbe9"}, "motif": "diag"},
    "paperlight": {"vars": {"bg": "#f4efe6", "bg2": "#e7dfd0", "line": "rgba(60,50,40,.07)", "line2": "#9b8f7d", "paper": "#ffffff", "ink": "#2b2620", "capbg": "rgba(255,255,255,.92)", "accent": "#e2572f", "accent2": "#1f7a8c", "hot": "#f2a900", "text": "#2b2620"}, "motif": "dots"},
}

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1080px;height:1920px;overflow:hidden;background:var(--bg);font-family:'IBM Plex Sans Arabic','Noto Sans Arabic','Cairo','Noto Sans',Arial,sans-serif;color:var(--text)}
#stage{position:absolute;inset:0;overflow:hidden;background:radial-gradient(1300px 1000px at 50% 18%,var(--bg2),var(--bg))}
#bg{position:absolute;inset:0}.float{position:absolute;background:var(--accent);opacity:.07}
#brand{position:absolute;left:60px;top:84px;font:600 24px 'DejaVu Sans Mono',monospace;letter-spacing:3px;color:var(--accent);opacity:.9;direction:ltr}
#logo{position:absolute;right:56px;top:62px;width:70px;height:70px;object-fit:contain;border-radius:14px}
#tracker{position:absolute;left:60px;right:60px;top:50px;height:8px;display:flex;gap:8px}
#tracker i{flex:1;border-radius:6px;background:rgba(255,255,255,.12);position:relative;overflow:hidden}
#tracker i b{position:absolute;inset:0;background:var(--accent);transform-origin:0 50%;transform:scaleX(0)}
#title{position:absolute;left:60px;right:60px;top:160px;height:130px}
.stitle{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:64px;line-height:1.2}
.kw{background:var(--accent);color:var(--ink);padding:0 16px;border-radius:14px;margin:0 6px}
#art{position:absolute;left:50px;top:310px;width:980px;height:800px}
.scene{position:absolute;inset:0;display:flex;justify-content:center;align-items:center}
.artinner{position:relative;display:flex;justify-content:center;align-items:center}
.artbody{position:relative;display:flex;flex-direction:column;align-items:center;gap:36px;padding:6px}
.artbody.row{flex-direction:row}
.arrows{position:absolute;left:0;top:0;overflow:visible;pointer-events:none}
.arr{fill:none;stroke:var(--accent);stroke-width:6;stroke-linecap:round}.arr.hot{stroke:var(--hot)}
.arrhead{fill:var(--accent)}.arrhead.hot{fill:var(--hot)}
.arrlab{fill:var(--text);font:700 26px 'Noto Sans Arabic',sans-serif}
.g{display:flex;align-items:center;justify-content:center;gap:28px;position:relative}.g.col{flex-direction:column}.g.row{flex-direction:row;flex-wrap:nowrap}.g.grid{display:grid}
.glabel{font:700 22px 'DejaVu Sans Mono',monospace;letter-spacing:2px;color:var(--accent);text-transform:uppercase}
.box{position:relative;border-radius:26px;padding:20px 30px;min-width:200px;max-width:900px;display:flex;align-items:center;justify-content:center;gap:16px;text-align:center;font-weight:800;font-size:44px;line-height:1.25;border:4px solid var(--accent);box-shadow:0 14px 34px rgba(0,0,0,.35)}
.box .btxt,.box .bsub{max-width:100%}
.box.s-sm{font-size:30px;padding:12px 20px;min-width:120px;border-radius:18px}.box.s-lg{font-size:56px;padding:28px 44px}
.bsub{font-size:.55em;font-weight:600;opacity:.85;display:block}
.btag{position:absolute;top:-20px;left:22px;background:var(--accent);color:var(--ink);font:700 20px 'DejaVu Sans Mono',monospace;padding:2px 12px;border-radius:10px;letter-spacing:2px}
.t-paper{background:var(--paper);color:var(--ink)}.t-glass{background:rgba(255,255,255,.08);color:var(--text);backdrop-filter:blur(4px)}
.t-accent{background:var(--accent);color:var(--ink);border-color:var(--paper)}.t-hot{background:var(--hot);color:var(--ink);border-color:var(--paper)}.t-ghost{background:transparent;color:var(--text);border-style:dashed}
.icon{font-size:1.25em;display:flex;align-items:center}.icon svg{display:block}
.doc{background:var(--paper);color:var(--ink);border-radius:20px;padding:22px 26px;min-width:420px;max-width:880px;display:flex;flex-direction:column;gap:12px;box-shadow:0 14px 34px rgba(0,0,0,.35)}
.dtitle{font:700 20px 'DejaVu Sans Mono',monospace;letter-spacing:2px;color:var(--accent);opacity:.95}
.dline{font-weight:700;font-size:34px;line-height:1.3;border-radius:8px;padding:2px 8px;overflow:hidden}.dline.hl{background:var(--accent);}
.skel{height:16px;border-radius:8px;background:rgba(0,0,0,.18)}
.tokens{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;max-width:900px}
.chip{background:var(--paper);color:var(--ink);font:800 36px 'DejaVu Sans Mono',monospace;padding:6px 16px;border-radius:12px;border:3px solid transparent}.chip.on{background:var(--accent);border-color:var(--paper)}.chip.on2{background:var(--accent2);border-color:var(--paper)}
.txt{font-weight:800;font-size:44px;text-align:center;max-width:900px;line-height:1.3}.txt.dim{opacity:.75;font-weight:600}
.emo{font-family:'Noto Color Emoji',sans-serif;line-height:1}
.stat{text-align:center}.stat .big{font-weight:900;font-size:150px;line-height:1;color:var(--accent)}.stat .lab{font-weight:700;font-size:40px}
.art{width:520px;height:420px}
.bars{display:flex;align-items:flex-end;gap:18px;height:300px;padding:20px 26px;background:rgba(255,255,255,.06);border-radius:20px;border:3px solid var(--line2)}.bcol{display:flex;flex-direction:column;align-items:center;gap:8px;justify-content:flex-end;height:100%}.bcol i{display:block;width:58px;border-radius:10px 10px 4px 4px;background:var(--accent);transform-origin:50% 100%}.bcol.hl i{background:var(--hot)}.bcol span{font:700 22px 'DejaVu Sans Mono',monospace;color:var(--text)}
.scatter{position:relative;background:rgba(255,255,255,.05);border:3px solid var(--line2);border-radius:20px;padding:10px}.sd{fill:var(--text);opacity:.55}.sd.nr{fill:var(--accent);opacity:1}.sq{fill:var(--hot)}.slab{font:700 22px 'DejaVu Sans Mono',monospace;color:var(--accent);padding:4px 10px;letter-spacing:2px}
.csub{font:700 30px 'Noto Sans Arabic','Noto Sans',sans-serif;line-height:1.35;color:var(--ink);opacity:.88;padding:0 4px}
.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(360px,1fr));gap:18px;max-width:840px}.card{background:var(--paper);border-radius:16px;padding:16px 18px;display:flex;flex-direction:column;gap:10px;border:4px solid transparent;box-shadow:0 10px 26px rgba(0,0,0,.35)}.card.hl{border-color:var(--accent)}.ctag{font:800 36px 'Noto Sans Arabic','Noto Sans',sans-serif;line-height:1.25;padding:8px 16px!important;color:var(--ink);background:var(--accent);align-self:flex-start;padding:2px 10px;border-radius:8px}
.cmp{display:flex;gap:22px;width:960px;max-width:100%}.cmpc{flex:1;border-radius:22px;padding:18px 22px;display:flex;flex-direction:column;gap:12px;border:4px solid var(--line2);background:rgba(255,255,255,.06)}.cmpc.good{border-color:var(--accent)}.cmpc.bad{border-color:var(--hot)}.cmpc.neu{border-color:var(--accent2)}.cmph{font-weight:900;font-size:38px;color:var(--text)}.cmpi{display:flex;gap:12px;align-items:center;font-weight:700;font-size:32px;line-height:1.25}.cmpi b{font-size:36px}.good .cmpi b{color:var(--accent)}.bad .cmpi b{color:var(--hot)}
.stitle{flex-direction:column;gap:8px}.steps{direction:ltr;display:flex;gap:10px;font:700 22px 'DejaVu Sans Mono',monospace}.steps span{padding:3px 14px;border-radius:14px;border:2px solid var(--line2);color:var(--text);opacity:.55}.steps span.on{background:var(--accent);color:var(--ink);border-color:var(--accent);opacity:1}
.tree{display:flex;flex-direction:column;gap:56px;align-items:center}.trow{gap:18px}.trow{position:relative}.lvl{position:absolute;left:50%;top:-34px;transform:translateX(-50%);font-size:20px;opacity:.7;white-space:nowrap;display:none}
#characters{position:absolute;left:0;right:0;top:1130px;height:420px}
#narrator{position:absolute;left:30px;top:0;width:290px;height:450px}#buddy{position:absolute;right:40px;top:50px;width:260px;height:380px}
#cap{position:absolute;left:30px;right:30px;top:1590px;height:170px}
.capline{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:800;font-size:56px;line-height:1.5}
.capline span{background:var(--capbg,rgba(10,8,6,.72));border:3px solid var(--line2);padding:8px 36px;border-radius:44px;display:inline-block;max-width:1000px}
.capline .kw{background:var(--accent);color:var(--ink);padding:0 14px;margin:0 4px;border-radius:12px;line-height:1.2;display:inline-block}.capline i{padding:0 18px}
.L-classic #floor,#floor{position:absolute;left:-600px;right:-600px;bottom:-40px;height:900px;transform:perspective(700px) rotateX(68deg);transform-origin:50% 100%;background-image:linear-gradient(var(--accent) 2px,transparent 2px),linear-gradient(90deg,var(--accent) 2px,transparent 2px);background-size:90px 90px;opacity:.3;-webkit-mask-image:linear-gradient(to top,#000 10%,transparent 85%);mask-image:linear-gradient(to top,#000 10%,transparent 85%)}
.pt{position:absolute}#lsweep{position:absolute;top:-200px;left:0;width:340px;height:2400px;background:linear-gradient(90deg,transparent,rgba(255,255,255,.07),transparent);transform:skewX(-18deg)}
#vig{position:absolute;inset:0;background:radial-gradient(ellipse at 50% 45%,transparent 55%,rgba(0,0,0,.45) 100%)}
.wipe{position:absolute;top:-100px;left:-100px;width:1300px;height:2200px;background:linear-gradient(100deg,transparent 0,var(--accent) 38%,var(--accent2) 62%,transparent 100%);transform:skewX(-14deg);opacity:.0}
.burst{position:absolute;border-radius:50%;box-shadow:0 0 18px var(--accent)}
.kw-w{display:inline-block;font-style:normal}.kw-w.kk{color:var(--accent);text-shadow:0 0 22px var(--accent)}
.fx .box,.fx .doc{box-shadow:0 10px 40px rgba(0,0,0,.35),0 0 38px color-mix(in srgb,var(--accent) 28%,transparent)}
.fx #art{perspective:1300px}.fx .scene{transform-style:preserve-3d}
.L-flip #narrator{left:auto;right:30px}.L-flip #buddy{right:auto;left:40px}.L-flip #brand{left:auto;right:60px}.L-flip #logo{right:auto;left:56px}
.L-broadcast #cap{left:0;right:0;top:1630px;height:210px;background:var(--capbg,rgba(10,8,6,.85));border-top:6px solid var(--accent)}.L-broadcast .capline{padding:0 56px}.L-broadcast .capline span{background:transparent;border:0;border-radius:0;max-width:940px;padding:0 8px}
.L-bigtop .stitle{font-size:74px;line-height:1.08}.L-bigtop #title{top:105px;height:210px}.L-bigtop #art{top:350px;height:760px}.L-bigtop #narrator{transform:scale(.85);transform-origin:left bottom}
"""

SAMI = """<svg id="narrator" viewBox="0 0 400 640" style="overflow:visible"><ellipse cx="200" cy="626" rx="95" ry="12" fill="rgba(0,0,0,.35)"/>
<g id="sq"><g id="inner">
<g id="legL"><line x1="180" y1="430" x2="170" y2="590" stroke="var(--paper)" stroke-width="16" stroke-linecap="round"/></g>
<g id="legR"><line x1="220" y1="430" x2="232" y2="590" stroke="var(--paper)" stroke-width="16" stroke-linecap="round"/></g>
<ellipse cx="160" cy="598" rx="26" ry="11" fill="var(--accent)"/><ellipse cx="244" cy="598" rx="26" ry="11" fill="var(--accent)"/>
<g id="armL"><line x1="200" y1="232" x2="200" y2="312" stroke="var(--paper)" stroke-width="15" stroke-linecap="round"/><g id="foreL"><line x1="200" y1="312" x2="200" y2="382" stroke="var(--paper)" stroke-width="15" stroke-linecap="round"/><circle cx="200" cy="386" r="13" fill="var(--accent)"/></g></g>
<path d="M146 226 L254 226 L270 450 L130 450 Z" fill="var(--paper)" stroke="var(--accent)" stroke-width="4"/>
<path d="M200 226 L200 450" stroke="var(--accent)" stroke-width="3"/><rect x="214" y="300" width="34" height="40" rx="5" fill="none" stroke="var(--accent)" stroke-width="3"/>
<g id="armR"><line x1="200" y1="232" x2="200" y2="312" stroke="var(--paper)" stroke-width="15" stroke-linecap="round"/><g id="foreR"><line x1="200" y1="312" x2="200" y2="382" stroke="var(--paper)" stroke-width="15" stroke-linecap="round"/><circle cx="200" cy="386" r="13" fill="var(--accent)"/></g></g>
<g id="headG"><circle cx="200" cy="140" r="56" fill="#2a1d14" stroke="var(--paper)" stroke-width="12"/>
<path d="M142 124 C150 70 250 70 258 124 Z" fill="var(--accent)"/><rect x="196" y="100" width="76" height="16" rx="6" fill="var(--accent)" transform="rotate(-6 200 108)"/>
<g><ellipse class="eye" cx="180" cy="148" rx="7" ry="9" fill="var(--paper)"/><ellipse class="eye" cx="222" cy="148" rx="7" ry="9" fill="var(--paper)"/></g><path d="M186 172 Q200 184 214 172" fill="none" stroke="var(--paper)" stroke-width="6" stroke-linecap="round"/></g>
</g></g></svg>"""

NURO = """<svg id="buddy" viewBox="0 0 360 420" style="overflow:visible"><g id="bFloat"><ellipse class="glow" cx="180" cy="400" rx="80" ry="12" fill="var(--accent2)" opacity=".25"/>
<g id="bBody">
<g id="bArmL"><line x1="110" y1="215" x2="62" y2="268" stroke="var(--paper)" stroke-width="16" stroke-linecap="round"/><circle cx="58" cy="274" r="12" fill="var(--accent2)"/></g>
<g id="bArmR"><line x1="250" y1="215" x2="298" y2="268" stroke="var(--paper)" stroke-width="16" stroke-linecap="round"/><circle cx="302" cy="274" r="12" fill="var(--accent2)"/></g>
<ellipse cx="180" cy="285" rx="78" ry="86" fill="var(--paper)" stroke="var(--accent)" stroke-width="5"/>
<circle class="glow" cx="180" cy="290" r="22" fill="var(--accent2)" opacity=".85"/>
<line x1="180" y1="60" x2="180" y2="30" stroke="var(--paper)" stroke-width="8"/><circle class="glow" cx="180" cy="24" r="12" fill="var(--accent2)"/>
<rect x="92" y="60" width="176" height="130" rx="52" fill="var(--paper)" stroke="var(--accent)" stroke-width="5"/>
<rect x="110" y="86" width="140" height="78" rx="34" fill="#0b1a24"/>
<ellipse class="eye" cx="152" cy="125" rx="15" ry="18" fill="var(--accent2)"/><ellipse class="eye" cx="208" cy="125" rx="15" ry="18" fill="var(--accent2)"/>
</g></g></svg>"""

BLOB = """<svg id="buddy" viewBox="0 0 360 420" style="overflow:visible"><g id="bFloat"><ellipse class="glow" cx="180" cy="402" rx="90" ry="12" fill="var(--accent2)" opacity=".25"/>
<g id="bBody">
<g id="bArmL"><line x1="110" y1="215" x2="66" y2="262" stroke="var(--accent2)" stroke-width="22" stroke-linecap="round"/></g>
<g id="bArmR"><line x1="250" y1="215" x2="294" y2="262" stroke="var(--accent2)" stroke-width="22" stroke-linecap="round"/></g>
<path d="M60 330 C40 190 120 100 180 100 C240 100 320 190 300 330 C296 392 250 402 180 402 C110 402 64 392 60 330Z" fill="var(--paper)" stroke="var(--accent)" stroke-width="6"/>
<path d="M120 112 L104 62 L152 100Z M240 112 L256 62 L208 100Z" fill="var(--accent)"/>
<ellipse class="eye" cx="140" cy="230" rx="22" ry="28" fill="var(--ink)"/><ellipse class="eye" cx="220" cy="230" rx="22" ry="28" fill="var(--ink)"/>
<circle cx="148" cy="220" r="7" fill="#fff"/><circle cx="228" cy="220" r="7" fill="#fff"/>
<path d="M150 300 Q180 326 210 300" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linecap="round"/>
<ellipse cx="108" cy="285" rx="16" ry="9" fill="var(--hot)" opacity=".5"/><ellipse cx="252" cy="285" rx="16" ry="9" fill="var(--hot)" opacity=".5"/>
</g></g></svg>"""


def shell(spec_json: str, lay: str = 'classic', buddy: str = 'nuro') -> str:
    BUD = BLOB if buddy == 'blob' else NURO
    gsap = (HERE.parent / "node_modules/gsap/dist/gsap.min.js").read_text()
    js = (HERE / "engine.js").read_text().replace("__SPEC__", spec_json)
    gl = '"gl":true' in spec_json.replace(" ", "")
    GLJS = ("<script>" + (HERE / "vendor/three.iife.js").read_text() + "</script><script>" + (HERE / "vendor/hero3d.js").read_text() + "</script>") if gl else ""
    GLDIV = '<div id="gl"></div>' if gl else ""
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>{CSS}#gl{{position:absolute;left:0;top:0;width:1080px;height:1920px;opacity:.9;pointer-events:none;z-index:1}}</style></head><body>
<div id="stage" class="L-{lay}"><div id="bg"></div>{GLDIV}<div id="tracker"></div><div id="brand"></div><img id="logo"/>
<div id="title"></div><div id="art"></div><div id="characters">{SAMI}{BUD}</div><div id="cap"></div></div>
{GLJS}<script>{gsap}</script><script>{js}</script></body></html>"""


def build(spec: dict) -> str:
    th = spec.get("theme")
    if isinstance(th, str):
        th = THEMES.get(th, THEMES["night_lab"])
    elif isinstance(th, dict) and "preset" in th:
        base = dict(THEMES.get(th["preset"], THEMES["night_lab"]))
        base["vars"] = {**base["vars"], **th.get("vars", {})}
        if "motif" in th:
            base["motif"] = th["motif"]
        th = base
    spec["theme"] = th or THEMES["night_lab"]
    logo = spec.get("brand", {}).get("logo_file")
    if logo and pathlib.Path(logo).exists():
        spec["brand"]["logo"] = "data:image/png;base64," + base64.b64encode(pathlib.Path(logo).read_bytes()).decode()
    return shell(json.dumps(spec, ensure_ascii=False), spec.get('layout', 'classic'), (spec.get('chars') or {}).get('buddy', 'nuro'))


if __name__ == "__main__":
    spec = json.load(open(sys.argv[1]))
    pathlib.Path(sys.argv[2]).write_text(build(spec))
