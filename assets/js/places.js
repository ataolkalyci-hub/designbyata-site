// Still photographs are fetched on selection, never on a timer or on keyboard focus.
window.createPlaces = (host, select, zoom, rotate) => {
  const tour = host.dataset.tour;
  const suite = host.querySelector(".suite");
  const guide = host.querySelector(".room-guide");
  const look = host.querySelector(".look");
  const first = look.querySelector("img");
  const expand = suite.querySelector(".expand");
  const initial = first.getAttribute("src");
  const base = "/assets/rooms/" + tour + "-";
  const text = (line) => {
    const values = line.split("|");
    return values[["en","tr","es","de","fr","pt"].indexOf(document.documentElement.lang)] || values[0];
  };
  const scenes = {
    tower: [
      ["lounge",.48,"Lounge|Salon|Salón|Salon|Salon|Sala"],
      ["gallery",.5,"Gallery|Galeri|Galería|Galerie|Galerie|Galeria",
        "Bronze sculpture between paintings above the bay.|Körfeze bakan galeride iki tablo arasında bronz heykel.|Una escultura de bronce entre dos cuadros frente a la bahía.|Bronzeskulptur zwischen Gemälden über der Bucht.|Sculpture en bronze entre deux tableaux face à la baie.|Escultura de bronze entre duas pinturas sobre a baía.",
        "Art gallery|Sanat galerisi|Galería de arte|Kunstgalerie|Galerie d’art|Galeria de arte"],
      ["cinema",.5,"Cinema|Sinema|Cine|Kino|Cinéma|Cinema",
        "A mountain fills the screen beyond the leather seats.|Deri koltukların karşısındaki perdede dağ manzarası.|Un paisaje de montaña al fondo de las butacas de cuero.|Eine Berglandschaft auf der Leinwand vor Ledersesseln.|Paysage de montagne à l’écran devant les fauteuils en cuir.|Uma paisagem de montanha no ecrã em frente às poltronas de couro.",
        "Screening room|Sinema salonu|Sala de cine|Kinosaal|Salle de cinéma|Sala de cinema"],
      ["spa",.5,"Spa|Spa|Spa|Spa|Spa|Spa",
        "Travertine, steam and a pool of green tile.|Traverten duvarlar arasında buhar ve yeşil mozaikli havuz.|Vapor y una piscina de azulejos verdes entre muros de travertino.|Dampf und ein grün gefliestes Becken zwischen Travertinwänden.|Vapeur et bassin de carreaux verts entre les murs en travertin.|Vapor e piscina de azulejos verdes entre paredes de travertino."],
      ["pool",.468,"Pool|Havuz|Piscina|Pool|Piscine|Piscina",
        "The city lights reflected in the infinity pool at dusk.|Gün batımında şehir ışıklarının yansıdığı sonsuzluk havuzu.|Luces de la ciudad reflejadas en la piscina al anochecer.|Die Lichter der Stadt spiegeln sich in der Dämmerung im Pool.|Reflets de la ville dans la piscine à débordement au crépuscule.|Luzes da cidade refletidas na piscina ao anoitecer.",
        "Pool, floor 55|55. kat havuzu|Piscina, planta 55|Pool im 55. Stock|Piscine au 55ᵉ étage|Piscina no piso 55"]
    ],
    nacar: [
      ["lounge",.49,"Lounge|Salon|Sala"],
      ["bedroom",.398,"Suite|Süit|Suite",
        "A linen bed, oak dressing room and the open balcony.|Keten örtülü yatak, meşe giyinme odası ve açık balkon.|Cama de lino, vestidor de roble y balcón abierto.",
        "Main bedroom|Yatak odası|Dormitorio principal"],
      ["bath",.497,"Bath|Banyo|Baño",
        "Morning sun through the shutters above a stone tub.|Taş küvetin üzerine düşen panjur gölgeleri.|La luz de la mañana sobre una bañera de piedra."],
      ["loggia",.52,"Terrace|Teras|Terraza",
        "Two wicker chairs under the pergola face the bay.|Pergolanın gölgesinde körfeze dönük iki hasır koltuk.|Dos butacas de mimbre bajo la pérgola frente a la bahía."],
      ["garden",.50,"Garden|Bahçe|Jardín",
        "A path beneath sea grape trees leads down to the dock.|Ağaçların gölgesinden iskeleye inen taş yol.|Un camino de piedra a la sombra de los árboles conduce al muelle.",
        "Waterfront garden|Kıyı bahçesi|Jardín junto al agua"]
    ],
    nella: [
      ["helm",.5,"Helm|Dümen|Timón"],
      ["bow",.514,"Bow|Pruva|Proa",
        "A line of sun runs from Miami to the bow. Turn around to see the mast.|Miami’den pruvaya uzanan gün ışığı. Arkanızda yelken direği var.|Un reflejo del sol une Miami y la proa. El mástil está a tu espalda.",
        "Bow at sunset|Gün batımında pruva|Proa al atardecer"],
      ["saloon",.5,"Saloon|Salon|Salón",
        "A reading lamp and two seats either side of the cabin table.|Kamaraya uzanan ahşap masanın iki yanında oturma yerleri.|Bancos a ambos lados de la mesa de madera, junto al camarote.",
        "Below deck|Alt güverte|Bajo cubierta"],
      ["cabin",.49,"Cabin|Kamara|Camarote",
        "Two portholes cast light on the berth in the bow.|Baş kamarada lumbozlardan yatağa vuran ışık.|Dos ojos de buey iluminan la litera de proa.",
        "Forward cabin|Baş kamara|Camarote de proa"]
    ]
  }[tour].map(([id, angle, label, alt, title], i) => ({
    id, angle, label, alt, title:title || label,
    src: i ? base + id + ".webp" : initial,
    preview: base + id + "-sm.webp"
  }));
  const node = (parent,tag,cls) => {
    const el = document.createElement(tag);
    el.className = cls;
    parent.append(el);
    return el;
  };
  function control(parent, cls, path) {
    const b = node(parent,"button",cls);
    b.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.4" fill="none" aria-hidden="true">'+path+'</svg>';
    return b;
  }
  const tools = suite.querySelector(".pan-tools") || node(suite,"div","pan-tools");
  const again = suite.querySelector(".again");
  if (again) tools.append(again);
  const magnify = control(tools,"zoom-place",'<circle cx="10" cy="10" r="6.8"/><path d="m15 15 6 6M6.5 10h7"/><path d="M10 6.5v7"/>');
  tools.append(expand);
  magnify.onclick=zoom;
  magnify.setAttribute("aria-pressed","false");
  if (tour === "nella") {
    const signal = node(suite,"div","bearing");
    signal.setAttribute("aria-hidden","true");
    signal.innerHTML = '<svg width="96" height="32" viewBox="0 0 112 36" fill="none" stroke="currentColor"><path d="M5 10Q40-3 77 6T109 18Q104 25 77 30T5 26ZM17 10H40V26H17ZM46 9H66L80 14V22L66 27H46Z"/><path d="M53 12v12M60 12v12M67 12v12M22 12v12M92 13v10M86 11v14"/><circle class="on-deck" cx="0" cy="18" r="4"/></svg>360°';
  }
  const tray = node(suite,"div","place-strip");
  tray.hidden = true;
  const point = node(guide,"section","view-turn");
  point.hidden = true;
  const prev = control(point,"back-angle",'<path d="M20 12H3m7-7-7 7 7 7"/>');
  const name = node(point,"span","current-place");
  const next = control(point,"ahead-angle",'<path d="M4 12h17m-7-7 7 7-7 7"/>');
  prev.onclick = () => rotate(-1);
  next.onclick = () => rotate(1);
  const toolbar = node(tray,"div","place-strip-list");
  toolbar.setAttribute("role","toolbar");
  toolbar.setAttribute("aria-orientation","horizontal");
  const message = node(tray,"span","place-message");
  message.setAttribute("role","status");
  const choices = scenes.map((scene,i) => {
    const button = node(toolbar,"button","destination");
    button.dataset.place = scene.id;
    button.onclick=()=>select(i);
    const frame=node(button,"span","vignette");
    const image=node(frame,"img","");
    image.alt="";
    image.width=256;
    image.height=154;
    image.fetchPriority="low";
    image.onerror=()=>{frame.classList.add("no-preview");image.hidden=true;};
    image.src=scene.preview;
    node(button,"span","place-caption");
    return button;
  });

  // Astryx useListFocus pattern. Move focus, then activate explicitly.
  function tabStop(i) {
    choices.forEach((b,n)=>b.tabIndex=n===i?0:-1);
  }
  toolbar.onkeydown=(event)=>{
    const index=choices.indexOf(event.target);
    if(index<0)return;
    const count=choices.length;
    const to={Home:0, End:count-1, ArrowLeft:(index+count-1)%count, ArrowRight:(index+1)%count}[event.key];
    if(to===undefined)return;
    event.preventDefault();
    tabStop(to);
    choices[to].focus({preventScroll:true});
  };
  let current=0;
  toolbar.onfocusout=e=>{if(!toolbar.contains(e.relatedTarget))tabStop(current);};

  function pending(index) {
    message.textContent="";
    toolbar.setAttribute("aria-busy",String(index!==null));
    choices.forEach((button,n)=>button.classList.toggle("travelling",index===n));
  }
  function fault() {
    pending(null);
    message.textContent=text("Couldn’t load this view. Choose it again.|Görüntü yüklenemedi. Yeniden seçin.|No se ha cargado. Vuelve a elegir la vista.|Ansicht nicht geladen. Erneut auswählen.|Vue indisponible. Sélectionnez-la à nouveau.|Não foi possível carregar. Selecione de novo.");
  }
  // The view controls share a fixed row. As the new photo takes over,
  // let the previous labels leave before drawing the new ones.
  const angles=guide.querySelector("div");
  const still=matchMedia("(prefers-reduced-motion:reduce)");
  let outgoing, incoming;
  function caption(i) {
    outgoing?.remove();
    incoming?.cancel();
    const animate=i!==current && !still.matches && !guide.hidden;
    if (animate) {
      const ghost=(current ? point : angles).cloneNode(true);
      ghost.inert=true;
      ghost.setAttribute("aria-hidden","true");
      guide.append(ghost);
      outgoing=ghost;
      const exit=ghost.animate([{opacity:1},{opacity:0}],{duration:155,easing:"cubic-bezier(.22,1,.36,1)"});
      exit.onfinish=exit.oncancel=()=>ghost.remove();
    }
    name.textContent=text(scenes[i].title);
    point.hidden=i===0;
    angles.hidden=i!==0;
    if (animate)
      incoming=(i ? point : angles).animate([{opacity:0},{opacity:1}],{
        delay:135, duration:350, fill:"backwards", easing:"cubic-bezier(.22,1,.36,1)",
      });
  }
  function update(i=current) {
    caption(i);
    current=i;
    const place=scenes[i];
    suite.dataset.scene=place.id;
    choices.forEach((button,n)=>{
      button.setAttribute("aria-pressed",String(i===n));
      button.lastElementChild.textContent=text(scenes[n].label);
      button.setAttribute("aria-label",text(scenes[n].label)+" — "+text(scenes[n].title));
      if(scenes[n].label===scenes[n].title)button.removeAttribute("aria-label");
    });
    tabStop(i);
    toolbar.setAttribute("aria-label",text("Choose a view|Mekân seçin|Elige una vista|Ansicht wählen|Choisir une vue|Escolher uma vista"));
    const description=text("Drag or use the arrow keys to look around.|Sürükleyin veya ok tuşlarıyla çevreye bakın.|Arrastra o usa las flechas para mirar alrededor.|Ziehen oder die Pfeiltasten verwenden.|Faites glisser ou utilisez les flèches.|Arraste ou use as setas para olhar em volta.");
    look.setAttribute("aria-label",text(place.title)+". "+description);
    if (i) look.querySelector(".surround:not([aria-hidden]) img").alt=text(place.alt);
    prev.setAttribute("aria-label",text("Turn left|Sola dön|Girar a la izquierda|Nach links drehen|Tourner à gauche|Virar à esquerda"));
    next.setAttribute("aria-label",text("Turn right|Sağa dön|Girar a la derecha|Nach rechts drehen|Tourner à droite|Virar à direita"));
    magnify.setAttribute("aria-label",text("Zoom|Yakınlaştır|Ampliar|Vergrößern|Agrandir|Ampliar"));
    if(tour==="nella"){
      expand.dataset.open=text("Full screen|Tam ekran|Pantalla completa");
      expand.dataset.close=text("Close|Kapat|Cerrar");
      expand.setAttribute("aria-label",host.querySelector("dialog").open?expand.dataset.close:expand.dataset.open);
    }
    pending(null);
  }
  document.addEventListener("editionlanguage",()=>update());
  update();
  return {scenes,update,pending,fault,magnify,tray};
};
