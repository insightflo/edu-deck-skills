#!/usr/bin/env python3
"""edu-deck-solo 덱 조립기.

[파일 목적]
  슬라이드 HTML 조각(src/*.html)과 스킬 공용 자산(셸, CSS, 아이콘)을 합쳐
  외부 파일이 하나도 필요 없는 단일 HTML 교육 덱을 만든다.

[주요 흐름]
  1. deck.json 에서 제목과 출력 파일 이름을 읽는다(선택 키 summary/glossary 는 자습 레이어용).
  2. assets/shell.html 의 표식 5곳을 채운다.
     제목 ← deck.json title / 추가 CSS ← assets/css/*.css + src/*.css
     아이콘 ← assets/icons/*.svg + src/*.svg 의 symbol·marker / 슬라이드 ← src/*.html (파일 이름순)
     자습 데이터(STUDY_DATA 주석) ← deck.json 의 summary/glossary (window.EDU_STUDY)
  3. 조각 규칙을 검사한다(슬라이드 section 필수, script 금지, 같은 폴더 안 아이콘 id 중복 금지).
  4. 결과 파일을 쓰고 경로·슬라이드 수·크기·남은 자리표시(«…») 수를 출력한다.

[외부 연결]
  입력: 덱 폴더(deck.json, src/), 공통 폴더(edu-deck/shared: assets/shell.html, assets/css, assets/icons, assets/snippets)
  출력: <덱 폴더>/<output> 또는 --gallery 일 때 <출력 폴더>/gallery.html
  다음 단계: scripts/check_deck.py 로 화면 검사

[수정시 주의]
  표식 문자열은 assets/shell.html 과 짝이다. 한쪽만 바꾸면 조립이 실패한다.
  표준 라이브러리만 쓴다(추가 설치 없이 어디서나 실행되도록).
"""
import argparse
import base64
import html
import json
import re
import sys
from pathlib import Path

from resource_packs import PackError, validate_selection
from tone_router import ARCS, THEMES, FAMILIES
from visual_assets import FONTS, font_css, font_face_css

BASE = Path(__file__).resolve().parent.parent  # edu-deck/shared (공통 자산 폴더)
MARK_TITLE = "{{TITLE}}"
MARK_CSS = "/*EXTRA_CSS*/"
MARK_ICONS = "<!--ICONS-->"
MARK_SLIDES = "<!--SLIDES-->"
MARK_STUDY = "<!--STUDY_DATA-->"
PLACEHOLDER = "«"
ICON_ITEM = re.compile(r"<(symbol|marker)\b[^>]*>.*?</\1>", re.S)
ID_ATTR = re.compile(r'\bid="([^"]+)"')


def strip_comments(text: str) -> str:
    """HTML 주석을 지운 문자열. 자리표시 개수와 <script> 금지를 확인할 때 쓴다."""
    return re.sub(r"<!--.*?-->", "", text, flags=re.S)


def read_utf8(path: Path, bom_ok: bool = False) -> str:
    """
    [목적] 덱 파일을 UTF-8 로 읽고, 다른 인코딩이면 파이썬 오류 대신 고칠 방법을 알려 준다.
    [입력] path: 읽을 파일, bom_ok: 메모장 등이 붙이는 BOM 을 허용할지(deck.json 용)
    [출력] 파일 내용 문자열. 읽을 수 없으면 BuildError
    [수정시 영향] 조각·CSS·아이콘·deck.json 읽기 전부가 이 함수를 쓴다.
    """
    try:
        return path.read_text(encoding="utf-8-sig" if bom_ok else "utf-8")
    except UnicodeDecodeError:
        raise BuildError(f"{path.name}: UTF-8 로 저장된 파일이 아닙니다. UTF-8 로 다시 저장하세요")


class BuildError(Exception):
    """조립을 멈춰야 하는 규칙 위반. 메시지는 사용자가 고칠 위치를 알 수 있게 쓴다."""


def natural_key(path: Path):
    """파일 이름 안의 숫자를 숫자로 비교해 2-x.html 이 10-x.html 보다 앞에 오게 한다."""
    return [int(t) if t.isdigit() else t for t in re.split(r"(\d+)", path.name)]


