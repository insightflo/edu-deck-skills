<p align="right">
  <a href="README.md">English</a> · <strong>한국어</strong>
</p>

<p align="center">
  <img src="assets/readme/hero-ko.png" width="100%" alt="edu-deck skills — 프롬프트 하나로 브라우저에서 바로 여는 교육 덱, 컨설팅 보고서, 플립북, 3D 키노트, 네이티브 PPTX 에이전트 스킬 스위트">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache--2.0-3e9e5c?style=flat-square" alt="Apache-2.0 라이선스"></a>
  <a href="#빠른-시작"><img src="https://img.shields.io/badge/agents-pi%20%C2%B7%20Claude%20Code%20%C2%B7%20Codex%20%C2%B7%20Antigravity-2563eb?style=flat-square" alt="지원 에이전트"></a>
  <a href="#작동-방식"><img src="https://img.shields.io/badge/산출물-단일%20오프라인%20HTML%20%C2%B7%20네이티브%20PPTX-0e7d95?style=flat-square" alt="단일 오프라인 HTML 및 네이티브 PPTX"></a>
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><img src="https://img.shields.io/badge/장%20배치-56계열%20268변형-e86a33?style=flat-square" alt="장 배치 56계열 268변형"></a>
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><img src="https://img.shields.io/badge/리소스팩-설계%208종%20%C3%97%20흐름%208종%20%3D%2064-6d28d9?style=flat-square" alt="리소스팩 64조합"></a>
</p>

<p align="center">
  <a href="#실화면-쇼케이스"><strong>실화면 쇼케이스</strong></a> ·
  <a href="#작동-방식"><strong>아키텍처</strong></a> ·
  <a href="#빠른-시작"><strong>빠른 시작</strong></a> ·
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><strong>자산 갤러리</strong></a> ·
  <a href="#품질-게이트"><strong>품질 게이트</strong></a>
</p>

> **edu-deck skills**는 AI 코딩 에이전트를 위한 다형식 교육·발표 자료 저작 스킬 묶음입니다. "○○ 교육자료 만들어줘" 한 줄이면 조사 → 구성 → 저작 → 출처·접근성 검증까지 거쳐 **외부 의존 없이 브라우저에서 바로 여는 단일 HTML 덱**(Pretendard 폰트 내장 · 발표자 노트 · 퀴즈 · 자습 모드 · 인쇄 지원)이나 네이티브 편집 가능 `.pptx`를 완성합니다.

---

## 15초 소개 영상

<p align="center">
  <a href="https://gitreels.com/insightflo/edu-deck-skills"><img src="https://gitreels.com/insightflo/edu-deck-skills.webp?lang=ko" alt="insightflo/edu-deck-skills 15초 한국어 소개 영상" width="100%"></a>
  <br>
  <a href="https://gitreels.com"><img src="https://gitreels.com/badge.svg" alt="Made with GitReels" height="24"></a>
</p>

<sub>라이브 코드 재생: <a href="https://insightflo.github.io/edu-deck-skills/docs/intro.html">▶ 코드 재생 소개 쇼</a> · 이전 녹화물: <a href="docs/edu-deck-skills-30-v1.0.0.mp4">30초 MP4</a> · <a href="docs/edu-deck-skills-15-v1.0.0.mp4">15초 MP4</a> · <a href="docs/reel-loop.gif">GIF</a></sub>

---

## 실화면 쇼케이스

> 아래 스크린샷은 모두 [`examples/`](examples/)의 실제 빌드된 단일 HTML 결과물을 브라우저에서 직접 캡처했습니다. 덱 파일은 폰트를 품은 단일 HTML(~3MB)이라 GitHub 내장 뷰어가 열지 못하므로 **▶ 재생** 링크(GitHub Pages)로 바로 열어 보세요.

### 1. 같은 내용, 세 가지 스타일 계열 (`family`)

`deck.json`에 `"family"`(`studio` · `vivid` · `drawing`, 미지정 시 `classic`)만 지정하면 본문을 고치지 않고도 카드·타이포·차트·배경 표정이 완전히 달라집니다.

