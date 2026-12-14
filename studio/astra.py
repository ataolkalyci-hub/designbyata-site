"""Render the five separate documents for Villa Astra, including their English copy."""
from pathlib import Path
from html import escape as esc
from urllib.parse import quote

ROOT = Path(__file__).resolve().parents[1] / "demo-astra"
# Page name, hero image, headline, primary destination and link text
pages = {
    'home': (('Proje','Project'), 'coast', ('Villa Astra','Villa Astra'), 'architecture', ('Binaya yaklaş','Approach the villa')),
    'architecture': (('Mimari','Architecture'), 'pool', ('Mimari','Architecture'), 'interiors', ('Salona gir','Enter the living room')),
    'interiors': (('İç mekânlar','Interiors'), 'room', ('İç mekânlar','Interiors'), 'location', ('Terasa çık','Step onto the terrace')),
    'location': (('Konum','Location'), 'roof', ('Biscayne Körfezi','Biscayne Bay'), '#story', ('Çevreyi keşfet','Explore the bay')),
    'contact': (('İletişim','Contact'), 'loggia', ('İletişim','Contact'), '#studio', ('Stüdyoya ulaş','Contact the studio')),
}
photos = {
    'coast': ('Miami silüetine bakan kavisli Villa Astra cephesi ve iskele', 'The curved façade and jetty of Villa Astra facing the Miami skyline'),
    'pool': ('Havuzdan açık salon kapılarına bakış', 'Open living room doors beyond the pool'),
    'room': ('Şömineli salondan Miami silüetine bakış', 'The fireplace and the Miami skyline from the living room'),
    'roof': ('Biscayne Körfezi’ne bakan çatı terası ve ateş çanağı', 'The fire bowl on the rooftop terrace overlooking Biscayne Bay'),
    'loggia': ('Traverten döşemede sedir kanatların gölgeleri', 'Cedar fins casting shadows across travertine'),
    'cape': ('Key Biscayne kıyısındaki Cape Florida Deniz Feneri', 'Cape Florida Lighthouse on the shore of Key Biscayne'),
    'pier': ('South Pointe iskelesinden Miami Beach kıyısına bakış', 'The shoreline of Miami Beach beyond South Pointe Pier'),
    'grove': ('Dinner Key kıyısında demirlemiş yelkenliler', 'Sailboats at anchor off Dinner Key'),
    'bay': ('Körfezdeki adaların üzerinden Miami şehir merkezi', 'Downtown Miami beyond the islands of Biscayne Bay'),
    'suite': ('Özel terasa açılan yatak odası', 'Bedroom with a private terrace'),
}
stories = {
  'home': [
    ('loggia', ('Mimari','Architecture'), ('Kıyının kıvrımını izleyen bir ev','A house shaped by the shoreline'),
     ('Villa Astra, Miami’de Biscayne Körfezi kıyısı için tasarlandı. İskelede başlayan kavis, havuzun cam kenarından geçip üst katların teraslarına uzanıyor.', 'Villa Astra was designed for the shore of Biscayne Bay in Miami. A curve begins at the jetty, traces the glass edge of the pool and continues along the upper terraces.'),
     'architecture', ('Mimariyi incele','Explore the architecture')),
    ('room', ('İç mekânlar','Interiors'), ('Salondan suya','From the living room to the water'),
     ('Cam kapılar yana çekildiğinde salonun taş zemini havuz başına kadar kesintisiz devam ediyor. Oturma alanından bakınca havuzun ötesinde şehrin silüeti görünüyor.', 'When the glass doors slide aside, the stone floor of the living room continues to the pool. From the sofa, the skyline rises just beyond the water.'),
     'interiors', ('İçeri gir','Step inside'))],
  'architecture': [
    ('loggia', ('Cephe','Façade'), ('Gölgeyi çizen kanatlar','Fins that draw the shade'),
     ('Her katın döşemesi cam cephenin ötesine uzanarak altındaki terası gölgeliyor. Kavis boyunca dizilen sedir kanatlar, öğleden sonra ışığını traverten üzerinde ince çizgilere ayırıyor.', 'Each floor extends beyond the glazing to shade the terrace below. Along the curve, vertical cedar fins cast narrow bands of afternoon light across the travertine.'),
     '#structure', ('Yapı katmanlarını incele','Explore the structure'))],
  'interiors': [
    ('suite', ('Üst kat','Upper floor'), ('Özel bir terasa açılan oda','A room with its own terrace'),
     ('Ceviz yatak başlığı duvar boyunca uzanıyor. Odanın körfeze bakan yanında, keten perdenin ardında küçük bir teras var. Terasın taş korkuluğu, yataktan bakıldığında ufuk çizgisinin altında kalıyor.', 'A walnut headboard runs the length of the wall. Behind the linen curtain, a small terrace faces the bay. Its stone parapet sits below the horizon when viewed from the bed.'),
     '#salon', ('Salona geç','Visit the living room')),
    ('pool', ('Giriş katı','Ground floor'), ('Açık bir eşik','An open threshold'),
     ('Şömine duvarı ile havuz arasında tek parça bir oturma alanı yer alıyor. Suyun yansımaları ahşap tavanın altından salonun içine kadar ulaşıyor.', 'One seating area spans the space between the fireplace wall and the pool. Light reflected off the water runs along the timber ceiling and into the room.'),
     'location', ('Terastan Miami’ye bak','See Miami from the terrace'))],
  'location': [
    ('bay', ('Miami, Florida','Miami, Florida'), ('Şehrin karşı kıyısında','Across the bay from downtown'),
     ('Biscayne Körfezi, Miami şehir merkezi ile Miami Beach arasına uzanıyor. Villa Astra’nın yerleşiminde bu su yolu belirleyici oldu. İskele suya en yakın noktada, çatıdaki oturma alanı ise şehir silüetine dönük.', 'Biscayne Bay stretches between downtown Miami and Miami Beach. The waterway guided the layout of Villa Astra, from the jetty at the water’s edge to the rooftop seating turned towards the skyline.'),
     'contact', ('Proje dosyasına ulaş','Get the project brochure'))],
}
back=('DesignByAta projeleri','DesignByAta projects')
credit=('Villa Astra, DesignByAta’nın Miami için hazırladığı kurgusal bir konut projesidir. Görseller temsilidir.',
        'Villa Astra is a fictional residential concept by DesignByAta for Miami. All views are illustrative.')
