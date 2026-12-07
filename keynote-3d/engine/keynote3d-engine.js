/* keynote3d-engine.js — Keynote-3D v2 Real-Time WebGL2 Presentation Engine
   Zero external dependencies · WebGL2 #version 300 es · Cook-Torrance GGX PBR ·
   Analytic Anti-Aliased Reflective Floor · Multi-Pass HDR Bloom + ACES Filmic ·
   10 GLSL Render-Target Transitions · 5 Camera Rigs · Procedural Web Audio. */
(function(){
'use strict';

const cfg = window.__KEYNOTE3D_CONFIG__ || {};
const STORYBOARD = cfg.scenes || [];
const TITLE = cfg.title || 'keynote-3d';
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
const easeCubic = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const easeOutQuint = t => 1 - Math.pow(1 - t, 5);
const fract = v => v - Math.floor(v);
const rand = i => fract(Math.sin(i * 127.1 + 311.7) * 43758.5453123);

const sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mix3 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];

function m4mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) {
    const c4 = c * 4;
    const b0 = b[c4], b1 = b[c4 + 1], b2 = b[c4 + 2], b3 = b[c4 + 3];
    o[c4]     = a[0] * b0 + a[4] * b1 + a[8]  * b2 + a[12] * b3;
    o[c4 + 1] = a[1] * b0 + a[5] * b1 + a[9]  * b2 + a[13] * b3;
    o[c4 + 2] = a[2] * b0 + a[6] * b1 + a[10] * b2 + a[14] * b3;
    o[c4 + 3] = a[3] * b0 + a[7] * b1 + a[11] * b2 + a[15] * b3;
  }
  return o;
}
function trs(x, y, z, rx, ry, rz, sx, sy, sz) {
  const cx = Math.cos(rx), sxr = Math.sin(rx);
  const cy = Math.cos(ry), syr = Math.sin(ry);
  const cz = Math.cos(rz), szr = Math.sin(rz);
  // R = Ry * Rx * Rz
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
  const f = 1 / Math.tan(fov * DEG * .5), nf = 1 / (near - far);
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

// ── Static Fallback if WebGL2 Unavailable ──────────────────────────────
function showFallback(reason) {
  const fb = $('#fallback');
  if (!fb) return;
  const list = STORYBOARD.map((s, i) =>
    `<div class="fb-card"><span>${String(i + 1).padStart(2, '0')} · ${s.title}</span><h3>${s.beats[0].headline}</h3><p>${s.beats[0].sub}</p></div>`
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
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    throw new Error(gl.getShaderInfoLog(s) || 'shader compile failed');
  }
  return s;
}
function createProg(vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(p) || 'program link failed');
  }
  return p;
}
function getUniforms(p, names) {
  const o = {};
  for (const n of names) o[n] = gl.getUniformLocation(p, n);
  return o;
}

// ── 1. Cook-Torrance GGX PBR + Volumetric + Instanced Vertex Shader ────
const meshVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec3 iOffset;
layout(location=3) in vec3 iScale;
layout(location=4) in vec3 iColor;
layout(location=5) in float iPhase;
uniform mat4 uModel, uView, uProj;
uniform vec3 uColor;
uniform float uTime, uBeat, uAlpha, uInstanced, uWaveMode;
out vec3 vNormal;
out vec3 vWorld;
out vec3 vColor;
out float vAlpha;
out float vLocalY;
out float vCrown;
void main(){
  vec3 pos = aPos;
  vec3 n = aNormal;
  vec3 col = uColor;
  float crown = 0.0;
  vLocalY = aPos.y;
  if (uInstanced > 0.5) {
    vec3 sc = iScale;
    vec3 off = iOffset;
    if (uWaveMode > 0.5 && uWaveMode < 1.5) {
      // Architectural monolith harmonic wave
      pos.y += 0.5;
      float w = 0.80 + 0.24 * sin(iPhase * 0.85 + uTime * 0.65 + uBeat * 0.85);
      sc.y *= w;
      vLocalY = pos.y;
      crown = smoothstep(0.92, 0.995, pos.y);
    } else if (uWaveMode >= 1.5 && uWaveMode < 2.5) {
      // Orbital telemetry micro-nodes
      float ang = uTime * (0.16 + fract(iPhase * 0.37) * 0.14) + iPhase;
      float ca = cos(ang), sa = sin(ang);
      off.xz = mat2(ca, sa, -sa, ca) * off.xz;
      off.y += sin(uTime * 0.85 + iPhase * 1.7) * 0.09;
    } else if (uWaveMode >= 2.5) {
      // Acoustic harmonic resonator ribbons
      pos.y += 0.5;
      float h = 0.22 + 0.78 * (0.5 + 0.5 * sin(iPhase * 1.4 - uTime * 2.1 + uBeat * 1.1) * cos(iPhase * 0.45 + uTime * 0.7));
      sc.y *= (0.35 + h * 1.15);
      vLocalY = pos.y;
      crown = smoothstep(0.86, 1.0, pos.y);
    }
    pos = pos * sc + off;
    col = iColor;
  }
  vec4 world = uModel * vec4(pos, 1.0);
  vWorld = world.xyz;
  // Approximate inverse-transpose for non-uniform scale columns
  vec3 sx = vec3(length(uModel[0].xyz), length(uModel[1].xyz), length(uModel[2].xyz));
  mat3 rot = mat3(
    uModel[0].xyz / max(sx.x, 0.0001),
    uModel[1].xyz / max(sx.y, 0.0001),
    uModel[2].xyz / max(sx.z, 0.0001)
  );
  vNormal = normalize(rot * (n / max(sx, vec3(0.0001))));
  vColor = col;
  vAlpha = uAlpha;
  vCrown = crown;
  gl_Position = uProj * uView * world;
}`;

// ── 2. Cook-Torrance GGX PBR + Volumetric Shaft + Distance Fog FS ──────
const meshFS = `#version 300 es
precision highp float;
in vec3 vNormal;
in vec3 vWorld;
in vec3 vColor;
in float vAlpha;
in float vLocalY;
in float vCrown;
uniform vec3 uCamPos, uDirDir, uDirColor, uRimColor, uSpotPos, uSpotDir, uSpotColor, uAmbient, uFogColor, uEmissiveColor;
uniform float uSpotInner, uSpotOuter, uEmissive, uVolume, uTime, uMetallic, uRoughness, uFogDensity;
out vec4 outColor;

const float PI = 3.14159265;
float hash3(vec3 p){ return fract(sin(dot(p, vec3(17.1, 31.7, 11.3))) * 43758.5453); }
float noise3(vec3 p){
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y),
    f.z
  );
}

vec3 pbrLight(vec3 N, vec3 V, vec3 L, vec3 radiance, vec3 albedo, float metallic, float rough) {
  vec3 H = normalize(V + L);
  float NdotL = max(dot(N, L), 0.0);
  float NdotV = max(dot(N, V), 0.001);
  float NdotH = max(dot(N, H), 0.0);
  float VdotH = max(dot(V, H), 0.0);
  float a = rough * rough;
  float a2 = a * a;
  float denom = NdotH * NdotH * (a2 - 1.0) + 1.0;
  float D = a2 / max(PI * denom * denom, 0.0001);
  float k = (rough + 1.0) * (rough + 1.0) * 0.125;
  float G = (NdotV / (NdotV * (1.0 - k) + k)) * (NdotL / (NdotL * (1.0 - k) + k));
  vec3 F0 = mix(vec3(0.04), albedo, metallic);
  vec3 F = F0 + (1.0 - F0) * pow(1.0 - VdotH, 5.0);
  vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
  vec3 kD = (1.0 - F) * (1.0 - metallic);
  return (kD * albedo / PI + spec) * radiance * NdotL;
}

