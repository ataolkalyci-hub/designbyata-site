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
demo = {
    "aurelo": ("Aurelo Motors", "dealership", "aurelo-motors"),
    "seven": ("Seven Barbershop", "seven-barbershop", "seven-barbershop"),
    "fade": ("Fade & Co.", "barbershop", "fade-and-co"),
    "olive": ("Olive & Ember", "restaurant", "olive-and-ember"),
}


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
    hero = name in ["shore", "sail"]
    widths = [1280, 1920, 2116] if hero else [768, 1280, 1920]
    w, h = (2116, 743) if hero else (1280, 853 if name == "detail" else (640 if name == "bay" else 720))
    sizes = "(max-width:760px) 100vw, " + size if kind != "base" else "max(100vw, 260svh)"
    srcset = ", ".join(f"/assets/media/{name}-{i}.webp {i}w" for i in widths)
    load = (
        'fetchpriority="high"' if kind == "base" else ("" if early else 'loading="lazy" fetchpriority="low"')
    )
    scene = dict(shore="shore", sail="sail", bay="bay", hero="terrace", pool="pool", view2="balcony").get(name)
    motion = 'data-drift="0" data-parallax="0"' if not scene else f'data-drift="0.05" data-parallax="0.02" data-shimmer="{scene}"'
    return f'<span {motion} class="{kind} {name if name!="hero" else "shot-hero"}"><img src="/assets/media/{name}-{w}.webp" width="{w}" height="{h}" srcset="{srcset}" sizes="{sizes}" alt="{escape(alt or c[name])}" {load}></span>'


def action(kind="info", ghost=False):
    suffix = "?package" if kind == "package" else ""
    return f'<a class="btn{" ghost" if ghost else ""}" href="{link("enquiry")}{suffix}">{c[kind]}</a>'


def heading(key):
    first, second = c[key].split("/")
    return f"<h1><span>{first}</span> <em>{second}</em></h1>"


def brand():
    return f"""<a class="brand" href="{link('home')}" aria-label="DesignByAta · {c['home']}">
    <svg viewBox="0 0 60 48" width="52" height="42" fill="currentColor" aria-hidden="true">
    <path d="M3 41h6L26 3h1l17 38h5v1H32v-1h6L24 10 11 41h6v1H3z"/>
    <path fill-rule="evenodd" d="M20 36V12h18C64 12 64 37 39 37H16v-1zm4 0h14C57 36 57 13 38 13H24z"/>
    </svg>DesignByAta</a>"""