stages=[
    (1.76,('Temel','Base'),('Kıyı duvarının arkasında havuz ve zemin döşemesi şekilleniyor.','The pool and the ground slab take shape behind the seawall.')),
    (4.38,('Kolonlar','Columns'),('Betonarme kolonlar ilk terasın kavisli döşemesini taşıyor.','Reinforced concrete columns carry the curved slab of the first terrace.')),
    (10.2,('Karkas','Frame'),('Üst katlar geri çekildikçe teraslar körfeze açılıyor.','The upper floors step back to open the terraces to the bay.')),
    (14.96,('Cephe','Façade'),('Cam panellerin önüne sedir güneş kırıcılar yerleşiyor.','Cedar fins shade the glazed façade.')),
    (17.2,('Peyzaj','Garden'),('Havuz, çatı ağacı ve teras bitkileri yapıyı tamamlıyor.','The pool, the rooftop tree and the terrace gardens complete the residence.')),
]
def txt(pair,tag="span",attrs=""):
    tr,en=pair
    return f'<{tag} {attrs} data-en="{esc(en)}">{esc(tr)}</{tag}>'

def path(dest):
    return prefix+('' if dest=='home' else dest+'/')

arrow='<svg aria-hidden="true" viewBox="0 0 32 20"><path d="M1 10h29M21 1l9 9-9 9"/></svg>'
def link(dest,label,cls="link"):
    href=dest
    meta=''
    if dest in pages:
        href=path(dest)
        meta=f'data-page="{dest}" data-shot="{pages[dest][1]}"'
    return f'<a class="{cls}" {meta} href="{href}">{txt(label)}{arrow}</a>'

