"""Generate the static studio site. Run python3 studio/build.py from the checkout."""

from pathlib import Path
from html import escape
import json

root = Path(__file__).resolve().parents[1]
languages = dict(en="English", tr="Türkçe", de="Deutsch", es="Español", fr="Français", pt="Português")
paths = dict(
    home="",
    projects="projects/",
    flag="projects/aston-martin-residences/",
    services="services/",
    about="about/",
    enquiry="enquiry/",
)
domain = "https://designbyata.com"
title = "Aston Martin Residences Miami"
# Name, route, collection, available languages, small image and width, large image and dimensions.
demo = {
    "kaya": ("Kaya Evi", "kaya", "property", ("tr", "en"), "front-760", 760, "front", 1586, 992),
    "astra": ("Villa Astra", "astra", "property", ("tr", "en"), "coast-760", 760, "coast", 1672, 941),
    "nacar": ("Nácar", "residences", "property", ("en", "tr", "es"), "bay-760", 760, "bay-1672", 1672, 941),
    "nella": ("Nella", "sailing", "leisure", ("en", "tr", "es"), "deck-860", 860, "deck-1672", 1672, 941),
    "miralba": ("Miralba", "atelier", "retail", ("en", "tr", "es"), "cover-760", 760, "cover-1672", 1672, 941),
    "caliza": ("Caliza Gallery", "gallery", "art", ("en", "es"), "opening-920", 920, "opening", 1672, 941),
    "aurelo": ("Aurelo Motors", "dealership", "retail", ("en",), "roma-bay-760", 760, "roma-bay", 1774, 887),
    "olive": ("Olive & Ember", "restaurant", "leisure", ("en",), "hero-small", 736, "hero", 1440, 960),
    "fade": ("Fade & Co.", "barbershop", "grooming", ("en",), "hero-small", 736, "hero", 1440, 960),
    "seven": ("Seven Barbershop", "seven-barbershop", "grooming", ("es","en"), "sillon-480", 480, "sillon-1600", 1600, 959),
}
# The second exposure in each study is fetched only once the cover is on screen.
studies = {
    "kaya": ("lounge-760", 760, 380, "lounge", 1774),
    "astra": ("pool-760", 760, 428, "pool", 1672),
    "nacar": ("suite-760", 760, 507, "suite-1536", 1536),
    "nella": ("wind-650", 650, 812, "wind-830", 830),
    "miralba": ("bench-790", 790, 527, "bench-1536", 1536),
    "caliza": ("studio-920", 920, 613, "studio", 1536),
    "aurelo": ("roma-detail-720", 720, 589, "roma-detail-1200", 1200),
    "olive": ("oven", 621, 621, "", 0),
    "fade": ("tools", 621, 621, "", 0),
    "seven": ("salon-480", 480, 231, "salon-1360", 1360),
}
elevation = (root / "studio/elevation.svg").read_text()
categories = ("all", "property", "art", "leisure", "retail", "grooming")


def url(page, loc):
    return "/" + (loc + "/" if loc != "en" else "") + paths[page]


strings = {l: {} for l in languages}
for line in (root / "studio/copy.txt").read_text().splitlines():
    if not line or line.startswith("#"):
        continue
    k, *values = line.split("|")
    assert len(values) == 6 and all(values) and k not in strings["en"], k
    for loc, value in zip(languages, values):
        strings[loc][k] = value


def photo(name, alt=None, kind="photo", size="50vw", early=False):
    if name == "entry":
        return f'<span data-drift="0" class="photo entry"><img src="/assets/media/entry.webp" width="1672" height="941" loading="lazy" alt="{escape(c[name])}"></span>'
    hero = name in ["shore", "sail"]
    widths = [1280, 1920, 2116] if hero else [768, 1280, 1920]
    w, h = (2116, 743) if hero else (1280, 853 if name == "detail" else (640 if name == "bay" else 720))
    sizes = "(max-width:760px) 100vw, " + size if kind != "base" else "max(100vw, 260svh)"
    if kind == "terrace-view":
        sizes = "(max-width:760px) 140vw, (max-width:1040px) 90vw, 76vw"
    elif kind == "bay-print":
        sizes = "(max-width:580px) 160vw, 100vw"
    if kind == "plate-view":
        sizes = "(max-width: 760px) 96vw, 54vw" if hero else "(max-width: 760px) 65vw, 32vw"
    elif hero and kind != "base":
        # A wide panorama fills a nearly square opening. Account for the image outside its crop.
        sizes = "(max-width: 760px) 228vw, (max-aspect-ratio: 4/5) and (max-width: 1050px) 228vw, 117vw"
    srcset = ", ".join(f"/assets/media/{name}-{i}.webp {i}w" for i in widths)
    load = (
        'fetchpriority="high"' if kind == "base" else ("" if early else 'loading="lazy" fetchpriority="low"')
    )
    scene = dict(shore="shore", sail="sail", bay="bay", hero="terrace", pool="pool").get(name)
    motion = 'data-drift="0" data-parallax="0"' if not scene else f'data-drift="0.05" data-parallax="0.02" data-shimmer="{scene}"'
    return f'<span {motion} class="{kind} {name if name!="hero" else "shot-hero"}"><img src="/assets/media/{name}-{w}.webp" width="{w}" height="{h}" srcset="{srcset}" sizes="{sizes}" alt="{escape(alt or c[name])}" {load}></span>'