def collect_css(dirs):
    """
    [목적] 공용·덱 CSS 파일을 순서대로 이어 붙인다.
    [입력] CSS가 들어 있는 폴더 목록(앞쪽이 먼저). 없는 폴더는 건너뛴다.
    [출력] 파일 이름 주석이 붙은 CSS 문자열
    [연결] build() 가 셸의 추가 CSS 표식에 넣는다. 뒤에 오는 덱 CSS가 공용 규칙을 덮어쓸 수 있다.
    [수정시 영향] 순서를 바꾸면 덱의 색·글자 덮어쓰기가 먹지 않을 수 있다.
    """
    parts = []
    for d in dirs:
        if not d.is_dir():
            continue
        for f in sorted(d.glob("*.css"), key=natural_key):
            # Pack runtime is loaded explicitly, never into an existing legacy deck.
            # families.css·parts.css 도 셸 공통층(visual_assets.common_css)에 실린다 —
            # 덱 폴더 자산 glob 에 잡혀 두 번 들어가면 안 되므로 여기서 뺀다.
            if f.name in {"pack-runtime.css", "core.css", "tokens.css", "themes.css",
                          "families.css", "parts.css", "visual-motion.css", "responsive.css", "viewer.css"}:
                continue
            parts.append(f"/* ---- {f.name} ---- */\n" + read_utf8(f))
    return "\n".join(parts)


def collect_icons(dirs, warnings):
    """
    [목적] 아이콘 파일들에서 <symbol>·<marker>만 뽑아 숨겨진 svg 하나로 합친다.
    [입력] svg 파일이 있는 폴더 목록, 경고를 모을 리스트
    [출력] <svg ...><defs>…</defs></svg> 문자열 (아이콘이 없으면 빈 문자열)
    [연결] 슬라이드의 <use href="#i-…"> 가 이 id를 가리킨다. check_deck.py 가 빠진 id를 검사한다.
    [주의] 같은 폴더 안에서 id가 두 번 나오면 어느 그림이 쓰일지 알 수 없으므로 오류로 멈춘다.
        다른 폴더(공용 → 덱 전용 순)의 같은 id는 뒤 폴더가 덮어쓴다. 덱이 공용 아이콘을
        자기 팔레트로 다시 정의할 수 있게 css_dirs 와 같은 우선 규칙을 따른다.
    [수정시 영향] svg 전체를 복사하도록 바꾸면 주석·스크립트 같은 불필요한 내용이 들어갈 수 있다.
    """
    items, seen = [], {}
    found_dir = False
    for d in dirs:
        if not d.is_dir():
            continue
        for f in sorted(d.glob("*.svg"), key=natural_key):
            found_dir = True
            text = read_utf8(f)
            for m in ICON_ITEM.finditer(text):
                item = m.group(0)
                idm = ID_ATTR.search(item[: item.index(">")])
                if not idm:
                    raise BuildError(f"{f}: id 없는 <{m.group(1)}> 가 있습니다")
                iid = idm.group(1)
                prev = seen.get(iid)
                if prev is not None:
                    if prev[0] == d:
                        raise BuildError(f"아이콘 id 중복: '{iid}' ({prev[1]} 와 {f.name})")
                    items[prev[2]] = item
                    seen[iid] = (d, f.name, prev[2])
                else:
                    seen[iid] = (d, f.name, len(items))
                    items.append(item)
    if not found_dir:
        warnings.append("아이콘 파일을 찾지 못했습니다. <use href> 아이콘은 보이지 않습니다.")
    if not items:
        return ""
    return ('<svg aria-hidden="true" style="position:absolute;width:0;height:0;overflow:hidden"><defs>\n'
            + "\n".join(items) + "\n</defs></svg>")


def collect_slides(files):
    """
    [목적] 슬라이드 조각을 검사하고 이어 붙인다.
    [입력] 조각 파일 경로 목록(이미 정렬된 순서)
    [출력] (이어 붙인 HTML, 슬라이드 개수)
    [주의] 조각 안의 <script> 는 금지한다. 동작은 셸 엔진의 단계 속성으로만 만든다.
    [수정시 영향] 검사를 풀면 덱마다 다른 스크립트가 섞여 엔진·검사기와 충돌할 수 있다.
    """
    parts, count = [], 0
    for f in files:
        text = read_utf8(f)
        n = len(re.findall(r'<section\b[^>]*\bclass="slide[\s"]', text))
        if n == 0:
            raise BuildError(f'{f.name}: <section class="slide …"> 로 시작하는 슬라이드가 없습니다')
        # [이유] 조각 머리 주석의 사용 안내에 "<script> 금지" 같은 글이 있어도 오류로 보지 않도록 주석을 지우고 찾는다
        if re.search(r"<script\b", strip_comments(text), re.I):
            raise BuildError(f"{f.name}: 슬라이드 조각에는 <script> 를 넣을 수 없습니다")
        count += n
        parts.append(f"<!-- ==== {f.name} ==== -->\n" + text.strip() + "\n")
    return "\n".join(parts), count


