"""Browser QA and genuine screen-recorded silent tutorials for science roulette.
Run from repository root: python -m pip install playwright
python -m playwright install chromium
python tests/browser_qa.py [--videos]
Requires ffmpeg only for videos. All test data are synthetic and isolated.
"""
import argparse
import contextlib
import functools
import http.server
import json
import os
from pathlib import Path
import subprocess
import tempfile
import threading
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "qa-output"
STD = "manabitane.science-roulette.v1"
FLEX = "manabitane.science-roulette.flex.v1"
WIDTHS = [320, 375, 390, 768, 1024, 1440]
checks = []
errors = []


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


@contextlib.contextmanager
def serve():
    with tempfile.TemporaryDirectory() as temp:
        parent = Path(temp)
        (parent / "science_roulette").symlink_to(ROOT, target_is_directory=True)
        (parent / "other-app").mkdir()
        (parent / "other-app" / "index.html").write_text("other-app sentinel", encoding="utf-8")
        handler = functools.partial(QuietHandler, directory=temp)
        server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield "http://127.0.0.1:" + str(server.server_port) + "/science_roulette/"
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


def check(value, name):
    assert value, name
    checks.append(name)


def get_state(page, key):
    return page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", key)


def click(page, selector):
    page.locator(selector).click()


def class_select(page, name):
    if not page.locator("#class-choices").is_visible():
        click(page, "#toggle-classes")
    page.locator('#class-choices button[data-choice="' + name + '"]').click()
    expect(page.locator("#current-class")).to_have_text(name)


def overflow(page, name):
    check(page.evaluate("document.documentElement.scrollWidth <= innerWidth + 1"), name + ": no horizontal overflow")


def attach_errors(page, label):
    page.on("pageerror", lambda exc: errors.append(label + ": " + str(exc)))


def projection_fullscreen(page, dialog, close_selector, name, key):
    button = page.locator(dialog + " [data-fullscreen-toggle]")
    stage = page.locator(dialog + " [data-projection-stage]")
    before = get_state(page, key)
    expect(button).to_contain_text("全画面表示")
    check(button.bounding_box()["height"] >= 48, name + " fullscreen target")
    button.click()
    page.wait_for_function("(selector) => document.fullscreenElement === document.querySelector(selector)", arg=dialog + " [data-projection-stage]")
    expect(button).to_contain_text("全画面解除")
    expect(button).to_have_attribute("aria-pressed", "true")
    # Verify a real click hits the button while the stage is in the browser top layer.
    check(button.evaluate("(b) => {const r=b.getBoundingClientRect();return b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}"), name + " fullscreen controls clickable")
    page.screenshot(path=str(OUT / (name + "-fullscreen.png")))
    button.click()
    page.wait_for_function("document.fullscreenElement === null")
    expect(button).to_contain_text("全画面表示")
    check(stage.is_visible(), name + " exit keeps projection open")
    button.click()
    page.wait_for_function("Boolean(document.fullscreenElement)")
    page.locator(close_selector).click()
    page.wait_for_function("document.fullscreenElement === null")
    expect(page.locator(dialog)).to_be_hidden()
    check(get_state(page, key) == before, name + " data unchanged by fullscreen")


def standard(page, url):
    page.goto(url)
    expect(page.locator("#roles .role-row")).to_have_count(4)
    page.locator("#settings summary").click()
    page.locator("#no-motion").check()
    records = []
    for i in range(4):
        click(page, '[data-mode="rotation"]')
        expect(page.locator("#result")).to_be_visible()
        cards = page.locator("#result-cards .member-number").all_text_contents()
        check(len(cards) == len(set(cards)) == 4, "standard round " + str(i + 1) + " unique")
        records.append(cards)
        click(page, "#back")
    for i in range(4):
        check(len({r[i] for r in records}) == 4, "standard role " + str(i + 1) + " rotation")
    click(page, "#last-result")
    expect(page.locator("#result")).to_be_visible()
    click(page, "#project")
    expect(page.locator("#projection")).to_be_visible()
    projection_fullscreen(page, "#projection", '#projection [data-close="projection"]', "standard", STD)
    click(page, "#back")
    before = get_state(page, STD)
    check(bool(before), "standard local storage")
    return before


