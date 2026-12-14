"use strict";

(() => {
  const config = window.SITE_CONFIG;
  const data = window.CHECKUP_DATA;
  if (!config || !data) return;

  document.querySelectorAll("[data-variant-time]").forEach((element) => {
    const variant = config.variants[element.dataset.variantTime];
    if (variant) element.textContent = variant.time;
  });

  const brochure = config.brochure;
  if (brochure.enabled && brochure.coverPath && brochure.pdfPath && brochure.onlineUrl) {
    const section = document.getElementById("broschuere");
    const cover = document.getElementById("brochure-cover");
    const online = document.getElementById("brochure-online");
    const download = document.getElementById("brochure-download");
    section.hidden = false;
    cover.src = brochure.coverPath;
    online.href = brochure.onlineUrl;
    download.href = brochure.pdfPath;
    document.querySelectorAll("[data-brochure-link]").forEach((link) => { link.hidden = false; });
  }

  const sources = document.getElementById("quellenliste");
  data.sources.forEach((group) => {
    const details = document.createElement("details");
    details.className = "source-group";
    const summary = document.createElement("summary");
    summary.textContent = group.group;
    const list = document.createElement("ul");
    group.items.forEach((source) => {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = source.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.title;
      item.appendChild(link);
      list.appendChild(item);
    });
    details.append(summary, list);
    sources.appendChild(details);
  });

  const toggle = document.querySelector(".nav-toggle");
  const navigation = document.getElementById("hauptnavigation");
  const closeNavigation = () => {
    navigation.classList.remove("is-open");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Navigation öffnen");
  };

  toggle.addEventListener("click", () => {
    const expanded = toggle.getAttribute("aria-expanded") !== "true";
    toggle.setAttribute("aria-expanded", String(expanded));
    toggle.setAttribute("aria-label", expanded ? "Navigation schließen" : "Navigation öffnen");
    navigation.classList.toggle("is-open", expanded);
  });
  navigation.querySelectorAll("a").forEach((link) => link.addEventListener("click", closeNavigation));
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavigation();
  });
  document.getElementById("current-year").textContent = String(new Date().getFullYear());
})();