def action(kind="info", ghost=False):
    suffix = "?package" if kind == "package" else ""
    return f'<a class="btn{" ghost" if ghost else ""}" href="{link("enquiry")}{suffix}">{c[kind]}</a>'


def heading(key, imprint=None):
    first, second = c[key].split("/")
    tag = "span" if key == "headline" else "em"
    source = f' data-imprint="{imprint}"' if imprint else ""
    return f"<h1{source}><span>{first}</span> <{tag}>{second}</{tag}></h1>"


def brand():
    return f"""<a class="brand" href="{link('home')}" aria-label="DesignByAta · {c['home']}">
    <svg viewBox="0 0 60 48" width="52" height="42" fill="currentColor" aria-hidden="true">
    <path d="M3 41h6L26 3h1l17 38h5v1H32v-1h6L24 10 11 41h6v1H3z"/>
    <path fill-rule="evenodd" d="M20 36V12h18C64 12 64 37 39 37H16v-1zm4 0h14C57 36 57 13 38 13H24z"/>
    </svg>DesignByAta</a>"""


def nav(pages, directory=False):
    return "".join(
        f'<a href="{link(k)}"'
        + (' aria-current="page"' if page == k or page == "flag" and k == "projects" else "")
        + (f"><span>{c[k]}</span></a>" if directory else f">{c[k]}</a>")
        for k in pages
    )


def langlist():
    return (
        '<div class="locales">'
        + "".join(
            f'<a href="{url(page,l)}" lang="{l}" hreflang="{l}"'
            + (' aria-current="true"' if lang == l else "")
            + f">{v}</a>"
            for l, v in languages.items()
        )
        + "</div>"
    )


def header():
    return f"""<header><a class="skip" href="#main">{c['skip']}</a><div class="rail head">{brand()}
    <nav aria-label="{c['mainNav']}">{nav(["projects","services","about"])}</nav>
    <div class="tools">
      <details class="picker" name="masthead"><summary aria-label="{lang.upper()} · {c['language']} · {languages[lang]}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></svg>{lang.upper()}</summary>
      {langlist()}</details>
{'      '+action('enquiry') if page!='enquiry' else ''}
      <details class="menu" name="masthead"><summary><span class="sr">{c['menu']}</span><span class="dismiss">{c['close']}</span><i aria-hidden="true"></i></summary>
      <div class="panel"><div class="directory">
        <nav aria-label="{c['menu']}">{nav(["home","projects","services","about","enquiry"], directory=True)}</nav>
        <span class="inlet" aria-hidden="true"><i class="sloop"></i></span>
      </div>{langlist()}</div></details>
    </div></div></header>"""


def contact():
    return """<div class="contact"><a href="mailto:hello@designbyata.com">hello@designbyata.com</a>
    <a href="https://wa.me/17863651539">WhatsApp &nbsp;+1 786 365 1539</a></div>"""


def waterfront():
    # An ink line on the same datum as the footer rule.
    return """<div class="waterfront" aria-hidden="true">
      <span class="coastline"></span><span class="launch"></span>
    </div>"""


def footer():
    return f"""<footer><div class="rail">
    <div class="bottom">{brand()}{contact() if page != "enquiry" else ""}<nav aria-label="{c['footerNav']}">{nav(["projects","services","about","enquiry"])}</nav></div>
    {waterfront()}<div class="legal"><small>© <span data-year>2026</span> DesignByAta</small><small>Miami, FL</small></div>
    </div></footer>"""


