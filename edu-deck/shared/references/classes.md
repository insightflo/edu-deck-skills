> **로드 시점**: 슬라이드 HTML 조각을 쓸 때 (클래스 이름·단계 속성·모형 창 마크업 확인)

# 셸 클래스 사전

기본 저작은 아래 **원시 PPT 빌딩블록 6종**(`.head`·`.ppt-cols`·`.row/.f1/.f2`·`.card--quiet`·`.callout`·`svg.dg`)으로 직접 설계·조합하는 것이다. `assets/snippets/*.html` 은 복잡한 도식이나 기능 부품(`.chk`·`sources`)의 문법을 참고할 때만 여는 패턴 사전이며, 원형을 복사해 글자만 갈아 끼우지 않는다(authoring.md 3절).
아키타입 전용 클래스(rm-*, cmp, tok, cand, pb, tp, opt, qrow, ox, sk-*, ft …)가 필요할 때만 해당 패턴의 구조를 참고해 변형한다.

## 슬라이드 뼈대

```html
<section class="slide" data-archetype="compare-2" data-variant="list" style="gap:32px">
  <div class="head"><p class="eyebrow">2. 우리 현장 · ② 규정</p><h2 class="title">휴식은 이렇게 정해져 있습니다</h2></div>
  … 본문 …
  <div class="callout" data-step="3"><b>정리하면</b> 2시간마다 20분, 그늘에서 쉽니다.</div>
  <aside class="notes">발표자 노트 110~450자 …</aside>
</section>
```

- `data-archetype` 은 **선택**이다(생략하면 엔진이 자동 배정). 지정할 때는 검사기가 아는 계열 이름만 쓴다(모르는 이름은 ERROR). 변형이 있으면 `data-variant`. 표지는 `cover` 아키타입에 `data-variant` 를 둔다 — 직접 설계한 표지(기본)는 `custom` 또는 `custom-<짧은이름>`, 카탈로그 출발점은 정통 PPT 4종(`executive`·`keynote`·`photo-split`·`band`) 포함 21종이다(계약: layouts.md "표지 직접 설계 계약"). `.cover-art` = 표지 그림 자리(«그림: …» 자리표시 → 주제에 맞게 다시 그림, layouts.md "표지 그림 자리").
- `deck.json` 의 `"theme"` 이 `classic` 이외면 `<html data-theme="id">` 를, `"arc"` 를 쓰면 `<meta name="edu-deck-arc" content="id">` 를 빌드가 심는다(`scripts/tone_router.py` 의 목록). 조각이 직접 쓰는 속성이 아니다. 완성 덱에서 테마를 돌려 보는 저작 도구 미리보기: `?themes=1`·T 키로 패널, `?theme=<id>` 로 바로 적용, classic 은 속성 제거. 행은 `id · 한글명`+4점 스와치(지면·먹·주색·보조)로 표시하고, 미리보기는 `localStorage("edu-theme-preview-<파일이름>")` 에 남는 세션 오버라이드다 — 빌드 테마를 바꾸지 않고, 되돌리면 키를 삭제한다. 팩 덱·시리즈 포털은 자체 스타일 계층이라 비활성.
- 복습 대상이 되는 장은 `data-key="영문키"` 를 붙일 수 있다(확인 문제 `.chk` 의 `data-review` 와 짝 맺기).
- 발표·인쇄 슬라이드는 1920×1080, 안쪽 여백 128px, 세로 flex입니다. 좁은 화면에는 [반응형 읽기 배치](responsive.md)를 적용합니다. 간격은 8px 배수나 `--s*` 토큰으로 조정합니다. 색·반경·시간은 [DESIGN_TOKENS.md](DESIGN_TOKENS.md)를 따릅니다.
- 바탕: 기본(밝음) · `dark`(먹색) · `orange`(주황 전면). 가운데 정렬 `center`, 양끝 `between`.
- **조각에는 `<script>` 를 넣지 않는다.** 움직임은 단계 속성으로만 만든다.
- 각 슬라이드 끝에 `<aside class="notes">` 하나.

## 원시 PPT 빌딩블록 조합 레시피 (Primitives-First)

스니펫 파일을 열지 않고도 아래 4가지 뼈대에 주제 맞춤 `svg.dg` 도식·`src/deck.css` 를 조합하면 정통 PPT 품질의 고유한 장을 더 적은 토큰과 더 빠른 턴으로 설계할 수 있다.

1. **무테두리 다단 설명(`.ppt-cols`)**: 2~3개 핵심 원칙·역할을 카드 테두리 남발 없이 얇은 세로 헤어라인으로 구획.
   ```html
   <section class="slide" data-archetype="traits-grid">
     <div class="head"><p class="eyebrow">01 · 핵심 원칙</p><h2 class="title">한 문장 결론 제목</h2></div>
     <div class="ppt-cols f1">
       <div class="col" style="gap:16px" data-step="1"><span class="label">01</span><h3>원칙 이름</h3><p class="body">핵심 설명 1~2줄</p></div>
       <div class="col" style="gap:16px" data-step="2"><span class="label">02</span><h3>원칙 이름</h3><p class="body">핵심 설명 1~2줄</p></div>
       <div class="col" style="gap:16px" data-step="3"><span class="label">03</span><h3>원칙 이름</h3><p class="body">핵심 설명 1~2줄</p></div>
     </div>
     <div class="callout" data-step="4"><b>핵심 요약</b> 한 줄로 정리하는 실행 기준.</div>
     <aside class="notes">…</aside>
   </section>
   ```
2. **좌 결론 40% + 우 맞춤 도식 60%(`.row` + `.f2` + `.f3` + `svg.dg`)**: 프로세스·구조·메커니즘을 카드 나열 대신 주제 전용 도식으로 직관화.
   ```html
   <section class="slide" data-archetype="mechanism">
     <div class="head"><p class="eyebrow">02 · 작동 원리</p><h2 class="title">흐름 한눈에 보기</h2></div>
     <div class="row f1" style="align-items:center;gap:56px">
       <div class="col f2" style="gap:24px" data-step="1"><p class="body">핵심 논리 설명</p><p class="fact" data-src="F01">출처: 기준값</p></div>
       <div class="card card--quiet f3" data-step="2"><svg class="dg" role="img" aria-label="주제 도식" viewBox="0 0 880 480">…</svg></div>
     </div>
     <div class="ppt-foot"><span>과정명</span><span>출처·기준일</span></div>
     <aside class="notes">…</aside>
   </section>
   ```
3. **상단 핵심 수치 + 하단 대비/근거**: 숫자 1~3개를 `font-variant-numeric:tabular-nums` 큰 타이포로 세우고 아래에 짧은 해석·행동 기준 배치.
4. **다크 강조 선언(`.slide.dark.center`)**: 파트 전환·핵심 선언 1~2장에만 배치해 전체 순백 PPT 리듬에 호흡을 준다.

## 배치·글자