<table>
<tr>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-studio/family-studio-deck.html"><img src="assets/readme/screenshots/family-studio.png" width="100%" alt="Studio 계열 실화면 — 상아 지면 위 흰 둥근 카드와 부드러운 그림자"></a>
<b>Studio</b><br>
<sub>상아 지면 · 둥근 카드 · 부드러운 그림자 — 온보딩·워크숍·제도 안내</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-studio/family-studio-deck.html">▶ 재생</a> · <a href="examples/family-studio">소스</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-vivid/family-vivid-deck.html"><img src="assets/readme/screenshots/family-vivid.png" width="100%" alt="Vivid 계열 실화면 — 깊은 남색 밤 장면 위 선명한 데이터 강조"></a>
<b>Vivid</b><br>
<sub>밝음↔남색 밤 장면 리듬 · 색띠 강조 — 론칭·선언·전략 발표</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-vivid/family-vivid-deck.html">▶ 재생</a> · <a href="examples/family-vivid">소스</a></sub>
</td>
<td width="33%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/family-drawing/family-drawing-deck.html"><img src="assets/readme/screenshots/family-drawing.png" width="100%" alt="Drawing 계열 실화면 — 도면지 격자와 헤어라인 선화 다이어그램"></a>
<b>Drawing</b><br>
<sub>도면지 격자 · 헤어라인 선화·치수선 — 기술 도면·매뉴얼·검수</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/family-drawing/family-drawing-deck.html">▶ 재생</a> · <a href="examples/family-drawing">소스</a></sub>
</td>
</tr>
</table>

### 2. 전문 산출물 트랙 — 아키텍처 · 컨설팅 · 플립북 · 3D WebGL2

<table>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/arch-si/arch-si.html"><img src="assets/readme/screenshots/arch-si-blueprint.png" width="100%" alt="SI 아키텍처 블루프린트 실화면 — 중첩 존, 직교 맨해튼 라우팅, 우측 BOM 패널"></a>
<b>아키텍처 모션 키트 (SI 블루프린트)</b> · 13장<br>
<sub>시맨틱 JSON → 직교 2D 라우터 · 중첩 존 · 백본 버스 · SI 장비 아이콘 16종 · BOM 패널</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/arch-si/arch-si.html">▶ 재생</a> · <a href="examples/arch-si">소스</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/consulting-demo/ai-transform/ai-transform-consulting-deck.html"><img src="assets/readme/screenshots/consulting-heatmap.png" width="100%" alt="전략 컨설팅 덱 실화면 — 히트맵 차트, 시사점 사이드카, 출처 각주"></a>
<b>전략 컨설팅 덱 (AI 전환 보고서)</b> · 12장<br>
<sub><code>consulting-deck</code> · SVG 차트 15유형 · 시사점 사이드카 · 근거 원장 대조</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/consulting-demo/ai-transform/ai-transform-consulting-deck.html">▶ 재생</a> · <a href="examples/consulting-demo/ai-transform">소스</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/book-demo/book-demo.html"><img src="assets/readme/screenshots/bookstyle-spread.png" width="100%" alt="600x820 플립북 인사이트북 양면 펼침 실화면"></a>
<b>플립북 인사이트북</b> · 600×820 양면 펼침<br>
<sub><code>bookstyle-html</code> · 화면을 가득 채우는 쪽 넘김 책 양식 단일 HTML</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/book-demo/book-demo.html">▶ 재생</a> · <a href="examples/book-demo">소스</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/webgl-poc/index.html"><img src="assets/readme/screenshots/keynote-3d-webgl.png" width="100%" alt="실시간 3D WebGL2 키노트 실화면 — 볼류메트릭 조명과 키네틱 타이포그래피"></a>
<b>실시간 3D WebGL2 키노트</b> · 무대 POC<br>
<sub><code>keynote-3d</code> · 커스텀 WebGL2 셰이더 · 볼류메트릭 조명 · 절차적 사운드 · 해시 딥링크</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/webgl-poc/index.html">▶ 재생</a> · <a href="examples/webgl-poc">소스</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/cover-art-demo/cover-art-demo-교육자료.html"><img src="assets/readme/screenshots/cover-art-blueprint.png" width="100%" alt="생성형 제도 표지 ko-cover 실화면 — 소재 이미지를 도면으로 재구성"></a>
<b>생성형 제도 표지 (<code>ko-cover</code>)</b> · 4장<br>
<sub>소재 이미지를 실측해 제도 드로잉 → 실물 리빌을 순환하는 고유 표지 엔진</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/cover-art-demo/cover-art-demo-교육자료.html">▶ 재생</a> · <a href="examples/cover-art-demo">소스</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/arch-demo/demo6.html"><img src="assets/readme/screenshots/arch-isometric.png" width="100%" alt="입체 아이소메트릭 데이터센터 배포 아키텍처 도식 실화면"></a>
<b>입체 인프라 · HA 페일오버 도식</b> · 6장면<br>
<sub><code>iso_layout.mjs</code> · 입체 데이터센터 3계층 · 페일오버 시퀀스 · 경로 추적 모션</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/arch-demo/demo6.html">▶ 재생</a> · <a href="examples/arch-demo">소스</a></sub>
</td>
</tr>
</table>