SEC_TAG = re.compile(r'<section\b[^>]*\bclass="slide[\s"][^>]*>')
TONE_RE = re.compile(r'\bdata-tone="([1-7])"')
DIVIDER_RE = re.compile(r'\bdata-(?:archetype|variant)="part-divider"')
KINDS = ("edu", "product-intro")
ROMAN = ("I", "II", "III", "IV", "V", "VI", "VII")
IMG_SRC_RE = re.compile(r'(<img\b[^>]*?\bsrc=")([^"]+)(")', re.I)
IMAGE_MIMES = {
    ".png": "image/png",
    ".webp": "image/webp",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
}


def inline_local_images(slides_html: str, deck_dir: Path | None) -> str:
    """
    [목적] 슬라이드 조각 안의 로컬 상대 이미지(<img src="assets/shot.png">)를
      base64 data: URI 로 자동 인라인해 단일 HTML 계약을 유지한다.
    [입력] slides_html: 이어 붙인 슬라이드 HTML, deck_dir: 덱 루트 폴더(None 이면 건너뜀)
    [출력] 로컬 이미지가 인라인된 HTML. data:/http(s):/«…» 자리표시는 그대로 둔다.
    [주의] 경로 탈출(.. 으로 덱 폴더 밖 접근)과 없는 파일은 BuildError 로 차단한다.
    """
    if deck_dir is None:
        return slides_html
    root = deck_dir.resolve()
    src_dir = (root / "src").resolve()
    parts_out = []
    pos = 0
    # 주석 안의 <img src="…"> 예시 문구는 건드리지 않는다
    for cm in re.finditer(r"<!--.*?-->", slides_html, re.S):
        parts_out.append(_inline_img_chunk(slides_html[pos:cm.start()], root, src_dir))
        parts_out.append(cm.group(0))
        pos = cm.end()
    parts_out.append(_inline_img_chunk(slides_html[pos:], root, src_dir))
    return "".join(parts_out)


def _inline_img_chunk(chunk: str, root: Path, src_dir: Path) -> str:
    def repl(m):
        prefix, raw_src, suffix = m.group(1), m.group(2).strip(), m.group(3)
        low = raw_src.lower()
        if (not raw_src or low.startswith(("data:", "http://", "https://", "//", "blob:"))
                or PLACEHOLDER in raw_src):
            return m.group(0)
        rel = raw_src.split("?", 1)[0].split("#", 1)[0]
        ext = Path(rel).suffix.lower()
        mime = IMAGE_MIMES.get(ext)
        if not mime:
            return m.group(0)
        # src/ 기준 먼저 찾고, 없으면 덱 루트 기준으로 찾는다(둘 다 덱 폴더 안으로 제한)
        found = None
        for base in (src_dir, root):
            cand = (base / rel).resolve()
            try:
                cand.relative_to(root)
            except ValueError:
                raise BuildError(f"이미지 경로가 덱 폴더 밖을 가리킵니다: {raw_src}")
            if cand.is_file():
                found = cand
                break
        if found is None:
            raise BuildError(f"슬라이드의 로컬 이미지를 찾을 수 없습니다: {raw_src}")
        b64 = base64.b64encode(found.read_bytes()).decode("ascii")
        return f"{prefix}data:{mime};base64,{b64}{suffix}"
    return IMG_SRC_RE.sub(repl, chunk)


def inject_part_breadcrumbs(slides_html: str, parts) -> str:
    """
    [목적] deck.json 'parts' 목록이 있을 때 data-part="1..N" 을 단 슬라이드의 .head 안에
      우상단 파트 진행 표시줄(.ed-parts)을 자동으로 넣는다.
    [입력] slides_html: 슬라이드 HTML, parts: 파트 이름 문자열 리스트(2~7개)
    [출력] .ed-parts 가 채워진 HTML (parts 미지정·data-part="0"·이미 .ed-parts 있음 = 무조작)
    """
    if not parts:
        return slides_html
    out, pos = [], 0
    for m in SEC_TAG.finditer(slides_html):
        open_tag = m.group(0)
        pm = re.search(r'\bdata-part="(\d+)"', open_tag)
        if not pm:
            continue
        pnum = int(pm.group(1))
        if pnum < 1 or pnum > len(parts):
            continue
        close_idx = slides_html.find("</section>", m.end())
        if close_idx < 0:
            continue
        seg = slides_html[m.end():close_idx]
        if 'class="ed-parts"' in seg or "ed-parts" in seg:
            continue
        hm = re.search(r'<div\b[^>]*\bclass="[^"]*\bhead\b[^"]*"[^>]*>', seg)
        if not hm:
            continue
        spans = []
        for idx, label in enumerate(parts, 1):
            rom = ROMAN[idx - 1]
            if idx < pnum:
                spans.append(f'<span class="is-past">{rom}</span>')
            elif idx == pnum:
                spans.append(f'<span class="is-cur">{rom} {html.escape(label)}</span>')
            else:
                spans.append(f'<span>{rom}</span>')
        crumb = '<div class="ed-parts" aria-hidden="true">' + "".join(spans) + '</div>'
        insert_at = m.end() + hm.end()
        out.append(slides_html[pos:insert_at])
        out.append(crumb)
        pos = insert_at
    if pos == 0:
        return slides_html
    out.append(slides_html[pos:])
    return "".join(out)


