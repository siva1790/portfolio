(() => {
  const root = document.documentElement;
  const stage = document.querySelector(".studio-stage");
  const canvas = stage.querySelector("canvas");
  const boardLayer = document.querySelector(".studio-board-links");
  const header = document.querySelector(".studio-header");
  const menu = document.querySelector(".studio-nav");
  const sceneLabel = stage.querySelector("[data-scene]");
  const meter = stage.querySelector(".studio-meter i");
  const notes = document.querySelector(".studio-notes");
  const scrollPrompt = document.querySelector(".studio-scroll-prompt");
  const chapters = [...document.querySelectorAll(".studio-chapter")];
  const copies = chapters.map(section => section.querySelector(".studio-copy"));
  const projects = [...document.querySelectorAll(".studio-project")];
  const articles = [...document.querySelectorAll("#writing .studio-list a")];
  const leadership = document.querySelector("#leadership");
  const writing = document.querySelector("#writing");
  const about = document.querySelector("#about");
  const sectionLinks = [...menu.querySelectorAll("[data-nav]")];
  const motion = matchMedia("(prefers-reduced-motion: no-preference)");
  const landscape = matchMedia("(orientation: landscape)");
  const textures = { gallery: projects.map(() => new Image()), avatar: new Image() };
  const animated = window.PortfolioStudio.create(canvas, textures, {
    interactiveBoards: true,
    interactiveBooks: true,
    continuousCamera: true,
    showRecognition: false,
    showAwards: true,
    roomSigns: { leadership: leadership.dataset.room, reading: writing.dataset.room, about: about.dataset.room, aboutSubtitle: about.dataset.roomSubtitle }
  });
  const boardLinks = window.StudioBoardLinks.create(boardLayer, canvas, [
    ...projects.map(project => ({ title: project.querySelector("h2").textContent, href: project.querySelector(".studio-primary").href })),
    ...articles.map(article => ({ href: article.href, label: "Read article: " + article.textContent }))
  ]);
  let frame = 0;
  let refreshPending = true;
  let layouts = [];
  let beats = [];
  let layoutKey = "";
  let fontReady = false;
  let cameraPosition;
  let cameraTime;
  let headerHeight = 0;
  let previous = "";
  let lastFrame = "";
  let focusNextStep = false;

  const clamp = value => Math.max(0, Math.min(1, value));
  const ease = value => value * value * (3 - 2 * value);

  function scrollPosition(top) {
    const last = beats.length - 1;
    const upcoming = beats.findIndex(beat => beat.start > top);
    const index = upcoming < 0 ? last : Math.max(0, upcoming - 1);
    const next = Math.min(last, index + 1);
    const from = beats[index], to = beats[next];
    const distance = next === index ? innerHeight - headerHeight : to.start - from.start;
    return { index, next, from, to, fraction: clamp((top - from.start) / Math.max(distance, 1)) };
  }

  function highlight(index, part = 0, pageCount = 1) {
    const key = [index, part, pageCount].join("/");
    if (key === previous) return;
    previous = key;
    const chapter = chapters[index];
    const group = chapter.dataset.group;
    sectionLinks.forEach(link => {
      if (group === link.dataset.nav) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
    const title = group === "work" ? copies[index].querySelector("h2").textContent : chapter.dataset.room;
    sceneLabel.textContent = pageCount > 1 ? title + " · " + (part + 1) + " of " + pageCount : title;
  }

  function setCard(copy, opacity, active) {
    copy.classList.toggle("in-frame", opacity > .001);
    copy.inert = !active;
    if (active) copy.removeAttribute("aria-hidden");
    else copy.setAttribute("aria-hidden", "true");
    if (opacity > 0) copy.style.setProperty("--copy-opacity", opacity);
  }

  function refresh() {
    root.classList.toggle("studio-ready", Boolean(animated));
    root.classList.toggle("motion-ready", Boolean(animated && motion.matches));
    headerHeight = header.offsetHeight;
    root.style.setProperty("--header", headerHeight + "px");
    const key = [innerWidth, innerHeight, headerHeight, landscape.matches, fontReady].join("/");
    const changed = key !== layoutKey;
    const previous = changed && beats.length ? scrollPosition(scrollY) : null;
    if (animated && changed) {
      layouts.flat().forEach(page => page.remove());
      copies.forEach(copy => copy.remove());
      layouts = chapters.map((chapter, index) => {
        if (chapter.classList.contains("studio-contact-single")) {
          chapter.append(copies[index]);
          return [copies[index]];
        }
        const pages = window.StudioPages.build(copies[index], chapter);
        chapter.style.setProperty("--page-count", pages.length);
        return pages;
      });
    }
    layoutKey = key;
    beats = chapters.flatMap((chapter, scene) => {
      const bounds = chapter.getBoundingClientRect();
      const start = scene === 0 ? 0 : bounds.top + scrollY - headerHeight;
      if (!animated) return [{ scene, start, part: 0 }];
      const pages = layouts[scene];
      const last = scene === chapters.length - 1;
      const span = last ? Math.max(0, bounds.height - innerHeight + headerHeight) : bounds.height;
      const step = span / Math.max(1, last ? pages.length - 1 : pages.length);
      return pages.map((copy, part) => ({ scene, part, start: start + step * part, copy }));
    });
    if (previous) {
      const sameScene = beats.filter(beat => beat.scene === previous.from.scene);
      const start = sameScene[Math.min(previous.from.part, sameScene.length - 1)];
      const end = beats[beats.indexOf(start) + 1] ?? start;
      const top = start.start + (end.start - start.start) * previous.fraction;
      if (Math.abs(top - scrollY) > 1) window.scrollTo({ top, behavior: "instant" });
      cameraPosition = undefined;
    }
    lastFrame = "";
  }

  function loadArtwork(current) {
    for (let index = Math.max(0, current - 2); index <= Math.min(5, current); index++) {
      const image = textures.gallery[index];
      if (!image.hasAttribute("src")) image.src = projects[index].querySelector("img").src;
    }
    if (current >= 7 && !textures.avatar.hasAttribute("src")) textures.avatar.src = "artwork/avatar.webp";
  }

  function draw(now) {
    frame = 0;
    if (refreshPending) {
      refreshPending = false;
      refresh();
    }
    const last = beats.length - 1;
    const { index, next, from, to, fraction } = scrollPosition(scrollY);

    if (!animated) {
      highlight(from.scene);
      return;
    }

    const phase = motion.matches && next !== index ? fraction : 0;
    // Slow down as the camera passes a scene without stopping at every scene boundary.
    const travel = .45 * phase + .55 * ease(phase);
    const targetPosition = from.scene + (to.scene - from.scene) * travel;
    if (!motion.matches || cameraPosition === undefined) cameraPosition = targetPosition;
    else {
      const elapsed = Math.min(32, now - cameraTime);
      cameraPosition += (targetPosition - cameraPosition) * (1 - Math.exp(-elapsed / 44));
    }
    cameraTime = now;
    const cameraMoving = Math.abs(cameraPosition - targetPosition) > .0015;
    if (cameraMoving) schedule();
    else cameraPosition = targetPosition;

    const current = phase < .5 ? from : to;
    const atContact = current.scene === chapters.length - 1;
    const enteringContact = from.scene !== to.scene && to.scene === chapters.length - 1;
    root.toggleAttribute("data-contact-card", atContact);
    const pageCount = layouts[current.scene].length;
    const detail = !motion.matches ? .5 : from.scene === to.scene
      ? (from.part + (next === index ? 0 : fraction)) / pageCount
      : (current.part + (current === from ? clamp(fraction / .62) : 0)) / pageCount;
    loadArtwork(current.scene);
    highlight(current.scene, current.part, pageCount);

    // The contact card changes position and color, so fade its copy on its own background.
    const outgoing = 1 - ease(clamp((phase - (enteringContact ? .30 : .36)) / .20));
    const incoming = ease(clamp((phase - (enteringContact ? .50 : .44)) / .20));
    const showPrompt = from.scene === 0 && from.part === 0 && phase < .40;
    scrollPrompt.hidden = !showPrompt;
    root.toggleAttribute("data-scroll-prompt", showPrompt);
    const notesOpacity = from.scene !== 0 ? 0 : to.scene === 0 ? 1 : outgoing;
    notes.style.setProperty("--notes-opacity", notesOpacity);
    notes.classList.toggle("in-frame", notesOpacity > .001);
    root.toggleAttribute("data-at-desk", notesOpacity > .001);
    if (notesOpacity >= .95) notes.removeAttribute("aria-hidden");
    else notes.setAttribute("aria-hidden", "true");
    beats.forEach(({ copy }, stop) => {
      const opacity = stop === index ? outgoing : stop === next ? incoming : 0;
      const hasFocus = copy === current.copy && copy.contains(document.activeElement);
      setCard(copy, opacity, opacity >= .95 || (opacity > 0 && hasFocus));
      if (focusNextStep && stop === 1 && opacity >= .95) {
        focusNextStep = false;
        copy.tabIndex = -1;
        copy.focus({ preventScroll: true });
      }
    });

    const aspect = landscape.matches ? .72 : .5;
    const key = [cameraPosition.toFixed(4), aspect, detail.toFixed(2)].join("/");
    if (key !== lastFrame) {
      lastFrame = key;
      const headerRatio = Math.min(.3, headerHeight / innerHeight);
      const boards = animated.draw(cameraPosition, aspect, detail, landscape.matches ? .5 + headerRatio * .5 : .31 + headerRatio * .64);
      root.toggleAttribute("data-boards-active", boardLinks.update(boards));
    }
    meter.style.transform = "scaleX(" + (index + phase) / last + ")";
  }

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function remeasure() {
    refreshPending = true;
    schedule();
  }

  function imageReady() {
    lastFrame = "";
    schedule();
  }

  root.classList.add("opening-cue");
  scrollPrompt.addEventListener("click", event => {
    if (!beats[1]) return;
    focusNextStep = event.detail === 0;
    window.scrollTo({ top: beats[1].start, behavior: motion.matches ? "smooth" : "instant" });
  });
  textures.gallery.concat(textures.avatar).forEach(image => image.addEventListener("load", imageReady));
  document.fonts?.ready.then(() => { fontReady = true; remeasure(); });
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("hashchange", schedule);
  window.addEventListener("resize", remeasure);
  window.addEventListener("pageshow", remeasure);
  document.addEventListener("visibilitychange", imageReady);
  motion.addEventListener("change", remeasure);
  landscape.addEventListener("change", remeasure);
  const observer = new ResizeObserver(remeasure);
  observer.observe(header);
  observer.observe(document.querySelector(".studio-chapters"));
  observer.observe(canvas);

  refresh();
  refreshPending = false;
  const hash = location.hash === "#credentials" ? "#resume" : location.hash;
  const target = chapters.find(chapter => "#" + chapter.id === hash);
  if (target) target.scrollIntoView({ behavior: "instant" });
  draw(performance.now());
})();
