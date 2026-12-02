// docs.heurastudios.com in the browser: appearance, menus, the phone drawer, search (Pagefind), code frames and
// tabs, Copy page, heading links and On this page. Plain script, no build step; the page works without it.
(function () {
  "use strict";
  var d = document, root = d.documentElement;
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  var $ = function (s, el) { return (el || d).querySelector(s); };
  var $$ = function (s, el) { return Array.prototype.slice.call((el || d).querySelectorAll(s)); };

  function ready(fn) { if (d.readyState !== "loading") fn(); else d.addEventListener("DOMContentLoaded", fn); }

  // ---- appearance: match system, light, dark
  var media = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function choice() { return root.getAttribute("data-theme-choice") || "system"; }
  function apply(c) {
    var t = c === "system" ? (media && media.matches ? "dark" : "light") : c;
    root.setAttribute("data-theme-choice", c);
    root.setAttribute("data-theme", t);
    $$("[data-theme-toggle]").forEach(function (b) {
      b.setAttribute("aria-label", "Appearance: " + (c === "system" ? "match system" : c));
    });
  }
  if (media && media.addEventListener) media.addEventListener("change", function () { if (choice() === "system") apply("system"); });

  // ---- clipboard
  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
    return new Promise(function (resolve, reject) {
      var ta = d.createElement("textarea");
      ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
      d.body.appendChild(ta); ta.select();
      try { d.execCommand("copy") ? resolve() : reject(); } catch (e) { reject(e); }
      d.body.removeChild(ta);
    });
  }
  function flash(el, words, back) {
    var old = el.textContent;
    el.textContent = words;
    setTimeout(function () { el.textContent = back || old; }, 1600);
  }
  var ICON_COPY = '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>';

  // ---- code frames: a header with the title or language, and Copy
  var LANGS = { python: "Python", py: "Python", ts: "TypeScript", typescript: "TypeScript", js: "JavaScript",
    javascript: "JavaScript", bash: "Shell", sh: "Shell", shell: "Shell", zsh: "Shell", json: "JSON", jsonc: "JSON",
    script: "script.md", md: "Markdown", markdown: "Markdown", csv: "CSV", http: "HTTP", sql: "SQL", yaml: "YAML", yml: "YAML",
    toml: "TOML", html: "HTML", text: "", plaintext: "", txt: "" };
  function langOf(pre) {
    var l = (pre.getAttribute("data-language") || "").toLowerCase();
    return Object.prototype.hasOwnProperty.call(LANGS, l) ? LANGS[l] : l.toUpperCase();
  }
  function copyButton(getText) {
    var b = d.createElement("button");
    b.type = "button"; b.className = "code-copy";
    b.innerHTML = ICON_COPY + '<span>Copy</span>';
    b.addEventListener("click", function () {
      var label = b.querySelector("span");
      copyText(getText()).then(function () { flash(label, "Copied", "Copy"); }, function () { flash(label, "Select and copy", "Copy"); });
    });
    return b;
  }
  function frame(pre) {
    if (pre.closest(".code")) return;
    var wrap = d.createElement("div"); wrap.className = "code";
    var head = d.createElement("div"); head.className = "code-head";
    var title = d.createElement("span"); title.className = "code-title";
    title.textContent = pre.getAttribute("data-title") || langOf(pre);
    head.appendChild(title);
    head.appendChild(copyButton(function () { return pre.innerText.replace(/\n$/, ""); }));
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(head); wrap.appendChild(pre);
  }

  // ---- tabs: a row of buttons; all-code panels share one code frame
  var tabsMade = 0;
  function makeTabs(box) {
    var panels = $$(":scope > .tab-panel", box);
    if (!panels.length) return;
    var n = ++tabsMade;
    var allCode = panels.every(function (p) {
      var kids = Array.prototype.filter.call(p.children, function (c) { return !c.classList.contains("tab-fallback-title"); });
      return kids.length === 1 && kids[0].matches("pre.astro-code");
    });
    var buttons = [];
    function show(i) {
      panels.forEach(function (p, j) { p.hidden = j !== i; });
      buttons.forEach(function (b, j) { b.setAttribute("aria-selected", String(j === i)); b.tabIndex = j === i ? 0 : -1; });
    }
    var row = d.createElement("div");
    row.setAttribute("role", "tablist");
    panels.forEach(function (p, i) {
      var b = d.createElement("button");
      b.type = "button"; b.setAttribute("role", "tab");
      b.id = "tab-" + n + "-" + i; b.setAttribute("aria-controls", "panel-" + n + "-" + i);
      p.id = "panel-" + n + "-" + i; p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", b.id);
      b.textContent = p.getAttribute("data-title") || "Tab " + (i + 1);
      b.addEventListener("click", function () { show(i); });
      b.addEventListener("keydown", function (e) {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        var k = (i + (e.key === "ArrowRight" ? 1 : buttons.length - 1)) % buttons.length;
        show(k); buttons[k].focus(); e.preventDefault();
      });
      buttons.push(b); row.appendChild(b);
    });
    if (allCode) {
      box.classList.add("tabs--code");
      row.className = "code-tabs";
      buttons.forEach(function (b) { b.className = "code-tab"; });
      var wrap = d.createElement("div"); wrap.className = "code";
      var head = d.createElement("div"); head.className = "code-head";
      head.appendChild(row);
      head.appendChild(copyButton(function () {
        var open = panels.filter(function (p) { return !p.hidden; })[0];
        return open ? open.querySelector("pre").innerText.replace(/\n$/, "") : "";
      }));
      wrap.appendChild(head);
      panels.forEach(function (p) { wrap.appendChild(p); });
      box.appendChild(wrap);
    } else {
      row.className = "tabs-head";
      box.insertBefore(row, box.firstChild);
    }
    box.setAttribute("data-ready", "");
    show(0);
  }

  // ---- heading links
  function anchors() {
    $$(".prose :is(h2, h3, h4)[id]").forEach(function (h) {
      var a = d.createElement("a");
      a.className = "h-anchor"; a.href = "#" + h.id; a.setAttribute("aria-label", "Link to " + h.textContent);
      a.textContent = "#";
      h.appendChild(a);
    });
  }

  // ---- On this page
  function scrollSpy() {
    var links = $$("[data-toc-link]");
    if (!links.length || !("IntersectionObserver" in window)) return;
    var map = {};
    links.forEach(function (a) { map[a.getAttribute("data-toc-link")] = a; });
    var heads = links.map(function (a) { return d.getElementById(a.getAttribute("data-toc-link")); }).filter(Boolean);
    var visible = {};
    function mark() {
      var current = null;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top < 120) current = heads[i].id;
      }
      if (!current && heads.length) current = heads[0].id;
      links.forEach(function (a) {
        if (a.getAttribute("data-toc-link") === current) a.setAttribute("data-active", ""); else a.removeAttribute("data-active");
      });
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { visible[e.target.id] = e.isIntersecting; });
      mark();
    }, { rootMargin: "0px 0px -60% 0px" });
    heads.forEach(function (h) { io.observe(h); });
    window.addEventListener("scroll", mark, { passive: true });
    mark();
  }

  // ---- menus (Resources, Copy page)
  function closeMenus(except) {
    $$("[data-dropdown][data-open]").forEach(function (m) {
      if (m !== except) { m.removeAttribute("data-open"); var b = $(".dropdown-btn", m); if (b) b.setAttribute("aria-expanded", "false"); }
    });
    $$("[data-copy-panel]").forEach(function (p) {
      if (except && except.contains(p)) return;
      p.hidden = true;
      var b = p.parentNode.querySelector("[data-copy-menu]"); if (b) b.setAttribute("aria-expanded", "false");
    });
  }

  // ---- the phone drawer
  function drawer(open) {
    var side = $("[data-sidebar]"), scrim = $("[data-menu-scrim]"), btn = $("[data-menu-toggle]");
    if (!side) return;
    if (open) { side.setAttribute("data-open", ""); if (scrim) scrim.hidden = false; }
    else { side.removeAttribute("data-open"); if (scrim) scrim.hidden = true; }
    if (btn) btn.setAttribute("aria-expanded", String(open));
  }

  // ---- search
  var pagefind = null, results = [], at = 0, lastFocus = null, timer = null;
  function searchBox() { return $("[data-search]"); }
  function openSearch() {
    var box = searchBox(); if (!box) return;
    lastFocus = d.activeElement;
    box.hidden = false;
    var input = $("#search-input");
    input.value = ""; render([]); input.focus();
    d.body.style.overflow = "hidden";
    if (!pagefind) {
      import("/pagefind/pagefind.js").then(function (pf) {
        pagefind = pf; if (pf.options) pf.options({ excerptLength: 22 });
        if (input.value) run(input.value);
      }, function () { pagefind = false; });
    }
  }
  function closeSearch() {
    var box = searchBox(); if (!box || box.hidden) return;
    box.hidden = true; d.body.style.overflow = "";
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  function crumbOf(url) {
    var parts = url.replace(/^\/|\/$/g, "").split("/");
    return parts.length > 1 ? parts[0].replace(/-/g, " ") : "";
  }
  function render(list) {
    var ul = $("#search-results"), empty = $("[data-search-empty]");
    ul.innerHTML = ""; results = list; at = 0;
    list.forEach(function (r, i) {
      var li = d.createElement("li");
      li.setAttribute("role", "option"); li.id = "sr-" + i;
      var a = d.createElement("a"); a.href = r.url;
      var t = d.createElement("span"); t.className = "sr-title"; t.textContent = r.title;
      a.appendChild(t);
      if (r.crumb) { var c = d.createElement("span"); c.className = "sr-crumb"; c.textContent = r.crumb; a.appendChild(c); }
      var ex = d.createElement("span"); ex.className = "sr-excerpt";
      ex.innerHTML = (r.excerpt || "").replace(/<(?!\/?mark>)[^>]*>/g, "");
      a.appendChild(ex);
      li.appendChild(a);
      li.addEventListener("mousemove", function () { select(i); });
      ul.appendChild(li);
    });
    var q = $("#search-input").value.trim();
    empty.hidden = !(q && !list.length && pagefind !== null);
    if (pagefind === false && q) { empty.hidden = false; empty.textContent = "Search runs on the published site."; }
    select(0);
  }
  function select(i) {
    var items = $$("#search-results li");
    if (!items.length) return;
    at = (i + items.length) % items.length;
    items.forEach(function (li, j) { li.setAttribute("aria-selected", String(j === at)); });
    $("#search-input").setAttribute("aria-activedescendant", "sr-" + at);
    items[at].scrollIntoView({ block: "nearest" });
  }
  function run(q) {
    if (!pagefind || !q.trim()) { render([]); return; }
    pagefind.search(q).then(function (res) {
      return Promise.all(res.results.slice(0, 8).map(function (x) { return x.data(); }));
    }).then(function (pages) {
      var list = [];
      pages.forEach(function (p) {
        var title = (p.meta && p.meta.title || "").replace(/ \| Heura Studios Docs$/, "");
        var subs = (p.sub_results || []).filter(function (s) { return s.url !== p.url && s.title && s.title !== title; });
        list.push({ url: p.url, title: title, crumb: (p.meta && p.meta.section) || crumbOf(p.url), excerpt: p.excerpt });
        subs.slice(0, 2).forEach(function (s) { list.push({ url: s.url, title: s.title, crumb: title, excerpt: s.excerpt }); });
      });
      if ($("#search-input").value.trim() === q.trim()) render(list.slice(0, 12));
    });
  }

  ready(function () {
    apply(choice());
    if (!isMac) $$("[data-kbd-mod]").forEach(function (k) { k.textContent = "Ctrl K"; });

    $$(".tabs[data-tabs]").forEach(makeTabs);
    $$(".prose pre.astro-code, .hero-code pre.astro-code").forEach(frame);
    anchors();
    scrollSpy();

    d.addEventListener("click", function (e) {
      var t = e.target;
      var toggle = t.closest("[data-theme-toggle]");
      if (toggle) {
        var next = { system: "light", light: "dark", dark: "system" }[choice()];
        try { if (next === "system") localStorage.removeItem("hs-docs-theme"); else localStorage.setItem("hs-docs-theme", next); } catch (err) {}
        apply(next);
        return;
      }
      if (t.closest("[data-search-open]")) { e.preventDefault(); drawer(false); openSearch(); return; }
      if (t.closest("[data-search-close]")) { closeSearch(); return; }
      if (t.closest("[data-menu-toggle]")) { var side = $("[data-sidebar]"); drawer(!(side && side.hasAttribute("data-open"))); return; }
      if (t.closest("[data-menu-scrim]")) { drawer(false); return; }

      var dd = t.closest("[data-dropdown]");
      if (dd && t.closest(".dropdown-btn")) {
        var open = !dd.hasAttribute("data-open");
        closeMenus(dd);
        if (open) dd.setAttribute("data-open", ""); else dd.removeAttribute("data-open");
        t.closest(".dropdown-btn").setAttribute("aria-expanded", String(open));
        return;
      }
      var cm = t.closest("[data-copy-menu]");
      if (cm) {
        var panel = cm.parentNode.querySelector("[data-copy-panel]");
        var show = panel.hidden;
        closeMenus();
        panel.hidden = !show; cm.setAttribute("aria-expanded", String(show));
        return;
      }
      var cp = t.closest("[data-copy-md]");
      if (cp) {
        var host = cp.closest("[data-copy-page]");
        var label = host.querySelector("[data-copy-label]");
        fetch(host.getAttribute("data-md")).then(function (r) { return r.text(); }).then(copyText).then(function () {
          flash(label, "Copied", "Copy page");
        }, function () { flash(label, "Couldn't copy", "Copy page"); });
        closeMenus();
        return;
      }
      if (!t.closest(".dropdown-panel")) closeMenus();
    });

    d.addEventListener("keydown", function (e) {
      var box = searchBox();
      var typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || "") || (e.target && e.target.isContentEditable);
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (box && !box.hidden) closeSearch(); else openSearch();
        return;
      }
      if (e.key === "/" && !typing && box && box.hidden) { e.preventDefault(); openSearch(); return; }
      if (e.key === "Escape") { closeSearch(); closeMenus(); drawer(false); return; }
      if (box && !box.hidden) {
        if (e.key === "ArrowDown") { e.preventDefault(); select(at + 1); }
        else if (e.key === "ArrowUp") { e.preventDefault(); select(at - 1); }
        else if (e.key === "Enter" && results[at]) { e.preventDefault(); location.href = results[at].url; closeSearch(); }
        else if (e.key === "Tab") { e.preventDefault(); $("#search-input").focus(); }
      }
    });

    var input = $("#search-input");
    if (input) input.addEventListener("input", function () {
      clearTimeout(timer);
      var q = input.value;
      timer = setTimeout(function () { run(q); }, 90);
    });

    $$("[data-sidebar] a").forEach(function (a) { a.addEventListener("click", function () { drawer(false); }); });
    var current = $(".sidebar li a[aria-current='page']");
    if (current && current.scrollIntoView) {
      var side = $(".sidebar");
      var r = current.getBoundingClientRect();
      if (side && r.bottom > window.innerHeight - 40) side.scrollTop = current.offsetTop - 120;
    }
  });
})();
