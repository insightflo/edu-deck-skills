<p align="right">
  <strong>English</strong> · <a href="README.ko.md">한국어</a>
</p>

<p align="center">
  <img src="assets/readme/hero-en.png" width="100%" alt="edu-deck skills — Agent skill suite turning one prompt into browser-ready single-file HTML education decks, consulting reports, flipbooks, 3D WebGL2 keynotes, and editable PPTX">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3e9e5c?style=flat-square" alt="Apache-2.0 License"></a>
  <a href="#quick-start"><img src="https://img.shields.io/badge/agents-pi%20%C2%B7%20Claude%20Code%20%C2%B7%20Codex%20%C2%B7%20Antigravity-2563eb?style=flat-square" alt="Supported Agents"></a>
  <a href="#how-it-works"><img src="https://img.shields.io/badge/output-Single%20Offline%20HTML%20%C2%B7%20Native%20PPTX-0e7d95?style=flat-square" alt="Single Offline HTML and Native PPTX"></a>
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><img src="https://img.shields.io/badge/layouts-56%20families%20%C2%B7%20268%20variants-e86a33?style=flat-square" alt="56 snippet families and 268 layout variants"></a>
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><img src="https://img.shields.io/badge/resource%20packs-8%20designs%20%C3%97%208%20flows%20%3D%2064-6d28d9?style=flat-square" alt="64 resource pack combinations"></a>
</p>

<p align="center">
  <a href="#showcase"><strong>Live Showcase</strong></a> ·
  <a href="#how-it-works"><strong>Architecture</strong></a> ·
  <a href="#quick-start"><strong>Quick Start</strong></a> ·
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><strong>Asset Gallery</strong></a> ·
  <a href="#quality-gates"><strong>Quality Gates</strong></a>
</p>

> **edu-deck skills** is a multi-format authoring suite for AI coding agents. Give one plain-language prompt and the router handles research, outlining, slide composition, source verification, and accessibility checks — shipping a **self-contained, zero-CDN HTML deck** (with embedded Pretendard fonts, speaker notes, quizzes, self-study mode, and print layout) or native editable `.pptx`.

---

## 15-Second Overview

<p align="center">
  <a href="https://gitreels.com/insightflo/edu-deck-skills"><img src="https://gitreels.com/insightflo/edu-deck-skills.webp" alt="insightflo/edu-deck-skills 15-second overview reel" width="100%"></a>
  <br>
  <a href="https://gitreels.com"><img src="https://gitreels.com/badge.svg" alt="Made with GitReels" height="24"></a>
</p>

<sub>Live interactive intro: <a href="https://insightflo.github.io/edu-deck-skills/docs/intro.html">▶ Code-played intro show</a> · Archive recordings: <a href="docs/edu-deck-skills-30-v1.0.0.mp4">30s MP4</a> · <a href="docs/edu-deck-skills-15-v1.0.0.mp4">15s MP4</a> · <a href="docs/reel-loop.gif">GIF</a></sub>

---

## Showcase

> Every screenshot below was captured directly from real single-file HTML builds in [`examples/`](examples/). Because each deck bundles its own fonts (~3 MB), click **▶ Live** to open it immediately on GitHub Pages.

### 1. One Content, Three Visual Style Families

Set `"family"` in `deck.json` (`studio`, `vivid`, `drawing`, or omit for `classic`) to transform cards, typography, charts, and surfaces without rewriting slide content.

<table>
<tr>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-studio/family-studio-deck.html"><img src="assets/readme/screenshots/family-studio.png" width="100%" alt="Studio style family — warm ivory paper with crisp white cards and soft shadows"></a>
<b>Studio</b><br>
<sub>Warm ivory canvas · rounded cards · soft elevation for onboarding &amp; workshops</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-studio/family-studio-deck.html">▶ Live</a> · <a href="examples/family-studio">Source</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-vivid/family-vivid-deck.html"><img src="assets/readme/screenshots/family-vivid.png" width="100%" alt="Vivid style family — deep navy stage with vibrant emerald and coral data accents"></a>
<b>Vivid</b><br>
<sub>Light-to-navy stage rhythm · vibrant data accents for launches &amp; strategy</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-vivid/family-vivid-deck.html">▶ Live</a> · <a href="examples/family-vivid">Source</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-drawing/family-drawing-deck.html"><img src="assets/readme/screenshots/family-drawing.png" width="100%" alt="Drawing style family — architectural drafting grid with hairline vector diagrams"></a>
<b>Drawing</b><br>
<sub>Drafting grid · hairline strokes &amp; dimension lines for manuals &amp; technical specs</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-drawing/family-drawing-deck.html">▶ Live</a> · <a href="examples/family-drawing">Source</a></sub>
</td>
</tr>
</table>

