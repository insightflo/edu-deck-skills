/* keynote3d-engine.js — Keynote-3D v3 Continuous-World Cinema WebGL2 Engine
   Zero external dependencies · Single Unified 3D Architectural World (z: +8 -> -480) ·
   Procedural Atmospheric Sky + Mie Sun + Horizon Mountains · World-Space Concrete/Stone/Bronze PBR ·
   Animated Mirror Water & Ocean Reflections · Volumetric Sunbeams · Half-Res HDR Bloom + ACES ·
   Continuous Spline Camera Fly-Through (One-Take Cinema Journey) · Adaptive Spatial Web Audio. */
(function(){
'use strict';

const cfg = window.__KEYNOTE3D_CONFIG__ || {};
const STORYBOARD = cfg.scenes || [];
const TITLE = cfg.title || '빛의 회랑 — Continuous 3D Cinema Keynote';
const Q = new URLSearchParams(location.search);
const QUICK = Q.has('quick');
const HEADLESS = Q.has('headless') || Q.get('headless') === '1' || navigator.webdriver;
const REDUCED = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (QUICK || REDUCED) document.body.classList.add('quick');

const TAU = Math.PI * 2;
const DEG = Math.PI / 180;
const $ = s => document.querySelector(s);
const canvas = $('#stage');

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smoothstep = (e0, e1, x) => { const t = clamp((x - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t); };
const easeInOutCubic = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeInOutQuint = t => t < 0.5 ? 16 * t * t * t * t * t : 1 - Math.pow(-2 * t + 2, 5) / 2;
const fract = v => v - Math.floor(v);
const rand = i => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453123);

const add3 = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul3 = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function m4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const c4 = c * 4, b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
    o[c4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
    o[c4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
    o[c4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    o[c4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return o;
}
function m4inv(m) {
  const o = new Float32Array(16);
  const a00=m[0],a01=m[1],a02=m[2],a03=m[3], a10=m[4],a11=m[5],a12=m[6],a13=m[7];
  const a20=m[8],a21=m[9],a22=m[10],a23=m[11], a30=m[12],a31=m[13],a32=m[14],a33=m[15];
  const b00=a00*a11-a01*a10, b01=a00*a12-a02*a10, b02=a00*a13-a03*a10;
  const b03=a01*a12-a02*a11, b04=a01*a13-a03*a11, b05=a02*a13-a03*a12;
  const b06=a20*a31-a21*a30, b07=a20*a32-a22*a30, b08=a20*a33-a23*a30;
  const b09=a21*a32-a22*a31, b10=a21*a33-a23*a31, b11=a22*a33-a23*a32;
  let det = b00*b11 - b01*b10 + b02*b09 + b03*b08 - b04*b07 + b05*b06;
  if (!det) return o;
  det = 1 / det;
  o[0]=(a11*b11-a12*b10+a13*b09)*det; o[1]=(a02*b10-a01*b11-a03*b09)*det;
  o[2]=(a31*b05-a32*b04+a33*b03)*det; o[3]=(a22*b04-a21*b05-a23*b03)*det;
  o[4]=(a12*b08-a10*b11-a13*b07)*det; o[5]=(a00*b11-a02*b08+a03*b07)*det;
  o[6]=(a32*b02-a30*b05-a33*b01)*det; o[7]=(a20*b05-a22*b02+a23*b01)*det;
  o[8]=(a10*b10-a11*b08+a13*b06)*det; o[9]=(a01*b08-a00*b10-a03*b06)*det;
  o[10]=(a30*b04-a31*b02+a33*b00)*det; o[11]=(a21*b02-a20*b04-a23*b00)*det;
  o[12]=(a11*b07-a10*b09-a12*b06)*det; o[13]=(a00*b09-a01*b07+a02*b06)*det;
  o[14]=(a31*b01-a30*b03-a32*b00)*det; o[15]=(a20*b03-a21*b01+a22*b00)*det;
  return o;
}
function trs(x, y, z, rx, ry, rz, sx, sy, sz) {
  const cx = Math.cos(rx), sxr = Math.sin(rx);
  const cy = Math.cos(ry), syr = Math.sin(ry);
  const cz = Math.cos(rz), szr = Math.sin(rz);
  const m00 = cy * cz + syr * sxr * szr, m01 = cx * szr, m02 = -syr * cz + cy * sxr * szr;
  const m10 = -cy * szr + syr * sxr * cz, m11 = cx * cz, m12 = syr * szr + cy * sxr * cz;
  const m20 = syr * cx, m21 = -sxr, m22 = cy * cx;
  return new Float32Array([
    m00 * sx, m01 * sx, m02 * sx, 0,
    m10 * sy, m11 * sy, m12 * sy, 0,
    m20 * sz, m21 * sz, m22 * sz, 0,
    x, y, z, 1
  ]);
}
function perspective(fov, aspect, near, far) {
  const f = 1 / Math.tan(fov * DEG * 0.5), nf = 1 / (near - far);
  return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
}
function lookAt(eye, target, up) {
  const z = norm3(sub3(eye, target));
  const x = norm3(cross3(up, z));
  const y = cross3(z, x);
  return new Float32Array([
    x[0], y[0], z[0], 0,
    x[1], y[1], z[1], 0,
    x[2], y[2], z[2], 0,
    -dot3(x, eye), -dot3(y, eye), -dot3(z, eye), 1
  ]);
}

function showFallback(reason) {
  const fb = $('#fallback');
  if (!fb) return;
  const list = STORYBOARD.map((s, i) =>
    `<div class="fb-card"><span>${String(i + 1).padStart(2, '0')} · ${s.title}</span><h3>${s.beats[0].headline.replace(/\n/g, ' ')}</h3><p>${s.beats[0].sub}</p></div>`
  ).join('');
  fb.innerHTML = `<div class="fb-inner"><h2>${TITLE}</h2><p class="fb-msg">${reason}</p><div class="fb-grid">${list}</div></div>`;
  fb.style.display = 'grid';
  window.ready = true;
}

const gl = canvas.getContext('webgl2', {
  preserveDrawingBuffer: HEADLESS,
  antialias: true,
  alpha: false,
  powerPreference: 'high-performance'
});
if (!gl) {
  showFallback('이 환경에서는 WebGL2 실시간 3D 가속을 사용할 수 없어 정적 요약 보기로 전환했습니다.');
  return;
}

function compile(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader error');
  return s;
}
function createProg(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link error');
  return p;
}
function getUniforms(p, names) {
  const o = {};
  for (const n of names) o[n] = gl.getUniformLocation(p, n);
  return o;
}

// ── 1. Procedural Atmospheric Sky + Mie Sun + Misty Horizon Mountains ──
const quadVS = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const skyFS = `#version 300 es
precision highp float;
uniform mat4 uInvVP;
uniform vec3 uCamPos, uSunDir, uZenith, uMidSky, uHorizon, uSunColor;
uniform float uTime, uJourney;
in vec2 vUv;
out vec4 outColor;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1,0)), f.x), mix(hash(i + vec2(0,1)), hash(i + vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for(int i = 0; i < 4; i++){ v += a * noise(p); p = p * 2.04 + vec2(13.1, 7.7); a *= 0.5; }
  return v;
}

void main(){
  vec4 ndc = vec4(vUv * 2.0 - 1.0, 1.0, 1.0);
  vec4 wp = uInvVP * ndc;
  vec3 rd = normalize(wp.xyz / wp.w - uCamPos);

  float h = clamp(rd.y, -0.25, 1.0);
  // Smooth continuous multi-band atmospheric gradient
  vec3 sky = mix(uHorizon, uMidSky, smoothstep(-0.02, 0.24, h));
  sky = mix(sky, uZenith, smoothstep(0.18, 0.78, h));

  // Subtle high-altitude cirrus cloud wisps
  if (rd.y > 0.02) {
    vec2 cloudUV = rd.xz / (rd.y + 0.22) * 0.75 + vec2(uTime * 0.008, -uTime * 0.005);
    float c = smoothstep(0.46, 0.84, fbm(cloudUV * 1.4));
    float cFade = smoothstep(0.02, 0.22, rd.y) * smoothstep(0.88, 0.28, rd.y);
    sky = mix(sky, mix(uHorizon * 1.18, uSunColor * 0.95, 0.45), c * cFade * 0.28);
  }

  // Radiant Sun + Mie Atmospheric Scattering Halo
  vec3 sunD = normalize(uSunDir);
  float sunCos = max(dot(rd, sunD), 0.0);
  float mieWide = pow(sunCos, 5.0) * 0.42;
  float mieTight = pow(sunCos, 42.0) * 0.85;
  float sunDisc = smoothstep(0.9978, 0.9993, sunCos) * 2.6;
  sky += uSunColor * (mieWide + mieTight + sunDisc) * smoothstep(-0.10, 0.04, rd.y);

  // Warm horizon atmospheric glow band
  float hBand = exp(-abs(rd.y - 0.01) * 14.0);
  sky += uSunColor * hBand * (0.22 + 0.25 * pow(sunCos, 3.0));

  // Layered distant atmospheric mountain silhouettes (gives real spatial scale beyond portals)
  float az = atan(rd.x, -rd.z);
  float ridgeFar = 0.055 + 0.036 * sin(az * 2.3 + 0.4) + 0.022 * sin(az * 5.7 - 1.1) + 0.012 * fbm(vec2(az * 4.0, 1.3));
  float ridgeNear = 0.026 + 0.024 * sin(az * 3.4 - 0.8) + 0.014 * sin(az * 7.1 + 2.2);
  // Carve a calm valley right along center -Z so the sun reflects straight across the open sea
  float valley = smoothstep(0.08, 0.58, abs(az));
  ridgeFar *= (0.28 + 0.72 * valley);
  ridgeNear *= (0.12 + 0.88 * valley);

  float mFar = smoothstep(ridgeFar + 0.004, ridgeFar - 0.002, rd.y) * step(-0.02, rd.y);
  vec3 mFarCol = mix(uHorizon * 0.62, uMidSky * 0.48, 0.35) + uSunColor * pow(sunCos, 4.0) * 0.14;
  sky = mix(sky, mFarCol, mFar * 0.82);

  float mNear = smoothstep(ridgeNear + 0.003, ridgeNear - 0.002, rd.y) * step(-0.02, rd.y);
  vec3 mNearCol = mix(uZenith * 0.48, uHorizon * 0.40, 0.45);
  sky = mix(sky, mNearCol, mNear * 0.88);

  // Below horizon subtle atmospheric floor reflection haze
  if (rd.y < 0.0) {
    sky = mix(sky, uHorizon * 0.45, smoothstep(0.0, -0.18, rd.y));
  }
  outColor = vec4(sky, 1.0);
}`;

// ── 2. World-Space Architectural PBR Shader (Concrete / Stone / Bronze / Alabaster) ──
const archVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
uniform mat4 uModel, uView, uProj;
out vec3 vWorld;
out vec3 vNormal;
out vec3 vLocal;
void main(){
  vLocal = aPos;
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vec3 sx = vec3(length(uModel[0].xyz), length(uModel[1].xyz), length(uModel[2].xyz));
  mat3 rot = mat3(
    uModel[0].xyz / max(sx.x, 0.0001),
    uModel[1].xyz / max(sx.y, 0.0001),
    uModel[2].xyz / max(sx.z, 0.0001)
  );
  vNormal = normalize(rot * (aNormal / max(sx, vec3(0.0001))));
  gl_Position = uProj * uView * w;
}`;

const archFS = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
uniform vec3 uCamPos, uColor, uSunDir, uSunColor, uSkyAmbient, uHorizon, uZenith;
uniform float uMatType, uMetallic, uRoughness, uEmissive, uTime, uFogDensity;
out vec4 outColor;

const float PI = 3.14159265;
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1,0)), f.x), mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), f.x), f.y);
}
float triNoise(vec3 p, vec3 n){
  vec3 an = abs(n);
  an = an / (an.x + an.y + an.z + 0.0001);
  return noise2(p.yz * 1.6) * an.x + noise2(p.xz * 1.6) * an.y + noise2(p.xy * 1.6) * an.z;
}

vec3 ggx(vec3 N, vec3 V, vec3 L, vec3 rad, vec3 albedo, float metal, float rough){
  vec3 H = normalize(V + L);
  float NdotL = max(dot(N, L), 0.0);
  if (NdotL <= 0.0) return vec3(0.0);
  float NdotV = max(dot(N, V), 0.001);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);
  float a = rough * rough, a2 = a * a;
  float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / max(PI * d * d, 0.0001);
  float k = (rough + 1.0) * (rough + 1.0) * 0.125;
  float G = (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), albedo, metal);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
  vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
  return ((1.0 - F) * (1.0 - metal) * albedo / PI + spec) * rad * NdotL;
}

vec3 pointGlow(vec3 P, vec3 N, vec3 V, vec3 lp, vec3 lc, float radScale, vec3 albedo, float metal, float rough){
  vec3 d = lp - P;
  float d2 = dot(d, d);
  if (d2 > 1300.0) return vec3(0.0);
  float dist = sqrt(max(d2, 0.0001));
  vec3 L = d / dist;
  float atten = 1.0 / (1.0 + d2 * radScale);
  return ggx(N, V, L, lc * atten, albedo, metal, rough);
}

void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float camDist = length(uCamPos - vWorld);

  vec3 albedo = uColor;
  float rough = uRoughness;
  float metal = uMetallic;

  if (uMatType < 0.5) {
    // 0: Tadao Ando board-formed architectural concrete
    float grain = triNoise(vWorld * 1.4, N) * 0.65 + triNoise(vWorld * 5.2, N) * 0.35;
    float panelY = smoothstep(0.025, 0.0, abs(fract(vWorld.y / 1.8) - 0.5) - 0.482);
    float panelZ = smoothstep(0.022, 0.0, abs(fract(vWorld.z / 3.0) - 0.5) - 0.486);
    float seam = max(panelY, panelZ * 0.65);
    albedo *= (0.86 + grain * 0.24) * (1.0 - seam * 0.26);
    rough = clamp(uRoughness + (grain - 0.5) * 0.16, 0.35, 0.94);
  } else if (uMatType < 1.5) {
    // 1: Honed dark basalt / architectural stone floor with crisp sub-pixel joints
    float grain = noise2(vWorld.xz * 2.2) * 0.6 + noise2(vWorld.xz * 7.5) * 0.4;
    vec2 g = vWorld.xz / 2.8;
    vec2 fw = max(fwidth(g), vec2(0.001));
    vec2 j = abs(fract(g - 0.5) - 0.5) / fw;
    float joint = 1.0 - min(min(j.x, j.y), 1.0);
    albedo *= (0.88 + grain * 0.22) * (1.0 - joint * 0.32 * smoothstep(38.0, 4.0, camDist));
    rough = clamp(uRoughness + (grain - 0.5) * 0.18 + joint * 0.15, 0.18, 0.85);
  } else if (uMatType < 2.5) {
    // 2: Brushed architectural champagne bronze / weathered dark brass
    float brush = noise2(vec2(vWorld.x * 16.0 + vWorld.z * 16.0, vWorld.y * 2.5));
    albedo *= (0.90 + brush * 0.18);
    rough = clamp(uRoughness + (brush - 0.5) * 0.10, 0.12, 0.48);
  }

  // Analytical architectural ambient occlusion (grounded floor-wall contact + interior cave depth)
  float floorAO = mix(0.56, 1.0, smoothstep(0.0, 1.35, abs(vWorld.y)));
  float interiorMask = 1.0 - smoothstep(-60.0, -64.0, vWorld.z) * (1.0 - smoothstep(-94.0, -98.0, vWorld.z));
  float hemi = N.y * 0.5 + 0.5;
  vec3 ambSky = mix(uSkyAmbient * 0.48, uSkyAmbient * 1.38, hemi);
  vec3 lit = albedo * ambSky * floorAO * (1.0 - metal * 0.45);

  // Subtle environment specular bounce from sky & horizon
  vec3 R = reflect(-V, N);
  float envPow = mix(4.0, 26.0, 1.0 - rough);
  float envSpec = pow(max(dot(R, normalize(uSunDir)), 0.0), envPow);
  vec3 Fenv = mix(vec3(0.04), albedo, metal) + (1.0 - mix(vec3(0.04), albedo, metal)) * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  lit += Fenv * (mix(uHorizon * 0.35, uSunColor * 0.65, envSpec) * (1.1 - rough)) * 0.65;

  // Main directional sun light (attenuated indoors, dramatic sun-slit projection in Colonnade!)
  vec3 sunL = normalize(uSunDir);
  float sunVis = 1.0;
  // Place 1 entrance hall roof shadow except right under skylight z in [-10, -2]
  if (vWorld.z > -24.5 && vWorld.z < 9.0) {
    float skyOpen = smoothstep(5.5, 1.6, length(vWorld.xz - vec2(0.0, -5.5)));
    sunVis = 0.14 + 0.86 * skyOpen;
  }
  // Place 2 Colonnade: crisp angled diagonal sunlight shafts slicing across floor & left wall!
  if (vWorld.z <= -24.5 && vWorld.z > -59.5) {
    float projZ = vWorld.z - vWorld.x * 0.36 + vWorld.y * 0.28;
    float slit = smoothstep(0.20, 0.48, sin(projZ * (6.28318 / 6.0) + 0.4));
    float floorReach = smoothstep(7.5, -5.5, vWorld.x);
    sunVis = 0.18 + 0.92 * slit * (0.45 + 0.55 * floorReach);
  }
  // Place 4 Rotunda: overhead circular oculus beam centered at (0, -114)
  if (vWorld.z <= -96.5 && vWorld.z > -128.0) {
    float oculusR = length(vWorld.xz - vec2(0.0, -114.0));
    float oculusBeam = smoothstep(5.8, 2.2, oculusR);
    float portalGlow = smoothstep(-118.0, -128.0, vWorld.z);
    sunVis = 0.22 + 0.88 * max(oculusBeam, portalGlow);
  }
  lit += ggx(N, V, sunL, uSunColor * 2.5 * sunVis, albedo, metal, rough);

  // Continuous world-space warm architectural lighting (smoothly illuminates every place!)
  lit += pointGlow(vWorld, N, V, vec3(0.0, 5.2, -5.5),   vec3(1.0, 0.72, 0.42) * 3.8, 0.045, albedo, metal, rough);
  lit += pointGlow(vWorld, N, V, vec3(2.8, 5.0, -40.0),  vec3(1.0, 0.76, 0.46) * 4.4, 0.022, albedo, metal, rough);
  lit += pointGlow(vWorld, N, V, vec3(0.0, 2.8, -78.0),  vec3(1.0, 0.72, 0.40) * 4.0, 0.020, albedo, metal, rough);
  lit += pointGlow(vWorld, N, V, vec3(0.0, 6.2, -114.0), vec3(0.95, 0.80, 0.56) * 5.0, 0.022, albedo, metal, rough);
  lit += pointGlow(vWorld, N, V, vec3(0.0, 3.6, -142.0), vec3(1.0, 0.70, 0.36) * 4.5, 0.018, albedo, metal, rough);

  // Emissive alabaster lanterns / bronze light strips
  lit += albedo * uEmissive;

  // Aerial-perspective atmospheric fog matching the procedural sky & sun scatter!
  vec3 viewDir = normalize(vWorld - uCamPos);
  float sunScatter = pow(max(dot(viewDir, sunL), 0.0), 4.0);
  vec3 fogCol = mix(uHorizon * 0.78, uSunColor * 0.92, sunScatter * 0.42);
  float fogF = 1.0 - exp(-pow(camDist * uFogDensity, 1.45));
  lit = mix(lit, fogCol, clamp(fogF, 0.0, 0.96));

  outColor = vec4(lit, 1.0);
}`;

// ── 3. Animated Mirror Water & Endless Horizon Sea Shader ──────────────
const waterFS = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
uniform vec3 uCamPos, uSunDir, uSunColor, uZenith, uMidSky, uHorizon;
uniform float uTime, uFogDensity;
out vec4 outColor;

float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1,0)), f.x), mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), f.x), f.y);
}
vec3 sampleSky(vec3 rd){
  float h = clamp(rd.y, 0.0, 1.0);
  vec3 s = mix(uHorizon, uMidSky, smoothstep(0.0, 0.26, h));
  s = mix(s, uZenith, smoothstep(0.20, 0.80, h));
  float sc = max(dot(rd, normalize(uSunDir)), 0.0);
  s += uSunColor * (pow(sc, 6.0) * 0.45 + pow(sc, 64.0) * 1.4);
  return s;
}