| 클래스 | 뜻 |
|---|---|
| `row` / `col` | 가로 flex(간격 32) / 세로 flex |
| `f1` `f2` `f3` | flex 비율 1·2·3 (예: 모형 `f3` + 설명 `f2`) |
| `card` | 카드(종이 바탕, 테두리, 둥근 모서리, 안쪽 40). `card h3` 44px |
| `body` 32px · `small` 28px · `label` 28px 굵은 주황 글 | 설명 글 |
| `ul.list` | 32px 목록(항목 3~5개) |
| `num` | 96px 주황 큰 번호 |
| `ico` | 56px 주황 아이콘 상자 |
| `pill` | 어두운 알약(마무리 요약) |
| `bar` | 160×12 주황 막대(마무리 위 장식) |
| `en` | 영어 용어를 작게: `손익계산서 <span class="en">Income Statement</span>` |
| `ex` | 회색 바탕 예문 상자(“…” 말하는 예) |
| `flow` + `arrow` | 가로 흐름 줄 + 주황 삼각 화살 |
| `callout` | 밝은 틴트 바탕 + 좌측 4px 액센트 바의 PPT 정리 띠(`<b>` 앞부분은 `--accent-text`, 다크 슬라이드에서는 반투명 명도 자동 반전). 마지막 단계에 |
| `ppt-cols` | 테두리·그림자 카드 대신 얇은 세로 헤어라인으로 구획하는 정통 PPT 무테두리 다단 컨테이너 |
| `ppt-foot` | 슬라이드 하단 얇은 가로선 + 좌우 꼬리말·출처·페이지 안내 띠 |
| `fact` | 파란 출처 칩: `<p class="fact" data-src="F03">고용노동부 보도자료(2025): 2시간마다 20분</p>` (여러 개 `data-src="F03,F04"`) |
| `qtag` | 파란 `퀴즈 N` 꼬리표(눈썹 자리) |
| `mk` | 주황 번호 원(40px). 모형 위 표시 ↔ `legend` 설명 |
| `legend` > `li` > `mk` + `h4` + `p` | 번호 설명 목록 |
| `hl` | 주황 테두리 강조(모형 안 요소) |
| `dash-flow` | 설명 흐름의 정적 점선. 셸이 필요한 순간에만 선/입자를 재생합니다(`<path class="dash-flow" stroke="var(--accent)" …/>`) |
| `todo` > `h4` + `p` + `tbox` | 누르면 체크되는 실천 항목(체크 칸은 오른쪽) |

## `.pt-*` 계열 부품

계열 덱(`deck.json` `"family"`)에서 쓰는 공용 부품. 역할·레시피 토큰만 소비하므로 같은 마크업이 계열마다 다른 표정으로 그려진다 — 기본 정의는 classic 표정, `[data-family]` 블록이 변형(실물: `examples/family-studio/`). 위의 `card`·`pill`·`win` 같은 기존 계약 클래스를 대체하지 않는다 — 이름이 다르며 계열 덱은 `.pt-*` 쪽이 자연스럽다.

| 클래스 | 뜻 | studio 변형 |
|---|---|---|
| `.pt-card` | 면 카드(안쪽 36/40, flex 열) | 흰 r20·soft shadow·테두리 없음 |
| `.pt-pill` | 알약 칩(점+짧은 라벨) | tint 바탕+색 글자+왼쪽 점. 색 변형 `.p-o`(주황)·`.p-g`(초록)·`.p-r`(빨강)·`.p-v`(보라)·`.p-y`(노랑)·`.p-solid`(파랑 면) |
| `.pt-tile` | 88px 아이콘 타일 | r18 tint 바탕+색 선. 색 변형 `.t-o`·`.t-g`·`.t-r`·`.t-v`·`.t-y` |
| `.pt-win` > `.pt-win-bar` + 내용 | 창 틀 | r22·흰 상단바 48px·교통등 점 3. `.pt-win-bar` 안 `.pt-dots`(`<i>`3)·`.pt-wt`(창 제목) |
| `.pt-fig` | 그림+캡션 묶음(`.pt-cap`) | — |
| `.pt-node` > `.pt-nn` + `.pt-nd` | 도식 노드(이름+설명) | r16·2px 색 테두리·tint/흰 면. `--node-c`·`--node-bg`·`--node-tc` 로 색 지정 |
| `.pt-note` | 요점 띠(tint 면 한 줄) | r14·`--note-bg`로 tint 지정. `.n-w` = 흰 면+그림자 |
| `.pt-waterfall` | 누적 폭포 막대 묶음 | 색막대+soft shadow(배치는 덱 전용 CSS) |
| `.pt-table` | 표(제목줄 먹선·행 헤어라인) | — |
| `.pt-quiz` > `.pt-qb` + 보기 | 보기 카드 | `.pt-quiz.ok` 초록 3px 테두리. `.pt-qb` A·B 원 배지(`--qb-bg`/`--qb-fg`) |
| `.pt-check` > `.pt-box` + 내용 | 체크리스트 행 | `.done` 체크 칸 파랑 채움+✓ |
| `.pt-flow` + `.pt-arrow` | 가로 흐름 + 삼각 화살 | — |
| `.pt-badge` | 라벨 배지 | 알약형·`--badge-bg` 로 색 지정 |

### vivid 변형 (실물: `examples/family-vivid/`)

| 클래스 | vivid 표정 |
|---|---|
| `.pt-card` | 흰 r16·6px 상단 밴드(`--card-band` 로 색 지정)·soft shadow — 규칙 추가 없이 토큰만 |
| `.pt-pill` | tint 바탕+색 글자+왼쪽 점. `.p-b` 추가. 어두운 면은 유리 면 |
| `.pt-tile` | r20 tint 바탕+색 선 |
| `.pt-win` | 남색 상단바+교통등·r18·soft shadow |
| `.pt-medal` | d96 tint 원+선 아이콘. `.m-ring` = 흰 면+색 링(흐름 장 큰 메달), `.m-o/g/r/v` 색 변형 |
| `.pt-numring` | d72 파랑 채움 원+흰 번호 |
| `.pt-fig`/`.pt-node`/`.pt-waterfall` | 부드러운 파랑 글로우 |
| `.pt-note` | 남색 면(`#0E1A33`)+크림 글자 |
| `.pt-table` | 남색 헤드·밴딩 행·r16 카드 면. 어두운 면 변형 함께 정의 |
| `.pt-quiz` | 밴딩 카드+`.pt-qb` d96 색면 A·B 배지 |
| `.pt-check` | 카드 면+r12 파랑 네모, `.done` 파랑 채움 |
| `.pt-arrow` | 3px 점선 커넥터+삼각 끝 |
| `.pt-badge` | 알약형 |

### drawing 변형 (실물: `examples/family-drawing/`)

