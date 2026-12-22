(() => {
  const home = document.querySelector(".home-page");
  if (!home) return;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tabs = [...home.querySelectorAll('.play-tabs [role="tab"]')];
  const video = home.querySelector(".demo-video video");
  const sources = [...video.querySelectorAll("source")].map(element => ({
    element, src: element.getAttribute("src")
  }));
  const revealItems = [...home.querySelectorAll(
    ".demo-video, .split-card, #solution .h2, #solution p, .section-head, .play-panel, #data .h2, #data p, .faq-card, .demo .home-columns"
  )];
  const seen = new WeakSet();
  let revealObserver;
  let visible = false;
  let manuallyPaused = false;

  home.classList.add("has-scroll-motion");

  function selectTab(tab, focus = false) {
    for (const item of tabs) {
      const selected = item === tab;
      item.setAttribute("aria-selected", String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute("aria-controls")).hidden = !selected;
    }
    if (focus) tab.focus();
  }

  function setupTabs() {
    home.querySelector(".play-tabs").hidden = false;
    tabs.forEach((tab, index) => {
      const panel = document.getElementById(tab.getAttribute("aria-controls"));
      panel.setAttribute("role", "tabpanel");
      tab.addEventListener("click", () => selectTab(tab));
      tab.addEventListener("keydown", event => {
        const next = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: tabs.length - 1 }[event.key];
        if (next === undefined) return;
        event.preventDefault();
        selectTab(tabs[(next + tabs.length) % tabs.length], true);
      });
    });
    selectTab(tabs[0]);
  }

  function setupReveals() {
    revealObserver?.disconnect();
    if (reduced.matches || !("IntersectionObserver" in window)) {
      revealItems.forEach(item => {
        item.classList.remove("motion-pending");
        if (reduced.matches) seen.add(item);
      });
      return;
    }
    revealObserver = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.remove("motion-pending");
        seen.add(entry.target);
        revealObserver.unobserve(entry.target);
      }
    }, { threshold: .05, rootMargin: "0px 0px -24px 0px" });
    revealItems.forEach((item, index) => {
      if (seen.has(item)) return;
      item.style.setProperty("--reveal-delay", `${Math.min(index % 4, 3) * 80}ms`);
      item.classList.add("motion-item", "motion-pending");
      revealObserver.observe(item);
    });
  }

  function syncVideo() {
    if (!visible || document.hidden || reduced.matches || manuallyPaused) {
      video.pause();
      return;
    }
    video.play().catch(error => {
      // A viewport/motion change can cancel an outstanding play request.
      if (error.name !== "AbortError") console.warn("Demo video could not play. Click or use the keyboard to retry.", error);
    });
  }

  function toggleVideo() {
    if (reduced.matches) return;
    manuallyPaused = !video.paused;
    syncVideo();
  }

  function updateMotion() {
    if (reduced.matches) {
      video.pause();
      video.removeAttribute("autoplay");
      video.controls = false;
      sources.forEach(({ element }) => element.removeAttribute("src"));
      video.load();
    } else {
      const restoreSources = sources.some(({ element }) => !element.hasAttribute("src"));
      sources.forEach(({ element, src }) => element.setAttribute("src", src));
      if (restoreSources) video.load();
      video.setAttribute("autoplay", "");
      video.controls = false;
    }
    setupReveals();
    syncVideo();
  }

  video.pause();
  video.addEventListener("click", toggleVideo);
  video.addEventListener("keydown", event => {
    if (event.key !== " " && event.key !== "Enter") return;
    event.preventDefault();
    if (!event.repeat) toggleVideo();
  });
  video.addEventListener("play", () => {
    if (reduced.matches || !visible || document.hidden || manuallyPaused) {
      video.pause();
    }
  });
  video.addEventListener("error", () => console.error("Demo video could not load.", video.error));
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= .15;
      syncVideo();
    }, { threshold: [0, .15] }).observe(video);
  } else visible = true;
  document.addEventListener("visibilitychange", syncVideo);
  reduced.addEventListener("change", updateMotion);
  setupTabs();
  updateMotion();
})();