def nav(dest, preview=False):
    current='aria-current="page"' if dest==key else ''
    image=f'<img src="{prefix}media/{pages[dest][1]}-760.webp" alt="" loading="lazy" width="80" height="54">' if preview else ''
    return f'<a href="{path(dest)}" data-page="{dest}" data-shot="{pages[dest][1]}" {current}>{image}{txt(pages[dest][0])}</a>'

def photo(name,hero=False,full=False):
    w,h=(1536,1024) if name in ('suite','loggia') else ((1671,941) if name=='roof' else (1672,941))
    url=prefix+'media/'+name
    loading='fetchpriority="high"' if hero else 'loading="lazy" decoding="async"'
    display='(max-width: 920px) 100vw, 78vw' if name in ('bay','pier','cape','grove') else '(max-width: 870px) 105vw, 61vw'
    sizes='' if hero or full else f'srcset="{url}-760.webp 760w, {url}.webp {w}w" sizes="{display}"'
    return f'<img class="plate" width="{w}" height="{h}" src="{url}.webp" {sizes} {loading} alt="{esc(photos[name][0])}" data-alt="{esc(photos[name][1])}">'

def story(s,i):
    name,label,title,copy,dest,cta=s
    return f"""<section class="story" id="{'salon' if i else 'story'}">
    <figure class="photograph {name}" data-light="{name}"><div class="exposure">{photo(name)}</div></figure>
    <div class="prose">{txt(label,'p','class="rubric"')}{txt(title,'h2')}{txt(copy,'p')}{link(dest,cta)}</div>
    </section>"""

# Four real, public landmarks. The imagined villa itself has no map pin.
places = [
    ('bay', 'Venetian Islands', ('Adaların arasından', 'Between the islands'),
     ('Köprüler, Miami ile Miami Beach arasında uzanan altı adayı birbirine bağlıyor. Villanın terası bu su yoluna dönük.',
      'Low bridges link six islands between Miami and Miami Beach. The terrace of Villa Astra faces this stretch of water.')),
    ('pier', 'South Pointe', ('Okyanusa açılan iskele', 'The ocean pier'),
     ('Miami Beach’in güney ucunda, iskelenin bir yanında kumsal, diğer yanında limandan çıkan gemiler var.',
      'At the southern tip of Miami Beach, the pier looks up the long curve of the beach on one side and across the shipping channel on the other.')),
    ('cape', 'Cape Florida', ('Key Biscayne feneri', 'The lighthouse'),
     ('Key Biscayne’in güneyinde, beyaz kulenin önünde dar bir kumsal var. Burada körfez Atlantik’e açılıyor.',
      'At the southern end of Key Biscayne, a narrow beach runs below the white tower. Here the bay opens to the Atlantic.')),
    ('grove', 'Coconut Grove', ('Dinner Key’de akşam', 'Evening at Dinner Key'),
     ('Dinner Key’de yelkenliler kıyı boyunca demirliyor. Gün batımına doğru suyun üzerinde direklerin uzun yansımaları kalıyor.',
      'Sailboats lie at anchor off the Coconut Grove waterfront. In the last light, the reflections of their masts stretch across the water.')),
]