def cinema(flag=False):
    content = "<h1><span>Aston Martin</span> <span>Residences Miami</span></h1>" if flag else heading("headline")
    elements = '<i class="veil"></i><i class="sky-a"></i><i class="sky-b"></i><i class="glass"><i></i></i><i class="tide"></i>'
    marine = '<i class="yacht"></i><canvas class="flock" width="480" height="180"></canvas>'
    opening = "" if flag else '<div class="drawing" aria-hidden="true"><img class="paper" width="680" height="1230" alt="" src="/assets/media/shore-elevation.svg"></div>'
    cta = action("package", True) if flag else f"""<a class="enter-view" href="#walkthrough">
    <svg aria-hidden="true" viewBox="0 0 54 34" width="54" height="34" fill="none" stroke="currentColor" stroke-width="1.35">
    <path d="M25 26C12 26 3 22 3 17S14 8 27 8s24 4 24 9c0 3-4 6-11 7.5"/>
    <path class="turn-tip" d="m19 20 6 6-6 6"/><path class="sight" d="M27 3v14"/></svg>
    <span>{c["explore"]}</span></a>"""
    return f"""<section class="hero {'flag' if flag else 'home'}" id="start">
    <div class="scene"><div class="camera"><div class="plate">
    {photo('sail' if flag else 'shore',kind='base')}
    <div class="effects" aria-hidden="true">{elements}</div>{opening}</div>
    <div class="traffic" aria-hidden="true">{marine}</div></div></div>
    <div class="rail"><div class="caption">{content}
    <p class="lead">{c['notice' if flag else 'lead']}</p>
    {cta}
    </div>{'' if flag else latest()}</div></section>"""


def card(k):
    name, slug, category, locales, small, low, large, width, height = demo[k]
    base = f"/demo-{slug}/media/" if k == "astra" else f"/demo-{slug}/images/"
    selected = lang if lang in locales else "en"
    landing = f"?lang={selected}" if selected != "en" or locales[0] != "en" else ""
    available = " / ".join(loc.upper() for loc in locales)
    detail, dw, dh, full, fw = studies[k]
    choice = f' srcset="{base}{detail}.webp {dw}w, {base}{full}.webp {fw}w"' if full else ""
    # object-fit: cover on a tall phone crop needs the full width of the
    # uncropped landscape photograph, including the small camera drift.
    mobile = {"caliza": 145, "miralba": 155, "nella": 140, "nacar": 130, "aurelo": 130,
              "astra": 112, "fade": 120}.get(k, 106)
    def sizes(narrow, wide):
        return f"(max-width:760px) {narrow}vw, (max-aspect-ratio:4/5) and (max-width:1050px) {narrow}vw, {wide}vw"
    cover_sizes = sizes(mobile, 62 if k == "aurelo" else 53)
    shore = f' data-shore="{k}"' if k in ("kaya", "astra", "nacar", "nella") else ""
    return f"""<a class="card" data-category="{category}" href="/demo-{slug}/{landing}">
    <span data-drift="0.04" class="frame {k}"{shore}><span class="front-print"><img width="{width}" height="{height}" alt="{escape(c[k+'Alt'])}"
    src="{base}{large}.webp" srcset="{base}{small}.webp {low}w, {base}{large}.webp {width}w"
    sizes="{cover_sizes}" loading="lazy"></span>
    <template><img class="detail" alt="" width="{dw}" height="{dh}" src="{base}{detail}.webp"{choice} sizes="{sizes(100, 50)}" decoding="async" fetchpriority="low"></template></span>
    <h3>{escape(name)}</h3><span class="tag"><span class="sr">{c['demo']}</span>{available}
    <svg aria-hidden="true" class="visit" width="21" height="21" viewBox="0 0 26 26" fill="none">
    <path d="M4 22 22 4M7 4h15v15" stroke="currentColor" stroke-width="1.4"/></svg></span>
    <p>{c[k]}</p></a>"""


def collection(keys):
    return '<div class="collection">' + "".join(card(k) for k in keys) + "</div>"


def split(name, tag, h, body, ident, more="", style=""):
    return f"""<section class="chapter split {style}" id="{ident}"><div class="rail grid">
    {photo(name)}<div class="copy"><p class="kicker">{c[tag]}</p>
    <h2>{c[h]}</h2><p>{c[body]}</p>{more}</div></div></section>"""


