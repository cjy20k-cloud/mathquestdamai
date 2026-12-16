/* Profile photo, shared by Math Reinforcement and Gym Quest (the same file is copied to gym-quest/js/profile-photo.js).
   A student picks a picture; it is cropped to a square, shrunk to 192 px and kept as a small JPEG in this
   browser's storage only. It is never uploaded to a server and never sent to other players.
   The two apps live on different sites, so each keeps its own copy. Gym Quest can hand its copy to the main app
   through the address (#gqphoto=...) when GQ_CONFIG.MAIN_APP_URL is set; ProfilePhoto.take() picks that up.

   ProfilePhoto.get()                -> data URL or ''
   ProfilePhoto.pick(cb)             opens the file chooser; cb(dataUrl) after saving, cb('', message) on a problem
   ProfilePhoto.clear()
   ProfilePhoto.html(size, fallback) -> <img> when there is a photo, else the fallback HTML
   ProfilePhoto.hashFor()            -> '#gqphoto=...' to add to a link, or ''
   ProfilePhoto.take()               saves a photo arriving as #gqphoto=..., returns true if it did */
(function () {
  var KEY = 'profile.photo.v1', SIZE = 192, MAX_IN = 15 * 1024 * 1024;
  var listeners = [];
  function get() { try { var v = localStorage.getItem(KEY) || ''; return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : ''; } catch (e) { return ''; } }
  function put(v) { try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch (e) { return false; } listeners.forEach(function (f) { try { f(v); } catch (e) {} }); return true; }
  function shrink(img) {
    var c = document.createElement('canvas'); c.width = c.height = SIZE;
    var x = c.getContext('2d'), w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, s = Math.min(w, h);
    x.fillStyle = '#fff'; x.fillRect(0, 0, SIZE, SIZE);
    x.imageSmoothingQuality = 'high';
    x.drawImage(img, (w - s) / 2, (h - s) / 2, s, s, 0, 0, SIZE, SIZE);   // centre square crop
    return c.toDataURL('image/jpeg', 0.82);
  }
  function fromFile(file, cb) {
    if (!file) return cb('', '');
    if (!/^image\/(jpeg|png|webp|gif|heic|heif|bmp)$/i.test(file.type || '') && !/\.(jpe?g|png|webp|gif|heic|heif|bmp)$/i.test(file.name || '')) return cb('', 'Please choose a picture file (JPG or PNG).');
    if (file.size > MAX_IN) return cb('', 'That picture is too big. Choose one under 15 MB.');
    var url = URL.createObjectURL(file), img = new Image();
    img.onload = function () { var d = ''; try { d = shrink(img); } catch (e) {} URL.revokeObjectURL(url); if (!d) return cb('', 'That picture could not be read. Try a JPG or PNG.'); var ok = put(d); cb(ok ? d : '', ok ? '' : 'This browser has no room to save the picture.'); };
    img.onerror = function () { URL.revokeObjectURL(url); cb('', 'That picture could not be opened. Try a JPG or PNG.'); };
    img.src = url;
  }
  function pick(cb) {
    var inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'image/*'; inp.style.display = 'none';
    inp.onchange = function () { var f = inp.files && inp.files[0]; inp.remove(); fromFile(f, cb || function () {}); };
    document.body.appendChild(inp); inp.click();
  }
  function html(size, fallback) {
    var p = get(); size = size || 48;
    return p ? '<img class="pphoto" src="' + p + '" alt="My photo" width="' + size + '" height="' + size + '" style="width:' + size + 'px;height:' + size + 'px;border-radius:50%;object-fit:cover;display:block">' : (fallback || '');
  }
  function hashFor() { var p = get(); return p ? '#gqphoto=' + encodeURIComponent(p.split(',')[1]) : ''; }
  function take() {
    var m = /[#&]gqphoto=([^&]+)/.exec(location.hash || ''); if (!m) return false;
    var b64 = ''; try { b64 = decodeURIComponent(m[1]); } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    if (!/^[A-Za-z0-9+/=]{100,60000}$/.test(b64)) return false;
    // re-draw it through a canvas so only a real picture of the right size is kept
    var img = new Image();
    img.onload = function () { try { put(shrink(img)); } catch (e) {} };
    img.src = 'data:image/jpeg;base64,' + b64;
    return true;
  }
  window.ProfilePhoto = {get: get, pick: pick, clear: function () { put(''); }, html: html, hashFor: hashFor, take: take, fromFile: fromFile, onChange: function (f) { listeners.push(f); }};
})();