### 3. 인터랙티브 교육 덱 · 리소스팩 4종

<table>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html"><img src="assets/readme/screenshots/edu-quiz.png" width="100%" alt="물질의 상태 변화 단원 평가 퀴즈 실화면"></a>
<b>물질의 상태 변화 단원 퀴즈</b> · 중1 과학 · 15장<br>
<sub>OX·4택·분류 퀴즈 혼합 · 오답 시 즉시 해설 및 복습 연결</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html">▶ 재생</a> · <a href="examples/states-quiz">소스</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/ratio-worksheet/비와-비율-학습지.html"><img src="assets/readme/screenshots/edu-workbook.png" width="100%" alt="비와 비율 학습지 실화면 — 읽는 면과 해보는 면 분할 배치"></a>
<b>비와 비율 학습지</b> · 초6 수학 · 10장<br>
<sub><code>workbook</code> 리소스팩 · 읽는 면/해보는 면 분할 · 인쇄 자습용 학습지</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/ratio-worksheet/비와-비율-학습지.html">▶ 재생</a> · <a href="examples/ratio-worksheet">소스</a></sub>
</td>
</tr>
<tr>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/privacy-talk/개인정보-보호-기본-교육자료.html"><img src="assets/readme/screenshots/edu-talk.png" width="100%" alt="개인정보 보호 기본 발표 덱 표지 실화면"></a>
<b>개인정보 보호 기본</b> · 전 직원 · 18장<br>
<sub>발표 덱(<code>talk</code>) · 대본 노트 · 발표 타이머 · 20분 시간 계약</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/privacy-talk/개인정보-보호-기본-교육자료.html">▶ 재생</a> · <a href="examples/privacy-talk">소스</a></sub>
</td>
<td width="50%" valign="top">
<a href="https://insightflo.github.io/edu-deck-skills/examples/safety-casebook/사고-사례-현장-안전-교육자료.html"><img src="assets/readme/screenshots/edu-casebook.png" width="100%" alt="사고 사례로 배우는 현장 안전 사례철 실화면"></a>
<b>사고 사례로 배우는 현장 안전</b> · 신규 입사자 · 11장<br>
<sub><code>casebook</code> 리소스팩 · 사례 → 원인 → 교훈 · 공개 통계 출처 검증</sub><br>
<sub><a href="https://insightflo.github.io/edu-deck-skills/examples/safety-casebook/사고-사례-현장-안전-교육자료.html">▶ 재생</a> · <a href="examples/safety-casebook">소스</a></sub>
</td>
</tr>
</table>

<p align="center">
  <a href="https://insightflo.github.io/edu-deck-skills/docs/gallery.html"><strong>▶ 라이브 자산 갤러리 열기 (설계 필터 · 모션 실시간 자동 재생 · 268변형 전량)</strong></a>