# Keep option, photograph and form payload together for each language.
subjects = {
    "mainTitle": "room", "walk": "salon", "private": "entry", "dossier": "sail",
    "intros": "hero", "list": "bay", "web": "pool", "media": "detail",
}


def passage(keys, early=False):
    sheets = []
    for index, key in enumerate(keys):
        name = subjects[key]
        if name == "salon":
            image = '<span class="salon-strip" data-drift="0"><img src="/assets/media/salon.webp" width="2172" height="724" loading="lazy" alt=""></span>'
        else:
            image = photo(name, kind="plate-view", size="32vw", early=early and not index)
        sheets.append(f'<span data-subject="{key}"{" hidden" if index else ""}>{image}</span>')
    return f"""<div class="passage" aria-hidden="true" data-bound>
      <div class="opening">{"".join(sheets)}<span class="pocket-door"></span></div>
      <span class="floor-light"></span>
    </div>"""


def invitation(flag=False):
    subject = "dossier" if flag else "mainTitle"
    headline = c["dossier" if flag else "brief"]
    if not flag:
        first, last = headline.rsplit(" ", 1)
        headline = f"{first} <em>{last}</em>"
    return f"""<section class="chapter invitation reply" id="{'details' if flag else 'brief'}">
    <div class="rail">
      {passage([subject])}
      <div class="reply-copy"><h2>{headline}</h2><p>{c['limits' if flag else 'contactText']}</p>
      {action("package" if flag else "info")}</div>
    </div></section>"""


def intro(label, h, body):
    return f"""<section class="intro"><div class="rail grid"><div><p class="kicker">{c[label]}</p>
    {heading(h)}</div><p>{c[body]}</p></div></section>"""


def feature():
    return f"""<section class="chapter split feature" id="residences"><div class="rail grid">
    <a class="feature-photo" href="{link('flag')}" aria-label="{title}">{photo('sail')}</a>
    <div class="copy"><h2>{title}</h2>
    <p>{c['am']}</p><p class="independent">{c['notice']}</p><a class="textlink" href="{link('flag')}">{c['viewProject']}</a></div>
    </div></section>"""


def websites(all_projects=False):
    # Vary scale, time of day and material on facing pages of the portfolio.
    works = ["kaya", "caliza", "nella", "astra", "miralba", "nacar"]
    if all_projects:
        works.extend(["fade", "aurelo", "olive", "seven"])
        assert set(works) == set(demo)
        options = "".join(f'<button type="button" data-filter="{key}" aria-pressed="false">{c[key]}</button>' for key in categories)
        heading_row = f"""<h2 class="sr">{c["selected"]}</h2>
        <div class="filters" hidden role="group" aria-label="{c["portfolio"]}">{options}
        <span role="status" id="found" aria-atomic="true"></span></div>"""
    else:
        heading_row = f"""<div class="row"><h2>{c["selected"]}</h2>
        <a class="textlink" href="{link("projects")}#selected">{c["browse"]}</a></div>"""
    return f"""<section class="chapter" id="selected"><div class="rail">
    {heading_row}{collection(works)}</div></section>"""


def latest():
    language = "tr" if lang == "tr" else "en"
    return f"""<a class="latest" href="/demo-kaya/?lang={language}">
    <span class="proof"><img width="360" height="225" src="/demo-kaya/images/front-mini.webp" alt="">
    <img width="360" height="225" src="/demo-kaya/images/lounge-mini.webp" alt=""></span>
    <span class="credit"><small>{c['latest']}</small><strong>Kaya Evi</strong></span>
    <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M3 17 17 3M5 3h12v12" stroke="currentColor" stroke-width="1.2"/></svg></a>"""


def home():
    return cinema() + walkthrough() + feature() + websites() + invitation()


def projects():
    study = f'<a href="{link("flag")}">{title}</a>'
    intro = c["workIntro"].replace(title, study)
    return f"""<section class="archive" id="start"><div class="rail">
    <div class="row"><div><h1>{c["projects"]}</h1>
    <p>{intro}</p></div>{latest()}</div>
    </div></section>""" + websites(True) + feature() + invitation()