def bay_section():
    pins = ['Venetian Islands, Miami Beach', 'South Pointe Pier, Miami Beach', 'Cape Florida Lighthouse, Key Biscayne', 'Dinner Key Marina, Coconut Grove']
    # Public points, projected to the same 520 × 400 bay drawing as biscayne.svg.
    marks = [(304,72), (362,130), (311,349), (152,211)]
    buttons, pics, details = [], [], []
    for i, (name, label, title, copy) in enumerate(places):
        x,y=marks[i]
        buttons.append(f'<button data-place="{name}" style="--x:{x/520:.3%};--y:{y/400:.3%}" aria-pressed="{str(not i).lower()}" aria-controls="viewpoint"><span>{label}</span><i aria-hidden="true"></i></button>')
        pics.append(f'<div class="vista" aria-hidden="{str(bool(i)).lower()}"><div class="tide">{photo(name)}</div></div>')
        href="https://www.google.com/maps/search/?api=1&amp;query="+quote(pins[i])
        maps=txt(("Haritada aç", "View on map"))
        details.append(f'<div class="detail" aria-hidden="{str(bool(i)).lower()}">{txt(title,"h2")}{txt(copy,"p")}<a class="map link" target="_blank" rel="noopener noreferrer" href="{href}">{maps}{arrow}</a></div>')
    return f"""<section id="story" class="bay-tour">
    <div class="shoreline">
      <div class="places" role="group" aria-label="Biscayne Körfezi" data-label="Biscayne Bay">
        <img loading="lazy" src="{prefix}biscayne.svg" width="520" height="400" alt="">
        {''.join(buttons)}
        <div class="bearing" aria-hidden="true"></div>
      </div>
      {txt(('Körfez boyunca','Along the bay'),'p','class="chart-title"')}
    </div>
    <figure class="panorama photograph">{''.join(pics)}</figure>
    <div class="prose"><div id="viewpoint" aria-live="polite" aria-atomic="true">{''.join(details)}</div>
    {link('contact', stories['location'][0][-1])}</div>
    </section>"""

def stages_section():
    buttons=''.join(f'<button data-at="{t}" aria-pressed="{str(t==17.2).lower()}">{txt(label)}</button>' for t,label,_ in stages)
    captions=''.join(txt(pair,'p','hidden' if t!=17.2 else '') for t,_,pair in stages)
    return f"""<section id="structure">
    {txt(('Yapının katmanları','Layers of the villa'),'h2')}
    <canvas class="study" width="1260" height="918" aria-hidden="true"></canvas>
    <div class="section-image"><div class="study-lens">{photo("coast", full=True)}<canvas hidden width="1672" height="941" aria-hidden="true"></canvas></div></div>
    <div class="stages" role="group" aria-label="Villa Astra">{buttons}</div>
    <div class="captions" aria-live="polite">{captions}</div>
    {link('interiors', ('İç mekânları keşfet','Explore the interiors'))}</section>"""

def contact():
    titles=[('Villa Astra','Villa Astra'),stories['home'][0][2],stories['architecture'][0][2],
            stories['interiors'][0][2],stories['interiors'][1][2],('DesignByAta','DesignByAta')]
    previews=''.join(f'<button data-sheet="{i}" aria-label="{esc(tr)}" data-label="{esc(en)}" aria-controls="proof" aria-pressed="{str(i==1).lower()}"></button>' for i,(tr,en) in enumerate(titles,1))
    return f"""<section id="studio" class="studio">
    <figure class="folio" hidden>
      <a class="proof" id="proof" target="_blank" rel="noopener" href="{prefix}contact/villa-astra-tr.pdf" aria-label="Villa Astra · PDF"></a>
      <div class="sheets" role="group" aria-label="Proje dosyası" data-label="Project brochure">{previews}</div>
    </figure>
    <div>{txt(('Proje dosyası','Project brochure'),'h2')}
    {txt(('Villa Astra’nın mimarisini, odalarını ve körfez manzarasını tek dosyada inceleyin.', 'Explore the architecture, rooms and bay views of Villa Astra in one document.'),'p')}
    <a href="{prefix}contact/villa-astra-tr.pdf" data-brochure download class="link">{txt(('Dosyayı indir (PDF)','Download brochure (PDF)'))}{arrow}</a></div>
    <div><h2>DesignByAta</h2>
    {txt(('Projenin mimari sunumu hakkında stüdyoya yazabilirsiniz.', 'Contact the studio about this architectural presentation.'),'p')}
    <a class="link" href="mailto:hello@designbyata.com?subject=Villa%20Astra%20Miami"><span>hello@designbyata.com</span>{arrow}</a></div>
    </section>"""