### 2. Specialized Tracks — Architecture, Consulting, Flipbook & 3D WebGL2

<table>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/arch-si/arch-si.html"><img src="assets/readme/screenshots/arch-si-blueprint.png" width="100%" alt="SI Architecture Blueprint — nested zones, orthogonal Manhattan bus routing, and BOM side panel"></a>
<b>Architecture Motion Kit (SI Blueprint)</b> · 13 slides<br>
<sub>Semantic JSON → orthogonal 2D router, nested zones, backbone buses, 16 SI icons &amp; BOM panel</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/arch-si/arch-si.html">▶ Live</a> · <a href="examples/arch-si">Source</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/consulting-demo/ai-transform/ai-transform-consulting-deck.html"><img src="assets/readme/screenshots/consulting-heatmap.png" width="100%" alt="Strategic consulting deck — multi-industry value heatmap with callout sidecar and source footer"></a>
<b>Strategic Consulting Deck</b> · 12 slides<br>
<sub><code>consulting-deck</code> · 15 SVG chart types, insight sidecars &amp; audited evidence ledger</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/consulting-demo/ai-transform/ai-transform-consulting-deck.html">▶ Live</a> · <a href="examples/consulting-demo/ai-transform">Source</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/book-demo/book-demo.html"><img src="assets/readme/screenshots/bookstyle-spread.png" width="100%" alt="600x820 flipbook insight book open to a two-page editorial spread"></a>
<b>Flipbook Insight Book</b> · 600×820 spread<br>
<sub><code>bookstyle-html</code> · Full-viewport 2-page turning book in one offline HTML file</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/book-demo/book-demo.html">▶ Live</a> · <a href="examples/book-demo">Source</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/webgl-poc/index.html"><img src="assets/readme/screenshots/keynote-3d-webgl.png" width="100%" alt="Continuous 3D WebGL2 architectural cinema keynote with mirror water courtyard, procedural sky, and one-take camera fly-through"></a>
<b>Continuous 3D Cinema Keynote</b> · 5-Place One-Take POC<br>
<sub><code>keynote-3d</code> · Unified 3D architectural world, mirror water, atmospheric sky, HDR bloom &amp; spatial audio</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/webgl-poc/index.html">▶ Live</a> · <a href="examples/webgl-poc">Source</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/cover-art-demo/cover-art-demo-교육자료.html"><img src="assets/readme/screenshots/cover-art-blueprint.png" width="100%" alt="Generative blueprint cover engine revealing a technical drawing from a subject image"></a>
<b>Generative Blueprint Cover (<code>ko-cover</code>)</b> · 4 slides<br>
<sub>Extracts contours from any subject image into a live drafting-to-reveal hero cover</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/cover-art-demo/cover-art-demo-교육자료.html">▶ Live</a> · <a href="examples/cover-art-demo">Source</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/arch-demo/demo6.html"><img src="assets/readme/screenshots/arch-isometric.png" width="100%" alt="Isometric hardware and data center deployment architecture diagram"></a>
<b>Isometric Infrastructure &amp; Failover</b> · 6 scenes<br>
<sub><code>iso_layout.mjs</code> · Layered data centers, HA failover steps &amp; animated path traces</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/arch-demo/demo6.html">▶ Live</a> · <a href="examples/arch-demo">Source</a></sub>
</td>
</tr>
</table>

### 3. Interactive Education Decks & Resource Packs

