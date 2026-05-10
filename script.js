const prefersReducedMotion = window.matchMedia(
  "(prefers-reduced-motion: reduce)",
).matches;

function clamp(n, min, max) {
  return Math.min(max, Math.max(min, n));
}

function getStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

function setStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // ignore
  }
}

function showToast(message) {
  const existing = document.querySelector(".toast");
  const toast = existing || document.createElement("div");
  toast.className = "toast";
  toast.setAttribute("role", "status");
  toast.setAttribute("aria-live", "polite");
  toast.textContent = message;

  if (!existing) document.body.appendChild(toast);

  requestAnimationFrame(() => toast.classList.add("is-visible"));
  window.setTimeout(() => toast.classList.remove("is-visible"), 1800);
}

function addCardMotion() {
  const card = document.querySelector(".card");
  if (!card) return;

  const canTilt =
    !prefersReducedMotion &&
    window.matchMedia &&
    window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  // Entrance animation
  if (!prefersReducedMotion) {
    card.style.opacity = "0";
    card.style.transition = "opacity 650ms cubic-bezier(.2,.8,.2,1)";
    card.style.setProperty("--ty", "10px");
    requestAnimationFrame(() => {
      card.style.opacity = "1";
      card.style.setProperty("--ty", "0px");
    });
  }

  // Subtle 3D tilt + glow on pointer move
  if (!canTilt) return;

  const onMove = (e) => {
    const r = card.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;

    const tiltX = clamp((0.5 - py) * 10, -6, 6);
    const tiltY = clamp((px - 0.5) * 10, -6, 6);

    card.style.setProperty("--rx", `${tiltX}deg`);
    card.style.setProperty("--ry", `${tiltY}deg`);
    card.classList.add("is-hover");
  };

  const onLeave = () => {
    card.style.setProperty("--rx", "0deg");
    card.style.setProperty("--ry", "0deg");
    card.classList.remove("is-hover");
  };

  card.addEventListener("pointermove", onMove);
  card.addEventListener("pointerleave", onLeave);
}

function addButtonMicroInteraction() {
  const btn = document.querySelector(".btn");
  if (!btn) return;

  btn.style.position = "relative";
  btn.style.overflow = "hidden";

  btn.addEventListener("click", (e) => {
    // Ripple
    const ripple = document.createElement("span");
    const rect = btn.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height) * 1.3;
    const x = e.clientX - rect.left - size / 2;
    const y = e.clientY - rect.top - size / 2;

    ripple.style.position = "absolute";
    ripple.style.left = `${x}px`;
    ripple.style.top = `${y}px`;
    ripple.style.width = `${size}px`;
    ripple.style.height = `${size}px`;
    ripple.style.borderRadius = "999px";
    ripple.style.background = "rgba(255,255,255,.35)";
    ripple.style.transform = "scale(0)";
    ripple.style.opacity = "1";
    ripple.style.pointerEvents = "none";
    ripple.style.transition = prefersReducedMotion
      ? "opacity 200ms ease"
      : "transform 520ms ease, opacity 520ms ease";

    btn.appendChild(ripple);
    requestAnimationFrame(() => {
      ripple.style.transform = "scale(1)";
      ripple.style.opacity = "0";
    });
    window.setTimeout(() => ripple.remove(), prefersReducedMotion ? 250 : 560);

    // Tiny "loading" affordance (purely aesthetic)
    const originalText = btn.textContent || "";
    btn.disabled = true;
    btn.style.opacity = "0.92";
    btn.textContent = "Starting…";
    window.setTimeout(() => {
      btn.disabled = false;
      btn.style.opacity = "";
      btn.textContent = originalText;
      showToast("Trial started (demo)");
    }, 900);
  });
}

function addThemeToggle() {
  const btn = document.querySelector("[data-theme-toggle]");
  if (!btn) return;

  const prefersDark =
    window.matchMedia &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;
  const stored = getStored("theme");
  const initialTheme = stored || (prefersDark ? "dark" : "light");

  const apply = (theme) => {
    document.body.dataset.theme = theme;
    btn.setAttribute("aria-pressed", theme === "dark" ? "true" : "false");
    btn.querySelector("[aria-hidden='true']").textContent =
      theme === "dark" ? "☀" : "☾";
  };

  apply(initialTheme);

  btn.addEventListener("click", () => {
    const next = document.body.dataset.theme === "dark" ? "light" : "dark";
    setStored("theme", next);
    apply(next);
    showToast(next === "dark" ? "Dark mode on" : "Dark mode off");
  });
}

function addBillingToggle() {
  const amountEl = document.querySelector("[data-price-amount]");
  const unitEl = document.querySelector("[data-price-unit]");
  const buttons = Array.from(document.querySelectorAll("[data-billing]"));
  if (!amountEl || !unitEl || buttons.length === 0) return;

  const monthly = 9.99;
  const yearly = Math.round(monthly * 12 * 0.8 * 100) / 100; // 20% off

  const format = (n) => `$${n.toFixed(2)}`;

  const apply = (mode) => {
    buttons.forEach((b) =>
      b.classList.toggle("is-active", b.dataset.billing === mode),
    );
    if (!prefersReducedMotion) {
      amountEl.style.transition = "transform 160ms ease, opacity 160ms ease";
      amountEl.style.opacity = "0";
      amountEl.style.transform = "translateY(-2px)";
      window.setTimeout(() => {
        amountEl.textContent =
          mode === "yearly" ? format(yearly) : format(monthly);
        unitEl.textContent = mode === "yearly" ? "year" : "month";
        amountEl.style.opacity = "1";
        amountEl.style.transform = "translateY(0)";
      }, 170);
    } else {
      amountEl.textContent =
        mode === "yearly" ? format(yearly) : format(monthly);
      unitEl.textContent = mode === "yearly" ? "year" : "month";
    }
  };

  apply("monthly");

  buttons.forEach((b) =>
    b.addEventListener("click", () => {
      apply(b.dataset.billing);
      showToast(
        b.dataset.billing === "yearly"
          ? "Yearly billing selected"
          : "Monthly billing selected",
      );
    }),
  );
}

addThemeToggle();
addBillingToggle();
addCardMotion();
addButtonMicroInteraction();