void main(){
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorld);
  float camDist = length(uCamPos - vWorld);

  if (uVolume > 0.5) {
    // Soft feathered volumetric cone — smooth radial & vertical falloff, zero hard silhouette
    float ndv = abs(dot(N, V));
    float edgeSoft = pow(ndv, 1.55);
    float topFade = smoothstep(0.50, 0.20, vLocalY);
    float botFade = smoothstep(-0.50, 0.12, vLocalY);
    float dust = 0.78 + 0.22 * noise3(vWorld * 1.85 + vec3(0.0, uTime * 0.16, uTime * 0.07));
    float alpha = vAlpha * edgeSoft * topFade * botFade * dust;
    vec3 col = mix(uSpotColor, vec3(1.0, 0.86, 0.62), smoothstep(-0.2, 0.42, vLocalY) * 0.45);
    outColor = vec4(col * 1.15, clamp(alpha, 0.0, 0.42));
    return;
  }

  float rough = clamp(uRoughness, 0.08, 0.96);
  float metal = clamp(uMetallic, 0.0, 1.0);
  vec3 albedo = vColor;

  // Hemisphere studio IBL + ambient
  float hemi = N.y * 0.5 + 0.5;
  vec3 skyCol = uAmbient * 1.65 + uRimColor * 0.14;
  vec3 gndCol = uAmbient * 0.45;
  vec3 lit = albedo * mix(gndCol, skyCol, hemi) * (1.0 - metal * 0.45);
  // Subtle IBL specular environment reflection
  vec3 R = reflect(-V, N);
  float envSpec = pow(max(R.y * 0.5 + 0.5, 0.0), mix(3.0, 18.0, 1.0 - rough));
  vec3 Fenv = mix(vec3(0.04), albedo, metal) + (1.0 - mix(vec3(0.04), albedo, metal)) * pow(1.0 - max(dot(N, V), 0.0), 4.0);
  lit += Fenv * mix(uRimColor * 0.22, uSpotColor * 0.28, smoothstep(-0.2, 0.9, R.y)) * envSpec * (1.15 - rough);

  // Key directional light
  vec3 Ldir = normalize(-uDirDir);
  lit += pbrLight(N, V, Ldir, uDirColor * 2.6, albedo, metal, rough);

  // Warm / focused Studio Spotlight
  vec3 Ls = uSpotPos - vWorld;
  float sDist = max(length(Ls), 0.01);
  vec3 sL = Ls / sDist;
  float cone = dot(-sL, normalize(uSpotDir));
  float spotMask = smoothstep(uSpotOuter, uSpotInner, cone);
  float atten = spotMask / (1.0 + sDist * sDist * 0.055);
  lit += pbrLight(N, V, sL, uSpotColor * 4.4 * atten, albedo, metal, rough);

  // Crisp studio rim light
  float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.0);
  lit += uRimColor * fresnel * (0.28 + metal * 0.35);

  // Emissive core / architectural crown strip
  vec3 emCol = length(uEmissiveColor) > 0.001 ? uEmissiveColor : albedo;
  lit += emCol * uEmissive;
  if (vCrown > 0.01) {
    lit += mix(albedo * 1.6, uRimColor * 1.15, 0.45) * vCrown * 0.55;
  }

  // Smooth exponential distance & height fog (dissolves far geometry into obsidian depth)
  float fogF = 1.0 - exp(-pow(camDist * uFogDensity, 1.85));
  lit = mix(lit, uFogColor, clamp(fogF, 0.0, 0.94));
  outColor = vec4(lit, vAlpha);
}`;

// ── 3. Analytic Anti-Aliased Reflective Studio Floor Shader ────────────
const floorVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
uniform mat4 uView, uProj;
out vec3 vWorld;
void main(){
  vWorld = aPos;
  gl_Position = uProj * uView * vec4(aPos, 1.0);
}`;

const floorFS = `#version 300 es
precision highp float;
in vec3 vWorld;
uniform vec3 uCamPos, uFloorColor, uGridColor, uSpotPos, uSpotDir, uSpotColor, uRimColor, uFogColor, uGlowPos, uGlowColor;
uniform vec2 uFocusXZ;
uniform float uSpotInner, uSpotOuter, uAoRadius, uGlowRadius, uFogDensity, uGridScale;
out vec4 outColor;

void main(){
  vec2 xz = vWorld.xz;
  vec3 N = vec3(0.0, 1.0, 0.0);
  vec3 V = normalize(uCamPos - vWorld);
  float camDist = length(uCamPos - vWorld);
  float focusDist = length(xz - uFocusXZ);

  // Analytic screen-space anti-aliased architectural grid (sub-pixel sharp, zero moire)
  vec2 gCoord = xz / uGridScale;
  vec2 fw = max(fwidth(gCoord), vec2(0.0005));
  vec2 gridUV = abs(fract(gCoord - 0.5) - 0.5) / fw;
  float minorLine = 1.0 - min(min(gridUV.x, gridUV.y), 1.0);

  vec2 mCoord = xz / (uGridScale * 3.0);
  vec2 mfw = max(fwidth(mCoord), vec2(0.0005));
  vec2 mUV = abs(fract(mCoord - 0.5) - 0.5) / mfw;
  float majorLine = 1.0 - min(min(mUV.x, mUV.y), 1.0);

  float gridFade = smoothstep(14.5, 2.2, focusDist) * smoothstep(26.0, 4.0, camDist);
  float gridMask = clamp(minorLine * 0.24 + majorLine * 0.45, 0.0, 1.0) * gridFade;

  // Matte-satin obsidian base + subtle grid lines
  vec3 col = uFloorColor + uGridColor * gridMask;

  // Spotlight pool + glossy grazing reflection on studio floor
  vec3 Ls = uSpotPos - vWorld;
  float sDist = max(length(Ls), 0.05);
  vec3 sL = Ls / sDist;
  float cone = dot(-sL, normalize(uSpotDir));
  float spot = smoothstep(uSpotOuter, uSpotInner, cone);
  float atten = spot / (1.0 + sDist * sDist * 0.06);
  vec3 H = normalize(V + sL);
  float spec = pow(max(dot(N, H), 0.0), 42.0);
  float diff = max(sL.y, 0.0);
  col += uSpotColor * (uFloorColor * 2.4 * diff + vec3(0.32) * spec) * atten * 2.2;

  // Simulated soft glossy floor reflection of hero emissive sculpture
  vec3 reflDir = reflect(-V, N);
  vec3 toGlow = uGlowPos - vWorld;
  float gDist = length(toGlow);
  float reflAlign = pow(max(dot(normalize(toGlow), reflDir), 0.0), 14.0);
  float gPool = exp(-dot(xz - uGlowPos.xz, xz - uGlowPos.xz) / max(uGlowRadius * uGlowRadius, 0.25));
  col += uGlowColor * (gPool * 0.24 + reflAlign * 0.42 / (1.0 + gDist * 0.28));

  // Subtle dark contact AO shadow directly beneath hero plinth / sculpture
  float ao = mix(0.38, 1.0, smoothstep(0.18, max(uAoRadius, 0.4), focusDist));
  col *= ao;

  // Subtle horizon Fresnel sheen
  float fres = pow(1.0 - max(V.y, 0.0), 4.0) * 0.07;
  col += uRimColor * fres * gridFade;

  // Seamless dissolve into infinite studio obsidian horizon
  float fogF = 1.0 - exp(-pow(camDist * uFogDensity * 1.15, 1.95));
  float radialFade = smoothstep(19.0, 9.0, focusDist);
  col = mix(uFogColor, col, radialFade * (1.0 - clamp(fogF, 0.0, 0.98)));
  outColor = vec4(col, 1.0);
}`;

// ── 4. Delicate Atmospheric Dust & Bokeh Particles ─────────────────────
const particleVS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;
layout(location=1) in float aSeed;
layout(location=2) in float aSize;
layout(location=3) in vec3 aColor;
uniform mat4 uView, uProj;
uniform float uTime, uDrift, uPointScale;
out vec3 vColor;
out float vSeed;
out float vDepthFade;
void main(){
  vec3 p = aPos;
  p.x += sin(uTime * 0.26 + aSeed * 3.1) * uDrift;
  p.y += sin(uTime * 0.34 + aSeed * 5.7) * uDrift * 0.65;
  p.z += cos(uTime * 0.22 + aSeed * 4.3) * uDrift;
  vec4 mv = uView * vec4(p, 1.0);
  gl_Position = uProj * mv;
  float dist = max(-mv.z, 0.6);
  gl_PointSize = clamp(aSize * uPointScale / dist, 1.2, 6.5);
  vDepthFade = smoothstep(18.0, 3.0, dist) * smoothstep(0.9, 2.2, dist);
  vColor = aColor;
  vSeed = aSeed;
}`;

const particleFS = `#version 300 es
precision highp float;
in vec3 vColor;
in float vSeed;
in float vDepthFade;
uniform float uTime, uAlpha;
out vec4 outColor;
void main(){
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = smoothstep(1.0, 0.1, d);
  a = a * a * uAlpha * vDepthFade * (0.58 + 0.42 * sin(uTime * 1.2 + vSeed * 9.0));
  if (a < 0.006) discard;
  outColor = vec4(vColor, a);
}`;

// ── 5. Fullscreen Quad + HDR Bloom Extract + Separable Gaussian Blur ───
const quadVS = `#version 300 es
layout(location=0) in vec2 aPos;
out vec2 vUv;
void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`;

const brightFS = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uThreshold;
in vec2 vUv;
out vec4 outColor;
void main(){
  vec3 c = texture(uTex, vUv).rgb;
  float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
  float soft = smoothstep(uThreshold - 0.18, uThreshold + 0.24, lum);
  outColor = vec4(c * soft, 1.0);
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

// ── 6. 10-Transition Composite + Bloom + ACES Filmic Shader ────────────
const compFS = `#version 300 es
precision highp float;
uniform sampler2D uTexA, uTexB, uBloom;
uniform float uProgress, uDir, uTx, uTime, uBloomStrength;
uniform vec2 uRes;
in vec2 vUv;
out vec4 outColor;