<table>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html"><img src="assets/readme/screenshots/edu-quiz.png" width="100%" alt="Middle-school science interactive quiz deck showing state-change pathways"></a>
<b>States of Matter Unit Quiz</b> · 15 slides<br>
<sub>Interactive OX, multiple-choice &amp; classification checks with instant feedback &amp; review links</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html">▶ Live</a> · <a href="examples/states-quiz">Source</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/ratio-worksheet/비와-비율-학습지.html"><img src="assets/readme/screenshots/edu-workbook.png" width="100%" alt="Ratio and proportion printable workbook pack with split reading and practice columns"></a>
<b>Ratio &amp; Proportion Workbook</b> · 10 slides<br>
<sub><code>workbook</code> resource pack · Read-side / practice-side split built for print &amp; self-study</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/ratio-worksheet/비와-비율-학습지.html">▶ Live</a> · <a href="examples/ratio-worksheet">Source</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/privacy-talk/개인정보-보호-기본-교육자료.html"><img src="assets/readme/screenshots/edu-talk.png" width="100%" alt="Corporate privacy fundamentals talk deck cover with dark navy layout"></a>
<b>Data Privacy Fundamentals</b> · 18 slides<br>
<sub><code>talk</code> presentation mode · Presenter script notes, live timer &amp; 20-minute pacing contract</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/privacy-talk/개인정보-보호-기본-교육자료.html">▶ Live</a> · <a href="examples/privacy-talk">Source</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/safety-casebook/사고-사례-현장-안전-교육자료.html"><img src="assets/readme/screenshots/edu-casebook.png" width="100%" alt="Field safety casebook pack showing structured incident log, cause analysis, and takeaways"></a>
<b>Field Safety Casebook</b> · 11 slides<br>
<sub><code>casebook</code> resource pack · Incident → root cause → lesson structure with verified public citations</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/safety-casebook/사고-사례-현장-안전-교육자료.html">▶ Live</a> · <a href="examples/safety-casebook">Source</a></sub>
</td>
</tr>
</table>

<p align="center">
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><strong>▶ Open the Live Interactive Asset Gallery (Filters · Live Motion Playback · 268 Variants)</strong></a>
</p>

---

## How It Works

<p align="center">
  <img src="assets/readme/architecture-en.svg" width="100%" alt="Architecture diagram: natural prompt enters edu-deck router, dispatches to six output tracks, runs automated WCAG/source/SVG contract gates, and bundles one self-contained offline file">
</p>

### Included Skills

| Skill | Output | Best Used For |
| --- | --- | --- |
| [`edu-deck`](edu-deck/SKILL.md) | Entry router + shared engine (`shared/`) | Automatically detects single vs. series, pack vs. legacy, style family, or sibling track |
| [`edu-deck-solo`](edu-deck-solo/SKILL.md) | Single-file HTML deck (1920×1080 + mobile) | 15–60 min training decks with staged reveals, notes, quizzes, self-study &amp; search |
| [`edu-deck-series`](edu-deck-series/SKILL.md) | Multi-episode portal + deck bundle | Recurring curricula with unified glossary, episode progress tracking &amp; review hub |
| [`consulting-deck`](consulting-deck/SKILL.md) | Executive HTML deck (4 visual modes) | Strategy, board reviews, proposals &amp; diagnostics with 15 SVG charts + source ledger |
| [`bookstyle-html`](bookstyle-html/SKILL.md) | 600×820 flipbook HTML | Editorial insight books, visual reports &amp; URL-to-book publications |
| [`keynote-3d`](keynote-3d/SKILL.md) | Real-time WebGL2 3D HTML | Conference openings, vision keynotes, camera choreography &amp; GLSL transitions |
| [`line-art-animation`](line-art-animation/SKILL.md) | Live TypeScript + SVG ink scenes | Hand-drawn characters, living environments, day/night cycles &amp; video export |
| [`ppt-master`](ppt-master/SKILL.md) | Native editable DrawingML `.pptx` | PowerPoint deliverables with editable shapes, tables &amp; shared chart/architecture bridge |

---

## Quick Start

Clone this repository into your coding agent's skills directory:

```bash
# Claude Code
git clone https://github.com/insightflo/edu-deck-skills.git ~/.claude/skills/edu-deck-skills

# pi
git clone https://github.com/insightflo/edu-deck-skills.git ~/.pi/agent/skills/edu-deck-skills
```

