#!/usr/bin/env python3
"""edu-deck-series 시리즈 검사기.

[파일 목적]
  build_series.py 로 만든 포털 HTML 을 정적(구조)·렌더(화면 넘침) 검사한다.
  편 하나의 규칙(아키타입·확인 문제·노트 분량 등)은 edu-deck-solo 의 check_deck.static_checks 를
  편마다 그대로 재사용하고, 여기서는 시리즈 고유 규칙(허브↔편 일치, id 접두, 목차 칩, 진도 엔진)을 본다.

[주요 흐름]
  1. 정적: <title>, 표식 잔여, id 중복, 아이콘 참조, 외부 자원, 허브 카드와 편 목록 일치,
     각 편 슬라이드에 목차 칩(.sr) 존재, window.EDU_STUDY 편 메타 일치,
     <html data-family> 계열 표식과 편 래퍼 data-ep-family 일치(한 시리즈 한 계열).
  2. 편마다 check_deck.static_checks 재사용 — 편 안 슬라이드를 가짜 #stage 에 넣어 검사.
  3. 렌더: Chrome 으로 열어 시작 화면(목차) 확인, 계열 스킨 포털은 허브 글자 대비 ≥4.5:1 도 잰다.
     각 편의 모든 장·단계를 window.deckGo(편,장,단계) 로 방문하며
     check_deck.RENDER_JS(선택자만 편 버전으로 바꿈)로 넘침·글자 크기·대비·겹침을 잰다.
     계열 포털(studio/vivid/drawing)은 렌더가 NOT_RUN 이면 통과시키지 않는다.

[실행 방법]
  uv run --with playwright --with beautifulsoup4 python3 check_series.py <포털.html>
  브라우저는 반드시 check_deck.launch() 로 띄운다 — 번들 Chromium 이 없는 환경에서는 시스템 Chrome 으로 폴백해 주므로, 날것의 pw.chromium.launch() 는 바이너리 부재로 실패할 수 있다.

[외부 연결]
  입력: 포털 HTML 경로. 필요: beautifulsoup4(정적), playwright + Chrome(화면).
  없으면 설치하지 않고 NOT_RUN 으로 알린다(classic 은 WARN, 계열 포털은 FAIL). --json 으로 결과 저장.

[수정시 주의]
  check_deck.py 의 함수·RENDER_JS 를 가져다 쓴다(복사하지 않는다). shared 가 이동하면 경로를 함께 고친다.
"""
import argparse
import io
import json
import re
import sys
from copy import deepcopy
from html import escape
from pathlib import Path

HERE = Path(__file__).resolve().parent            # edu-deck-series/scripts
SHARED_SCRIPTS = HERE.parent.parent / "edu-deck" / "shared" / "scripts"
sys.path.insert(0, str(SHARED_SCRIPTS))

from bs4 import BeautifulSoup  # noqa: E402

import check_deck  # noqa: E402

Report = check_deck.Report
MARKERS = ("{{", "/*CORE_CSS*/", "/*EXTRA_CSS*/", "<!--ICONS-->", "<!--HUB-->", "<!--EPISODES-->", "<!--STUDY_DATA-->", "/*STUDY_JS*/")
# build_series.SERIES_FAMILIES 와 같은 집합 — 검사기는 빌더를 import 하지 않고 독립 유지한다.
SERIES_FAMILIES = ("studio", "vivid", "drawing", "classic")


def portal_family(soup):
    """<html data-family> 값을 돌려준다. 표식이 없으면 classic(속성 없는 포털이 곧 classic)."""
    root = soup.find("html")
    return ((root.get("data-family") or "").strip() if root else "") or "classic"


def ep_label(deck):
    return f'{deck.get("data-ep")}편({deck.get("data-label") or "라벨 없음"})'


