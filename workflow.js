// How it works clips: play only while on screen in a visible tab, never under reduced motion.
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const slots = [...document.querySelectorAll("[data-demo-scene]")]
  .map(row => ({ video: row.querySelector("video.screen-clip"), visible: false }))
  .filter(slot => slot.video);

function sync(slot) {
  const { video } = slot;
  if (slot.visible && !document.hidden && !reduced.matches) {
    video.play().catch(error => console.error("A How it works clip could not play. Showing its poster.", error));
    return;
  }
  video.pause();
  if (reduced.matches && video.currentTime > 0) {
    video.currentTime = 0;
    video.load();
  }
}

const observer = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    const slot = slots.find(item => item.video === target);
    slot.visible = isIntersecting;
    sync(slot);
  }
}, { threshold: 0.25 });

slots.forEach(slot => observer.observe(slot.video));
document.addEventListener("visibilitychange", () => slots.forEach(sync));
reduced.addEventListener("change", () => slots.forEach(sync));