| 클래스 | drawing 표정 |
|---|---|
| `.pt-card` | 무채움 헤어라인 상자(격자 비침)·각진 모서리 |
| `.pt-pill` | 무채움 추적 라벨(자간 .14em) — 점·배경 없음 |
| `.pt-numring` | d28 흰 채움+먹 선 번호 원 |
| `.pt-fig` | 헤어라인 틀 안 64px+8px 도면 격자 |
| `.pt-table` | BOM 표 — 헤어라인 틀+제목줄 2px 먹선 |
| `.pt-quiz` | 선 패널+`.pt-qb` d72 명조 알파벳 원, `.ok` 버밀리언 2px 테두리 |
| `.pt-check` | 2px 네모, `.done` 버밀리언 ✓(채움 없음) |
| `.pt-note` | 헤어라인 주석 상자 |
| `.pt-arrow` | 가는 먹 화살 |
| `.pt-dim` > `.pt-dim-t` | 치수선(양 끝 눈금+가운데 빈틈 숫자) — 전용 |
| `.pt-callout` > `.pt-co-h` + `.pt-co-b` | 주석 상자(추적 머리+명조 본문) — 전용 |
| `.pt-hangnum` | 마진에 매다는 명조 항 번호 — 전용 |
| `.pt-stamp` | 기울인 원형 도장(`.sq` = 네모) — 전용 |
| `.pt-titleblock` > `.pt-tb-k` + `.pt-tb-v` | 도면 표시란(칸 나눈 표제란) — 전용 |
| `.pt-path` > `.pt-wp`(`.on`) | 곡선 경로 경유지 점 — 전용 |

drawing 제목·대형 글줄은 `--font-title`(Gowun Batang) 명조 400 — 계열 덱 빌드가 글꼴을 싣고, 본문·숫자는 계속 Pretendard 다. 도면 격자는 `.slide.g8`(밝은 면 opt-in)·`.slide.dark`(먹 전판+흰 격자 자동)가 칠한다.

- 점 격자·tint 등 무대 표정은 families.css 가 `.slide` 에 직접 입힌다 — 조각이 배경을 그리지 않는다. 장마다 다른 무대(선언 파랑면 등)는 덱 전용 CSS로 그 장의 배경을 덮는다(`[data-family] .slide.<클래스>` — `[data-family] .slide` 보다 높은 특이도 필요).
- `--gr-*` 원색은 그래픽 면 채움 전용이다 — 글자·테두리에는 `*-text`/`--danger` 등 대비 확보 역할을 쓴다. 24px 미만 보조 문구는 `--soft2`.

## 모형 창 `.win`

모든 모형은 창 틀 안에 넣는다. 안쪽 글은 20~26px.

```html
<div class="win f3">
  <div class="win-bar"><i></i><i></i><i></i><span class="wt">창 제목</span></div>
  <div class="win-body"> …아래 변형 중 하나… </div>
</div>
```

| 변형 | 마크업 |
|---|---|
| 채팅 | `<div class="main"><div class="msgs"><div class="u">요청</div><div class="a"><span class="av">AI</span><div class="at"><p>답</p></div></div></div><div class="input"><span class="ph">안내</span><span class="model">선택</span><span class="send">↑</span></div></div>` (왼쪽 메뉴 `side`, 첨부 `filechip`, 폴더 `folder`) |
| 문서 | `<div class="doc"><p class="doc-title">작업중지 안내</p><div class="doc-meta"><span>문서번호 …</span><span>2026. 7. 1</span></div><p>본문</p><p><span class="hl-line">강조 줄</span></p><p class="bad-line">틀린 줄(취소선)</p><div class="doc-sign"><span>현장소장</span><span class="stamp">승인</span></div></div>` |
| 표 | `<div class="xl-wrap"><div class="xl-formula"><b>fx</b><span>=SUM(C2:C5)</span></div><table class="xl"><thead><tr><th></th><th>A</th>…</tr></thead><tbody><tr class="hd"><th>1</th><td>열 이름</td>…</tr><tr><th>2</th><td>값</td><td class="n">12</td><td class="hot">강조</td><td class="bad">오류</td></tr></tbody></table></div>` |
| 입력 양식 | `<div class="fm"><div class="fm-row"><label>칸 이름</label><span class="fm-in">값</span></div><div class="fm-row"><label>…</label><span class="fm-in ph">비어 있음</span></div><div class="fm-check"><span class="cb on"></span>확인 항목</div><div class="fm-btns"><span class="btn">취소</span><span class="btn primary">제출</span></div></div>` (`fm-in hot` 강조, `btn go` 주황) |
| 메일 | `<div class="mail"><div class="mail-h"><p class="subj">제목</p><p><b>보낸 사람</b>…</p><p><b>받는 사람</b>…</p></div><div class="mail-b"><p>본문</p></div></div>` |
| 단체방 | `<div class="msgr"><div class="mg"><span class="who">반장</span><p>메시지</p></div><div class="mg me"><p>내 답장</p><span class="tm">14:05</span></div></div>` |

- 모형 안 글이 넘치면 검사기가 "잘린 글자" ERROR 를 낸다. 줄 수를 줄이거나 글을 짧게 쓴다.
- 모형 안 이름·숫자는 가상 값. 근거 있는 사실처럼 보이면 "예시"라고 밝힌다.

### 창 프레임 `.win-frame` — 조각 55

창 제목바가 있는 감싸기 상자. `.win`(브라우저 주소창 모형)과 다르게 **개념적 애플리케이션 창** — 안에 도식·표·코드·카드 무엇이든 감싼다. screen-cite(32)가 사용자 제공 실물 이미지 전용이라면 `.win-frame`은 화면 느낌을 주는 래퍼다(이미지 규칙·캡션 규율 없음).

| 클래스 | 용도 |
| --- | --- |
| `.win-frame` | 창 래퍼 — `--paper` 면·`--line` 테두리·큰 반경, 헤더 바 분리 |
| `.win-frame>.wf-bar` | 상단 제목바 — 점 3 + 창 제목 + 꼬리표 한 줄 |
| `.wf-dots` | 점 3 묶음(장식, `<i>` 3개) |
| `.wf-title` | 창 제목 — 감싼 내용과 일치시킨다 |
| `.wf-tag` | 오른쪽 꼬리표 — 상태·도구명 같은 작은 라벨 |
| `.win-frame>.wf-body` | 본문 구역 — 감싼 콘텐츠(`svg.dg`·카드·표·코드) |
| `.win-frame>.wf-foot` | 하단 요점 줄 — 1~2줄, `data-step` 공개 대상 |
| `.win-frame[data-tone]` | 창 강조색 — 제목바·테두리가 `--tone-N` 으로 물든다(파트 톤 계통과 같은 1~7) |

### 텍스트 인용 `.sc-quote` — 조각 32 `quote-text`

screen-cite 의 텍스트 인용 모드. 실물 이미지 대신 문서·코드의 원문 발췌를 인용 판에 담는다. 캡션 3요소(`.sc-src[data-src]`·`.sc-date`·`.sc-gist`) 규율은 화면 인용과 같다.