def flexible(page, url, before):
    page.goto(url + "flexible.html")
    expect(page.locator("#class-choices")).to_be_hidden()
    class_select(page, "5年1組")
    page.locator("#unit-name").fill("物のとけ方")
    page.locator("#unit-name").press("Tab")
    click(page, '#attendance button[data-member="2"]')
    expect(page.locator("#attendance-summary")).to_contain_text("出席 3人")
    class_select(page, "5年1組")
    expect(page.locator("#attendance-summary")).to_contain_text("出席 3人")
    check(True, "same class retains absences")
    click(page, "#draw")
    expect(page.locator("#flex-result")).to_be_visible()
    check("2番" not in page.locator("#flex-results .member-number").all_text_contents(), "absent member excluded")
    first = get_state(page, FLEX)
    check(first["classes"]["5年1組"]["history"][0]["unit"] == "物のとけ方", "unit history")
    click(page, "#project-flex")
    expect(page.locator("#flex-project-dialog")).to_be_visible()
    projection_fullscreen(page, "#flex-project-dialog", "#close-flex-project", "flexible", FLEX)
    with page.expect_download() as item:
        click(page, "#csv-flex")
    csv = Path(item.value.path()).read_text(encoding="utf-8-sig")
    check("物のとけ方" in csv and "予想発表" in csv, "download CSV contents")
    page.pdf(path=str(OUT / "flexible-print.pdf"), format="A4", print_background=True)
    check((OUT / "flexible-print.pdf").stat().st_size > 1000, "print PDF generated")
    click(page, "#return-config")
    click(page, "#flex-latest")
    expect(page.locator("#flex-result")).to_be_visible()
    check(get_state(page, FLEX)["classes"]["5年1組"]["history"] == first["classes"]["5年1組"]["history"], "reopen without redraw")
    click(page, "#return-config")
    click(page, '[data-scope="batch"]')
    click(page, '#group-count button[data-choice="2"]')
    click(page, '#group-tabs button[data-choice="0"]')
    click(page, '#attendance button[data-member="2"]')
    click(page, '#group-tabs button[data-choice="1"]')
    click(page, '#attendance button[data-member="3"]')
    click(page, '#sizes button[data-choice="5"]')
    click(page, '#extra-roles button[data-role="equipment"]')
    page.once("dialog", lambda dialog: dialog.accept())
    click(page, "#apply-structure")
    click(page, '#group-tabs button[data-choice="0"]')
    expect(page.locator('#attendance button[data-member="2"]')).to_have_attribute("aria-pressed", "true")
    expect(page.locator('#attendance button[data-member="3"]')).to_have_attribute("aria-pressed", "false")
    check(True, "copy structural settings does not spread absences")
    click(page, '#effect-choices button[data-effect="reveal"]')
    click(page, "#draw")
    expect(page.locator("#flex-result")).to_be_visible(timeout=10000)
    expect(page.locator("#flex-results .group-result")).to_have_count(2)
    click(page, "#return-config")
    check(get_state(page, STD) == before, "standard data byte-equivalent as JSON")
    page.reload()
    expect(page.locator("#attendance-summary")).to_contain_text("欠席 0人")
    click(page, "#flex-latest")
    expect(page.locator("#flex-result")).to_be_visible()
    click(page, "#return-config")
    check(True, "reload clears current absences and retains latest result")


def offline(page, context, url):
    page.goto(url)
    page.evaluate("navigator.serviceWorker.ready.then(() => true)")
    page.reload()
    page.wait_for_function("Boolean(navigator.serviceWorker.controller)")
    expect(page.locator("#pwa-status")).to_contain_text("オフライン利用準備済み", timeout=15000)
    page.evaluate("caches.open('other-app-qa-sentinel').then(() => true)")
    context.set_offline(True)
    try:
        page.goto(url)
        expect(page.locator("#setup")).to_be_visible()
        click(page, '[data-mode="random"]')
        expect(page.locator("#result")).to_be_visible(timeout=10000)
        page.goto(url + "flexible.html")
        expect(page.locator("#config-view")).to_be_visible()
        click(page, "#draw")
        expect(page.locator("#flex-result")).to_be_visible(timeout=10000)
        page.goto(url + "guide.html")
        expect(page.locator("h1")).to_have_text("理科の班活動に使う")
        check(True, "offline standard, flexible and guide")
        check("other-app-qa-sentinel" in page.evaluate("caches.keys()"), "unrelated cache retained")
    finally:
        context.set_offline(False)


def viewports(browser, url):
    for width in WIDTHS:
        context = browser.new_context(viewport={"width": width, "height": 900}, reduced_motion="reduce")
        page = context.new_page()
        attach_errors(page, "viewport " + str(width))
        try:
            page.goto(url)
            expect(page.locator("#setup")).to_be_visible()
            overflow(page, "standard " + str(width))
            page.screenshot(path=str(OUT / ("standard-" + str(width) + ".png")), full_page=True)
            for b in page.locator("[data-mode]").all():
                box = b.bounding_box()
                check(box and box["height"] >= 48 and box["width"] >= 48, "standard target " + str(width))
            click(page, '[data-mode="random"]')
            expect(page.locator("#result")).to_be_visible()
            overflow(page, "standard result " + str(width))
            page.goto(url + "flexible.html")
            expect(page.locator("#class-choices")).to_be_hidden()
            overflow(page, "flex setup " + str(width))
            page.screenshot(path=str(OUT / ("flexible-" + str(width) + ".png")), full_page=True)
            click(page, "#toggle-classes")
            overflow(page, "class choices " + str(width))
            click(page, "#toggle-classes")
            click(page, "#draw")
            expect(page.locator("#flex-result")).to_be_visible()
            overflow(page, "flex result " + str(width))
        finally:
            context.close()


