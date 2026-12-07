# WebGL2 3D 키노트 엔진 POC (v2)

`index.html` 하나만 여는 오프라인 실시간 3D 키노트 POC입니다. 외부 CDN·모델·이미지·오디오 파일이 전혀 없으며, `keynote-3d` v2 엔진(`keynote-3d/engine/keynote3d-engine.js`)과 `storyboard.json`을 `keynote-3d/scripts/build.mjs`로 조립한 단일 HTML(약 87KB)입니다.

## 렌더링 파이프라인

- **실시간 3D WebGL2 (`#version 300 es`)**: Three.js 없이 순수 WebGL2 API로 원근 투영·카메라 리그 5종(`dolly`, `crane`, `orbit`, `handheld`, `locked-off`)·절차적 3D 지오메트리(선반 회전 램프 갓, 57개 인스턴싱 모노리스, 80면 지오데식 코어·3단 짐벌·60개 금속 위성, 126개 음향 공명 막대, 동심원 아퍼처 링)를 실시간 렌더링합니다.
- **Cook-Torrance GGX PBR + 해석적 반사 바닥**: 금속도·거칠기 기반 스페큘러, 3점 스튜디오 조명, 지수 거리 안개, `fwidth` 기반 안티앨리어싱 격자와 접촉 AO·광원 반사 풀을 구현합니다.
- **다중 패스 HDR 블룸 + 10종 GLSL 전환 + ACES 필름 톤매핑**: 장면 A/B를 오프스크린 렌더 타깃에 그린 뒤 절반 해상도 가우시안 블룸 2패스를 합성하고 `0 fade · 1 fold · 2 wash · 3 flaps · 4 slam · 5 daybreak · 6 line · 7 tear · 8 portal-in · 9 portal-out` 10종 전환을 적용합니다.
- **5장면 × 3비트 = 15개 상태**: 텍스트는 접근성과 선명도를 위해 방향성 리딩 스크림 위 DOM 레이어로 올리고, WebGL2 미지원·모션 축소 환경에는 정적 폴백을 제공합니다.

## 단축키

| 키 | 동작 |
|---|---|
| `→` / `Space` / 우측 클릭 | 다음 비트 |
| `←` / 좌측 클릭 | 이전 비트 |
| `0`~`9` | 10종 GLSL 전환 효과 즉시 미리보기 |
| `O` | 실시간 WebGL2 3D 썸네일 5장면 개요 |
| `N` | 발표자 노트 패널 |
| `M` | 절차적 사운드 토글 (기본 OFF · 듀얼 드론 + 홀 리버브 + 차임) |
| `A` | 자동 재생 토글 |
| `F` | 전체화면 |
| `.` | 무대 블랙아웃 |
| `?` | 단축키 도움말 |

## URL 해시와 자동화 API

- 해시 형식: `#<1-based 장면 번호>-<비트>` 또는 `#<장면id>-<비트>` — 예: `#2-2`, `#orbital-2`, `#aperture-3`
- `?quick` — 전환·등장 애니메이션 즉시 정착
- `?headless=1` — `preserveDrawingBuffer: true` 활성화 및 포인터 시차 비활성화(결정적 캡처용)
- 공개 API: `window.kn3d` (`go`, `next`, `prev`, `setTransition`, `state`, `scenes`, `version`) 및 하위 호환 `window.webglDeck` (`goto`, `next`, `prev`, `setTransition`, `state`, `warmAll`, `scenes`)

## 재빌드 및 QA 검증

```bash
node keynote-3d/scripts/build.mjs examples/webgl-poc/storyboard.json examples/webgl-poc/index.html
cp examples/webgl-poc/index.html docs/webgl-poc/index.html
node keynote-3d/scripts/qa_capture.mjs examples/webgl-poc/index.html
```