def propagate_part_tones(slides_html):
    """
    [목적] 파트 구분 장의 data-tone="1..7" 을 그 장부터 다음 파트 구분 장 직전까지
      data-part-tone="N" 으로 퍼뜨린다 — 파트 색이 본문 장의 eyebrow·아젠다 항목색에 이어진다.
    [입력] 이어 붙인 슬라이드 HTML
    [출력] 속성을 심은 HTML (data-tone 사용 장이 하나도 없으면 원문 그대로 — 무조작)
    [주의] 파트 구분 판정은 data-archetype="part-divider" 우선 + data-variant="part-divider" 도 인정.
      톤 없는 구분 장이 나오면 전파를 끊는다. data-tone 은 작가가 단 속성으로 지우지 않는다.
    """
    out, pos, cur, touched = [], 0, None, False
    for m in SEC_TAG.finditer(slides_html):
        tag = m.group(0)
        if cur is not None:
            out.append(slides_html[pos:m.start()])
            # 작가가 직접 단 값은 존중 — 톤 없는 새 구분 장은 이전 파트 톤을 물려받지 않는다
            if 'data-part-tone="' in tag or (DIVIDER_RE.search(tag) and not TONE_RE.search(tag)):
                out.append(tag)
            else:
                out.append(tag[:-1] + f' data-part-tone="{cur}">')
            pos = m.end()
        if DIVIDER_RE.search(tag):
            tm = TONE_RE.search(tag)
            cur = tm.group(1) if tm else None
            if cur is not None:
                if not touched:
                    out.append(slides_html[pos:m.start()])
                    out.append(tag[:-1] + f' data-part-tone="{cur}">')
                    pos = m.end()
                elif 'data-part-tone="' not in tag:
                    out[-1] = tag[:-1] + f' data-part-tone="{cur}">'
                touched = True
    if not touched:
        return slides_html
    out.append(slides_html[pos:])
    return "".join(out)