| 클래스 | 용도 |
| --- | --- |
| `.sc-quote` | 원문 인용 판 — 발췌문 그대로(다듬기·요약 금지), `<img>` 와 같은 figure 안 공존 금지, 빈 값 금지(검사 ERROR) |
| `.sc-tag` | 인용 판 위 모노스페이스 꼬리표 — `원문 표현: "…"` 형식, 비어 있으면 ERROR |

### 파트 톤 (`--tone-1..7` · `data-tone` · `data-part-tone`)

7색 파트 구분 팔레트(`tokens.css` `--tone-1`~`--tone-7`). part-divider(38) 장에 `data-tone="1..7"` 을 달면 그 장 강조 요소가 톤 색으로 물들고, 빌드가 같은 톤을 `data-part-tone` 으로 기록해 다음 파트 구분지 전까지 후속 본문 장에 전파한다. 소비처는 세 곳으로 한정한다: 파트 구분지 강조 · 본문 장 `.eyebrow::before` 막대 · agenda 항목 색. 톤이 없는 파트 구분지를 만나면 전파가 끊기고, 어느 장에도 톤이 없으면 원래 색 그대로다. 직접 `data-part-tone` 을 쓴 장은 전파 값을 덮어쓴다.

## 단계 속성

| 속성 | 동작 | 예 |
|---|---|---|
| `data-step="2"` | 2단계부터 보임(나타날 때 튀어나옴) | `<div class="card" data-step="2">` |
| `data-add="1"` | 1단계부터 보이고 1단계에서 주황 형광 | `<span class="add" data-add="1">, 그늘에서</span>` |
| `data-only="3"` | 3단계에서만 보임 | `<span data-only="0">?</span><span data-only="3">정답</span>` |
| `data-lit="2"` | 2단계부터 `.lit` (정답·강조 칸) | `<div class="opt right" data-lit="2">` |
| `data-until="1"` | 1단계까지만 보임 | `<span class="fm-in ph" data-until="1">` |

- 값은 0 이상의 정수. 슬라이드의 단계 수 = 가장 큰 값.
- `.lit` 에 모양이 바뀌는 것은 정해져 있다: `opt.right`(파란 정답 칸)·`opt.wrong`(흐려짐), `pb`(요청 틀 칩), `tp`(입력 줄), `pi`(계획 체크), `seg`(SVG 칸), `cand.top`(1위 막대). `card`·`win` 에 `data-lit` 를 붙여도 아무 변화가 없다. 카드 강조는 `data-step` 으로 나타나게 한다.
- 말풍선 `.a`는 내용이 읽히는 최종 상태로 작성합니다. 설명 장면의 등장은 공통 모션 엔진이 담당하며 별도 대기/생각 중 루프를 넣지 않습니다.
- 엔진: `window.deckGo(i, step)`, `window.deckInfo()`. 주소 `#5` 로 5번 슬라이드 바로 열기.

## 확인 문제 `.chk` (아키타입 check)

- **chk × data-step 혼용**(2026-11-14 실사용 함정): data-step 없는 chk는 0단계부터 보인다 — 같은 장에 data-step 블록이 있으면 chk에 더 늦은 단계를 부여해 등장 순서=읽기 순서를 지킨다.

```html
<div class="chk" data-review="heat-index">
  <p class="chk-q"><span class="chk-n">1</span>체감온도 31℃면 어느 단계인가요?</p>
  <div class="chk-opts">
    <button class="chk-o">주의 단계입니다</button><button class="chk-o" data-ok>경고 단계입니다</button>
  </div>
  <p class="chk-why">체감온도 31℃부터는 폭염특보 기준 경고 단계입니다. 33℃부터 위험 단계입니다.</p>
</div>
```

- `chk` 상자 / `chk-q` 질문(번호는 `chk-n`) / `chk-o` 보기 단추(정답에만 `data-ok`) / `chk-why` 해설.
- 단추는 셸 스크립트가 받는다: 누르면 정답·고른 답 표시, 해설 공개, `chk-go`(다시 보기)·`chk-again`(다시 풀기) 단추가 생긴다. 조각에 단추 동작을 넣지 않는다.
- `data-review` ↔ 대상 장의 `data-key` 가 같아야 "○장 다시 보기"가 나온다. 열쇠는 짧은 영문(예: `heat-index`).

## 자습 레이어 (셸이 만드는 것 — 원고에 쓰지 않는다)

S(자습 모드)·P(인쇄: 한 장 요약·발표 대본)·G(용어집)는 셸 스크립트가 슬라이드 마크업(`aside.notes`, closing/rules-dark 장, `.chk`)과 deck.json 선택 키에서 자동으로 만든다. 이 클래스들(`st-…`, `chk-fb` 등)을 조각에 직접 쓰지 않는다.

## 아이콘

`<svg class="ico" aria-hidden="true"><use href="#i-hardhat"/></svg>` — 목록은 `references/icons.md`.

SVG 도식의 화살표 머리는 아이콘 묶음에 들어 있는 표식을 쓴다: `<path d="…" marker-end="url(#ah)"/>`. `ah` 주황 · `ahb` 파랑 · `ahg` 회색 · `ahk` 먹색. 양쪽 화살은 `marker-start` 도 같은 id 를 쓴다(자동으로 뒤집힌다).

색·기하·글꼴은 [DESIGN_TOKENS.md](DESIGN_TOKENS.md), 문장과 크기는 `expression.md`가 기준입니다.

## 공통 설명 도식

legacy와 팩 모두 `assets/css/visual-motion.css`의 아래 공통 어휘를 사용할 수 있습니다. `components.css`의 기존 클래스와 같은 토큰을 쓰지만 팩에 legacy 전체 CSS를 섞지는 않습니다.

| 종류 | 구조 | 뜻 |
|---|---|---|
| 흐름 | `.ed-diagram.ed-flow > .ed-node + svg.ed-connector` | 입력→처리→결과 |
| 계층 | `.ed-diagram.ed-tree > .ed-root + .ed-node` | 상위와 하위 |
| 관계 | `.ed-diagram.ed-hub > .ed-node + .ed-center + .ed-node` | 중심과 연결 대상 |
| 비교 | `.ed-diagram.ed-compare > .ed-node` 두 개 | 같은 기준의 전/후·A/B |
| 지도 | `.ed-diagram.ed-map > .ed-node` | 점 격자 안 개념 위치 |
| 장면 | `.ed-diagram.ed-scene > header + .ed-message + .ed-message.ed-reply` | 문서·채팅·화면 모형 |

선은 인라인 SVG `path`로 그립니다. `.ed-pipe`를 붙이면 mechanism에서 흐름 입자 대상이 됩니다. SVG에 한 문장 `aria-label`을 붙이고 노드에는 실제 개념 이름을 씁니다. 꺾은선·격자가 통계처럼 오해되지 않게 수치가 아닌 관계임을 밝힙니다. 도식에 CSS 애니메이션을 직접 넣지 않습니다. `.ed-icon-color`는 소량의 임팩트 아이콘용이며 설명 도식을 대체하지 않습니다.

