# keynote-3d (v3 — Continuous-World Cinema)

장면 컷 없이 **하나의 연속된 3D 건축·자연 세계 속을 스테디캠 카메라로 비행하며 발표하는 실시간 WebGL2 시네마 키노트 스킬**입니다.

```text
keynote-3d/
├── SKILL.md                          # v3 연속 공간 저작·렌더링·QA 계약
├── README.md                         # 개요 및 실행 안내
├── engine/
│   └── keynote3d-engine.js           # 단일 연속 3D 세계 · 대기 하늘/산맥 · 수면 반사 · PBR · HDR 블룸 · 스플라인 비행
├── examples/
│   └── phase1-sample/
│       ├── storyboard.json           # 3장소×3비트 대표 스토리보드
│       └── index.html                # 오프라인 단일 HTML (~80KB)
└── scripts/
    ├── build.mjs                     # 스토리보드 + 엔진 → 단일 HTML 번들러 (의존성 0)
    ├── package.json                  # QA용 Playwright 의존성
    └── qa_capture.mjs                # 헤드리스 Chrome WebGL2 QA (전 장소 + 비행 중 프레임 + 3D 개요)
```

## 빌드 & QA 실행

```bash
# 5장소 연속 시네마 POC 빌드 및 QA
node keynote-3d/scripts/build.mjs examples/webgl-poc/storyboard.json examples/webgl-poc/index.html
cp examples/webgl-poc/index.html docs/webgl-poc/index.html
node keynote-3d/scripts/qa_capture.mjs examples/webgl-poc/index.html

# 3장소 대표 샘플 빌드 및 QA
node keynote-3d/scripts/build.mjs keynote-3d/examples/phase1-sample/storyboard.json keynote-3d/examples/phase1-sample/index.html
node keynote-3d/scripts/qa_capture.mjs keynote-3d/examples/phase1-sample/index.html
```
