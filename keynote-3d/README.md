# keynote-3d (v2)

실시간 WebGL2 3D 무대 발표용 시네마틱 키노트 스킬입니다. `edu-deck` HTML/CSS 교육 덱 경로와 독립된 최상위 이웃 스킬로 동작합니다.

- `edu-deck`: 학습·훈련, 기술 교육, 보안 분석, 정밀 도식, 표, 퀴즈, 자습/인쇄가 핵심인 자료
- `keynote-3d`: 컨퍼런스 오프닝, 제품 비전 발표, 무대용 스토리텔링, 실시간 3D PBR 조명·카메라 안무·GLSL 전환이 핵심인 자료

## 폴더 구조

```text
keynote-3d/
├── SKILL.md                          # v2 저작·렌더링·QA 계약
├── README.md                         # 개요 및 실행 안내
├── engine/
│   └── keynote3d-engine.js           # WebGL2 PBR · HDR 블룸 · 반사 바닥 · 10종 전환 · Web Audio 엔진
├── examples/
│   └── phase1-sample/
│       ├── storyboard.json           # 3장면×3비트 스토리보드
│       └── index.html                # 오프라인 단일 HTML 대표 샘플 (~83KB)
└── scripts/
    ├── build.mjs                     # 스토리보드 + 엔진 → 단일 HTML 번들러 (의존성 0)
    ├── package.json                  # QA용 Playwright 의존성
    └── qa_capture.mjs                # 헤드리스 Chrome WebGL2 QA + 전 장면 캡처
```

## 빌드 & QA 실행

```bash
# 3장면 대표 샘플 빌드 및 QA
node keynote-3d/scripts/build.mjs keynote-3d/examples/phase1-sample/storyboard.json keynote-3d/examples/phase1-sample/index.html
node keynote-3d/scripts/qa_capture.mjs keynote-3d/examples/phase1-sample/index.html

# 5장면 WebGL2 POC 빌드 및 QA
node keynote-3d/scripts/build.mjs examples/webgl-poc/storyboard.json examples/webgl-poc/index.html
cp examples/webgl-poc/index.html docs/webgl-poc/index.html
node keynote-3d/scripts/qa_capture.mjs examples/webgl-poc/index.html
```