def walkthrough():
    buttons = "".join(f'<button data-angle="{angle}" aria-pressed="{str(key=="living").lower()}">{c[key]}</button>'
                      for key, angle in [("entrance", .19), ("living", .48), ("dining", .775)])
    return f"""<section id="walkthrough" data-tour="tower" aria-label="{c['walk']}">
    <span id="tower" aria-hidden="true"></span>
    <div class="suite">
    <div class="look" role="group" aria-label="{c['directions']}">
      <div class="surround"><img src="/assets/media/salon.webp" width="2172" height="724" loading="lazy" fetchpriority="low" alt="{c['room']}"></div>
      <i class="room-light" aria-hidden="true"></i>
      <img class="portal" loading="lazy" src="/assets/media/entry.webp" width="1672" height="941" fetchpriority="low" alt="" hidden>
    </div>
    <div class="room-label tag">360° <i></i> {c["illustration"]}</div>
    <button class="expand" aria-label="{c['expand']}" data-open="{c['expand']}" data-close="{c['close']}" hidden>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
      <path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/><path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/></svg>
    </button>
    <div class="room-guide" hidden>
      <span class="drag-hint"><svg width="36" height="22" viewBox="0 0 36 22" fill="none" stroke="currentColor" aria-hidden="true">
      <path d="M13 15C-6 14 -1 4 18 4S42 14 23 15m5-4-5 4 5 3"/></svg>{c["drag"]}</span>
      <div class="bar" role="group" aria-label="{c["walk"]}">{buttons}</div>
      <button class="again" aria-label="{c["again"]}" title="{c["again"]}">
       <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
       <path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/></svg></button>
    </div>
    </div><dialog aria-label="{c['walk']}"></dialog></section>"""


def sightlines():
    # Center the narrow crops on the doorway, the sunlit bay and the dining table.
    angles = [("entrance", .21), ("living", .54), ("dining", .775)]
    targets = "".join(f'<label class="aim-{key}" for="to-{key}" aria-hidden="true"></label>'
                      for key, _ in angles)
    bearings = "".join(
        f'<input class="sr" type="radio" id="to-{key}" name="bearing" value="{angle}"{" checked" if key=="living" else ""}>'
        f'<label for="to-{key}">{c[key]}</label>' for key, angle in angles
    )
    return f"""<section id="sightlines" class="linen" aria-labelledby="plan-title">
    <div class="rail">
      <div class="plan-heading"><p class="kicker">{c["planNote"]}</p><h2 id="plan-title">{c["plan"]}</h2></div>
      <div class="draft">
        <img loading="lazy" src="/assets/media/salon-plan.svg" width="960" height="610" alt="{c['planAlt']}">
        <svg aria-hidden="true" viewBox="0 0 960 610" class="directions">
          <defs><linearGradient id="angle-ink" x2="0" y2="1">
            <stop stop-color="#3c3023" stop-opacity="0"/><stop offset="1" stop-color="#3c3023" stop-opacity=".25"/>
          </linearGradient>
          <clipPath id="plan-cut"><path d="M34 434H113V196Q477 31 894 155V529H34Z"/></clipPath></defs>
          <g clip-path="url(#plan-cut)"><g class="view-cone"><g class="axis">
          <path fill="url(#angle-ink)" d="M414 478L234 155Q414 62 594 155Z"/>
          <path stroke="#393127" stroke-width="1" vector-effect="non-scaling-stroke" fill="none" d="M414 122V440" stroke-dasharray="5 5"/>
          <circle cx="414" cy="478" r="19" fill="#fffdf7" stroke="#282522" stroke-width="2"/>
          <path d="M414 436L426 457Q414 451 402 457Z" fill="#282522"/>
          <circle cx="414" cy="478" r="10" fill="#282522"/>
          </g></g></g>
        </svg>
        {targets}
      </div>
      <div class="finder">
        <div class="study-view detail" aria-hidden="true" data-drift="0">
          <div class="negative"><div class="print"><img src="/assets/media/salon.webp" width="2172" height="724" loading="lazy" alt=""></div></div>
        </div>
        <div class="bearings" role="group" aria-labelledby="plan-title">
          {bearings}
          <button type="button" class="to-tour" aria-label="{c["planOpen"]}" title="{c["planOpen"]}" hidden>
            360°<svg aria-hidden="true" viewBox="0 0 18 18" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.25">
              <path d="M9 17V1.5M2 8.5L9 1.5L16 8.5"/></svg>
          </button>
        </div>
      </div>
    </div></section>"""