def build(title, slide_files, css_dirs, icon_dirs, out_path, study=None, resource_pack=None,
          theme=None, arc=None, font=None, family=None, kind=None, parts=None, deck_dir=None):
    """
    [목적] 셸에 제목·CSS·아이콘·슬라이드를 채워 단일 HTML 파일을 쓴다.
    [입력] 제목, 슬라이드 조각 목록, CSS 폴더 목록, 아이콘 폴더 목록, 출력 경로,
      study=deck.json 의 선택 키 summary/glossary (자습 레이어 window.EDU_STUDY 로 주입)
    [출력] (슬라이드 수, 바이트 수, 자리표시 개수, 자리표시가 남은 파일 목록, 경고 목록)
    [연결] main() 의 덱 조립과 갤러리 조립이 함께 쓴다.
    [수정시 영향] 표식 치환 순서를 바꾸면 조각 안에 표식과 같은 글자가 있을 때 잘못 치환될 수 있다.
      그래서 슬라이드를 맨 마지막에 넣는다.
    """
    warnings = []
    assets = BASE / "assets"
    # legacy 전용 선택 키: theme 은 색·비색 토큰 블록(themes.css)을, arc 는 흐름 규칙
    # 인지용 메타를 심는다. 둘 다 팩 덱(resource_pack)과는 함께 쓰지 않는다.
    if theme is not None and (not isinstance(theme, str) or theme not in THEMES):
        raise BuildError(f"deck.json 'theme' 은 다음 중 하나입니다: {', '.join(THEMES)}")
    if arc is not None and (not isinstance(arc, str) or arc not in ARCS):
        raise BuildError(f"deck.json 'arc' 는 다음 중 하나입니다: {', '.join(ARCS)}")
    # font 선택 키(TASK-tools G6): 셸 기본(Pretendard) 외 OFL 글꼴을 실명 @font-face 로 임베드한다.
    if font is not None and (not isinstance(font, str) or font not in FONTS):
        raise BuildError(f"deck.json 'font' 는 다음 중 하나입니다: {', '.join(FONTS)}")
    # 계열(family) 선택 키(P1): <html data-family> 로 심어 families.css 블록이 덮는다.
    # 미지정은 classic — 속성 자체를 심지 않는다(classic 렌더는 그대로).
    # theme 은 classic 경로 전용이라 계열 덱과 함께 쓸 수 없다.
    if family is not None and (not isinstance(family, str) or family not in FAMILIES):
        raise BuildError(f"deck.json 'family' 는 다음 중 하나입니다: {', '.join(FAMILIES)}")
    if family is not None and theme is not None:
        raise BuildError("deck.json 'theme' 은 classic 경로 전용입니다 (family 와 함께 쓸 수 없습니다)")
    if kind is not None and (not isinstance(kind, str) or kind not in KINDS):
        raise BuildError(f"deck.json 'kind' 는 다음 중 하나입니다: {', '.join(KINDS)}")
    if parts is not None:
        if (not isinstance(parts, list) or not (2 <= len(parts) <= len(ROMAN))
                or not all(isinstance(p, str) and p.strip() for p in parts)):
            raise BuildError(f"deck.json 'parts' 는 2~{len(ROMAN)}개의 비어 있지 않은 문자열 배열이어야 합니다")
        parts = [p.strip() for p in parts]
    if resource_pack is not None:
        if theme is not None or arc is not None:
            raise BuildError("deck.json 'theme'·'arc' 는 legacy 경로 전용입니다 (resource_pack 과 함께 쓸 수 없습니다)")
        try:
            pack = validate_selection(resource_pack)
        except PackError as exc:
            raise BuildError(str(exc)) from exc
        shell_path = assets / "pack-shell.html"
        required = [assets / "css" / "pack-runtime.css", assets / "packs" / "base.css",
                    assets / "packs" / pack["design"] / "style.css"]
        for path in [shell_path, *required]:
            if not path.is_file():
                raise BuildError(f"필수 리소스팩 자산이 없습니다: {path}")
        css = "\n".join(read_utf8(path) for path in required) + "\n" + collect_css(css_dirs)
    else:
        shell_path = assets / "shell.html"
        css = collect_css(css_dirs)
    # 프리셋/계열 불일치 방어(P1): style_preset.py 가 만든 classic 프리셋 CSS(preset-css 표식,
    # 계열 표식 없음 = classic 취급)가 non-classic 계열 덱 src/ 에 들어와 있으면 거부한다.
    if family is not None and "preset-css" in css:
        m = re.search(r"preset-css[^\n]*?family\s*=\s*\"?([\w-]+)", css)
        preset_family = m.group(1) if m else "classic"
        if preset_family != family:
            raise BuildError(
                f"classic 전용 프리셋 CSS(src 의 preset-css 생성물)는 family '{family}' 덱에 쓸 수 없습니다 — "
                "style_preset.py --apply 는 classic 덱에만 적용하세요")
    try:
        css += font_css(font)
        if family == "drawing":
            # drawing 계열 제목·키워드 전용 글꼴 — 등록용 @font-face 만 싣는다
            # (본문·숫자 스택은 Pretendard 유지 → font_css 가 아닌 font_face_css).
            css += font_face_css("gowun-batang")
    except ValueError as exc:
        raise BuildError(str(exc)) from exc
    slides_html, count = collect_slides(slide_files)
    slides_html = inline_local_images(slides_html, deck_dir)
    slides_html = inject_part_breadcrumbs(slides_html, parts)
    slides_html = propagate_part_tones(slides_html)
    stack_on = 'data-c="stack"' in strip_comments(slides_html)
    # 표지 아키텍트(ko-cover): 조각이 .ko-cover figure 나 data-cover 속성을 쓸 때만 엔진을 싣는다.
    cover_art_on = re.search(r'class="[^"]*\bko-cover\b|data-cover=', strip_comments(slides_html)) is not None
    if stack_on:
        # 구성도·업무 흐름 부품: 도식이 있는 덱에만 kit 자산을 싣는다(없는 덱은 바이트가 늘지 않는다).
        # data-d 형태 오류는 빌드 실패 — stack_schema.py 가 형식·배치 규칙의 주인이다.
        from stack_schema import check_data_d, StackSchemaError
        for m in re.finditer(r"data-d='([^']*)'", strip_comments(slides_html)):
            try:
                warnings.extend(check_data_d(m.group(1)))
            except StackSchemaError as exc:
                raise BuildError(f"data-c=\"stack\" 데이터 오류: {exc}") from exc
        css += "\n" + read_utf8(assets / "kit" / "patterns.css")
    shell = read_utf8(shell_path)
    for mark in (MARK_TITLE, MARK_CSS, MARK_ICONS, MARK_SLIDES, MARK_STUDY):
        if shell.count(mark) != 1:
            raise BuildError(f"셸 표식 '{mark}' 이 정확히 1번 있어야 합니다 ({shell_path})")
    study_html = ""
    if study:
        # </ 가 들어오면 <script> 가 닫히므로 안전하게 이스케이프한다
        study_html = ('<script>window.EDU_STUDY='
                      + json.dumps(study, ensure_ascii=False).replace("</", "<\\/") + ';</script>')
    out = shell.replace(MARK_TITLE, html.escape(title))
    out = out.replace(MARK_CSS, css)
    out = out.replace(MARK_ICONS, collect_icons(icon_dirs, warnings))
    out = out.replace(MARK_STUDY, study_html)
    out = out.replace(MARK_SLIDES, slides_html)
    if stack_on:
        # 아이콘 사본 → JSON 스크립트, 그 뒤에 부품 스크립트(엔진 스크립트 뒤 body 끝).
        icons = read_utf8(assets / "kit" / "vendor" / "lucide-subset.json").replace("</", "<\\/")
        js = read_utf8(assets / "kit" / "stack.js")
        if "</script" in js.lower():
            raise BuildError("stack.js 에 </script 가 있어 인라인할 수 없습니다")
        out = out.replace("</body>",
                          '<script type="application/json" id="ppt-stack-icons">'
                          + icons + "</script>\n<script>" + js + "</script>\n</body>", 1)
    if cover_art_on:
        # 표지 아키텍트 엔진(assets/js/cover-art.js, ko-document-studio MIT 이식) — 쓴 덱에만
        # 인라인한다(약 85KB). 자가 기동 마운트라 셸 스크립트와 순서·계약 무관하다.
        cover_js = read_utf8(assets / "js" / "cover-art.js")
        if "</script" in cover_js.lower():
            raise BuildError("cover-art.js 에 </script 가 있어 인라인할 수 없습니다")
        out = out.replace("</body>", "<script>\n" + cover_js + "\n</script>\n</body>", 1)
    if resource_pack is not None:
        metadata = html.escape(json.dumps(pack, ensure_ascii=False), quote=True)
        out = out.replace('</head>', f'<meta name="edu-deck-resource-pack" content="{metadata}">\n</head>', 1)
    if theme is not None and theme != "classic":
        # classic 은 속성을 심지 않는다 — 속성 없는 덱은 themes.css 가 아무것도 덮지 않으므로
        # 기존 결과와 완전히 같다. 테마 변수는 이 요소 아래로만 상속된다.
        out, n = re.subn(r'<html\b([^>]*)>', rf'<html\1 data-theme="{html.escape(theme, quote=True)}">', out, count=1)
        if n != 1:
            raise BuildError("셸의 <html> 태그에 data-theme 을 심지 못했습니다")
    if arc is not None:
        out = out.replace('</head>', f'<meta name="edu-deck-arc" content="{html.escape(arc, quote=True)}">\n</head>', 1)
    if font is not None and font != "pretendard":
        # pretendard 는 속성을 심지 않는다 — 셸 기본이므로. data-font 는 문서·검사용 인지 표식이다.
        out, n = re.subn(r'<html\b([^>]*)>', rf'<html\1 data-font="{html.escape(font, quote=True)}">', out, count=1)
        if n != 1:
            raise BuildError("셸의 <html> 태그에 data-font 를 심지 못했습니다")
    if family is not None:
        # classic(family 미지정)은 속성을 심지 않는다 — 속성 없는 덱은 families.css 의
        # [data-family] 블록이 아무것도 덮지 않으므로 기존 결과와 완전히 같다.
        out, n = re.subn(r'<html\b([^>]*)>', rf'<html\1 data-family="{html.escape(family, quote=True)}">', out, count=1)
        if n != 1:
            raise BuildError("셸의 <html> 태그에 data-family 를 심지 못했습니다")
    if kind is not None and kind != "edu":
        # product-intro 등 비교육 장르 표식 — 셸·검사기가 장르별 기본값(자동 완주·3MB 라스터 예산)을 읽는다.
        out = out.replace('</head>', f'<meta name="edu-deck-kind" content="{html.escape(kind, quote=True)}">\n</head>', 1)
        out, n = re.subn(r'<html\b([^>]*)>', rf'<html\1 data-kind="{html.escape(kind, quote=True)}">', out, count=1)
        if n != 1:
            raise BuildError("셸의 <html> 태그에 data-kind 를 심지 못했습니다")
    # 조각 머리 주석 안의 설명 글자는 세지 않는다(화면에 나오지 않으므로)
    holders = len(re.findall(r"«[^»]*»", strip_comments(slides_html)))
    holder_files = [f.name for f in slide_files if PLACEHOLDER in strip_comments(read_utf8(f))]
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(out, encoding="utf-8")
    return count, len(out.encode("utf-8")), holders, holder_files, warnings


