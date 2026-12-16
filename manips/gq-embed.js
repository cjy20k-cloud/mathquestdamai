/* Gym Quest: a maths tool from the main app, opened inside the 3D World (or on its own).
   Links back to the main app's menu go nowhere here, so they are hidden; Esc asks the 3D World to close the tool. */
(function () {
  var inWorld = window.parent !== window;
  var css = document.createElement('style');
  css.textContent = 'header.mr-shell,nav.mrtabbar,.homebtn,a[href="math-tools.html"],a[href="index.html"],a[href="progress.html"]{display:none!important}body{padding-bottom:0!important}';
  document.head.appendChild(css);
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^(math-tools|index|progress)\.html/.test(h)) { e.preventDefault(); if (inWorld) parent.postMessage({gqTool: 'close'}, location.origin); }
  }, true);
  if (inWorld) document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !/input|textarea|select/i.test(e.target.tagName)) parent.postMessage({gqTool: 'close'}, location.origin); });
})();
