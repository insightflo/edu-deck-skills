---
name: keynote-3d
description: Use when the user wants a cinematic real-time 3D keynote, conference opening, product vision deck, stage presentation, WebGL camera choreography, volumetric lighting, or shader transitions rather than a study/document deck.
---

# keynote-3d (v2)

실시간 WebGL2 3D 장면, Cook-Torrance GGX PBR 재질, 다중 패스 HDR 블룸, 카메라 안무, 키네틱 타이포, 10종 GLSL 전환을 사용하는 **무대 발표용 시네마틱 키노트**를 만든다. 결과물은 외부 런타임 URL이 없는 단일 오프라인 HTML이어야 한다.

## 언제 사용하는가

`keynote-3d`를 선택할 신호:

- “3D”, “WebGL”, “시네마틱”, “키노트”, “컨퍼런스 오프닝”, “무대 발표”, “카메라가 움직이는” 표현이 있다.
- 제품 비전, 전략 선언, 브랜드 스토리, 대형 화면 오프닝처럼 **감정적 몰입과 장면 전환**이 핵심이다.
- 조명, 소품, 입체 구조, 궤도, 볼류메트릭 광원, 파티클, 렌더 타깃 셰이더 전환이 필요하다.

`edu-deck`를 선택할 신호:

- 기술 교육, 보안 분석, 운영 매뉴얼, 밀도 높은 표, 코드, 정밀 아키텍처 도식, 퀴즈, 자습 진도가 필요하다.
- 독자가 글을 오래 읽고 복사·검색·인쇄해야 한다.

두 트랙을 한 파일에 섞지 않는다. 교육 본문은 `edu-deck`, 별도 3D 오프닝은 `keynote-3d`로 나누고, 필요하면 캡처한 영상/이미지 자산만 이동한다.

## 엔진 구조와 빌드

재사용 코어는 `engine/keynote3d-engine.js`, 단일 HTML 번들러는 `scripts/build.mjs`, 헤드리스 검증기는 `scripts/qa_capture.mjs`다.

```bash
node keynote-3d/scripts/build.mjs <storyboard.json> <output.html>
node keynote-3d/scripts/qa_capture.mjs <output.html>
```

내장 3D 장면 아키타입 5종(`archetype`):
- `lamp`: 선반 가공 펜던트 조명, 다층 볼류메트릭 광원, 황동 구체 받침대, 미세 먼지 입자
- `monoliths`: 57개 인스턴싱 옵시디언·황동 타워 파형, 크레인 시점, 상단 발광 크라운
- `orbital`: 80면 지오데식 발광 코어, 3단 브러시드 메탈 짐벌, 60개 금속 구체 위성
- `acoustic`: 126개 정상파 공명 막대, 황동 음향 에미터, 기울어진 공명 링
- `aperture`: 동심원 옵시디언·골드 아퍼처 링과 따뜻한 수평선 코어 블룸

## 스토리보드 계약 (`storyboard.json`)

```json
{
  "title": "키노트 제목",
  "scenes": [
    {
      "id": "lamp",
      "archetype": "lamp",
      "kicker": "빛의 시작",
      "title": "스튜디오 펜던트 조명",
      "enterWith": "portal-in",
      "align": "left",
      "cameraRig": {
        "type": "dolly",
        "beats": [
          {"from": [-0.35, 2.55, 7.8], "to": [0.10, 2.30, 6.7], "target": [0.22, 1.55, 0], "fov": [44, 41]}
        ]
      },
      "beats": [
        {"duration": 7, "headline": "빛이 켜지는 순간", "sub": "부제", "points": ["핵심 문장 1"]}
      ],
      "notes": ["발표자 노트"]
    }
  ]
}
```

필수 규칙:

- `id`는 안정된 소문자 slug, `kicker`·`title`은 가짜 영문 대문자 라벨 대신 간결한 한국어를 기본으로 쓴다.
- `enterWith`는 10종 중 하나: `fade`, `fold`, `wash`, `flaps`, `slam`, `daybreak`, `line`, `tear`, `portal-in`, `portal-out` (또는 정수 `0`~`9`).
- `cameraRig.type`은 `dolly`, `crane`, `orbit`, `handheld`, `locked-off` 5종을 지원한다.
- `align`은 `"left"` 또는 `"right"` — 3D 주 피사체 반대편에 텍스트를 두고 방향성 리딩 스크림(`#scrim`)으로 판독성을 보호한다. 3D 지오메트리가 흰 제목 뒤로 침범하거나 바닥·화면 경계를 자르면 구도를 즉시 수정한다.
- `beats`는 장면당 보통 3개이며 카메라 키와 1:1로 맞춘다.

## 오프라인 단일 HTML & 렌더링 계약

- 런타임 외부 URL/CDN/폰트/이미지/오디오 요청 0건.
- 2D 캔버스 그림을 quad에 붙여 3D처럼 속이지 않는다. 실제 WebGL2 `#version 300 es` 원근 투영, Cook-Torrance GGX PBR, 해석적 안티앨리어싱 반사 바닥(`fwidth`), 지수 거리 안개, 다중 패스 가우시안 HDR 블룸 + ACES 필름 톤매핑을 사용한다.
- 장면 전환은 이전·다음 장면을 오프스크린 렌더 타깃(`rtA`/`rtB`)에 그린 뒤 GLSL 프래그먼트 셰이더로 합성한다.
- `prefers-reduced-motion`이나 WebGL2 부재 시 정적 요약 fallback(`#fallback`)을 제공한다.

## 운영 계약

- URL 해시: `#<scene>-<beat>` 1-based 또는 `#<id>-<beat>` (예: `#2-2`, `#orbital-2`).
- 공개 API: `window.ready`, `window.kn3d` (`go`, `next`, `prev`, `setTransition`, `state`, `scenes`, `version`) 및 하위 호환 `window.webglDeck`.
- 입력: 좌/우 클릭, 디바운스 휠, `→`/`←`/`Space`/`0`~`9`(10종 전환 미리보기)/`O`(실시간 3D 썸네일 개요)/`N`/`M`/`A`/`F`/`.`/`?`/`Esc`.
- 음향은 기본 OFF이며 `M` 토글로만 켠다(듀얼 드론 + 절차적 홀 리버브 `ConvolverNode` + 차임).
- 크롬은 직각 헤어라인(`border-radius: 3px`)으로 얇게 유지한다.

## Playwright QA 게이트

`node keynote-3d/scripts/qa_capture.mjs <target.html>` 로 실행한다(`?headless=1`에서 `preserveDrawingBuffer: true` 및 결정적 카메라 적용).

필수 통과 기준:
1. `pageerror` 0건, console error 0건, 외부 HTTP(S) 요청 0건.
2. `window.ready === true` (일반 < 10초, `?quick` < 5초) 및 WebGL2 컨텍스트 active.
3. 클릭·휠·`#2-2` 해시·`.` 블랙아웃·`0`~`9` 전환·`O` 실시간 3D 썸네일 캡처 전부 정상 동작.
4. 모든 장면 스크린샷이 검은 프레임이 아니며(`mean > 5`, `litRatio > 0.05`), **육안 검수**로 텍스트 겹침·바닥 클리핑·화면 상단 잘림·조명 과잉이 없어야 한다.

대표 샘플:
- 3장면 대표 샘플: `keynote-3d/examples/phase1-sample/index.html`
- 5장면 전체 POC: `examples/webgl-poc/index.html` (`docs/webgl-poc/index.html` 동일본)