def static_checks(html_text, soup, rep):
    """시리즈 고유 정적 규칙. 결과는 rep 에 쌓는다."""
    title = soup.find("title")
    if not title or not title.get_text(strip=True) or "{{" in title.get_text():
        rep.add("ERROR", None, "구조", "<title> 이 비었거나 표식이 남았습니다")
    for m in MARKERS:
        if m in html_text:
            rep.add("ERROR", None, "표식", f"채우지 못한 표식이 남았습니다: {m}")

    ids = {}
    for el in soup.find_all(id=True):
        ids[el["id"]] = ids.get(el["id"], 0) + 1
    for k, n in ids.items():
        if n > 1:
            rep.add("ERROR", None, "id 중복", f'id="{k}" 가 {n}번 있습니다')
    for el in soup.find_all(["use", "mpath"]):
        ref = el.get("href") or el.get("xlink:href") or ""
        if ref.startswith("#") and ref[1:] not in ids:
            rep.add("ERROR", None, "아이콘", f"{ref} 를 찾을 수 없습니다", target=ref)
    for ref in set(re.findall(r"url\(#([\w-]+)\)", html_text)):
        if ref not in ids:
            rep.add("ERROR", None, "참조", f"url(#{ref}) 대상이 없습니다", target=ref)

    for el in soup.find_all(["img", "script", "link", "iframe", "video", "audio", "source", "object", "embed"]):
        for attr in ("src", "href", "data"):
            val = el.get(attr)
            if val and check_deck.EXTERNAL.match(val):
                rep.add("ERROR", None, "외부 자원", f"<{el.name} {attr}=\"{val[:60]}\"> 외부 파일에 의존합니다", target=val)
    for css in [t.get_text() for t in soup.find_all("style")] + [el.get("style", "") for el in soup.find_all(style=True)]:
        for m in re.finditer(r"url\(\s*['\"]?((?:https?:)?//[^)'\"]+)|@import\s+[^;]+", css, re.I):
            rep.add("ERROR", None, "외부 자원", f"CSS 가 외부 자원을 부릅니다: {m.group(0)[:60]}", target=m.group(0))

    hub = soup.select_one("#hub")
    stage = soup.select_one("#stage")
    if not hub:
        rep.add("ERROR", None, "구조", "#hub 목차가 없습니다")
    if not stage:
        rep.add("ERROR", None, "구조", "#stage 무대가 없습니다")
    decks = soup.select("#stage > .deck")
    if len(decks) < 2:
        rep.add("ERROR", None, "구조", f"편(.deck)이 {len(decks)}개뿐입니다. 시리즈는 2편 이상부터입니다")
    for d in decks:
        if not (d.get("data-ep") or "").strip():
            rep.add("ERROR", None, "구조", "data-ep 가 비거나 없는 편이 있습니다")
        if not (d.get("data-label") or "").strip():
            rep.add("ERROR", None, "구조", f'편 {d.get("data-ep")} 의 data-label(편 라벨)이 비었습니다')
        slides = [s for s in d.find_all("section", class_="slide", recursive=False)]
        if not slides:
            rep.add("ERROR", None, "구조", f'편 {d.get("data-ep")} 에 슬라이드가 없습니다')
        # 칩은 포털 크롬이라 편 포장의 첫 자식으로 한 개만 온다(슬라이드 안이 아님 — build_series.sr_chip)
        if not d.find(class_="sr-chip", recursive=False):
            rep.add("WARN", None, "목차 칩", f"편 {d.get('data-ep')} 에 목차 칩(.sr-chip)이 없습니다")

    # 3단 검증 ② 결과물 재확인: <html data-family> 와 편 래퍼 data-ep-family 가 한 계열을 가리키는지 본다.
    # 빌드가 거부한 조합을 완성 HTML 에서 다시 확인해, 손으로 고친 결과물의 변조를 잡는다.
    fam = portal_family(soup)
    if fam != "classic" and fam not in SERIES_FAMILIES:
        rep.add("ERROR", None, "계열", f'<html data-family="{fam}"> 은 없는 계열입니다 (허용: {", ".join(SERIES_FAMILIES)})')
        fam = "classic"
    for d in decks:
        epf = (d.get("data-ep-family") or "").strip()
        if epf and epf not in SERIES_FAMILIES:
            rep.add("ERROR", None, "계열", f'편 {d.get("data-ep")} 의 data-ep-family="{epf}" 는 없는 계열입니다')
        elif (epf or "classic") != fam:
            rep.add("ERROR", None, "계열",
                    f'편 {d.get("data-ep")} 의 계열 표식({epf or "없음=classic"})이 포털 계열({fam})과 다릅니다 — 결과물 변조 가능성')

    if hub is not None and decks:
        hub_eps = [c.get("data-ep") for c in hub.select(".mn[data-ep], .books .bk[data-ep], .hub-table tr[data-ep]")]
        deck_eps = [d.get("data-ep") for d in decks]
        if sorted(hub_eps) != sorted(deck_eps) or len(hub_eps) != len(deck_eps):
            rep.add("ERROR", None, "허브 일치", f"목차 카드와 편 목록이 다릅니다 (목차={hub_eps}, 편={deck_eps})")
        if hub.select(".hub-reset") and not hub.select(".hub-total"):
            rep.add("WARN", None, "허브 일치", "기록 지우기는 있는데 진도 합계(.hub-total)가 없습니다")
        if not hub.select('[data-study="glossary"]'):
            rep.add("WARN", None, "허브 일치", "목차에 용어집 단추가 없습니다")

    m = re.search(r"window\.EDU_STUDY\s*=\s*(\{.*?\});?\s*</script>", html_text, flags=re.S)
    if not m:
        rep.add("ERROR", None, "자습 데이터", "window.EDU_STUDY 주입이 없습니다")
    else:
        try:
            study = json.loads(m.group(1).replace("<\\/", "</"))
            deck_eps = {str(d.get("data-ep")) for d in decks}
            meta_eps = {str(k) for k in (study.get("meta") or {})}
            if deck_eps and meta_eps != deck_eps:
                rep.add("ERROR", None, "자습 데이터", f"EDU_STUDY.meta 의 편 집합이 편 목록과 다릅니다 ({sorted(meta_eps)} vs {sorted(deck_eps)})")
            for ep in (study.get("summaries") or {}):
                if str(ep) not in deck_eps:
                    rep.add("ERROR", None, "자습 데이터", f"summaries 에 없는 편 번호가 있습니다: {ep}")
        except json.JSONDecodeError as e:
            rep.add("ERROR", None, "자습 데이터", f"EDU_STUDY JSON 파싱 실패: {e}")

    # 키 바인딩 계약: 포털 엔진이 단일 덱 런타임의 G(끝까지 재생)·M(자동 완주)을 제공하는지,
    # 그리고 #help 안내가 실제 동작과 일치하는지 본다. 소스 문자열 기준 — 렌더 없이도 잡힌다.
    if "motionFinishKey" not in html_text or "finishSteps" not in html_text:
        rep.add("ERROR", None, "키 바인딩", "포털에 끝까지 재생(finishSteps·motionFinishKey) 구현이 없습니다 — G 키가 동작하지 않습니다")
    if "k==='g'||k==='G'||k==='ㅎ'" not in html_text:
        rep.add("ERROR", None, "키 바인딩", "포털 키 핸들러에 G/ㅎ 분기가 없습니다")
    if "motionModeSet" not in html_text or "edeck-motion-auto" not in html_text:
        rep.add("ERROR", None, "키 바인딩", "포털에 모션 자동 완주(motionModeSet·edeck-motion-auto) 구현이 없습니다 — M 키가 동작하지 않습니다")
    if "k==='m'||k==='M'||k==='ㅡ'" not in html_text:
        rep.add("ERROR", None, "키 바인딩", "포털 키 핸들러에 M/ㅡ 분기가 없습니다")
    help_el = soup.select_one("#help")
    help_tx = help_el.get_text() if help_el else ""
    if not help_tx:
        rep.add("WARN", None, "키 바인딩", "#help 안내가 없습니다")
    else:
        for need in ("G 끝까지 재생", "M 자동 완주", "D 용어집"):
            if need not in help_tx:
                rep.add("ERROR", None, "키 바인딩", f"#help 안내에 '{need}' 가 없습니다 — 실제 키 동작과 불일치", target=help_tx[:80])
        if "G 용어집" in help_tx:
            rep.add("ERROR", None, "키 바인딩", "#help 가 'G 용어집' 이라 안내하지만 용어집은 D 키입니다", target=help_tx[:80])