def nav(pages):
    return "".join(
        f'<a href="{link(k)}"'
        + (' aria-current="page"' if page == k or page == "flag" and k == "projects" else "")
        + f">{c[k]}</a>"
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
    return f"""<header><div class="rail head">{brand()}
    <nav>{nav(["projects","services","about"])}</nav>
    <div class="tools">
      <details class="picker"><summary aria-label="{c['language']} · {languages[lang]}">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.35" aria-hidden="true"><circle cx="12" cy="12" r="10"/><ellipse cx="12" cy="12" rx="4.5" ry="10"/><path d="M2 12h20"/></svg>{lang.upper()}</summary>
      {langlist()}</details>
{'      '+action('enquiry') if page!='enquiry' else ''}
      <details class="menu"><summary aria-label="{c['menu']}"><span></span></summary>
      <div class="panel"><nav>{nav(["home","projects","services","about","enquiry"])}</nav>{langlist()}</div></details>
    </div></div></header>"""


def contact():
    return """<div class="contact"><a href="mailto:hello@designbyata.com">hello@designbyata.com</a>
    <a href="https://wa.me/17863651539">WhatsApp &nbsp;+1 786 365 1539</a></div>"""


def footer():
    return f"""<footer><div class="rail">
    <div class="bottom">{brand()}{contact()}<nav>{nav(["projects","services","about","enquiry"])}</nav></div>
    <div class="legal"><small>© 2026 DesignByAta</small><small>Miami, FL</small></div>
    </div></footer>"""


def cinema(flag=False):
    label = "Downtown Miami" if flag else c["tag"]
    content = f"<h1><span>Aston Martin</span> <em>Residences Miami</em></h1>" if flag else heading("headline")
    elements = '<i class="veil"></i><i class="sky-a"></i><i class="sky-b"></i><i class="glass"></i>'
    elements += '<i class="tide"></i><i class="wake"></i><i class="glints"></i>'
    marine = '<i class="yacht"></i><canvas class="flock" width="480" height="180"></canvas>'
    return f"""<section class="hero {'flag' if flag else 'home'}" id="start">
    <div class="scene"><div class="camera"><div class="plate">
    {photo('sail' if flag else 'shore',kind='base')}
    <div class="effects" aria-hidden="true">{elements}</div></div>
    <div class="traffic" aria-hidden="true">{marine}</div></div></div>
    <div class="rail"><div class="caption">
    <p class="kicker">{label}</p>{content}
    <p class="lead">{c['notice' if flag else 'lead']}</p>
    {action('package' if flag else 'info',True)}
    </div></div></section>"""


def card(k):
    if k == "am":
        name = title
        dest = link("flag")
        pic = photo("sail", kind="frame", size="32vw", early=page == "projects")
    else:
        name, slug, stem = demo[k]
        dest = f"/demo-{slug}/"
        pic = f"""<span data-drift="0.041" data-parallax="0.018" class="frame preview {k}"><img width="960" height="570" alt="{escape(c[k+'Alt'])}" src="/images/{stem}-960.webp" srcset="/images/{stem}-608.webp 608w, /images/{stem}-960.webp 960w" sizes="(max-width:760px) 100vw, 38vw" {'loading="lazy"' if page=="home" or k in ("olive","fade") else ''}></span>"""
    return f"""<a class="card" href="{dest}">{pic}
    <span class="tag">{c['concept' if k=='am' else 'demo']}</span>
    <h3>{escape(name)}</h3><p>{c[k]}</p></a>"""


def collection(keys):
    return '<div class="collection">' + "".join(card(k) for k in keys) + "</div>"


def split(name, tag, h, body, ident, more="", style=""):
    return f"""<section class="chapter split {style}" id="{ident}"><div class="rail grid">
    {photo(name)}<div class="copy"><p class="kicker">{c[tag]}</p>
    <h2>{c[h]}</h2><p>{c[body]}</p>{more}</div></div></section>"""


def invitation(flag=False):
    return f"""<section class="chapter invitation" id="{'details' if flag else 'brief'}"><div class="rail">
    <h2>{c['dossier' if flag else 'brief']}</h2><p>{c['limits' if flag else 'contactText']}</p>
    {action("package" if flag else "info")}</div></section>"""


def intro(label, h, body):
    return f"""<section class="intro"><div class="rail grid"><div><p class="kicker">{c[label]}</p>
    {heading(h)}</div><p>{c[body]}</p></div></section>"""


def home():
    return (
        cinema()
        + f"""<section class="chapter" id="selected"><div class="rail">
    <div class="row"><h2>{c["selected"]}</h2><a class="textlink" href="{link('projects')}">{c["projects"]}</a></div>
    {collection(['am','aurelo','seven'])}</div></section>"""
        + split(
            "room",
            "method",
            "question",
            "answer",
            "method",
            f'<a class="textlink" href="{link("flag")}#walkthrough">{c["walk"]}</a>',
            "linen",
        )
        + invitation()
    )


def projects():
    return f"""<section class="chapter archive" id="start"><div class="rail">
    <div class="row"><h1>{c["projects"]}</h1><p>{c["workIntro"]}</p></div>
    {collection(['am',*demo])}</div></section>"""


def walkthrough():
    tabs = ["entrance", "living", "terrace"]
    return f"""<section class="chapter tour" id="walkthrough"><div class="rail">
    <p class="kicker">{c['walk']}</p><div class="row"><h2>{c['walkTitle']}</h2><p>{c['directions']}</p></div>
    <div id="tourStage" data-sky="/assets/media/bay-1280.webp" data-loading="{c['loading']}" data-error="{c['error3d']}">
    <button class="start" aria-label="{c['walk']}" hidden>{photo('room',size="100vw")}<span class="tag">{c["walk"]}</span></button>
    <p role="status"></p>
    <div class="live" hidden><canvas tabindex="0" aria-label="{c["walk"]}"></canvas>
    <div class="bar">{''.join('<button class="go">'+c[t]+'</button>' for t in tabs)}
    <button class="exit">{c["close"]}</button></div></div>
    <div class="gallery">{''.join(f'<a href="/assets/media/view{i}-1920.webp">{photo("view"+str(i),c[t],size="32vw")}<span>{c[t]}</span></a>' for i,t in enumerate(tabs))}</div>
    </div></div></section>"""


def exterior():
    stops = ["overview", "facade", "deck", "penthouse", "marina"]
    labels = "".join(f'<button aria-pressed="{str(i==0).lower()}">{c[key]}</button>' for i,key in enumerate(stops))
    points = "".join(f'<button class="point" data-fact="{i}" aria-label="{c[key]}" aria-expanded="false" aria-controls="factCard" hidden></button>'
                     for i,key in [(0,"floors"),(1,"units"),(3,"architect"),(4,"developer"),(5,"address")])
    return f"""<section id="tower" aria-label="{title}">
    <div class="viewport" data-state="loading">
    <div class="model-cover">{photo("sail",kind="still",size="100vw")}</div>
    <div class="placeholder" role="status" aria-label="{c['loading']}">{title}</div>
    <canvas class="model" aria-label="{c['sail']}" tabindex="0" hidden></canvas>
    <div class="pins">{points}</div>
    <div id="factCard" hidden><p></p><button aria-label="{c['close']}">×</button></div>
    <div class="model-caption tag">{c['illustration']}</div>
    <button class="hour" data-golden="{c['golden']}" data-dusk="{c['dusk']}" hidden>{c['dusk']}</button>
    </div>
    <div class="presets" role="group" aria-label="{c['sail']}" hidden>{labels}</div>
    <p class="unsupported" role="status" hidden>{c["unavailable"]}</p>
    <noscript><style>#tower .placeholder{{display:none}}</style></noscript></section>"""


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
        + f"""<section class="chapter" id="facts"><div class="rail grid facts">
    <div><p class="kicker">{c['facts']}</p><h2>{c['flagLead']}</h2></div>
    <dl>{specs}</dl></div></section>"""
        + exterior()
        + walkthrough()
        + split("pool", "concept", "terraceTitle", "terraceText", "amenities", style="reverse")
        + invitation(True)
    )


