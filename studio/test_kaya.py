"""Playwright checks for the static Kaya Evi demo. Run a local HTTP server from the repo root."""
import os
import shutil
from playwright.sync_api import sync_playwright, expect

ROOT = os.getenv('KAYA_ROOT', 'http://127.0.0.1:3000').rstrip('/')
SCENES = ['pool', 'lounge', 'kitchen', 'suite', 'bath', 'terrace']


def check(browser):
    page = browser.new_page(viewport={'width': 390, 'height': 844},
                            reduced_motion='reduce', is_mobile=True, has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('response', lambda res: errors.append(res.url) if res.status >= 400 else None)
    for locale in ('', 'tr/', 'fr/', 'es/', 'pt/', 'de/'):
        destination = '/demo-kaya/?lang=' + ('tr' if locale == 'tr/' else 'en')
        for path in ('', 'projects/'):
            page.goto(ROOT + '/' + locale + path, wait_until='domcontentloaded')
            shortcut = page.locator('a.latest')
            expect(shortcut).to_have_attribute('href', destination)
            expect(shortcut).to_be_in_viewport(ratio=1)
            cards = page.locator('.collection a.card')
            expect(cards.first).to_have_attribute('href', destination)
            expect(page.locator('.card[href^="/demo-kaya/"]')).to_have_count(1)
    page.goto(ROOT + '/demo-kaya/?lang=en')
    lens = page.locator('#lens')
    expect(lens).to_have_attribute('data-phase', '100')
    # A tap while the default room is still downloading must take precedence.
    pending = []
    page.route('**/images/lounge.webp', lambda route: pending.append(route), times=1)
    page.locator('#sections').tap()
    page.locator('#directory a[href="#tour"]').tap()
    expect(page.locator('#viewer canvas')).to_have_count(1)
    for i, scene in enumerate(SCENES, 1):
        button = page.locator(f'.rooms [data-room="{i}"]')
        if i == 1:
            for _ in range(50):
                if pending:
                    break
                page.wait_for_timeout(40)
            assert pending, 'The default tour room was not requested'
        button.tap()
        expect(lens).to_have_attribute('data-scene', scene)
        if i == 1:
            pending[0].continue_()
            page.wait_for_function("() => performance.getEntriesByType('resource').some(r => r.name.endsWith('/lounge.webp'))")
            page.wait_for_timeout(150)
            expect(lens).to_have_attribute('data-scene', scene)
        expect(button).to_have_attribute('aria-pressed', 'true')
    expect(page.locator('.letter-flight')).to_have_count(0)
    page.locator('.lang').tap()
    expect(page.locator('#room')).to_have_text('Teras')
    expect(lens).to_have_attribute('data-scene', 'terrace')
    page.locator('#sections').tap()
    page.locator('#directory [data-room="0"]').tap()
    expect(page.locator('#screen canvas')).to_have_count(1)
    expect(lens).to_have_attribute('data-scene', 'front')
    page.emulate_media(reduced_motion='no-preference')
    page.reload()
    page.wait_for_selector('#lens.live')
    assert page.evaluate("""async () => {
        const m = await import('./site.js');
        return m.construction(Array(3).fill(document.querySelector('.poster'))).layers;
    }""") == 100
    expect(lens).to_have_attribute('data-phase', '100', timeout=16000)
    # Follow the automatic tour to the terrace, then back to the completed
    # exterior and the next lap. No taps or scrolling are needed.
    for scene in [*SCENES, 'front', 'pool']:
        expect(lens).to_have_attribute('data-scene', scene, timeout=22000)
        expect(lens).to_have_attribute('data-phase', '100')
        expect(page.locator('.letter-flight[data-source="room"]')).to_have_count(1)
    page.evaluate("scrollTo({top: innerHeight * .55, behavior: 'instant'})")
    expect(page.locator('#letters')).to_be_visible()
    for selector, source in [('.matter h2', 'stone'), ('#tour-title', 'tour'), ('footer span', 'signature')]:
        page.locator(selector).evaluate("el => el.scrollIntoView({block:'center',behavior:'instant'})")
        expect(page.locator(f'.letter-flight[data-source="{source}"]')).to_have_count(1)
    page.wait_for_timeout(1850)
    expect(page.locator('.letter-flight')).to_have_count(0)
    expect(page.locator('#viewer #lens')).to_have_count(1)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        check(browser)
        browser.close()
        print('Kaya Evi checks passed')
