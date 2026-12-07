#!/usr/bin/env node
/**
 * keynote-3d v3 Continuous-World Cinema single-HTML bundler (zero dependencies).
 * Usage: node keynote-3d/scripts/build.mjs <storyboard.json> <output.html>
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
  if (!s.id || !s.title || !Array.isArray(s.beats) || !Array.isArray(s.cameraBeats) || s.beats.length !== s.cameraBeats.length) {
    throw new Error(`Invalid scene entry (beats and cameraBeats must match 1:1): ${s.id}`);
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
  --bg:#0a0d14;
  --paper:#f6f3ec;
  --amber:#e8ba78;
  --soft:rgba(246,243,236,.80);
  --dim:rgba(246,243,236,.62);
  --rule:rgba(246,243,236,.16);
}
*{box-sizing:border-box}
html,body{margin:0;width:100%;height:100%;overflow:hidden;background:var(--bg);color:var(--paper);font-family:"Pretendard Variable","Pretendard","Apple SD Gothic Neo","Malgun Gothic","Noto Sans KR",-apple-system,sans-serif;-webkit-font-smoothing:antialiased;word-break:keep-all}
#stage{position:fixed;inset:0;width:100vw;height:100vh;display:block;background:var(--bg)}
body.blackout{background:#000!important}
body.blackout>*{visibility:hidden!important}

/* Atmospheric directional scrim — gentle cinema legibility without ever boxing the 3D world */
#scrim{position:fixed;inset:0;z-index:2;pointer-events:none;background:linear-gradient(90deg,rgba(8,10,16,.66) 0%,rgba(8,10,16,.28) 34%,rgba(8,10,16,0) 60%);transition:opacity .5s ease}
#scrim.right{background:linear-gradient(270deg,rgba(8,10,16,.68) 0%,rgba(8,10,16,.30) 34%,rgba(8,10,16,0) 60%)}
#scrim.bottom{background:linear-gradient(0deg,rgba(8,10,16,.72) 0%,rgba(8,10,16,.24) 34%,rgba(8,10,16,0) 58%)}

#typography{position:fixed;left:6.2vw;top:50%;transform:translateY(-50%);width:min(640px,45vw);z-index:4;pointer-events:none;transition:opacity .48s ease,transform .56s cubic-bezier(.16,.84,.24,1)}
#typography.right{left:auto;right:6.2vw;text-align:right}
#typography.bottom{left:6.2vw;top:auto;bottom:9.5vh;transform:none;width:min(760px,62vw)}
#typography.in-transit{opacity:0;transform:translateY(calc(-50% + 14px))}
#typography.bottom.in-transit{opacity:0;transform:translateY(16px)}

.kicker{font-size:13px;font-weight:600;letter-spacing:.12em;color:var(--amber);margin-bottom:14px;text-shadow:0 2px 14px rgba(0,0,0,.45)}
#headline{margin:0;font-size:clamp(38px,4.2vw,68px);line-height:1.18;letter-spacing:-.025em;font-weight:600;color:var(--paper);text-shadow:0 4px 28px rgba(0,0,0,.42)}
#headline .line{display:block}
#headline .w{display:inline-block;opacity:0;transform:translate3d(0,20px,0);animation:wordrise .72s cubic-bezier(.16,.84,.24,1) forwards;animation-delay:calc(var(--i)*65ms)}
#subline{margin:18px 0 0;font-size:clamp(17px,1.42vw,22px);line-height:1.56;color:var(--soft);font-weight:400;opacity:0;text-shadow:0 2px 18px rgba(0,0,0,.42)}
#subline.in{animation:fadeup .68s .24s ease forwards}
#points{list-style:none;margin:24px 0 0;padding:2px 0 2px 16px;border-left:1px solid rgba(232,186,120,.48);font-size:clamp(14px,1.02vw,17px);line-height:1.72;color:var(--dim);display:flex;flex-direction:column;gap:4px;text-shadow:0 2px 14px rgba(0,0,0,.45)}
#typography.right #points{padding:2px 16px 2px 0;border-left:none;border-right:1px solid rgba(232,186,120,.48)}
#points li{opacity:0;transform:translateY(10px);animation:fadeup .56s ease forwards;animation-delay:calc(.38s + var(--i)*100ms)}
body.quick #headline .w,body.quick #subline,body.quick #points li{animation-duration:.01s!important;animation-delay:0s!important;opacity:1;transform:none}
@keyframes wordrise{to{opacity:1;transform:translate3d(0,0,0)}}
@keyframes fadeup{to{opacity:1;transform:translateY(0)}}

/* Ultra-thin cinema HUD */
.hud{position:fixed;z-index:5;color:rgba(246,243,236,.72);font-size:13px;letter-spacing:.08em;pointer-events:none;font-variant-numeric:tabular-nums;text-shadow:0 2px 12px rgba(0,0,0,.5)}
#sceneNo{top:26px;left:32px}
#beatDots{top:31px;right:34px;display:flex;gap:8px;align-items:center}
#beatDots i{width:20px;height:2px;background:rgba(246,243,236,.24);transition:background .28s,width .28s}
#beatDots i.on{width:34px;background:var(--amber)}
#progress{position:fixed;left:0;bottom:0;height:2px;width:100%;z-index:6;background:rgba(246,243,236,.08)}
#progress i{display:block;height:100%;width:0;background:var(--amber);transition:width .35s ease}

