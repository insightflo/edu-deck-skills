---
name: keynote-3d
description: Use when the user wants a cinematic real-time 3D keynote, conference opening, product vision deck, stage presentation, continuous camera fly-through, architectural 3D space, or volumetric lighting rather than a study/document deck.
---

# keynote-3d (v3 — Continuous-World Cinema)

슬라이드 컷이나 검은 격자 위 부유 도형 대신, **하나의 연속된 3D 건축·자연 세계 속을 카메라가 스테디캠처럼 이동하며 장소에서 장소로 넘어가는 무대 발표용 시네마틱 키노트**를 만든다. 결과물은 외부 런타임 URL이 없는 단일 오프라인 HTML이어야 한다.

## 핵심 설계 철학 (v3)

1. **연속 공간, 컷 없는 이동**: 다음 장면을 2D 와이프로 잘라 붙이지 않는다. 현재 장소의 문·회랑·액자 너머에 이미 다음 장소가 물리적으로 존재하며, `→`를 누르면 카메라가 스플라인 궤적을 따라 실제로 문을 통과해 다음 장소로 비행한다.
2. **배경과 3D 요소의 통합**: 검은 허공과 네온 격자를 쓰지 않는다. 절차적 대기 하늘(`skyFS`)·미에 산란 태양·안개 낀 원경 산맥·공기 원근 안개·실시간 수면 반사(`waterFS`)가 건축물(노출 콘크리트·연마석·청동 PBR)과 하나의 대기로 이어진다.
3. **비행 중 순수 시네마 프레임**: 장소 간 카메라 비행 중에는 텍스트가 부드럽게 물러나고(`in-transit`), 다음 공간에 안착할 때 새 문장이 차분히 떠오른다.

## 언제 사용하는가

- `keynote-3d`: 컨퍼런스 오프닝, 제품 비전, 브랜드 스토리, 무대 발표, “시네마처럼 공간 이동”, “3D WebGL 키노트”.
- `edu-deck`: 학습·훈련, 기술 교육, 표·코드·정밀 도식·퀴즈·인쇄·자습 진도.
- 두 트랙을 한 파일에 섞지 않는다.

## 엔진 구조와 빌드

```bash
node keynote-3d/scripts/build.mjs <storyboard.json> <output.html>
node keynote-3d/scripts/qa_capture.mjs <output.html>
```

- `engine/keynote3d-engine.js`: 단일 연속 3D 건축 세계(`z: +10 → -480`, 5장소: `진입의 문` · `빛의 열주` · `거울 수면 중정` · `관측 원형 홀` · `수평선 테라스`), 절차적 하늘·산맥, 월드 좌표계 콘크리트/연마석/청동 GGX PBR, 실시간 수면/바다 반사, 볼류메트릭 햇살, 쿼터 해상도 HDR 블룸 + ACES 필름 톤매핑, 스플라인 카메라 비행 + 공간 적응형 Web Audio.
- `scripts/build.mjs`: 의존성 0 단일 HTML 번들러(~80–83KB).
- `scripts/qa_capture.mjs`: 헤드리스 Chrome WebGL2 QA(전 장소 캡처 + 장소 간 비행 중 프레임 캡처 + 실시간 3D 개요 썸네일 검증).

## 스토리보드 계약 (`storyboard.json`)

```json
{
  "title": "빛의 회랑 — 연속 3D 시네마 키노트",
  "scenes": [
    {
      "id": "threshold",
      "place": "진입의 문",
      "title": "진입의 문",
      "align": "left",
      "cameraBeats": [
        { "pos": [-1.5, 2.35, 5.2], "target": [0.75, 2.10, -16.0], "fov": 44 }
      ],
      "beats": [
        { "headline": "한 장의 슬라이드를 넘어\n하나의 공간으로 들어갑니다", "sub": "부제" }
      ],
      "notes": ["발표자 노트"]
    }
  ]
}
```

- `beats`와 `cameraBeats`는 1:1로 맞아야 한다.
- `align`은 `"left"`, `"right"`, `"bottom"` 중 공간의 여백에 맞는 위치를 택한다.
- 텍스트는 무대용 시네마 타이틀 밀도를 유지한다(장당 핵심 1문장 + 짧은 부제, 빽빽한 불릿 나열 금지).

## 운영 계약 및 QA 게이트

- URL 해시: `#<place>-<beat>` 또는 `#<id>-<beat>` (예: `#2-1`, `#courtyard-2`).
- 공개 API: `window.ready`, `window.kn3d` (`version: '3.0-cinema'`, `go`, `next`, `prev`, `flyProgress`, `state`, `scenes`), 하위 호환 `window.webglDeck`.
- 입력: 좌/우 클릭, 휠, `→`/`←`/`Space`, `1`~`5`(장소 비행), `O`(실시간 3D 개요), `N`(노트), `A`(원테이크 자동 비행), `M`(공간 음향 토글, 기본 OFF), `F`(전체화면), `.`(블랙아웃), `?`(도움말).
- QA 필수 통과: `pageerror 0`, `consoleError 0`, 외부 요청 `0`, `readyMs < 10000`, `quickReadyMs < 5000`, 클릭·휠·해시·비행 중 상태·블랙아웃·전 장소 3D 썸네일 캡처 PASS 및 **육안 검수**(이음새·클리핑·수면 반사·가독성 확인).

대표 산출물:
- 5장소 전체 POC: `examples/webgl-poc/index.html` (`docs/webgl-poc/index.html` 동일본)
- 3장소 대표 샘플: `keynote-3d/examples/phase1-sample/index.html`