</p>

---

## 작동 방식

<p align="center">
  <img src="assets/readme/architecture-ko.svg" width="100%" alt="아키텍처 도식: 자연어 요청이 edu-deck 진입 라우터를 거쳐 6개 전문 트랙으로 분기되고 자동 계약 검수 후 단일 오프라인 파일로 완성되는 흐름">
</p>

### 포함된 스킬

| 스킬 | 산출물 | 어울리는 요청 |
| --- | --- | --- |
| [`edu-deck`](edu-deck/SKILL.md) | 진입 라우터 + 공통 엔진(`shared/`) | 단일/시리즈·팩/legacy·스타일 계열·이웃 전문 트랙 자동 판별 |
| [`edu-deck-solo`](edu-deck-solo/SKILL.md) | 단일 HTML 덱(1920×1080 + 모바일) | 15~60분 단일 주제 교육 — 단계 공개·발표자 노트·퀴즈·자습·검색 |
| [`edu-deck-series`](edu-deck-series/SKILL.md) | 시리즈 포털 + 편별 덱 묶음 | 여러 편 정기 교육 — 통합 용어집·진도 관리·편별 복습 허브 |
| [`consulting-deck`](consulting-deck/SKILL.md) | 경영진·전략 보고 HTML 덱(4방향) | 전략 수립·이사회·제안서 — SVG 차트 15유형 + 근거 원장 대조 |
| [`bookstyle-html`](bookstyle-html/SKILL.md) | 600×820 플립북 HTML | 인사이트북·비주얼 리포트·URL 요약 책 양식 |
| [`keynote-3d`](keynote-3d/SKILL.md) | 실시간 WebGL2 3D 키노트 HTML | 컨퍼런스 오프닝·비전 발표·카메라 안무·GLSL 셰이더 전환 |
| [`line-art-animation`](line-art-animation/SKILL.md) | 라이브 TypeScript + SVG 잉크 장면 | 손그림 일러스트 인물·마을·하루 흐름 애니메이션·영상 내보내기 |
| [`ppt-master`](ppt-master/SKILL.md) | 네이티브 편집 가능 DrawingML `.pptx` | 파워포인트 제출물 — 도형·표·데이터 차트 편집 + 공유 시각 자산 브리지 |

---

## 빠른 시작

사용 중인 코딩 에이전트의 스킬 폴더에 저장소를 클론합니다.

```bash
# Claude Code
git clone https://github.com/insightflo/edu-deck-skills.git ~/.claude/skills/edu-deck-skills

# pi
git clone https://github.com/insightflo/edu-deck-skills.git ~/.pi/agent/skills/edu-deck-skills
```

이후 자연어로 요청하면 `edu-deck` 진입 스킬이 목적과 규모를 판별해 알맞은 트랙으로 연결합니다.

```text
"신입 직원용 개인정보 보호 20분 교육자료 만들어줘 (퀴즈 포함)"           → edu-deck-solo
"현장 안전 교육 6편 시리즈로 만들어, 진도 관리 포털까지"                  → edu-deck-series
"AI 전환 전략 12장짜리 경영진 보고 컨설팅 덱으로 만들어줘"                → consulting-deck
"이 기술 문서를 600×820 플립북 인사이트북으로 만들어줘"                  → bookstyle-html
"컨퍼런스 오프닝용 실시간 3D WebGL2 키노트 만들어줘"                     → keynote-3d
"우리 아키텍처 도식을 넣은 편집 가능한 파워포인트(.pptx)로 만들어줘"      → ppt-master
```

저작은 기본이 **자유 모드**([`authoring.md`](edu-deck/shared/references/authoring.md))입니다. 조각·팩·테마는 틀에 박힌 강제 양식이 아니라 조합 가능한 재료이며, 반복 실패나 명시적 지시가 있을 때만 가이드 모드로 전환합니다.

---

## 자산 구성 및 품질 게이트

<a id="품질-게이트"></a>

