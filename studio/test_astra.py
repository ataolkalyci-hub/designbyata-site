"""Run with Python Playwright and the repository served on port 3000."""
import os
import shutil
from playwright.sync_api import expect, sync_playwright

BASE = os.getenv('ASTRA_URL', 'http://127.0.0.1:3000/demo-astra/').rstrip('/') + '/'
PAGES = ['home', 'architecture', 'interiors', 'location', 'contact']


def check_tour(browser):
    page = browser.new_page(viewport={'width': 390, 'height': 844}, has_touch=True,
                            is_mobile=True, reduced_motion='reduce')
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))

    def menu(selector):
        page.locator('#menu').tap()
        expect(page.locator('#directory .routes a')).to_have_count(6)
        page.locator('#directory ' + selector).tap()

    def expect_view(key):
        expect(page.locator('main')).to_have_attribute('data-view', key)
        expect(page.locator('#tour')).to_have_count(1)
        expect(page.locator('#look canvas')).to_be_in_viewport()
        assert page.evaluate("window.viewer === document.querySelector('#look canvas')")
        expect(page.locator('[data-stop=room]')).to_have_attribute('aria-pressed', 'true')

    page.goto(BASE + '?lang=en#tour')
    page.locator('[data-stop=room]').tap()
    expect(page.locator('#look canvas')).to_be_visible()
    page.evaluate("window.viewer = document.querySelector('#look canvas')")
    expect_view('home')
    page.locator('#look').press('ArrowRight')
    page.locator('#look').press('+')
    for key in PAGES[1:]:
        menu(f'[data-page={key}]')
        expect(page.locator('main')).to_have_attribute('data-view', key)
        menu('[data-tour-link]')
        page.locator('.lang').tap()
        expect_view(key)
        assert f'/{key}/' in page.url
    for key in reversed(PAGES[:-1]):
        page.go_back()
        expect_view(key)
    expect(page.locator('#back')).to_have_count(0)

    # Every direct entry offers all destinations, including the local tour.
    for key in PAGES[1:]:
        page.goto(BASE + key + '/#tour')
        expect(page.locator('#look canvas')).to_be_in_viewport()
        menu('[data-page=home]')
        expect(page).to_have_url(BASE)
        expect(page.locator('#back')).to_have_count(0)
    assert not errors, errors
    page.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        chromium = playwright.chromium.launch(executable_path=shutil.which('chromium'))
        check_tour(chromium)
        chromium.close()
        print('Villa Astra navigation OK')