def flag():
    specs = "".join(
        f"<div><dt>{c[k]}</dt><dd>{v}</dd></div>"
        for k, v in [
            ("floors", "66"),
            ("units", "391"),
            ("opened", "2024"),
            ("architect", "Rodolfo Miani · BMA"),
            ("developer", "G&amp;G Business Developments"),
            ("address", "300 Biscayne Boulevard Way, Miami"),
        ]
    )
    return (
        cinema(True)
        + walkthrough()
        + sightlines()
        + f"""<section class="chapter" id="facts"><div class="rail grid facts">
    <div><p class="kicker">{c['facts']}</p><h2>{c['flagLead']}</h2></div>
    <dl>{specs}</dl></div></section>"""
        + split("pool", "concept", "terraceTitle", "terraceText", "amenities", style="reverse")
        + invitation(True)
    )


def services():
    # The original anchors still identify the individual services.
    items = [
        ("first", "model", "modelText", photo("detail"), ("plan", link("flag")+"#sightlines")),
        ("tour", "walk", "tourText", f'<span class="salon-strip" data-drift="0"><img src="/assets/media/salon.webp" width="2172" height="724" loading="lazy" alt="{c["room"]}"></span>',
         ("explore", link("flag")+"#walkthrough")),
        ("additional", "web", "webText", photo("sail"), ("selected", link("projects")+"#selected")),
        ("audience", "intros", "introText", photo("entry"), None),
    ]
    leaves = []
    for key, label, body, plate, target in items:
        example = f'<a class="textlink" href="{target[1]}">{c[target[0]]}</a>' if target else ""
        leaves.append(f"""<article class="leaf" id="{key}">
        <h3>{c[label]}</h3><div class="proof-view">{plate}</div>
        <div class="leaf-copy"><p>{c[body]}</p>{example}</div></article>""")
    return f"""<section class="comparison" id="model">
    <div class="rail">
      <div class="commission">{heading("serviceTitle")}<p>{c['serviceLead']}</p>
        <a class="textlink" href="#services">{c["services"]}<span aria-hidden="true"></span></a>
      </div>
      <figure class="registration">
        <div class="drawing-board">
          {photo("hero", kind="terrace-view", size="68vw", early=True)}
          <img class="vellum" alt="" width="1280" height="720" src="/assets/media/terrace-study.svg" fetchpriority="high">
          <input type="range" min="0" max="100" value="78" aria-label="{c['compareTerrace']}" hidden>
          <span class="needle" aria-hidden="true" hidden></span>
          <span class="ruler" aria-hidden="true" hidden><svg viewBox="0 0 48 48" width="48" height="48" fill="none" stroke="currentColor"><path d="M16 19l-5 5 5 5m16-10 5 5-5 5M11 24h26"/></svg></span>
        </div>
        <figcaption><span>{c["illustration"]}</span>
          <div class="proof-controls" role="group" aria-label="{c['compareTerrace']}" hidden>
            <button type="button" data-stop="0">{c["drawing"]}</button>
            <button type="button" data-stop="100">{c["render"]}</button>
          </div>
        </figcaption>
      </figure>
    </div></section>
    <section class="chapter service-index" id="services" aria-labelledby="index-heading">
      <div class="rail book" data-bound>
        <h2 id="index-heading" class="sr">{c["services"]}</h2>
        {"".join(leaves)}
      </div>
    </section>""" + invitation()


def about():
    plates = "".join(
        f'<figure>{photo(name, size="64vw")}<figcaption>{c[label]}</figcaption></figure>'
        for name, label in [("entry", "entrance"), ("room", "lounge"), ("detail", "material")]
    )
    return f"""<section class="shoreline">
      {photo("bay",kind="bay-print",size="100vw",early=True)}
      <div class="rail">{heading("aboutTitle", ".bay-print")}<p>{c['aboutLead']}</p></div>
    </section>
    <section class="chapter threshold" id="approach">
      <div class="rail">
        <div class="decision">
          <h2>{c["sample"]}</h2>
          <div><p>{c["approach"]}</p>
          <a class="textlink" href="{link("flag")}#walkthrough">{c["explore"]}</a></div>
        </div>
        <div class="interiors" data-bound role="group" aria-label="{c["studio"]}">{plates}</div>
        <div class="print-key"><span>{c["illustration"]}</span></div>
      </div>
    </section>""" + invitation()