def caption(page, message):
    page.evaluate("""message => {
      document.querySelectorAll('[data-qa-caption]').forEach(e=>e.remove());
      const bar=document.createElement('div');bar.dataset.qaCaption='1';bar.textContent=message;
      Object.assign(bar.style,{position:'fixed',bottom:'0',left:'0',right:'0',padding:'16px 26px',
        color:'#fff',background:'#182447',font:'bold 24px sans-serif',textAlign:'center',
        zIndex:'2147483647',pointerEvents:'none',boxShadow:'0 -3px 8px #0002'});
      (document.querySelector('dialog[open]')||document.body).append(bar);
    }""", message)
    page.wait_for_timeout(1700)


def tutorial(browser, url, name, steps):
    raw = OUT / "recordings"
    raw.mkdir(exist_ok=True)
    context = browser.new_context(viewport={"width": 1280, "height": 800},
        record_video_dir=str(raw), record_video_size={"width": 1280, "height": 800})
    page = context.new_page()
    attach_errors(page, "video " + name)
    video = page.video
    try:
        steps(page, url)
    finally:
        context.close()
    source = video.path()
    target = OUT / (name + ".mp4")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(source), "-an",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(target)], check=True)
    check(target.stat().st_size > 1000, "tutorial MP4 " + name)


def demo_standard(page, url):
    page.goto(url)
    caption(page, "いつもの4人班：4回ですべての役割を経験")
    click(page, '[data-mode="rotation"]')
    expect(page.locator("#result")).to_be_visible(timeout=10000)
    caption(page, "結果を確認。4人の役割に重複がありません")
    click(page, "#project")
    caption(page, "大型モニターでみんなに役割を見せる")
    page.keyboard.press("Escape")


def demo_absence(page, url):
    page.goto(url + "flexible.html")
    caption(page, "人数・欠席対応：必要なときだけ設定を変更")
    click(page, '#attendance button[data-member="2"]')
    caption(page, "欠席番号を押すと、抽選対象から外れます")
    click(page, "#draw")
    expect(page.locator("#flex-result")).to_be_visible()
    caption(page, "3人でも理科の4役割を分担できます")


def demo_batch(page, url):
    page.goto(url + "flexible.html")
    class_select(page, "5年1組")
    page.locator("#unit-name").fill("物のとけ方")
    page.locator("#unit-name").press("Tab")
    caption(page, "クラスと単元を選択（児童名は不要）")
    click(page, '[data-scope="batch"]')
    click(page, '#group-count button[data-choice="2"]')
    caption(page, "全班をまとめて抽選。班ごとに設定できます")
    click(page, "#draw")
    expect(page.locator("#flex-result")).to_be_visible()
    caption(page, "全班の結果を確認。印刷・CSV保存もできます")
    click(page, "#return-config")
    click(page, "#flex-latest")
    caption(page, "次の授業でも前回の結果を呼び出せます")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--videos", action="store_true")
    args = parser.parse_args()
    OUT.mkdir(exist_ok=True)
    try:
        with serve() as url, sync_playwright() as playwright:
            executable = os.environ.get("CHROMIUM_EXECUTABLE")
            browser = playwright.chromium.launch(**({"executable_path": executable} if executable else {}))
            try:
                context = browser.new_context(viewport={"width": 1280, "height": 900}, reduced_motion="reduce", accept_downloads=True)
                try:
                    page = context.new_page()
                    attach_errors(page, "integration")
                    before = standard(page, url)
                    flexible(page, url, before)
                    offline(page, context, url)
                finally:
                    context.close()
                viewports(browser, url)
                if args.videos:
                    for name, demo in [("01-standard", demo_standard), ("02-absence", demo_absence), ("03-batch-history", demo_batch)]:
                        tutorial(browser, url, name, demo)
                check(not errors, "no page errors")
            finally:
                browser.close()
    finally:
        (OUT / "results.json").write_text(json.dumps({"passed_assertions": checks, "page_errors": errors}, ensure_ascii=False, indent=2), encoding="utf-8")
    print("PASS:", len(checks), "browser checks")


if __name__ == "__main__":
    main()
