/* Passport, certificate preview and registration steps. */
(() => {
  const $ = (s) => document.querySelector(s);
  const paused = () =>
    document.body.classList.contains("motion-paused") ||
    matchMedia("(prefers-reduced-motion: reduce)").matches;
  const register = $("#registration-form");
  if (!register || !$("#passport")) return;

  // Vector guilloché patterns give the pass and the sample certificate a shared signature.
  function seal(count, angle, radius) {
    return (
      '<svg viewBox="-145 -92 290 184" aria-hidden="true" fill="none" stroke="currentColor" stroke-width=".85">' +
      Array.from(
        { length: count },
        (_, i) =>
          `<ellipse rx="${radius}" ry="36" transform="rotate(${i * angle})"/>`,
      ).join("") +
      '<path fill="currentColor" d="M0 -27 23 -13 23 13 0 27 -23 13 -23 -13Z"/><path stroke="#ffd449" stroke-width="3" d="M-10 0H10M0 -10V10"/></svg>'
    );
  }
  const passport = $(".passport-card");
  $(".passport-art").innerHTML = seal(34, 5.3, 87);
  passport.insertAdjacentHTML(
    "beforeend",
    '<i class="lab-foil" aria-hidden="true"></i>',
  );
  function resetTilt() {
    passport.style.removeProperty("--rx");
    passport.style.removeProperty("--ry");
    passport.style.removeProperty("--glint");
  }
  passport.addEventListener("pointermove", (e) => {
    if (paused()) return;
    const rect = passport.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width,
      y = (e.clientY - rect.top) / rect.height;
    passport.style.setProperty("--rx", (0.5 - y) * 14 + "deg");
    passport.style.setProperty("--ry", (x - 0.5) * 17 + "deg");
    passport.style.setProperty("--glint", (x * 0.7 + y * 0.3) * 100 + "%");
  });
  for (const event of ["pointerleave", "pointercancel", "pointerup"])
    passport.addEventListener(event, resetTilt);
  $(".motion-toggle")?.addEventListener("click", resetTilt);
  $("#rewards")?.insertAdjacentHTML(
    "beforeend",
    `
    <div class="lab-certificate">
      <div><small>TRNT BEE &nbsp; / &nbsp; SAMPLE</small><strong>Certificate of<br>participation</strong><small>WORKSHOP SERIES</small></div>
      ${seal(25, 7.2, 84)}
    </div>
    <p>Proposed categories include Best Prompt for individual school students and Most Creative for college teams. <a href="visit.html">Explore recognition details ↗</a></p>`,
  );

  // Keep the original form controls and mailto builder. Track-dependent fields still
  // belong to app.js, so switching pages never overrides its hidden/disabled state.
  const stages = [
    ["track", "institution", "grade", "year", "team", "laptop"],
    ["name", "phone", "email", "location", "lunch"],
    ["guardian", "privacy"],
  ];
  const labels = ["Your track", "Contact details", "Review & consent"];
  const formStatus = register.querySelector(".form-status");
  const submitButton = register.querySelector(".submit");
  const control = (name) => register.elements.namedItem(name);
  let current = 0;
  $(".form-journey").insertAdjacentHTML(
    "afterend",
    `
    <h3 class="lab-step" tabindex="-1"></h3>
    <div class="lab-review"><strong></strong><span></span></div>`,
  );
  submitButton.insertAdjacentHTML(
    "beforebegin",
    `
    <div class="lab-nav"><button type="button" id="lab-prev">← Back</button>
    <button type="button" id="lab-next">Continue →</button></div>`,
  );
  const heading = $(".lab-step"),
    back = $("#lab-prev"),
    next = $("#lab-next");
  function review() {
    const value = (name) => control(name).value.trim();
    const trackLabel = { school: "AI Explorers", college: "Agent Builders" }[
      value("track")
    ];
    $(".lab-review strong").textContent =
      value("name") || trackLabel || "Choose your track";
    $(".lab-review span").textContent = [
      value("name") && trackLabel,
      value("institution"),
      value("location"),
      value("lunch") === "Yes" ? "Lunch requested" : "",
    ]
      .filter(Boolean)
      .join(" · ");
  }
  function show(step, focus = true) {
    current = step;
    $(".lab-review").hidden = step !== 2;
    stages.forEach((names, i) =>
      names.forEach((name) =>
        control(name)
          .closest(".field")
          .classList.toggle("lab-away", i !== step),
      ),
    );
    heading.textContent = "0" + (step + 1) + " / 03    " + labels[step];
    back.hidden = step === 0;
    next.hidden = step === 2;
    submitButton.hidden = step !== 2;
    $(".payment-note").hidden = step !== 2;
    formStatus.replaceChildren();
    formStatus.classList.remove("ready", "error");
    review();
    if (focus) {
      heading.focus({ preventScroll: true });
      heading.scrollIntoView({
        block: "start",
        behavior: paused() ? "instant" : "smooth",
      });
    }
  }
  function advance() {
    for (const name of stages[current]) {
      const field = control(name);
      if (field.disabled) continue;
      const raw = field.value.trim();
      if (field.required && !raw && field.type === "text")
        field.setCustomValidity(
          "Please enter your " +
            (name === "year"
              ? "course and year"
              : name === "institution"
                ? "school or college"
                : "full name") +
            ".",
        );
      if (
        name === "phone" &&
        (!/^\+?[\d().\s-]+$/.test(raw) ||
          !/^\d{7,15}$/.test(raw.replace(/\D/g, "")))
      )
        field.setCustomValidity("Enter a WhatsApp number with 7 to 15 digits.");
      if (!field.reportValidity()) return;
    }
    show(current + 1);
  }
  next.addEventListener("click", advance);
  back.addEventListener("click", () => show(current - 1));
  register.addEventListener("input", review);
  register.addEventListener("change", review);
  window.addEventListener("pageshow", review);
  document.querySelectorAll("a[data-track]").forEach((link) =>
    link.addEventListener("click", (e) => {
      if (!e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey) show(0, false);
    }),
  );
  // Handle implicit submissions (Enter) and autofill-driven invalid fields.
  register.addEventListener(
    "submit",
    (e) => {
      if (current < 2) {
        e.preventDefault();
        e.stopImmediatePropagation();
        advance();
      }
    },
    true,
  );
  register.addEventListener(
    "invalid",
    (e) => {
      const step = stages.findIndex((names) => names.includes(e.target.name));
      if (step >= 0 && step < current) show(step, false);
    },
    true,
  );
  register.addEventListener("submit", () => {
    if (!formStatus.querySelector('a[href^="mailto:"]')) return;
    formStatus.scrollIntoView({
      block: "nearest",
      behavior: paused() ? "instant" : "smooth",
    });
    if (paused()) return;
    const burst = document.createElement("span");
    burst.className = "lab-burst";
    burst.setAttribute("aria-hidden", "true");
    for (let i = 0; i < 16; i++) {
      const piece = document.createElement("i");
      piece.style.setProperty("--angle", i * 22.5 + "deg");
      burst.append(piece);
    }
    formStatus.append(burst);
    setTimeout(() => burst.remove(), 1100);
  });
  show(0, false);
})();
