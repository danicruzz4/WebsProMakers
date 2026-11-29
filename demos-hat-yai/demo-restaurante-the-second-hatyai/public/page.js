/* The Second Hatyai — dibuja la carta (datos en site-data.js) */
(function () {
  var root = document.getElementById("menu-root");
  window.DEMO.onRender(function () { window.SITE.renderTabs(root, window.SITE_MENU, window.SITE_TAGS); });
})();
