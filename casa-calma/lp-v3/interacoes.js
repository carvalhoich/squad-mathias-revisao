
(function(){
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  /* Barra de progresso */
  var prog = document.getElementById("pg-progress");
  function onScroll(){
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? window.scrollY / max : 0) + ")";
  }
  window.addEventListener("scroll", onScroll, {passive:true}); onScroll();
  /* Revelação ao rolar */
  if (!reduced && "IntersectionObserver" in window) {
    var els = Array.prototype.slice.call(document.querySelectorAll(".pg .rv:not(.in)"));
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if (!en.isIntersecting) return;
        var el = en.target;
        var sibs = el.parentElement ? Array.prototype.filter.call(el.parentElement.children, function(c){ return c.classList.contains("rv"); }) : [];
        el.style.animationDelay = (Math.min(Math.max(sibs.indexOf(el),0),5) * 70) + "ms";
        el.classList.add("in"); io.unobserve(el);
      });
    }, {threshold:0.08, rootMargin:"0px 0px 10% 0px"});
    els.forEach(function(el){ io.observe(el); });
    setTimeout(function(){ els.forEach(function(el){ el.classList.add("in"); }); }, 8000);
  }
  /* Carrossel */
  var box = document.getElementById("carousel");
  if (box) {
    var cards = Array.prototype.slice.call(box.querySelectorAll(".card"));
    var dots = Array.prototype.slice.call(document.querySelectorAll("[data-dot]"));
    var caption = document.getElementById("car-caption");
    var captions = [];
    try { captions = JSON.parse(box.getAttribute("data-captions") || "[]"); } catch(e) {}
    var n = cards.length, idx = 0, paused = false, inView = false;
    var dialog = document.getElementById("lightbox");
    var dialogImg = document.getElementById("lightbox-img");
    function posClass(i){
      var d = (i - idx + n) % n; if (d > n/2) d -= n;
      return d===0 ? "pos-active" : d===1 ? "pos-right-1" : d===2 ? "pos-right-2"
        : d===-1 ? "pos-left-1" : d===-2 ? "pos-left-2" : "pos-hidden";
    }
    function render(){
      cards.forEach(function(card, i){ card.className = "card " + posClass(i); card.tabIndex = i === idx ? 0 : -1; });
      dots.forEach(function(dot, i){
        dot.className = i === idx ? "on" : "";
        if (i === idx) dot.setAttribute("aria-current","true"); else dot.removeAttribute("aria-current");
      });
      if (caption) caption.textContent = (idx+1) + " / " + n + " · " + (captions[idx]||"") + " · Toque para ampliar";
    }
    function go(i){ idx = ((i % n) + n) % n; render(); }
    document.getElementById("car-prev").addEventListener("click", function(){ go(idx-1); });
    document.getElementById("car-next").addEventListener("click", function(){ go(idx+1); });
    dots.forEach(function(dot, i){ dot.addEventListener("click", function(){ go(i); }); });
    cards.forEach(function(card, i){
      card.addEventListener("click", function(){
        if (i !== idx) { go(i); return; }
        var im = card.querySelector("img");
        if (dialog && im && dialog.showModal) {
          paused = true;
          dialogImg.src = im.dataset.real || im.src; dialogImg.alt = im.alt;
          document.getElementById('leitura').textContent=card.dataset.texto;
          dialog.showModal();
        }
      });
    });
    if (dialog) {
      document.getElementById("lightbox-close").addEventListener("click", function(){ dialog.close(); });
      dialog.addEventListener("close", function(){ paused = false; });
      dialog.addEventListener("click", function(ev){ if (ev.target === dialog) dialog.close(); });
    }
    let start, ignoreClickUntil = 0;
    box.addEventListener("touchstart", e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    box.addEventListener("touchend", e => {
      if (!start || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)*1.4) {
        ignoreClickUntil = performance.now()+350;
        go(idx + (dx < 0 ? 1 : -1));
      }
    }, {passive:true});
    box.addEventListener("touchcancel", () => { start = null; paused = false; });
    box.addEventListener("click", e => {
      if (performance.now() < ignoreClickUntil) { e.preventDefault(); e.stopPropagation(); }
    }, true);
    box.addEventListener("pointerenter", function(ev){ if (ev.pointerType === "mouse") paused = true; });
    box.addEventListener("pointerleave", function(ev){ if (ev.pointerType === "mouse") paused = false; });
    box.addEventListener("focusin", function(){ paused = true; });
    box.addEventListener("focusout", function(){ paused = false; });
    box.addEventListener("touchstart", function(){ paused = true; }, {passive:true});
    box.addEventListener("touchend", function(){ setTimeout(function(){ paused = false; }, 1600); }, {passive:true});
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function(en){ inView = !!(en[0] && en[0].isIntersecting); }, {threshold:0.25}).observe(box);
    } else { inView = true; }
    if (!reduced && n > 1) {
      setInterval(function(){ if (!paused && !dialog.open && inView && !document.hidden) go(idx+1); }, 6000);
    }
    render();
  }
  /* Relatos: desliza sozinho, pausa no toque */
  var row = document.getElementById("testi-row");
  if (row && !reduced) {
    var dir = 1, resumeAt = 0, rowInView = false, hovering = false;
    function hold(ms){ resumeAt = Date.now() + ms; }
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function(en){ rowInView = !!(en[0] && en[0].isIntersecting); }, {threshold:0.2}).observe(row);
    } else { rowInView = true; }
    row.addEventListener("pointerenter", function(ev){ if (ev.pointerType === "mouse") hovering = true; });
    row.addEventListener("pointerleave", function(ev){ if (ev.pointerType === "mouse") { hovering = false; hold(1200); } });
    row.addEventListener("touchstart", function(){ hold(6000); }, {passive:true});
    row.addEventListener("wheel", function(){ hold(5000); }, {passive:true});
    setInterval(function(){
      if (!rowInView || hovering || document.hidden || Date.now() < resumeAt) return;
      var card = row.querySelector(".tcard"); if (!card) return;
      var w = card.getBoundingClientRect().width + 16;
      var max = row.scrollWidth - row.clientWidth;
      var next = row.scrollLeft + dir * w;
      if (next >= max - 4) { next = max; dir = -1; }
      else if (next <= 4) { next = 0; dir = 1; }
      row.scrollTo({left: next, behavior: "smooth"});
    }, 3600);
  }
  /* FAQ */
  var faqBtns = Array.prototype.slice.call(document.querySelectorAll(".faq-item > button"));
  faqBtns.forEach(function(btn){
    btn.addEventListener("click", function(){
      var item = btn.parentElement;
      var answer = item.querySelector(".answer");
      var isOpen = btn.getAttribute("aria-expanded") === "true";
      faqBtns.forEach(function(b){
        b.setAttribute("aria-expanded", "false");
        var a = b.parentElement.querySelector(".answer");
        if (a) a.hidden = true;
      });
      if (!isOpen) {
        btn.setAttribute("aria-expanded", "true");
        if (answer) answer.hidden = false;
      }
    });
  });
})();