def enquiry():
    fields = ""
    for key, field, kind in [
        ("interest", "interest", "select"),
        ("first", "given-name", "text"),
        ("last", "family-name", "text"),
        ("email", "email", "email"),
        ("tel", "tel", "tel"),
        ("message", "message", "textarea"),
        ("consent", "consent", "checkbox"),
    ]:
        req = field not in ("tel", "message")
        attrs = f'id="{field}" name="{field}" aria-describedby="err-{field}"' + (" required" if req else "")
        if kind == "select":
            options = "".join(f'<option data-kind="{k}">{c[k]}</option>' for k in subjects)
            elem = f"<select {attrs}>{options}</select>"
        elif kind == "textarea":
            elem = f'<textarea rows="3" placeholder=" " maxlength="4000" {attrs}></textarea>'
        elif kind == "checkbox":
            elem = f'<input {attrs} type="checkbox">'
        else:
            elem = f'<input {attrs} autocomplete="{field}" placeholder=" " type="{kind}" maxlength="{254 if field=="email" else 40 if field=="tel" else 100}">'
        label = f'<span>{c[key]}{" *" if req else ""}</span>'
        wide = " full" if kind in ("textarea", "checkbox", "select") else ""
        contents = elem + label if kind == "checkbox" else label + elem
        fields += f'<div class="field{wide}"><label for="{field}">{contents}</label><small id="err-{field}"></small></div>'
    attrs = " ".join(
        f'data-{k}="{c[k]}"'
        for k in ["required", "invalid", "sent", "sending", "failed", "package", "notice"]
    )
    return f"""<section class="chapter enquiry studio-letter"><div class="rail grid"><div class="message">
    <h1>{c['enquiry']}</h1>
    <div class="instructions"><p class="guidance" aria-live="polite">{c['contactText']}</p>
    <span aria-hidden="true">{title} — {c['notice']}</span></div>
    {passage(subjects, early=True)}</div>
    <div class="formbox"><form action="https://formsubmit.co/ajax/hello@designbyata.com" method="post" {attrs}>
    <input type="hidden" name="_template" value="table"><input hidden name="_honey" tabindex="-1" autocomplete="off">
    <input type="hidden" name="locale" value="{lang}"><input type="hidden" name="source" value="{link(page)}">
    <input type="hidden" name="project" value="">
    {fields}<small class="full processing">{c['privacy']}</small>
    <div class="send full"><button type="submit" class="btn">{c['info']}</button></div></form>
    <template id="envelope">
      <svg aria-hidden="true" viewBox="0 0 120 100" fill="none" stroke="currentColor" stroke-width="1.2">
        <path d="M3 40 60 3l57 37v56H3Z" fill="#f3eee7"/>
        <g class="note"><path d="M14 74V22h92v52" fill="white"/>
        <g transform="translate(43 28) scale(.54)" stroke="none" fill="currentColor">
          <path d="M3 41h6L26 3h1l17 38h5v1H32v-1h6L24 10 11 41h6v1H3z"/>
          <path fill-rule="evenodd" d="M20 36V12h18C64 12 64 37 39 37H16v-1zm4 0h14C57 36 57 13 38 13H24z"/>
        </g></g>
        <path d="M3 40 60 75 117 40V96H3Z" fill="#f3eee7"/>
        <path d="M3 96 60 61 117 96Z" fill="white"/>
      </svg>
    </template>
    <p role="status" tabindex="-1" aria-atomic="true"></p></div>
    <div class="study-desk">{contact()}{elevation}</div></div></section>"""