SLIDE_TAG = re.compile(r'<section\b[^>]*\bclass="slide[\s"][^>]*>', re.S)


def syllable_count(text: str) -> int:
    """읽기 어림 단위: 한글 음절 글자 수 + 한글 아닌 낱말 수."""
    return len(re.findall(r"[가-힯]", text)) + len(re.findall(r"[A-Za-z0-9]+", text))


def strip_tags(fragment: str) -> str:
    return re.sub(r"<[^>]+>", "", fragment)


def rehearsal_rows(files):
    """조각마다 (제목, data-sec, 노트 본문) 를 뽑는다. 표준 라이브러리만 쓴다."""
    rows = []
    for f in files:
        text = strip_comments(read_utf8(f))
        for m in SLIDE_TAG.finditer(text):
            close = text.find("</section>", m.end())
            seg = text[m.end(): close if close > 0 else len(text)]
            attrs = m.group(0)
            sm = re.search(r'data-sec="([0-9.]+)"', attrs)
            sec = float(sm.group(1)) if sm else None
            tm = re.search(r'class="[^"]*\btitle\b[^"]*"[^>]*>(.*?)</', seg, re.S)
            title = strip_tags(tm.group(1)).strip() if tm else ""
            if not title:
                hm = re.search(r"<h[12][^>]*>(.*?)</h[12]>", seg, re.S)
                title = strip_tags(hm.group(1)).strip() if hm else "(제목 없음)"
            nm = re.search(r'<aside\b[^>]*class="[^"]*\bnotes\b[^"]*"[^>]*>(.*?)</aside>', seg, re.S | re.I)
            notes = re.sub(r"\s+", " ", strip_tags(nm.group(1)).strip()) if nm else ""
            rows.append((title, sec, notes))
    return rows


