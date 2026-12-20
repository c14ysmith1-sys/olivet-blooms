const root = document.documentElement;
const header = document.querySelector(".site-header");
const mobileMenu = document.querySelector("[data-mobile-menu]");
const menuButton = document.querySelector("[data-menu-toggle]");
const mobileNav = document.querySelector("#mobile-nav");
const stickyHeader = matchMedia("(min-width: 55rem) and (min-height: 32rem)");

function sizeAnchorOffset() {
  root.style.setProperty("--sticky-height", stickyHeader.matches ? `${header.offsetHeight}px` : "0px");
}

sizeAnchorOffset();
stickyHeader.addEventListener("change", sizeAnchorOffset);
new ResizeObserver(sizeAnchorOffset).observe(header);

function reportMenuState() {
  menuButton.setAttribute("aria-expanded", String(mobileMenu.open));
}
reportMenuState();
mobileMenu.addEventListener("toggle", reportMenuState);
mobileMenu.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mobileMenu.open) {
    mobileMenu.open = false;
    reportMenuState();
    menuButton.focus();
  }
});
mobileNav.addEventListener("click", (event) => {
  const link = event.target.closest('a[href^="#"]');
  if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const target = document.getElementById(link.hash.slice(1));
  mobileMenu.open = false;
  reportMenuState();
  if (target) {
    target.tabIndex = -1;
    requestAnimationFrame(() => target.focus({ preventScroll: true }));
  }
});

const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
const deepMotion = matchMedia("(min-width: 55rem) and (hover: hover) and (pointer: fine)");
const hero = document.querySelector(".hero-visual");
const motionButtons = [...document.querySelectorAll("[data-motion-toggle]")];
const activeReveals = new Set();
let motionEnabled = !reduceMotion.matches;
let heroVisible = false;
let frame = 0;

function resetScene() {
  cancelAnimationFrame(frame);
  frame = 0;
  for (const name of ["--arch-offset", "--line-offset", "--photo-offset", "--foreground-offset"]) {
    hero.style.removeProperty(name);
  }
}

function updateScene() {
  frame = 0;
  const progress = Math.max(0, Math.min(1, -hero.getBoundingClientRect().top / hero.offsetHeight));
  hero.style.setProperty("--arch-offset", `${24 * progress}px`);
  hero.style.setProperty("--line-offset", `${-36 * progress}px`);
  hero.style.setProperty("--photo-offset", `${12 * progress}px`);
  hero.style.setProperty("--foreground-offset", `${-36 * progress}px`);
}

function scheduleScene() {
  if (!frame && motionEnabled && deepMotion.matches && heroVisible && !document.hidden) {
    frame = requestAnimationFrame(updateScene);
  }
}

function setMotion(enabled) {
  motionEnabled = enabled;
  root.dataset.motion = enabled ? "on" : "off";
  for (const button of motionButtons) {
    button.setAttribute("aria-pressed", String(enabled));
    button.querySelector("[data-motion-state]").textContent = enabled ? "on" : "off";
    button.hidden = false;
  }
  if (enabled) scheduleScene();
  else {
    resetScene();
    for (const animation of activeReveals) animation.cancel();
  }
}

setMotion(motionEnabled);
for (const button of motionButtons) {
  button.addEventListener("click", () => setMotion(!motionEnabled));
}
reduceMotion.addEventListener("change", () => setMotion(!reduceMotion.matches));
deepMotion.addEventListener("change", () => {
  resetScene();
  scheduleScene();
});
window.addEventListener("scroll", scheduleScene, { passive: true });
window.addEventListener("resize", scheduleScene, { passive: true });
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    resetScene();
    for (const animation of activeReveals) animation.cancel();
  } else {
    scheduleScene();
  }
});

const sceneObserver = new IntersectionObserver(([entry]) => {
  heroVisible = entry.isIntersecting;
  if (heroVisible) scheduleScene();
  else resetScene();
});
sceneObserver.observe(hero);

// Photos always render in their final state when scripting or motion is unavailable.
const photoObserver = new IntersectionObserver((entries, observer) => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    const image = entry.target;
    observer.unobserve(image);
    if (!motionEnabled || document.hidden || location.hash) continue;
    const animation = image.animate(
      [{ opacity: 0.78 }, { opacity: 1 }],
      { duration: 700, easing: "cubic-bezier(0.22, 1, 0.36, 1)" }
    );
    activeReveals.add(animation);
    animation.finished.then(
      () => activeReveals.delete(animation),
      () => activeReveals.delete(animation)
    );
  }
}, { threshold: 0.2 });
document.querySelectorAll(".photo-frame .photo").forEach((image) => photoObserver.observe(image));