### SVG 도형·글자 클래스(k-*)

직접 그리는 개념 도식(맞춤 SVG 일러스트)의 공통 채움·선·글자 클래스입니다. `visual-motion.css`에 있어 legacy와 팩 덱 모두 씁니다. 색은 의미 토큰(`--accent`, `--blue`, `--ink` 등)만 쓰며 고정 색을 넣지 않습니다.

| 클래스 | 뜻 |
|---|---|
| `k-frame` | 점선 밝은 틀(큰 개념 상자·묶음 외곽) |
| `k-blue` | 파랑 연면+파랑 선(개념 원·면) |
| `k-orange` | 주황 연면+주황 선(강조 개념 면) |
| `k-paper` | 종이 면+연한 선(도식 안 카드) |
| `k-gray` | 회색 면+연한 선(비활성·배경 면) |
| `k-solid-o` / `k-solid-b` / `k-solid-n` | 꽉 찬 주황·파랑·먹색 면(번호 원·강조 블록) |
| `k-ln-o` / `k-ln-b` | 굵기 5 주황·파랑 흐름 선(둥근 끝·이음) |
| `k-ln-n` | 굵기 4 먹색 선(구조·외곽선) |
| `k-ln-g` | 굵기 3 회색 점선(보조·예정 경로) |
| `k-t-hero` | 도식 안 48px 굵은 큰 글자 |
| `k-t-tag` | 도식 안 22px 보조 라벨(회색) |
| `k-t-w` | 어두운 면 위 종이색 글자 |
| `k-t-o` / `k-t-b` | 주황·파랑 강조 글자 |
| `k-ds` | 다크 슬라이드 "바탕 위" 글자 표식 — `class="k-t-tag k-ds"` 처럼 색 클래스와 겹쳐 단다. 다크에서 light·muted·accent-light 로 적응. 밝은 도형 위 글자에는 달지 않는다 |
| `k-note` | 점선 표기 칩 — `<p class="k-note">가상 예시</p>` · `개념도 · 측정값 아님`(사실 칩 `.fact`와 구분) |

도식 화살촉은 아이콘 묶음의 표식을 씁니다: `marker-end="url(#ah-o)"`(주황) · `url(#ah-b)`(파랑) · `url(#ah-n)`(먹색). 기존 `ah`(주황) · `ahb`(파랑) · `ahg`(회색) · `ahk`(먹색)도 그대로 씁니다. 흐름선은 `class="dash-flow k-ln-o"` 처럼 겹쳐 씁니다.

### 미니 흐름 (v-*)

카드·본문 안 한 줄/한 줄기의 "A → B → C" 인라인 흐름 어휘입니다. `.fig-slot`보다 작은 **카드 단위** 층이며, 도식 문법(`svg.dg`·k-*·t-*)과 달리 **SVG가 아니라 HTML 인라인**입니다 — 화면 한 조각을 그리는 게 아니라 문장 속의 순서·인과·모음을 표기할 때 씁니다. 관계·지형·공간이 필요하면 도식으로 그리고, 단어 몇 개의 흐름만 보이면 미니 흐름을 씁니다.

| 클래스 | 뜻 |
|---|---|
| `.vflow` | 가로 한 줄 흐름 — `.vnode`와 `.varr` 연결 글리프(→ · + · ×)를 순서대로 나열 |
| `.vflow.col` | 세로 흐름 묶음 — `.varr`가 자동으로 아래를 향한다 |
| `.vnode` | 알약 노드 — `--paper` 면 · `--line` 테두리 · 24px 굵은 글자 |
| `.vnode.is-on` | 강조 노드 — accent 면(정적 강조이며 애니메이션이 아니다) |
| `.vnode.is-off` | 취소·지난 노드 — 점선 테두리+취소선(다크 장에서는 투명 면+연회색) |
| `.varr` | 연결 글리프 — 화살표·더하기·곱하기 문자를 accent 색으로 |
| `.vpills` | 알약 나열 — 화살표 없이 항목만 늘어놓는다 |

독자 등장 모션은 없습니다. 장 계열 시그니처·`data-step`을 따라 드러납니다. 노드 글자는 20px 미만 금지 규칙을 따릅니다(기본 24px · `.vpills` 안 22px). 색은 토큰만 씁니다. 미니 흐름 보유 장은 텍스트 나열 계산에서 시각으로 센다(`.fig-slot`과 같은 취급 — layouts.md '그림 자리와 텍스트 나열'). 시연: `06-traits-grid(flow)` · `26-rules-dark(flow)` · `38-part-divider(progress-map)`.

### 사분면 (q-*) — 계열 39 전용

두 축이 만드는 2×2 배치 어휘입니다(39-quadrant). 축 라벨 2개가 계약입니다(check_deck WARN).

| 클래스 | 용도 |
|---|---|
| `.quad` | 축 라벨+본체를 담는 그리드 — `.qax-x`(위)·`.qax-y`(왼쪽, 세로쓰기)+본체 |
| `.qgrid>.qcell` | 네 영역 카드 — 제목·항목 칩(`.vnode` 재사용)·한 줄 설명 |
| `.qplot` | 십자 축선이 있는 상대 좌표 판 — 안에 절대 위치 요소를 둔다 |
| `.qp` | 좌표 칩 — `.vnode`와 함께 쓰고 `left·top %`로 위치(중심 정렬은 CSS translate — 모션 무간섭) |
| `.qbub` | 거품 — 위치+크기(세 번째 변수)를 인라인으로, 색은 토큰 |

독자 모션 없음 — 장 시그니처(grid-wave)·`data-step`을 따릅니다. 다크 장 지원(면·글자는 토큰).

### 플래시카드 (.fc*) — 계열 40 전용

앞면/뒷면 학습 카드 어휘입니다(40-flashcards). 카드는 `<button class="fc">` — 클릭·Enter·Space로 `.on` 토글 뒤집기(motion.js 위임 핸들러, 시그니처 아님).

| 클래스 | 용도 |
|---|---|
| `.fcards` | 카드 그리드 — 칸 수는 `grid-template-*` 인라인으로 |
| `.fc` | 카드(버튼) — `.fc-front`+`.fc-back` 두 면 짝이 계약(WARN) |
| `.fc-in` | 뒤집히는 속통 — preserve-3d 전환 |
| `.fc-front` / `.fc-back` | 앞면(--paper 면) / 뒷면(--accent-soft 면·다크는 --light) |
| `.fc-no` | 모서리 번호 · `.fc.cut` 파선 재단선 · `.fc.open` 상시 전개(오려 쓰는 판) |

정적 완결: 인쇄·자습(S)·정지·접촉판(?sheet)에서 앞·뒷면이 나란히 펼쳐집니다 — 화면에서만 보이는 면을 두지 않습니다. 카드 3장 이상 권장(check_deck WARN). 시연: `40-flashcards` 5변형.

### 운영 지표 (o-*) — 계열 41 전용