#controls{position:fixed;right:26px;bottom:22px;z-index:8;display:flex;align-items:center;gap:2px;padding:5px 8px;border:1px solid var(--rule);border-radius:3px;background:rgba(10,13,20,.56);backdrop-filter:blur(12px);color:rgba(246,243,236,.74);font-size:12px;line-height:1;opacity:.62;transition:opacity .2s}
#controls:hover{opacity:1}
#controls button{border:0;background:transparent;color:inherit;font:inherit;padding:6px 8px;border-radius:2px;cursor:pointer}
#controls button:hover{background:rgba(246,243,236,.12);color:var(--paper)}
#controls button.on{color:var(--amber)}
#controls .sep{opacity:.28;padding:0 2px}
#controls #pos{min-width:34px;text-align:center;font-variant-numeric:tabular-nums;color:var(--paper)}

.panel{position:fixed;z-index:10;background:rgba(10,13,20,.90);border:1px solid var(--rule);box-shadow:0 24px 64px rgba(0,0,0,.55);backdrop-filter:blur(18px);border-radius:4px;color:var(--paper);transition:opacity .2s,transform .2s}
.hidden{opacity:0;pointer-events:none;transform:translateY(10px)}
#notes{top:72px;right:28px;width:min(400px,86vw);max-height:72vh;overflow:auto;padding:24px}
#notes h2,#overview h2,#helpModal h2{font-size:14px;font-weight:700;margin:0 0 16px;padding-bottom:12px;border-bottom:1px solid var(--rule);color:var(--amber);letter-spacing:.06em}
#notes li{margin:0 0 12px 18px;line-height:1.6;font-size:14px;color:var(--soft)}
#overview{inset:7vh 6vw;padding:28px;overflow:auto}
#overview .grid{display:grid;gap:18px}
#overview button{text-align:left;border:1px solid var(--rule);border-radius:3px;background:rgba(246,243,236,.03);padding:12px;color:var(--paper);cursor:pointer;transition:border-color .18s}
#overview button:hover{border-color:var(--amber)}
#overview .ov-thumb{display:block;width:100%;aspect-ratio:16/9;object-fit:cover;background:#0a0d14;margin-bottom:12px;border:1px solid rgba(246,243,236,.08)}
#overview b{display:block;font-size:14px;margin-bottom:5px;color:var(--paper)}
#overview span{display:block;font-size:13px;color:var(--soft);line-height:1.45;margin-bottom:6px}
#overview em{display:block;font-style:normal;font-size:11px;color:var(--amber);letter-spacing:.04em}
#helpModal{right:28px;bottom:70px;width:min(410px,88vw);padding:22px}
#helpModal dl{display:grid;grid-template-columns:110px 1fr;gap:8px 14px;margin:0;font-size:13px;line-height:1.5}
#helpModal dt{color:var(--amber);font-weight:600;font-variant-numeric:tabular-nums}
#helpModal dd{margin:0;color:var(--soft)}

#fallback{position:fixed;inset:0;display:none;place-items:center;background:var(--bg);z-index:20;padding:40px;overflow:auto}
.fb-inner{max-width:960px;width:100%}
.fb-msg{color:var(--soft);margin:8px 0 28px}
.fb-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px}
.fb-card{border:1px solid var(--rule);padding:20px;background:rgba(246,243,236,.03)}
.fb-card span{font-size:12px;color:var(--amber);display:block;margin-bottom:8px}
.fb-card h3{margin:0 0 8px;font-size:20px}
.fb-card p{margin:0;font-size:14px;color:var(--soft);line-height:1.5}

@media(max-width:860px){
  #typography,#typography.right,#typography.bottom{left:7vw;right:7vw;width:auto;text-align:left;top:14vh;bottom:auto;transform:none}
  #typography.right #points{padding:2px 0 2px 16px;border-right:none;border-left:1px solid rgba(232,186,120,.48)}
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
<nav id="controls" aria-label="시네마 키노트 제어">
  <button id="prevBtn" aria-label="이전">‹</button><span id="pos">1.1</span><button id="nextBtn" aria-label="다음">›</button><span class="sep">·</span><button id="ovBtn">장소</button><button id="noteBtn">노트</button><button id="autoBtn">자동 비행</button><button id="muteBtn">음</button><button id="helpBtn">?</button>
</nav>
<aside id="notes" class="panel hidden"><h2>발표자 노트</h2><ul id="notesList"></ul></aside>
<section id="overview" class="panel hidden"><h2>연속 공간 — ${story.scenes.length}개 장소</h2><div class="grid" id="ovGrid"></div></section>
<section id="helpModal" class="panel hidden"><h2>단축키</h2><dl>
  <dt>→ / Space</dt><dd>다음 비트 · 다음 장소로 카메라 비행</dd>
  <dt>←</dt><dd>이전 장소·비트로 되돌아 비행</dd>
  <dt>1 ~ ${story.scenes.length}</dt><dd>해당 장소로 연속 카메라 이동</dd>
  <dt>O / N</dt><dd>실시간 3D 장소 개요 / 발표자 노트</dd>
  <dt>M / A</dt><dd>공간 음향 토글 / 원테이크 자동 비행</dd>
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
console.log(`OK  ${outPath}  places=${story.scenes.length}  bytes=${stat.size}`);