def services():
    rows = "".join(
        f'<div class="service" id="{i}"><h3>{c[h]}</h3><p>{c[t]}</p></div>'
        for i, h, t in [
            ("tour", "walk", "tourText"),
            ("additional", "web", "webText"),
            ("audience", "intros", "introText"),
        ]
    )
    return intro("services", "serviceTitle", "serviceLead") + f"""<section class="wide" id="model">
    <div class="rail">{photo("hero",kind="band",size="100vw",early=True)}</div></section>
    <section class="chapter"><div class="rail grid specs">
    <div><h2>{c['model']}</h2><p>{c['modelText']}</p></div><div>{rows}</div></div></section>""" + invitation()


def about():
    return (
        intro("about", "aboutTitle", "aboutLead")
        + f"""<section class="wide"><div class="rail">{photo("bay",kind="band",size="100vw",early=True)}</div></section>"""
        + split("detail", "studio", "sample", "approach", "approach", style="reverse")
        + invitation()
    )


def enquiry():
    fields = ""
    for i, (key, field, kind) in enumerate(
        [
            ("first", "given-name", "text"),
            ("last", "family-name", "text"),
            ("email", "email", "email"),
            ("tel", "tel", "tel"),
            ("interest", "interest", "select"),
            ("message", "message", "textarea"),
            ("consent", "consent", "checkbox"),
        ]
    ):
        req = i not in [3, 5]
        attrs = f'id="{field}" name="{field}" aria-describedby="err{i}"' + (" required" if req else "")
        if kind == "select":
            values = ["mainTitle", "walk", "private", "dossier", "intros", "list", "web", "media"]
            options = "".join(f"<option>{c[k]}</option>" for k in values)
            elem = f"<select {attrs}>{options}</select>"
        elif kind == "textarea":
            elem = f'<textarea rows="3" {attrs}></textarea>'
        elif kind == "checkbox":
            elem = f'<input {attrs} type="checkbox">'
        else:
            elem = f'<input {attrs} autocomplete="{field}" type="{kind}">'
        label = f'<span>{c[key]}{" *" if req else ""}</span>'
        fields += f'<div class="field {"full" if i>=4 else ""}"><label for="{field}">{elem+label if i==6 else label+elem}</label><small id="err{i}"></small></div>'
    attrs = " ".join(
        f'data-{k}="{c[k]}"'
        for k in ["required", "invalid", "sent", "sending", "failed", "package", "notice"]
    )
    return f"""<section class="chapter enquiry"><div class="rail grid"><div class="message">
    <h1>{c['enquiry']}</h1><p class="guidance">{c['contactText']}</p>{contact()}</div>
    <div class="formbox"><form action="https://formsubmit.co/ajax/hello@designbyata.com" method="post" {attrs}>
    <input type="hidden" name="_template" value="table"><input hidden name="_honey" tabindex="-1" autocomplete="off">
    <input type="hidden" name="locale" value="{lang}"><input type="hidden" name="source" value="{link(page)}">
    <input type="hidden" name="project" value="">
    {fields}<small class="full">{c['privacy']}</small>
    <div class="send full"><button type="submit" class="btn">{c['info']}</button></div></form>
    <p role="status"></p></div></div></section>"""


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
    meta += f"""<meta name="description" content="{description}"><meta property="og:type" content="website">
    <meta property="og:url" content="{canonical}"><meta property="og:title" content="{name}">
    <meta property="og:description" content="{description}"><meta property="og:image" content="{social}">
    <meta name="twitter:card" content="summary_large_image">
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
    return f"""<!doctype html>
<html lang="{lang}" data-type="service">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="page-type" content="service"><meta name="site-kind" content="other">
<title>{name}</title>
<style>@view-transition {{navigation:auto}}</style>
<link rel="icon" href="/assets/mark.svg"><link rel="apple-touch-icon" href="/assets/touch.png">
{preload}
<link rel="preload" href="/assets/fonts/display.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/regular.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/css/system.css">
{meta}
<script defer src="/assets/js/site.js"></script>
<script defer src="/assets/js/sequence.js"></script>
{'<script defer src="/assets/js/walkthrough.js"></script><script defer src="/assets/js/exterior.js"></script>' if page=='flag' else ''}
</head>
<body><div class="reading" aria-hidden="true"></div>{header()}<main>{content}</main>{footer()}</body>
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
