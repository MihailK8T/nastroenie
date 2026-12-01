/* Конструктор баннеров и буквы на флагах */
(function () {
  "use strict";

  var BW = 20, BH = 40;

  var DYES = [
    { id: "white", ru: "белый", hex: "#f9fffe" },
    { id: "light_gray", ru: "светло-серый", hex: "#9d9d97" },
    { id: "gray", ru: "серый", hex: "#474f52" },
    { id: "black", ru: "чёрный", hex: "#1d1d21" },
    { id: "brown", ru: "коричневый", hex: "#835432" },
    { id: "red", ru: "красный", hex: "#b02e26" },
    { id: "orange", ru: "оранжевый", hex: "#f9801d" },
    { id: "yellow", ru: "жёлтый", hex: "#fed83d" },
    { id: "lime", ru: "лаймовый", hex: "#80c71f" },
    { id: "green", ru: "зелёный", hex: "#5e7c16" },
    { id: "cyan", ru: "бирюзовый", hex: "#169c9c" },
    { id: "light_blue", ru: "голубой", hex: "#3ab3da" },
    { id: "blue", ru: "синий", hex: "#3c44aa" },
    { id: "purple", ru: "фиолетовый", hex: "#8932b8" },
    { id: "magenta", ru: "пурпурный", hex: "#c74ebd" },
    { id: "pink", ru: "розовый", hex: "#f38ba8" }
  ];

  var PATTERNS = [
    { id: "border", ru: "кайма" },
    { id: "curly_border", ru: "зубчатая кайма" },
    { id: "cross", ru: "косой крест" },
    { id: "straight_cross", ru: "прямой крест" },
    { id: "stripe_top", ru: "глава — верхняя треть" },
    { id: "stripe_bottom", ru: "оконечность — нижняя треть" },
    { id: "stripe_left", ru: "полоса слева" },
    { id: "stripe_right", ru: "полоса справа" },
    { id: "stripe_center", ru: "столб по центру" },
    { id: "stripe_middle", ru: "пояс по середине" },
    { id: "stripe_downright", ru: "перевязь вправо-вниз" },
    { id: "stripe_downleft", ru: "перевязь влево-вниз" },
    { id: "half_horizontal", ru: "верхняя половина" },
    { id: "half_horizontal_bottom", ru: "нижняя половина" },
    { id: "half_vertical", ru: "левая половина" },
    { id: "half_vertical_right", ru: "правая половина" },
    { id: "triangle_top", ru: "остриё сверху" },
    { id: "triangle_bottom", ru: "остриё снизу" },
    { id: "triangles_top", ru: "два острия сверху" },
    { id: "triangles_bottom", ru: "два острия снизу" },
    { id: "rhombus", ru: "ромб" },
    { id: "small_stripes", ru: "узкие полосы" },
    { id: "square_bottom_right", ru: "квадрат справа снизу" },
    { id: "square_bottom_left", ru: "квадрат слева снизу" },
    { id: "square_top_left", ru: "квадрат слева сверху" },
    { id: "square_top_right", ru: "квадрат справа сверху" },
    { id: "diagonal_right", ru: "диагональ вправо" },
    { id: "diagonal_left", ru: "диагональ влево" },
    { id: "diagonal_up_right", ru: "обратная диагональ вправо" },
    { id: "diagonal_up_left", ru: "обратная диагональ влево" },
    { id: "circle", ru: "круг" },
    { id: "bricks", ru: "кирпичи" },
    { id: "gradient", ru: "градиент вниз" },
    { id: "gradient_up", ru: "градиент вверх" }
  ];

  function dyeById(id) {
    for (var i = 0; i < DYES.length; i++) { if (DYES[i].id === id) { return DYES[i]; } }
    return DYES[0];
  }
  function patternRu(id) {
    for (var i = 0; i < PATTERNS.length; i++) { if (PATTERNS[i].id === id) { return PATTERNS[i].ru; } }
    return id;
  }

  var cache = {};

  function mask(name) {
    if (cache[name]) { return cache[name]; }
    var m = new Float32Array(BW * BH);
    var x, y;
    switch (name) {
      case "border":
        for (y = 0; y < BH; y++) { for (x = 0; x < BW; x++) { if (x < 2 || x > 17 || y < 2 || y > 37) { m[y * BW + x] = 1; } } }
        break;
      case "curly_border":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var edge = x < 3 || x > 16 || y < 3 || y > 36;
            var wave = (Math.floor(x / 2) + Math.floor(y / 2)) % 2 === 0;
            if (edge && (wave || x < 1 || x > 18 || y < 1 || y > 38)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "cross":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var l1 = Math.abs(x - (y * (BW - 1) / (BH - 1)));
            var l2 = Math.abs(x - ((BH - 1 - y) * (BW - 1) / (BH - 1)));
            if (l1 < 2.4 || l2 < 2.4) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "straight_cross":
        for (y = 0; y < BH; y++) { for (x = 0; x < BW; x++) { if ((x >= 8 && x <= 11) || (y >= 18 && y <= 21)) { m[y * BW + x] = 1; } } }
        break;
      case "stripe_top":
        for (y = 0; y < 13; y++) { for (x = 0; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_bottom":
        for (y = 27; y < BH; y++) { for (x = 0; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_left":
        for (y = 0; y < BH; y++) { for (x = 0; x < 7; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_right":
        for (y = 0; y < BH; y++) { for (x = 13; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_center":
        for (y = 0; y < BH; y++) { for (x = 7; x < 13; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_middle":
        for (y = 14; y < 26; y++) { for (x = 0; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "stripe_downright":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var d = Math.abs(x - (y * (BW - 1) / (BH - 1)));
            if (d < 5.2) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "stripe_downleft":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var d2 = Math.abs(x - ((BH - 1 - y) * (BW - 1) / (BH - 1)));
            if (d2 < 5.2) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "half_horizontal":
        for (y = 0; y < 20; y++) { for (x = 0; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "half_horizontal_bottom":
        for (y = 20; y < BH; y++) { for (x = 0; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "half_vertical":
        for (y = 0; y < BH; y++) { for (x = 0; x < 10; x++) { m[y * BW + x] = 1; } }
        break;
      case "half_vertical_right":
        for (y = 0; y < BH; y++) { for (x = 10; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "triangle_top":
        for (y = 0; y < 22; y++) {
          var hw = (y / 22) * 9.6;
          for (x = 0; x < BW; x++) { if (Math.abs(x - 9.5) <= hw) { m[y * BW + x] = 1; } }
        }
        break;
      case "triangle_bottom":
        for (y = 18; y < BH; y++) {
          var hw2 = ((BH - 1 - y) / 22) * 9.6;
          for (x = 0; x < BW; x++) { if (Math.abs(x - 9.5) <= hw2) { m[y * BW + x] = 1; } }
        }
        break;
      case "triangles_top":
        for (y = 0; y < 16; y++) {
          for (x = 0; x < BW; x++) {
            if (Math.abs(x - 4) <= y * 0.55 || Math.abs(x - 15) <= y * 0.55) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "triangles_bottom":
        for (y = 24; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var t = BH - 1 - y;
            if (Math.abs(x - 4) <= t * 0.55 || Math.abs(x - 15) <= t * 0.55) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "rhombus":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if (Math.abs(x - 9.5) / 8.5 + Math.abs(y - 19.5) / 17 <= 1) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "small_stripes":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if ((x >= 6 && x <= 7) || (x >= 9 && x <= 10) || (x >= 12 && x <= 13)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "square_bottom_right":
        for (y = 32; y < BH; y++) { for (x = 13; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "square_bottom_left":
        for (y = 32; y < BH; y++) { for (x = 0; x < 7; x++) { m[y * BW + x] = 1; } }
        break;
      case "square_top_left":
        for (y = 0; y < 8; y++) { for (x = 0; x < 7; x++) { m[y * BW + x] = 1; } }
        break;
      case "square_top_right":
        for (y = 0; y < 8; y++) { for (x = 13; x < BW; x++) { m[y * BW + x] = 1; } }
        break;
      case "diagonal_right":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if (x >= (BW - 1) - y * (BW - 1) / (BH - 1)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "diagonal_left":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if (x <= y * (BW - 1) / (BH - 1)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "diagonal_up_right":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if (x >= y * (BW - 1) / (BH - 1)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "diagonal_up_left":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            if (x <= (BW - 1) - y * (BW - 1) / (BH - 1)) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "circle":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var dx = (x - 9.5) / 9.5, dy = (y - 19.5) / 19.5;
            if (Math.sqrt(dx * dx + dy * dy) <= 1) { m[y * BW + x] = 1; }
          }
        }
        break;
      case "bricks":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) {
            var row = Math.floor(y / 8);
            var offset = row % 2 === 0 ? 0 : 5;
            var mortar = y % 8 === 0 || (x + offset) % 10 === 0;
            m[y * BW + x] = mortar ? 1 : 0;
          }
        }
        break;
      case "gradient":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) { m[y * BW + x] = 1 - y / (BH - 1); }
        }
        break;
      case "gradient_up":
        for (y = 0; y < BH; y++) {
          for (x = 0; x < BW; x++) { m[y * BW + x] = y / (BH - 1); }
        }
        break;
      default:
        break;
    }
    cache[name] = m;
    return m;
  }

  function hexToRgb(hex) {
    var h = hex.replace("#", "");
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  }
  function rgbToHex(c) {
    return "#" + c.map(function (v) {
      var s = Math.max(0, Math.min(255, Math.round(v))).toString(16);
      return s.length === 1 ? "0" + s : s;
    }).join("");
  }

  function compose(baseId, layers) {
    var base = hexToRgb(dyeById(baseId).hex);
    var px = [];
    var i;
    for (i = 0; i < BW * BH; i++) { px.push(base.slice()); }
    layers.forEach(function (L) {
      var m = mask(L.pattern);
      var c = hexToRgb(dyeById(L.dye).hex);
      for (i = 0; i < BW * BH; i++) {
        var a = m[i];
        if (a > 0) {
          px[i][0] = px[i][0] * (1 - a) + c[0] * a;
          px[i][1] = px[i][1] * (1 - a) + c[1] * a;
          px[i][2] = px[i][2] * (1 - a) + c[2] * a;
        }
      }
    });
    return px;
  }

  function paint(canvas, px) {
    var ctx = canvas.getContext("2d");
    if (!ctx) { return; }
    canvas.width = BW;
    canvas.height = BH;
    ctx.clearRect(0, 0, BW, BH);
    for (var y = 0; y < BH; y++) {
      for (var x = 0; x < BW; x++) {
        var c = px[y * BW + x];
        ctx.fillStyle = rgbToHex(c);
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }

  function paintShield(canvas, px) {
    var ctx = canvas.getContext("2d");
    if (!ctx) { return; }
    canvas.width = 20;
    canvas.height = 20;
    ctx.clearRect(0, 0, 20, 20);
    for (var y = 0; y < 20; y++) {
      var sy = Math.floor(y * (BH / 20));
      for (var x = 0; x < 20; x++) {
        var sx = Math.floor(x * (BW / 20));
        var c = px[sy * BW + sx];
        ctx.fillStyle = rgbToHex(c);
        ctx.fillRect(x, y, 1, 1);
      }
    }
    ctx.strokeStyle = "#000";
    ctx.lineWidth = 1;
    ctx.strokeRect(0.5, 0.5, 19, 19);
  }

  function bannerCommand(itemId, baseId, layers, shield) {
    var pats = layers.filter(function (l) { return l.pattern !== "base"; }).map(function (l) {
      return '{pattern:"minecraft:' + l.pattern + '",color:"' + l.dye + '"}';
    });
    var comps = ['base_color="' + baseId + '"'];
    if (pats.length) {
      comps.push("patterns=[" + pats.join(",") + "]");
    }
    return "/give @p " + itemId + "[" + comps.join(",") + "] 1";
  }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (text !== undefined && text !== null) { e.textContent = text; }
    return e;
  }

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
    var pre = el("pre", text ? null : "empty", text || "—");
    wrap.appendChild(pre);
    container.appendChild(wrap);
  }

  function stat(box, k, v, small) {
    var d = el("div", "stat");
    d.appendChild(el("span", "k", k));
    d.appendChild(el("b", null, v));
    if (small) { d.appendChild(el("small", null, small)); }
    box.appendChild(d);
  }

  /* ---------- конструктор ---------- */

  function initBanner() {
    if (!window.BANNER_LETTERS) { window.BANNER_LETTERS = {}; }
    if (document.getElementById("bnCanvas")) {
      var baseSel = document.getElementById("bnBase");
      var patSel = document.getElementById("bnPattern");
      var dyeSel = document.getElementById("bnDye");
      DYES.forEach(function (d) {
        var o = el("option", null, d.ru);
        o.value = d.id;
        baseSel.appendChild(o);
        var o2 = el("option", null, d.ru);
        o2.value = d.id;
        dyeSel.appendChild(o2);
      });
      PATTERNS.forEach(function (p) {
        var o = el("option", null, p.ru + " · " + p.id);
        o.value = p.id;
        patSel.appendChild(o);
      });
      baseSel.value = "white";
      dyeSel.value = "purple";
      patSel.value = "cross";

      var layers = [
        { pattern: "stripe_top", dye: "yellow" },
        { pattern: "cross", dye: "purple" },
        { pattern: "border", dye: "black" }
      ];

      function render() {
        var px = compose(baseSel.value, layers);
        paint(document.getElementById("bnCanvas"), px);
        paintShield(document.getElementById("bnShieldCanvas"), px);

        var list = document.getElementById("bnLayers");
        list.textContent = "";
        document.getElementById("bnCount").textContent = layers.length + " / 16";
        if (!layers.length) {
          list.appendChild(el("div", "layer-empty", "Слоёв нет — останется чистое полотно."));
        }
        layers.forEach(function (L, idx) {
          var row = el("div", "layer");
          var sw = el("span", "lsw");
          sw.style.background = dyeById(L.dye).hex;
          row.appendChild(sw);
          var nm = el("span", "lname", (idx + 1) + ". " + patternRu(L.pattern) + " · " + dyeById(L.dye).ru);
          row.appendChild(nm);
          var pid = el("span", "lpat", L.pattern);
          row.appendChild(pid);
          var btns = el("span", "lbtns");
          [["↑", -1], ["↓", 1], ["×", 0]].forEach(function (b) {
            var btn = el("button", "icon-btn", b[0]);
            btn.type = "button";
            btn.title = b[1] === 0 ? "Удалить" : b[1] < 0 ? "Выше" : "Ниже";
            btn.addEventListener("click", function () {
              if (b[1] === 0) { layers.splice(idx, 1); }
              else {
                var to = idx + b[1];
                if (to < 0 || to >= layers.length) { return; }
                var tmp = layers[idx]; layers[idx] = layers[to]; layers[to] = tmp;
              }
              render();
            });
            btns.appendChild(btn);
          });
          row.appendChild(btns);
          list.appendChild(row);
        });

        var out = document.getElementById("bnOut");
        out.textContent = "";
        var shield = document.getElementById("bnShield").checked;
        var itemId = shield ? "shield" : baseSel.value + "_banner";
        outBlock(out, "Команда /give", bannerCommand(itemId, baseSel.value, layers, shield));
        var sb2 = "/setblock ~ ~1 ~ " + baseSel.value + "_banner[" + (layers.length ? "patterns=[" + layers.map(function (l) {
          return '{pattern:"minecraft:' + l.pattern + '",color:"' + l.dye + '"}';
        }).join(",") + "]" : "") + "]";
        outBlock(out, "Поставить блоком", sb2);
        outBlock(out, "Слои по порядку", layers.map(function (l, i) {
          return (i + 1) + ". " + l.pattern + " — " + l.dye;
        }).join("\n") || "Полотно без узоров");
        if (shield) {
          var note = el("p", "mini-note", "Для щита узоры переносятся через компоненты; если сервер не принимает команду, скрафтите щит и нанесите узоры на ткацком станке в том же порядке.");
          out.appendChild(note);
        }
      }

      document.getElementById("bnAdd").addEventListener("click", function () {
        if (layers.length >= 16) { return; }
        layers.push({ pattern: patSel.value, dye: dyeSel.value });
        render();
      });
      document.getElementById("bnClear").addEventListener("click", function () { layers = []; render(); });
      baseSel.addEventListener("change", render);
      document.getElementById("bnShield").addEventListener("change", render);
      render();
    }

    if (document.getElementById("ltWord")) {
      initLetters();
    }
  }

  /* ---------- буквы ---------- */

  function layerColor(baseId, dyeId, dyed) {
    return dyed ? dyeId : baseId;
  }

  function paintLetter(cv, ch, baseId, dyeId) {
    cv.width = 52;
    cv.height = 104;
    var ctx = cv.getContext("2d");
    ctx.fillStyle = dyeById(baseId).hex;
    ctx.fillRect(0, 0, 52, 104);
    ctx.fillStyle = dyeById(dyeId).hex;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    var size = 58;
    function setFont(s) { ctx.font = "700 " + s + 'px "Minecraft Rus","Pixelify Sans",sans-serif'; }
    setFont(size);
    var w = ctx.measureText(ch).width;
    if (w > 42) { size = Math.max(18, Math.floor(size * 42 / w)); setFont(size); }
    ctx.fillText(ch, 26, 54);
    ctx.strokeStyle = "rgba(0,0,0,.3)";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 50, 102);
  }

  function initLetters() {
    var baseSel = document.getElementById("ltBase");
    var dyeSel = document.getElementById("ltDye");
    DYES.forEach(function (d) {
      var o = el("option", null, d.ru); o.value = d.id; baseSel.appendChild(o);
      var o2 = el("option", null, d.ru); o2.value = d.id; dyeSel.appendChild(o2);
    });
    baseSel.value = "white";
    dyeSel.value = "black";

    function build() {
      var word = (document.getElementById("ltWord").value || "").toUpperCase();
      var base = baseSel.value, dye = dyeSel.value;
      var stage = document.getElementById("ltStage");
      var err = document.getElementById("ltErr");
      var out = document.getElementById("ltOut");
      var stats = document.getElementById("ltStats");
      stage.textContent = "";
      out.textContent = "";
      stats.textContent = "";
      err.hidden = true;

      var letters = word.split("");
      var known = [], unknown = [];
      letters.forEach(function (ch) {
        if (ch === " ") { return; }
        if (window.BANNER_LETTERS[ch]) { known.push(ch); } else { unknown.push(ch); }
      });
      if (unknown.length) {
        err.hidden = false;
        err.textContent = "Нет схемы для: " + unknown.join(", ") + ". Доступны латиница A–Z, цифры 0–9 и русские буквы без Ь? — набор: " + Object.keys(window.BANNER_LETTERS).length + " знаков.";
      }
      if (!known.length) { return; }

      var commands = [];
      var dyeCount = {};
      var patternTotal = 0;

      letters.forEach(function (ch, i) {
        if (ch === " ") {
          var gap = el("div", "letter-cell");
          gap.appendChild(el("span", null, " "));
          stage.appendChild(gap);
          return;
        }
        var scheme = window.BANNER_LETTERS[ch];
        if (!scheme) { return; }
        var cell = el("div", "letter-cell");
        var cv = document.createElement("canvas");
        cv.style.width = "52px";
        cv.style.height = "104px";
        var cellLayers = scheme.map(function (l) {
          var c = layerColor(base, dye, !!l[1]);
          if (l[1]) { dyeCount[dye] = (dyeCount[dye] || 0) + 1; }
          return { pattern: l[0], dye: c };
        });
        patternTotal += cellLayers.length;
        paintLetter(cv, ch, base, dye);
        cell.appendChild(cv);
        cell.appendChild(el("span", null, ch));
        stage.appendChild(cell);

        var cmd = "/give @p " + base + "_banner[base_color=\"" + base + "\",patterns=[" + cellLayers.map(function (l) {
          return '{pattern:"minecraft:' + l.pattern + '",color:"' + l.dye + '"}';
        }).join(",") + "]] 1";
        commands.push(cmd);
      });

      var flags = known.length;
      stat(stats, "Флагов", String(flags));
      stat(stats, "Шерсти", String(flags * 6) + " шт.", base + ", 6 на флаг");
      stat(stats, "Палок", String(flags));
      stat(stats, "Узоров", String(patternTotal));

      var dyeLines = Object.keys(dyeCount).map(function (k) {
        return dyeById(k).ru + " — " + dyeCount[k] + " шт.";
      });
      outBlock(out, "Команды по буквам", commands.join("\n"));
      outBlock(out, "Красители", dyeLines.join("\n") || "—");
      outBlock(out, "Материалы", flags * 6 + " шт. " + base + "_wool\n" + flags + " шт. stick\n" + (dyeLines.join("\n") || ""));

      window.__ltCommands = commands.join("\n");
    }

    document.getElementById("ltBuild").addEventListener("click", build);
    document.getElementById("ltWord").addEventListener("input", build);
    baseSel.addEventListener("change", build);
    dyeSel.addEventListener("change", build);
    document.getElementById("ltCopy").addEventListener("click", function () {
      var btn = this;
      var text = window.__ltCommands || "";
      var label = btn.textContent;
      function done() { btn.textContent = "Скопировано"; window.setTimeout(function () { btn.textContent = label; }, 1500); }
      if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done); }
    });
    build();
    if (document.fonts && document.fonts.ready) { document.fonts.ready.then(build); }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initBanner);
  } else {
    initBanner();
  }
})();
