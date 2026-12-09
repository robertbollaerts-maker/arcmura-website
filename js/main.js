// Arcmura shared behaviour: starfields, header, reveals, lightbox
(function () {
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // ---------- starfield ----------
  function starfield(canvas) {
    var ctx = canvas.getContext("2d");
    var stars = [], w = 0, h = 0, dpr = 1, visible = true;
    var density = parseFloat(canvas.dataset.density || "1");

    function seed() {
      var rect = canvas.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = rect.width; h = rect.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round((w * h) / 2600 * density);
      stars = [];
      for (var i = 0; i < n; i++) {
        var depth = Math.random();
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: depth > 0.985 ? 1.4 + Math.random() * 0.8 : 0.3 + depth * 0.9,
          a: 0.25 + depth * 0.75,
          tw: Math.random() * Math.PI * 2,
          sp: 0.4 + Math.random() * 1.6,
          v: 0.004 + depth * 0.02,
          warm: Math.random() < 0.18
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        if (!reduce) { s.x -= s.v; if (s.x < -2) s.x = w + 2; }
        var tw = reduce ? 1 : 0.65 + 0.35 * Math.sin(t / 1000 * s.sp + s.tw);
        ctx.globalAlpha = s.a * tw;
        ctx.fillStyle = s.warm ? "#f3e2c0" : "#ece4d3";
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.r > 1.3) {           // a few bright stars get a soft cross glint
          ctx.globalAlpha = s.a * tw * 0.35;
          ctx.fillRect(s.x - s.r * 4, s.y - 0.25, s.r * 8, 0.5);
          ctx.fillRect(s.x - 0.25, s.y - s.r * 4, 0.5, s.r * 8);
        }
      }
      ctx.globalAlpha = 1;
    }

    function loop(t) {
      if (visible) draw(t);
      if (!reduce) requestAnimationFrame(loop);
    }

    seed();
    if (reduce) draw(0); else requestAnimationFrame(loop);

    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt); rt = setTimeout(function () { seed(); if (reduce) draw(0); }, 150);
    });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(canvas);
    }
  }
  document.querySelectorAll("canvas.stars").forEach(starfield);

  // ---------- header background on scroll ----------
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("scrolled", window.scrollY > 40); document.documentElement.classList.toggle("is-scrolled", window.scrollY > 40); }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- reveal on scroll ----------
  var reveals = document.querySelectorAll(".reveal");
  var shot = /[?&]shot\b/.test(location.search);   // ?shot = show everything at once (for screenshots)
  if (shot) document.documentElement.classList.add("shot-mode");
  if ("IntersectionObserver" in window && !reduce && !shot) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("in"); });
  }

  // ---------- lightbox ----------
  var box = document.querySelector(".lightbox");
  if (box && box.showModal) {
    var img = box.querySelector("img"), cap = box.querySelector("p");
    var shots = Array.prototype.slice.call(document.querySelectorAll(".shot"));
    var current = 0;
    function show(i) {
      current = (i + shots.length) % shots.length;
      var shot = shots[current], src = shot.querySelector("img");
      img.src = src.currentSrc || src.src; img.alt = src.alt;
      var text = (shot.querySelector("figcaption") || {}).textContent || "";
      cap.textContent = (current + 1) + " / " + shots.length + (text ? "  ·  " + text : "");
    }
    shots.forEach(function (shot, i) {
      shot.setAttribute("tabindex", "0");
      function open() { show(i); box.showModal(); }
      shot.addEventListener("click", open);
      shot.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    var many = shots.length > 1;
    box.querySelectorAll(".lb-nav").forEach(function (b) { b.hidden = !many; });
    box.addEventListener("click", function (e) {
      var t = e.target;
      if (t.classList.contains("lb-prev")) { show(current - 1); return; }
      if (t.classList.contains("lb-next")) { show(current + 1); return; }
      if (t === box || t.classList.contains("lb-close")) box.close();
    });
    box.addEventListener("keydown", function (e) {
      if (!many) return;
      if (e.key === "ArrowRight") { e.preventDefault(); show(current + 1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); show(current - 1); }
    });
    // swipe left / right on touch screens
    var startX = null, startY = 0;
    box.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { startX = null; return; }
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    box.addEventListener("touchend", function (e) {
      if (startX === null || !many) return;
      var dx = e.changedTouches[0].clientX - startX, dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  // ---------- year ----------
  document.querySelectorAll("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });
})();

/* ARC7 intro film: muted autoplay loop, sound toggle, calmer for reduced motion */
(function () {
  document.querySelectorAll(".film-frame").forEach(function (frame) {
    var video = frame.querySelector("video");
    var btn = frame.querySelector(".film-sound");
    if (!video) return;
    if (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      video.removeAttribute("autoplay");
      video.pause();
      video.controls = true;
    }
    if (btn) {
      btn.addEventListener("click", function () {
        video.muted = !video.muted;
        if (!video.muted && video.paused) video.play();
        btn.textContent = video.muted ? "Sound on" : "Sound off";
        btn.setAttribute("aria-pressed", String(!video.muted));
      });
    }
  });
})();

/* Register form: checks required fields, sends to the form service, shows a thank-you */
(function () {
  var form = document.querySelector(".register-form");
  if (!form) return;
  var status = form.querySelector(".form-status");
  var done = document.querySelector(".register-done");
  var btn = form.querySelector('button[type="submit"]');

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    status.textContent = "";
    var firstBad = null;
    form.querySelectorAll("[required]").forEach(function (el) {
      var ok = el.value.trim() !== "" && (el.type !== "email" || /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(el.value.trim()));
      el.closest(".field").classList.toggle("is-invalid", !ok);
      if (!ok && !firstBad) firstBad = el;
    });
    if (firstBad) {
      status.textContent = "Please fill in the highlighted fields.";
      firstBad.focus();
      return;
    }
    if (form.querySelector('[name="botcheck"]').value) return;

    var endpoint = form.getAttribute("data-endpoint");
    if (!endpoint) {
      status.textContent = "The form isn't connected yet. Please email us at info@arcmura.com.";
      return;
    }
    var data = {};
    new FormData(form).forEach(function (v, k) { if (k !== "botcheck") data[k] = v; });
    var key = form.getAttribute("data-key");
    if (key) data.access_key = key;
    var subj = form.getAttribute("data-subject");
    data.subject = subj ? subj + (data.name || data.email || "") : "Arcmura Station pilot interest: " + (data.company || "");
    data.from_name = "Arcmura website";

    btn.disabled = true;
    btn.style.opacity = ".6";
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(data)
    }).then(function (r) {
      if (!r.ok) throw new Error("status " + r.status);
      form.hidden = true;
      done.hidden = false;
      done.querySelector("h2").setAttribute("tabindex", "-1");
      done.querySelector("h2").focus();
    }).catch(function () {
      status.textContent = "Something went wrong. Please try again, or email us at info@arcmura.com.";
    }).then(function () {
      btn.disabled = false;
      btn.style.opacity = "";
    });
  });

  form.querySelectorAll("input, select, textarea").forEach(function (el) {
    el.addEventListener("input", function () { var f = el.closest(".field"); if (f) f.classList.remove("is-invalid"); });
  });
})();
