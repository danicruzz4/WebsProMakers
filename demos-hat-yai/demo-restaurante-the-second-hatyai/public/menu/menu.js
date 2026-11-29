/* Carta QR — The Second Hatyai */
(function () {
  var root = document.getElementById("menu-root");
  window.DEMO.onRender(function () { window.SITE.renderTabs(root, window.SITE_MENU, window.SITE_TAGS); });
  document.getElementById("call-waiter").addEventListener("click", function () { window.WPM.toast(window.WPM.t("mn.callMsg")); });
})();
