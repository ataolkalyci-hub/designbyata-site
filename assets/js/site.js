(() => {
  "use strict";
  const $ = (s) => document.querySelector(s),
    all = (s) => [...document.querySelectorAll(s)];
  const body = document.body,
    tr = document.documentElement.lang === "tr";
  const local = (en, tur) => (tr ? tur : en);
  const hero = $("section.hero, .film"),
    menu = $("#menu"),
    dialog = $("#enquiry");
  let lastTarget, originalY;
  $("#year").textContent = new Date().getFullYear();
  function position() {
    const pastHero = hero && hero.getBoundingClientRect().bottom <= 0;
    body.classList.toggle("scrolled", scrollY > 80);
    body.classList.toggle("past", !!pastHero);
  }
  addEventListener("pageshow", (event) => {
    if (event.persisted) position();
  });
  addEventListener("scroll", position, { passive: true });
  addEventListener("resize", position);
  if (hero?.classList.contains("homeHero")) {
    const scenes = $(".scenes"),
      slideBox = $("#slides");
    let index = 0;
    const slides = [scenes.firstElementChild, ...slideBox.content.querySelectorAll("img")];
    async function slide(delta) {
      index = (index + delta + slides.length) % slides.length;
      const img = slides[index];
      if (!img.isConnected) {
        img.loading = "eager";
        scenes.append(img);
      }
      try {
        await img.decode();
      } catch {
        if (!img.naturalWidth) return;
      }
      if (slides[index] !== img) return;
      slides.forEach((el, i) => {
        el.classList.toggle("active", i === index);
        el.setAttribute("aria-hidden", i !== index);
      });
      scenes.dispatchEvent(new Event("scenechange"));
      $("#count").textContent = "0" + (index + 1);
      $(".track").style.setProperty("--amount", String((index + 1) / slides.length));
    }
    $(".prev").onclick = () => {
      slide(-1);
      scheduleAuto();
    };
    $(".next").onclick = () => {
      slide(1);
      scheduleAuto();
    };
    $(".controls").hidden = false;
    // Autoplay: the hero advances on its own clock — no touch, no scroll.
    let heroInView = true;
    new IntersectionObserver(([e]) => (heroInView = e.isIntersecting), { threshold: 0.2 }).observe(scenes);
    let autoTimer;
    const tick = () => {
      if (
        heroInView &&
        !document.hidden &&
        !body.classList.contains("paused") &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      )
        slide(1);
      scheduleAuto();
    };
    function scheduleAuto() {
      clearTimeout(autoTimer);
      autoTimer = setTimeout(tick, 6500);
    }
    scheduleAuto();
  }
  all(".languages a").forEach((el) => {
    const route = el.href;
    const update = () => {
      const chapter = all("main section[id]")
        .reverse()
        .find((s) => s.getBoundingClientRect().top <= innerHeight * 0.32);
      el.href = route + (chapter && chapter.id !== "start" ? "#" + chapter.id : "");
    };
    el.addEventListener("click", update);
    el.addEventListener("focus", update);
  });
  function openModal(modal, trigger) {
    if (modal === menu) trigger.setAttribute("aria-expanded", "true");
    lastTarget = trigger;
    originalY = scrollY;
    modal.showModal();
    modal.scrollTop = 0;
  }
  all("dialog").forEach((modal) => {
    modal.querySelector(".close").onclick = () => modal.close();
    modal.onclose = () => {
      if (modal === menu) lastTarget.setAttribute("aria-expanded", "false");
      window.scrollTo(0, originalY);
      lastTarget?.focus({ preventScroll: true });
    };
    modal.onkeydown = (e) => {
      if (e.key !== "Tab") return;
      const list = [...modal.querySelectorAll("a,button,input,textarea,select")].filter(
        (el) => el.getClientRects().length && !el.disabled,
      );
      const first = list[0],
        last = list.at(-1);
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
  });
  $(".openMenu").onclick = (e) => openModal(menu, e.currentTarget);
  const form = $("#enquiry form"),
    send = $("form button"),
    status = $("#enquiry [role=status]");
  const initial = send.textContent;
  let pending = false;
  if (dialog.showModal) {
    all("[data-enquire]").forEach(
      (el) =>
        (el.onclick = (e) => {
          e.preventDefault();
          if (form.hidden) {
            form.reset();
            form.hidden = false;
            status.textContent = "";
            send.textContent = initial;
          }
          if (!pending) $("#interest").selectedIndex = Number(el.dataset.enquire);
          openModal(dialog, el);
          if (!pending) $("#given-name").focus({ preventScroll: true });
        }),
    );
    body.classList.add("ready");
  }
  // Wrap only the label text. Keyboard focus and control positions never move.
  all(".field label:not([for=consent])").forEach((label) => {
    const text = label.firstChild;
    if (text?.nodeType !== Node.TEXT_NODE) return;
    const caption = document.createElement("span");
    text.replaceWith(caption);
    caption.append(text);
  });
  const required = all("form [required]");
  function validate(el) {
    const empty = el.type === "checkbox" ? !el.checked : !el.value.trim();
    const invalidEmail =
      el.type === "email" && (!el.validity.valid || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value));
    const error = empty
      ? el.type === "checkbox"
        ? local("Please give your consent.", "Lütfen iletişim izni verin.")
        : local("Required field.", "Bu alan zorunludur.")
      : invalidEmail
        ? local("Enter a valid email address.", "Geçerli bir e-posta adresi girin.")
        : "";
    el.setAttribute("aria-invalid", !!error);
    document.getElementById(el.getAttribute("aria-describedby")).textContent = error;
    return !error;
  }
  required.forEach((el) => (el.oninput = () => validate(el)));
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (pending || form.elements._honey.value || form.hidden) return;
    const invalid = required.filter((el) => !validate(el));
    if (invalid.length) {
      invalid[0].focus();
      return;
    }
    pending = true;
    const data = new FormData(form);
    send.disabled = true;
    send.textContent = local("Sending…", "Gönderiliyor…");
    status.className = "";
    status.textContent = send.textContent;
    const controller = new AbortController(),
      timer = setTimeout(() => controller.abort(), 12000);
    try {
      const res = await fetch(form.action, {
        method: "POST",
        body: data,
        headers: { Accept: "application/json" },
        signal: controller.signal,
      });
      const result = await res.json().catch(() => null);
      if (!res.ok || !(result?.success === true || result?.success === "true")) throw Error("rejected");
      form.hidden = true;
      status.textContent =
        local("Thank you. Your request has been received.", "Teşekkür ederiz. Talebiniz alındı.") +
        " " +
        new Date().toLocaleString(tr ? "tr-TR" : "en-US");
      if (dialog.open) dialog.querySelector(".close").focus();
    } catch (err) {
      status.className = "error";
      status.textContent = controller.signal.aborted
        ? local("Request timed out. Please try again.", "İstek zaman aşımına uğradı. Lütfen tekrar deneyin.")
        : err.message === "rejected"
          ? local(
              "Delivery was not confirmed. Retry or email us.",
              "Gönderim doğrulanamadı. Tekrar deneyin veya e-posta gönderin.",
            )
          : local("Check your connection and retry.", "Bağlantınızı kontrol edip tekrar deneyin.");
      send.textContent = local("Try again", "Tekrar dene");
    } finally {
      clearTimeout(timer);
      pending = false;
      send.disabled = false;
    }
  };
})();