def document(missing=False):
    functions = dict(home=home, projects=projects, flag=flag, about=about, services=services, enquiry=enquiry)
    description = c[
        dict(
            home="lead",
            projects="workIntro",
            flag="flagLead",
            services="serviceLead",
            about="aboutLead",
            enquiry="contactText",
        )[page]
    ]
    heading_text = (
        c["mainTitle"] if page == "home" else title + (" — " if lang=="tr" else " · ") + c["concept"] if page == "flag" else c[page]
    )
    if page in ["projects", "services", "about", "enquiry"]:
        heading_text += " · " + c["mainTitle"]
    name = heading_text + " | DesignByAta"
    canonical = domain + link(page)
    meta = f'<link rel="canonical" href="{canonical}">'
    for loc in [*languages, "x-default"]:
        meta += f'<link rel="alternate" hreflang="{loc}" href="{domain+url(page,"en" if loc=="x-default" else loc)}">'
    schema = {
        "@context": "https://schema.org",
        "@type": dict(projects="CollectionPage", about="AboutPage", enquiry="ContactPage").get(
            page, "WebPage"
        ),
        "name": name,
        "inLanguage": lang,
        "url": canonical,
        "description": description,
        "publisher": {
            "@type": "Organization",
            "name": "DesignByAta",
            "url": domain + "/",
            "email": "hello@designbyata.com",
            "telephone": "+17863651539",
        },
    }
    social = domain + "/assets/media/" + ("sail-2116.webp" if page == "flag" else "shore-2116.webp")
    meta += f"""<meta name="description" content="{escape(description)}"><meta property="og:type" content="website">
    <meta property="og:url" content="{canonical}"><meta property="og:title" content="{name}">
    <meta property="og:description" content="{escape(description)}"><meta property="og:image" content="{social}"><meta property="og:image:alt" content="{escape(c['sail' if page == 'flag' else 'shore'])}">
    <meta property="og:site_name" content="DesignByAta">
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{escape(name)}"><meta name="twitter:description" content="{escape(description)}">
    <meta name="twitter:image" content="{social}">
    <script type="application/ld+json">{json.dumps(schema,ensure_ascii=False)}</script>"""
    if missing:
        meta = '<meta name="robots" content="noindex">'
        name = "404 | DesignByAta"
        content = f'<section class="chapter invitation"><div class="rail"><h1>404</h1><p>{c["missing"]}</p><a class="textlink" href="/">{c["home"]}</a></div></section>'
    else:
        content = functions[page]()
    preload = ""
    if not missing and page in ("home", "flag"):
        picture = "shore" if page == "home" else "sail"
        sources = ", ".join(f"/assets/media/{picture}-{w}.webp {w}w" for w in [1280, 1920, 2116])
        preload = f'<link rel="preload" as="image" imagesrcset="{sources}" imagesizes="max(100vw, 260svh)" fetchpriority="high">'
    workroom = page in ("services", "about") and not missing
    if workroom:
        source = "hero" if page == "services" else "bay"
        files = ", ".join(f"/assets/media/{source}-{w}.webp {w}w" for w in (768, 1280, 1920))
        size = "(max-width:760px) 140vw, (max-width:1040px) 90vw, 76vw" if page == "services" else "(max-width:580px) 160vw, 100vw"
        preload = f'<link rel="preload" as="image" imagesrcset="{files}" imagesizes="{size}" fetchpriority="high">'
    return f"""<!doctype html>
<html lang="{lang}" data-type="service">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="page-type" content="service"><meta name="site-kind" content="other">
<title>{name}</title>
<style>@media (prefers-reduced-motion: no-preference) {{ @view-transition {{navigation:auto}} }}</style>
<link rel="icon" href="/assets/mark.svg"><link rel="apple-touch-icon" href="/assets/touch.png">
{preload}
<link rel="preload" href="/assets/fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/regular.woff2" as="font" type="font/woff2" crossorigin>
{'<link rel="preload" href="/assets/fonts/italic.woff2" as="font" type="font/woff2" crossorigin>' if workroom else ''}
<link rel="stylesheet" href="/assets/css/system.css"><link rel="stylesheet" href="/assets/css/correspondence.css">{'<link rel="stylesheet" href="/assets/css/places.css">' if page in ("home","flag") and not missing else ''}{'<link rel="stylesheet" href="/assets/css/sightlines.css">' if page=="flag" else ''}
{'<link rel="stylesheet" href="/assets/css/workroom.css">' if workroom else ''}{meta}
<script defer src="/assets/js/site.js"></script>
{'<script defer src="/assets/js/surface.js"></script>' if not missing else ''}
<script defer src="/assets/js/sequence.js"></script>{'<script defer src="/assets/js/workroom.js"></script>' if workroom else ''}
{'<script defer src="/assets/js/places.js"></script><script defer src="/assets/js/panorama.js"></script>' if page in ("home","flag") and not missing else ''}
</head>
<body><div class="reading" aria-hidden="true"></div>{header()}<main id="main">{content}</main>{footer()}</body>
</html>
"""


entries = []
for lang, c in strings.items():

    def link(key):
        return url(key, lang)

    for page in paths:
        path = root / link(page)[1:]
        path.mkdir(parents=True, exist_ok=True)
        (path / "index.html").write_text(document())
        entries.append(f"<url><loc>{domain+link(page)}</loc></url>")
    if lang == "en":
        page = "home"
        (root / "404.html").write_text(document(True))
(root / "sitemap.xml").write_text(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "\n".join(entries)
    + "\n</urlset>\n"
)
