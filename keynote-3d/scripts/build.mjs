#!/usr/bin/env node
/**
 * keynote-3d single-HTML bundler (zero external dependencies).
 * Usage: node keynote-3d/scripts/build.mjs <storyboard.json> <output.html>
 * Inlines editorial cinema CSS + keynote3d-engine.js + storyboard JSON into one offline HTML file.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const enginePath = path.resolve(here, '../engine/keynote3d-engine.js');

const [inArg, outArg] = process.argv.slice(2);
if (!inArg || !outArg) {
  console.error('Usage: node scripts/build.mjs <storyboard.json> <output.html>');
  process.exit(2);
}

const storyPath = path.resolve(inArg);
const outPath = path.resolve(outArg);
const story = JSON.parse(await fs.readFile(storyPath, 'utf8'));
const engineJs = await fs.readFile(enginePath, 'utf8');

if (!Array.isArray(story.scenes) || story.scenes.length === 0) {
  throw new Error('storyboard.scenes must be a non-empty array');
}
for (const s of story.scenes) {
  if (!s.id || !s.title || !Array.isArray(s.beats) || s.beats.length === 0) {
    throw new Error(`Invalid scene entry: ${JSON.stringify(s.id)}`);
  }
}

const escTitle = String(story.title || 'keynote-3d').replace(/[<>&"]/g, m => ({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[m]));
const safeJson = JSON.stringify(story).replace(/<\//g, '<\\/');

const html = `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escTitle}</title>
<style>
:root{
  --bg:#080a0f;
  --paper:#f5f2ea;
  --amber:#e6b267;
  --soft:rgba(245,242,234,.74);
  --dim:rgba(245,242,234,.56);
  --rule:rgba(245,242,234,.14);
}
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:var(--bg);color:var(--paper);font-family:"Pretendard Variable","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",-apple-system,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all}
#stage{position:fixed;inset:0;width:100vw;height:100vh;display:block;background:var(--bg)}
body.blackout{background:#000!important}
body.blackout>*{visibility:hidden!important}

/* Directional cinema reading scrim — protects Korean typography without dulling the 3D sculpture */
#scrim{position:fixed;inset:0;z-index:2;pointer-events:none;background:linear-gradient(90deg,rgba(7,9,14,.84) 0%,rgba(7,9,14,.48) 38%,rgba(7,9,14,0) 62%);transition:opacity .45s ease}
#scrim.right{background:linear-gradient(270deg,rgba(7,9,14,.88) 0%,rgba(7,9,14,.56) 38%,rgba(7,9,14,0) 64%)}

#typography{position:fixed;left:6.5vw;top:50%;transform:translateY(-50%);width:min(660px,44vw);z-index:4;pointer-events:none;perspective:900px}
#typography.right{left:auto;right:6.5vw;text-align:right}
.kicker{font-size:14px;font-weight:600;letter-spacing:.08em;color:var(--amber);margin-bottom:16px;display:inline-block}
#headline{margin:0;font-size:clamp(40px,4.5vw,74px);line-height:1.15;letter-spacing:-.028em;font-weight:700;color:var(--paper)}
#headline .line{display:block}
#headline .w{display:inline-block;opacity:0;transform:translate3d(0,26px,0);animation:wordrise .72s cubic-bezier(.16,.84,.24,1) forwards;animation-delay:calc(var(--i)*70ms)}
#subline{margin:22px 0 0;font-size:clamp(18px,1.5vw,24px);line-height:1.52;color:var(--soft);font-weight:400;opacity:0}
#subline.in{animation:fadeup .65s .28s ease forwards}
#points{list-style:none;margin:30px 0 0;padding:4px 0 4px 18px;border-left:1px solid rgba(230,178,103,.42);font-size:clamp(15px,1.08vw,18px);line-height:1.72;color:var(--dim);display:flex;flex-direction:column;gap:6px}
#typography.right #points{padding:4px 18px 4px 0;border-left:none;border-right:1px solid rgba(230,178,103,.42)}
#points li{opacity:0;transform:translateY(12px);animation:fadeup .56s ease forwards;animation-delay:calc(.44s + var(--i)*110ms)}
body.quick #headline .w,body.quick #subline,body.quick #points li{animation-duration:.01s!important;animation-delay:0s!important;opacity:1;transform:none}
@keyframes wordrise{to{opacity:1;transform:translate3d(0,0,0)}}
@keyframes fadeup{to{opacity:1;transform:translateY(0)}}

/* Ultra-thin architectural stage chrome */
.hud{position:fixed;z-index:5;color:rgba(245,242,234,.66);font-size:13px;letter-spacing:.08em;pointer-events:none;font-variant-numeric:tabular-nums}
#sceneNo{top:26px;left:32px}
#beatDots{top:31px;right:34px;display:flex;gap:8px;align-items:center}
#beatDots i{width:22px;height:2px;background:rgba(245,242,234,.20);transition:background .28s,width .28s}
#beatDots i.on{width:34px;background:var(--amber)}
#progress{position:fixed;left:0;bottom:0;height:2px;width:100%;z-index:6;background:rgba(245,242,234,.07)}
#progress i{display:block;height:100%;width:0;background:var(--amber);transition:width .16s linear}

#controls{position:fixed;right:26px;bottom:22px;z-index:8;display:flex;align-items:center;gap:2px;padding:5px 8px;border:1px solid var(--rule);border-radius:3px;background:rgba(10,13,20,.62);backdrop-filter:blur(12px);color:rgba(245,242,234,.68);font-size:12px;line-height:1;opacity:.62;transition:opacity .2s}
#controls:hover{opacity:1}
#controls button{border:0;background:transparent;color:inherit;font:inherit;padding:6px 8px;border-radius:2px;cursor:pointer;letter-spacing:.02em}
#controls button:hover{background:rgba(245,242,234,.10);color:var(--paper)}
#controls button.on{color:var(--amber)}
#controls .sep{opacity:.28;padding:0 2px}
#controls #pos{min-width:34px;text-align:center;font-variant-numeric:tabular-nums;color:var(--paper)}
#txTag{font-size:11px;color:var(--amber);padding:0 6px;letter-spacing:.04em;opacity:.85}

