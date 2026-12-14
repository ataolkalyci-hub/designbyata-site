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
        page.goto(ROOT + '/' + locale + 'projects/', wait_until='domcontentloaded')
        link = page.locator('a.card[href^="/demo-kaya/"]')
        expect(link).to_have_count(1)
        assert link.get_attribute('href').endswith('?lang=' + ('tr' if locale == 'tr/' else 'en'))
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
    expect(lens).to_have_attribute('data-scene', 'pool', timeout=9000)
    expect(lens).to_have_attribute('data-scene', 'lounge', timeout=16000)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=shutil.which('chromium'))
        check(browser)
        browser.close()
        print('Kaya Evi checks passed')