tour_title=('3D inceleme','3D tour')
tour_stops=[
    ('coast',('Dış cephe','Exterior')),
    ('pool',('Havuz','Pool')),
    ('room',('Salon','Living room')),
    ('roof',('Çatı terası','Rooftop')),
]

def tour_link():
    return f'<a href="#tour" data-tour-link>{txt(tour_title)}</a>'

def tour():
    stops=''.join(f'<button data-stop="{name}" aria-controls="look" aria-pressed="{str(i==0).lower()}">{txt(label)}</button>' for i,(name,label) in enumerate(tour_stops))
    tools=[
        ('out',('Uzaklaştır','Zoom out'),'M5 12h14'),
        ('in',('Yakınlaştır','Zoom in'),'M5 12h14M12 5v14'),
        ('reset',('İlk açıya dön','Reset view'),'M4 10a8.2 8.2 0 1 1 1.8 7.6M4 4v6h6'),
    ]
    controls=''.join(f'<button data-lens="{key}" aria-label="{tr}" data-label="{en}"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="{icon}"/></svg></button>' for key,(tr,en),icon in tools)
    return f"""<section id="tour" class="tour-section" aria-labelledby="tour-title">
    <div class="tour-bar">{txt(tour_title,'h2','id="tour-title"')}
    <div class="tour-stops" role="group" aria-labelledby="tour-title">{stops}</div></div>
    <div class="tour-frame">
    {photo('coast')}
    <div id="look" class="tour-camera" tabindex="0" role="group" aria-label="Villa Astra, 360 derece" data-label="Villa Astra, 360 degrees" aria-describedby="look-help"></div>
    <button class="tour-gate" hidden aria-controls="look"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M5 15l7-7 7 7"/></svg><span></span></button>
    </div>
    <div class="tour-legend">
    <p id="look-help" class="tour-help"><span class="degrees">360°</span>{txt(('Bakmak için sürükleyin','Drag to look around'))}</p>
    <div class="tour-tools">{controls}</div></div>
    <p class="tour-status" aria-live="polite"></p>
    </section>"""


def main(key):
    _,image,title,dest,cta=pages[key]
    home=key=='home'
    kicker=('Miami, Florida','Miami, Florida') if home or key=='location' else ('Villa Astra','Villa Astra')
    content=bay_section() if key=='location' else ''.join(story(item,i) for i,item in enumerate(stories.get(key,[])))
    if key=='architecture':
        content+=stages_section()
    if key=='contact':
        content=contact()
    terrain=f'<img class="terrain" src="{prefix}media/land.webp" width="1672" height="941" fetchpriority="high" alt=""><canvas class="building" width="1672" height="941" hidden aria-hidden="true"></canvas>' if home else ''
    anchor="studio" if key=='contact' else "story"
    scroll=f'<a class="down" href="#{anchor}" aria-label="Devam et" data-label="Continue"><svg viewBox="0 0 24 36" aria-hidden="true"><path d="M12 1v31M3 23l9 9 9-9"/></svg></a>' if dest in pages else ''
    return f"""<main data-view="{key}" tabindex="-1">
<section class="hero" aria-labelledby="name">
<div class="window"><div class="lens"><div class="scene {image}" data-scene="{image}">{photo(image,True)}{terrain}</div></div></div>
<div class="shade"></div>
<div class="heading">{txt(kicker,'p','class="place"')}{txt(title,"h1",'id="name"')}{link(dest,cta,"primary")}</div>
{scroll}
</section>
<div class="chapters">{content}</div>
</main>"""