void main(){
  vec2 p = vWorld.xz;
  float camDist = length(uCamPos - vWorld);
  // Multi-scale crisp architectural pool / calm sea ripples
  float n1 = noise2(p * 0.55 + vec2(uTime * 0.14, -uTime * 0.10));
  float n2 = noise2(p * 1.85 + vec2(-uTime * 0.20, uTime * 0.14));
  float n3 = noise2(p * 4.40 + vec2(uTime * 0.28, uTime * 0.18));
  float nx = (n1 - 0.5) * 0.052 + (n2 - 0.5) * 0.036 + (n3 - 0.5) * 0.018;
  float nz = (n2 - 0.5) * 0.058 - (n1 - 0.5) * 0.032 + (n3 - 0.5) * 0.018;
  // Crisp gentle liquid ripples in courtyard, wider golden shimmer on open ocean
  float seaScale = smoothstep(-98.0, -135.0, vWorld.z);
  float amp = mix(1.05, 1.45, seaScale);
  vec3 N = normalize(vec3(nx * amp, 1.0, nz * amp));

  vec3 V = normalize(uCamPos - vWorld);
  vec3 R = reflect(-V, N);
  R.y = abs(R.y);
  float fresnel = 0.06 + 0.74 * pow(1.0 - max(dot(N, V), 0.0), 3.6);

  vec3 deepWater = mix(vec3(0.016, 0.026, 0.044), vec3(0.020, 0.030, 0.048), seaScale);
  vec3 skyRefl = sampleSky(R) * mix(0.76, 0.94, seaScale);

  // Shimmering sun glitter path across water
  vec3 sunL = normalize(uSunDir);
  vec3 H = normalize(V + sunL);
  float glitter = pow(max(dot(N, H), 0.0), mix(140.0, 82.0, seaScale)) * 3.4;
  float broadGlint = pow(max(dot(N, H), 0.0), 16.0) * 0.32;

  // Courtyard warm lantern vertical water reflections (6 physical lantern pillars at x=+-5.8, z=-70,-80,-90)
  vec3 lanternRefl = vec3(0.0);
  if (vWorld.z > -104.0 && vWorld.z < -56.0) {
    for (int i = 0; i < 3; i++) {
      float lz = -70.0 - float(i) * 10.0;
      for (int s = -1; s <= 1; s += 2) {
        vec2 lp = vec2(float(s) * 5.8, lz);
        vec2 d = p - lp;
        float rippleWobble = sin(p.y * 2.0 + n2 * 14.0 + uTime * 2.2) * 0.14;
        float streak = exp(-(d.x + rippleWobble) * (d.x + rippleWobble) * 0.62 - d.y * d.y * 0.032);
        lanternRefl += vec3(1.0, 0.72, 0.34) * streak * (0.68 + 0.42 * n3);
      }
    }
  }
  // Rotunda central oculus water pool reflection (z = -114)
  if (vWorld.z > -125.0 && vWorld.z < -103.0) {
    float rd2 = dot(p - vec2(0.0, -114.0), p - vec2(0.0, -114.0));
    lanternRefl += vec3(0.95, 0.78, 0.52) * exp(-rd2 * 0.09) * 0.55;
  }

  vec3 col = mix(deepWater, skyRefl, fresnel) + uSunColor * (glitter + broadGlint) + lanternRefl;

  // Seamless dissolve into infinite golden horizon haze
  vec3 viewDir = normalize(vWorld - uCamPos);
  float sunScatter = pow(max(dot(viewDir, sunL), 0.0), 4.0);
  vec3 fogCol = mix(uHorizon * 0.85, uSunColor * 0.94, sunScatter * 0.45);
  float fogF = 1.0 - exp(-pow(camDist * (uFogDensity * 0.62), 1.35));
  float farHorizon = smoothstep(140.0, 340.0, camDist);
  col = mix(col, fogCol, clamp(max(fogF, farHorizon), 0.0, 1.0));
  outColor = vec4(col, 1.0);
}`;

// ── 4. Soft Volumetric Sunbeam / God-Ray Shader ────────────────────────
const volFS = `#version 300 es
precision highp float;
in vec3 vWorld;
in vec3 vNormal;
in vec3 vLocal;
uniform vec3 uCamPos, uColor;
uniform float uTime, uAlpha;
out vec4 outColor;

