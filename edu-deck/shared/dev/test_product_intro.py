"""Acceptance: 제품·서비스 소개서 모드(kind=product-intro) 및 뷰어·스크린샷 보강 검증.

- build_deck: 로컬 상대 이미지 자동 base64 인라인(없는 파일·경로 탈출 차단),
  deck.json parts → .ed-parts 로마 숫자 진행바 자동 주입, kind=product-intro 메타·data-kind 심기.
- check_deck: product-intro 3MB 라스터 예산(일반 edu 1.5MB 유지), 교육 전용 agenda·퀴즈 경고 생략.
- 브라우저:
  1) product-intro 기본 motionAuto 켜짐(저장값 없으면 자동 완주),
  2) .pin--tag 라벨 핀 ↔ .pin-list 양방향 하이라이트,
  3) [data-zoom] 데스크톱 클릭 확대 라이트박스(.ed-lightbox) — 장 이동 누출 없음 + Esc 닫기,
  4) W 키 / '한눈에' 버튼 썸네일 그리드(.ed-grid) 열기·점프·Esc 닫기,
  5) L 키 / '풀어' 버튼 데스크톱 세로 스크롤 토글(하단 모바일 탐색줄 숨김 + 상단 툴바 유지 + 복귀),
  6) data-stagger-enter 정적·reduced-motion 완결 + 무JS 폴백 유지.
"""
import base64
import json
import sys
import tempfile
import unittest
from pathlib import Path
from playwright.sync_api import sync_playwright

S = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(S / 'scripts'))
from bs4 import BeautifulSoup
from build_deck import BuildError, build, main as build_main
from check_deck import Report, launch, static_checks

TINY_PNG = base64.b64decode(
    'iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAYAAABytg0kAAAAEklEQVR42mP8z8DwHwMDAwMJAAn9A/0zB8oNAAAAAElFTkSuQmCC'
)


def make_demo_deck(root: Path, *, kind='product-intro', parts=None, big_bytes=0):
    src = root / 'src'
    assets = src / 'assets'
    assets.mkdir(parents=True, exist_ok=True)
    img_path = assets / 'shot.png'
    img_path.write_bytes(TINY_PNG + (b'\x00' * big_bytes))
    cfg = {
        'title': '시범 제품 소개서',
        'output': 'out.html',
    }
    if kind is not None:
        cfg['kind'] = kind
    if parts is not None:
        cfg['parts'] = parts
    (root / 'deck.json').write_text(json.dumps(cfg, ensure_ascii=False), encoding='utf-8')
    (src / '01-cover.html').write_text(
        '<section class="slide dark" data-part="0" data-archetype="cover">'
        '<div class="cx-inner"><h1 class="cx-title">시범<br>제품 소개</h1></div>'
        '<aside class="notes">표지 설명 노트입니다.</aside></section>',
        encoding='utf-8',
    )
    (src / '02-screen.html').write_text(
        '<section class="slide" data-part="2" data-archetype="mapping">'
        '<div class="head"><p class="eyebrow">II. 실제 화면</p><h2 class="title">화면 투어</h2></div>'
        '<div class="row" style="flex:1;min-height:0">'
        '<figure class="pin-shot f3"><div class="pin-frame" data-zoom>'
        '<img src="assets/shot.png" alt="콘솔 화면">'
        '<button type="button" class="pin pin--tag pin--brand" data-k="1" style="left:30%;top:25%">상태 요약</button>'
        '<button type="button" class="pin pin--tag" data-k="2" style="left:60%;top:65%">경로 추적</button>'
        '</div><figcaption>테스트 콘솔 화면</figcaption></figure>'
        '<ol class="pin-list f2" data-stagger-enter="80">'
        '<li data-k="1">첫째 지점 설명</li><li data-k="2">둘째 지점 설명</li>'
        '</ol></div>'
        '<p class="body" data-step="1">자동 완주 단계</p>'
        '<aside class="notes">둘째 장 화면 투어 설명 노트입니다.</aside></section>',
        encoding='utf-8',
    )
    (src / '03-closing.html').write_text(
        '<section class="slide dark" data-part="0" data-archetype="closing">'
        '<div class="head"><h2 class="title">마무리</h2></div>'
        '<p class="body">감사합니다.</p>'
        '<aside class="notes">마무리 노트입니다.</aside></section>',
        encoding='utf-8',
    )
    return root / 'out.html'