float hash2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise2(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash2(i), hash2(i + vec2(1.0, 0.0)), f.x),
    mix(hash2(i + vec2(0.0, 1.0)), hash2(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
vec4 TA(vec2 u){ return texture(uTexA, clamp(u, 0.0, 1.0)); }
vec4 TB(vec2 u){ return texture(uTexB, clamp(u, 0.0, 1.0)); }

void main(){
  vec2 uv = vUv, c = uv - 0.5;
  float p = smoothstep(0.0, 1.0, uProgress);
  float dir = uDir;
  int tx = int(uTx + 0.5);
  vec4 a = TA(uv), b = TB(uv), col;

  if (tx == 0) {
    // 0: fade — smooth optical cross-dissolve
    col = mix(a, b, p);
  } else if (tx == 1) {
    // 1: fold — 3D architectural hinge fold with crease shading
    float sp = 1.0 - p;
    if (uv.x < sp) {
      float uu = uv.x / max(sp, 0.001);
      col = TA(vec2(uu, uv.y)) * (1.0 - 0.42 * p * (1.0 - uu));
    } else {
      float uu = (uv.x - sp) / max(p, 0.001);
      col = TB(vec2(uu, uv.y)) * (0.72 + 0.28 * uu);
    }
    col = mix(col, b, smoothstep(0.88, 1.0, p));
  } else if (tx == 2) {
    // 2: wash — organic luminous ink wash
    float n = noise2(uv * 6.5 + uTime * 0.08) * 0.65 + noise2(uv * 13.0 - uTime * 0.06) * 0.35;
    float d = (uv.x * 0.6 + uv.y * 0.4) + (n - 0.5) * 0.18;
    float m = smoothstep(p - 0.14, p + 0.14, d);
    float edge = (1.0 - abs(m * 2.0 - 1.0)) * sin(3.14159 * p);
    col = mix(b, a, m);
    col.rgb += edge * vec3(0.28, 0.20, 0.10);
  } else if (tx == 3) {
    // 3: flaps — staggered horizontal architectural louver slats
    float row = floor(uv.y * 7.0);
    float sgn = mod(row, 2.0) * 2.0 - 1.0;
    float delay = row * 0.04;
    float lp = clamp((p - delay) / max(1.0 - 0.24, 0.01), 0.0, 1.0);
    vec2 su = uv + vec2(sgn * lp * 1.25 * dir, 0.0);
    float inside = step(0.0, su.x) * step(su.x, 1.0);
    col = mix(b, TA(su), inside);
  } else if (tx == 4) {
    // 4: slam — anamorphic zoom punch with subtle RGB split
    vec2 buv = c * mix(1.26, 1.0, p) + 0.5;
    vec2 auv = c * mix(1.0, 0.88, p) + 0.5;
    float ab = smoothstep(0.10, 0.88, p);
    float ca = sin(3.14159 * p) * 0.0055;
    vec4 bb = vec4(TB(buv + vec2(ca, 0.0)).r, TB(buv).g, TB(buv - vec2(ca, 0.0)).b, 1.0);
    col = mix(TA(auv), bb, ab);
  } else if (tx == 5) {
    // 5: daybreak — warm champagne horizon light sweep
    float xx = dir < 0.0 ? 1.0 - uv.x : uv.x;
    float e = p * 1.16;
    float m = smoothstep(e - 0.08, e, xx);
    float glow = exp(-abs(xx - e) * 28.0) * sin(3.14159 * p);
    col = mix(b, a, m);
    col.rgb += glow * vec3(0.95, 0.64, 0.30);
  } else if (tx == 6) {
    // 6: line — horizontal cinema split curtain with crisp optical seam
    float yy = abs(uv.y - 0.5) * 2.0;
    float m = 1.0 - smoothstep(p - 0.025, p + 0.025, yy);
    float side = sign(uv.x - 0.5) * p * 0.055 * (1.0 - p);
    col = mix(TA(uv + vec2(side, 0.0)), b, m);
    col.rgb += (1.0 - abs(m * 2.0 - 1.0)) * sin(3.14159 * p) * vec3(0.45, 0.65, 0.92);
  } else if (tx == 7) {
    // 7: tear — diagonal organic veil shear
    float d = uv.x * 0.72 + uv.y * 0.28 + (noise2(vec2(uv.y * 10.0, uTime * 0.08)) - 0.5) * 0.07;
    float m = smoothstep(p - 0.018, p + 0.018, d);
    float edge = (1.0 - abs(m * 2.0 - 1.0)) * sin(3.14159 * p);
    col = mix(b, a, m);
    col.rgb += edge * vec3(0.32, 0.24, 0.14);
  } else {
    // 8: portal-in / 9: portal-out — radial optical iris aperture
    vec2 q = c * vec2(uRes.x / uRes.y, 1.0);
    float r = length(q);
    float mr = length(vec2(uRes.x / uRes.y, 1.0) * 0.5) + 0.05;
    float rad;
    if (tx == 8) {
      rad = p * mr;
      vec2 buv = c * mix(1.38, 1.0, p) + 0.5;
      float inside = 1.0 - smoothstep(rad - 0.035, rad + 0.035, r);
      col = mix(a, TB(buv), inside);
    } else {
      rad = (1.0 - p) * mr;
      vec2 auv = c * mix(1.0, 1.28, p) + 0.5;
      float inside = 1.0 - smoothstep(rad - 0.035, rad + 0.035, r);
      col = mix(b, TA(auv), inside);
    }
    float ring = exp(-abs(r - rad) * 44.0) * sin(3.14159 * p);
    col.rgb += ring * vec3(0.75, 0.56, 0.30);
  }

  // Add multi-pass HDR Bloom (scaled cleanly during steady & transition states)
  vec3 bloom = texture(uBloom, uv).rgb * uBloomStrength;
  col.rgb += bloom;

  // ACES Filmic tone mapping + gentle studio vignette + 8-bit micro-dither
  col.rgb = aces(max(col.rgb * 1.06, 0.0));
  float vig = 1.0 - smoothstep(0.36, 1.16, length(c * vec2(1.08, 0.96)));
  col.rgb *= mix(0.76, 1.0, vig);
  col.rgb += (hash2(uv * uRes + fract(uTime) * 37.0) - 0.5) * 0.008;
  outColor = vec4(col.rgb, 1.0);
}`;

const meshProg     = createProg(meshVS, meshFS);
const floorProg    = createProg(floorVS, floorFS);
const particleProg = createProg(particleVS, particleFS);
const brightProg   = createProg(quadVS, brightFS);
const blurProg     = createProg(quadVS, blurFS);
const compProg     = createProg(quadVS, compFS);

const MU = getUniforms(meshProg, [
  'uModel','uView','uProj','uColor','uTime','uBeat','uAlpha','uInstanced','uWaveMode',
  'uCamPos','uDirDir','uDirColor','uRimColor','uSpotPos','uSpotDir','uSpotColor',
  'uAmbient','uFogColor','uEmissiveColor','uSpotInner','uSpotOuter','uEmissive',
  'uVolume','uMetallic','uRoughness','uFogDensity'
]);
const FU = getUniforms(floorProg, [
  'uView','uProj','uCamPos','uFloorColor','uGridColor','uSpotPos','uSpotDir',
  'uSpotColor','uRimColor','uFogColor','uGlowPos','uGlowColor','uFocusXZ',
  'uSpotInner','uSpotOuter','uAoRadius','uGlowRadius','uFogDensity','uGridScale'
]);
const PU = getUniforms(particleProg, ['uView','uProj','uTime','uDrift','uPointScale','uAlpha']);
const BU = getUniforms(brightProg, ['uTex','uThreshold']);
const BLU = getUniforms(blurProg, ['uTex','uDir']);
const CU = getUniforms(compProg, ['uTexA','uTexB','uBloom','uProgress','uDir','uTx','uTime','uBloomStrength','uRes']);

// ── Procedural 3D Geometry Generators ──────────────────────────────────
function makeCube() {
  const p = [], n = [], ix = [];
  const faces = [
    [[0,0,1], [[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]]],
    [[0,0,-1], [[1,-1,-1],[-1,-1,-1],[-1,1,-1],[1,1,-1]]],
    [[1,0,0], [[1,-1,1],[1,-1,-1],[1,1,-1],[1,1,1]]],
    [[-1,0,0], [[-1,-1,-1],[-1,-1,1],[-1,1,1],[-1,1,-1]]],
    [[0,1,0], [[-1,1,1],[1,1,1],[1,1,-1],[-1,1,-1]]],
    [[0,-1,0], [[-1,-1,-1],[1,-1,-1],[1,-1,1],[-1,-1,1]]]
  ];
  for (const [nn, vs] of faces) {
    const base = p.length / 3;
    for (const v of vs) { p.push(v[0] * .5, v[1] * .5, v[2] * .5); n.push(...nn); }
    ix.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  return { p, n, ix };
}
function makeFloorQuad(size = 54) {
  const s = size * .5;
  return { p: [-s, 0, -s, s, 0, -s, s, 0, s, -s, 0, s], n: [0,1,0, 0,1,0, 0,1,0, 0,1,0], ix: [0,1,2, 0,2,3] };
}
function makeCylinder(seg = 48, r = .5, h = 1, caps = true) {
  const p = [], n = [], ix = [];
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a);
    p.push(c * r, -h * .5, s * r, c * r, h * .5, s * r);
    n.push(c, 0, s, c, 0, s);
  }
  for (let i = 0; i < seg; i++) {
    const b = i * 2;
    ix.push(b, b + 2, b + 3, b, b + 3, b + 1);
  }
  if (caps) {
    let base = p.length / 3;
    p.push(0, -h * .5, 0); n.push(0, -1, 0);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU;
      p.push(Math.cos(a) * r, -h * .5, Math.sin(a) * r); n.push(0, -1, 0);
    }
    for (let i = 0; i < seg; i++) ix.push(base, base + i + 2, base + i + 1);
    base = p.length / 3;
    p.push(0, h * .5, 0); n.push(0, 1, 0);
    for (let i = 0; i <= seg; i++) {
      const a = i / seg * TAU;
      p.push(Math.cos(a) * r, h * .5, Math.sin(a) * r); n.push(0, 1, 0);
    }
    for (let i = 0; i < seg; i++) ix.push(base, base + i + 1, base + i + 2);
  }
  return { p, n, ix };
}
function makeLathe(profile, seg = 56) {
  // profile = [[r, y], ...] from top to bottom
  const p = [], n = [], ix = [];
  const rows = profile.length;
  const rns = [];
  for (let j = 0; j < rows; j++) {
    const prev = profile[Math.max(0, j - 1)];
    const next = profile[Math.min(rows - 1, j + 1)];
    const dr = next[0] - prev[0], dy = next[1] - prev[1];
    // outward normal for top-to-bottom profile
    const len = Math.hypot(dr, dy) || 1;
    rns.push([-dy / len, dr / len]);
  }
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a);
    for (let j = 0; j < rows; j++) {
      const [r, y] = profile[j];
      const [nr, ny] = rns[j];
      p.push(c * r, y, s * r);
      n.push(c * nr, ny, s * nr);
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < rows - 1; j++) {
      const a = i * rows + j, b = (i + 1) * rows + j;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { p, n, ix };
}
function makeVolCone(seg = 64, rTop = .14, rBot = .92, h = 1) {
  const p = [], n = [], ix = [];
  const dr = rBot - rTop;
  const nl = Math.hypot(h, dr) || 1;
  const ny = dr / nl, nr = h / nl;
  for (let i = 0; i <= seg; i++) {
    const a = i / seg * TAU, c = Math.cos(a), s = Math.sin(a);
    p.push(c * rTop, h * .5, s * rTop, c * rBot, -h * .5, s * rBot);
    n.push(c * nr, ny, s * nr, c * nr, ny, s * nr);
  }
  for (let i = 0; i < seg; i++) {
    const b = i * 2;
    ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
  }
  return { p, n, ix };
}
function makeGeodesic(subdiv = 1, flat = true) {
  const t = (1 + Math.sqrt(5)) / 2;
  let verts = [
    [-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],
    [t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]
  ].map(norm3);
  let tris = [
    [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
    [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
  ];
  for (let s = 0; s < subdiv; s++) {
    const cache = new Map(), next = [];
    const mid = (a, b) => {
      const k = a < b ? a + '_' + b : b + '_' + a;
      if (cache.has(k)) return cache.get(k);
      const va = verts[a], vb = verts[b];
      const idx = verts.length;
      verts.push(norm3([(va[0] + vb[0]) * .5, (va[1] + vb[1]) * .5, (va[2] + vb[2]) * .5]));
      cache.set(k, idx);
      return idx;
    };
    for (const [a, b, c] of tris) {
      const ab = mid(a, b), bc = mid(b, c), ca = mid(c, a);
      next.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = next;
  }
  const p = [], n = [], ix = [];
  if (flat) {
    let k = 0;
    for (const [a, b, c] of tris) {
      const va = verts[a], vb = verts[b], vc = verts[c];
      const fn = norm3(cross3(sub3(vb, va), sub3(vc, va)));
      p.push(...va, ...vb, ...vc);
      n.push(...fn, ...fn, ...fn);
      ix.push(k, k + 1, k + 2);
      k += 3;
    }
  } else {
    for (const v of verts) { p.push(...v); n.push(...v); }
    for (const tri of tris) ix.push(...tri);
  }
  return { p, n, ix };
}
function makeTorus(seg = 96, tube = 18, R = 1, r = .034) {
  const p = [], n = [], ix = [];
  for (let i = 0; i <= seg; i++) {
    const u = i / seg * TAU, cu = Math.cos(u), su = Math.sin(u);
    for (let j = 0; j <= tube; j++) {
      const v = j / tube * TAU, cv = Math.cos(v), sv = Math.sin(v);
      p.push((R + r * cv) * cu, r * sv, (R + r * cv) * su);
      n.push(cv * cu, sv, cv * su);
    }
  }
  for (let i = 0; i < seg; i++) {
    for (let j = 0; j < tube; j++) {
      const a = i * (tube + 1) + j, b = (i + 1) * (tube + 1) + j;
      ix.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  return { p, n, ix };
}

function createMesh(g, instData = null) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const pb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, pb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.p), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);

  const nb = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, nb);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.n), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(1);
  gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 0, 0);

  const ib = gl.createBuffer();
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(g.ix), gl.STATIC_DRAW);

  let instances = 0;
  if (instData) {
    const vb = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vb);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(instData), gl.STATIC_DRAW);
    const stride = 40;
    gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, stride, 0);  gl.vertexAttribDivisor(2, 1);
    gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, stride, 12); gl.vertexAttribDivisor(3, 1);
    gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 3, gl.FLOAT, false, stride, 24); gl.vertexAttribDivisor(4, 1);
    gl.enableVertexAttribArray(5); gl.vertexAttribPointer(5, 1, gl.FLOAT, false, stride, 36); gl.vertexAttribDivisor(5, 1);
    instances = instData.length / 10;
  }
  gl.bindVertexArray(null);
  return { vao, count: g.ix.length, instances };
}
function createParticles(list) {
  const arr = [];
  for (const q of list) arr.push(q.p[0], q.p[1], q.p[2], q.seed, q.size, q.color[0], q.color[1], q.color[2]);
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  const b = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, b);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 1, gl.FLOAT, false, 32, 12);
  gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 1, gl.FLOAT, false, 32, 16);
  gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 3, gl.FLOAT, false, 32, 20);
  gl.bindVertexArray(null);
  return { vao, count: list.length };
}

// ── Scene Asset Meshes ─────────────────────────────────────────────────
const cubeG = makeCube();
const shadeProfile = [
  [0.03, 0.56], [0.11, 0.54], [0.15, 0.44], [0.24, 0.36],
  [0.44, 0.24], [0.64, 0.08], [0.76, -0.10], [0.80, -0.22],
  [0.75, -0.24], [0.66, -0.10], [0.42, 0.14], [0.14, 0.34]
];
const M = {
  floor: createMesh(makeFloorQuad(60)),
  cube:  createMesh(cubeG),
  cyl:   createMesh(makeCylinder(48, .5, 1, true)),
  shade: createMesh(makeLathe(shadeProfile, 64)),
  beam:  createMesh(makeVolCone(72, .16, 1.05, 1)),
  beamInner: createMesh(makeVolCone(56, .11, .68, 1)),
  crystal: createMesh(makeGeodesic(1, true)),
  sphere:  createMesh(makeGeodesic(2, false)),
  torusThin:  createMesh(makeTorus(96, 18, 1, .022)),
  torusMed:   createMesh(makeTorus(96, 20, 1, .038)),
  torusHeavy: createMesh(makeTorus(96, 22, 1, .062))
};

// Instanced architectural monoliths (88 dark obsidian + brushed-brass towers, tight luxury skyline)
M.monoliths = createMesh(cubeG, (() => {
  const arr = [];
  let k = 0;
  for (let gx = -4; gx <= 4; gx++) {
    for (let gz = -4; gz <= 4; gz++) {
      const dist = Math.hypot(gx, gz);
      if (dist > 4.2) continue;
      const baseH = 0.65 + rand(k * 1.3 + 7) * 2.15 + Math.max(0, 2.3 - dist) * 0.42;
      const gold = rand(k + 41) > 0.85;
      const steel = !gold && rand(k + 83) > 0.65;
      const col = gold ? [0.46, 0.32, 0.16] : (steel ? [0.095, 0.135, 0.20] : [0.055, 0.072, 0.105]);
      const w = 0.30 + rand(k + 12) * 0.12;
      arr.push(gx * 0.78, 0, gz * 0.78, w, baseH, w, col[0], col[1], col[2], dist * 0.85 + rand(k) * 1.8);
      k++;
    }
  }
  return arr;
})());

// Instanced orbital telemetry micro-spheres (60 gleaming platinum/gold satellites hugging the gimbal)
const microSphereG = makeGeodesic(1, false);
M.nodes = createMesh(microSphereG, (() => {
  const arr = [];
  for (let i = 0; i < 60; i++) {
    const ring = i % 3;
    const a = (i / 60) * TAU * 3 + ring * 1.05;
    const R = 1.12 + ring * 0.24;
    const y = 2.15 + Math.sin(a * 2 + ring) * 0.22;
    const warm = i % 3 === 0;
    const col = warm ? [0.96, 0.72, 0.38] : [0.52, 0.68, 0.90];
    const sz = warm ? 0.042 : 0.030;
    arr.push(Math.cos(a) * R, y, Math.sin(a) * R, sz, sz, sz, col[0], col[1], col[2], i * 0.57 + ring);
  }
  return arr;
})());

// Instanced 3D acoustic harmonic resonators (126 sleek low-slung obsidian & champagne-gold bars)
M.acoustic = createMesh(cubeG, (() => {
  const arr = [];
  for (let row = 0; row < 3; row++) {
    const count = 42;
    const zOff = (row - 1) * 0.76;
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1);
      const x = (u - 0.5) * 4.4;
      const z = zOff + Math.sin(u * Math.PI * 2.0 + row * 1.1) * 0.34;
      const env = Math.pow(Math.sin(u * Math.PI), 1.25);
      const h = (0.18 + env * 1.18) * (row === 1 ? 1.12 : 0.72);
      const col = row === 1 ? [0.68, 0.48, 0.24] : (row === 0 ? [0.11, 0.16, 0.24] : [0.08, 0.11, 0.17]);
      arr.push(x, 0.04, z, 0.046, h, 0.046, col[0], col[1], col[2], u * 7.2 + row * 1.3);
    }
  }
  return arr;
})());

// Delicate micro-dust particles around lamp & ambient motes
M.dust = createParticles((() => {
  const arr = [];
  for (let i = 0; i < 95; i++) {
    const rr = Math.sqrt(rand(i + 5)) * 1.35;
    const a = rand(i + 51) * TAU;
    arr.push({
      p: [1.55 + Math.cos(a) * rr, 0.25 + rand(i + 91) * 2.75, Math.sin(a) * rr],
      seed: rand(i + 101) * 12,
      size: 1.0 + rand(i + 23) * 1.5,
      color: [0.96, 0.76, 0.44]
    });
  }
  return arr;
})());
M.motes = createParticles((() => {
  const arr = [];
  for (let i = 0; i < 85; i++) {
    const a = rand(i * 3) * TAU, r = 1.6 + rand(i + 21) * 4.2;
    arr.push({
      p: [Math.cos(a) * r, 0.55 + rand(i + 37) * 3.6, Math.sin(a) * r],
      seed: rand(i + 113) * 12,
      size: 0.9 + rand(i + 47) * 1.4,
      color: i % 3 === 0 ? [0.94, 0.72, 0.40] : [0.56, 0.72, 0.94]
    });
  }
  return arr;
})());

// ── Render Targets (Scene A, Scene B, Half-Res Bloom Ping-Pong) ────────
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
function freeRT(rt) {
  if (!rt) return;
  gl.deleteTexture(rt.tex);
  if (rt.depth) gl.deleteRenderbuffer(rt.depth);
  gl.deleteFramebuffer(rt.fb);
}
let rtA = null, rtB = null, rtBloom1 = null, rtBloom2 = null;
function resizeTargets() {
  freeRT(rtA); freeRT(rtB); freeRT(rtBloom1); freeRT(rtBloom2);
  rtA = makeRT(canvas.width, canvas.height, true);
  rtB = makeRT(canvas.width, canvas.height, true);
  const bw = Math.max(1, canvas.width >> 1), bh = Math.max(1, canvas.height >> 1);
  rtBloom1 = makeRT(bw, bh, false);
  rtBloom2 = makeRT(bw, bh, false);
}

const quadVao = gl.createVertexArray();
gl.bindVertexArray(quadVao);
const qb = gl.createBuffer();
gl.bindBuffer(gl.ARRAY_BUFFER, qb);
gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
gl.enableVertexAttribArray(0);
gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
gl.bindVertexArray(null);

function resize() {
  const d = Math.min(devicePixelRatio || 1, 2);
  const w = Math.max(1, Math.floor(innerWidth * d));
  const h = Math.max(1, Math.floor(innerHeight * d));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
    resizeTargets();
  }
  gl.viewport(0, 0, w, h);
}
window.addEventListener('resize', resize);
resize();

// ── Draw Helpers ───────────────────────────────────────────────────────
function drawFloor(view, proj, cam, cfgF) {
  gl.useProgram(floorProg);
  gl.uniformMatrix4fv(FU.uView, false, view);
  gl.uniformMatrix4fv(FU.uProj, false, proj);
  gl.uniform3fv(FU.uCamPos, cam);
  gl.uniform3fv(FU.uFloorColor, cfgF.floorColor);
  gl.uniform3fv(FU.uGridColor, cfgF.gridColor);
  gl.uniform3fv(FU.uSpotPos, cfgF.spotPos);
  gl.uniform3fv(FU.uSpotDir, cfgF.spotDir);
  gl.uniform3fv(FU.uSpotColor, cfgF.spotColor);
  gl.uniform3fv(FU.uRimColor, cfgF.rimColor);
  gl.uniform3fv(FU.uFogColor, cfgF.fogColor);
  gl.uniform3fv(FU.uGlowPos, cfgF.glowPos);
  gl.uniform3fv(FU.uGlowColor, cfgF.glowColor);
  gl.uniform2fv(FU.uFocusXZ, cfgF.focusXZ);
  gl.uniform1f(FU.uSpotInner, cfgF.inner);
  gl.uniform1f(FU.uSpotOuter, cfgF.outer);
  gl.uniform1f(FU.uAoRadius, cfgF.aoRadius ?? 1.4);
  gl.uniform1f(FU.uGlowRadius, cfgF.glowRadius ?? 2.8);
  gl.uniform1f(FU.uFogDensity, cfgF.fogDensity ?? 0.055);
  gl.uniform1f(FU.uGridScale, cfgF.gridScale ?? 1.5);
  gl.enable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.bindVertexArray(M.floor.vao);
  gl.drawElements(gl.TRIANGLES, M.floor.count, gl.UNSIGNED_SHORT, 0);
  gl.bindVertexArray(null);
}
function beginMesh(view, proj, cam, time, beat, cfgL) {
  gl.useProgram(meshProg);
  gl.uniformMatrix4fv(MU.uView, false, view);
  gl.uniformMatrix4fv(MU.uProj, false, proj);
  gl.uniform3fv(MU.uCamPos, cam);
  gl.uniform1f(MU.uTime, time);
  gl.uniform1f(MU.uBeat, beat);
  gl.uniform3fv(MU.uDirDir, cfgL.dirDir);
  gl.uniform3fv(MU.uDirColor, cfgL.dirColor);
  gl.uniform3fv(MU.uRimColor, cfgL.rimColor);
  gl.uniform3fv(MU.uSpotPos, cfgL.spotPos);
  gl.uniform3fv(MU.uSpotDir, cfgL.spotDir);
  gl.uniform3fv(MU.uSpotColor, cfgL.spotColor);
  gl.uniform3fv(MU.uAmbient, cfgL.ambient);
  gl.uniform3fv(MU.uFogColor, cfgL.fogColor);
  gl.uniform1f(MU.uSpotInner, cfgL.inner);
  gl.uniform1f(MU.uSpotOuter, cfgL.outer);
  gl.uniform1f(MU.uFogDensity, cfgL.fogDensity ?? 0.052);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}
function drawMesh(mesh, model, color, opt = {}) {
  gl.uniformMatrix4fv(MU.uModel, false, model);
  gl.uniform3fv(MU.uColor, color);
  gl.uniform3fv(MU.uEmissiveColor, opt.emissiveColor || [0, 0, 0]);
  gl.uniform1f(MU.uAlpha, opt.alpha ?? 1);
  gl.uniform1f(MU.uEmissive, opt.emissive ?? 0);
  gl.uniform1f(MU.uVolume, opt.volume ? 1 : 0);
  gl.uniform1f(MU.uMetallic, opt.metallic ?? 0.35);
  gl.uniform1f(MU.uRoughness, opt.roughness ?? 0.38);
  gl.uniform1f(MU.uInstanced, mesh.instances ? 1 : 0);
  gl.uniform1f(MU.uWaveMode, opt.waveMode || 0);
  gl.bindVertexArray(mesh.vao);
  if (mesh.instances) gl.drawElementsInstanced(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0, mesh.instances);
  else gl.drawElements(gl.TRIANGLES, mesh.count, gl.UNSIGNED_SHORT, 0);
  gl.bindVertexArray(null);
}
function drawParticles(mesh, view, proj, time, drift, alpha) {
  gl.useProgram(particleProg);
  gl.uniformMatrix4fv(PU.uView, false, view);
  gl.uniformMatrix4fv(PU.uProj, false, proj);
  gl.uniform1f(PU.uTime, time);
  gl.uniform1f(PU.uDrift, drift);
  gl.uniform1f(PU.uPointScale, canvas.height * 0.042);
  gl.uniform1f(PU.uAlpha, alpha);
  gl.depthMask(false);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  gl.bindVertexArray(mesh.vao);
  gl.drawArrays(gl.POINTS, 0, mesh.count);
  gl.bindVertexArray(null);
  gl.depthMask(true);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

// ── 5 Sculptural 3D Scene Archetypes ───────────────────────────────────
function renderLamp(view, proj, cam, time, beat) {
  const fog = [0.032, 0.036, 0.048];
  const lx = 1.55, lz = 0.0;
  const sway = Math.sin(time * 0.45) * 0.035;
  const spotPos = [lx, 3.02, lz];
  const spotDir = norm3([Math.sin(sway) * 0.25, -1.0, 0.04]);
  const spotCol = [1.0, 0.66, 0.32];
  const lightCfg = {
    dirDir: norm3([-0.55, -0.78, -0.32]), dirColor: [0.22, 0.28, 0.40],
    rimColor: [0.36, 0.54, 0.88], spotPos, spotDir, spotColor: spotCol,
    ambient: [0.075, 0.082, 0.105], fogColor: fog,
    inner: Math.cos(17 * DEG), outer: Math.cos(36 * DEG), fogDensity: 0.046
  };
  drawFloor(view, proj, cam, {
    ...lightCfg, floorColor: [0.045, 0.052, 0.068], gridColor: [0.16, 0.21, 0.29],
    glowPos: [lx, 2.75, lz], glowColor: [0.95, 0.58, 0.24], focusXZ: [lx, lz],
    aoRadius: 1.25, glowRadius: 3.1, gridScale: 1.5
  });
  beginMesh(view, proj, cam, time, beat, lightCfg);
  // Sculptural low obsidian pedestal catching the warm pool
  drawMesh(M.cyl, trs(lx, 0.09, lz, 0, 0, 0, 1.52, 0.18, 1.52), [0.10, 0.11, 0.14], { metallic: 0.55, roughness: 0.28 });
  drawMesh(M.torusThin, trs(lx, 0.185, lz, 0, 0, 0, 0.76, 0.76, 0.76), [0.82, 0.58, 0.30], { metallic: 0.92, roughness: 0.22, emissive: 0.12 });
  // Small gleaming architectural brass sphere specimen on pedestal
  drawMesh(M.sphere, trs(lx, 0.47, lz, 0, time * 0.2, 0, 0.29, 0.29, 0.29), [0.88, 0.68, 0.40], { metallic: 0.90, roughness: 0.16 });
  // Suspension cord + lathe-turned Bauhaus pendant shade + brass collar
  drawMesh(M.cyl, trs(lx, 5.1, lz, 0, 0, sway * 0.3, 0.022, 3.6, 0.022), [0.16, 0.16, 0.18], { metallic: 0.6, roughness: 0.4 });
  drawMesh(M.cyl, trs(lx, 3.44, lz, 0, 0, sway, 0.17, 0.22, 0.17), [0.82, 0.58, 0.30], { metallic: 0.92, roughness: 0.22 });
  drawMesh(M.shade, trs(lx, 2.98, lz, 0, 0, sway, 1.05, 1.05, 1.05), [0.11, 0.13, 0.17], { metallic: 0.72, roughness: 0.24 });
  // Recessed glowing warm filament diffuser
  drawMesh(M.sphere, trs(lx, 2.86, lz, 0, 0, 0, 0.34, 0.16, 0.34), [1.0, 0.84, 0.56], { emissive: 1.55, emissiveColor: [1.0, 0.74, 0.40], metallic: 0.0, roughness: 0.5 });

  // Delicate warm dust particles inside beam
  drawParticles(M.dust, view, proj, time, 0.048, 0.42);

  // Dual-layer soft volumetric light shaft (zero hard triangle edges)
  gl.useProgram(meshProg);
  gl.depthMask(false);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
  drawMesh(M.beam, trs(lx, 1.52, lz, 0, 0, sway * 0.6, 2.25, 2.85, 2.25), spotCol, { alpha: 0.15, volume: true });
  drawMesh(M.beamInner, trs(lx, 1.56, lz, 0, 0, sway * 0.6, 1.55, 2.75, 1.55), [1.0, 0.78, 0.46], { alpha: 0.13, volume: true });
  gl.depthMask(true);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
}

function renderMonoliths(view, proj, cam, time, beat) {
  const fog = [0.026, 0.032, 0.046];
  const mx = -2.55;
  const lightCfg = {
    dirDir: norm3([0.52, -0.78, -0.34]), dirColor: [0.18, 0.25, 0.38],
    rimColor: [0.36, 0.58, 0.92], spotPos: [mx + 1.4, 5.8, 3.4],
    spotDir: norm3([-0.22, -1.0, -0.30]), spotColor: [0.85, 0.58, 0.30],
    ambient: [0.048, 0.060, 0.084], fogColor: fog,
    inner: Math.cos(22 * DEG), outer: Math.cos(46 * DEG), fogDensity: 0.052
  };
  drawFloor(view, proj, cam, {
    ...lightCfg, floorColor: [0.034, 0.042, 0.058], gridColor: [0.12, 0.18, 0.28],
    glowPos: [mx, 2.2, 0], glowColor: [0.32, 0.52, 0.86], focusXZ: [mx, 0],
    aoRadius: 2.9, glowRadius: 4.0, gridScale: 1.5
  });
  beginMesh(view, proj, cam, time, beat, lightCfg);
  drawMesh(M.monoliths, trs(mx, 0, 0, 0, 0.24, 0, 1, 1, 1), [0.10, 0.13, 0.18], { waveMode: 1, metallic: 0.80, roughness: 0.24 });
  drawMesh(M.torusThin, trs(mx, 0.06, 0, 0, time * 0.08, 0, 3.35, 3.35, 3.35), [0.82, 0.58, 0.28], { metallic: 0.90, roughness: 0.20, emissive: 0.22 });
  drawParticles(M.motes, view, proj, time, 0.032, 0.20);
}

function renderOrbital(view, proj, cam, time, beat) {
  const fog = [0.028, 0.033, 0.048];
  const ox = 1.85, oy = 2.15, oz = 0.0;
  const lightCfg = {
    dirDir: norm3([-0.42, -0.76, -0.42]), dirColor: [0.22, 0.28, 0.42],
    rimColor: [0.40, 0.66, 1.0], spotPos: [ox, 5.2, 2.6],
    spotDir: norm3([0.0, -1.0, -0.25]), spotColor: [1.0, 0.64, 0.30],
    ambient: [0.060, 0.070, 0.094], fogColor: fog,
    inner: Math.cos(20 * DEG), outer: Math.cos(44 * DEG), fogDensity: 0.046
  };
  drawFloor(view, proj, cam, {
    ...lightCfg, floorColor: [0.038, 0.046, 0.062], gridColor: [0.14, 0.19, 0.28],
    glowPos: [ox, oy, oz], glowColor: [0.98, 0.64, 0.28], focusXZ: [ox, oz],
    aoRadius: 1.35, glowRadius: 2.9, gridScale: 1.5
  });
  beginMesh(view, proj, cam, time, beat, lightCfg);
  // Crisp compact floor anchor ring cleanly above bottom edge
  drawMesh(M.torusThin, trs(ox, 0.04, oz, 0, 0, 0, 0.92, 0.92, 0.92), [0.40, 0.56, 0.80], { metallic: 0.85, roughness: 0.22, emissive: 0.18 });
  // Luminous faceted geodesic amber-gold core (80 facets)
  drawMesh(M.crystal, trs(ox, oy, oz, time * 0.28, time * 0.42, time * 0.14, 0.44, 0.44, 0.44), [1.0, 0.68, 0.30], {
    metallic: 0.45, roughness: 0.20, emissive: 0.72, emissiveColor: [1.0, 0.58, 0.22]
  });
  // Precision 3-tier gimbal rings (max radius 1.48 < oy=2.15 -> 0.67m clean clearance above floor)
  drawMesh(M.torusMed,  trs(ox, oy, oz, 0.82, time * 0.28, 0.22, 0.90, 0.90, 0.90), [0.88, 0.64, 0.34], { metallic: 0.92, roughness: 0.18, emissive: 0.14 });
  drawMesh(M.torusThin, trs(ox, oy, oz, -0.62, -time * 0.22, 0.68, 1.18, 1.18, 1.18), [0.56, 0.74, 0.98], { metallic: 0.88, roughness: 0.20, emissive: 0.20 });
  drawMesh(M.torusMed,  trs(ox, oy, oz, 0.26, -time * 0.16, -0.95, 1.46, 1.46, 1.46), [0.22, 0.30, 0.46], { metallic: 0.92, roughness: 0.20, emissive: 0.08 });
  // Orbiting gleaming metallic micro-spheres
  drawMesh(M.nodes, trs(ox, 0, oz, 0, 0, 0, 1, 1, 1), [0.6, 0.75, 1.0], { waveMode: 2, metallic: 0.85, roughness: 0.18, emissive: 0.36 });
  drawParticles(M.motes, view, proj, time, 0.024, 0.18);
}

function renderAcoustic(view, proj, cam, time, beat) {
  const fog = [0.028, 0.032, 0.046];
  const ax = 1.95;
  const lightCfg = {
    dirDir: norm3([-0.38, -0.80, -0.35]), dirColor: [0.20, 0.26, 0.38],
    rimColor: [0.42, 0.64, 0.94], spotPos: [ax, 4.8, 2.8],
    spotDir: norm3([0.0, -1.0, -0.32]), spotColor: [0.98, 0.66, 0.34],
    ambient: [0.052, 0.060, 0.082], fogColor: fog,
    inner: Math.cos(22 * DEG), outer: Math.cos(46 * DEG), fogDensity: 0.048
  };
  drawFloor(view, proj, cam, {
    ...lightCfg, floorColor: [0.038, 0.044, 0.058], gridColor: [0.14, 0.19, 0.28],
    glowPos: [ax, 1.5, 0], glowColor: [0.92, 0.60, 0.28], focusXZ: [ax, 0],
    aoRadius: 1.9, glowRadius: 3.3, gridScale: 1.5
  });
  beginMesh(view, proj, cam, time, beat, lightCfg);
  // 126 sleek obsidian & champagne-gold standing-wave resonators cleanly in right half
  drawMesh(M.acoustic, trs(ax, 0, 0, 0, -0.32, 0, 0.86, 1, 0.86), [0.68, 0.48, 0.24], { waveMode: 3, metallic: 0.88, roughness: 0.20 });
  // Compact suspended brass emitter & acoustic rings cleanly inside upper headroom
  drawMesh(M.sphere, trs(ax + 0.08, 2.15, -0.35, 0, 0, 0, 0.20, 0.20, 0.20), [1.0, 0.78, 0.44], { emissive: 1.15, emissiveColor: [1.0, 0.66, 0.30], metallic: 0.25, roughness: 0.28 });
  drawMesh(M.torusThin, trs(ax + 0.08, 2.15, -0.35, Math.PI * 0.5 + 0.18, 0, time * 0.25, 0.56, 0.56, 0.56), [0.88, 0.64, 0.34], { metallic: 0.92, roughness: 0.20, emissive: 0.16 });
  drawMesh(M.torusThin, trs(ax + 0.08, 2.15, -0.35, Math.PI * 0.5 - 0.14, 0, -time * 0.18, 0.88, 0.88, 0.88), [0.42, 0.62, 0.88], { metallic: 0.88, roughness: 0.22, emissive: 0.14 });
  drawParticles(M.motes, view, proj, time, 0.028, 0.20);
}

function renderAperture(view, proj, cam, time, beat) {
  const fog = [0.026, 0.030, 0.042];
  const px = 1.75, py = 2.02, pz = -0.3;
  const lightCfg = {
    dirDir: norm3([-0.35, -0.75, -0.45]), dirColor: [0.26, 0.30, 0.42],
    rimColor: [0.92, 0.66, 0.36], spotPos: [px, 4.8, 3.2],
    spotDir: norm3([0.0, -0.85, -0.52]), spotColor: [1.0, 0.68, 0.34],
    ambient: [0.062, 0.068, 0.088], fogColor: fog,
    inner: Math.cos(22 * DEG), outer: Math.cos(46 * DEG), fogDensity: 0.044
  };
  drawFloor(view, proj, cam, {
    ...lightCfg, floorColor: [0.040, 0.044, 0.056], gridColor: [0.16, 0.18, 0.24],
    glowPos: [px, py, pz], glowColor: [1.0, 0.68, 0.32], focusXZ: [px, pz],
    aoRadius: 1.5, glowRadius: 3.2, gridScale: 1.5
  });
  beginMesh(view, proj, cam, time, beat, lightCfg);
  drawMesh(M.sphere, trs(px, py, pz - 0.15, 0, 0, 0, 0.46, 0.46, 0.16), [1.0, 0.80, 0.48], {
    emissive: 1.22, emissiveColor: [1.0, 0.66, 0.28], metallic: 0.1, roughness: 0.4
  });
  const radii = [0.78, 1.04, 1.30, 1.56];
  const speeds = [0.22, -0.16, 0.11, -0.08];
  for (let i = 0; i < radii.length; i++) {
    const r = radii[i];
    const gold = i % 2 === 0;
    const mesh = i === 3 ? M.torusHeavy : (i === 1 ? M.torusMed : M.torusThin);
    const col = gold ? [0.88, 0.64, 0.34] : [0.18, 0.23, 0.32];
    const tilt = Math.sin(time * 0.25 + i * 1.1) * 0.18;
    drawMesh(mesh, trs(px, py, pz + (i - 1.5) * 0.15, Math.PI * 0.5 + tilt, time * speeds[i], i * 0.5, r, r, r), col, {
      metallic: 0.92, roughness: gold ? 0.18 : 0.28, emissive: gold ? 0.16 : 0.04
    });
  }
  drawParticles(M.dust, view, proj, time, 0.030, 0.30);
}

const ARCHETYPES = {
  lamp: renderLamp,
  monoliths: renderMonoliths,
  orbital: renderOrbital,
  acoustic: renderAcoustic,
  aperture: renderAperture
};

// ── Camera Choreography (5 Rig Types + Gentle Interactive Parallax) ────
let ptrX = 0, ptrY = 0, smPtrX = 0, smPtrY = 0;
if (!HEADLESS && !REDUCED) {
  window.addEventListener('pointermove', e => {
    ptrX = (e.clientX / Math.max(1, innerWidth) - 0.5) * 2;
    ptrY = (e.clientY / Math.max(1, innerHeight) - 0.5) * 2;
  }, { passive: true });
}

function cameraFor(si, bi, ph, time) {
  const sc = STORYBOARD[si];
  const rig = sc.cameraRig || { type: 'dolly', beats: [] };
  const c = rig.beats[bi] || rig.beats[0] || { from: [0, 3, 9], to: [0, 3, 8], target: [0, 1.5, 0], fov: [44, 42] };
  const e = easeCubic(ph);
  const pos = mix3(c.from, c.to, e);
  const target = c.targetTo ? mix3(c.target, c.targetTo, e) : c.target.slice();
  const fov = lerp(c.fov[0], c.fov[1], e);

  // Subtle rig-specific motion signature (suppressed in headless/reduced-motion for crisp determinism)
  if (!HEADLESS && !REDUCED) {
    if (rig.type === 'handheld') {
      pos[0] += Math.sin(time * 0.9) * 0.09;
      pos[1] += Math.cos(time * 0.72) * 0.06;
    } else if (rig.type === 'orbit') {
      const a = Math.sin(time * 0.18) * 0.05;
      const dx = pos[0] - target[0], dz = pos[2] - target[2];
      pos[0] = target[0] + dx * Math.cos(a) - dz * Math.sin(a);
      pos[2] = target[2] + dx * Math.sin(a) + dz * Math.cos(a);
    }
    pos[0] += smPtrX * 0.28;
    pos[1] -= smPtrY * 0.16;
  }
  return { pos, target, fov };
}

function renderSceneToRT(si, bi, ph, time, targetRT) {
  gl.bindFramebuffer(gl.FRAMEBUFFER, targetRT.fb);
  gl.viewport(0, 0, targetRT.w, targetRT.h);
  gl.clearColor(0.030, 0.034, 0.046, 1.0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  const c = cameraFor(si, bi, ph, time);
  const proj = perspective(c.fov, targetRT.w / targetRT.h, 0.08, 90);
  const view = lookAt(c.pos, c.target, [0, 1, 0]);
  const sc = STORYBOARD[si];
  const fn = ARCHETYPES[sc.archetype || sc.id] || renderLamp;
  fn(view, proj, c.pos, time, bi);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function runBloomPass(srcTex) {
  // 1. Bright highlight extraction into half-res rtBloom1
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloom1.fb);
  gl.viewport(0, 0, rtBloom1.w, rtBloom1.h);
  gl.useProgram(brightProg);
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, srcTex);
  gl.uniform1i(BU.uTex, 0);
  gl.uniform1f(BU.uThreshold, 0.62);
  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

  // 2. Separable Gaussian blur H -> V (2 iterations for silky cinema halation)
  gl.useProgram(blurProg);
  gl.uniform1i(BLU.uTex, 0);
  for (let pass = 0; pass < 2; pass++) {
    const spread = pass === 0 ? 1.4 : 2.6;
    gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloom2.fb);
    gl.bindTexture(gl.TEXTURE_2D, rtBloom1.tex);
    gl.uniform2f(BLU.uDir, spread / rtBloom1.w, 0.0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    gl.bindFramebuffer(gl.FRAMEBUFFER, rtBloom1.fb);
    gl.bindTexture(gl.TEXTURE_2D, rtBloom2.tex);
    gl.uniform2f(BLU.uDir, 0.0, spread / rtBloom1.h);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gl.bindVertexArray(null);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
}

function composite(texA, texB, p, tx, dir, time) {
  runBloomPass(texB);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  gl.viewport(0, 0, canvas.width, canvas.height);
  gl.disable(gl.DEPTH_TEST);
  gl.disable(gl.BLEND);
  gl.useProgram(compProg);
  gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, texA);
  gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, texB);
  gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, rtBloom1.tex);
  gl.uniform1i(CU.uTexA, 0);
  gl.uniform1i(CU.uTexB, 1);
  gl.uniform1i(CU.uBloom, 2);
  gl.uniform1f(CU.uProgress, p);
  gl.uniform1f(CU.uDir, dir);
  gl.uniform1f(CU.uTx, tx);
  gl.uniform1f(CU.uTime, time);
  gl.uniform1f(CU.uBloomStrength, 0.42);
  gl.uniform2f(CU.uRes, canvas.width, canvas.height);
  gl.bindVertexArray(quadVao);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  gl.bindVertexArray(null);
  gl.enable(gl.DEPTH_TEST);
}

// ── Transition Mapping (0..9) ──────────────────────────────────────────
const TX_NAMES = ['fade','fold','wash','flaps','slam','daybreak','line','tear','portal-in','portal-out'];
const TX_MAP = Object.fromEntries(TX_NAMES.map((n, i) => [n, i]));
function resolveTx(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return clamp(Math.round(v), 0, 9);
  return TX_MAP[v] ?? 0;
}

// ── State & Navigation ─────────────────────────────────────────────────
let state = { si: 0, bi: 0 };
let beatStart = performance.now() / 1000;
let trans = null;
let auto = false;
let blackout = false;
let firstFrame = false;
let lastTx = 0;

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
function phase(time = performance.now() / 1000) {
  if (QUICK || REDUCED) return 1;
  const d = (STORYBOARD[state.si].beats[state.bi].duration || 7) * 0.52;
  return clamp((time - beatStart) / d, 0, 1);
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

function updateText() {
  const sc = STORYBOARD[state.si];
  const b = sc.beats[state.bi];
  const alignRight = sc.align === 'right' || sc.archetype === 'monoliths' || sc.id === 'monoliths';
  const typo = $('#typography');
  const scrim = $('#scrim');
  typo.classList.toggle('right', alignRight);
  if (scrim) scrim.classList.toggle('right', alignRight);

  $('#kicker').textContent = String(state.si + 1).padStart(2, '0') + ' · ' + (sc.kicker || sc.title);
  const hl = $('#headline');
  hl.innerHTML = b.headline.split('\n').map((line, li) =>
    '<span class="line">' + line.split(' ').map((w, i) => `<span class="w" style="--i:${li * 4 + i}">${w}</span>`).join(' ') + '</span>'
  ).join('');
  // Retrigger crisp subtle entrance for subline & points
  const sub = $('#subline');
  sub.textContent = b.sub;
  sub.classList.remove('in'); void sub.offsetWidth; sub.classList.add('in');

  const pts = $('#points');
  pts.innerHTML = (b.points || []).map((p, i) => `<li style="--i:${i}">${p}</li>`).join('');

  $('#sceneNo').textContent = String(state.si + 1).padStart(2, '0') + ' / ' + String(STORYBOARD.length).padStart(2, '0');
  const bd = $('#beatDots');
  bd.innerHTML = sc.beats.map((_, i) => `<i class="${i === state.bi ? 'on' : ''}"></i>`).join('');
  $('#pos').textContent = `${state.si + 1}.${state.bi + 1}`;
  const txTag = $('#txTag');
  if (txTag) txTag.textContent = TX_NAMES[lastTx] || 'fade';

  $('#notesList').innerHTML = (sc.notes || []).map(n => `<li>${n}</li>`).join('');
  setHash();
}

let thumbsCaptured = false;
function captureSceneThumbs() {
  if (thumbsCaptured) return;
  thumbsCaptured = true;
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 480; tCanvas.height = 270;
  const tg = tCanvas.getContext('2d');
  const now = performance.now() / 1000;
  const cards = document.querySelectorAll('#ovGrid .ov-thumb');
  STORYBOARD.forEach((sc, si) => {
    renderSceneToRT(si, 0, 1, now + si * 0.4, rtB);
    composite(rtB.tex, rtB.tex, 1, 0, 1, now + si * 0.4);
    tg.drawImage(canvas, 0, 0, 480, 270);
    if (cards[si]) cards[si].src = tCanvas.toDataURL('image/jpeg', 0.84);
  });
  // Restore active scene immediately
  renderSceneToRT(state.si, state.bi, phase(now), now, rtB);
  composite(rtB.tex, rtB.tex, 1, 0, 1, now);
}

function buildOverview() {
  const cols = STORYBOARD.length <= 3 ? STORYBOARD.length : Math.min(5, STORYBOARD.length);
  const grid = $('#ovGrid');
  grid.style.gridTemplateColumns = `repeat(${cols}, minmax(0, 1fr))`;
  grid.innerHTML = STORYBOARD.map((s, i) =>
    `<button data-s="${i}"><img class="ov-thumb" alt="${s.title}"><b>${String(i + 1).padStart(2, '0')} · ${s.title}</b><span>${s.beats[0].headline.replace(/\n/g, ' ')}</span><em>${TX_NAMES[resolveTx(s.enterWith)]} · ${s.beats.length}비트</em></button>`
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

function go(si, bi, opts = {}) {
  si = clamp(si, 0, STORYBOARD.length - 1);
  bi = clamp(bi, 0, STORYBOARD[si].beats.length - 1);
  const forcedTx = opts.tx != null ? resolveTx(opts.tx) : null;
  if (si === state.si && bi === state.bi && forcedTx == null) {
    updateText();
    return;
  }
  const now = performance.now() / 1000;
  const dir = opts.dir ?? (flatIndex(si, bi) >= flatIndex(state.si, state.bi) ? 1 : -1);
  const tx = forcedTx != null ? forcedTx : resolveTx(STORYBOARD[si].enterWith);
  lastTx = tx;
  if ((si !== state.si || forcedTx != null) && !REDUCED) {
    trans = {
      fromSi: state.si, fromBi: state.bi, fromPhase: phase(now),
      tx, dir, start: now, dur: QUICK ? 0.10 : 0.96
    };
    sfxTransition();
  } else {
    sfxBeat();
  }
  state = { si, bi };
  beatStart = now;
  updateText();
}
function goFlat(idx, opts = {}) { const q = unflat(idx); go(q.si, q.bi, opts); }
function next() { goFlat(flatIndex(state.si, state.bi) + 1, { dir: 1 }); }
function prev() { goFlat(flatIndex(state.si, state.bi) - 1, { dir: -1 }); }
function applyHash() { const h = parseHash(); if (h) go(h.si, h.bi); }

// ── Rich Procedural Web Audio Engine (Default OFF, M toggles) ──────────
let AC = null, master = null, hall = null, audioOn = false;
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
  master = AC.createGain();
  master.gain.value = 0;
  const lp = AC.createBiquadFilter();
  lp.type = 'lowpass'; lp.frequency.value = 3400; lp.Q.value = 0.6;
  hall = AC.createConvolver();
  hall.buffer = buildImpulse(2.1, 2.8);
  master.connect(lp);
  hall.connect(lp);
  lp.connect(AC.destination);
  // Warm dual-detuned ambient studio drone (very quiet)
  for (const [f, gVal] of [[55, 0.020], [82.41, 0.012]]) {
    const o = AC.createOscillator(), g = AC.createGain();
    o.type = 'sine'; o.frequency.value = f;
    g.gain.value = gVal;
    o.connect(g); g.connect(master);
    o.start();
  }
}
function playTone(freq, dur, type, gain, slide = 0, useHall = true) {
  if (!AC || !audioOn) return;
  const t = AC.currentTime;
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(28, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master);
  if (useHall && hall) g.connect(hall);
  o.start(t); o.stop(t + dur + 0.04);
}
function sfxBeat() {
  playTone(587.33, 0.22, 'sine', 0.045, 60, true);
  playTone(880.0, 0.16, 'triangle', 0.018, -30, true);
}
function sfxTransition() {
  playTone(68, 0.55, 'sine', 0.16, -24, true);
  playTone(220, 0.34, 'triangle', 0.032, 160, true);
}
function toggleAudio() {
  initAudio();
  if (!AC) return;
  audioOn = !audioOn;
  AC.resume().catch(() => {});
  master.gain.linearRampToValueAtTime(audioOn ? 0.65 : 0.0, AC.currentTime + 0.22);
  const btn = $('#muteBtn');
  if (btn) { btn.classList.toggle('on', audioOn); btn.textContent = audioOn ? '음 ON' : '음'; }
}

// ── Inputs ─────────────────────────────────────────────────────────────
window.addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (e.key === 'ArrowRight' || e.key === ' ') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); prev(); }
  else if (k === 'o') { toggle('#notes', false); toggle('#helpModal', false); toggle('#overview'); }
  else if (k === 'n') { toggle('#overview', false); toggle('#helpModal', false); toggle('#notes'); }
  else if (k === 'm') toggleAudio();
  else if (k === 'a') {
    auto = !auto;
    const ab = $('#autoBtn');
    if (ab) ab.classList.toggle('on', auto);
  }
  else if (k === 'f') {
    document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
  }
  else if (e.key === '.') {
    blackout = !blackout;
    document.body.classList.toggle('blackout', blackout);
  }
  else if (k === '?') { toggle('#overview', false); toggle('#notes', false); toggle('#helpModal'); }
  else if (/^[0-9]$/.test(e.key)) {
    const tx = +e.key;
    goFlat(flatIndex(state.si, state.bi) + 1, { tx, dir: 1 });
  }
  else if (e.key === 'Escape') {
    toggle('#overview', false); toggle('#notes', false); toggle('#helpModal', false);
  }
});

$('#nextBtn').addEventListener('click', e => { e.stopPropagation(); next(); });
$('#prevBtn').addEventListener('click', e => { e.stopPropagation(); prev(); });
$('#ovBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#notes', false); toggle('#helpModal', false); toggle('#overview'); });
$('#noteBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#overview', false); toggle('#helpModal', false); toggle('#notes'); });
$('#muteBtn').addEventListener('click', e => { e.stopPropagation(); toggleAudio(); });
$('#helpBtn').addEventListener('click', e => { e.stopPropagation(); toggle('#overview', false); toggle('#notes', false); toggle('#helpModal'); });
const autoBtn = $('#autoBtn');
if (autoBtn) autoBtn.addEventListener('click', e => { e.stopPropagation(); auto = !auto; autoBtn.classList.toggle('on', auto); });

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
    wheelLock = now + 420;
  }
}, { passive: true });
window.addEventListener('hashchange', applyHash);

// ── Public Dual API (window.kn3d + backward-compatible window.webglDeck) ─
const sceneMeta = STORYBOARD.map(s => ({
  id: s.id, title: s.title, archetype: s.archetype || s.id,
  enterWith: TX_NAMES[resolveTx(s.enterWith)],
  cameraRig: s.cameraRig?.type || 'dolly',
  beats: s.beats.length, notes: s.notes || []
}));
window.kn3d = {
  version: '2.0',
  go: (s, b = 1, opts) => {
    const si = typeof s === 'number' ? s - 1 : STORYBOARD.findIndex(x => x.id === s);
    if (si >= 0) go(si, b - 1, opts);
  },
  next, prev,
  setTransition: (tx = 0) => goFlat(flatIndex(state.si, state.bi) + 1, { tx, dir: 1 }),
  state: () => ({
    scene: state.si + 1, beat: state.bi + 1,
    sceneIndex: state.si, beatIndex: state.bi,
    id: STORYBOARD[state.si].id, tx: TX_NAMES[lastTx],
    transitioning: !!trans, auto, audioOn, blackout
  }),
  scenes: sceneMeta
};
window.webglDeck = {
  state: () => ({
    sceneIndex: state.si, beatIndex: state.bi,
    scene: STORYBOARD[state.si].id, beat: state.bi + 1,
    transitioning: !!trans, auto, muted: !audioOn, fallback: false
  }),
  goto: (s, b = 1) => window.kn3d.go(s, b),
  next, prev,
  setTransition: (tx = 0) => window.kn3d.setTransition(tx),
  warmAll: () => Promise.resolve(true),
  scenes: sceneMeta
};

buildOverview();
applyHash();
updateText();

// ── Main Render Loop ───────────────────────────────────────────────────
let lastAuto = performance.now() / 1000;
function loop() {
  const now = performance.now() / 1000;
  smPtrX = lerp(smPtrX, ptrX, 0.06);
  smPtrY = lerp(smPtrY, ptrY, 0.06);

  if (trans) {
    const p = clamp((now - trans.start) / trans.dur, 0, 1);
    renderSceneToRT(trans.fromSi, trans.fromBi, trans.fromPhase, now, rtA);
    renderSceneToRT(state.si, state.bi, phase(now), now, rtB);
    composite(rtA.tex, rtB.tex, p, trans.tx, trans.dir, now);
    if (p >= 1) trans = null;
  } else {
    renderSceneToRT(state.si, state.bi, phase(now), now, rtB);
    composite(rtB.tex, rtB.tex, 1, 0, 1, now);
  }

  const progEl = $('#progress i');
  if (progEl) {
    progEl.style.width = ((flatIndex(state.si, state.bi) + phase(now)) / flatCount() * 100).toFixed(2) + '%';
  }
  if (auto && !trans && phase(now) >= 1 && now - lastAuto > 2.4) {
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