def write_notes(files, out_md, talk):
    """장마다 번호·제목·예정 초·누적·대본 읽기 어림 초·노트를 마크다운으로 쓴다."""
    rate = (talk or {}).get("rate", 300) or 300
    rows = rehearsal_rows(files)
    acc = 0.0
    lines = ["# 발표 리허설 시트", ""]
    total = (talk or {}).get("total")
    if total:
        t = int(total)
        lines.append(f"- 목표 시간 {t // 60}:{t % 60:02d} · 읽기 속도 {rate}음절/분")
        lines.append("")
    for i, (title, sec, notes) in enumerate(rows, 1):
        acc += sec or 0
        est = round(syllable_count(notes) * 60 / rate) if notes else 0
        m, s = int(acc) // 60, int(acc) % 60
        lines.append(f"## {i}. {title}")
        lines.append(f"- 예정 {int(sec) if sec is not None else '미정'}초 · 누적 {m}:{s:02d} · 대본 읽기 어림 {est}초")
        lines.append("")
        lines.append(notes if notes else "(노트 없음)")
        lines.append("")
    Path(out_md).write_text("\n".join(lines), encoding="utf-8")


def load_deck(deck_dir: Path):
    """deck.json 을 읽고 필수 키(title, output)를 확인한다. output 은 덱 폴더 안의 .html 파일 이름이어야 한다."""
    cfg_path = deck_dir / "deck.json"
    if not cfg_path.is_file():
        raise BuildError(f"{cfg_path} 가 없습니다. 예: {{\"title\": \"폭염 안전 교육\", \"output\": \"폭염-교육자료.html\"}}")
    try:
        cfg = json.loads(read_utf8(cfg_path, bom_ok=True))
    except json.JSONDecodeError as e:
        raise BuildError(f"deck.json 형식 오류: {e}")
    if not isinstance(cfg, dict):
        raise BuildError("deck.json 은 객체여야 합니다")
    if "resource_pack" in cfg:
        try:
            validate_selection(cfg["resource_pack"])
        except PackError as exc:
            raise BuildError(str(exc)) from exc
    for key in ("title", "output"):
        if not isinstance(cfg.get(key), str) or not cfg[key].strip():
            raise BuildError(f"deck.json 에 '{key}' 문자열이 필요합니다")
    name = cfg["output"].strip()
    if "/" in name or "\\" in name or not name.endswith(".html"):
        raise BuildError("deck.json 'output' 은 폴더 없이 .html 파일 이름만 씁니다")
    # 선택 키: 자습 레이어(한 장 요약·용어집)와 발표 타이머(talk)가 읽는다. 형태만 확인하고 내용은 각 문서가 안내한다.
    study = {}
    for key in ("summary", "glossary"):
        if key in cfg and cfg[key] is not None:
            if not isinstance(cfg[key], (dict if key == "summary" else list)):
                raise BuildError(f"deck.json '{key}' 은 {'객체' if key == 'summary' else '배열'}여야 합니다")
            study[key] = cfg[key]
    if cfg.get("talk") is not None:
        if not isinstance(cfg["talk"], dict):
            raise BuildError("deck.json 'talk' 은 객체여야 합니다(예: {\"total\":300,\"rate\":300})")
        study["talk"] = cfg["talk"]
    # legacy 다양성 키: theme(팔레트)·arc(줄거리 인지). 조립 단계에서 구체값을 다시 검증하지만
    # 여기서도 검사해 잘못된 키가 조각 작성 뒤에야 드러나지 않게 한다.
    for key, table in (("theme", THEMES), ("arc", ARCS), ("font", FONTS), ("family", FAMILIES), ("kind", KINDS)):
        if cfg.get(key) is not None and (not isinstance(cfg[key], str) or cfg[key] not in table):
            raise BuildError(f"deck.json '{key}' 은 다음 중 하나입니다: {', '.join(table)}")
    if cfg.get("parts") is not None:
        pts = cfg["parts"]
        if (not isinstance(pts, list) or not (2 <= len(pts) <= len(ROMAN))
                or not all(isinstance(p, str) and p.strip() for p in pts)):
            raise BuildError(f"deck.json 'parts' 는 2~{len(ROMAN)}개의 비어 있지 않은 문자열 배열이어야 합니다")
    if "resource_pack" in cfg and (cfg.get("theme") or cfg.get("arc")):
        raise BuildError("deck.json 'theme'·'arc' 는 legacy 경로 전용입니다 (resource_pack 과 함께 쓸 수 없습니다)")
    if cfg.get("family") is not None and cfg.get("theme") is not None:
        raise BuildError("deck.json 'theme' 은 classic 경로 전용입니다 (family 와 함께 쓸 수 없습니다)")
    return cfg["title"].strip(), name, study


