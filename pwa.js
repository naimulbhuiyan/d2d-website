// D2D app shell: service worker, install prompt, and the mobile bottom
// navigation that makes the site feel like a daily-use app on phones.
(function () {
  "use strict";

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("service-worker.js").catch(function () {
        // The website still works normally if service-worker registration is unavailable.
      });
    });
  }

  var isStandalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true;
  var isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
  var deferredPrompt = null;

  function storageGet(key) {
    try { return window.localStorage.getItem(key); } catch (e) { return null; }
  }
  function storageSet(key, value) {
    try { window.localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  function installButtons() {
    return document.querySelectorAll("[data-install-app]");
  }

  function showInstallUI() {
    if (isStandalone) return;
    installButtons().forEach(function (btn) { btn.hidden = false; });
    var dismissedAt = parseInt(storageGet("d2d-install-dismissed") || "0", 10);
    var dismissedRecently = dismissedAt && (Date.now() - dismissedAt) < 14 * 24 * 60 * 60 * 1000;
    if (!dismissedRecently) showBanner();
  }

  function hideInstallUI() {
    installButtons().forEach(function (btn) { btn.hidden = true; });
    var banner = document.getElementById("install-banner");
    if (banner) banner.remove();
  }

  function showBanner() {
    if (document.getElementById("install-banner")) return;
    var banner = document.createElement("div");
    banner.id = "install-banner";
    banner.className = "install-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Install the D2D app");
    var hint = isIOS && !deferredPrompt
      ? "Tap Share, then “Add to Home Screen”."
      : "Daily instructions, project folders and data — one tap away.";
    banner.innerHTML =
      '<img src="assets/icon-192.png" alt="" class="install-banner-icon">' +
      '<div class="install-banner-text"><strong>Install the D2D app</strong><span>' + hint + "</span></div>" +
      (isIOS && !deferredPrompt
        ? ""
        : '<button type="button" class="btn btn-teal install-banner-btn" data-install-app>Install</button>') +
      '<button type="button" class="install-banner-close" aria-label="Dismiss">&times;</button>';
    document.body.appendChild(banner);
    banner.querySelector(".install-banner-close").addEventListener("click", function () {
      storageSet("d2d-install-dismissed", String(Date.now()));
      banner.remove();
    });
    var btn = banner.querySelector("[data-install-app]");
    if (btn) btn.addEventListener("click", promptInstall);
  }

  function promptInstall() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      deferredPrompt.userChoice.then(function (choice) {
        if (choice && choice.outcome === "accepted") hideInstallUI();
        deferredPrompt = null;
      });
    } else if (isIOS) {
      showBanner();
      var banner = document.getElementById("install-banner");
      if (banner) banner.scrollIntoView({ behavior: "smooth", block: "end" });
    }
  }

  window.addEventListener("beforeinstallprompt", function (event) {
    event.preventDefault();
    deferredPrompt = event;
    showInstallUI();
  });
  window.addEventListener("appinstalled", hideInstallUI);

  document.addEventListener("DOMContentLoaded", function () {
    installButtons().forEach(function (btn) {
      btn.addEventListener("click", promptInstall);
    });
    // iOS Safari never fires beforeinstallprompt — offer the manual route.
    if (isIOS && !isStandalone) showInstallUI();
    buildBottomNav();
    buildMenuToggle();
  });


  // Mobile hamburger menu: toggle the header nav as a dropdown panel.
  function buildMenuToggle() {
    var header = document.querySelector(".site-header");
    var inner = document.querySelector(".header-inner");
    var nav = document.querySelector(".main-nav");
    if (!header || !inner || !nav || document.getElementById("menu-toggle")) return;
    var btn = document.createElement("button");
    btn.id = "menu-toggle";
    btn.className = "menu-toggle";
    btn.type = "button";
    btn.setAttribute("aria-label", "Open menu");
    btn.setAttribute("aria-expanded", "false");
    btn.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16"/><path d="M4 12h16"/><path d="M4 17h16"/></svg>';
    inner.appendChild(btn);
    function setOpen(open) {
      header.classList.toggle("nav-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
    btn.addEventListener("click", function (e) {
      e.stopPropagation();
      setOpen(!header.classList.contains("nav-open"));
    });
    nav.addEventListener("click", function (e) {
      if (e.target.closest("a")) setOpen(false);
    });
    document.addEventListener("click", function (e) {
      if (header.classList.contains("nav-open") && !header.contains(e.target)) setOpen(false);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") setOpen(false);
    });
  }

  // Mobile bottom navigation (app-style). Visible on small screens only;
  // the header nav stays for desktop.
  function buildBottomNav() {
    if (document.getElementById("app-bottom-nav")) return;
    var path = window.location.pathname;
    var items = [
      { href: "/index.html", label: "Home", match: ["/", "/index.html"],
        icon: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>' },
      { href: "/research.html", label: "Research", match: ["/research.html"],
        icon: '<path d="M9 3h6"/><path d="M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3"/><path d="M7.5 14h9"/>' },
      { href: "/training.html", label: "Training", match: ["/training.html"],
        icon: '<path d="M12 4 2 9l10 5 10-5-10-5z"/><path d="M6 11.5V16c0 1.7 2.7 3 6 3s6-1.3 6-3v-4.5"/><path d="M22 9v5"/>' },
      { href: "/dashboard.html", label: "Dashboard", match: ["/dashboard.html"],
        icon: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>' },
      { href: "/login.html", label: "Login", match: ["/login.html"],
        icon: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>' }
    ];
    var nav = document.createElement("nav");
    nav.id = "app-bottom-nav";
    nav.className = "app-bottom-nav";
    nav.setAttribute("aria-label", "App");
    nav.innerHTML = items.map(function (item) {
      var active = item.match.indexOf(path) !== -1;
      return '<a href="' + item.href + '"' + (active ? ' class="active" aria-current="page"' : "") + ">" +
        '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
        item.icon + "</svg><span>" + item.label + "</span></a>";
    }).join("");
    document.body.appendChild(nav);
    document.body.classList.add("has-bottom-nav");
  }
})();