def per_ep_static(html_text, soup, rep):
    """편마다 check_deck.static_checks 를 재사용해 solo 와 같은 규칙으로 검사한다."""
    ok = True
    icons = "".join(str(s) for s in soup.select("#stage > svg"))   # 공용 아이콘 꾸러미(가짜 무대에도 넣는다)
    for original in soup.select("#stage > .deck"):
        d = deepcopy(original)
        slides = [s for s in d.find_all("section", class_="slide", recursive=False)]
        if not slides:
            continue
        # .sr 칩은 포털이 심은 것이라 편 검사에서는 뗀다(solo 원고 규칙과 같은 상태로 본다)
        for s in slides:
            sr = s.find(class_="sr-chip", recursive=False)
            if sr:
                sr = sr.extract()
        ep = d.get("data-ep")
        pack_meta = ('<meta name="edu-deck-resource-pack" content="' + escape(d['data-resource-pack'], quote=True) + '">') if d.has_attr('data-resource-pack') else ''
        pseudo = BeautifulSoup("<html><head><title>" + escape(d.get("data-title") or "") + "</title>" + pack_meta + "</head>"
                               '<body>' + icons + '<div id="stage">' + "".join(str(s) for s in slides) + "</div></body></html>", "html.parser")
        sub = Report()
        try:
            check_deck.static_checks(str(pseudo), pseudo, sub, allow_placeholders=False)
        except Exception as e:  # 검사기 오류는 시리즈 검사 에러로
            rep.add("ERROR", None, "검사기", f"편 {ep} 정적 검사 중 멈췄습니다: {e}")
            ok = False
            continue
        for it in sub.items:
            no = it["slide"]
            arch, ttl = sub.slide_meta.get(no, ("?", "?"))
            rep.add(it["sev"], None, it["kind"], f"[{ep_label(d)} {no}번째 장({arch})] {it['message']}", target=ttl[:30])
        if sub.count("ERROR"):
            ok = False
    return ok