float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash2(i), hash2(i + vec2(1,0)), f.x), mix(hash2(i + vec2(0,1)), hash2(i + vec2(1,1)), f.x), f.y);
}
void main(){
  // Smooth feathered quad/cone falloff so sunbeams look atmospheric with zero hard edges
  float edgeX = smoothstep(0.50, 0.14, abs(vLocal.x));
  float edgeZ = smoothstep(0.50, 0.14, abs(vLocal.z));
  float vert = smoothstep(-0.50, 0.08, vLocal.y) * smoothstep(0.50, 0.22, vLocal.y);
  float shimmer = 0.76 + 0.24 * noise2(vWorld.xy * 0.45 + vec2(uTime * 0.05, -uTime * 0.08));
  float camFade = smoothstep(1.2, 5.5, length(uCamPos - vWorld));
  float a = uAlpha * edgeX * edgeZ * vert * shimmer * camFade;
  if (a < 0.003) discard;
  outColor = vec4(uColor, clamp(a, 0.0, 0.34));
}`;

// ── 5. Sunlit Atmospheric Dust Motes ───────────────────────────────────
const particleVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in float aSeed;
layout(location=2) in float aSize;
uniform mat4 uView, uProj;
uniform float uTime, uPointScale;
out float vSeed;
out float vFade;
void main(){
  vec3 p = aPos;
  p.x += sin(uTime * 0.24 + aSeed * 3.1) * 0.22;
  p.y += sin(uTime * 0.31 + aSeed * 5.7) * 0.16;
  p.z += cos(uTime * 0.20 + aSeed * 4.3) * 0.22;
  vec4 mv = uView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  float dist = max(-mv.z, 0.5);
  gl_PointSize = clamp(aSize * uPointScale / dist, 1.2, 5.5);
  vFade = smoothstep(34.0, 6.0, dist) * smoothstep(1.2, 3.0, dist);
  vSeed = aSeed;
}`;
const particleFS = `#version 300 es
precision highp float;
in float vSeed;
in float vFade;
uniform float uTime;
uniform vec3 uColor;
out vec4 outColor;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, d);
  a = a * a * vFade * 0.42 * (0.55 + 0.45 * sin(uTime * 1.1 + vSeed * 9.0));
  if (a < 0.005) discard;
  outColor = vec4(uColor, a);
}`;