| 계층 | 주요 기능 및 자산 |
| --- | --- |
| **시각 체계** | 스타일 3계열(`studio` · `vivid` · `drawing`) + `classic`, legacy 테마 17종(`T` 키·`?themes=1` 실시간 미리보기), WCAG 4.5:1 검증 프리셋 22종 |
| **배치 · 리소스팩** | 장 배치 조각 56계열 268변형 + 리소스팩 설계 8종(`atlas`·`briefing`·`casebook`·`editorial`·`field`·`lab`·`seminar`·`workbook`) × 학습 흐름 8종 = 64조합 |
| **모션 · 표지** | 의미 모션 실행 이름 42종 · 공통 기법 `data-fx` 10종(`draft`/`draft-loop` 윤곽 드로잉 포함) · 장면 전환 `data-tx` 10종 · `ko-cover` 생성형 제도 표지 |
| **발표 · 검수 뷰어** | 발표자 노트(`N`) · 자동 발표·카운트다운(`A`) · 목차(`O`) · 전문 검색(`Ctrl+K` / `/`) · 전 장 한눈에 검수(`?sheet`) · 단면 캡처(`?shot=N`) |

### 자동 계약 검사 (`check_deck.py`)

완성 덱은 정적 검사와 Chromium 렌더 검사를 두 층으로 나눕니다.

- **안전 가드 (`ERROR`)** — 깨진 참조 · 외부 CDN 의존 · 명도 대비(4.5:1 / 3:1) · 본문 18px 미만 · 발표자 노트 부재 · SVG 도식 린트 위반. 통과해야 완성입니다.
- **취향 조언 (`INFO` / `--style` 시 `WARN`)** — 제목 길이 · 리듬 반복 · 정보 밀도. 사람이 축소판과 화면을 직접 보고 판단합니다.

```bash
cd edu-deck/shared
python3 scripts/check_deck.py ../../examples/states-quiz/물질의상태변화-단원평가퀴즈-교육자료.html
python3 scripts/check_deck.py --style ../../examples/privacy-talk/개인정보-보호-기본-교육자료.html
python3 scripts/style_preset.py --verify
```

---

## 저장소 구조

```text
edu-deck-skills/
├── edu-deck/              # 진입 라우터 + shared/ (셸 · 모션 엔진 · 268변형 · 리소스팩 · 검수 스크립트)
├── edu-deck-solo/         # 단일 주제 HTML 교육 덱 워크플로
├── edu-deck-series/       # 다편 시리즈 + 진도 관리 포털 워크플로
├── consulting-deck/       # 전략·경영진 보고 덱 + 15유형 SVG 차트 생성기
├── bookstyle-html/        # 600×820 플립북 인사이트북 스킬·뷰어
├── keynote-3d/            # 실시간 WebGL2 3D 키노트 스킬
├── line-art-animation/    # 손그림 SVG/TypeScript 애니메이션 스킬 (MIT)
├── ppt-master/            # 네이티브 편집 가능 DrawingML PPTX 스킬 (MIT)
├── examples/              # 계열·팩·아키텍처·컨설팅·플립북·3D 실물 예시 덱
├── docs/                  # GitHub Pages 라이브 자산 갤러리 · 코드 재생 소개 쇼
└── assets/readme/         # README 커스텀 히어로 배너 · 아키텍처 SVG · 실화면 캡처
```

---

## 라이선스 및 크레딧

- **코드 · 문서**: [Apache-2.0](LICENSE)
- **내장 폰트**: [Pretendard](https://github.com/orioncactus/pretendard) ([OFL-1.1](edu-deck/shared/assets/fonts/OFL.txt)) — 오프라인 열람을 위해 각 완성 덱 HTML에 임베드
- **제3자 고지**: [`THIRD-PARTY-NOTICES.md`](THIRD-PARTY-NOTICES.md) 및 [`licenses/`](licenses/) 참조 (`ppt-master` MIT, `line-art-animation` MIT, `svg-lint` MIT 및 디자인 원칙 참조)