.panel{position:fixed;z-index:10;background:rgba(10,13,20,.92);border:1px solid var(--rule);box-shadow:0 24px 64px rgba(0,0,0,.55);backdrop-filter:blur(18px);border-radius:4px;color:var(--paper);transition:opacity .2s,transform .2s}
.hidden{opacity:0;pointer-events:none;transform:translateY(10px)}
#notes{top:72px;right:28px;width:min(400px,86vw);max-height:72vh;overflow:auto;padding:24px}
#notes h2,#overview h2,#helpModal h2{font-size:14px;font-weight:700;margin:0 0 16px;padding-bottom:12px;border-bottom:1px solid var(--rule);color:var(--amber);letter-spacing:.05em}
#notes li{margin:0 0 12px 18px;line-height:1.6;font-size:14px;color:var(--soft)}
#overview{inset:7vh 6vw;padding:28px;overflow:auto}
#overview .grid{display:grid;gap:18px}
#overview button{text-align:left;border:1px solid var(--rule);border-radius:3px;background:rgba(245,242,234,.03);padding:12px;color:var(--paper);cursor:pointer;transition:border-color .18s}
#overview button:hover{border-color:var(--amber)}
#overview .ov-thumb{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0b0e16;margin-bottom:12px;border:1px solid rgba(245,242,234,.08)}
#overview b{display:block;font-size:14px;margin-bottom:5px;color:var(--paper)}
#overview span{display:block;font-size:13px;color:var(--soft);line-height:1.45;margin-bottom:6px}
#overview em{display:block;font-style:normal;font-size:11px;color:var(--amber);letter-spacing:.04em}
#helpModal{right:28px;bottom:70px;width:min(420px,88vw);padding:22px}
#helpModal dl{display:grid;grid-template-columns:110px 1fr;gap:8px 14px;margin:0;font-size:13px;line-height:1.5}
#helpModal dt{color:var(--amber);font-weight:600;font-variant-numeric:tabular-nums}
#helpModal dd{margin:0;color:var(--soft)}

#fallback{position:fixed;inset:0;display:none;place-items:center;background:var(--bg);z-index:20;padding:40px;overflow:auto}
.fb-inner{max-width:960px;width:100%}
.fb-msg{color:var(--soft);margin:8px 0 28px}
.fb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.fb-card{border:1px solid var(--rule);padding:20px;background:rgba(245,242,234,.03)}
.fb-card span{font-size:12px;color:var(--amber);display:block;margin-bottom:8px}
.fb-card h3{margin:0 0 8px;font-size:20px}
.fb-card p{margin:0;font-size:14px;color:var(--soft);line-height:1.5}

@media(max-width:860px){
  #typography,#typography.right{left:7vw;right:7vw;width:auto;text-align:left;top:16vh;transform:none}
  #typography.right .kicker{flex-direction:row}
  #typography.right #points{padding:4px 0 4px 18px;border-right:none;border-left:1px solid rgba(230,178,103,.42)}
  #overview .grid{grid-template-columns:1fr!important}
}
</style>
</head>
<body>
<canvas id="stage"></canvas>
<div id="scrim" aria-hidden="true"></div>
<main id="typography" aria-live="polite">
  <div class="kicker" id="kicker"></div>
  <h1 id="headline"></h1>
  <p id="subline"></p>
  <ul id="points"></ul>
</main>
<div class="hud" id="sceneNo">01 / ${String(story.scenes.length).padStart(2, '0')}</div>
<div class="hud" id="beatDots"></div>
<div id="progress"><i></i></div>
<nav id="controls" aria-label="키노트 제어">
  <button id="prevBtn" aria-label="이전">‹</button><span id="pos">1.1</span><button id="nextBtn" aria-label="다음">›</button><span class="sep">·</span><span id="txTag">fade</span><span class="sep">·</span><button id="ovBtn">개요</button><button id="noteBtn">노트</button><button id="autoBtn">자동</button><button id="muteBtn">음</button><button id="helpBtn">?</button>
</nav>
<aside id="notes" class="panel hidden"><h2>발표자 노트</h2><ul id="notesList"></ul></aside>
<section id="overview" class="panel hidden"><h2>장면 개요</h2><div class="grid" id="ovGrid"></div></section>
<section id="helpModal" class="panel hidden"><h2>단축키</h2><dl>
  <dt>→ / Space</dt><dd>다음 비트 · 장면 이동</dd>
  <dt>←</dt><dd>이전 비트</dd>
  <dt>0 ~ 9</dt><dd>GLSL 전환 10종 즉시 미리보기</dd>
  <dt>O / N</dt><dd>실시간 3D 개요 / 발표자 노트</dd>
  <dt>M / A</dt><dd>절차적 사운드 토글 / 자동 재생</dd>
  <dt>F / .</dt><dd>전체화면 / 무대 블랙아웃</dd>
</dl></section>
<div id="fallback"></div>
<script>window.__KEYNOTE3D_CONFIG__=${safeJson};</script>
<script>
${engineJs}
</script>
</body>
</html>
`;

await fs.mkdir(path.dirname(outPath), { recursive: true });
await fs.writeFile(outPath, html, 'utf8');
const stat = await fs.stat(outPath);
console.log(`OK  ${outPath}  scenes=${story.scenes.length}  bytes=${stat.size}`);
