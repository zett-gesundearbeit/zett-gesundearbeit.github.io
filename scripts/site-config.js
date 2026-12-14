"use strict";

window.SITE_CONFIG = Object.freeze({
  variants: {
    kurz: {
      title: "Schnellcheck",
      description: "Für einen schnellen Überblick.",
      questionCount: 10,
      time: "ca. 2–3 Minuten",
      result: "Deine wichtigsten Verbesserungsvorschläge."
    },
    voll: {
      title: "Ausführlicher Check",
      description: "Für eine genauere Betrachtung.",
      questionCount: 15,
      time: "ca. 5–7 Minuten",
      result: "Dein persönlicher Maßnahmenplan."
    }
  },
  brochure: {
    enabled: false,
    coverPath: "assets/broschuere/gesund-und-ergonomisch-am-bueroarbeitsplatz-cover.jpg",
    pdfPath: "assets/broschuere/gesund-und-ergonomisch-am-bueroarbeitsplatz.pdf",
    onlineUrl: ""
  },
  ergothekUrl: "https://ergo-thek.booqableshop.com/collections/ergothek"
});