def document():
    templates=''.join(f'<template data-route="{k}">{main(k)}</template>' for k in pages if k!=key)
    _,image,title,dest,cta=pages[key]
    page_title='Villa Astra · Miami, Florida' if key=='home' else f'{title[0]} · Villa Astra Miami'
    intro=stories[key][0][3][0] if key in stories else credit[0]
    media=prefix+'media/'+image+'.webp'
    brand=f'<a class="brand" href="{prefix}" data-page="home" data-shot="coast"><img src="{prefix}emblem.svg" width="46" height="46" alt="">ASTRA</a>'
    home=key=='home'
    motion='<style>@media (prefers-reduced-motion: no-preference) { @view-transition {navigation:auto} }</style><link rel="stylesheet" href="/assets/css/portfolio-entry.css" />' if home else ''
    scripts=['construction','study','elements','tour','astra']
    versions={'construction':'terraces1','study':'terraces1','elements':'biscayne1','astra':'biscayne1'}
    js=''.join(f'<script defer src="{prefix}{script}.js?v={versions.get(script, "sections1")}"></script>' for script in scripts)
    preload=f'<link rel="preload" as="image" href="{prefix}media/land.webp" fetchpriority="high">' if home else ''
    return f"""<!doctype html>
<html lang="tr" data-base="{prefix}" data-current="{key}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#1b1e1b">
<meta name="robots" content="noindex,follow">
<title>{esc(page_title)}</title>
<meta name="description" content="{esc(intro)}">
<meta property="og:title" content="{esc(page_title)}">
<meta property="og:type" content="website">
<meta property="og:image" content="https://designbyata.com/demo-astra/media/{image}.webp">
<link rel="icon" href="{prefix}emblem.svg" type="image/svg+xml">
{preload}<link rel="preload" as="image" href="{media}">
<link rel="preload" as="font" type="font/woff2" crossorigin href="{prefix}type/display.woff2">
{motion}<link rel="stylesheet" href="{prefix}astra.css?v=biscayne1">
<script>
const root=document.documentElement;
if (new URLSearchParams(location.search).get('lang')==='en') root.lang='en';
if (root.dataset.current==='home' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {{
  const origin=document.referrer && new URL(document.referrer);
  const internal=origin && origin.origin===location.origin && origin.pathname.includes('/demo-astra/');
  if (!internal || performance.getEntriesByType('navigation')[0]?.type==='reload') {{
    root.classList.add('assemble');
    window.astraTimeout=setTimeout(()=>root.classList.remove('assemble'),9000);
  }}
}}
</script>
{js}
</head>
<body>
<header>
{brand}
<div class="tools">
<a class="lang" href="?lang=en" hreflang="en" lang="en" aria-label="English">EN</a>
<button id="menu" aria-controls="directory" aria-haspopup="dialog" aria-expanded="false">{txt(('Bölümler','Sections'))}<i aria-hidden="true"></i></button>
</div>
</header>
{main(key)}
{tour()}
<footer>
<div class="row">{brand}<div class="sitemap">{''.join(nav(k) for k in pages)}{tour_link()}</div></div>
<div class="row">{txt(credit,'p')}<a class="studio-back" href="/tr/projects/#selected">{txt(back)}{arrow}</a></div>
</footer>
<dialog id="directory" aria-label="Bölümler" data-label="Sections">
<div class="directory-top">{txt(("Bölümler","Sections"))}<button id="close" autofocus aria-label="Kapat" data-label="Close"><svg viewBox="0 0 30 30" aria-hidden="true"><path d="M4 4l22 22M26 4 4 26"/></svg></button></div>
<nav class="routes" aria-label="Sayfalar" data-label="Pages">{''.join(nav(k,True) for k in pages)}
<a href="#tour" data-tour-link><span class="degrees" aria-hidden="true">360°</span>{txt(tour_title)}</a></nav>
<a class="studio-back" href="/tr/projects/#selected">{txt(back)}{arrow}</a>
</dialog>
<div id="notice" role="status" hidden></div>
{templates}
</body></html>
"""

if __name__=='__main__':
    for key in pages:
        prefix='/demo-astra/'
        folder=ROOT if key=='home' else ROOT/key
        folder.mkdir(exist_ok=True)
        (folder/'index.html').write_text(document())
