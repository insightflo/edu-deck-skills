# 제품·서비스 소개서 모드 (`kind: "product-intro"`)

B2B 소프트웨어·솔루션·플랫폼의 **제품·서비스 소개서**(실물 화면 투어 + 아키텍처 + 차별성·도입 범위)를 단일 오프라인 HTML 덱으로 제작할 때 쓰는 안내다. 전략·경영진 보고·피치/IR 덱(`consulting-deck`)이나 퀴즈 중심 직원 교육과 구분한다.

---

## 1. `deck.json` 설정

```json
{
  "title": "K-Vault 제품 소개서",
  "output": "k-vault-intro.html",
  "kind": "product-intro",
  "parts": ["개요", "핵심 보호", "운영", "실제 화면", "도입 범위"],
  "talk": { "total": 600, "rate": 300 }
}
```

| 키 | 동작 |
|---|---|
| `"kind": "product-intro"` | `<meta name="edu-deck-kind" content="product-intro">` 및 `<html data-kind="product-intro">` 를 심는다. 1) **장 진입 자동 완주 기본 켜짐**(사용자가 `M`으로 바꾼 기록이 없을 때) 2) `check_deck.py` 라스터 예산 **3MB** 상향(실물 UI 캡처 다수 허용) 3) 교육 전용 `agenda`·퀴즈 강제 경고 제외 |
| `"parts": [...]` | 2~7개 파트명. 슬라이드 `<section class="slide" data-part="1..N">` 의 `.head` 우상단에 `I · II · III 운영 · IV · V` 형태의 인라인 파트 진행바(`.ed-parts`)를 `build_deck.py` 가 자동 주입한다(`data-part="0"` 인 표지·마무리는 생략) |
| 로컬 이미지 자동 인라인 | `src/` 또는 덱 폴더 안의 상대 경로 `<img src="assets/shot-01.png">`(`.png`·`.webp`·`.jpg`·`.svg`)를 `build_deck.py` 가 자동으로 `data:image/...;base64,...` 로 인라인한다(외부 URL·경로 탈출·없는 파일은 차단) |

---

## 2. 권장 5부 서사 골격 (12~25장)

1. **표지 (`data-part="0"`)**: 다크 또는 브랜드 풀블리드 배경 + 생성형 제도 표지(`.ko-cover` / `cover-art.js`) + 제품명·한 줄 가치 정의.
2. **I. 개요 (2~3장)**: 기존 현장의 분산·단절 문제(시각 도식) → 한 화면/한 제어면으로 묶는 제품 핵심 요약(3기둥 + 하단 요약 띠).
3. **II. 핵심 역량·아키텍처 (2~4장)**: 시스템 계층·흐름 SVG(`arch_layout.mjs` 또는 `svg.dg`), 핵심 기능 비교·정책 매트릭스.
4. **III. 운영·거버넌스 (1~3장)**: 배포·검증·복구 파이프라인(`Draft → Validate → Apply → Rollback`), 감사·권한·연동.
5. **IV. 실제 화면 투어 (3~7장)**: 실물 UI 스크린샷 + **라벨 핀(`.pin.pin--tag`)** + **클릭 확대(`data-zoom`)** + 우측 1·2·3 해설 목록(`.pin-list`).
6. **V. 차별성·도입 범위 + 마무리 (2~3장)**: 경쟁/대안 비교표(과장 없는 포지션 표기) → 현재 제공 핵심 vs 추가 검증 과제 분리 → 다크/브랜드 풀블리드 마무리(`data-part="0"`).

---

## 3. 실물 화면 투어 · 진입 모션 패턴

### 라벨 핀 + 데스크톱 클릭 확대
```html
<section class="slide" data-part="4" data-archetype="mapping">
  <div class="head">
    <p class="eyebrow">IV. 실제 화면</p>
    <h2 class="title" data-fit>대시보드에서 요청이 지나는 경로를 한눈에 봅니다</h2>
  </div>
  <div class="row" style="flex:1;min-height:0;gap:36px">
    <figure class="pin-shot f3">
      <div class="pin-frame" data-zoom>
        <img src="assets/shot-dashboard.png" alt="통합 콘솔 대시보드 요청 흐름 화면">
        <button type="button" class="pin pin--tag pin--brand" data-k="1" style="left:22%;top:18%">서비스별 상태</button>
        <button type="button" class="pin pin--tag" data-k="2" style="left:52%;top:56%">처리 경로 추적</button>
        <button type="button" class="pin pin--tag" data-k="3" style="left:24%;top:82%">근거 수집 시각</button>
      </div>
      <figcaption class="mock-tag" style="margin-top:10px">테스트 콘솔 화면 · 클릭하면 크게 볼 수 있습니다</figcaption>
    </figure>
    <ol class="pin-list f2" data-stagger-enter="90">
      <li data-k="1"><div><strong>서비스별 상태</strong><br>HTTP·API·패브릭 관측 상태를 상단에 요약</div></li>
      <li data-k="2"><div><strong>처리 경로 추적</strong><br>클라이언트에서 업스트림까지 지연·차단 구간 표시</div></li>
      <li data-k="3"><div><strong>근거 수집 시각</strong><br>측정 범위와 수집 시각을 함께 남겨 미확인 구간 구분</div></li>
    </ol>
  </div>
  <div class="ppt-foot"><span>K-Vault 제품 소개서 · 2026</span><span>07</span></div>
  <aside class="notes">…</aside>
</section>
```

### 선언적 진입 시차 (`data-stagger-enter`)
- 혼자 링크를 열어 훑어보는 독자를 위해, 클릭마다 멈추는 `data-step` 대신 컨테이너(`.row`·`.col`·`.pin-list`·`.ppt-cols`)에 `data-stagger-enter="90"`(밀리초 간격, 생략 시 90ms)을 달면 장이 열릴 때 직속 자식이 부드럽게 순차 입장한다(`prefers-reduced-motion`·인쇄·재방문에서는 정적 완결).

### 뷰어 탐색 (독자용)
- **`W` / 상단 「한눈에」**: 전 장 썸네일 그리드 모달에서 원하는 화면으로 바로 점프.
- **`L` / 상단 「풀어」**: 데스크톱에서도 클릭 한 번으로 전체 장을 세로 스크롤 문서로 펼쳐 읽기(다시 눌러 슬라이드 복귀).
- **무JS 폴백**: 카카오톡·iOS 파일 앱 등 스크립트 차단 환경에서도 전 장이 세로 축소 문서로 안전하게 표시된다.
