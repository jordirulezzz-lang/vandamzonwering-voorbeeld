/* Kleine runtime voor de pagina's van het ontwerp: vult {{waarden}}, sc-if, sc-for en klik/typ-acties in. */
(function () {
  var RE = /\{\{\s*([\w.]+)\s*\}\}/g, ONE = /\{\{\s*([\w.]+)\s*\}\}/;
  function get(scope, path) {
    if (path === 'true') return true; if (path === 'false') return false;
    var parts = path.split('.'), v;
    for (var i = scope.length - 1; i >= 0; i--) { if (scope[i] && parts[0] in scope[i]) { v = scope[i][parts[0]]; break; } }
    for (var k = 1; k < parts.length && v != null; k++) v = v[parts[k]];
    return v;
  }
  function interp(str, scope) { return str.replace(RE, function (m, p) { var v = get(scope, p); return v == null ? '' : String(v); }); }
  function build(src, scope, out) {
    var kids = src.childNodes;
    for (var i = 0; i < kids.length; i++) {
      var n = kids[i];
      if (n.nodeType === 3) { out.appendChild(document.createTextNode(n.nodeValue.indexOf('{{') > -1 ? interp(n.nodeValue, scope) : n.nodeValue)); continue; }
      if (n.nodeType !== 1) continue;
      var tag = n.localName;
      if (tag === 'sc-if') { var m = ONE.exec(n.getAttribute('value') || ''); if (m && get(scope, m[1])) build(n, scope, out); continue; }
      if (tag === 'sc-for') {
        var m2 = ONE.exec(n.getAttribute('list') || ''), as = n.getAttribute('as'), arr = (m2 && get(scope, m2[1])) || [];
        for (var j = 0; j < arr.length; j++) { var o = {}; o[as] = arr[j]; build(n, scope.concat([o]), out); }
        continue;
      }
      var el = n.namespaceURI === "http://www.w3.org/1999/xhtml" ? document.createElement(n.localName) : document.createElementNS(n.namespaceURI, n.localName); el.__h = {};
      for (var a = 0; a < n.attributes.length; a++) {
        var at = n.attributes[a];
        if (at.name.indexOf('hint-placeholder') === 0) continue;
        if (/^on[a-z]+$/i.test(at.name) && at.value.indexOf('{{') > -1) {
          var mm = ONE.exec(at.value), fn = mm && get(scope, mm[1]);
          if (typeof fn === 'function') el.__h[at.name.slice(2).toLowerCase()] = fn;
          continue;
        }
        el.setAttribute(at.name, at.value.indexOf('{{') > -1 ? interp(at.value, scope) : at.value);
      }
      build(n, scope, el);
      if ((tag === 'input' || tag === 'textarea') && el.hasAttribute('value')) el.value = el.getAttribute('value');
      out.appendChild(el);
    }
  }
  function bind(el) {
    if (!el.__h) return; el.__b = el.__b || {};
    for (var t in el.__h) if (!el.__b[t]) { el.__b[t] = 1; (function (x, ty) { x.addEventListener(ty, function (e) { if (x.__h && x.__h[ty]) x.__h[ty](e); }); })(el, t); }
  }
  function bindAll(node) { if (node.nodeType !== 1) return; bind(node); for (var c = node.firstElementChild; c; c = c.nextElementSibling) bindAll(c); }
  function syncAttrs(x, y) {
    for (var i = x.attributes.length - 1; i >= 0; i--) { var n = x.attributes[i].name; if (!y.hasAttribute(n)) x.removeAttribute(n); }
    for (var j = 0; j < y.attributes.length; j++) {
      var a = y.attributes[j];
      if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value);
      if (a.name === 'value' && (x.localName === 'input' || x.localName === 'textarea') && x.value !== a.value && document.activeElement !== x) x.value = a.value;
    }
  }
  function morph(a, b) {
    var an = Array.prototype.slice.call(a.childNodes), bn = Array.prototype.slice.call(b.childNodes);
    for (var i = 0; i < bn.length; i++) {
      var x = an[i], y = bn[i];
      if (!x) { a.appendChild(y); bindAll(y); continue; }
      if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName) { a.replaceChild(y, x); bindAll(y); continue; }
      if (x.nodeType === 3) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
      if (x.nodeType === 1) { syncAttrs(x, y); x.__h = y.__h; bind(x); morph(x, y); }
    }
    for (var k = an.length - 1; k >= bn.length; k--) a.removeChild(an[k]);
  }
  var comp, root, tpl, pending = false;
  function render() {
    pending = false;
    var vals = comp.renderVals(), frag = document.createElement('div');
    build(tpl.content, [vals], frag);
    if (!root.firstChild) { while (frag.firstChild) root.appendChild(frag.firstChild); bindAll(root); } else morph(root, frag);
  }
  window.DCLogic = function () {};
  window.DCLogic.prototype.setState = function (o) {
    this.state = Object.assign({}, this.state || {}, o);
    if (!pending) { pending = true; requestAnimationFrame(render); }
  };
  window.DC = { mount: function (C, props) {
    tpl = document.getElementById('dc-tpl'); root = document.getElementById('dc-root');
    comp = new C(); comp.props = props || {}; comp.state = comp.state || null; render();
    if (location.hash) { var t = document.getElementById(location.hash.slice(1)); if (t) setTimeout(function () { t.scrollIntoView(); }, 50); }
  } };
})();