def main(argv=None):
    """
    [목적] 명령줄 진입점. 덱 조립(기본)과 아키타입 갤러리 조립(--gallery)을 고른다.
    [입력] argv: [덱 폴더] 또는 [--gallery 출력 폴더]
    [출력] 종료 코드 0 성공(경고 있을 수 있음), 1 규칙 위반, 2 사용법 오류
    [연결] SKILL.md 의 조립 단계에서 호출한다.
    """
    ap = argparse.ArgumentParser(description="edu-deck-solo 슬라이드 조각을 단일 HTML 덱으로 조립합니다.")
    ap.add_argument("deck_dir", nargs="?", help="deck.json 과 src/ 가 있는 덱 폴더")
    ap.add_argument("--gallery", metavar="OUT_DIR", help="assets/snippets 전체를 OUT_DIR/gallery.html 로 조립")
    ap.add_argument("--notes", metavar="OUT.md", help="장별 발표 리허설 시트(번호·제목·예정·누적·대본 어림·노트)를 OUT.md 로 씁니다")
    args = ap.parse_args(argv)
    if bool(args.deck_dir) == bool(args.gallery):
        ap.print_usage(sys.stderr)
        print("덱 폴더 또는 --gallery 중 하나만 지정하세요.", file=sys.stderr)
        return 2
    try:
        if args.gallery:
            files = sorted((BASE / "assets" / "snippets").glob("*.html"), key=natural_key)
            if not files:
                raise BuildError("assets/snippets 에 조각이 없습니다")
            out_path = Path(args.gallery).resolve() / "gallery.html"
            result = build("edu-deck-solo 아키타입 갤러리", files,
                           [BASE / "assets" / "css"], [BASE / "assets" / "icons"], out_path)
        else:
            deck_dir = Path(args.deck_dir).resolve()
            title, name, study = load_deck(deck_dir)
            src = deck_dir / "src"
            files = sorted(src.glob("*.html"), key=natural_key) if src.is_dir() else []
            if not files:
                raise BuildError(f"{src} 에 슬라이드 조각(*.html)이 없습니다")
            out_path = deck_dir / name
            cfg = json.loads(read_utf8(deck_dir / "deck.json", bom_ok=True))
            pack = cfg.get("resource_pack")
            css_dirs = [src] if pack is not None else [BASE / "assets" / "css", src]
            # 팩 덱도 공용 아이콘 묶음을 쓸 수 있다(레거시 CSS 는 섞지 않되 아이콘은 허용)
            icon_dirs = [BASE / "assets" / "icons", src]
            result = build(title, files, css_dirs, icon_dirs, out_path,
                           study=study, resource_pack=pack,
                           theme=cfg.get("theme"), arc=cfg.get("arc"),
                           font=cfg.get("font"), family=cfg.get("family"),
                           kind=cfg.get("kind"), parts=cfg.get("parts"),
                           deck_dir=deck_dir)
            if args.notes:
                write_notes(files, args.notes, cfg.get("talk") or study.get("talk"))
    except (BuildError, OSError) as e:
        print(f"ERROR  {e}", file=sys.stderr)
        return 1
    count, size, holders, holder_files, warnings = result
    for w in warnings:
        print(f"WARN   {w}")
    if holders and not args.gallery:
        print(f"WARN   자리표시 «…» {holders}개가 남았습니다: {', '.join(holder_files)}")
    print(f"OK     {out_path}  slides={count}  bytes={size}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