수치 장면의 값 단위 어휘입니다(41-ops-report). 전부 svg.dg 안의 `<g>` 그룹 표식이며, 각 그룹(또는 HTML 큰 수 `.ov`)에 `data-src="Fxx"` 사실 id 가 계약입니다 — 없거나 형식이 다르면 check_deck ERROR.

| 클래스 | 용도 |
|---|---|
| `.ofr` | 깔때기 단계(`data-val="실수"`를 두면 위→아래 감소를 검사 — 비감소 WARN) |
| `.oab` | 에이징 버킷(기간 구간+건수+개념 점 격자) — 버킷 ≥3 |
| `.ors` | 대량 비율의 통과 경로 단계 — ≥3 |
| `.ocm` | 한 달 달력 묶음 — 안에 일 칸 `.ocd` 28~31개(`.on` 활동·`.st` 연속) |
| `.ome` | 중앙값/평균 이중 패널의 한 패널 |
| `.odi` | 주체별 분산 원(면적 = 건수 비례) — ≥3 |
| `.oi` | 시그니처(metric-rally) 발화 대상 — 움직이는 지표 덩어리에 단다 |
| `.ov` | HTML 큰 수 — `data-src` 필수(`<b class="ov" data-src="F01">`) |

달력 칸·점 격자는 개념 표현이며, "실제 비례가 아님" 표기를 화면에 둡니다. 시연: `41-ops-report` 6변형.

### 워크플로 도식 (시그니처 마커) — 계열 42~52 전용

워크플로 11계열 전부 `svg.dg` + `k-*`/`t-*`/`ah-*` 공용 어휘로만 그립니다(전용 도형 클래스 없음). 아래 마커 클래스는 계열 시그니처가 움직일 대상(`<g>` 그룹·셀 rect)에 다는 표식이며, 시각 효과가 아니라 모션 엔진 대상 선택자입니다 — 지우면 시그니처가 발화하지 않습니다.

| 클래스 | 계열(시그니처) | 다는 곳 |
|---|---|---|
| `.sk` | 42 sankey-flow (stream-converge) | 밴드·노드 단계 그룹 |
| `.dt` | 43 decision-tree (branch-verdict) | 마름모·분기선·판정 단계 그룹 |
| `.kb` | 44 kanban-board (card-drift) | 카드 그룹 |
| `.vg` | 45 version-graph (merge-trace) | 커밋·갈래·병합 단계 그룹 |
| `.ef` | 46 event-fanout (pulse-fanout) | 중심·스포크·외곽 단계 그룹 |
| `.rt` | 47 route-tour (waypoint-crawl) | 경로·정거장 단계 그룹 |
| `.wf` | 48 waterfall (cascade-ledge) | 막대 단계 그룹(합계 텍스트에 `data-count`) |
| `.ms` | 49 mesh-network (hop-relay) | 노드·연결·우회 단계 그룹 |
| `.hm` | 50 heatmap-grid (grid-flare) | 격자 셀 rect(범례 견본에는 달지 않는다) |
| `.sl` | 51 swimlane (lane-slide) | 작업 카드·인계 단계 그룹 |
| `.cy` | 52 cycle-ring (ring-circuit) | 고리 조각·안내 단계 그룹 |

흐름선·전파선·인계 화살표는 `dash-flow`(공용 표식 — 엔진 입자가 지나가는 경로)에 덱 선 클래스와 화살촉을 단다. 다크 슬라이드 바탕 위 글자는 `k-ds` 표식(운영 지표 절과 같은 계약).

## 접근성·장식

- 장식 요소(배경 원, 뒤에 깔린 카드, 점 연결망)는 `aria-hidden="true"`.
- 도식 SVG 에는 `aria-label="한 문장 설명"`.
- 글자 20px 미만 금지. 작은 주황 글은 `var(--accent-text)`.

## 덱 전용 스타일

- 덱 폴더 `src/*.css` 는 조립 때 맨 뒤에 붙는다. 회사 색은 `:root{--accent:…;--accent-text:…}` 처럼 토큰만 덮어쓴다.
- 한 장에만 필요한 조정은 그 요소의 `style="…"` 로 한다. 셸의 핵심 클래스(slide head eyebrow title card callout fact win mk notes step-hide gone pop lit new)는 다시 정의하지 않는다.

## 채점 크레파스 모션 (`data-crayon`)

기존 저작 속성은 유지하며 렌더링은 공통 모션 엔진이 맡습니다. 클래스·속성만 쓰며 조각에 스크립트를 넣지 않습니다. 표시는 표시 대상마다 `.ed-mark` 래퍼 안에 만든 캔버스가 그립니다 — 입자 알갱이·필압 프로파일·손속 이징은 `dev/crayon-reference.html`의 승인된 기법을 공통 엔진으로 옮긴 것입니다.

| 표시 | 값 | 기본색 | 모양 |
|---|---|---|---|
| 채점 동그라미 | `data-crayon="circle"` | 빨강 | 요소를 한 바퀴 휘감아 돈다(마지막 꼬리가 휙 빠진다) |
| 체크 | `data-crayon="check"` | 파랑 | 짧은 내리획 뒤 위로 뻗는 꺾인 확인 선 |
| 밑줄 | `data-crayon="underline"` | 빨강 | 문구 아래 곡선 |
| 강조 | `data-crayon="highlight"` | 강조색 | 문구 가운데를 가로지르는 형광 밴드(두 번 칠한다) |

- 색 바꾸기: `data-crayon-color="red|yellow|blue"` (red→--danger, blue→--blue, yellow→--accent). 예: `<span data-crayon="underline" data-crayon-color="blue">핵심 문구</span>`
- 자동 채점(직접 붙이지 않는다): 확인 문제(check)에서 정답 단추가 공개되면 빨간 동그라미, quiz-ab 에서 정답 칸(`.opt.right`)이 단계로 켜지면 빨간 동그라미가 저절로 그려진다.
- 끄기: 슬라이드에 `data-crayon="off"` 를 붙이면 그 장은 자동·수동 표시가 모두 꺼진다. “다시 풀기”를 누르면 동그라미도 지워진다.
- 그려지는 시점: 장·단계 공개 때 경로를 따라 그립니다. 획마다 고정 시간(동그라미 750ms·체크 560ms·밑줄 600ms·강조 900ms)과 손속 이징을 씁니다. 이미 본 단계로 되돌아가면 다시 재생하지 않고 완성된 표시를 즉시 보입니다.
- reduced-motion·인쇄·자습에서는 완성된 획을 캔버스에 즉시 그립니다. 정답 글자는 별도로 유지합니다. 상세 계약은 [MOTION_LIBRARY.md](MOTION_LIBRARY.md)를 따릅니다.
- 권장 사용처: quiz·check 정답 공개(자동), worked-example·statement 의 핵심 문구 밑줄·형광펜. **남용 금지 — 슬라이드당 1~2개** (한 장에 4개 이상은 채점이 아니라 낙서다. 자동 채점 표시는 이 한도 밖). 밝은 바탕에만 자연스럽다(어두운 장 캔버스·rules-dark 는 피한다).
- 형광 강조는 `data-fx="mark"` (셸 덮개) 와 `data-crayon="highlight"` (캔버스 낙서) 두 가지다 — 다른 그림이므로 한 요소에 함께 쓰지 않는다(check_deck WARN). 효과 쪽 규칙은 아래 "강조 효과" 절과 [MOTION_LIBRARY.md](MOTION_LIBRARY.md) 에 있다.