class ProductIntroBuildAndCheck(unittest.TestCase):
    def test_auto_inline_parts_and_kind_meta(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            out = make_demo_deck(root, kind='product-intro', parts=['개요', '실제 화면', '도입'])
            self.assertEqual(build_main([str(root)]), 0)
            html = out.read_text(encoding='utf-8')
            self.assertIn('<meta name="edu-deck-kind" content="product-intro">', html)
            self.assertIn('data-kind="product-intro"', html)
            self.assertIn('data:image/png;base64,', html)
            self.assertNotIn('src="assets/shot.png"', html)
            # data-part="2" 에 로마 숫자 브레드크럼 주입, data-part="0" 에는 미주입
            self.assertIn('<div class="ed-parts" aria-hidden="true">'
                          '<span class="is-past">I</span>'
                          '<span class="is-cur">II 실제 화면</span>'
                          '<span>III</span></div>', html)
            self.assertEqual(html.count('class="ed-parts"'), 1)

    def test_missing_local_image_and_path_traversal_fail(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            src = root / 'src'
            src.mkdir()
            (src / '01.html').write_text(
                '<section class="slide"><img src="assets/missing.png" alt="없음"></section>',
                encoding='utf-8',
            )
            with self.assertRaises(BuildError):
                build('누락', [src / '01.html'], [S / 'assets/css'], [S / 'assets/icons'],
                      root / 'out.html', deck_dir=root)
            (src / '01.html').write_text(
                '<section class="slide"><img src="../../outside.png" alt="탈출"></section>',
                encoding='utf-8',
            )
            with self.assertRaises(BuildError):
                build('탈출', [src / '01.html'], [S / 'assets/css'], [S / 'assets/icons'],
                      root / 'out.html', deck_dir=root)

    def test_raster_budget_3mb_for_product_intro_vs_1_5mb_default(self):
        # 약 1.8MB PNG 페이로드: edu 기본은 ERROR, product-intro 는 PASS
        with tempfile.TemporaryDirectory() as td:
            p1 = Path(td) / 'intro'
            out1 = make_demo_deck(p1, kind='product-intro', parts=['개요', '화면'], big_bytes=1850 * 1024)
            self.assertEqual(build_main([str(p1)]), 0)
            rep1 = Report()
            html1 = out1.read_text(encoding='utf-8')
            static_checks(html1, BeautifulSoup(html1, 'html.parser'), rep1, False)
            self.assertFalse(any(it['kind'] == '라스터 예산' and it['sev'] == 'ERROR' for it in rep1.items))
            # product-intro 는 교육 전용 agenda 경고도 생략
            self.assertFalse(any(it['kind'] == '흐름' and 'agenda' in it['message'] for it in rep1.items))

            p2 = Path(td) / 'edu'
            out2 = make_demo_deck(p2, kind='edu', parts=None, big_bytes=1850 * 1024)
            self.assertEqual(build_main([str(p2)]), 0)
            rep2 = Report()
            html2 = out2.read_text(encoding='utf-8')
            static_checks(html2, BeautifulSoup(html2, 'html.parser'), rep2, False)
            self.assertTrue(any(it['kind'] == '라스터 예산' and it['sev'] == 'ERROR' for it in rep2.items))


class ProductIntroBrowser(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = tempfile.TemporaryDirectory()
        cls.root = Path(cls.td.name)
        cls.html = make_demo_deck(cls.root, kind='product-intro', parts=['개요', '실제 화면', '도입'])
        assert build_main([str(cls.root)]) == 0
        cls.pw = sync_playwright().start()
        cls.browser = launch(cls.pw)

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()
        cls.td.cleanup()

    def page(self, w=1440, h=900, js=True):
        c = self.browser.new_context(viewport={'width': w, 'height': h},
                                     reduced_motion='reduce',
                                     java_script_enabled=js)
        self.addCleanup(c.close)
        p = c.new_page()
        p.goto(self.html.as_uri(), wait_until='load')
        if js:
            p.evaluate('document.fonts.ready')
        return p

    def test_label_pins_and_desktop_zoom_lightbox(self):
        p = self.page()
        p.evaluate('deckGo(1, 0)')
        # 라벨 핀 hover/click → 대응 .pin-list 항목 .on 동기화
        p.hover('.slide.active .pin[data-k="1"]')
        self.assertTrue(p.evaluate("document.querySelector('.slide.active .pin-list li[data-k=\"1\"]').classList.contains('on')"))
        # [data-zoom] 이미지 클릭 → 라이트박스 열림 & 장은 그대로 1번(누출 없음)
        p.click('.slide.active .pin-frame[data-zoom] img')
        st = p.evaluate("""()=>({
          open: !!document.querySelector('.ed-lightbox.on'),
          pins: document.querySelectorAll('.ed-lightbox.on .pin').length,
          slide: deckInfo().slide
        })""")
        self.assertTrue(st['open'])
        self.assertEqual(st['pins'], 2)
        self.assertEqual(st['slide'], 1)
        p.keyboard.press('Escape')
        self.assertFalse(p.evaluate("!!document.querySelector('.ed-lightbox.on')"))
        self.assertEqual(p.evaluate('deckInfo().slide'), 1)

    def test_thumbnail_grid_modal_w_key_and_jump(self):
        p = self.page()
        p.keyboard.press('w')
        st = p.evaluate("""()=>({
          open: !!document.querySelector('.ed-grid.on'),
          cards: document.querySelectorAll('.ed-grid.on .ed-grid-card').length,
          firstTitle: document.querySelector('.ed-grid-card .t').textContent
        })""")
        self.assertTrue(st['open'])
        self.assertEqual(st['cards'], 3)
        self.assertEqual(st['firstTitle'], '시범 제품 소개')
        p.click('.ed-grid-card >> nth=2')
        self.assertFalse(p.evaluate("!!document.querySelector('.ed-grid.on')"))
        self.assertEqual(p.evaluate('deckInfo().slide'), 2)

    def test_desktop_scroll_toggle_l_key(self):
        p = self.page()
        self.assertFalse(p.evaluate("document.documentElement.classList.contains('ed-compact')"))
        p.keyboard.press('l')
        st = p.evaluate("""()=>({
          compact: document.documentElement.classList.contains('ed-compact'),
          manual: document.documentElement.classList.contains('ed-scroll-manual'),
          topbar: getComputedStyle(document.querySelector('.ed-topbar')).display,
          nav: getComputedStyle(document.querySelector('.ed-reader-nav')).display,
          pressed: document.querySelector('.ed-topbar .ed-tool[aria-label="풀어 (L)"]').getAttribute('aria-pressed')
        })""")
        self.assertTrue(st['compact'])
        self.assertTrue(st['manual'])
        self.assertEqual(st['topbar'], 'flex')
        self.assertEqual(st['nav'], 'none')
        self.assertEqual(st['pressed'], 'true')
        # 다시 L → 슬라이드 모드 복귀
        p.keyboard.press('l')
        self.assertFalse(p.evaluate("document.documentElement.classList.contains('ed-compact')"))
        self.assertFalse(p.evaluate("document.documentElement.classList.contains('ed-scroll-manual')"))

    def test_product_intro_defaults_motion_auto_on(self):
        c = self.browser.new_context(viewport={'width': 1440, 'height': 900})
        self.addCleanup(c.close)
        p = c.new_page()
        p.goto(self.html.as_uri(), wait_until='load')
        p.evaluate('document.fonts.ready')
        # 다음 장으로 넘기면 data-step="1" 이 자동 완주된다
        p.keyboard.press('ArrowRight')
        p.wait_for_timeout(850)
        self.assertEqual(p.evaluate('deckInfo().slide'), 1)
        self.assertEqual(p.evaluate('deckInfo().step'), 1)

    def test_nojs_fallback_still_renders_all_slides(self):
        p = self.page(js=False)
        shown = p.evaluate("[...document.querySelectorAll('#stage>.slide')].filter(s=>getComputedStyle(s).display!=='none').length")
        self.assertEqual(shown, 3)


if __name__ == '__main__':
    unittest.main()
