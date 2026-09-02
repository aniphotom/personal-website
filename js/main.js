/* ============================================================
   线 · 宇宙 — 交互脚本
   加载屏 / 中英文切换 / 滚动渐入 / 导航状态
   ============================================================ */

(function () {
  "use strict";

  var prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------------- 1. 中英文切换 ----------------
     所有带 data-zh / data-en 属性的元素都会被切换。
     选择持久化在 localStorage，默认中文。            */
  var LANG_KEY = "line-cosmos-lang";
  var langToggle = document.getElementById("langToggle");

  function applyLang(lang) {
    document.documentElement.lang = lang === "en" ? "en" : "zh-CN";
    document.querySelectorAll("[data-zh][data-en]").forEach(function (el) {
      var text = el.getAttribute(lang === "en" ? "data-en" : "data-zh");
      if (text === null) return;
      // 标题类元素允许 <br>，其余按纯文本替换
      if (text.indexOf("<br>") !== -1) {
        el.innerHTML = text;
      } else {
        el.textContent = text;
      }
    });
    // <title> 单独处理
    var titleEl = document.querySelector("title[data-zh]");
    if (titleEl) document.title = titleEl.getAttribute(lang === "en" ? "data-en" : "data-zh");
    try { localStorage.setItem(LANG_KEY, lang); } catch (e) {}
  }

  function currentLang() {
    return document.documentElement.lang === "en" ? "en" : "zh";
  }

  langToggle.addEventListener("click", function () {
    applyLang(currentLang() === "en" ? "zh" : "en");
  });

  // 初始化语言：优先 localStorage，其次浏览器语言
  var saved = null;
  try { saved = localStorage.getItem(LANG_KEY); } catch (e) {}
  var initial = saved || (navigator.language && navigator.language.indexOf("zh") === 0 ? "zh" : "en");
  applyLang(initial);

  /* ---------------- 2. 加载屏 ---------------- */
  var loader = document.getElementById("loader");
  var counter = document.getElementById("loaderCount");
  var progress = 0;

  function tickLoader() {
    // 非匀速递增，模拟"描绘"的感觉
    progress += Math.random() * 9 + 3;
    if (progress >= 100) {
      progress = 100;
      counter.textContent = "100";
      setTimeout(function () {
        loader.classList.add("done");
        document.body.classList.add("loaded");
      }, 350);
      return;
    }
    counter.textContent = Math.floor(progress);
    setTimeout(tickLoader, prefersReducedMotion ? 0 : 90);
  }
  // 等字体和首帧渲染后再开始计数
  window.addEventListener("load", tickLoader);
  // 兜底：3 秒内 load 没触发也直接开始
  setTimeout(function () { if (progress === 0) tickLoader(); }, 3000);

  /* ---------------- 3. 滚动渐入 ---------------- */
  var revealEls = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !prefersReducedMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.15 });
    revealEls.forEach(function (el, i) {
      el.style.transitionDelay = (i % 3) * 0.1 + "s";
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add("visible"); });
  }

  /* ---------------- 4. 导航：滚动状态 + 当前章节高亮 ---------------- */
  var nav = document.getElementById("nav");
  var navLinks = document.querySelectorAll(".nav-link");
  var chapters = document.querySelectorAll(".page[id]");

  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > 60);
    var pos = window.scrollY + window.innerHeight * 0.4;
    var current = "";
    chapters.forEach(function (ch) {
      if (ch.offsetTop <= pos) current = ch.id;
    });
    navLinks.forEach(function (link) {
      link.classList.toggle("active", link.getAttribute("href") === "#" + current);
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------------- 5. 鼠标丝滑圆点（lerp 跟随，悬停可交互元素时放大） ---------------- */
  var dot = document.getElementById("cursorDot");

  if (dot && !prefersReducedMotion && window.matchMedia("(pointer: fine)").matches) {
    var dx = 0, dy = 0, tx = 0, ty = 0, shown = false;

    document.addEventListener("mousemove", function (e) {
      tx = e.clientX;
      ty = e.clientY;
      if (!shown) { dot.style.opacity = "1"; shown = true; }
    });

    (function dotLoop() {
      dx += (tx - dx) * 0.16;
      dy += (ty - dy) * 0.16;
      dot.style.transform = "translate(" + dx + "px," + dy + "px) translate(-50%,-50%)";
      requestAnimationFrame(dotLoop);
    })();

    document.querySelectorAll("a, button").forEach(function (el) {
      el.addEventListener("mouseenter", function () { dot.classList.add("grow"); });
      el.addEventListener("mouseleave", function () { dot.classList.remove("grow"); });
    });

    document.addEventListener("mouseleave", function () {
      dot.style.opacity = "0";
      shown = false;
    });
  } else if (dot) {
    dot.style.display = "none";
  }

})();
