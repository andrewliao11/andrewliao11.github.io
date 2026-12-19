(() => {
  const toggle = document.getElementById("cat-toggle");
  const perch = document.createElement("div");
  perch.className = "toffee-perch";
  document.querySelector(".site-header").append(perch);
  const rail = document.createElement("div");
  rail.className = "toffee-rail";
  let cat = document.getElementById("cat-surprise");
  if (!cat) { cat = document.createElement("div"); cat.id = "cat-surprise"; }
  cat.replaceChildren();
  cat.setAttribute("aria-hidden", "true");
  const sprite = document.createElement("span");
  sprite.className = "toffee-sprite";
  cat.append(sprite); rail.append(cat); perch.append(rail);
  const home = document.createElement("button");
  home.id = "cat-home"; home.type = "button"; home.textContent = "×";
  home.setAttribute("aria-label", "Send Toffee home");
  home.title = "Send Toffee home";
  perch.append(home);
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  let active = false, timer = null, x = 0;
  function sleep() {
    if (!active || reduced.matches) return;
    if (document.hidden) { timer = setTimeout(sleep, 20000); return; }
    cat.classList.add("sleeping");
    timer = setTimeout(() => {
      if (!active) return;
      cat.classList.remove("sleeping");
      timer = setTimeout(wander, 20000 + Math.random() * 20000);
    }, 24000);
  }
  function roll() {
    if (!active || reduced.matches) return;
    if (document.hidden) { timer = setTimeout(roll, 20000); return; }
    cat.classList.add("rolling");
    timer = setTimeout(() => {
      if (!active) return;
      cat.classList.remove("rolling");
      timer = setTimeout(sleep, 25000 + Math.random() * 20000);
    }, 3600);
  }
  function wander() {
    if (!active || reduced.matches) return;
    if (document.hidden) { timer = setTimeout(wander, 20000); return; }
    const max = Math.max(0, Math.min(rail.clientWidth - 56, 200));
    if (max < 20) { timer = setTimeout(wander, 30000); return; }
    const next = x === 0 ? Math.min(max, 80 + Math.random() * 40) : 0;
    const duration = Math.max(3, Math.abs(next - x) / 20);
    cat.classList.toggle("facing-left", next < x);
    cat.classList.add("walking");
    cat.style.transition = `left ${duration}s linear`;
    requestAnimationFrame(() => { if (active) cat.style.left = `${next}px`; });
    x = next;
    timer = setTimeout(() => {
      if (!active) return;
      cat.classList.remove("walking", "facing-left");
      timer = setTimeout(roll, 25000 + Math.random() * 20000);
    }, duration * 1000);
  }
  let state = null, elapsed = 0, started = null, revealTimer = null;
  try {
    state = sessionStorage.getItem("toffee-state-v2");
    elapsed = Number(sessionStorage.getItem("toffee-elapsed-v2")) || 0;
  } catch (_) {}
  function setActive(on, remember = true) {
    active = on; clearTimeout(timer);
    cat.classList.remove("walking", "facing-left", "rolling", "sleeping");
    cat.style.transition = "none"; cat.style.left = "0px"; x = 0;
    perch.hidden = !on; rail.hidden = !on; cat.hidden = !on; home.hidden = !on;
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(on));
      toggle.setAttribute("aria-label", on ? "Send Toffee home" : "Meet Toffee");
    }
    if (remember) {
      state = on ? "shown" : "home";
      try { sessionStorage.setItem("toffee-state-v2", state); } catch (_) {}
    }
    if (on && !reduced.matches) timer = setTimeout(wander, 25000 + Math.random() * 20000);
  }
  function pauseClock() {
    clearTimeout(revealTimer);
    if (started !== null) {
      elapsed += performance.now() - started; started = null;
      try { sessionStorage.setItem("toffee-elapsed-v2", String(elapsed)); } catch (_) {}
    }
  }
  function resumeClock() {
    if (state || document.hidden || started !== null) return;
    started = performance.now();
    revealTimer = setTimeout(() => {
      pauseClock();
      if (toggle) toggle.hidden = false;
      setActive(true);
    }, Math.max(0, 20000 - elapsed));
  }
  if (toggle) toggle.addEventListener("click", () => setActive(!active));
  home.addEventListener("click", () => setActive(false));
  reduced.addEventListener("change", () => { if (active) setActive(true, false); });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pauseClock(); else resumeClock(); });
  window.addEventListener("pagehide", pauseClock);
  window.addEventListener("pageshow", resumeClock);
  setActive(false, false);
  if (toggle) toggle.hidden = !state;
  if (state === "shown") setActive(true, false);
  else resumeClock();
})();
