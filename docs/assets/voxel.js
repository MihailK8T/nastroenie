/* Пиксель-арт, 3D-модель в блоки и просмотр схематик */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    return e;
  }
  function int(v, d) { var n = parseInt(v, 10); return isFinite(n) ? n : d; }
  function fmt(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }

  function copyText(text, btn) {
    var label = btn.textContent;
    function done() { btn.textContent = "Скопировано"; window.setTimeout(function () { btn.textContent = label; }, 1500); }
    function fallback() {
      var a = document.createElement("textarea");
      a.value = text; a.style.position = "fixed"; a.style.opacity = "0";
      document.body.appendChild(a); a.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* пусто */ }
      document.body.removeChild(a);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, fallback); }
    else { fallback(); }
  }
  function outBlock(container, title, text) {
    var wrap = el("div", "out");
    var head = el("div", "out-head");
    head.appendChild(el("b", null, title));
    if (text) {
      var btn = el("button", "btn btn-ghost btn-xs", "Копировать");
      btn.type = "button";
      btn.addEventListener("click", function () { copyText(text, btn); });
      head.appendChild(btn);
    }
    wrap.appendChild(head);
    wrap.appendChild(el("pre", text ? null : "empty", text || "—"));
    container.appendChild(wrap);
  }
  function stat(box, k, v, small) {
    var d = el("div", "stat");
    d.appendChild(el("span", "k", k));
    d.appendChild(el("b", null, v));
    if (small) { d.appendChild(el("small", null, small)); }
    box.appendChild(d);
  }
  function table(host, head, rows) {
    host.textContent = "";
    var t = document.createElement("table");
    t.innerHTML = "<thead><tr>" + head.map(function (h) { return "<th>" + h + "</th>"; }).join("") + "</tr></thead>";
    var tb = document.createElement("tbody");
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.innerHTML = r.map(function (c, i) { return "<td" + (i === 0 ? ' style="color:#edefee"' : "") + ">" + c + "</td>"; }).join("");
      tb.appendChild(tr);
    });
    t.appendChild(tb);
    host.appendChild(t);
  }
  function showError(host, msg) {
    host.textContent = "";
    host.appendChild(el("p", "err-line", msg));
  }

  var PAL_CONCRETE = [
    ["white", "#cfd5d6"], ["light_gray", "#7d7d73"], ["gray", "#36393d"], ["black", "#080a0f"],
    ["brown", "#603b1f"], ["red", "#8e2121"], ["orange", "#e06100"], ["yellow", "#f1af15"],
    ["lime", "#5ea918"], ["green", "#495b24"], ["cyan", "#157788"], ["light_blue", "#2389c6"],
    ["blue", "#2c2e8f"], ["purple", "#64209c"], ["magenta", "#a9309f"], ["pink", "#d5658e"]
  ];
  var PAL_WOOL = [
    ["white", "#e9ecec"], ["light_gray", "#8e8e86"], ["gray", "#3e4447"], ["black", "#1d1c21"],
    ["brown", "#724728"], ["red", "#a12722"], ["orange", "#f07613"], ["yellow", "#f8c627"],
    ["lime", "#70b919"], ["green", "#546d1b"], ["cyan", "#158991"], ["light_blue", "#3aafd9"],
    ["blue", "#35399d"], ["purple", "#792aac"], ["magenta", "#bd44b3"], ["pink", "#ed8dac"]
  ];

  function paletteFor(kind) {
    if (kind === "wool") { return PAL_WOOL.map(function (p) { return { id: p[0] + "_wool", ru: p[0], hex: p[1] }; }); }
    if (kind === "mixed") {
      var list = PAL_CONCRETE.map(function (p) { return { id: p[0] + "_concrete", ru: p[0] + " (бетон)", hex: p[1] }; });
      return list.concat(PAL_WOOL.map(function (p) { return { id: p[0] + "_wool", ru: p[0] + " (шерсть)", hex: p[1] }; }));
    }
    return PAL_CONCRETE.map(function (p) { return { id: p[0] + "_concrete", ru: p[0], hex: p[1] }; });
  }

  function rgbOf(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }

  function nearest(palette, r, g, b) {
    var best = 0, bestD = Infinity;
    for (var i = 0; i < palette.length; i++) {
      var c = rgbOf(palette[i].hex);
      var d = (c[0] - r) * (c[0] - r) * 0.3 + (c[1] - g) * (c[1] - g) * 0.59 + (c[2] - b) * (c[2] - b) * 0.11;
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  /* ---------- 12 пиксель-арт ---------- */

  function initPixel() {
    var fileInput = $("pxFile");
    if (!fileInput) { return; }
    var state = { img: null, w: 0, h: 0, grid: null, palette: null, counts: null };

    function build() {
      if (!state.img) { return; }
      var width = Math.max(8, Math.min(160, int($("pxWidth").value, 48)));
      var ratio = state.img.height / state.img.width;
      var height = Math.max(1, Math.round(width * ratio));
      if (height > 160) { height = 160; width = Math.round(height / ratio); }
      var palette = paletteFor($("pxPalette").value);
      var cv = document.createElement("canvas");
      cv.width = width; cv.height = height;
      var ctx = cv.getContext("2d");
      ctx.drawImage(state.img, 0, 0, width, height);
      var data = ctx.getImageData(0, 0, width, height).data;
      var grid = [], counts = {};
      for (var y = 0; y < height; y++) {
        var row = [];
        for (var x = 0; x < width; x++) {
          var i = (y * width + x) * 4;
          if (data[i + 3] < 128) { row.push(-1); continue; }
          var idx = nearest(palette, data[i], data[i + 1], data[i + 2]);
          row.push(idx);
          counts[idx] = (counts[idx] || 0) + 1;
        }
        grid.push(row);
      }
      state.w = width; state.h = height; state.grid = grid; state.palette = palette; state.counts = counts;
      draw();
      summarize();
    }

    function draw() {
      var canvas = $("pxCanvas");
      var scale = Math.max(2, Math.min(8, Math.floor(480 / Math.max(state.w, 1))));
      canvas.width = state.w * scale;
      canvas.height = state.h * scale;
      var ctx = canvas.getContext("2d");
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (var y = 0; y < state.h; y++) {
        for (var x = 0; x < state.w; x++) {
          var idx = state.grid[y][x];
          if (idx < 0) { ctx.fillStyle = "rgba(0,0,0,0.25)"; }
          else { ctx.fillStyle = state.palette[idx].hex; }
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
      $("pxSize").textContent = state.w + " × " + state.h + " блоков";
    }

    function summarize() {
      var total = 0, i;
      for (i in state.counts) { if (Object.prototype.hasOwnProperty.call(state.counts, i)) { total += state.counts[i]; } }
      var stats = $("pxStats");
      stats.textContent = "";
      stat(stats, "Блоков", String(total));
      stat(stats, "Стаков", String(Math.ceil(total / 64)));
      stat(stats, "Площадь", state.w + " × " + state.h);
      stat(stats, "Цветов", String(Object.keys(state.counts).length));

      var rows = state.grid.map(function (row) {
        return row.map(function (idx) { return idx < 0 ? "." : state.palette[idx].id.charAt(0).toUpperCase(); }).join("");
      });
      var out = $("pxOut");
      out.textContent = "";
      outBlock(out, "Схема по рядам (буква = цвет)", rows.join("\n"));

      var mode = $("pxMode").value;
      var lines = [], y, x;
      var cnt = 0;
      for (y = 0; y < state.h; y++) {
        var runStart = -1, runIdx = -1;
        for (x = 0; x <= state.w; x++) {
          var idx = x < state.w ? state.grid[y][x] : -2;
          if (idx !== runIdx) {
            if (runIdx >= 0 && runStart >= 0) {
              var b = mode === "wall"
                ? [runStart, state.h - 1 - y, 0, x - 1, state.h - 1 - y, 0]
                : [runStart, 0, y, x - 1, 0, y];
              lines.push("/fill " + b[0] + " " + b[1] + " " + b[2] + " " + b[3] + " " + b[4] + " " + b[5] + " " + state.palette[runIdx].id);
              cnt++;
            }
            runStart = x; runIdx = idx;
          }
        }
      }
      var shown = lines.slice(0, 400).join("\n") + (lines.length > 400 ? "\n… ещё " + (lines.length - 400) + " строк" : "");
      outBlock(out, "Команды /fill (" + lines.length + ")", shown);
      outBlock(out, "Материалы", materialText(state.counts, state.palette));

      var rowsT = [];
      Object.keys(state.counts).sort(function (a, b) { return state.counts[b] - state.counts[a]; }).forEach(function (k) {
        var p = state.palette[+k];
        rowsT.push(['<span style="display:inline-block;width:11px;height:11px;background:' + p.hex + ';border:1px solid #000;margin-right:7px;vertical-align:middle"></span>' + p.id,
          state.counts[k] + " шт.", Math.ceil(state.counts[k] / 64) + " стак."]);
      });
      table($("pxTable"), ["Блок", "Количество", "Стаки"], rowsT);
    }

    function materialText(counts, palette) {
      var parts = [];
      Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).forEach(function (k) {
        var n = counts[k];
        parts.push(palette[+k].id + " — " + n + " шт. (" + Math.ceil(n / 64) + " стак.)");
      });
      return parts.join("\n");
    }

    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) { return; }
      if (f.size > 8 * 1024 * 1024) {
        $("pxFileName").textContent = "Файл больше 8 МБ — уменьшите картинку";
        return;
      }
      $("pxFileName").textContent = f.name;
      var url = URL.createObjectURL(f);
      var img = new Image();
      img.onload = function () {
        state.img = img;
        URL.revokeObjectURL(url);
        build();
      };
      img.onerror = function () {
        $("pxFileName").textContent = "Не удалось прочитать картинку";
        URL.revokeObjectURL(url);
      };
      img.src = url;
    });
    ["pxWidth", "pxPalette"].forEach(function (id) { $(id).addEventListener("change", build); });
    ["pxWidth"].forEach(function (id) { $(id).addEventListener("input", build); });
    $("pxMode").addEventListener("change", function () { if (state.grid) { summarize(); } });
  }

  /* ---------- 13 3D ---------- */

  function parseObj(text) {
    var verts = [], faces = [], lines = text.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var line = lines[i].trim();
      if (!line || line.charAt(0) === "#") { continue; }
      var parts = line.split(/\s+/);
      if (parts[0] === "v" && parts.length >= 4) {
        verts.push([parseFloat(parts[1]), parseFloat(parts[2]), parseFloat(parts[3])]);
      } else if (parts[0] === "f" && parts.length >= 4) {
        var idx = [];
        for (var j = 1; j < parts.length; j++) {
          var n = parseInt(parts[j].split("/")[0], 10);
          if (isFinite(n)) { idx.push(n > 0 ? n - 1 : verts.length + n); }
        }
        for (var k = 1; k + 1 < idx.length; k++) {
          faces.push([idx[0], idx[k], idx[k + 1]]);
        }
      }
    }
    return { verts: verts, faces: faces };
  }

  function parseStl(buffer) {
    var verts = [], faces = [];
    var text = "";
    var isAscii = false;
    var head = new Uint8Array(buffer, 0, Math.min(200, buffer.byteLength));
    text = "";
    for (var i = 0; i < head.length; i++) { text += String.fromCharCode(head[i]); }
    isAscii = text.indexOf("solid") === 0 && text.indexOf("facet") >= 0;

    if (isAscii) {
      var full = new TextDecoder("utf-8").decode(new Uint8Array(buffer));
      var re = /vertex\s+(-?[\d.eE+-]+)\s+(-?[\d.eE+-]+)\s+(-?[\d.eE+-]+)/g;
      var m, cur = [];
      while ((m = re.exec(full)) !== null) {
        cur.push([parseFloat(m[1]), parseFloat(m[2]), parseFloat(m[3])]);
        if (cur.length === 3) {
          var base = verts.length;
          verts.push(cur[0], cur[1], cur[2]);
          faces.push([base, base + 1, base + 2]);
          cur = [];
        }
      }
      return { verts: verts, faces: faces };
    }

    var dv = new DataView(buffer);
    var count = dv.getUint32(80, true);
    var off = 84;
    for (var t = 0; t < count && off + 50 <= buffer.byteLength; t++) {
      var base2 = verts.length;
      for (var v = 0; v < 3; v++) {
        var p = off + 12 + v * 12;
        verts.push([dv.getFloat32(p, true), dv.getFloat32(p + 4, true), dv.getFloat32(p + 8, true)]);
      }
      faces.push([base2, base2 + 1, base2 + 2]);
      off += 50;
    }
    return { verts: verts, faces: faces };
  }

  function voxelize(mesh, size) {
    var verts = mesh.verts, faces = mesh.faces;
    if (!verts.length || !faces.length) { throw new Error("в файле не нашлось треугольников"); }
    var min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
    verts.forEach(function (v) {
      for (var i = 0; i < 3; i++) {
        if (v[i] < min[i]) { min[i] = v[i]; }
        if (v[i] > max[i]) { max[i] = v[i]; }
      }
    });
    var dims = [max[0] - min[0], max[1] - min[1], max[2] - min[2]];
    var longest = Math.max(dims[0], dims[1], dims[2]) || 1;
    var scale = size / longest;
    var sx = Math.max(1, Math.round(dims[0] * scale));
    var sy = Math.max(1, Math.round(dims[1] * scale));
    var sz = Math.max(1, Math.round(dims[2] * scale));

    var set = {};
    function mark(px, py, pz) {
      var x = Math.floor((px - min[0]) * sx / (dims[0] || 1));
      var y = Math.floor((py - min[1]) * sy / (dims[1] || 1));
      var z = Math.floor((pz - min[2]) * sz / (dims[2] || 1));
      x = Math.min(sx - 1, Math.max(0, x));
      y = Math.min(sy - 1, Math.max(0, y));
      z = Math.min(sz - 1, Math.max(0, z));
      set[x + "," + y + "," + z] = 1;
    }

    var budget = 260000;
    var step = Math.max(1, Math.ceil(faces.length / budget));
    for (var f = 0; f < faces.length; f += step) {
      var a = verts[faces[f][0]], b = verts[faces[f][1]], c = verts[faces[f][2]];
      if (!a || !b || !c) { continue; }
      var e1 = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) * scale;
      var e2 = Math.hypot(c[0] - a[0], c[1] - a[1], c[2] - a[2]) * scale;
      var steps = Math.max(2, Math.min(40, Math.ceil(Math.max(e1, e2) * 1.6)));
      for (var i = 0; i <= steps; i++) {
        for (var j = 0; j <= steps - i; j++) {
          var u = i / steps, v = j / steps, w = 1 - u - v;
          mark(a[0] * w + b[0] * u + c[0] * v, a[1] * w + b[1] * u + c[1] * v, a[2] * w + b[2] * u + c[2] * v);
        }
      }
    }

    var voxels = [];
    Object.keys(set).forEach(function (key) {
      var p = key.split(",").map(Number);
      voxels.push(p);
    });
    return { voxels: voxels, sx: sx, sy: sy, sz: sz };
  }

  function shadeHex(hex, k) {
    if (!hex || hex.charAt(0) !== "#") { return hex || "#8a8f8a"; }
    var h = hex.slice(1);
    if (h.length === 3) { h = h.charAt(0) + h.charAt(0) + h.charAt(1) + h.charAt(1) + h.charAt(2) + h.charAt(2); }
    var r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16);
    if (!isFinite(r) || !isFinite(g) || !isFinite(b)) { return hex; }
    r = Math.max(0, Math.min(255, Math.round(r * k)));
    g = Math.max(0, Math.min(255, Math.round(g * k)));
    b = Math.max(0, Math.min(255, Math.round(b * k)));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function makeIso(canvas, colorOf) {
    if (!canvas) { return { set: function () {}, render: function () {} }; }
    var state = { vox: [], yaw: -0.72, drag: null, raf: 0 };

    var shadeCache = {};

    function shades(col) {
      var s = shadeCache[col];
      if (!s) {
        s = { t: shadeHex(col, 1), s1: shadeHex(col, 0.78), s2: shadeHex(col, 0.6) };
        shadeCache[col] = s;
      }
      return s;
    }

    function render(quick) {
      var ctx = canvas.getContext("2d");
      var W = canvas.width, H = canvas.height;
      ctx.fillStyle = "#0d0f10";
      ctx.fillRect(0, 0, W, H);
      var list = state.vox;
      if (!list || !list.length) {
        ctx.fillStyle = "#6a706c";
        ctx.font = "13px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("3D-вид появится после загрузки файла", W / 2, H / 2);
        return;
      }
      var cols = state.cols || [];
      var n = list.length;
      var cyw = Math.cos(state.yaw), syw = Math.sin(state.yaw);
      var tilt = 0.6;

      var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, minZ = Infinity, maxZ = -Infinity;
      var minK = Infinity, maxK = -Infinity;
      var keys = new Float32Array(n);
      var i, v, x, y, z, k;
      for (i = 0; i < n; i++) {
        v = list[i]; x = v[0]; y = v[1]; z = v[2];
        if (x < minX) { minX = x; } if (x > maxX) { maxX = x; }
        if (y < minY) { minY = y; } if (y > maxY) { maxY = y; }
        if (z < minZ) { minZ = z; } if (z > maxZ) { maxZ = z; }
        k = x * syw + z * cyw;
        keys[i] = k;
        if (k < minK) { minK = k; } if (k > maxK) { maxK = k; }
      }

      var minPx = Infinity, maxPx = -Infinity, minPy = Infinity, maxPy = -Infinity;
      for (var bx = 0; bx < 2; bx++) {
        for (var by = 0; by < 2; by++) {
          for (var bz = 0; bz < 2; bz++) {
            var X = bx ? maxX + 1 : minX, Y = by ? maxY + 1 : minY, Z = bz ? maxZ + 1 : minZ;
            var rx = X * cyw - Z * syw, rz = X * syw + Z * cyw;
            var px = rx, py = rz * tilt - Y;
            if (px < minPx) { minPx = px; } if (px > maxPx) { maxPx = px; }
            if (py < minPy) { minPy = py; } if (py > maxPy) { maxPy = py; }
          }
        }
      }
      var bw = Math.max(0.001, maxPx - minPx), bh = Math.max(0.001, maxPy - minPy);
      var s = Math.min((W * 0.9) / bw, (H * 0.9) / bh);
      var ox = (W - bw * s) / 2 - minPx * s;
      var oy = (H - bh * s) / 2 - minPy * s;

      var cap = quick ? 5000 : 24000;
      var step = Math.max(1, Math.ceil(n / cap));

      var nb = 1024;
      var span = Math.max(1e-6, maxK - minK);
      var counts = new Uint32Array(nb + 1);
      var idx, bin;
      for (idx = 0; idx < n; idx += step) {
        bin = ((keys[idx] - minK) / span * nb) | 0;
        counts[bin]++;
      }
      var total = 0, tmp;
      for (bin = 0; bin <= nb; bin++) { tmp = counts[bin]; counts[bin] = total; total += tmp; }
      var order = new Uint32Array(total);
      var cursor = new Uint32Array(nb + 1);
      for (bin = 0; bin <= nb; bin++) { cursor[bin] = counts[bin]; }
      for (idx = 0; idx < n; idx += step) {
        bin = ((keys[idx] - minK) / span * nb) | 0;
        order[cursor[bin]++] = idx;
      }

      var sideX = syw > 0, sideZ = cyw > 0;
      var oi, vv, vx, vy, vz, col, sh;
      var r0, d0, rX, dX, rZ, dZ, rXZ, dXZ;
      var ax, az, bx2, bz2, cx, cz, dx, dz, aty, bty, cty, dty;
      for (oi = 0; oi < total; oi++) {
        idx = order[oi];
        vv = list[idx];
        vx = vv[0]; vy = vv[1]; vz = vv[2];
        col = cols[idx] || "#b7bdb7";
        sh = shades(col);

        r0 = vx * cyw - vz * syw;
        d0 = vx * syw + vz * cyw;
        rX = r0 + cyw; dX = d0 + syw;
        rZ = r0 - syw; dZ = d0 + cyw;
        rXZ = r0 + cyw - syw; dXZ = d0 + syw + cyw;

        ax = ox + r0 * s; az = oy + (d0 * tilt - vy) * s;
        bx2 = ox + rX * s; bz2 = oy + (dX * tilt - vy) * s;
        cx = ox + rXZ * s; cz = oy + (dXZ * tilt - vy) * s;
        dx = ox + rZ * s; dz = oy + (dZ * tilt - vy) * s;
        aty = az - s; bty = bz2 - s; cty = cz - s; dty = dz - s;

        ctx.fillStyle = sh.t;
        ctx.beginPath();
        ctx.moveTo(ax, aty); ctx.lineTo(bx2, bty); ctx.lineTo(cx, cty); ctx.lineTo(dx, dty);
        ctx.closePath(); ctx.fill();
        if (quick) { continue; }

        if (sideX) {
          ctx.fillStyle = sh.s1;
          ctx.beginPath();
          ctx.moveTo(bx2, bz2); ctx.lineTo(bx2, bty); ctx.lineTo(cx, cty); ctx.lineTo(cx, cz);
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = sh.s1;
          ctx.beginPath();
          ctx.moveTo(ax, az); ctx.lineTo(ax, aty); ctx.lineTo(dx, dty); ctx.lineTo(dx, dz);
          ctx.closePath(); ctx.fill();
        }

        if (sideZ) {
          ctx.fillStyle = sh.s2;
          ctx.beginPath();
          ctx.moveTo(dx, dz); ctx.lineTo(dx, dty); ctx.lineTo(cx, cty); ctx.lineTo(cx, cz);
          ctx.closePath(); ctx.fill();
        } else {
          ctx.fillStyle = sh.s2;
          ctx.beginPath();
          ctx.moveTo(ax, az); ctx.lineTo(ax, aty); ctx.lineTo(bx2, bty); ctx.lineTo(bx2, bz2);
          ctx.closePath(); ctx.fill();
        }
      }
    }
    function schedule() {
      if (state.raf) { return; }
      state.raf = requestAnimationFrame(function () { state.raf = 0; render(true); });
    }

    canvas.style.touchAction = "none";
    canvas.style.cursor = "grab";
    canvas.addEventListener("pointerdown", function (e) {
      state.drag = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = "grabbing";
      if (canvas.setPointerCapture) { canvas.setPointerCapture(e.pointerId); }
    });
    canvas.addEventListener("pointermove", function (e) {
      if (!state.drag) { return; }
      state.yaw += (e.clientX - state.drag.x) * 0.012;
      state.drag.x = e.clientX;
      state.drag.y = e.clientY;
      schedule();
    });
    function stop() { state.drag = null; canvas.style.cursor = "grab"; render(false); }
    canvas.addEventListener("pointerup", stop);
    canvas.addEventListener("pointercancel", stop);
    canvas.addEventListener("pointerleave", function () { if (state.drag) { return; } state.drag = null; });
    canvas.addEventListener("dblclick", function () { state.yaw = -0.72; render(false); });

    return {
      set: function (vox) {
        state.vox = vox || [];
        state.cols = state.vox.map(function (v) { return colorOf ? colorOf(v) : "#b7bdb7"; });
        shadeCache = {};
        render(false);
      },
      render: render
    };
  }

  function initModel() {
    var fileInput = $("mdFile");
    if (!fileInput) { return; }
    var current = null;
    var lastMesh = null;
    var lastName = "";
    var matHex = { concrete: "#b9bdb9", wool: "#d8dcd6", stone: "#8d8d8d" };
    var currentColor = matHex.concrete;
    var iso = makeIso($("mdCanvas"), function () { return currentColor; });

    function run(mesh, name) {
      var out = $("mdOut");
      out.textContent = "";
      var size = Math.max(4, Math.min(96, int($("mdSize").value, 24)));
      var matMap = { concrete: "light_gray_concrete", wool: "light_gray_wool", stone: "stone" };
      var blockId = matMap[$("mdMat").value] || "light_gray_concrete";
      try {
        var vox = voxelize(mesh, size);
        current = vox;
        lastMesh = mesh;
        lastName = name;
        currentColor = matHex[$("mdMat").value] || matHex.concrete;
        iso.set(vox.voxels);
        $("mdDims").textContent = vox.sx + " × " + vox.sy + " × " + vox.sz + " блоков";
        var stats = $("mdStats");
        stats.textContent = "";
        stat(stats, "Блоков", String(vox.voxels.length));
        stat(stats, "Слоёв", String(vox.sy));
        stat(stats, "Стаков", String(Math.ceil(vox.voxels.length / 64)));
        stat(stats, "Файл", name.length > 18 ? name.slice(0, 17) + "…" : name);

        var layers = {};
        vox.voxels.forEach(function (p) {
          if (!layers[p[1]]) { layers[p[1]] = []; }
          layers[p[1]].push(p);
        });
        var lines = [], count = 0;
        Object.keys(layers).map(Number).sort(function (a, b) { return a - b; }).forEach(function (y) {
          var row = layers[y].sort(function (a, b) { return a[2] - b[2] || a[0] - b[0]; });
          var runStart = null, prevZ = null, prevX = null, prevId = null;
          row.forEach(function (p) {
            var id = blockId;
            if (prevX !== null && p[2] === prevZ && p[1] === y && p[0] === prevX + 1) { prevX = p[0]; return; }
            if (prevX !== null) {
              lines.push("/fill " + runStart + " " + y + " " + prevZ + " " + prevX + " " + y + " " + prevZ + " " + prevId);
              count++;
            }
            runStart = p[0]; prevX = p[0]; prevZ = p[2]; prevId = id;
          });
          if (prevX !== null) {
            lines.push("/fill " + runStart + " " + y + " " + prevZ + " " + prevX + " " + y + " " + prevZ + " " + prevId);
            count++;
          }
        });
        var shown = lines.slice(0, 400).join("\n") + (lines.length > 400 ? "\n… ещё " + (lines.length - 400) + " строк" : "");
        outBlock(out, "Команды /fill по слоям (" + count + ")", shown);
        outBlock(out, "Границы постройки", "//pos1 0 0 0\n//pos2 " + (vox.sx - 1) + " " + (vox.sy - 1) + " " + (vox.sz - 1));
      } catch (e) {
        showError(out, "Не удалось разобрать модель: " + e.message);
      }
    }

    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) { return; }
      if (f.size > 32 * 1024 * 1024) {
        $("mdFileName").textContent = "Файл больше 32 МБ";
        return;
      }
      $("mdFileName").textContent = f.name;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var name = f.name.toLowerCase();
          var mesh;
          if (name.slice(-4) === ".obj") {
            mesh = parseObj(new TextDecoder("utf-8").decode(new Uint8Array(reader.result)));
          } else if (name.slice(-4) === ".stl") {
            mesh = parseStl(reader.result);
          } else {
            throw new Error("поддерживаются только .obj и .stl");
          }
          run(mesh, f.name);
        } catch (e) {
          showError($("mdOut"), "Не удалось прочитать файл: " + e.message);
        }
      };
      reader.readAsArrayBuffer(f);
    });
    $("mdSize").addEventListener("input", function () {
      if (!current) { return; }
      iso.render();
    });
    $("mdMat").addEventListener("change", function () {
      if (!lastMesh) { return; }
      run(lastMesh, lastName);
    });
  }

  /* ---------- 14 схематики ---------- */

  var NBT = (function () {
    function parse(buffer) {
      var dv = new DataView(buffer);
      var pos = 0;
      var dec = new TextDecoder("utf-8");

      function need(n) { if (pos + n > dv.byteLength) { throw new Error("файл обрывается"); } }
      function u8() { need(1); var v = dv.getUint8(pos); pos += 1; return v; }
      function i8() { need(1); var v = dv.getInt8(pos); pos += 1; return v; }
      function i16() { need(2); var v = dv.getInt16(pos); pos += 2; return v; }
      function i32() { need(4); var v = dv.getInt32(pos); pos += 4; return v; }
      function i64() { need(8); var v = dv.getBigInt64(pos); pos += 8; return v; }
      function f32() { need(4); var v = dv.getFloat32(pos); pos += 4; return v; }
      function f64() { need(8); var v = dv.getFloat64(pos); pos += 8; return v; }
      function str() {
        var len = dv.getUint16(pos); pos += 2; need(len);
        var s = dec.decode(new Uint8Array(buffer, pos, len));
        pos += len;
        return s;
      }
      function payload(type) {
        var i;
        switch (type) {
          case 1: return i8();
          case 2: return i16();
          case 3: return i32();
          case 4: return i64();
          case 5: return f32();
          case 6: return f64();
          case 7:
            var bl = i32(); need(bl);
            var ba = new Int8Array(buffer, pos, bl); pos += bl; return ba;
          case 8: return str();
          case 9:
            var et = u8(); var ln = i32(); var arr = [];
            for (i = 0; i < ln; i++) { arr.push(payload(et)); }
            return arr;
          case 10:
            var obj = {};
            for (;;) {
              var t = u8();
              if (t === 0) { break; }
              var nm = str();
              obj[nm] = payload(t);
            }
            return obj;
          case 11:
            var il = i32(); need(il * 4);
            var ia = new Int32Array(buffer, pos, il); pos += il * 4; return ia;
          case 12:
            var ll = i32(); need(ll * 8);
            var la = new BigInt64Array(buffer, pos, ll); pos += ll * 8; return la;
          default:
            throw new Error("неизвестный тип NBT " + type);
        }
      }
      var rootType = u8();
      str();
      return payload(rootType);
    }
    return { parse: parse };
  })();

  async function readNbtBuffer(buffer) {
    var bytes = new Uint8Array(buffer);
    var gz = bytes.length > 2 && bytes[0] === 0x1f && bytes[1] === 0x8b;
    if (gz) {
      if (typeof DecompressionStream !== "function") {
        throw new Error("браузер не умеет распаковывать gzip — обновите браузер");
      }
      var stream = new Blob([buffer]).stream().pipeThrough(new DecompressionStream("gzip"));
      var out = await new Response(stream).arrayBuffer();
      return NBT.parse(out);
    }
    return NBT.parse(buffer);
  }

  function varints(bytes) {
    var out = [], val = 0, shift = 0;
    for (var i = 0; i < bytes.length; i++) {
      var b = bytes[i] & 0xff;
      val |= (b & 0x7f) << shift;
      if ((b & 0x80) === 0) {
        out.push(val >>> 0);
        val = 0; shift = 0;
      } else {
        shift += 7;
      }
    }
    return out;
  }

  var LEGACY_BLOCKS = {
    1: "stone", 2: "grass_block", 3: "dirt", 4: "cobblestone", 5: "oak_planks", 7: "bedrock",
    8: "water", 9: "water", 10: "lava", 11: "lava", 12: "sand", 13: "gravel", 14: "gold_ore",
    15: "iron_ore", 16: "coal_ore", 17: "oak_log", 18: "oak_leaves", 19: "sponge", 20: "glass",
    24: "sandstone", 35: "white_wool", 41: "gold_block", 42: "iron_block", 43: "stone", 44: "stone",
    45: "bricks", 46: "tnt", 47: "bookshelf", 48: "mossy_cobblestone", 49: "obsidian", 53: "oak_stairs",
    54: "chest", 57: "diamond_block", 58: "crafting_table", 61: "furnace", 65: "ladder", 66: "rail",
    67: "cobblestone_stairs", 78: "snow", 79: "ice", 80: "snow_block", 81: "cactus", 82: "clay",
    85: "oak_fence", 87: "netherrack", 88: "soul_sand", 89: "glowstone", 95: "white_stained_glass",
    98: "stone_bricks", 101: "iron_bars", 102: "glass_pane", 108: "brick_stairs", 109: "stone_brick_stairs",
    112: "nether_bricks", 121: "end_stone", 125: "oak_slab", 126: "oak_slab", 128: "sandstone_stairs",
    133: "emerald_block", 134: "spruce_stairs", 135: "birch_stairs", 136: "jungle_stairs",
    139: "cobblestone_wall", 155: "quartz_block", 156: "quartz_stairs", 159: "white_terracotta",
    160: "white_stained_glass_pane", 161: "acacia_leaves", 162: "dark_oak_log", 168: "prismarine",
    169: "sea_lantern", 172: "terracotta", 179: "red_sandstone", 181: "red_sandstone_slab",
    182: "red_sandstone_stairs", 206: "end_stone_bricks", 251: "white_concrete", 252: "white_concrete_powder"
  };

  function decodeSchem(root) {
    if (!root.Width || !root.Height || !root.Length) { throw new Error("в файле нет Width/Height/Length"); }
    var w = root.Width, h = root.Height, l = root.Length;
    var palette = root.Palette || {};
    var ids = [];
    var byId = {};
    Object.keys(palette).forEach(function (name) {
      var id = palette[name];
      byId[id] = name.replace("minecraft:", "");
      ids[id] = name;
    });
    var blocks = root.BlockData;
    var grid;
    var idx = 0, x, y, z;
    var cells = new Array(w * h * l);
    if (blocks) {
      var vals = varints(blocks);
      for (y = 0; y < h; y++) {
        for (z = 0; z < l; z++) {
          for (x = 0; x < w; x++) {
            var id = vals[idx++] || 0;
            cells[(y * l + z) * w + x] = byId[id] || "air";
          }
        }
      }
    } else if (root.Blocks) {
      var legacy = root.Blocks;
      for (y = 0; y < h; y++) {
        for (z = 0; z < l; z++) {
          for (x = 0; x < w; x++) {
            var code = legacy[idx++] || 0;
            cells[(y * l + z) * w + x] = code === 0 ? "air" : (LEGACY_BLOCKS[code] || "block_" + code);
          }
        }
      }
    } else {
      throw new Error("нет данных о блоках");
    }
    grid = { w: w, h: h, l: l, cells: cells };
    return grid;
  }

  function decodeLitematica(root) {
    var regions = root.Regions;
    if (!regions) { throw new Error("в файле нет Regions"); }
    var all = [];
    var names = Object.keys(regions);
    names.forEach(function (name) {
      var r = regions[name];
      var size = r.Size || { x: 0, y: 0, z: 0 };
      var pos = r.Position || { x: 0, y: 0, z: 0 };
      var pal = r.BlockStatePalette || [];
      var states = r.BlockStates;
      if (!size.x || !size.y || !size.z || !states) { return; }
      var sx = size.x, sy = size.y, sz = size.z;
      var bits = Math.max(2, Math.ceil(Math.log2(Math.max(2, pal.length))));
      var per = Math.floor(64 / bits);
      var mask = (BigInt(1) << BigInt(bits)) - BigInt(1);
      for (var y = 0; y < sy; y++) {
        for (var z = 0; z < sz; z++) {
          for (var x = 0; x < sx; x++) {
            var i = x + z * sx + y * sx * sz;
            var li = Math.floor(i / per);
            var off = (i % per) * bits;
            var v = states[li];
            if (v === undefined) { continue; }
            var sid = Number((v >> BigInt(off)) & mask);
            var entry = pal[sid];
            var nm = entry && entry.Name ? String(entry.Name).replace("minecraft:", "") : "air";
            all.push([pos.x + x, pos.y + y, pos.z + z, nm]);
          }
        }
      }
    });
    if (!all.length) { throw new Error("регионы пусты"); }
    var minX = Infinity, minY = Infinity, minZ = Infinity, maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;
    all.forEach(function (p) {
      if (p[0] < minX) { minX = p[0]; } if (p[0] > maxX) { maxX = p[0]; }
      if (p[1] < minY) { minY = p[1]; } if (p[1] > maxY) { maxY = p[1]; }
      if (p[2] < minZ) { minZ = p[2]; } if (p[2] > maxZ) { maxZ = p[2]; }
    });
    var w = maxX - minX + 1, h = maxY - minY + 1, l = maxZ - minZ + 1;
    var cells = new Array(w * h * l).fill("air");
    all.forEach(function (p) {
      var x = p[0] - minX, y = p[1] - minY, z = p[2] - minZ;
      cells[(y * l + z) * w + x] = p[3];
    });
    return { w: w, h: h, l: l, cells: cells };
  }

  function decodeStructure(root) {
    var size = root.size || root.Size;
    var pal = root.palette || root.Palette;
    var blocks = root.blocks || root.Blocks;
    if (!size || !pal || !blocks) { throw new Error("это не похоже на файл структуры"); }
    var w = size[0], h = size[1], l = size[2];
    var names = pal.map(function (p) { return String((p.Name || "air")).replace("minecraft:", ""); });
    var cells = new Array(w * h * l).fill("air");
    blocks.forEach(function (b) {
      var p = b.pos;
      var st = b.state || 0;
      cells[(p[1] * l + p[2]) * w + p[0]] = names[st] || "air";
    });
    return { w: w, h: h, l: l, cells: cells };
  }

  function blockColor(name) {
    var n = String(name).toLowerCase();
    var table = [
      ["water", "#3f76e4"], ["lava", "#e05a10"], ["grass_block", "#6a9c3f"], ["moss", "#5a7a35"],
      ["dirt", "#8b6547"], ["coarse", "#7a5a3f"], ["podzol", "#65452c"], ["mycel", "#8f7a8b"],
      ["deepslate", "#4c4c50"], ["blackstone", "#2b272a"], ["basalt", "#4a4a50"], ["tuff", "#6b6b60"],
      ["cobblestone", "#7a7a7a"], ["stone", "#7f7f7f"], ["andesite", "#888c88"], ["diorite", "#c3c3bd"],
      ["granite", "#9a6b5a"], ["sandstone", "#dbd3a0"], ["sand", "#dbd3a0"], ["gravel", "#8a8580"],
      ["oak", "#b08b57"], ["spruce", "#5c4227"], ["birch", "#d7c98b"], ["jungle", "#9b6f45"],
      ["acacia", "#ad5d32"], ["dark_oak", "#4a3018"], ["mangrove", "#75352f"], ["cherry", "#e0b6bd"],
      ["planks", "#b08b57"], ["log", "#6b4f2f"], ["leaves", "#4f7a2c"], ["glass", "#c8e6f0"],
      ["wool", "#dcdcdc"], ["concrete", "#cfcfcf"], ["terracotta", "#9a5b3f"],
      ["bricks", "#96574a"], ["brick", "#96574a"], ["nether", "#6b2b2b"], ["quartz", "#e6e1d8"],
      ["prismarine", "#5f9e94"], ["copper", "#c06a4a"], ["iron", "#c8c8c8"], ["gold", "#f2cf4a"],
      ["diamond", "#5adfd0"], ["emerald", "#41d97a"], ["redstone", "#b02020"], ["lapis", "#2b4ba8"],
      ["snow", "#f0f5f5"], ["ice", "#9fc7f0"], ["packed_ice", "#8fb8e6"], ["obsidian", "#1a1226"],
      ["torch", "#f0c060"], ["lantern", "#e8b45c"], ["glowstone", "#e8c46a"], ["sea_lantern", "#d8e8e0"],
      ["sponge", "#c8c45a"], ["slime", "#77c05a"], ["honey", "#e8a52a"], ["amethyst", "#9a6cc4"],
      ["sculk", "#1d2b33"], ["mud", "#3c3a3a"], ["clay", "#a0a7b6"], ["bone", "#e0e0cf"],
      ["end_stone", "#e0e0a0"], ["purpur", "#a878a8"], ["tnt", "#c03028"], ["bookshelf", "#8a6a45"]
    ];
    for (var i = 0; i < table.length; i++) {
      if (n.indexOf(table[i][0]) >= 0) { return table[i][1]; }
    }
    var hash = 0;
    for (var j = 0; j < n.length; j++) { hash = (hash * 31 + n.charCodeAt(j)) % 360; }
    var fallback = ["#7f8a84", "#8a7f7a", "#79838f", "#8d8676", "#756f7c"];
    return fallback[hash % fallback.length];
  }

  function initSchem() {
    var fileInput = $("scFile");
    if (!fileInput) { return; }
    var grid = null;
    var iso3d = $("scCanvas3d") ? makeIso($("scCanvas3d"), function (v) { return v[3]; }) : null;

    function draw() {
      if (!grid) { return; }
      var view = $("scView").value;
      var layer = Math.max(0, Math.min(grid.h - 1, int($("scLayer").value, 0)));
      $("scLayer").max = String(Math.max(0, grid.h - 1));
      var w = grid.w, l = grid.l;
      var cell = Math.max(1, Math.min(10, Math.floor(420 / Math.max(w, l))));
      var canvas = $("scCanvas");
      canvas.width = w * cell;
      canvas.height = l * cell;
      var ctx = canvas.getContext("2d");
      ctx.fillStyle = "#0d0f10";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      for (var z = 0; z < l; z++) {
        for (var x = 0; x < w; x++) {
          var name = null;
          if (view === "slice") {
            name = grid.cells[(layer * l + z) * w + x];
          } else {
            for (var y = grid.h - 1; y >= 0; y--) {
              var b = grid.cells[(y * l + z) * w + x];
              if (b && b !== "air" && b !== "cave_air" && b !== "void_air") { name = b; break; }
            }
          }
          if (!name || name === "air") { continue; }
          ctx.fillStyle = blockColor(name);
          ctx.fillRect(x * cell, z * cell, cell, cell);
        }
      }
      if (iso3d) {
        var gw = grid.w, gh = grid.h, gl = grid.l;
        var vox = [];
        var limit = 35000;
        outer: for (var vy = 0; vy < gh; vy++) {
          for (var vz = 0; vz < gl; vz++) {
            for (var vx = 0; vx < gw; vx++) {
              var idxb = (vy * gl + vz) * gw + vx;
              var nmb = grid.cells[idxb];
              if (!nmb || nmb === "air" || nmb === "cave_air" || nmb === "void_air") { continue; }
              var exposed = false;
              var nb = [[vx - 1, vy, vz], [vx + 1, vy, vz], [vx, vy - 1, vz], [vx, vy + 1, vz], [vx, vy, vz - 1], [vx, vy, vz + 1]];
              for (var ni = 0; ni < 6; ni++) {
                var n = nb[ni];
                if (n[0] < 0 || n[0] >= gw || n[1] < 0 || n[1] >= gh || n[2] < 0 || n[2] >= gl) { exposed = true; break; }
                var nc = grid.cells[(n[1] * gl + n[2]) * gw + n[0]];
                if (!nc || nc === "air" || nc === "cave_air" || nc === "void_air") { exposed = true; break; }
              }
              if (!exposed) { continue; }
              vox.push([vx, vy, vz, blockColor(nmb)]);
              if (vox.length >= limit) { break outer; }
            }
          }
        }
        iso3d.set(vox);
      }

      var stats = $("scStats");
      stats.textContent = "";
      var counts = {}, nonAir = 0;
      grid.cells.forEach(function (c) {
        if (!c || c === "air" || c === "cave_air") { return; }
        nonAir++;
        var key = c.split("[")[0];
        counts[key] = (counts[key] || 0) + 1;
      });
      stat(stats, "Размер", grid.w + " × " + grid.h + " × " + grid.l, "X × Y × Z");
      stat(stats, "Блоков", String(nonAir));
      stat(stats, "Материалов", String(Object.keys(counts).length));
      stat(stats, "Слой", view === "slice" ? String(layer) : "верх", view === "slice" ? "из " + grid.h : "верхняя поверхность");

      var rows = Object.keys(counts).sort(function (a, b) { return counts[b] - counts[a]; }).slice(0, 24).map(function (k) {
        var n = counts[k];
        return ['<span style="display:inline-block;width:11px;height:11px;background:' + blockColor(k) + ';border:1px solid #000;margin-right:7px;vertical-align:middle"></span>' + k,
          n + " шт.", Math.ceil(n / 64) + " стак."];
      });
      table($("scTable"), ["Блок", "Количество", "Стаки"], rows);

      var out = $("scOut");
      out.textContent = "";
      outBlock(out, "Вставка в игре", "//pos1 ~ ~ ~\n//pos2 ~" + (grid.w - 1) + " ~" + (grid.h - 1) + " ~" + (grid.l - 1));
    }

    fileInput.addEventListener("change", function () {
      var f = fileInput.files && fileInput.files[0];
      if (!f) { return; }
      $("scFileName").textContent = f.name;
      var err = $("scErr");
      err.hidden = true;
      var reader = new FileReader();
      reader.onload = function () {
        readNbtBuffer(reader.result).then(function (root) {
          var name = f.name.toLowerCase();
          if (root.Regions) { grid = decodeLitematica(root); }
          else if (root.Width && (root.BlockData || root.Blocks)) { grid = decodeSchem(root); }
          else if (root.size && root.palette) { grid = decodeStructure(root); }
          else { throw new Error("формат не распознан"); }
          if (grid.w * grid.h * grid.l > 4000000) { throw new Error("слишком большой объём — больше 4 млн блоков"); }
          $("scLayer").value = "0";
          draw();
        }).catch(function (e) {
          err.hidden = false;
          err.textContent = "Не удалось открыть файл: " + e.message + ". Поддерживаются .schem (WorldEdit 2), .litematic и .nbt структуры.";
          $("scStats").textContent = "";
          $("scTable").textContent = "";
        });
      };
      reader.readAsArrayBuffer(f);
    });
    ["scLayer"].forEach(function (id) { $(id).addEventListener("input", draw); });
    $("scView").addEventListener("change", draw);
  }

  function init() {
    initPixel();
    initModel();
    initSchem();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