RENDER_JS_SERIES = check_deck.RENDER_JS.replace(
    "([idx]) => {", "([ep, idx]) => {"
).replace(
    "document.querySelectorAll('#stage > .slide')[idx]",
    "document.querySelectorAll('#stage > .deck[data-ep=\"' + ep + '\"] > .slide')[idx]"
)

# 배경 이미지·그라데이션 위 글자(SAMPLE 항목) 숨김 JS 의 시리즈 판 — 장 선택자만 편(.deck[data-ep]) 안으로 바꾼다.
# check_deck._HIDE_TEXT_JS 는 #stage > .slide 만 알아서 시리즈 포털에서는 요소를 찾지 못한다.
HIDE_TEXT_JS_SERIES = check_deck._HIDE_TEXT_JS.replace(
    "([si, i, on]) => {", "([ep, si, i, on]) => {"
).replace(
    "document.querySelectorAll('#stage > .slide')[si]",
    "document.querySelectorAll('#stage > .deck[data-ep=\"' + ep + '\"] > .slide')[si]"
)


def measure_img_contrast_series(page, ep, slide_idx, item):
    """check_deck.measure_img_contrast 의 시리즈 판 — 숨김 선택자만 다르고 픽셀 채점은 같은 절차다.

    SAMPLE 항목(msg 이 비고 rect·fg·need 를 싣는다)은 solo 처럼 ERROR/WARN/INFO 어느 등급도 아닌
    측정 요청이라 rep 에 그대로 넣으면 안 된다(Report.lines 의 등급표에 없어 KeyError 가 난다).
    """
    try:
        from PIL import Image
    except ImportError:
        return None
    r = item["rect"]
    x, y = max(0.0, float(r["x"])), max(0.0, float(r["y"]))
    w, h = min(float(r["w"]), 1920.0 - x), min(float(r["h"]), 1080.0 - y)
    if w < 1 or h < 1:
        return None
    try:
        page.evaluate(HIDE_TEXT_JS_SERIES, [ep, slide_idx, item["i"], True])
        png = page.screenshot(clip={"x": x, "y": y, "width": w, "height": h})
    except Exception:
        return None
    finally:
        try:
            page.evaluate(HIDE_TEXT_JS_SERIES, [ep, slide_idx, item["i"], False])
        except Exception:
            pass
    try:
        img = Image.open(io.BytesIO(png)).convert("RGB")
    except Exception:
        return None
    iw, ih = img.size
    gx, gy = min(24, iw), min(24, ih)
    fg = item["fg"]
    fa = fg[3] * float(item.get("op", 1))
    worst = None
    for iy in range(gy):
        for ix in range(gx):
            px = img.getpixel((ix * (iw - 1) // max(gx - 1, 1), iy * (ih - 1) // max(gy - 1, 1)))
            f = (fg[0] * fa + px[0] * (1 - fa), fg[1] * fa + px[1] * (1 - fa), fg[2] * fa + px[2] * (1 - fa))
            l1, l2 = check_deck._lum(f), check_deck._lum(px)
            ratio = (max(l1, l2) + 0.05) / (min(l1, l2) + 0.05)
            if worst is None or ratio < worst:
                worst = ratio
    return worst


# 허브(map·shelf·list 어떤 유형이든) 글자 쌍 대비 ≥4.5:1 측정 — 계열 스킨(data-family)이 있는
# 포털만 돌린다. classic 은 기존 스킨 그대로라 이 검사가 없던 상태를 유지한다(회귀 방지).
HUB_CONTRAST_JS = """(() => {
  if (!document.documentElement.getAttribute('data-family')) return [];
  const SELS = [
    '.hub-title', '.hub-sub', '.hub-eyebrow', '.hub-upd', '.hub-btn', '.hub-total', '.hub-reset',
    '.map-sh', '.map-sh span',
    '.mn-no', '.mn-title', '.mn-met', '.mn-cnt', '.mn-in', '.mn-ring i',
    '.bk-no', '.bk-title', '.bk-fin', '.shelf-gap span',
    '.pv-no', '.pv-tag', '.pv-met', '.pv-title', '.pv-sub', '.pv-meta', '.pv-tno',
    '.pv-open', '.pv-resume', '.pv-pbtn',
    '.hub-table th', '.lt-no', '.lt-t', '.lt-s', '.lt-n', '.lt-tx', '.lt-open'
  ];
  const lum = c => {
    const f = v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); };
    return .2126 * f(c[0]) + .7152 * f(c[1]) + .0722 * f(c[2]);
  };
  const parse = s => {
    const m = (s || '').match(/rgba?\\(([^)]+)\\)/); if (!m) return null;
    const p = m[1].split(',').map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1];
  };
  const bgOf = el => {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const c = parse(getComputedStyle(n).backgroundColor);
      if (c && c[3] > 0) return c;
    }
    return parse(getComputedStyle(document.body).backgroundColor) || [0, 0, 0, 1];
  };
  const seen = new Set(), failed = new Set(), out = [];
  for (const sel of SELS) for (const el of document.querySelectorAll('#hub ' + sel)) {
    if (seen.has(el) || failed.has(sel) || !el.getClientRects().length) continue;
    seen.add(el);
    const text = (el.textContent || '').trim(); if (!text) continue;
    const fg = parse(getComputedStyle(el).color); if (!fg) continue;
    const bg = bgOf(el);
    const ratio = (Math.max(lum(fg), lum(bg)) + .05) / (Math.min(lum(fg), lum(bg)) + .05);
    if (ratio < 4.5) {
      failed.add(sel);
      out.push({ sel, text: text.slice(0, 20), ratio: +ratio.toFixed(2),
                 fg: getComputedStyle(el).color, bg: 'rgb(' + bg.slice(0, 3).join(',') + ')' });
    }
  }
  return out;
})()"""


KEY_PROBE_JS = """(() => {
  /* 단계가 있는 일반 장 하나와 확인 문제 장 하나를 찾는다 — deckGo 는 동기 점프라 한 번의 평가로 끝난다 */
  const out = { stepsSlide: null, quizSlide: null };
  for (const ep of (window.seriesInfo() || { decks: [] }).decks.map(String)) {
    window.deckGo(ep, 0, 0);
    const cnt = window.deckInfo().count;
    for (let i = 0; i < cnt; i++) {
      window.deckGo(ep, i, 0);
      const info = window.deckInfo();
      const s = document.querySelector('.deck.on>.slide.active') || document.querySelector('.deck.on .slide.active');
      if (!s) continue;
      const a = (s.dataset && s.dataset.archetype) || '';
      const quiz = a === 'check' || a.indexOf('quiz') === 0 || !!s.querySelector('.chk,.qrow,.ox,.opt,.ans');
      if (quiz && !out.quizSlide) out.quizSlide = { ep, idx: i, maxStep: info.maxStep };
      if (!quiz && info.maxStep >= 2 && !out.stepsSlide) out.stepsSlide = { ep, idx: i, maxStep: info.maxStep };
      if (out.quizSlide && out.stepsSlide) return out;
    }
  }
  return out;
})()"""


def render_checks(path, rep, sheets_dir, shots_dir):
    """브라우저로 목차 시작·편 이동·모든 장 렌더를 검사한다."""
    try:
        from playwright.sync_api import sync_playwright
    except ImportError:
        rep.add("WARN", None, "화면 검사", "playwright 가 없어 화면 검사를 못 했습니다 (설치 안내: pip install playwright)")
        return False
    url = Path(path).resolve().as_uri()
    stage = "start"
    try:
        with sync_playwright() as pw:
            browser = check_deck.launch(pw)
            stage = "measure"
            errors = []
            ctx = browser.new_context(viewport={"width": 1920, "height": 1080})
            page = ctx.new_page()
            page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
            page.on("pageerror", lambda e: errors.append(str(e)))
            page.goto(url)
            page.wait_for_timeout(600)
            info = page.evaluate("window.seriesInfo ? window.seriesInfo() : null")
            if not info or not isinstance(info.get("decks"), list):
                rep.add("ERROR", None, "엔진", "window.seriesInfo 가 없습니다 (시리즈 엔진 미주입)")
                browser.close()
                return True
            eps = [str(e) for e in info["decks"]]
            if info.get("mode") != "hub":
                rep.add("ERROR", None, "엔진", "열자마자 목차(hub) 화면이어야 합니다")
            if not page.evaluate("document.body.classList.contains('in-hub')"):
                rep.add("ERROR", None, "엔진", "body.in-hub 가 붙지 않았습니다")
            if sheets_dir or shots_dir:
                shot_dir = Path(sheets_dir) if sheets_dir else None
                if shot_dir:
                    shot_dir.mkdir(parents=True, exist_ok=True)
                    (shot_dir / "hub.png").write_bytes(page.screenshot())
            page.wait_for_timeout(200)
            ctx.close()
            for e in dict.fromkeys(errors):
                rep.add("ERROR", None, "스크립트 오류", e[:200])
            # 2차: 측정
            ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, reduced_motion="reduce")
            page = ctx.new_page()
            page.on("pageerror", lambda e: rep.add("ERROR", None, "스크립트 오류", str(e)[:200]))
            page.goto(url)
            page.add_style_tag(content=check_deck.QUIET_CSS)
            page.wait_for_timeout(400)
            # 허브 유형별 글자 대비 — 계열 스킨이 있는 포털만 JS 안에서 걸러 잰다.
            try:
                for f in page.evaluate(HUB_CONTRAST_JS):
                    rep.add("ERROR", None, "허브 대비",
                            f'{f["sel"]} "{f["text"]}" 대비 {f["ratio"]}:1 < 4.5:1 (글자 {f["fg"]} / 배경 {f["bg"]})',
                            target=f["sel"])
            except Exception as e:
                rep.add("ERROR", None, "검사기 오류", f"허브 대비 측정 중 멈췄습니다: {str(e).splitlines()[0][:160]}")
            img_skipped = 0
            for ep in eps:
                total = page.evaluate(f"(window.deckGo({ep!r},0), window.deckInfo().count)")
                if not total:
                    rep.add("ERROR", None, "엔진", f"편 {ep} 을 열 수 없습니다 (deckGo 실패)")
                    continue
                for n in range(1, total + 1):
                    info = page.evaluate(f"(window.deckGo({ep!r},{n - 1},0), window.deckInfo())")
                    top = info.get("maxStep")
                    top = int(top) if isinstance(top, (int, float)) and top == top else 0
                    for s in range(top + 1):
                        page.evaluate(f"window.deckGo({ep!r},{n - 1},{s})")
                        for f in page.evaluate(RENDER_JS_SERIES, [ep, n - 1]):
                            where = f"[{ep}편 {n}번째 장]"
                            if f["sev"] == "SAMPLE":
                                # 배경 이미지·그라데이션 위 글자 — 등급이 아니라 픽셀 샘플링 측정 요청이다
                                ratio = measure_img_contrast_series(page, ep, n - 1, f)
                                if ratio is None:
                                    img_skipped += 1
                                elif ratio < f["need"]:
                                    rep.add("ERROR", None, "대비",
                                            f"{where} {f['target']} 대비 {ratio:.2f} (기준 {f['need']}, 이미지 배경 픽셀 샘플)",
                                            target=f.get("target"), step=s)
                                continue
                            rep.add(f["sev"], None, f["kind"], f"{where} {f['msg']}", target=f.get("target"), step=s)
                if shots_dir:
                    Path(shots_dir).mkdir(parents=True, exist_ok=True)
                    page.evaluate(f"window.deckGo({ep!r},{total - 1})")
                    (Path(shots_dir) / f"ep{ep}-last.png").write_bytes(page.screenshot())
            if img_skipped:
                rep.add("INFO", None, "대비", f"배경 이미지 위 글자 {img_skipped}개는 측정하지 못함 (스크린샷 불가 환경)")

            # 3차: G·M 키 바인딩 실측 — 정적 문자열 검사는 런타임 결함(타이머 누수·가드 부재)을 못 잡으므로
            # 실제 키 입력으로 확인한다. reduced_motion 없는 맥락 — 타이머 경로를 타야 한다.
            try:
                ctx3 = browser.new_context(viewport={"width": 1920, "height": 1080})
                kp = ctx3.new_page()
                kp.on("pageerror", lambda e: rep.add("ERROR", None, "스크립트 오류", str(e)[:200]))
                kp.goto(url)
                kp.wait_for_timeout(600)
                probe = kp.evaluate(KEY_PROBE_JS)
                ss, qz = probe.get("stepsSlide"), probe.get("quizSlide")
                if not ss:
                    rep.add("INFO", None, "키 실측", "단계(maxStep≥2) 있는 장을 찾지 못해 G 키 실측을 건너뛰었습니다")
                else:
                    kp.evaluate(f"window.deckGo({str(ss['ep'])!r},{ss['idx']},0)")
                    kp.keyboard.press("g")
                    done = False
                    for _ in range(28):
                        kp.wait_for_timeout(250)
                        st = kp.evaluate("window.deckInfo()")
                        if st.get("step") == st.get("maxStep"):
                            done = True
                            break
                    if not done:
                        rep.add("ERROR", None, "키 실측",
                                f"[{ss['ep']}편 {ss['idx']+1}번째 장] G 키를 눌렀는데 7초 안에 끝까지 재생되지 않았습니다 "
                                f"(step {st.get('step')}/{st.get('maxStep')}) — finishSteps 런타임을 확인하세요")
                    # M 토글 — localStorage edeck-motion-auto 1→0
                    kp.keyboard.press("m")
                    kp.wait_for_timeout(150)
                    v1 = kp.evaluate("localStorage.getItem('edeck-motion-auto')")
                    kp.keyboard.press("m")
                    kp.wait_for_timeout(150)
                    v2 = kp.evaluate("localStorage.getItem('edeck-motion-auto')")
                    if v1 != "1" or v2 != "0":
                        rep.add("ERROR", None, "키 실측",
                                f"M 키 토글이 edeck-motion-auto 를 1→0 으로 바꾸지 않습니다 (누른 뒤: {v1!r} → {v2!r})")
                if not qz:
                    rep.add("INFO", None, "키 실측", "확인 문제 장이 없어 자동 완주 멈춤 가드 실측을 건너뛰었습니다")
                elif qz.get("maxStep", 0) < 1:
                    rep.add("INFO", None, "키 실측", f"[{qz['ep']}편 {qz['idx']+1}번째 장] 확인 문제 장에 단계가 없어 가드 실측을 건너뛰었습니다")
                else:
                    kp.evaluate(f"window.deckGo({str(qz['ep'])!r},{qz['idx']},0)")
                    kp.keyboard.press("m")  # 자동 완주 켬 — 확인 문제 장에서는 멈춰야 한다
                    kp.wait_for_timeout(2600)
                    st = kp.evaluate("window.deckInfo()")
                    kp.keyboard.press("m")  # 끄기
                    if st.get("step") != 0:
                        rep.add("ERROR", None, "키 실측",
                                f"[{qz['ep']}편 {qz['idx']+1}번째 장] 확인 문제 장인데 자동 완주가 단계를 열었습니다 "
                                f"(step {st.get('step')}) — 퀴즈 가드(isQuizSlide)를 확인하세요")
                ctx3.close()
            except Exception as e:
                rep.add("ERROR", None, "검사기 오류", f"키 바인딩 실측 중 멈췄습니다: {str(e).splitlines()[0][:160]}")
            browser.close()
    except Exception as e:
        if stage == "start":
            rep.add("WARN", None, "화면 검사", f"브라우저를 시작하지 못했습니다: {str(e).splitlines()[0][:160]}")
            return False
        rep.add("ERROR", None, "검사기 오류", f"화면 검사 중 멈췄습니다(검사기 문제일 수 있음): {str(e).splitlines()[0][:160]}")
    return True


def main(argv=None):
    ap = argparse.ArgumentParser(description="edu-deck-series: 시리즈 포털 검사기")
    ap.add_argument("html", help="build_series.py 로 만든 포털 HTML")
    ap.add_argument("--json", help="검사 결과 JSON 저장 경로")
    ap.add_argument("--sheets", help="목차 화면 PNG 저장 폴더")
    ap.add_argument("--shots", help="편 마지막 장 PNG 저장 폴더")
    ap.add_argument("--no-render", action="store_true", help="화면 검사 건너뛰기(정적만, 계열 포털은 FAIL 처리)")
    args = ap.parse_args(argv)

    path = Path(args.html)
    if not path.exists():
        print(f"ERROR  파일이 없습니다: {path}", file=sys.stderr)
        return 1
    html_text = path.read_text(encoding="utf-8")
    soup = BeautifulSoup(html_text, "html.parser")
    rep = Report()
    static_checks(html_text, soup, rep)
    per_ep_static(html_text, soup, rep)
    render = "NOT_RUN"
    if not args.no_render:
        render = "RUN" if render_checks(path, rep, args.sheets, args.shots) else "NOT_RUN"
    # 계열 포털은 허브 스킨·글꼴이 실제로 그려지는지 화면 검증이 필수다(family-design.md §11).
    # --no-render 이든 브라우저 기동 실패든 NOT_RUN 이면 통과시키지 않는다.
    fam = portal_family(soup)
    if fam in SERIES_FAMILIES and fam != "classic" and render == "NOT_RUN":
        rep.add("ERROR", None, "계열 검증",
                f"계열 포털({fam})은 화면 렌더 검증이 필수인데 render=NOT_RUN 입니다 "
                "(--no-render 이거나 브라우저를 시작하지 못했습니다)")
    n_err, n_warn = rep.count("ERROR"), rep.count("WARN")
    slides_total = len(soup.select("#stage .deck > .slide"))
    for line in rep.lines():
        print(line)
    result = "PASS" if n_err == 0 else "FAIL"
    print(f"RESULT: {result}  errors={n_err} warnings={n_warn} render={render} eps={len(soup.select('#stage > .deck'))} slides={slides_total}")
    if args.json:
        out = {"result": result, "errors": n_err, "warnings": n_warn, "render": render,
               "items": [{"sev": i["sev"], "slide": i["slide"], "kind": i["kind"], "message": i["message"]} for i in rep.items]}
        Path(args.json).parent.mkdir(parents=True, exist_ok=True)
        Path(args.json).write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    return 0 if n_err == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
