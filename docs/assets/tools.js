/* Инструменты «Настроение»: текстовые коды, координаты, опыт, наковальня, зелья, блоки, /give */
(function () {
  "use strict";

  function $(id) { return document.getElementById(id); }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : d; }
  function int(v, d) { var n = parseInt(v, 10); return isFinite(n) ? n : d; }
  function floorDiv(a, b) { return Math.floor(a / b); }
  function plural(n, one, few, many) {
    var a = Math.abs(n) % 100, b = a % 10;
    if (a > 10 && a < 20) { return many; }
    if (b > 1 && b < 5) { return few; }
    if (b === 1) { return one; }
    return many;
  }
  function fmt(n) { return String(Math.round(n * 100) / 100).replace(".", ","); }

  function copyText(text, btn) {
    var label = btn ? btn.textContent : "";
    function done() {
      if (!btn) { return; }
      btn.textContent = "Скопировано";
      window.setTimeout(function () { btn.textContent = label; }, 1500);
    }
    function fallback() {
      var area = document.createElement("textarea");
      area.value = text;
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      try { document.execCommand("copy"); done(); } catch (e) { /* пусто */ }
      document.body.removeChild(area);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, fallback);
    } else {
      fallback();
    }
  }

  function outBlock(container, title, text) {
    var wrap = document.createElement("div");
    wrap.className = "out";
    var head = document.createElement("div");
    head.className = "out-head";
    var b = document.createElement("b");
    b.textContent = title;
    head.appendChild(b);
    if (text) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn btn-ghost btn-xs";
      btn.textContent = "Копировать";
      btn.addEventListener("click", function () { copyText(text, btn); });
      head.appendChild(btn);
    }
    wrap.appendChild(head);
    var pre = document.createElement("pre");
    if (text) { pre.textContent = text; } else { pre.className = "empty"; pre.textContent = "—"; }
    wrap.appendChild(pre);
    container.appendChild(wrap);
    return wrap;
  }

  function stat(box, k, v, small) {
    var d = document.createElement("div");
    d.className = "stat";
    var s = document.createElement("span");
    s.className = "k";
    s.textContent = k;
    var b = document.createElement("b");
    b.textContent = v;
    d.appendChild(s);
    d.appendChild(b);
    if (small) {
      var m = document.createElement("small");
      m.textContent = small;
      d.appendChild(m);
    }
    box.appendChild(d);
    return d;
  }

  /* ---------- данные ---------- */

  var COLORS = [
    { code: "0", name: "black", ru: "чёрный", hex: "#000000" },
    { code: "1", name: "dark_blue", ru: "тёмно-синий", hex: "#0000aa" },
    { code: "2", name: "dark_green", ru: "тёмно-зелёный", hex: "#00aa00" },
    { code: "3", name: "dark_aqua", ru: "бирюзовый", hex: "#00aaaa" },
    { code: "4", name: "dark_red", ru: "тёмно-красный", hex: "#aa0000" },
    { code: "5", name: "dark_purple", ru: "фиолетовый", hex: "#aa00aa" },
    { code: "6", name: "gold", ru: "золотой", hex: "#ffaa00" },
    { code: "7", name: "gray", ru: "серый", hex: "#aaaaaa" },
    { code: "8", name: "dark_gray", ru: "тёмно-серый", hex: "#555555" },
    { code: "9", name: "blue", ru: "синий", hex: "#5555ff" },
    { code: "a", name: "green", ru: "зелёный", hex: "#55ff55" },
    { code: "b", name: "aqua", ru: "голубой", hex: "#55ffff" },
    { code: "c", name: "red", ru: "красный", hex: "#ff5555" },
    { code: "d", name: "light_purple", ru: "розовый", hex: "#ff55ff" },
    { code: "e", name: "yellow", ru: "жёлтый", hex: "#ffff55" },
    { code: "f", name: "white", ru: "белый", hex: "#ffffff" }
  ];
  var FORMATS = [
    { code: "l", name: "bold", ru: "жирный", tag: "<bold>", cls: "fmt-b" },
    { code: "o", name: "italic", ru: "курсив", tag: "<italic>", cls: "fmt-i" },
    { code: "n", name: "underlined", ru: "подчёркнутый", tag: "<underlined>", cls: "fmt-u" },
    { code: "m", name: "strikethrough", ru: "зачёркнутый", tag: "<strikethrough>", cls: "fmt-s" },
    { code: "k", name: "obfuscated", ru: "обфускация", tag: "<obfuscated>", cls: "fmt-o" },
    { code: "r", name: "reset", ru: "сброс", tag: "", cls: "" }
  ];

  function colorByCode(c) {
    c = String(c || "").toLowerCase();
    for (var i = 0; i < COLORS.length; i++) { if (COLORS[i].code === c) { return COLORS[i]; } }
    return null;
  }
  function colorByName(n) {
    for (var i = 0; i < COLORS.length; i++) { if (COLORS[i].name === n) { return COLORS[i]; } }
    return null;
  }

  /* ---------- 01 цветовые коды ---------- */

  var ccState = null;

  function parseCodes(text) {
    var runs = [];
    var st = { color: null, bold: false, italic: false, underline: false, strike: false, obf: false };
    var buf = "";

    function flush() {
      if (!buf) { return; }
      runs.push({
        text: buf,
        color: st.color,
        bold: st.bold,
        italic: st.italic,
        underline: st.underline,
        strike: st.strike,
        obf: st.obf
      });
      buf = "";
    }

    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if ((ch === "&" || ch === "\u00a7") && i + 1 < text.length) {
        var code = text[i + 1].toLowerCase();
        if (colorByCode(code)) {
          flush();
          st = { color: colorByCode(code), bold: false, italic: false, underline: false, strike: false, obf: false };
          i++;
          continue;
        }
        if (code === "l") { flush(); st.bold = true; i++; continue; }
        if (code === "o") { flush(); st.italic = true; i++; continue; }
        if (code === "n") { flush(); st.underline = true; i++; continue; }
        if (code === "m") { flush(); st.strike = true; i++; continue; }
        if (code === "k") { flush(); st.obf = true; i++; continue; }
        if (code === "r") {
          flush();
          st = { color: null, bold: false, italic: false, underline: false, strike: false, obf: false };
          i++;
          continue;
        }
      }
      buf += ch;
    }
    flush();
    return runs;
  }

  function renderColorPreview(runs) {
    var box = $("ccPreview");
    if (!box) { return; }
    box.textContent = "";
    if (!runs.length || !runs.some(function (r) { return r.text.trim(); })) {
      box.textContent = "Пустая строка";
      box.style.color = "#8f938f";
      return;
    }
    box.style.color = "";
    runs.forEach(function (r) {
      var s = document.createElement("span");
      if (r.color) { s.style.color = r.color.hex; }
      if (r.bold) { s.style.fontWeight = "700"; }
      if (r.italic) { s.style.fontStyle = "italic"; }
      if (r.underline) { s.style.textDecoration = "underline"; }
      if (r.strike) { s.style.textDecoration = "line-through"; }
      s.textContent = r.obf ? r.text.replace(/\S/g, "#") : r.text;
      box.appendChild(s);
    });
  }

  function runsToSection(runs) {
    var out = "";
    var st = { color: null, bold: false, italic: false, underline: false, strike: false, obf: false };
    function clearFormats() { st.bold = st.italic = st.underline = st.strike = st.obf = false; }
    runs.forEach(function (r) {
      var needClear = (st.bold && !r.bold) || (st.italic && !r.italic) || (st.underline && !r.underline) || (st.strike && !r.strike) || (st.obf && !r.obf);
      if (needClear) {
        out += "\u00a7r";
        st.color = null;
        clearFormats();
      }
      if (r.color && (!st.color || st.color.code !== r.color.code)) {
        out += "\u00a7" + r.color.code;
        st.color = r.color;
        clearFormats();
      }
      if (r.bold && !st.bold) { out += "\u00a7l"; st.bold = true; }
      if (r.italic && !st.italic) { out += "\u00a7o"; st.italic = true; }
      if (r.underline && !st.underline) { out += "\u00a7n"; st.underline = true; }
      if (r.strike && !st.strike) { out += "\u00a7m"; st.strike = true; }
      if (r.obf && !st.obf) { out += "\u00a7k"; st.obf = true; }
      out += r.text;
    });
    return out;
  }

  function runsToAmp(runs) { return runsToSection(runs).replace(/\u00a7/g, "&"); }

  function runsToMini(runs) {
    return runs.map(function (r) {
      var open = [], close = [];
      if (r.color) { open.push("<" + r.color.name + ">"); close.unshift("</" + r.color.name + ">"); }
      [["bold", r.bold], ["italic", r.italic], ["underlined", r.underline], ["strikethrough", r.strike], ["obfuscated", r.obf]].forEach(function (p) {
        if (p[1]) { open.push("<" + p[0] + ">"); close.unshift("</" + p[0] + ">"); }
      });
      return open.join("") + r.text.replace(/</g, "\\<") + close.join("");
    }).join("");
  }

  function runsToTellraw(runs) {
    var arr = runs.map(function (r) {
      var o = { text: r.text };
      if (r.color) { o.color = r.color.name; }
      if (r.bold) { o.bold = true; }
      if (r.italic) { o.italic = true; }
      if (r.underline) { o.underlined = true; }
      if (r.strike) { o.strikethrough = true; }
      if (r.obf) { o.obfuscated = true; }
      return o;
    });
    return "/tellraw @a " + JSON.stringify(arr).replace(/\u00a7/g, "\\u00a7");
  }

  function renderColorTool() {
    var ta = $("ccText");
    if (!ta) { return; }
    ccState = parseCodes(ta.value);
    renderColorPreview(ccState);
    var out = $("ccOut");
    out.textContent = "";
    outBlock(out, "§-коды (конфиги Bukkit, motd, книги)", runsToSection(ccState));
    outBlock(out, "&-коды (команды, Essentials)", runsToAmp(ccState));
    outBlock(out, "MiniMessage (Paper, Velocity)", runsToMini(ccState));
    outBlock(out, "JSON для /tellraw и /title", runsToTellraw(ccState));
  }

  function insertCode(code) {
    var ta = $("ccText");
    var s = ta.selectionStart || 0, e = ta.selectionEnd || 0, v = ta.value;
    ta.value = v.slice(0, s) + code + v.slice(e);
    ta.focus();
    ta.selectionStart = ta.selectionEnd = s + code.length;
    renderColorTool();
  }

  function initColors() {
    if (!$("ccText")) { return; }
    var pal = $("ccColors");
    COLORS.forEach(function (c) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "sw";
      b.title = c.ru + " · &" + c.code;
      b.style.background = c.hex;
      b.setAttribute("aria-label", "&" + c.code + " " + c.ru);
      var s = document.createElement("span");
      s.textContent = c.code;
      b.appendChild(s);
      b.addEventListener("click", function () { insertCode("&" + c.code); });
      pal.appendChild(b);
    });
    var fm = $("ccFormats");
    FORMATS.forEach(function (f) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = "&" + f.code + " " + f.ru;
      b.addEventListener("click", function () { insertCode("&" + f.code); });
      fm.appendChild(b);
    });
    $("ccText").addEventListener("input", renderColorTool);
    $("ccReset").addEventListener("click", function () {
      $("ccText").value = "&aПривет, &e&lмир&r! &7Это сервер «Настроение»";
      renderColorTool();
    });
    $("ccClear").addEventListener("click", function () {
      $("ccText").value = "";
      renderColorTool();
    });
    renderColorTool();
  }

  /* ---------- 04 Незер ---------- */

  function initNether() {
    if (!$("nwX")) { return; }
    function render() {
      var x = Math.round(num($("nwX").value, 0));
      var z = Math.round(num($("nwZ").value, 0));
      var from = $("nwFrom").value;
      var tx, tz, label, src;
      if (from === "over") {
        tx = Math.floor(x / 8); tz = Math.floor(z / 8);
        label = "В Незере"; src = "Обычный мир → Незер, делим на 8";
      } else {
        tx = x * 8; tz = z * 8;
        label = "В Обычном мире"; src = "Незер → Обычный мир, умножаем на 8";
      }
      var box = $("nwOut");
      box.textContent = "";
      stat(box, label + " · X", String(tx));
      stat(box, label + " · Z", String(tz));
      stat(box, "Разница", Math.abs(tx - x) + " / " + Math.abs(tz - z), "по X / по Z");
      stat(box, "Высота Y", "как есть", "Y не пересчитывается");
      $("nwNote").textContent = src + ". Портал в Незере ищется в радиусе 128 блоков от расчётной точки по горизонтали; если рамка есть, игра встанет в неё, если нет — построит новую. Y подбирается по свободному месту, поэтому заранее выкапывать шахту не обязательно, но площадка под рамку нужна.";
    }
    ["nwX", "nwZ"].forEach(function (id) { $(id).addEventListener("input", render); });
    $("nwFrom").addEventListener("change", render);
    render();
  }

  /* ---------- 06 чанки ---------- */

  function initChunks() {
    if (!$("chX")) { return; }
    function render() {
      var x = num($("chX").value, 0), z = num($("chZ").value, 0);
      var x2 = num($("chX2").value, 0), z2 = num($("chZ2").value, 0);
      var cx = Math.floor(x / 16), cz = Math.floor(z / 16);
      var lx = x - cx * 16, lz = z - cz * 16;
      var rx = Math.floor(cx / 32), rz = Math.floor(cz / 32);
      var dx = x2 - x, dz = z2 - z;
      var dist = Math.sqrt(dx * dx + dz * dz);
      var box = $("chOut");
      box.textContent = "";
      stat(box, "Чанк", cx + " / " + cz, "X / Z чанка");
      stat(box, "Внутри чанка", lx + " / " + lz, "блок, 0…15");
      stat(box, "Регион", rx + " / " + rz, "файл r." + rx + "." + rz + ".mca");
      stat(box, "До второй точки", fmt(dist) + " бл.", "по прямой");
      stat(box, "По осям", Math.abs(dx) + " / " + Math.abs(dz), "X / Z");
      stat(box, "Чанков между", Math.abs(Math.floor(x2 / 16) - cx) + " / " + Math.abs(Math.floor(z2 / 16) - cz), "X / Z");
    }
    ["chX", "chZ", "chX2", "chZ2"].forEach(function (id) { $(id).addEventListener("input", render); });
    render();
  }

  /* ---------- 08 опыт ---------- */

  function xpToNext(L) {
    if (L <= 15) { return L * 2 + 7; }
    if (L <= 30) { return 5 * L - 38; }
    return 9 * L - 158;
  }
  function xpTotalToReach(L) {
    if (L <= 16) { return L * L + 6 * L; }
    if (L <= 31) { return Math.floor(2.5 * L * L - 40.5 * L + 360); }
    return Math.floor(4.5 * L * L - 162.5 * L + 2220);
  }

  function initXp() {
    if (!$("xpFrom")) { return; }
    function render() {
      var a = int($("xpFrom").value, 0), b = int($("xpTo").value, 0);
      var need = xpTotalToReach(b) - xpTotalToReach(a);
      var box = $("xpOut");
      box.textContent = "";
      stat(box, "Очков опыта", String(Math.max(0, need)), a + " → " + b + " уровень");
      stat(box, "Уровней", String(Math.abs(b - a)), need < 0 ? "понижение" : "повышение");
      stat(box, "Всего до уровня " + b, String(xpTotalToReach(b)), "от нуля");
      stat(box, "Пузырьков опыта", String(Math.max(0, Math.ceil(Math.abs(need) / 7))), "в среднем 7 очков");
      var tbl = $("xpTable");
      tbl.textContent = "";
      var table = document.createElement("table");
      var head = document.createElement("thead");
      head.innerHTML = "<tr><th>Уровень</th><th>До следующего</th><th>Всего очков</th></tr>";
      table.appendChild(head);
      var tb = document.createElement("tbody");
      var start = Math.max(0, Math.min(a, b));
      var rows = $("xpMode").value === "table" ? 12 : 8;
      for (var L = start; L < start + rows; L++) {
        var tr = document.createElement("tr");
        tr.innerHTML = '<td class="num">' + L + "</td><td>" + xpToNext(L) + "</td><td>" + xpTotalToReach(L) + "</td>";
        tb.appendChild(tr);
      }
      table.appendChild(tb);
      tbl.appendChild(table);
    }
    ["xpFrom", "xpTo"].forEach(function (id) { $(id).addEventListener("input", render); });
    $("xpMode").addEventListener("change", render);
    render();
  }

  /* ---------- 07 наковальня ---------- */

  function initAnvil() {
    if (!$("anBooks")) { return; }
    function render() {
      var n = Math.max(1, Math.min(10, int($("anBooks").value, 4)));
      var c = Math.max(1, Math.min(39, int($("anCost").value, 1)));
      var mode = $("anMode").value;
      var steps = [];
      var total = 0, worst = 0;

      function combine(a, b, nameA, nameB) {
        var cost = a.prior + b.prior + a.ench + b.ench;
        var res = { prior: Math.max(a.prior, b.prior) * 2 + 1, ench: a.ench + b.ench };
        steps.push({ name: nameA + " + " + nameB, cost: cost, prior: res.prior });
        total += cost;
        worst = Math.max(worst, cost);
        return res;
      }

      if (mode === "one") {
        var item = { prior: 0, ench: 0 };
        for (var i = 1; i <= n; i++) {
          item = combine(item, { prior: 0, ench: c }, i === 1 ? "предмет" : "предмет", "книга " + i);
        }
      } else {
        var books = [];
        for (var j = 1; j <= n; j++) { books.push({ prior: 0, ench: c, name: "книга " + j }); }
        while (books.length > 1) {
          var next = [];
          for (var k = 0; k < books.length; k += 2) {
            if (k + 1 >= books.length) { next.push(books[k]); continue; }
            var r = combine(books[k], books[k + 1], books[k].name, books[k + 1].name);
            r.name = "книги " + books[k].name.replace("книга ", "") + "+" + books[k + 1].name.replace("книга ", "");
            next.push(r);
          }
          books = next;
        }
        combine({ prior: 0, ench: 0 }, books[0], "предмет", "сборка книг");
      }

      var box = $("anStats");
      box.textContent = "";
      stat(box, "Всего уровней", String(total), "сумма шагов");
      stat(box, "Шагов", String(steps.length));
      stat(box, "Дорогой шаг", String(worst), "потолок 40");
      stat(box, "Штраф на предмете", String(steps.length ? steps[steps.length - 1].prior : 0), "repair cost");

      var tbl = $("anTable");
      tbl.textContent = "";
      var table = document.createElement("table");
      table.innerHTML = "<thead><tr><th>Шаг</th><th>Что с чем</th><th>Цена</th><th>Штраф после</th></tr></thead>";
      var tb = document.createElement("tbody");
      steps.forEach(function (s, idx) {
        var tr = document.createElement("tr");
        tr.innerHTML = '<td class="num">' + (idx + 1) + "</td><td>" + s.name + '</td><td class="num">' + s.cost + '</td><td class="num">' + s.prior + "</td>";
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      tbl.appendChild(table);

      var warn = $("anWarn");
      if (worst >= 40) {
        warn.hidden = false;
        warn.textContent = "Один из шагов стоит 40 уровней и больше — на наковальне появится «Слишком дорого!». Соберите зачарования другим порядком или в творческом режиме.";
      } else if (total >= 30) {
        warn.hidden = false;
        warn.textContent = "Суммарно дорого: понадобится много опыта. Проверьте порядок — дешёвые книги выгоднее соединять парами.";
      } else {
        warn.hidden = true;
      }
    }
    ["anBooks", "anCost"].forEach(function (id) { $(id).addEventListener("input", render); });
    $("anMode").addEventListener("change", render);
    render();
  }

  /* ---------- 09 крепость ---------- */

  function initStronghold() {
    if (!$("shX1")) { return; }
    function dir(yaw) {
      var r = yaw * Math.PI / 180;
      return { x: -Math.sin(r), z: Math.cos(r) };
    }
    function render() {
      var x1 = num($("shX1").value, 0), z1 = num($("shZ1").value, 0), a1 = num($("shA1").value, 0);
      var x2 = num($("shX2").value, 0), z2 = num($("shZ2").value, 0), a2 = num($("shA2").value, 0);
      var d1 = dir(a1), d2 = dir(a2);
      var den = d1.x * d2.z - d1.z * d2.x;
      var box = $("shOut"), cmd = $("shCmd");
      box.textContent = ""; cmd.textContent = "";
      if (Math.abs(den) < 1e-6) {
        stat(box, "Луч", "параллельны", "броски в одну сторону");
        stat(box, "Решение", "сдвиньтесь", "и бросьте ещё раз");
        return;
      }
      var dx = x2 - x1, dz = z2 - z1;
      var t1 = (dx * d2.z - dz * d2.x) / den;
      var t2 = (dx * d1.z - dz * d1.x) / den;
      if (t1 < 0) {
        stat(box, "Ошибка", "луч назад", "угол не тот");
        return;
      }
      var px = x1 + d1.x * t1, pz = z1 + d1.z * t1;
      stat(box, "Крепость · X", String(Math.round(px)));
      stat(box, "Крепость · Z", String(Math.round(pz)));
      stat(box, "До крепости", fmt(Math.hypot(px - x2, pz - z2)) + " бл.", "от второго броска");
      stat(box, "От первого броска", fmt(Math.hypot(px - x1, pz - z1)) + " бл.", "по прямой");
      outBlock(cmd, "Телепорт для проверки (только в творческом режиме)", "/tp @s " + Math.round(px) + " 40 " + Math.round(pz));
      outBlock(cmd, "Замер расстояния от второго броска", "/execute positioned " + Math.round(x2) + " ~ " + Math.round(z2) + " run locate structure minecraft:stronghold");
    }
    ["shX1", "shZ1", "shA1", "shX2", "shZ2", "shA2"].forEach(function (id) { $(id).addEventListener("input", render); });
    render();
  }

  /* ---------- 11 блоки ---------- */

  function initBlocks() {
    if (!$("blW")) { return; }
    var MATS = {
      raw: { label: "камень", cmd: "stone", need: "булыжник + обжиг" },
      cut: { label: "каменные кирпичи", cmd: "stone_bricks", need: "камень + камнерез" },
      planks: { label: "доски", cmd: "oak_planks", need: "брёвна" },
      concrete: { label: "бетон", cmd: "white_concrete", need: "цемент + вода" }
    };
    function render() {
      var mode = $("blMode").value;
      var w = Math.max(1, int($("blW").value, 1));
      var h = Math.max(1, int($("blH").value, 1));
      var d = Math.max(1, int($("blD").value, 1));
      var t = int($("blThick").value, 1);
      var mat = MATS[$("blMat").value];
      var isBox = mode === "box", isFloor = mode === "floor";
      $("blD").disabled = !isBox && !isFloor;
      var blocks, area, label;
      if (mode === "wall") {
        area = w * h;
        blocks = area * t;
        label = "Стена " + w + " × " + h + " × " + t;
      } else if (mode === "floor") {
        area = w * d;
        blocks = area * t;
        label = "Площадка " + w + " × " + d + " × " + t;
      } else {
        area = 2 * w * d + 2 * w * h + 2 * d * h;
        blocks = 2 * (w + d) * h * t + w * d * t;
        label = "Коробка " + w + " × " + h + " × " + d;
      }
      var stacks = Math.ceil(blocks / 64);
      var box = $("blOut");
      box.textContent = "";
      stat(box, "Блоков", String(blocks), label);
      stat(box, "Стаков", String(stacks), "по 64");
      stat(box, "Шалкеров", String(Math.ceil(stacks / 27)), "27 стаков");
      stat(box, "Сундуков", String(Math.ceil(stacks / 27)), "двойных — вдвое меньше");
      if ($("blMat").value === "raw") {
        stat(box, "Угля", String(Math.ceil(blocks / 8)), "1 уголь = 8 блоков");
        stat(box, "Булыжника", String(blocks), "до обжига");
      } else if ($("blMat").value === "planks") {
        stat(box, "Брёвен", String(Math.ceil(blocks / 4)), "1 бревно = 4 доски");
      }
      var out = $("blCmd");
      out.textContent = "";
      var pos2;
      if (mode === "wall") { pos2 = (w - 1) + "," + (h - 1) + "," + (t - 1); }
      else if (mode === "floor") { pos2 = (w - 1) + "," + (t - 1) + "," + (d - 1); }
      else { pos2 = (w - 1) + "," + (h - 1) + "," + (d - 1); }
      outBlock(out, "WorldEdit: от угла 0,0,0", "//pos1 0,0,0\n//pos2 " + pos2 + "\n//set " + mat.cmd);
      if (mode === "box") {
        outBlock(out, "WorldEdit: стены и пол коробки", "//pos1 0,0,0\n//pos2 " + pos2 + "\n//walls " + mat.cmd + "\n//pos1 0,0,0\n//pos2 " + (w - 1) + ",0," + (d - 1) + "\n//set " + mat.cmd);
      }
      if (blocks <= 32768) {
        var fill = "/fill 0 0 0 " + (mode === "wall" ? (w - 1) + " " + (h - 1) + " " + (t - 1) : mode === "floor" ? (w - 1) + " " + (t - 1) + " " + (d - 1) : pos2) + " " + mat.cmd;
        outBlock(out, "Ванильная /fill (до 32 768 блоков)", fill);
      } else {
        outBlock(out, "Ванильная /fill", "");
      }
    }
    ["blW", "blH", "blD", "blThick"].forEach(function (id) { $(id).addEventListener("input", render); });
    ["blMode", "blMat"].forEach(function (id) { $(id).addEventListener("change", render); });
    render();
  }

  /* ---------- 10 красители ---------- */

  var DYE_ROWS = [
    { name: "white", ru: "белый", hex: "#f9fffe", src: "костная мука, ландыш", mix: "—", use: "шерсть, стекло, кровать, флаг, бетон" },
    { name: "light_gray", ru: "светло-серый", hex: "#9d9d97", src: "серый + белый, василёк, ромашка, белый тюльпан", mix: "серый + белый", use: "камень, шерсть, свеча" },
    { name: "gray", ru: "серый", hex: "#474f52", src: "чёрный + белый", mix: "чёрный + белый", use: "шерсть, стекло, бетон" },
    { name: "black", ru: "чёрный", hex: "#1d1d21", src: "чернильный мешок, иссохшая роза", mix: "—", use: "шерсть, стекло, маяк" },
    { name: "brown", ru: "коричневый", hex: "#835432", src: "какао-бобы", mix: "—", use: "шерсть, кожа, терракота" },
    { name: "red", ru: "красный", hex: "#b02e26", src: "мак, красный тюльпан, розовый куст, свёкла", mix: "—", use: "шерсть, кровать, флаг" },
    { name: "orange", ru: "оранжевый", hex: "#f9801d", src: "красный + жёлтый, оранжевый тюльпан", mix: "красный + жёлтый", use: "шерсть, бетон, терракота" },
    { name: "yellow", ru: "жёлтый", hex: "#fed83d", src: "одуванчик, подсолнух", mix: "—", use: "шерсть, бетон, свеча" },
    { name: "lime", ru: "лаймовый", hex: "#80c71f", src: "зелёный + белый", mix: "зелёный + белый", use: "шерсть, бетон" },
    { name: "green", ru: "зелёный", hex: "#5e7c16", src: "обжиг кактуса", mix: "—", use: "шерсть, бетон" },
    { name: "cyan", ru: "бирюзовый", hex: "#169c9c", src: "синий + зелёный", mix: "синий + зелёный", use: "шерсть, бетон" },
    { name: "light_blue", ru: "голубой", hex: "#3ab3da", src: "синий + белый, синяя орхидея", mix: "синий + белый", use: "шерсть, бетон, свеча" },
    { name: "blue", ru: "синий", hex: "#3c44aa", src: "лазурит, василёк", mix: "—", use: "шерсть, бетон, флаг" },
    { name: "purple", ru: "фиолетовый", hex: "#8932b8", src: "красный + синий", mix: "красный + синий", use: "шерсть, свеча" },
    { name: "magenta", ru: "пурпурный", hex: "#c74ebd", src: "пурпурный + розовый, аллиум", mix: "фиолетовый + розовый", use: "шерсть, бетон" },
    { name: "pink", ru: "розовый", hex: "#f38baa", src: "красный + белый, пион, розовые лепестки", mix: "красный + белый", use: "шерсть, бетон, свеча" }
  ];

  var MIX = {
    "gray|white": "light_gray",
    "black|white": "gray",
    "red|yellow": "orange",
    "green|white": "lime",
    "blue|green": "cyan",
    "blue|white": "light_blue",
    "red|blue": "purple",
    "pink|purple": "magenta",
    "red|white": "pink"
  };

  function dyeByName(n) {
    for (var i = 0; i < DYE_ROWS.length; i++) { if (DYE_ROWS[i].name === n) { return DYE_ROWS[i]; } }
    return null;
  }

  function initDyes() {
    if (!$("dyA")) { return; }
    ["dyA", "dyB"].forEach(function (id) {
      var sel = $(id);
      DYE_ROWS.forEach(function (d) {
        var o = document.createElement("option");
        o.value = d.name;
        o.textContent = d.ru + " (" + d.name + ")";
        sel.appendChild(o);
      });
    });
    $("dyA").value = "red";
    $("dyB").value = "yellow";
    var tbl = $("dyTable");
    var table = document.createElement("table");
    table.innerHTML = "<thead><tr><th>Краситель</th><th>Откуда взять</th><th>Смешивание</th><th>Что красит</th></tr></thead>";
    var tb = document.createElement("tbody");
    DYE_ROWS.forEach(function (d) {
      var tr = document.createElement("tr");
      tr.innerHTML = '<td><span style="display:inline-block;width:11px;height:11px;border:1px solid #000;background:' + d.hex + ';margin-right:7px;vertical-align:middle"></span><b>' + d.ru + "</b><br><span class=\"mono\" style=\"font-size:11px;color:#8f938f\">" + d.name + "</span></td><td>" + d.src + "</td><td>" + d.mix + "</td><td>" + d.use + "</td>";
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    tbl.appendChild(table);

    function renderMix() {
      var a = $("dyA").value, b = $("dyB").value;
      var box = $("dyMix");
      box.textContent = "";
      if (a === b) {
        box.textContent = "два одинаковых не смешиваются";
        return;
      }
      var key = [a, b].sort().join("|");
      var res = MIX[key];
      if (!res) {
        box.textContent = "такой смеси нет";
        return;
      }
      var d = dyeByName(res);
      var sw = document.createElement("span");
      sw.style.cssText = "display:inline-block;width:14px;height:14px;border:1px solid #000;background:" + d.hex + ";margin-right:8px;vertical-align:middle";
      var t = document.createElement("span");
      t.textContent = d.ru;
      box.appendChild(sw);
      box.appendChild(t);
    }
    $("dyA").addEventListener("change", renderMix);
    $("dyB").addEventListener("change", renderMix);
    renderMix();
  }

  /* ---------- 05 зелья ---------- */

  var POTIONS = [
    { id: "strength", name: "Сила", ing: "огненный порошок", corrupt: null, base: "Огненный порошок" },
    { id: "swiftness", name: "Скорость", ing: "сахар", corrupt: "slowness" },
    { id: "leaping", name: "Прыгучесть", ing: "кроличья лапка", corrupt: "slowness" },
    { id: "healing", name: "Лечение", ing: "сверкающая дыня", corrupt: "harming", instant: true },
    { id: "harming", name: "Вред", ing: "сверкающая дыня", corrupt: null, instant: true, from: "healing" },
    { id: "poison", name: "Отравление", ing: "паучий глаз", corrupt: null },
    { id: "regeneration", name: "Регенерация", ing: "слеза гаста", corrupt: null },
    { id: "fire_resistance", name: "Огнестойкость", ing: "слизистый крем", corrupt: null },
    { id: "water_breathing", name: "Подводное дыхание", ing: "рыба-фугу", corrupt: null },
    { id: "night_vision", name: "Ночное зрение", ing: "золотая морковь", corrupt: "invisibility" },
    { id: "invisibility", name: "Невидимость", ing: "золотая морковь", corrupt: null, from: "night_vision" },
    { id: "slow_falling", name: "Медленное падение", ing: "мембрана фантома", corrupt: null },
    { id: "weakness", name: "Слабость", ing: "забродивший паучий глаз", corrupt: null, direct: true },
    { id: "turtle_master", name: "Мастерство черепахи", ing: "черепаший панцирь", corrupt: null },
    { id: "oozing", name: "Растекание", ing: "блок слизи", corrupt: null },
    { id: "infested", name: "Заражение", ing: "камень", corrupt: null },
    { id: "wind_charged", name: "Ветряной заряд", ing: "стержень вихря", corrupt: null },
    { id: "weaving", name: "Плетение", ing: "паутина", corrupt: null }
  ];

  function potionById(id) {
    for (var i = 0; i < POTIONS.length; i++) { if (POTIONS[i].id === id) { return POTIONS[i]; } }
    return null;
  }

  function initPotions() {
    if (!$("ptEffect")) { return; }
    POTIONS.forEach(function (p) {
      var o = document.createElement("option");
      o.value = p.id;
      o.textContent = p.name;
      $("ptEffect").appendChild(o);
    });
    $("ptEffect").value = "strength";

    function render() {
      var p = potionById($("ptEffect").value);
      var count = Math.max(1, int($("ptCount").value, 1));
      var lvl = $("ptLevel").value === "2";
      var ext = $("ptTime").value === "2";
      var form = $("ptForm").value;
      var fuel = $("ptFuel").value;
      if (!p) { return; }
      if (p.instant && ext) { ext = false; }
      var out = $("ptOut");
      out.textContent = "";

      var steps = [];
      var ingredients = [];
      if (p.direct) {
        steps.push("Стеклянная колба с водой + забродивший паучий глаз → зелье слабости");
        ingredients.push(["забродивший паучий глаз", count]);
      } else if (p.from) {
        var src = potionById(p.from);
        steps.push("Стеклянная колба с водой + адский нарост → мутное зелье");
        steps.push("Мутное зелье + " + src.ing + " → " + src.name);
        steps.push("Зелье «" + src.name + "» + забродивший паучий глаз → " + p.name);
        ingredients.push(["адский нарост", count], [src.ing, count], ["забродивший паучий глаз", count]);
      } else {
        steps.push("Стеклянная колба с водой + адский нарост → мутное зелье");
        steps.push("Мутное зелье + " + p.ing + " → зелье «" + p.name + "»");
        ingredients.push(["адский нарост", count], [p.ing, count]);
      }
      if (lvl && !p.instant) {
        steps.push("+ светящийся камень → уровень II");
        ingredients.push(["светящийся камень", count]);
      }
      if (ext) {
        steps.push("+ красная пыль → длительность ×2");
        ingredients.push(["красная пыль", count]);
      }
      if (form === "splash") {
        steps.push("+ порох → взрывное зелье");
        ingredients.push(["порох", count]);
      }
      if (form === "lingering") {
        steps.push("+ порох → взрывное, затем + дыхание дракона → туманное");
        ingredients.push(["порох", count], ["дыхание дракона", count]);
      }
      steps.push("Вылить в колбы: " + count + " " + plural(count, "порция", "порции", "порций"));

      var fuelName = fuel === "blaze" ? "огненный стержень" : fuel === "coal" ? "уголь" : "ведро лавы";
      var brews = count * (p.from ? 3 : 2) + (lvl && !p.instant ? count : 0) + (ext ? count : 0) + (form === "lingering" ? count * 2 : form === "splash" ? count : 0);
      var fuelUnits = fuel === "lava" ? Math.ceil(brews / 100) : Math.ceil(brews / 20);

      outBlock(out, "Порядок варки", steps.map(function (s, i) { return (i + 1) + ". " + s; }).join("\n"));
      outBlock(out, "Ингредиенты на " + count + " " + plural(count, "порцию", "порции", "порций"), ingredients.map(function (x) { return x[0] + " — " + x[1] + " шт."; }).join("\n"));
      outBlock(out, "Топливо", fuelName + " — " + fuelUnits + " шт.\nВарок: " + brews + " (1 топливо ≈ 20 варок" + (fuel === "lava" ? ", ведро лавы ≈ 100" : "") + ")");

      var box = $("ptOut").parentNode.querySelector("#ptStatsHost");
      var stats = $("ptOut");
      var holder = document.createElement("div");
      holder.className = "stat-row";
      stat(holder, "Эффект", p.name, lvl && !p.instant ? "уровень II" : "уровень I");
      stat(holder, "Форма", form === "drink" ? "питьё" : form === "splash" ? "взрывное" : "туманное");
      stat(holder, "Порций", String(count));
      stat(holder, "Варок", String(brews));
      out.insertBefore(holder, out.firstChild);
    }
    ["ptCount"].forEach(function (id) { $(id).addEventListener("input", render); });
    ["ptEffect", "ptLevel", "ptTime", "ptForm", "ptFuel"].forEach(function (id) { $(id).addEventListener("change", render); });
    render();
  }

  /* ---------- 15 /give ---------- */

  var ITEMS = ("wooden_sword stone_sword iron_sword golden_sword diamond_sword netherite_sword wooden_pickaxe stone_pickaxe iron_pickaxe golden_pickaxe diamond_pickaxe netherite_pickaxe " +
    "wooden_axe stone_axe iron_axe golden_axe diamond_axe netherite_axe wooden_shovel stone_shovel iron_shovel golden_shovel diamond_shovel netherite_shovel wooden_hoe stone_hoe iron_hoe golden_hoe diamond_hoe netherite_hoe " +
    "bow crossbow arrow spectral_arrow trident shield mace fishing_rod flint_and_steel shears brush carrot_on_a_stick warped_fungus_on_a_stick elytra " +
    "leather_helmet leather_chestplate leather_leggings leather_boots chainmail_helmet chainmail_chestplate chainmail_leggings chainmail_boots iron_helmet iron_chestplate iron_leggings iron_boots golden_helmet golden_chestplate golden_leggings golden_boots diamond_helmet diamond_chestplate diamond_leggings diamond_boots netherite_helmet netherite_chestplate netherite_leggings netherite_boots turtle_helmet " +
    "totem_of_undying clock compass recovery_compass spyglass ender_eye ender_pearl eye_of_ender slime_ball firework_rocket firework_star bucket water_bucket lava_bucket milk_bucket powder_snow_bucket axolotl_bucket " +
    "apple golden_apple enchanted_golden_apple bread cooked_beef cooked_porkchop cooked_chicken cooked_mutton cooked_salmon cooked_cod baked_potato carrot golden_carrot potato beetroot melon_slice sweet_berries glow_berries honey_bottle cake cookie pumpkin_pie mushroom_stew rabbit_stew suspicious_stew " +
    "diamond emerald iron_ingot gold_ingot netherite_ingot copper_ingot netherite_scrap amethyst_shard quartz lapis_lazuli redstone dust glowstone powder gunpowder blaze_powder blaze_rod ender_pearl shulker_shell nautilus_shell heart_of_the_sea echo_shard disc_fragment_5 phantom_membrane rabbit_foot rabbit_hide turtle_scute armadillo_scute breeze_rod heavy_core " +
    "stick coal charcoal torch lantern soul_lantern campfire soul_campfire end_rod sea_lantern glowstone shroomlight frogslight ochre_froglight verdant_froglight " +
    "oak_log oak_planks oak_slab oak_stairs oak_fence oak_fence_gate oak_door oak_trapdoor oak_sign barrel chest trapped_chest ender_chest shulker_box crafting_table furnace blast_furnace smoker anvil enchanting_table bookshelf lectern brewing_stand cauldron beacon conduit jukebox note_block target lodestone respawn_anchor " +
    "stone cobblestone stone_bricks deepslate_bricks bricks sandstone quartz_block prismarine dark_prismarine purpur_block nether_bricks blackstone basalt tuff calcite dripstone_block mud_bricks copper_block iron_block gold_block diamond_block emerald_block netherite_block lapis_block redstone_block coal_block hay_block " +
    "dirt grass_block sand gravel clay snow_block ice packed_ice blue_ice obsidian crying_obsidian magma_block soul_sand soul_soil netherrack end_stone sculk sculk_catalyst amethyst_block honey_block slime_block " +
    "glass glass_pane tinted_glass white_wool black_wool red_wool blue_wool green_wool yellow_wool orange_wool purple_wool pink_wool cyan_wool lime_wool gray_wool light_gray_wool brown_wool magenta_wool light_blue_wool " +
    "white_concrete white_terracotta white_stained_glass white_candle white_banner white_bed white_carpet white_shulker_box").split(/\s+/);

  var ENCHANTS = [
    ["sharpness", 5], ["smite", 5], ["bane_of_arthropods", 5], ["knockback", 2], ["fire_aspect", 2], ["looting", 3], ["sweeping_edge", 3],
    ["efficiency", 5], ["silk_touch", 1], ["fortune", 3], ["unbreaking", 3], ["mending", 1],
    ["protection", 4], ["fire_protection", 4], ["feather_falling", 4], ["blast_protection", 4], ["projectile_protection", 4], ["respiration", 3], ["aqua_affinity", 1], ["thorns", 3], ["depth_strider", 3], ["frost_walker", 2], ["soul_speed", 3], ["swift_sneak", 3],
    ["power", 5], ["punch", 2], ["flame", 1], ["infinity", 1], ["multishot", 1], ["quick_charge", 3], ["piercing", 4],
    ["loyalty", 3], ["impaling", 5], ["riptide", 3], ["channeling", 1], ["density", 5], ["breach", 4], ["wind_burst", 3],
    ["luck_of_the_sea", 3], ["lure", 3], ["binding_curse", 1], ["vanishing_curse", 1]
  ];

  function hexToInt(hex) {
    var h = String(hex || "").replace("#", "").trim();
    if (!/^[0-9a-fA-F]{6}$/.test(h)) { return null; }
    return parseInt(h, 16);
  }

  function jsonComponent(obj) {
    return "'" + JSON.stringify(obj).replace(/\\/g, "\\\\").replace(/'/g, "\\'") + "'";
  }

  function initGive() {
    if (!$("gvItem")) { return; }
    ITEMS.forEach(function (it) {
      var o = document.createElement("option");
      o.value = it;
      $("gvItems").appendChild(o);
    });
    COLORS.forEach(function (c) {
      var o = document.createElement("option");
      o.value = c.name;
      o.textContent = c.ru;
      $("gvColor").appendChild(o);
    });
    var none = document.createElement("option");
    none.value = "";
    none.textContent = "без цвета";
    $("gvColor").insertBefore(none, $("gvColor").firstChild);
    $("gvColor").value = "gold";

    var chips = $("gvEnchChips");
    ENCHANTS.slice(0, 14).forEach(function (e) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "chip";
      b.textContent = e[0] + ":" + Math.min(e[1], 3);
      b.addEventListener("click", function () {
        var ta = $("gvEnch");
        var v = ta.value.trim();
        ta.value = (v ? v.replace(/,\s*$/, "") + ", " : "") + e[0] + ":" + Math.min(e[1], 3);
        render();
      });
      chips.appendChild(b);
    });

    function render() {
      var item = ($("gvItem").value || "").trim().toLowerCase().replace(/\s+/g, "_");
      var count = Math.max(1, Math.min(64, int($("gvCount").value, 1)));
      var target = ($("gvTarget").value || "@p").trim();
      var name = $("gvName").value.trim();
      var color = $("gvColor").value;
      var lore = $("gvLore").value.split("\n").map(function (s) { return s.trim(); }).filter(Boolean);
      var enchRaw = $("gvEnch").value;
      var unbreak = $("gvUnbreak").checked;
      var out = $("gvOut");
      out.textContent = "";
      var bad = [];
      if (!/^[a-z0-9_]+$/.test(item)) { bad.push("id предмета: только латиница, цифры и подчёркивания"); }

      var comps = [];
      if (name) {
        var nm = { text: name, italic: false };
        if (color) { nm.color = color; }
        comps.push("custom_name=" + jsonComponent(nm));
      }
      if (lore.length) {
        comps.push("lore=[" + lore.map(function (l) {
          return jsonComponent({ text: l, italic: false, color: "gray" });
        }).join(",") + "]");
      }
      var ench = [];
      enchRaw.split(",").forEach(function (part) {
        var p = part.trim();
        if (!p) { return; }
        var m = p.split(":");
        var id = (m[0] || "").trim().toLowerCase().replace(/^minecraft:/, "").replace(/\s+/g, "_");
        var lv = Math.max(1, Math.min(255, int(m[1], 1)));
        if (!/^[a-z0-9_]+$/.test(id)) { bad.push("зачарование «" + p + "»"); return; }
        ench.push('"minecraft:' + id + '":' + lv);
      });
      if (ench.length) { comps.push("enchantments={levels:{" + ench.join(",") + "}}"); }
      if (unbreak) { comps.push("unbreakable={}"); }
      if (item.indexOf("leather_") === 0) {
        var rgb = hexToInt($("gvLeather").value);
        if (rgb !== null) { comps.push("dyed_color=" + rgb); }
      }

      var cmd = "/give " + target + " " + item;
      if (comps.length) { cmd += "[" + comps.join(",") + "]"; }
      cmd += " " + count;

      outBlock(out, "Команда /give", cmd);
      outBlock(out, "SNBT компонентов (только блок в скобках)", comps.length ? "[" + comps.join(",") + "]" : "");

      if (bad.length) {
        var err = document.createElement("p");
        err.className = "err-line";
        err.textContent = "Проверьте: " + bad.join("; ") + ".";
        out.appendChild(err);
      }

      var tbl = $("gvTable");
      tbl.textContent = "";
      var table = document.createElement("table");
      table.innerHTML = "<thead><tr><th>Часть</th><th>Что задаёт</th></tr></thead>";
      var tb = document.createElement("tbody");
      [
        ["custom_name", name ? "название в подсказке" : "не задано"],
        ["lore", lore.length ? lore.length + " " + plural(lore.length, "строка", "строки", "строк") + " описания" : "не задано"],
        ["enchantments", ench.length ? ench.length + " " + plural(ench.length, "зачарование", "зачарования", "зачарований") : "не задано"],
        ["unbreakable", unbreak ? "предмет не теряет прочность" : "не задано"],
        ["dyed_color", item.indexOf("leather_") === 0 ? "цвет кожаной брони" : "только для кожаной брони"]
      ].forEach(function (row) {
        var tr = document.createElement("tr");
        tr.innerHTML = "<td><b>" + row[0] + "</b></td><td>" + row[1] + "</td>";
        tb.appendChild(tr);
      });
      table.appendChild(tb);
      tbl.appendChild(table);
    }
    ["gvItem", "gvCount", "gvTarget", "gvName", "gvLore", "gvEnch", "gvLeather"].forEach(function (id) {
      if ($(id)) { $(id).addEventListener("input", render); }
    });
    ["gvColor"].forEach(function (id) { $(id).addEventListener("change", render); });
    $("gvUnbreak").addEventListener("change", render);
    render();
  }

  /* ---------- запуск ---------- */

  function init() {
    initColors();
    initNether();
    initChunks();
    initXp();
    initAnvil();
    initStronghold();
    initBlocks();
    initDyes();
    initPotions();
    initGive();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