## 강조 효과 (`data-fx`)

요소에 `data-fx="<이름>"` 을 하나 붙이면 셸이 보이게 되는 순간 한 번 재생한다. 이름 17종·속성·발화 규칙·사용 원칙은 [MOTION_LIBRARY.md](MOTION_LIBRARY.md) 의 "강조 효과 data-fx" 절을 따른다. 조각 예는 `assets/snippets/patterns/fx.html`.

| 클래스 | 모양 | 짝짓는 효과 |
|---|---|---|
| `.stamp` · `.stamp.ok` · `.stamp.no` | 판정 도장 원(지름 76px, -12도 기울임). `.ok` 초록(--success), `.no` 빨강(--danger) | `data-fx="stamp"` |
| `.kbd` | 키보드 키 모양(테두리 2px + 아래 5px 두껍게) | `data-fx="press"` |

- 덮개(`.ed-fx-strike`·`.ed-fx-mark`)와 글자 조각(`.ed-fx-ch`)은 엔진이 재생 때 만드는 것이라 조각에 직접 쓰지 않는다.
- `.stamp`·`.kbd`·부품 스타일은 공통 CSS 라 팩·시리즈 덱에서도 같은 모양으로 보인다.

## 가르치는 부품

부품 조각은 `assets/snippets/patterns/*.html` 에 있다. 슬라이드(아키타입 변형)가 아니라 호스트 아키타입 본문 안에 붙여 넣는 부분이다. 부품 안의 클릭·키 입력은 장 진행을 넘기지 않는다(복사·탭·핀을 눌러도 다음 장으로 가지 않는다).

| 부품 | 구조 | 동작 |
|---|---|---|
| `.code` | `.code > .code-head`(`span` 이름표 + `button.code-copy`) + `pre` | 복사 단추가 명령을 클립보드에 옮긴다. `pre` 안의 `.p`(프롬프트)·`.out`(출력)·`.c`(주석) span 은 복사에서 빠진다 — 명령만 복사된다. `.ph` 는 바꿔 넣을 자리 표시. 단추는 1.5초 "복사됨". `pre` 는 들여쓰지 않는다 |
| `.tabs` | `.tabs > .tab-bar > button` ↔ `.tab-pane` 1:1 | 첫 탭이 기본. 클릭·←/→·Home/End 로 전환하고 role·aria 는 셸이 채운다. 인쇄·자습·움직임 줄이기(정적 모드)에서는 모든 패널이 탭 이름(`.tab-pane-label`)과 함께 펼쳐 보인다 |
| `.faq` | `.faq > details > summary`(질문) + `p`(답) | 네이티브 details 토글. 정적 모드에서는 전부 펼쳐진다. 첫 항목을 미리 열어 두려면 `<details open>` |
| `.pin-shot` + `.pin-list` | `.pin-shot > .pin-frame > img` + `button.pin[data-k]`(left·top 은 이미지 기준 %) ↔ 같은 장 `.pin-list li[data-k]` | 같은 `data-k` 짝이 마우스·포커스·클릭 때 함께 `.on` 이 된다. 핀에 `data-step` 을 붙이면 그 단계에 나타난다. 이미지는 사용자 제공 base64 `data:` URI 만 — 없거나 외부 주소면 check_deck ERROR |
| `figure.ko-cover` | `.ko-cover > .ko-cover-img` + `.ko-cover-canvas`(+ `data-cover` 약칭 JSON `{"preset":"…","keepLines":0\|1}`, 전면 배경은 `ko-cover-bleed`) | 생성형 제도 표지(표지 아키텍트). 엔진이 장 노출 시 소재를 실측해 제도 드로잉→실물 리빌을 순환 재생한다(자가 기동 — data-fx 불필요). 인쇄·자습·시트·발표자·무JS·엔진 실패에서는 캔버스가 접히고 소재 이미지로 완결. 팔레트 8종·계약은 layouts.md "표지 그림 자리", 시연 `examples/cover-art-demo/` |
| `.go` | `button.go[data-go="N"][data-tab="M"]` | N번 장으로 가서 M번 탭을 열어 준다 |

- 핀 짝은 같은 장 안에서 맞춘다. 그림·목록 배치 자체는 호스트 아키타입이 정한다.

## 상호작용 위젯 (아키타입 33~36)

부품과 달리 이 조각들은 장 하나가 통째로 하나의 아키타입이다(`assets/snippets/33~36`). 전부 채점 없는 도구다 — 인쇄·자습·움직임 줄이기(정적 모드)에서는 내용이 전부 펼쳐져 손실이 없다. 클릭·키 입력은 장 진행을 넘기지 않는다.

| 위젯 | 구조 | 동작 |
|---|---|---|
| `.chart` | `svg[role="img"]` 안에 `.chart-bar`·`.chart-point`·`.chart-series` | 네이티브 SVG 막대·선 차트. 수치 요소에 `data-src="F01"` 사실 id — 하나도 없거나 `Fxx` 형식이 아니면 check_deck ERROR(`차트`). `data-src` 가 있으면 참고 자료 장도 필요하다 |
| `.expl` | `.expl > .expl-ctrl > button.expl-chip[data-x]` ↔ `.expl-state[data-x]` 1:1 | 칩을 누르면 같은 `data-x` 의 상태 패널만 `.on` 이 된다. 첫 상태가 기본(`on`). 정적 모드에서는 모든 상태가 이름과 함께 펼쳐진다 |
| `.dsheet` | `button.dsheet-open[data-open]` ↔ `.dsheet-panel[data-sheet]` + `.dsheet-dim` | 칩을 누르면 아래에서 상세 시트가 올라오고 주변은 딤으로 어두워진다(흐림 없음). Esc·딤·`.dsheet-close` 로 닫는다. 정적 모드에서는 시트가 장 아래 평면으로 펼쳐진다 |

## 뷰어 도구

검색·목차·제목 맞춤·엔진 준비 표시는 공통 `assets/js/viewer.js`, 발표 덱 도구는 `assets/js/talk.js` 가 셸에서 만든다. 조각에 넣을 UI 는 없고 저작 때 쓰는 것은 아래 키와 속성뿐이다. 시리즈에서는 열린 편 기준으로 동작하고 허브 화면에서는 목차를 숨긴다. 입력 칸에 글자를 쓰는 동안에는 단축키가 동작하지 않는다.