Then ask your agent in natural language — `edu-deck` automatically selects the right track:

```text
"Create a 20-minute onboarding deck on data privacy basics with quiz checks"          → edu-deck-solo
"Build a 6-part workplace safety training series with a progress portal"              → edu-deck-series
"Draft a 12-slide executive AI transformation consulting deck with evidence ledger"   → consulting-deck
"Turn this architecture report into a 600x820 flipbook insight book"                  → bookstyle-html
"Create a cinematic 3D WebGL2 conference opening keynote"                             → keynote-3d
"Build an editable PowerPoint (.pptx) deck with our architecture charts"              → ppt-master
```

Authoring defaults to **Free Mode** ([`authoring.md`](edu-deck/shared/references/authoring.md)): layouts, packs, and themes are composable materials rather than rigid templates. Guided mode activates automatically only after repeated layout retries or when explicitly requested.

---

## Asset System & Quality Gates

<a id="quality-gates"></a>

| Layer | Built-In Capabilities |
| --- | --- |
| **Visual System** | 3 style families (`studio` · `vivid` · `drawing`) + `classic`, 17 legacy themes (live preview via `T` key / `?themes=1`), 22 WCAG-verified YAML presets |
| **Layouts & Packs** | 56 snippet families (268 variants) + 8 resource pack designs (`atlas`, `briefing`, `casebook`, `editorial`, `field`, `lab`, `seminar`, `workbook`) × 8 learning flows = 64 combinations |
| **Motion & Media** | 42 semantic motion signatures, 10 common `data-fx` effects (including `draft` &amp; `draft-loop` contour reveal), 10 `data-tx` scene transitions, `ko-cover` generative blueprint covers |
| **Viewer & Review** | Presenter notes (`N`), autoplay &amp; countdown clock (`A`), overview (`O`), instant search (`Ctrl+K` / `/`), full contact-sheet inspection (`?sheet`), single-slide capture (`?shot=N`) |

### Automated Contract Checks

`check_deck.py` runs static and Chromium render checks separated into two tiers:

- **Safety Guards (`ERROR`)** — Broken references, external CDN dependencies, WCAG contrast (< 4.5:1 text / 3:1 UI), font size below 18px, missing speaker notes, and SVG diagram lint violations. Must pass before shipping.
- **Craft Advisories (`INFO` / `--style` `WARN`)** — Headline length, rhythm variety, and visual density. Designed for human judgment rather than blind auto-rejection.

```bash
cd edu-deck/shared
python3 scripts/check_deck.py ../../examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html
python3 scripts/check_deck.py --style ../../examples/privacy-talk/개인정보-보호-기본-교육자료.html
python3 scripts/style_preset.py --verify
```

---

## Repository Structure

```text
edu-deck-skills/
├── edu-deck/              # Entry router + shared/ (shell, motion engine, 268 variants, packs, QA scripts)
├── edu-deck-solo/         # Single-topic HTML deck workflow
├── edu-deck-series/       # Multi-episode series + progress portal workflow
├── consulting-deck/       # Executive & strategy deck skill + 15-type SVG chart generator
├── bookstyle-html/        # 600×820 flipbook insight book skill & viewer
├── keynote-3d/            # Real-time WebGL2 3D keynote skill
├── line-art-animation/    # Hand-drawn SVG/TypeScript animation skill (MIT)
├── ppt-master/            # Native editable DrawingML PPTX skill (MIT)
├── examples/              # Live built decks across families, packs, architecture, consulting, book & 3D
├── docs/                  # GitHub Pages live asset gallery & interactive intro show
└── assets/readme/         # README hero banners, architecture SVGs & real rendered captures
```

---

## License & Credits

- **Code & Documentation**: [Apache-2.0](LICENSE)
- **Embedded Typeface**: [Pretendard](https://github.com/orioncactus/pretendard) ([OFL-1.1](edu-deck/shared/assets/fonts/OFL.txt)), bundled inside generated HTML decks for offline rendering
- **Third-Party Notices**: See [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) and [`licenses/`](licenses/) for upstream attributions (`ppt-master` MIT, `line-art-animation` MIT, `svg-lint` MIT, and design craft references)