// ── 6. Half-Res HDR Bloom + ACES Cinema Grade Post-Process ─────────────
const brightFS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
in vec2 vUv;
out vec4 outColor;
void main(){
  vec3 c = texture(uTex, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float m = smoothstep(0.58, 1.05, lum);
  outColor = vec4(c * m, 1.0);
}`;
const blurFS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform vec2 uDir;
in vec2 vUv;
out vec4 outColor;
void main(){
  vec3 sum = texture(uTex, vUv).rgb * 0.227027;
  sum += texture(uTex, vUv + uDir * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv - uDir * 1.384615).rgb * 0.316216;
  sum += texture(uTex, vUv + uDir * 3.230769).rgb * 0.070270;
  sum += texture(uTex, vUv - uDir * 3.230769).rgb * 0.070270;
  outColor = vec4(sum, 1.0);
}`;
const postFS = `#version 300 es
precision highp float;
uniform sampler2D uScene, uBloom;
uniform float uTime, uBloomAmt;
uniform vec2 uRes;
in vec2 vUv;
out vec4 outColor;
float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
void main(){
  vec2 c = vUv - 0.5;
  vec3 col = texture(uScene, vUv).rgb;
  vec3 bloom = texture(uBloom, vUv).rgb * uBloomAmt;
  col += bloom;
  // ACES Filmic Tone Map
  col = aces(max(col * 1.08, 0.0));
  // Subtle filmic split-tone (cool deep slate shadows + warm champagne highlights)
  float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col += mix(vec3(-0.008, 0.0, 0.014), vec3(0.016, 0.008, -0.006), smoothstep(0.15, 0.75, lum));
  // Gentle optical lens vignette
  float vig = 1.0 - smoothstep(0.42, 1.18, length(c * vec2(1.06, 0.94)));
  col *= mix(0.76, 1.0, vig);
  // Subtle 35mm film grain & 8-bit de-banding dither
  col += (hash2(vUv * uRes + fract(uTime) * 53.0) - 0.5) * 0.011;
  outColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

const skyProg      = createProg(quadVS, skyFS);
const archProg     = createProg(archVS, archFS);
const waterProg    = createProg(archVS, waterFS);
const volProg      = createProg(archVS, volFS);
const particleProg = createProg(particleVS, particleFS);
const brightProg   = createProg(quadVS, brightFS);
const blurProg     = createProg(quadVS, blurFS);
const postProg     = createProg(quadVS, postFS);

const SU  = getUniforms(skyProg, ['uInvVP','uCamPos','uSunDir','uZenith','uMidSky','uHorizon','uSunColor','uTime','uJourney']);
const AU  = getUniforms(archProg, ['uModel','uView','uProj','uCamPos','uColor','uSunDir','uSunColor','uSkyAmbient','uHorizon','uZenith','uMatType','uMetallic','uRoughness','uEmissive','uTime','uFogDensity']);
const WU  = getUniforms(waterProg, ['uModel','uView','uProj','uCamPos','uSunDir','uSunColor','uZenith','uMidSky','uHorizon','uTime','uFogDensity']);
const VU  = getUniforms(volProg, ['uModel','uView','uProj','uCamPos','uColor','uTime','uAlpha']);
const PU  = getUniforms(particleProg, ['uView','uProj','uTime','uPointScale','uColor']);
const BU  = getUniforms(brightProg, ['uTex']);
const BLU = getUniforms(blurProg, ['uTex','uDir']);
const PSU = getUniforms(postProg, ['uScene','uBloom','uTime','uBloomAmt','uRes']);

// ── Procedural Architectural Geometry Builders ─────────────────────────
function makeBox() {
  const p = [], n = [], ix = [];
  const faces = [
    [[0,0,1],[[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
    [[0,0,-1],[[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],
    [[1,0,0],[[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
    [[-1,0,0],[[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
    [[0,1,0],[[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],
    [[0,-1,0],[[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]
  ];
  for (const [nn, vs] of faces) {
    const b = p.length / 3;
    for (const v of vs) { p.push(v[0] * .5, v[1] * .5, v[2] * .5); n.push(...nn); }
    ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
  }
  return { p, n, ix };
}
function makePlane() {
  return { p: [-.5,0,-.5, .5,0,-.5, .5,0,.5, -.5,0,.5], n: [0,1,0, 0,1,0, 0,1,0, 0,1,0], ix: [0,1,2, 0,2,3] };
}
function makeDisc(seg = 64) {
  const p = [0, 0, 0], n = [0, 1, 0], ix = [];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * TAU;
    p.push(Math.cos(a), 0, Math.sin(a));
    n.push(0, 1, 0);
  }
  for (let i = 1; i <= seg; i++) ix.push(0, i + 1, i);
  return { p, n, ix };
}
function makeCylinder(seg = 36) {
  const p = [], n = [], ix = [];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a);
    p.push(c * .5, -.5, s * .5, c * .5, .5, s * .5);
    n.push(c, 0, s, c, 0, s);
  }
  for (let i = 0; i < seg; i++) { const b = i * 2; ix.push(b, b + 2, b + 3, b, b + 3, b + 1); }
  return { p, n, ix };
}
function makeTorus(seg = 84, tube = 18, R = 1, r = 0.03) {
  const p = [], n = [], ix = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg * TAU, cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= tube; j++) {
      const v = j / tube * TAU, cv = Math.cos(v), sv = Math.sin(v);
      p.push((R + r * cv) * cu, r * sv, (R + r * cv) * su);
      n.push(cv * cu, sv, cv * su);
    }
  }
  for (let i = 0; i < seg; i++)
    for (let j = 0; j < tube; j++) {
      const a = i * (tube + 1) + j, b = (i + 1) * (tube + 1) + j;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  return { p, n, ix };
}
function makeSphere(subdiv = 2) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(norm3);
  let tris = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  for (let s = 0; s < subdiv; s++) {
    const cache = new Map(), next = [];
    const mid = (a, b) => {
      const k = a < b ? a + '_' + b : b + '_' + a;
      if (cache.has(k)) return cache.get(k);
      const idx = verts.length;
      verts.push(norm3([(verts[a][0] + verts[b][0]) * .5, (verts[a][1] + verts[b][1]) * .5, (verts[a][2] + verts[b][2]) * .5]));
      cache.set(k, idx); return idx;
    };
    for (const [a, b, c] of tris) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = next;
  }
  const p = [], n = [], ix = [];
  for (const v of verts) { p.push(...v); n.push(...v); }
  for (const tri of tris) ix.push(...tri);
  return { p, n, ix };
}
function uploadMesh(g) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
  const nb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, nb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);
  const ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.ix), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: g.ix.length };
}

const G = {
  box:   uploadMesh(makeBox()),
  plane: uploadMesh(makePlane()),
  disc:  uploadMesh(makeDisc(64)),
  cyl:   uploadMesh(makeCylinder(32)),
  torusThin: uploadMesh(makeTorus(84, 16, 1, 0.022)),
  torusMed:  uploadMesh(makeTorus(84, 18, 1, 0.042)),
  sphere: uploadMesh(makeSphere(2))
};

// Continuous world dust motes spanning all 5 architectural places (z = +4 -> -148)
const dustVao = (() => {
  const arr = [];
  for (let i = 0; i < 360; i++) {
    const z = 4.0 - rand(i * 1.7 + 3) * 152.0;
    const x = (rand(i * 2.3 + 9) - 0.5) * 16.0;
    const y = 0.4 + rand(i * 3.1 + 17) * 6.8;
    arr.push(x, y, z, rand(i + 50) * 14.0, 1.0 + rand(i + 91) * 1.8);
  }
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 20, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 20, 16);
  gl.bindVertexArray(null);
  return { vao, count: 360 };
})();

// ── Build One Continuous Monumental Architectural World (Static List) ──
// Mat types: 0 = concrete, 1 = honed stone floor, 2 = brushed bronze, 3 = warm alabaster glow
const CONC_DARK = [0.22, 0.23, 0.26];
const CONC_WARM = [0.34, 0.33, 0.32];
const STONE_FLR = [0.16, 0.17, 0.19];
const BRONZE    = [0.76, 0.56, 0.32];
const ALABASTER = [1.0, 0.84, 0.58];

const STATIC_WORLD = [];
function addBox(x, y, z, sx, sy, sz, mat, col, opt = {}) {
  const r = Math.hypot(sx, sz) * 0.55;
  STATIC_WORLD.push({
    mesh: G.box, model: trs(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, sx, sy, sz),
    zMin: z - r, zMax: z + r,
    mat, col, metal: opt.metal ?? (mat === 2 ? 0.90 : 0.05),
    rough: opt.rough ?? (mat === 0 ? 0.78 : mat === 1 ? 0.34 : 0.24),
    emissive: opt.emissive ?? 0
  });
}
function addCyl(x, y, z, r, h, mat, col, opt = {}) {
  STATIC_WORLD.push({
    mesh: G.cyl, model: trs(x, y, z, opt.rx || 0, opt.ry || 0, opt.rz || 0, r * 2, h, r * 2),
    zMin: z - r, zMax: z + r,
    mat, col, metal: opt.metal ?? (mat === 2 ? 0.90 : 0.05),
    rough: opt.rough ?? (mat === 0 ? 0.72 : 0.24),
    emissive: opt.emissive ?? 0
  });
}

// ══ PLACE 1: THE THRESHOLD (진입의 문, z = +10 -> -24) ══════════════════
// Honed stone floor leading straight into the Colonnade
addBox(0, -0.25, -7, 16, 0.5, 34, 1, STONE_FLR, { rough: 0.32 });
// Left & right monolithic concrete walls
addBox(-7.4, 3.8, -7, 0.9, 8.2, 34, 0, CONC_DARK);
addBox( 7.4, 3.8, -7, 0.9, 8.2, 34, 0, CONC_DARK);
// Ceiling with a carved central architectural skylight opening at z = -9..-2
addBox(0, 7.6,  4.0, 15.6, 0.6, 12.0, 0, CONC_DARK);
addBox(0, 7.6, -16.5, 15.6, 0.6, 15.0, 0, CONC_DARK);
addBox(-4.6, 7.6, -5.5, 6.2, 0.6, 7.0, 0, CONC_DARK);
addBox( 4.6, 7.6, -5.5, 6.2, 0.6, 7.0, 0, CONC_DARK);
// Warm bronze skylight collar
addBox(0, 7.26, -2.0, 3.2, 0.12, 0.14, 2, BRONZE, { emissive: 0.16 });
addBox(0, 7.26, -9.0, 3.2, 0.12, 0.14, 2, BRONZE, { emissive: 0.16 });
// Sculptural travertine reflection plinth beneath the skylight (off-center right at x = +1.35)
addBox(1.35, 0.28, -5.6, 2.3, 0.56, 2.3, 0, CONC_WARM, { rough: 0.55 });
addBox(1.35, 0.58, -5.6, 2.36, 0.04, 2.36, 2, BRONZE, { emissive: 0.12 });
// Tall recessed warm alabaster light-slit along left concrete wall (subtle depth markers)
addBox(-6.9, 2.6, -2.0, 0.08, 4.6, 0.14, 3, ALABASTER, { emissive: 1.05 });
addBox(-6.9, 2.6, -14.0, 0.08, 4.6, 0.14, 3, ALABASTER, { emissive: 0.95 });
// Monumental Portal Wall separating Place 1 -> Place 2 at z = -24 (framed central doorway 6.2m × 5.8m)
addBox(-5.3, 3.8, -24.0, 4.4, 8.2, 1.4, 0, CONC_WARM);
addBox( 5.3, 3.8, -24.0, 4.4, 8.2, 1.4, 0, CONC_WARM);
addBox( 0.0, 6.85, -24.0, 6.4, 2.1, 1.4, 0, CONC_WARM);
// Crisp bronze inner portal trim catching the light from Place 2
addBox(-3.06, 2.9, -23.3, 0.10, 5.8, 0.12, 2, BRONZE, { emissive: 0.18 });
addBox( 3.06, 2.9, -23.3, 0.10, 5.8, 0.12, 2, BRONZE, { emissive: 0.18 });
addBox( 0.0,  5.78, -23.3, 6.22, 0.10, 0.12, 2, BRONZE, { emissive: 0.18 });

// ══ PLACE 2: SUNLIT COLONNADE (빛의 열주, z = -24 -> -60) ═══════════════
// Continuous stone walkway floor
addBox(0, -0.25, -42, 16, 0.5, 36, 1, STONE_FLR, { rough: 0.28 });
// Solid left gallery wall (catches dramatic diagonal sunbeams!)
addBox(-7.4, 4.2, -42, 0.9, 9.0, 36, 0, CONC_WARM);
// Roof spanning colonnade with rhythmic transverse concrete ribs
addBox(0, 8.4, -42, 15.6, 0.65, 36, 0, CONC_DARK);
// Right side: towering rhythmic concrete piers with wide open clerestory sun-slits between them!
for (let i = 0; i < 6; i++) {
  const z = -27.5 - i * 6.0;
  // Left & right monumental freestanding colonnade piers framing the nave
  addBox(-4.6, 4.0, z, 0.95, 8.2, 1.25, 0, CONC_WARM);
  addBox( 4.6, 4.0, z, 0.95, 8.2, 1.25, 0, CONC_WARM);
  // Overhead deep concrete arch lintel spanning between pier pairs
  addBox( 0.0, 7.2, z, 10.2, 1.4, 1.15, 0, CONC_DARK);
  // Subtle bronze floor threshold inlay bar beneath every second arch
  if (i % 2 === 0) addBox(0, 0.015, z, 8.4, 0.03, 0.10, 2, BRONZE, { emissive: 0.12 });
  // Outer right perimeter piers leaving tall bright slits open to the golden sky!
  addBox(7.4, 4.2, z, 0.85, 8.6, 2.2, 0, CONC_DARK);
}
// Grand exit portal opening out onto the Mirror Water Courtyard at z = -60
addBox(-5.6, 4.2, -60.0, 4.2, 9.0, 1.4, 0, CONC_WARM);
addBox( 5.6, 4.2, -60.0, 4.2, 9.0, 1.4, 0, CONC_WARM);
addBox( 0.0, 7.5, -60.0, 7.2, 2.2, 1.4, 0, CONC_WARM);

// ══ PLACE 3: MIRROR WATER COURTYARD (거울 수면 중정, z = -60 -> -96) ════
// Open to the sky! Central elevated honed-stone bridge skimming over the mirror water basin
addBox(0, -0.02, -78, 3.4, 0.24, 36, 1, STONE_FLR, { rough: 0.24 });
// Delicate bronze bridge edge rails flush with the walkway
addBox(-1.72, 0.11, -78, 0.06, 0.05, 36, 2, BRONZE, { emissive: 0.14 });
addBox( 1.72, 0.11, -78, 0.06, 0.05, 36, 2, BRONZE, { emissive: 0.14 });
// Low tranquil concrete sanctuary perimeter walls far to the sides (open horizon sky above!)
addBox(-13.5, 1.4, -78, 0.8, 3.2, 36, 0, CONC_DARK);
addBox( 13.5, 1.4, -78, 0.8, 3.2, 36, 0, CONC_DARK);
// 6 Sculptural architectural stone & glowing alabaster lantern monoliths rising cleanly out of the water!
for (let i = 0; i < 3; i++) {
  const z = -70.0 - i * 10.0;
  for (const s of [-1, 1]) {
    const lx = s * 5.8;
    addBox(lx, 0.9, z, 1.15, 2.1, 1.15, 0, CONC_DARK);
    addBox(lx, 2.35, z, 0.72, 0.85, 0.72, 3, ALABASTER, { emissive: 1.45 });
    addBox(lx, 2.92, z, 1.24, 0.30, 1.24, 0, CONC_WARM);
    addBox(lx, 1.94, z, 1.18, 0.06, 1.18, 2, BRONZE, { emissive: 0.20 });
  }
}

// ══ PLACE 4: OBSERVATORY ROTUNDA (관측 원형 홀, z = -96 -> -130) ════════
// Entrance facade at z = -96 framing the circular pavilion
addBox(-6.6, 4.4, -96.0, 5.4, 9.2, 1.6, 0, CONC_WARM);
addBox( 6.6, 4.4, -96.0, 5.4, 9.2, 1.6, 0, CONC_WARM);
addBox( 0.0, 7.8, -96.0, 8.0, 2.4, 1.6, 0, CONC_WARM);
// Continuous seamless stone floor (circular mirror water disc sits flush inside bronze ring — ZERO square slits!)
addBox(0.0, -0.22, -113.0, 24.0, 0.44, 34.0, 1, STONE_FLR, { rough: 0.28 });
// 12 towering cylindrical concrete columns arranged in a sweeping Rotunda colonnade (R = 9.4, center z = -114)
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * TAU + Math.PI / 12;
  const cx = Math.sin(a) * 9.4;
  const cz = -114.0 + Math.cos(a) * 9.4;
  if (Math.abs(cx) < 3.4) continue;
  addCyl(cx, 4.4, cz, 0.46, 9.0, 0, CONC_WARM);
  // Radial overhead concrete dome ribs terminating precisely at outer bronze Oculus collar (r = 3.75 -> 9.5)
  const midX = Math.sin(a) * 6.65, midZ = -114.0 + Math.cos(a) * 6.65;
  addBox(midX, 8.85, midZ, 0.50, 0.54, 5.6, 0, CONC_DARK, { ry: a });
}
// Giant circular architectural Oculus ring high overhead (open to sky!)
STATIC_WORLD.push({
  mesh: G.torusMed, model: trs(0, 8.75, -114.0, 0, 0, 0, 3.65, 3.65, 3.65),
  mat: 2, col: BRONZE, metal: 0.92, rough: 0.20, emissive: 0.24
});
// Circular bronze floor ring framing the seamless circular water mirror inside the Rotunda
STATIC_WORLD.push({
  mesh: G.torusThin, model: trs(0, 0.045, -114.0, 0, 0, 0, 3.85, 3.85, 3.85),
  mat: 2, col: BRONZE, metal: 0.92, rough: 0.20, emissive: 0.18
});

// ══ PLACE 5: HORIZON TERRACE (수평선 테라스, z = -130 -> -154 + Infinite Sea) ══
// Grand minimalist picture-frame portal looking straight out over the golden ocean!
addBox(-7.4, 4.2, -130.0, 4.6, 8.8, 1.5, 0, CONC_WARM);
addBox( 7.4, 4.2, -130.0, 4.6, 8.8, 1.5, 0, CONC_WARM);
addBox( 0.0, 7.6, -130.0, 10.6, 2.0, 1.5, 0, CONC_WARM);
// Cantilevered dark stone Horizon Terrace deck hovering serenely over the ocean!
addBox(0, -0.22, -141.5, 13.6, 0.44, 23.0, 1, STONE_FLR, { rough: 0.26 });
// Sleek continuous architectural perimeter stone curbs + bronze horizon edge strip (zero corner blocks!)
addBox(0, 0.03, -152.9, 13.6, 0.06, 0.12, 2, BRONZE, { emissive: 0.24 });
addBox(-6.52, 0.22, -141.8, 0.52, 0.44, 22.0, 0, CONC_WARM);
addBox( 6.52, 0.22, -141.8, 0.52, 0.44, 22.0, 0, CONC_WARM);

// Volumetric sunbeam sheets (feathered, additive, grounded directly in physical openings!)
const VOL_SHAFTS = [
  // Place 1 Skylight shaft falling onto the travertine plinth
  { model: trs(0.55, 3.7, -5.6, 0.0, 0.0, -0.14, 3.6, 7.2, 3.6), col: [1.0, 0.78, 0.46], alpha: 0.22 },
  // Place 2 Colonnade diagonal golden sunbeams slicing from right clerestory to floor!
  { model: trs(0.6, 4.1, -30.5, 0.0, 0.0, 0.46, 2.6, 9.2, 2.8), col: [1.0, 0.80, 0.50], alpha: 0.13 },
  { model: trs(0.6, 4.1, -36.5, 0.0, 0.0, 0.46, 2.6, 9.2, 2.8), col: [1.0, 0.80, 0.50], alpha: 0.14 },
  { model: trs(0.6, 4.1, -42.5, 0.0, 0.0, 0.46, 2.6, 9.2, 2.8), col: [1.0, 0.80, 0.50], alpha: 0.14 },
  { model: trs(0.6, 4.1, -48.5, 0.0, 0.0, 0.46, 2.6, 9.2, 2.8), col: [1.0, 0.80, 0.50], alpha: 0.13 },
  { model: trs(0.6, 4.1, -54.5, 0.0, 0.0, 0.46, 2.6, 9.2, 2.8), col: [1.0, 0.80, 0.50], alpha: 0.12 },
  // Place 4 Rotunda soaring Oculus skylight column
  { model: trs(0.0, 4.4, -114.0, 0.0, 0.0, 0.0, 4.8, 8.8, 4.8), col: [1.0, 0.84, 0.60], alpha: 0.12 }
];

// ── Atmosphere Keyframes Along Continuous Journey (0.0 -> 1.0) ─────────
const ATMO_STOPS = [
  // 0.00 Place 1: Quiet warm slate dusk sanctuary
  { zenith: [0.04, 0.06, 0.11], mid: [0.10, 0.14, 0.22], horizon: [0.42, 0.34, 0.28], sun: [1.00, 0.78, 0.50], amb: [0.16, 0.18, 0.24], sunDir: [0.22, 0.22, -0.95], fog: 0.017 },
  // 0.25 Place 2: Crisp morning golden colonnade
  { zenith: [0.06, 0.10, 0.18], mid: [0.18, 0.24, 0.34], horizon: [0.68, 0.52, 0.38], sun: [1.00, 0.82, 0.56], amb: [0.22, 0.24, 0.28], sunDir: [0.48, 0.34, -0.81], fog: 0.015 },
  // 0.50 Place 3: Luminous blue-hour & amber Mirror Water Courtyard
  { zenith: [0.05, 0.09, 0.18], mid: [0.15, 0.22, 0.35], horizon: [0.64, 0.46, 0.34], sun: [1.00, 0.74, 0.44], amb: [0.20, 0.24, 0.32], sunDir: [0.14, 0.15, -0.98], fog: 0.013 },
  // 0.75 Place 4: Soaring sapphire-champagne Observatory Rotunda
  { zenith: [0.06, 0.10, 0.20], mid: [0.17, 0.22, 0.34], horizon: [0.72, 0.50, 0.36], sun: [1.00, 0.76, 0.46], amb: [0.21, 0.23, 0.30], sunDir: [0.10, 0.14, -0.98], fog: 0.013 },
  // 1.00 Place 5: Radiant golden horizon sunset over endless ocean
  { zenith: [0.07, 0.11, 0.20], mid: [0.24, 0.25, 0.34], horizon: [0.88, 0.58, 0.36], sun: [1.00, 0.76, 0.44], amb: [0.24, 0.24, 0.28], sunDir: [0.04, 0.085, -0.995], fog: 0.0085 }
];
function sampleAtmo(j) {
  const s = clamp(j, 0, 1) * (ATMO_STOPS.length - 1);
  const i0 = Math.min(Math.floor(s), ATMO_STOPS.length - 2);
  const t = smoothstep(0, 1, s - i0);
  const a = ATMO_STOPS[i0], b = ATMO_STOPS[i0 + 1];
  return {
    zenith: mix3(a.zenith, b.zenith, t),
    mid: mix3(a.mid, b.mid, t),
    horizon: mix3(a.horizon, b.horizon, t),
    sun: mix3(a.sun, b.sun, t),
    amb: mix3(a.amb, b.amb, t),
    sunDir: norm3(mix3(a.sunDir, b.sunDir, t)),
    fog: lerp(a.fog, b.fog, t)
  };
}

// ── Render Targets (Single World RT + Half-Res Bloom Ping-Pong) ────────
function makeRT(w, h, withDepth = true) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fb = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  let depth = null;
  if (withDepth) {
    depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
  }
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fb, tex, depth, w, h };
}
function freeRT(rt) { if (!rt) return; gl.deleteTexture(rt.tex); if (rt.depth) gl.deleteRenderbuffer(rt.depth); gl.deleteFramebuffer(rt.fb); }
let rtScene = null, rtB1 = null, rtB2 = null;
function resizeTargets() {
  freeRT(rtScene); freeRT(rtB1); freeRT(rtB2);
  rtScene = makeRT(canvas.width, canvas.height, true);
  const bw = Math.max(1, canvas.width >> 2), bh = Math.max(1, canvas.height >> 2);
  rtB1 = makeRT(bw, bh, false);
  rtB2 = makeRT(bw, bh, false);
}
const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
const qb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, qb);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(innerWidth * d));
  const h = Math.max(1, Math.floor(innerHeight * d));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w; canvas.height = h;
    resizeTargets();
  }
  gl.viewport(0, 0, w, h);
}
window.addEventListener('resize', resize);
resize();

// ── Render The Unified Continuous 3D World ─────────────────────────────
function renderWorld(cam, target, fov, roll, journey, time) {
  const atmo = sampleAtmo(journey);
  const aspect = canvas.width / Math.max(1, canvas.height);
  const proj = perspective(fov, aspect, 0.12, 520.0);
  // Subtle Steadicam bank roll during curved cinema flight
  const up = norm3([Math.sin(roll), Math.cos(roll), 0]);
  const view = lookAt(cam, target, up);
  const vp = m4mul(proj, view);
  const invVP = m4inv(vp);

  gl.bindFramebuffer(gl.FRAMEBUFFER, rtScene.fb);
  gl.viewport(0, 0, rtScene.w, rtScene.h);
  gl.clear(gl.DEPTH_BUFFER_BIT);

  // 1. Procedural Atmospheric Sky + Sun + Layered Horizon Mountains
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.useProgram(skyProg);
  gl.uniformMatrix4fv(SU.uInvVP, false, invVP);
  gl.uniform3fv(SU.uCamPos, cam);
  gl.uniform3fv(SU.uSunDir, atmo.sunDir);
  gl.uniform3fv(SU.uZenith, atmo.zenith);
  gl.uniform3fv(SU.uMidSky, atmo.mid);
  gl.uniform3fv(SU.uHorizon, atmo.horizon);
  gl.uniform3fv(SU.uSunColor, atmo.sun);
  gl.uniform1f(SU.uTime, time);
  gl.uniform1f(SU.uJourney, journey);
  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // 2. Unified Architectural World Geometry (Places 1..5 simultaneously present!)
  gl.enable(gl.DEPTH_TEST);
  gl.depthMask(true);
  gl.useProgram(archProg);
  gl.uniformMatrix4fv(AU.uView, false, view);
  gl.uniformMatrix4fv(AU.uProj, false, proj);
  gl.uniform3fv(AU.uCamPos, cam);
  gl.uniform3fv(AU.uSunDir, atmo.sunDir);
  gl.uniform3fv(AU.uSunColor, atmo.sun);
  gl.uniform3fv(AU.uSkyAmbient, atmo.amb);
  gl.uniform3fv(AU.uHorizon, atmo.horizon);
  gl.uniform3fv(AU.uZenith, atmo.zenith);
  gl.uniform1f(AU.uTime, time);
  gl.uniform1f(AU.uFogDensity, atmo.fog);

  function drawArch(mesh, model, mat, col, metal, rough, emissive = 0) {
    gl.uniformMatrix4fv(AU.uModel, false, model);
    gl.uniform1f(AU.uMatType, mat);
    gl.uniform3fv(AU.uColor, col);
    gl.uniform1f(AU.uMetallic, metal);
    gl.uniform1f(AU.uRoughness, rough);
    gl.uniform1f(AU.uEmissive, emissive);
    gl.bindVertexArray(mesh.vao);
    gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  }

  for (let i = 0; i < STATIC_WORLD.length; i++) {
    const it = STATIC_WORLD[i];
    if (it.zMin != null && it.zMin > cam[2] + 8.0) continue;
    drawArch(it.mesh, it.model, it.mat, it.col, it.metal, it.rough, it.emissive);
  }

  // Dynamic kinetic sculptures integrated physically into Place 1 & Place 4!
  // Place 1: Slowly turning brushed-bronze sculpture resting in the warm skylight above the plinth
  drawArch(G.torusThin, trs(1.35, 1.55, -5.6, 0.35, time * 0.24, 0.15, 0.72, 0.72, 0.72), 2, BRONZE, 0.92, 0.20, 0.16);
  drawArch(G.sphere,    trs(1.35, 1.55, -5.6, 0, time * 0.18, 0, 0.26, 0.26, 0.26), 2, [0.92, 0.72, 0.42], 0.90, 0.16, 0.18);

  // Place 4: Monumental rotating Observatory Meridian Rings + burnished bronze core beneath sunlit Oculus!
  const rz = -114.0, ry = 3.35;
  drawArch(G.torusMed,  trs(0, ry, rz, 0.65, time * 0.18, 0.22, 2.35, 2.35, 2.35), 2, BRONZE, 0.92, 0.20, 0.14);
  drawArch(G.torusThin, trs(0, ry, rz, -0.52, -time * 0.14, 0.78, 1.78, 1.78, 1.78), 2, [0.84, 0.86, 0.90], 0.90, 0.18, 0.16);
  drawArch(G.sphere,    trs(0, ry, rz, 0, time * 0.2, 0, 0.52, 0.52, 0.52), 2, [0.58, 0.40, 0.20], 0.92, 0.18, 0.22);

  // 3. Animated Mirror Water Basin (Place 3), Circular Rotunda Pool (Place 4) & Endless Ocean (Place 5)
  gl.useProgram(waterProg);
  gl.uniformMatrix4fv(WU.uView, false, view);
  gl.uniformMatrix4fv(WU.uProj, false, proj);
  gl.uniform3fv(WU.uCamPos, cam);
  gl.uniform3fv(WU.uSunDir, atmo.sunDir);
  gl.uniform3fv(WU.uSunColor, atmo.sun);
  gl.uniform3fv(WU.uZenith, atmo.zenith);
  gl.uniform3fv(WU.uMidSky, atmo.mid);
  gl.uniform3fv(WU.uHorizon, atmo.horizon);
  gl.uniform1f(WU.uTime, time);
  gl.uniform1f(WU.uFogDensity, atmo.fog);
  gl.bindVertexArray(G.plane.vao);
  // Courtyard mirror basin
  gl.uniformMatrix4fv(WU.uModel, false, trs(0, -0.06, -78.0, 0, 0, 0, 28, 1, 37));
  gl.drawElements(gl.TRIANGLES, G.plane.count, gl.UNSIGNED_SHORT, 0);
  // Infinite Horizon Ocean stretching seamlessly from Terrace edge to horizon
  gl.uniformMatrix4fv(WU.uModel, false, trs(0, -0.45, -310.0, 0, 0, 0, 540, 1, 370));
  gl.drawElements(gl.TRIANGLES, G.plane.count, gl.UNSIGNED_SHORT, 0);
  // Rotunda seamless circular mirror water disc fitting precisely inside the circular bronze ring!
  gl.bindVertexArray(G.disc.vao);
  gl.uniformMatrix4fv(WU.uModel, false, trs(0, 0.025, -114.0, 0, 0, 0, 3.82, 1, 3.82));
  gl.drawElements(gl.TRIANGLES, G.disc.count, gl.UNSIGNED_SHORT, 0);

  // 4. Soft Volumetric Sunbeams & Drifting Sunlit Dust Motes
  gl.enable(gl.BLEND);
  gl.depthMask(false);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.useProgram(volProg);
  gl.uniformMatrix4fv(VU.uView, false, view);
  gl.uniformMatrix4fv(VU.uProj, false, proj);
  gl.uniform3fv(VU.uCamPos, cam);
  gl.uniform1f(VU.uTime, time);
  gl.bindVertexArray(G.box.vao);
  for (let i = 0; i < VOL_SHAFTS.length; i++) {
    const v = VOL_SHAFTS[i];
    gl.uniformMatrix4fv(VU.uModel, false, v.model);
    gl.uniform3fv(VU.uColor, v.col);
    gl.uniform1f(VU.uAlpha, v.alpha);
    gl.drawElements(gl.TRIANGLES, G.box.count, gl.UNSIGNED_SHORT, 0);
  }
  gl.useProgram(particleProg);
  gl.uniformMatrix4fv(PU.uView, false, view);
  gl.uniformMatrix4fv(PU.uProj, false, proj);
  gl.uniform1f(PU.uTime, time);
  gl.uniform1f(PU.uPointScale, canvas.height * 0.045);
  gl.uniform3fv(PU.uColor, atmo.sun);
  gl.bindVertexArray(dustVao.vao);
  gl.drawArrays(gl.POINTS, 0, dustVao.count);
  gl.depthMask(true);
  gl.disable(gl.BLEND);

  // 5. Half-Res HDR Bloom + ACES Cinema Grade to Screen
  gl.disable(gl.DEPTH_TEST);
  gl.bindFramebuffer(gl.FRAMEBUFFER, rtB1.fb);
  gl.viewport(0, 0, rtB1.w, rtB1.h);
  gl.useProgram(brightProg);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
  gl.uniform1i(BU.uTex, 0);
  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  gl.useProgram(blurProg);
  gl.uniform1i(BLU.uTex, 0);
  for (let pass = 0; pass < 2; pass++) {
    const sp = pass === 0 ? 1.5 : 2.8;
    gl.bindFramebuffer(gl.FRAMEBUFFER, rtB2.fb);
    gl.bindTexture(gl.TEXTURE_2D, rtB1.tex);
    gl.uniform2f(BLU.uDir, sp / rtB1.w, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, rtB1.fb);
    gl.bindTexture(gl.TEXTURE_2D, rtB2.tex);
    gl.uniform2f(BLU.uDir, 0, sp / rtB1.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.useProgram(postProg);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, rtScene.tex);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, rtB1.tex);
  gl.uniform1i(PSU.uScene, 0);
  gl.uniform1i(PSU.uBloom, 1);
  gl.uniform1f(PSU.uTime, time);
  gl.uniform1f(PSU.uBloomAmt, 0.36);
  gl.uniform2f(PSU.uRes, canvas.width, canvas.height);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindVertexArray(null);
}

// ── Continuous Cinema Camera Spline & Flight Controller ────────────────
function shotFor(si, bi) {
  const sc = STORYBOARD[si];
  const b = sc.cameraBeats[bi] || sc.cameraBeats[0];
  return {
    pos: b.pos.slice(),
    target: b.target.slice(),
    fov: b.fov ?? 44,
    journey: clamp((-b.pos[2] + 4.0) / 146.0, 0, 1)
  };
}

let state = { si: 0, bi: 0 };
let curCam = shotFor(0, 0);
let flight = null;
let auto = false;
let blackout = false;
let firstFrame = false;
let ptrX = 0, ptrY = 0, smPtrX = 0, smPtrY = 0;

if (!HEADLESS && !REDUCED) {
  window.addEventListener('pointermove', e => {
    ptrX = (e.clientX / Math.max(1, innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, innerHeight) - 0.5) * 2;
  }, { passive: true });
}

function flatCount() { return STORYBOARD.reduce((n, s) => n + s.beats.length, 0); }
function flatIndex(si, bi) { let n = 0; for (let i = 0; i < si; i++) n += STORYBOARD[i].beats.length; return n + bi; }
function unflat(idx) {
  const total = flatCount();
  idx = ((idx % total) + total) % total;
  for (let i = 0; i < STORYBOARD.length; i++) {
    if (idx < STORYBOARD[i].beats.length) return { si: i, bi: idx };
    idx -= STORYBOARD[i].beats.length;
  }
  return { si: 0, bi: 0 };
}
function setHash() {
  const h = '#' + (state.si + 1) + '-' + (state.bi + 1);
  if (location.hash !== h) history.replaceState(null, '', h);
}
function parseHash() {
  const m = location.hash.match(/^#([A-Za-z0-9_-]+)-(\d+)$/);
  if (!m) return null;
  let si = STORYBOARD.findIndex(s => s.id === m[1]);
  if (si < 0) {
    const n = parseInt(m[1], 10);
    if (n >= 1 && n <= STORYBOARD.length) si = n - 1;
  }
  if (si < 0) return null;
  const bi = clamp(parseInt(m[2], 10) - 1, 0, STORYBOARD[si].beats.length - 1);
  return { si, bi };
}

function applyText(si, bi) {
  const sc = STORYBOARD[si];
  const b = sc.beats[bi];
  const align = sc.align || 'left';
  const typo = $('#typography');
  const scrim = $('#scrim');
  typo.className = align;
  if (scrim) scrim.className = align;

  $('#kicker').textContent = String(si + 1).padStart(2, '0') + ' · ' + (sc.place || sc.title);
  $('#headline').innerHTML = b.headline.split('\n').map((line, li) =>
    '<span class="line">' + line.split(' ').map((w, i) => `<span class="w" style="--i:${li * 4 + i}">${w}</span>`).join(' ') + '</span>'
  ).join('');
  const sub = $('#subline');
  sub.textContent = b.sub || '';
  sub.classList.remove('in'); void sub.offsetWidth; sub.classList.add('in');

  const pts = $('#points');
  pts.innerHTML = (b.points || []).map((p, i) => `<li style="--i:${i}">${p}</li>`).join('');
  pts.style.display = (b.points && b.points.length) ? '' : 'none';

  $('#sceneNo').textContent = `${String(si + 1).padStart(2, '0')} / ${String(STORYBOARD.length).padStart(2, '0')} · ${sc.place || sc.title}`;
  $('#beatDots').innerHTML = sc.beats.map((_, i) => `<i class="${i === bi ? 'on' : ''}"></i>`).join('');
  $('#pos').textContent = `${si + 1}.${bi + 1}`;
  $('#notesList').innerHTML = (sc.notes || []).map(n => `<li>${n}</li>`).join('');
  setHash();
}

function go(si, bi, opts = {}) {
  si = clamp(si, 0, STORYBOARD.length - 1);
  bi = clamp(bi, 0, STORYBOARD[si].beats.length - 1);
  const crossPlace = si !== state.si;
  const now = performance.now() / 1000;
  const dest = shotFor(si, bi);

  if (opts.instant || QUICK || REDUCED) {
    flight = null;
    curCam = dest;
    state = { si, bi };
    $('#typography').classList.remove('in-transit');
    applyText(si, bi);
    return;
  }

  // Smooth continuous 3D Steadicam flight path (with gentle midpoint arc so doorways clear smoothly)
  const from = { pos: curCam.pos.slice(), target: curCam.target.slice(), fov: curCam.fov, journey: curCam.journey };
  const dz = Math.abs(dest.pos[2] - from.pos[2]);
  const dur = crossPlace ? clamp(1.75 + dz * 0.015, 1.85, 2.85) : 1.25;
  // Midpoint steers cleanly through central doorway axis (x -> 0) whenever crossing rooms!
  const midPos = mix3(from.pos, dest.pos, 0.5);
  if (crossPlace) {
    midPos[0] *= 0.25;
    midPos[1] = lerp(from.pos[1], dest.pos[1], 0.5) + 0.22;
  }
  const midTarget = mix3(from.target, dest.target, 0.5);
  if (crossPlace) midTarget[0] *= 0.25;

  flight = {
    from, to: dest, midPos, midTarget,
    start: now, dur, crossPlace,
    swapped: !crossPlace,
    bankSign: dest.pos[0] >= from.pos[0] ? 1 : -1
  };
  state = { si, bi };
  if (crossPlace) {
    // Fade text out while flying through the architectural portal; reveal upon arrival!
    $('#typography').classList.add('in-transit');
    sfxFly(dest.journey);
  } else {
    applyText(si, bi);
    sfxBeat(dest.journey);
  }
  setHash();
}
function goFlat(idx, opts = {}) { const q = unflat(idx); go(q.si, q.bi, opts); }
function next() { goFlat(flatIndex(state.si, state.bi) + 1); }
function prev() { goFlat(flatIndex(state.si, state.bi) - 1); }
function applyHash() { const h = parseHash(); if (h) go(h.si, h.bi, { instant: QUICK }); }

// ── Live 3D Overview Thumbnails (Rendered straight from the continuous world) ──
let thumbsCaptured = false;
function captureSceneThumbs() {
  if (thumbsCaptured) return;
  thumbsCaptured = true;
  const tc = document.createElement('canvas');
  tc.width = 480; tc.height = 270;
  const tg = tc.getContext('2d');
  const now = performance.now() / 1000;
  const imgs = document.querySelectorAll('#ovGrid .ov-thumb');
  STORYBOARD.forEach((sc, si) => {
    const s = shotFor(si, 0);
    renderWorld(s.pos, s.target, s.fov, 0, s.journey, now);
    tg.drawImage(canvas, 0, 0, 480, 270);
    if (imgs[si]) imgs[si].src = tc.toDataURL('image/jpeg', 0.85);
  });
  renderWorld(curCam.pos, curCam.target, curCam.fov, 0, curCam.journey, now);
}
function buildOverview() {
  const cols = Math.min(5, STORYBOARD.length);
  const grid = $('#ovGrid');
  grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  grid.innerHTML = STORYBOARD.map((s, i) =>
    `<button data-s="${i}"><img class="ov-thumb" alt="${s.place || s.title}"><b>${String(i + 1).padStart(2, '0')} · ${s.place || s.title}</b><span>${s.beats[0].headline.replace(/\n/g, ' ')}</span><em>연속 카메라 비행 · ${s.beats.length}비트</em></button>`
  ).join('');
  grid.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
    toggle('#overview', false);
    go(+btn.dataset.s, 0);
  }));
}
function toggle(sel, force) {
  const el = $(sel);
  if (!el) return;
  const show = force ?? el.classList.contains('hidden');
  el.classList.toggle('hidden', !show);
  if (sel === '#overview' && show) captureSceneThumbs();
}

// ── Adaptive Spatial Procedural Web Audio (Default OFF, M toggles) ─────
let AC = null, master = null, droneFilt = null, hall = null, audioOn = false;
function buildImpulse(sec, decay) {
  const len = Math.floor(AC.sampleRate * sec);
  const buf = AC.createBuffer(2, len, AC.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
  }
  return buf;
}
function initAudio() {
  if (AC) return;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  AC = new Ctx();
  master = AC.createGain(); master.gain.value = 0;
  droneFilt = AC.createBiquadFilter(); droneFilt.type = 'lowpass'; droneFilt.frequency.value = 420; droneFilt.Q.value = 0.7;
  hall = AC.createConvolver(); hall.buffer = buildImpulse(2.6, 2.6);
  master.connect(droneFilt); hall.connect(droneFilt); droneFilt.connect(AC.destination);
  // Warm open fifth cinema pad drone (A1 + E2 + B2)
  for (const [f, gVal] of [[55.0, 0.022], [82.41, 0.014], [123.47, 0.007]]) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f; g.gain.value = gVal;
    o.connect(g); g.connect(master); o.start();
  }
}
function playNote(freq, dur, type, gain, slide = 0) {
  if (!AC || !audioOn) return;
  const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(28, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); if (hall) g.connect(hall);
  o.start(t); o.stop(t + dur + 0.05);
}
function sfxBeat(j) {
  if (!AC || !audioOn) return;
  const scale = [329.63, 392.0, 440.0, 493.88, 587.33];
  const f = scale[Math.min(scale.length - 1, Math.floor(j * scale.length))];
  playNote(f, 0.38, 'sine', 0.036, 0);
}
function sfxFly(j) {
  if (!AC || !audioOn) return;
  // Soft cinema air-swell + harmonic bloom as camera glides into next architectural place
  playNote(73.42, 1.35, 'sine', 0.14, 18);
  playNote(220 + j * 140, 0.85, 'triangle', 0.024, 90);
}
function toggleAudio() {
  initAudio();
  if (!AC) return;
  audioOn = !audioOn;
  AC.resume().catch(() => {});
  master.gain.linearRampToValueAtTime(audioOn ? 0.65 : 0.0, AC.currentTime + 0.25);
  const btn = $('#muteBtn');
  if (btn) { btn.classList.toggle('on', audioOn); btn.textContent = audioOn ? '음 ON' : '음'; }
}

// ── Inputs ─────────────────────────────────────────────────────────────
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') prev();
  else if (k === 'o') { toggle('#notes', false); toggle('#helpModal', false); toggle('#overview'); }
  else if (k === 'n') { toggle('#overview', false); toggle('#helpModal', false); toggle('#notes'); }
  else if (k === 'm') toggleAudio();
  else if (k === 'a') { auto = !auto; $('#autoBtn')?.classList.toggle('on', auto); }
  else if (k === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.(); }
  else if (e.key === '.') { blackout = !blackout; document.body.classList.toggle('blackout', blackout); }
  else if (k === '?') { toggle('#overview', false); toggle('#notes', false); toggle('#helpModal'); }
  else if (/^[1-9]$/.test(e.key)) {
    const idx = +e.key - 1;
    if (idx < STORYBOARD.length) go(idx, 0);
  }
  else if (e.key === 'Escape') { toggle('#overview', false); toggle('#notes', false); toggle('#helpModal', false); }
});

$('#nextBtn').addEventListener('click', e => { e.stopPropagation(); next(); });
$('#prevBtn').addEventListener('click', e => { e.stopPropagation(); prev(); });
$('#ovBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#notes', false); toggle('#helpModal', false); toggle('#overview'); });
$('#noteBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#overview', false); toggle('#helpModal', false); toggle('#notes'); });
$('#muteBtn').addEventListener('click', e => { e.stopPropagation(); toggleAudio(); });
$('#helpBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#overview', false); toggle('#notes', false); toggle('#helpModal'); });
$('#autoBtn')?.addEventListener('click', e => { e.stopPropagation(); auto = !auto; e.currentTarget.classList.toggle('on', auto); });

document.addEventListener('click', e => {
  if (e.target.closest('#controls,.panel')) return;
  const x = e.clientX / Math.max(1, innerWidth);
  if (x > 0.55) next();
  else if (x < 0.45) prev();
});
let wheelAcc = 0, wheelLock = 0;
window.addEventListener('wheel', e => {
  const now = performance.now();
  wheelAcc += e.deltaY;
  if (now < wheelLock) return;
  if (Math.abs(wheelAcc) > 56) {
    wheelAcc > 0 ? next() : prev();
    wheelAcc = 0;
    wheelLock = now + 450;
  }
}, { passive: true });
window.addEventListener('hashchange', applyHash);

// ── Public Dual API (window.kn3d + window.webglDeck) ───────────────────
const sceneMeta = STORYBOARD.map(s => ({
  id: s.id, title: s.title, place: s.place || s.title,
  mode: 'continuous-flythrough', beats: s.beats.length, notes: s.notes || []
}));
window.kn3d = {
  version: '3.0-cinema',
  go: (s, b = 1, opts) => {
    const si = typeof s === 'number' ? s - 1 : STORYBOARD.findIndex(x => x.id === s);
    if (si >= 0) go(si, b - 1, opts);
  },
  next, prev,
  flyProgress: () => flight ? clamp((performance.now() / 1000 - flight.start) / flight.dur, 0, 1) : 1,
  state: () => ({
    scene: state.si + 1, beat: state.bi + 1,
    sceneIndex: state.si, beatIndex: state.bi,
    id: STORYBOARD[state.si].id, place: STORYBOARD[state.si].place || STORYBOARD[state.si].title,
    flying: !!flight, journey: +curCam.journey.toFixed(3), auto, audioOn, blackout
  }),
  scenes: sceneMeta
};
window.webglDeck = {
  state: () => ({
    sceneIndex: state.si, beatIndex: state.bi,
    scene: STORYBOARD[state.si].id, beat: state.bi + 1,
    transitioning: !!flight, auto, muted: !audioOn, fallback: false
  }),
  goto: (s, b = 1) => window.kn3d.go(s, b),
  next, prev,
  setTransition: () => next(),
  warmAll: () => Promise.resolve(true),
  scenes: sceneMeta
};

buildOverview();
const initH = parseHash();
if (initH) { state = initH; curCam = shotFor(state.si, state.bi); }
applyText(state.si, state.bi);

// ── Main Continuous Cinema Render Loop ─────────────────────────────────
let lastAuto = performance.now() / 1000;
function loop() {
  const now = performance.now() / 1000;
  smPtrX = lerp(smPtrX, ptrX, 0.05);
  smPtrY = lerp(smPtrY, ptrY, 0.05);

  let roll = 0;
  let fovBoost = 0;

  if (flight) {
    const rawP = clamp((now - flight.start) / flight.dur, 0, 1);
    const e = flight.crossPlace ? easeInOutQuint(rawP) : easeInOutCubic(rawP);
    // Quadratic Bezier spline (from -> mid -> to) glides smoothly through doorways!
    const omt = 1 - e;
    const p1 = mix3(flight.from.pos, flight.midPos, e);
    const p2 = mix3(flight.midPos, flight.to.pos, e);
    curCam.pos = mix3(p1, p2, e);

    const t1 = mix3(flight.from.target, flight.midTarget, e);
    const t2 = mix3(flight.midTarget, flight.to.target, e);
    curCam.target = mix3(t1, t2, e);

    curCam.fov = lerp(flight.from.fov, flight.to.fov, e);
    curCam.journey = lerp(flight.from.journey, flight.to.journey, e);

    if (flight.crossPlace) {
      const bell = Math.sin(rawP * Math.PI);
      roll = bell * 0.022 * flight.bankSign;
      fovBoost = bell * 4.2;
      // Reveal incoming place's title smoothly as camera arrives (72% through fly-through)
      if (!flight.swapped && rawP >= 0.72) {
        flight.swapped = true;
        applyText(state.si, state.bi);
        $('#typography').classList.remove('in-transit');
      }
    }
    if (rawP >= 1) {
      curCam = { pos: flight.to.pos.slice(), target: flight.to.target.slice(), fov: flight.to.fov, journey: flight.to.journey };
      if (!flight.swapped) { applyText(state.si, state.bi); $('#typography').classList.remove('in-transit'); }
      flight = null;
      lastAuto = now;
    }
  }

  // Adaptive ambient filter brightness opens smoothly as you approach the open Horizon Terrace
  if (droneFilt && audioOn && AC) {
    droneFilt.frequency.setTargetAtTime(340 + curCam.journey * 1150, AC.currentTime, 0.35);
  }

  // Gentle organic Steadicam breathing + pointer parallax (suppressed in headless/reduced-motion)
  const drawPos = curCam.pos.slice();
  const drawTgt = curCam.target.slice();
  if (!HEADLESS && !REDUCED) {
    drawPos[0] += smPtrX * 0.32 + Math.sin(now * 0.35) * 0.05;
    drawPos[1] += -smPtrY * 0.16 + Math.cos(now * 0.42) * 0.035;
  }

  renderWorld(drawPos, drawTgt, curCam.fov + fovBoost, roll, curCam.journey, now);

  // Update hairline journey progress bar
  const progEl = $('#progress i');
  if (progEl) {
    const pct = ((flatIndex(state.si, state.bi) + 1) / flatCount()) * 100;
    progEl.style.width = pct.toFixed(2) + '%';
  }
  if (auto && !flight && now - lastAuto > 4.2) {
    lastAuto = now;
    next();
  }
  if (!firstFrame) {
    firstFrame = true;
    window.ready = true;
  }
  requestAnimationFrame(loop);
}
window.ready = false;
requestAnimationFrame(loop);
})();