| 키 | 동작 |
|---|---|
| → · ↓ · Space · Enter · PageDown | 다음(한 단계씩; 세로 읽기는 다음 장) |
| ← · ↑ · Backspace · PageUp | 이전(세로 읽기는 이전 장) |
| Home · End | 첫 장 · 마지막 장 |
| F | 전체화면 |
| N | 발표자 노트 |
| S · P | 자습 모드 · 인쇄 |
| D · G · M | 용어집 · 끝까지 재생 · 자동 완주(장 진입 시·확인 문제 장 멈춤) |
| Esc | 검색·목차·도움말·인쇄·자습 창 닫기(시리즈 허브 복귀) |
| Ctrl+K · Cmd+K · / | 슬라이드 검색 |
| O · ㅐ | 목차 |
| T · ㅅ | 테마 미리보기 패널(`?themes=1` 과 같음; 팩 덱·시리즈 제외) |
| H · ㅗ · ? | 도움말 모달 토글(도구 띠의 도움말 버튼과 같음; Esc 닫기) |
| F6 | 상·하단 막대로 포커스 이동(막대 복귀 + 첫 도구 포커스) |
| X · R · V (talk 덱만) | 타이머 시작·멈춤 · 타이머 처음부터 · 발표자 보기 |
| A · ㅁ | 자동 발표 시작·정지(모든 덱) |
| E · ㄷ | 화면 편집 켜기·끄기(모든 덱) |

- 화면 왼쪽 1/3 클릭은 이전, 오른쪽 2/3 클릭은 다음 단계다. 오른쪽 2/3을 더블클릭하면 현재 장의 남은 단계를 순차 재생해 끝까지 공개하고 그 장에 머문다 — 다음 장으로는 가지 않는다(세로 읽기·시리즈 허브·조작 요소 위에서는 동작하지 않는다).
- 상·하단 크롬: `.ed-top`(44px — 브랜드 제목·현재 장 크럼브 + `nav.ed-topbar` 도구 띠 + `⋯` 더보기)와 `.ed-bot`(48px — 장 진행 세그먼트 `.ed-seg`·단계 점 `#dots`·쪽 입력 `input#edPage`+`#counter`·이전/다음 `.ed-btn`)는 무대 위 오버레이다. 유휴 2.5s 후 페이드 아웃(`body.ed-chrome-on`으로 제어), 가장자리 접근·키·터치·포커스로 복귀하고 `핀` 버튼으로 상시 표시 고정(`localStorage("ed-chrome-pin")`). 숨겨진 막대는 `inert`라 Tab 진입이 차단된다 — 키보드 사용자는 F6 또는 핀을 쓴다. 도구 띠가 폭에 넘치면 뒤 버튼부터 `.ed-chrome-pop` 팝오버로 옮겨진다. `#progress`·`#dots`·`#counter`는 엔진이 계속 갱신하는 요소를 `.ed-bot` 안으로 옮겨 담은 것이고, 도움말은 `#help` 문구를 `.ed-help-modal` 모달로 보여 준다(`#help` 자체는 항상 `display:none`). `?check`·`?sheet`·`?shot`·인쇄·발표자·자습·허브·엔진 미준비/실패에서는 두 막대가 모두 비표시다(`?check`는 `html.is-check` — `check_deck` QUIET_CSS와 같은 숨김 셋). 세로 읽기(ed-compact)와 slide-fit(ed-slidefit)에서는 `.ed-bot` 없이 기존 `.ed-reader-nav` 만 쓴다 — 하단 크롬은 한 벌만이다(compact 상단은 브랜드+⋯ 뿐). 크럼브가 덱 제목과 같은 문구면(표지) 생략해 브랜드와 겹치지 않게 한다.
- 검색은 제목·eyebrow·보이는 글자를 찾는다. 노트·대본·스타일·SVG 글자·숨은 보조물은 찾지 않는다. ↑↓ 로 고르고 Enter 로 이동한다. Esc 로 닫을 때는 키가 엔진(장 넘김)으로 새지 않게 막는다.
- 목차는 eyebrow 끼리 묶어 보여 주고 현재 장을 표시한다. 항목 클릭으로 이동한다.
- 세로 읽기(≤1199px, slide-fit 제외)에서는 장 본문 탭이 줌 뷰어를 연다: 현재 공개 단계 그대로의 장을 화면에 맞춰 보여 주고, 두 번 탭·핀치로 확대, ‹ › 로 이웃 장, `닫기`·Esc·뒤로가기로 닫는다. 버튼·`.chk`·탭·코드·핀 등 조작 요소 위의 탭은 열지 않는다. 세로 폰에서는 "가로로 돌리면 더 크게 보입니다" 안내가 세션당 한 번 뜬다.

### 제목 한 줄 맞춤 (`data-fit`)

제목(`.title`)이 지정 줄 수를 넘으면 베이스 크기의 80%(20% 축소)까지 줄여 맞춘다. `data-fit` 은 1줄, `data-fit="2"` 는 2줄 허용이다. 장을 넘길 때·창 크기가 바뀔 때·글꼴 준비 후·모드가 바뀔 때 다시 잰다. 세로 읽기도 같은 1920 배치라 같은 값으로 잰다. 축소 한도까지 줄여도 넘치면 check_deck 이 `제목 줄 수` 경고를 낸다.

### 엔진 실패 대비

셸 첫 스크립트가 `html.ed-js` 를 붙이고, 엔진 초기화가 끝나면 `ed-ready`, 실패하거나 3초 안에 준비되지 않으면 `ed-fail` 을 붙인다. JavaScript 가 꺼졌거나 실패했을 때(일부 미리보기 앱 포함)는 모든 장을 마지막 단계가 펼쳐진 모습으로 폭에 맞춰 위에서 아래로 이어 보여 주고, "브라우저에서 열면 넘기기·자습이 동작합니다" 안내를 한 줄 보인다. 화면 내용은 그대로 읽힌다.

발표 덱(deck.json `talk`)의 타이머·발표자 보기 운용은 [발표 덱(talk 모드)](talk.md) 을 따른다. 자동 발표(A)도 같은 문서에 정리돼 있다.

### 저장 키 (localStorage)

셸·자습 레이어가 쓰는 키다. `<파일이름>` 은 덱 html 파일 이름. 조각에서 읽거나 쓰지 않는다.

| 키 | 내용 |
|---|---|
| `edeck-selfstudy` | 자습 모드 켜짐 여부 |
| `edeck-selfstudy-fold` | 자습 패널 접힘 여부 |
| `edeck-chk-<파일이름>` | 확인 문제 채점 결과 |
| `edeck-ser-chk-<파일이름>-<편>` | 시리즈 편별 채점 결과 |
| `edeck-edit-<파일이름>` | 화면 편집(E) 수정본 `{"<장번호>-<순번>":innerHTML}` — 수정 초기화가 지운다 |
| `ed-chrome-pin` | 상·하단 막대 항상 표시 고정(핀 버튼) |
| `edu-theme-preview-<파일이름>` | 테마 미리보기 선택(저작 도구) |
