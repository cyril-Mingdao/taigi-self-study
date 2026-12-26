/*! 練出台語好工夫 core.js — 臺羅拆音、變調、出題核心 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
(function (root) {
  'use strict';
  var MARK = { '\u0301': 2, '\u0300': 3, '\u0302': 5, '\u030c': 6, '\u0304': 7, '\u030d': 8, '\u030b': 9 };
  var N2M = { 2: '\u0301', 3: '\u0300', 5: '\u0302', 6: '\u030c', 7: '\u0304', 8: '\u030d', 9: '\u030b' };
  var TONE = { // 名稱、五度音高、口訣字（教育部單字錄音編號）
    1: ['高平', [5, 5], '獅', 'sai', 9721], 2: ['高降', [5, 2], '虎', 'hóo', 4482], 3: ['低降', [2, 1], '豹', 'pà', 6669],
    4: ['中促', [3, 2], '鱉', 'pih', 13254], 5: ['低升', [2, 4], '猴', 'kâu', 8571], 7: ['中平', [3, 3], '象', 'tshiūnn', 9033],
    8: ['高促', [5, 4], '鹿', 'lo̍k', 8086], 9: ['高升', [3, 5], '', '', 0]
  };
  var INI = ['tsh', 'ts', 'ph', 'th', 'kh', 'ng', 'p', 'b', 'm', 't', 'n', 'l', 'k', 'g', 'h', 's', 'j'];

  function strip(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /* 一個音節 → 聲母／韻母（韻母保留調符）／本調 */
  var parC = {}, accC = {}; // 同樣的音節、詞算過就記住，開頁快很多
  function parse(s) { var c = parC[s] || (parC[s] = parse0(s)); return { s: c.s, base: c.base, ini: c.ini, fin: c.fin, finBare: c.finBare, tone: c.tone }; }
  function parse0(s) {
    s = String(s).normalize('NFC');
    var d = s.normalize('NFD').toLowerCase(), base = strip(s), t = 0, i;
    for (i = 0; i < d.length; i++) if (MARK[d[i]]) t = MARK[d[i]];
    if (!t) t = /[ptkh]$/.test(base) ? 4 : 1;
    var ini = '';
    if (base !== 'm' && base !== 'ng') for (i = 0; i < INI.length; i++) if (base.indexOf(INI[i]) === 0 && base.length > INI[i].length) { ini = INI[i]; break; }
    // 聲母字母上不會有調符；從分解式切掉同數量的字母，剩下就是帶調符的韻母
    var fin = d.slice(ini.length).normalize('NFC');
    return { s: s, base: base, ini: ini, fin: fin, finBare: base.slice(ini.length), tone: t };
  }
  /* 臺羅詞 → 音節陣列；-- 之後為輕聲 */
  function sylls(tl) {
    var out = [];
    String(tl).split(/\s+/).forEach(function (w) {
      var light = false;
      w.split(/(--?)/).forEach(function (x) {
        if (x === '--') light = true;
        else if (x && x !== '-') { x = x.replace(/[^A-Za-z\u0300-\u036f\u00c0-\u024f\u1e00-\u1eff]/g, ''); if (x) { var p = parse(x); p.light = light; out.push(p); } }
      });
    });
    return out;
  }
  function chain(p) {
    var h = /h$/.test(p.base);
    switch (p.tone) {
      case 1: return 7; case 2: return 1; case 3: return 2; case 5: return 7; case 7: return 3;
      case 4: return h ? 2 : 8; case 8: return h ? 3 : 4;
    }
    return p.tone;
  }
  /* 一般變調。han 用來判斷「仔」前變調與三疊字；回傳 {list:[{…,to,why}], sure} */
  var SUBJ = '手心喙腹頭目耳面跤地天日月風雨身氣命膽骨血皮鼻舌胃肝火水人';
  function sandhi(tl, han, pos) {
    var L = sylls(tl), H = Array.from(String(han || '')).filter(function (c) { return !/[\s，。！？、]/.test(c); });
    var li = L.findIndex(function (x) { return x.light; });
    var aligned = H.length === L.length;
    var aaa = aligned && L.length === 3 && H[0] === H[1] && H[1] === H[2];
    L.forEach(function (p, i) {
      if (p.light) { p.to = 0; p.why = '輕聲'; }
      else if (li >= 0 && i === li - 1) { p.to = p.tone; p.why = '輕聲前不變'; }
      else if (i === L.length - 1) { p.to = p.tone; p.why = '詞尾不變'; }
      else if (aligned && H[i + 1] === '仔' && L[i + 1].base === 'a') { p.to = '234'.indexOf(p.tone) >= 0 ? 1 : '1578'.indexOf(p.tone) >= 0 ? 7 : p.tone; p.why = '仔前變調'; }
      else { p.to = chain(p); p.why = p.tone === p.to ? '不變' : '變調'; }
    });
    // 保守判斷：四音節以上（斷點不定）、外來詞、三疊字、可能是主謂式（地動、心酸）的詞，只說「以錄音為準」
    var one = L.length === 1;
    var sure = one || (aligned && L.length <= 3 && !/\s/.test(tl) && !aaa && li < 0 && L.every(function (p) { return p.tone !== 9 && p.tone !== 6; }) &&
      !(SUBJ.indexOf(H[0]) >= 0 && H[1] !== '仔' && pos !== 'ok'));
    return { list: L, sure: sure };
  }

  function markPos(x) {
    var s = x.toLowerCase(), i, a = ['a', 'oo', 'e', 'o'];
    for (var k = 0; k < a.length; k++) if ((i = s.indexOf(a[k])) >= 0) return i;
    if ((i = s.indexOf('iu')) >= 0 || (i = s.indexOf('ui')) >= 0) return i + 1;
    a = ['i', 'u', 'ng', 'm', 'n'];
    for (k = 0; k < a.length; k++) if ((i = s.indexOf(a[k])) >= 0) return i;
    return -1;
  }
  function setTone(base, t) { if (!N2M[t]) return base; var p = markPos(base); return (base.slice(0, p + 1) + N2M[t] + base.slice(p + 1)).normalize('NFC'); }
  function num2mark(str) {
    if (!/[1-9]/.test(str)) return str.normalize('NFC');
    return str.replace(/([A-Za-z]+)([1-9])/g, function (all, x, d) { if (!N2M[d]) return x; return markPos(x) < 0 ? all : setTone(x, d); }).normalize('NFC');
  }
  function norm(s) { return num2mark(String(s)).normalize('NFC').toLowerCase().replace(/[\s\-‑–.,]/g, ''); }
  /* 腔口寬鬆比對：只有腔口差別的兩個音，不可同時當選項 */
  function accent(s) { return accC[s] || (accC[s] = accent0(s)); }
  function accent0(s) { return norm(s).normalize('NFD').replace(/j/g, 'l').replace(/u([\u0300-\u036f]?)e/g, '$1e').replace(/i([\u0300-\u036f]?)o([\u0300-\u036f]?)nn/g, 'i$1$2unn').replace(/e([\u0300-\u036f]?)nn/g, 'i$1nn').normalize('NFC'); }
  function lev(a, b) {
    var p = [], i, j, c, q;
    for (j = 0; j <= b.length; j++) p[j] = j;
    for (i = 1; i <= a.length; i++) { q = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { c = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = c; } }
    return p[b.length];
  }
  var bagC = {};
  function bag(a) { return bagC[a] || (bagC[a] = new Set(Array.from(a).filter(function (c) { return /[\u3400-\u9fff\ud840-\udfff]/.test(c) && '的地得、一不'.indexOf(c) < 0; }))); }
  function overlap(a, b) { // 共用漢字比例（以短的為準）
    var A = bag(a), B = bag(b), n = 0; if (A.size > B.size) { var t = A; A = B; B = t; }
    A.forEach(function (c) { if (B.has(c)) n++; });
    return n / Math.max(1, A.size);
  }

  var TYPES = {
    hear: '聽音選詞', mean: '看詞選意思', pick: '看意思選詞', read: '選臺羅', type: '拼臺羅', cloze: '例句填空',
    order: '聽句重組', listen: '聽句選意思', zsnd: '聽拼音', zfill: '補拼音', tone: '聽聲調', ini: '聽聲母', fin: '聽韻母', sandhi: '變調', rule: '台語規則', prov: '俗諺', vread: '新聞讀音', vmean: '新聞詞義', vnew: '新詞讀音', vcloze: '聽音補標題', vhear: '聽標題找詞', vfind: '看解說找詞', vchar: '看讀音選字', vmulti: '一字多音', vtone: '字的聲調'
  };
  var IG = [['p', 'ph', 'b', 'm'], ['t', 'th', 'l', 'n'], ['k', 'kh', 'g', 'ng'], ['ts', 'tsh', 's', 'j']];
  var FG = [['an', 'ang', 'am', 'ann'], ['in', 'ing', 'im', 'inn'], ['at', 'ak', 'ap', 'ah'], ['it', 'ik', 'ip', 'ih'], ['ian', 'iang', 'iam', 'iann'],
    ['iat', 'iak', 'iap', 'iah'], ['o', 'oo', 'ong', 'au'], ['ue', 'ui', 'uai', 'ua'], ['ai', 'ainn', 'au', 'iau'], ['iu', 'iunn', 'io', 'iau'],
    ['ok', 'oh', 'iok', 'ioh'], ['ua', 'uann', 'uan', 'uah'], ['e', 'enn', 'eh', 'ai']];

  function Engine(T, rnd, TV) {
    rnd = rnd || Math.random;
    var W = T.W.map(function (w) { return { id: w[0], h: w[1], t: w[2], a: w[3], pos: w[4], d: w[5], s: w[6], th: w[7], alt: w[8], n: sylls(w[2]).length, ac: accent(w[2]), aa: w[8].map(accent), b: strip(w[2]).replace(/[^a-z]/g, ''), light: /--/.test(w[2]) }; });
    var S = T.S.map(function (s, i) {
      return { i: i, id: 's' + String(s[2]).split('/')[1], g: s[0], z: s[1], a: 'leku/' + s[2], han: s[0].map(function (g) { return g[0]; }).join(''), tiles: s[0].filter(function (g) { return g[1]; }) };
    });
    var P = T.P.map(function (p) { return { id: p[0], g: p[1], a: p[2], d: p[3], han: p[1].map(function (g) { return g[0]; }).join('') }; });
    var SYL = {}; T.W.forEach(function (w) { sylls(w[2]).forEach(function (p) { SYL[p.base] = 1; }); }); // 辭典出現過的音節，用來擋標題誤植
    var U = [], byId = {}, byHan = {}, single = {};
    Object.keys(T.U).forEach(function (b) { Object.keys(T.U[b]).forEach(function (t) { var u = T.U[b][t], p = parse(u[1]); U.push({ id: u[2], h: u[0], t: u[1], a: u[2], b: b, tone: +t, ini: p.ini, fin: p.finBare, sib: Object.keys(T.U[b]).length }); }); });
    W.forEach(function (w) { byId[w.id] = w; (byHan[w.h] = byHan[w.h] || []).push(w); });
    U.forEach(function (u) { single[u.h + '|' + u.t] = u.a; });
    W.forEach(function (w) { if (w.n === 1) single[w.h + '|' + w.t] = w.a; });
    var syn = T.syn || {};
    function isSyn(a, b) { return a === b || (syn[a] || []).indexOf(b) >= 0 || (syn[b] || []).indexOf(a) >= 0; }
    function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    function plain(w) { return w.d && overlap(w.h, w.d) < 0.5 && !/^(數字|數目|數詞|顏色名|姓氏|姓|地名|人名|單位|量詞|計算.*單位)。?$/.test(w.d) && !/(站名|地名|行政區|縣市|語尾助詞|後綴|前綴|語氣助詞)/.test(w.d); } // 字面就看得出意思的詞，不考意思
    function cloz(w) { for (var i = 0; i < w.s.length; i++) { var s = S[w.s[i]]; var n = s.g.filter(function (g) { return g[0] === w.h; }).length; if (n === 1 && s.z.length <= 44 && s.tiles.length >= 3 && s.han.split(w.h).length === 2) return s; } return null; }
    var sand = (T.sandhi || []).map(function (h) { return (byHan[h] || []).filter(function (w) { return w.n > 1 && !w.light; })[0]; }).filter(Boolean);
    var fgOf = {}; FG.forEach(function (g) { g.forEach(function (f) { if (!fgOf[f]) fgOf[f] = g; }); });
    var igOf = {}; IG.forEach(function (g) { g.forEach(function (f) { igOf[f] = g; }); });
    var pool = {
      hear: W.filter(function (w) { return !w.light; }), mean: W.filter(plain), pick: W.filter(plain),
      read: W.filter(function (w) { return !w.light && /^[^\s]+$/.test(w.t); }), type: W.filter(function (w) { return !w.light && w.n <= 4; }),
      cloze: W.filter(function (w) { return cloz(w); }),
      order: S.filter(function (s) { return s.tiles.length >= 3 && s.tiles.length <= 7 && s.z.length <= 44; }),
      listen: S.filter(function (s) { return s.tiles.length >= 3 && s.z.length <= 44; }), // 再長的句子手機一屏放不下，只放在例句頁
     
      tone: U.filter(function (u) { return u.sib > 1; }), ini: U.filter(function (u) { return igOf[u.ini]; }),
      fin: U.filter(function (u) { return fgOf[u.fin]; }), sandhi: sand, prov: P.filter(function (p) { return p.d.length <= 52; })
    };
    /* 從零課程：詹老師自錄的聲母韻母，與講義 96 個例詞 */
    var Zd = T.Z, zc = []; pool.zsnd = []; pool.zfill = [];
    if (Zd) {
      Zd.L.forEach(function (l) { l.s.forEach(function (c) { c.forEach(function (x) {
        var k = x[1] === 'i' ? 'initial' : 'final', o = { id: k + '/' + x[0], s: x[0], k: k, h: x[2], t: x[3], z: x[4], img: x[5], a: x[6] || 'tl:' + x[3], hint: (x[1] === 'i' ? Zd.I : Zd.F)[x[0]] };
        zc.push(o); if (!pool.zsnd.some(function (y) { return y.id === o.id; })) pool.zsnd.push(o);
        var sy = o.t.split(/([\s-]+)/), at = -1; sy.forEach(function (y, i) { var p = i % 2 ? null : parse(y); if (at < 0 && p && (k === 'initial' ? p.ini : p.finBare) === o.s) at = i; });
        if (at < 0 || x[6]) return; var p = parse(sy[at]), b = sy.slice(); b[at] = k === 'initial' ? '＿' + p.fin : p.ini + '＿'; pool.zfill.push({ id: x[5], s: o.s, k: k, h: o.h, t: o.t, z: o.z, a: o.a, hint: o.hint, bl: b.join(''), img: o.img });
      }); }); });
    }
    /* 補拼音的錯誤選項：只差腔口的不放，避免兩個都對 */
    var TWIN = ['ueh uih eh', 'ue e ui', 'inn enn', 'i u ui', 'uinn uainn inn ng', 'j l', 'un in', 'iunn ionn', 'iong iang', 'oh ooh', 'ing in'].map(function (x) { return x.split(' '); });
    function twin(a, b) { return TWIN.some(function (g) { return g.indexOf(a) >= 0 && g.indexOf(b) >= 0; }); }
    /* 影片：作答後才嵌入；題目用標題裡的詞，讀音以辭典唯一讀音或標題自附的臺羅為準 */
    var V = [], vById = {}, vOf = {}, vHT = {};
    pool.vread = []; pool.vmean = []; pool.vnew = []; pool.vcloze = []; pool.vhear = []; pool.vfind = []; pool.vchar = []; pool.vmulti = []; pool.vtone = [];
    function same(a, b) { return [a.t].concat(a.alt).map(accent).some(function (x) { return [b.t].concat(b.alt).map(accent).indexOf(x) >= 0; }); }
    function clean(h, t) { var L = sylls(t), nH = Array.from(h).length; return nH && L.length === nH && !/[\s,.()]|--/.test(t) && L.every(function (p) { return SYL[p.base]; }); }
    if (TV) {
      V = TV.V.map(function (v) { return { id: v[0], k: v[1], h: v[2], t: v[3], s: v[4], w: v[5], tall: v[6], dr: v[7] || [], f: v[1] === 'fb' ? v[0] : v[8] || '', g: TV.N[v[0]] }; });
      V.forEach(function (v) {
        vById[v.id] = v; v.w.forEach(function (i) { (vOf[i] = vOf[i] || []).push(v); });
        if (v.k === 'yz' && v.t) v.t.split(' / ').forEach(function (t) { vHT[v.h.slice(1, -1) + '|' + t.toLowerCase()] = v; });
      });
      function ord(v) { return !TV.S[v.k][3] ? 0 : v.f ? 1 : 2; }
      function fin() { Object.keys(vOf).forEach(function (i) { vOf[i].sort(function (a, b) { return ord(a) - ord(b); }); }); } // 能嵌入的排前面
      V.forEach(function (v) { (v.g || []).forEach(function (g, i) {
        if (g.length < 3) return; if (v.w.indexOf(g[2]) < 0) (vOf[g[2]] = vOf[g[2]] || []).push(v);
        var w = byId[g[2]]; if (!w) return; var x = { id: v.id + '_' + i, w: w, v: v, at: i }; pool.vread.push(x); if (plain(w)) pool.vmean.push(x);
        if (v.h.split(w.h).length !== 2) return; pool.vcloze.push(x);
        // 選項全部取自同一則標題：讀音、意思都要分得開才出題
        var o = v.g.map(function (z) { return z.length > 2 && byId[z[2]]; }).filter(function (z, k, a) { return z && z.id !== w.id && a.indexOf(z) === k; });
        x.o = o.filter(function (z) { return !same(z, w); }); if (x.o.length >= 2) pool.vhear.push(x);
        var m = o.filter(function (z) { return !isSyn(z.h, w.h) && z.d && overlap(z.d, w.d || '') < 0.3; }); if (plain(w) && m.length >= 2) pool.vfind.push({ id: x.id, w: w, v: v, at: i, o: m });
      }); });
      V.forEach(function (v) {
        var h = v.h.replace(/^「|」$/g, ''), R = v.t ? v.t.split(' / ') : []; if (v.g || !/^[\u3400-\u9fff\ud840-\udfff]+$/.test(h) || Array.from(h).length > 6) return;
        if (!R.length && v.dr.length === 1) R = v.dr; R = R.filter(function (t, i) { return R.indexOf(t) === i; }); if (!R.length || !R.every(function (t) { return clean(h, t); })) return;
        var all = R.concat(v.dr), x = { id: v.id, h: h, t: R[0], R: R, alt: all.slice(1), v: v, n: Array.from(h).length, w: v.w.map(function (i) { return byId[i]; }).filter(Boolean)[0] };
        if (!x.w) pool.vnew.push(x); pool.vchar.push(x); if (R.length > 1 && R.length < 5) pool.vmulti.push(x);
        if (x.n === 1 && R.length === 1 && v.dr.every(function (t) { return parse(t).tone === parse(R[0]).tone; }) && (/[ptkh]$/.test(parse(R[0]).base) ? [4, 8] : [1, 2, 3, 5, 7]).indexOf(parse(R[0]).tone) >= 0) pool.vtone.push(x);
      });
      fin();
    }
    var byN = {}; pool.hear.forEach(function (w) { (byN[w.n] = byN[w.n] || []).push(w); });
    var idx = {}; Object.keys(pool).forEach(function (k) { idx[k] = {}; pool[k].forEach(function (x) { idx[k][x.id] = x; }); });

    function best(list, score, n, bad) { // 取最像的一批再抽，避免每次都同三個
      var a = list.map(function (x) { return [score(x) + rnd() * 0.6, x]; }), o = [];
      a.sort(function (x, y) { return x[0] - y[0]; });
      for (var i = 0; i < a.length && o.length < n * 3; i++) if (!bad(a[i][1])) o.push(a[i][1]);
      return shuffle(o);
    }
    function uniq(list, key, taken, n) { var o = []; taken = taken.slice(); list.some(function (x) { var k = key(x); if (taken.indexOf(k) < 0) { taken.push(k); o.push(x); } return o.length >= n; }); return o; }
    function finish(q, right, wrong) { var o = shuffle([right].concat(wrong)); q.opts = o; q.ans = o.indexOf(right); return q; }
    function hj(w) { return { h: w.h, t: w.t }; }

    /* 改一個地方的假臺羅：聲調、送氣、韻尾；凡是辭典列過的讀音（含腔口）都不可當錯誤選項 */
    function fakes(w) {
      var ok = [w.t].concat(w.alt).map(accent), L = sylls(w.t), out = [];
      var SW = { p: 'ph', ph: 'p', t: 'th', th: 't', k: 'kh', kh: 'k', ts: 'tsh', tsh: 'ts', b: 'p', g: 'k' };
      L.forEach(function (p, i) {
        function put(base, t) {
          var parts = w.t.split('-'); if (parts.length !== L.length) return;
          var x = setTone(base, t); if (/^[A-Z]/.test(parts[i])) x = x[0].toUpperCase() + x.slice(1);
          parts[i] = x; var r = parts.join('-'); if (ok.indexOf(accent(r)) < 0 && out.indexOf(r) < 0) out.push(r);
        }
        var ent = /[ptkh]$/.test(p.base);
        (ent ? [4, 8] : [1, 2, 3, 5, 7]).forEach(function (t) { if (t !== p.tone) put(p.base, t); });
        if (SW[p.ini]) put(SW[p.ini] + p.finBare, p.tone);
        if (ent) ['p', 't', 'k', 'h'].forEach(function (z) { if (z !== p.base.slice(-1) && L.length < 3) put(p.base.slice(0, -1) + z, p.tone); });
        if (/(an|in)$/.test(p.finBare)) put(p.ini + p.finBare.replace(/an$/, 'ang').replace(/in$/, 'ing'), p.tone);
        else if (/(ang|ing)$/.test(p.finBare)) put(p.ini + p.finBare.replace(/ng$/, 'n'), p.tone);
      });
      return shuffle(out);
    }

    function near(k, s, tw) { // 三個最容易和 s 混淆的聲母或韻母
      var cls = function (s) { return /nn$/.test(s) ? 1 : /[ptkh]$/.test(s) ? 2 : /[mn]$|ng$/.test(s) ? 3 : 0; }, same0 = function (y) { return (k === 'initial' ? (igOf[y.s] || []).indexOf(s) >= 0 || s === 'h' && /^(k|kh|g)$/.test(y.s) : cls(y.s) === cls(s)) ? 0 : 3; };
      return uniq(best(pool.zsnd.filter(function (y) { return y.k === k; }), function (y) { return same0(y) + lev(s, y.s); }, 4, function (y) { return y.s === s || tw && twin(s, y.s); }), function (y) { return y.s; }, [s], 3).map(function (y) { return y.s; });
    }
    function make(type, x) {
      var q = { type: type, key: type + ':' + x.id }, o;
      switch (type) {
        case 'hear':
          q.w = x; q.audio = x.a; q.ask = '聽到哪一個詞？';
          o = uniq(best(byN[x.n], function (y) { return lev(x.b, y.b); }, 4, function (y) { return y.n !== x.n || y.id === x.id || y.h === x.h || y.ac === x.ac || y.aa.indexOf(x.ac) >= 0 || x.aa.indexOf(y.ac) >= 0; }), function (y) { return y.h; }, [x.h], 3);
          return finish(q, hj(x), o.map(hj));
        case 'mean': case 'pick':
          q.w = x; q.ask = type === 'mean' ? '這個詞是什麼意思？' : '哪一個詞是這個意思？';
          o = best(pool.mean, function (y) { return (y.pos === x.pos ? 0 : 2) + (y.th === x.th ? 0 : 1) + Math.abs(y.d.length - x.d.length) / 12 + (type === 'pick' ? Math.abs(y.h.length - x.h.length) / 2 : 0); }, 40,
            function (y) { return y.id === x.id || isSyn(x.h, y.h) || overlap(x.d, y.d) >= 0.34; }).slice(0, 60);
          if (type === 'mean') o = o.filter(function (y) { return y.d !== x.d; });
          o = uniq(o, function (y) { return type === 'mean' ? y.d : y.h; }, [type === 'mean' ? x.d : x.h], 3);
          if (type === 'mean') { q.head = hj(x); return finish(q, { z: x.d }, o.map(function (y) { return { z: y.d }; })); }
          q.zh = x.d; return finish(q, hj(x), o.map(hj));
        case 'read':
          q.w = x; q.head = { h: x.h, t: '' }; q.zh = x.d; q.ask = '哪一個臺羅寫對了？'; return finish(q, { t: x.t }, fakes(x).slice(0, 3).map(function (r) { return { t: r }; }));
        case 'type':
          q.w = x; q.head = { h: x.h, t: '' }; q.zh = x.d; q.ask = '聽發音，拼出臺羅'; q.audio = x.a; q.input = true; q.accept = [x.t].concat(x.alt).map(norm); q.answer = x.t; return q;
        case 'cloze':
          var s = cloz(x); q.w = x; q.s = s; q.blank = x.h; q.zh = s.z; q.ask = '空格要填哪一個詞？';
          o = best(W, function (y) { return (y.pos === x.pos ? 0 : 2) + Math.abs(y.h.length - x.h.length) + (y.th === x.th ? 0 : 0.5); }, 8,
            function (y) { return y.id === x.id || y.light !== x.light || isSyn(x.h, y.h) || s.han.indexOf(y.h) >= 0 || (x.d && y.d && overlap(x.d, y.d) >= 0.3) || (y.d && overlap(s.z, y.d) >= 0.5) || (!y.d && s.z.indexOf(y.h) >= 0); });
          return finish(q, hj(x), uniq(o, function (y) { return y.h; }, [x.h], 3).map(hj));
        case 'order':
          q.s = x; q.zh = x.z; q.audio = x.a; q.ask = '聽一句，照順序排好'; q.answer = x.tiles.map(function (g) { return g[0]; }).join('');
          q.tiles = shuffle(x.tiles); if (q.tiles.map(function (g) { return g[0]; }).join('') === q.answer) q.tiles.reverse(); return q;
        case 'listen':
          q.s = x; q.audio = x.a; q.ask = '這句話是什麼意思？';
          o = best(pool.listen, function (y) { return Math.abs(y.z.length - x.z.length) / 3 - overlap(x.z, y.z) * 4; }, 5, function (y) { return y.i === x.i || y.z === x.z || overlap(x.z, y.z) > 0.7; });
          return finish(q, { z: x.z }, uniq(o, function (y) { return y.z; }, [x.z], 3).map(function (y) { return { z: y.z }; }));
        case 'tone':
          q.u = x; q.audio = x.a; q.ask = '聽到第幾調？'; q.opts = (/[ptkh]$/.test(x.b) ? [4, 8] : [1, 2, 3, 5, 7]).map(function (t) { return { tone: t, f: x.b }; }); q.ans = q.opts.findIndex(function (z) { return z.tone === x.tone; }); return q;
        case 'ini': case 'fin':
          q.u = x; q.audio = x.a; var k = type === 'ini' ? x.ini : x.fin, g = (type === 'ini' ? igOf : fgOf)[k];
          q.ask = type === 'ini' ? '聽到哪一個聲母？' : '聽到哪一個韻母？'; q.opts = g.map(function (z) { return { t: z }; }); q.ans = g.indexOf(k); return q;
        case 'zsnd': case 'zfill':
          q.z = x; q.audio = type === 'zsnd' ? 'my:' + x.id : x.a; q.ask = type === 'zsnd' ? '老師唸的是哪一個' + (x.k === 'initial' ? '聲母？' : '韻母？') : '聽發音，補上缺的' + (x.k === 'initial' ? '聲母' : '韻母');
          if (type === 'zfill') q.head = { h: x.h, t: x.bl };
          o = near(x.k, x.s, type === 'zfill');
          return finish(q, { t: x.s }, o.map(function (t) { return { t: t }; }));
        case 'rule':
          q.r = x; q.ask = '台語規則 ' + (x.i + 1); q.zh = x.q[0]; q.after = x.q[5]; return finish(q, { z: x.q[1] }, x.q.slice(2, 5).map(function (z) { return { z: z }; }));
        case 'sandhi':
          var sd = sandhi(x.t, x.h, 'ok'), p = sd.list[0], h0 = Array.from(x.h)[0]; q.w = x; q.sd = sd; q.head = hj(x); q.audio = x.a; q.audio0 = single[h0 + '|' + p.s];
          q.ask = '「' + h0 + '」本調第 ' + p.tone + ' 調，在這個詞裡唸第幾調？'; q.zh = '';
          var c = [p.to]; if (p.tone !== p.to) c.push(p.tone); shuffle(/[ptkh]$/.test(p.base) ? [4, 8, 2, 3] : [1, 2, 3, 7, 5]).forEach(function (t) { if (c.length < 4 && c.indexOf(t) < 0) c.push(t); });
          c.sort(); q.opts = c.map(function (t) { return { tone: t, f: p.finBare }; }); q.ans = c.indexOf(p.to); return q;
        case 'vread': case 'vmean':
          q = make(type === 'vread' ? 'read' : 'mean', x.w); q.type = type; q.key = type + ':' + x.id; q.v = x.v; q.at = x.at; q.head = null; q.zh = '';
          q.ask = type === 'vread' ? '新聞標題裡，黃底的詞怎麼唸？' : '新聞標題裡，黃底的詞是什麼意思？'; return q;
        case 'vcloze': case 'vhear': case 'vfind':
          q.w = x.w; q.v = x.v; q.at = x.at; q.bl = type === 'vcloze'; q.plain = !q.bl; if (type !== 'vfind') q.audio = x.w.a; else q.zh = x.w.d;
          q.ask = { vcloze: '聽聲音，標題的空格是哪一個詞？', vhear: '聽到標題裡的哪一個詞？', vfind: '標題裡哪一個詞是這個意思？' }[type];
          o = type === 'vcloze' ? uniq(best(byN[x.w.n], function (y) { return lev(x.w.b, y.b); }, 4, function (y) { return y.h === x.w.h || same(y, x.w); }), function (y) { return y.h; }, [x.w.h], 3) : uniq(shuffle(x.o), function (y) { return y.h; }, [x.w.h], 3);
          return finish(q, { h: x.w.h, t: '' }, o.map(function (y) { return { h: y.h, t: '' }; }));
        case 'vchar':
          q.v = x.v; q.nw = x; q.w = x.w; q.tlq = x.t; q.ask = '這個讀音是哪一個' + (x.n > 1 ? '詞？' : '字？'); var xa = [x.t].concat(x.alt).map(accent), xb = strip(x.t).replace(/[^a-z]/g, '');
          o = uniq(best(byN[x.n], function (y) { return lev(xb, y.b); }, 4, function (y) { return y.h === x.h || [y.t].concat(y.alt).some(function (t) { return xa.indexOf(accent(t)) >= 0; }); }), function (y) { return y.h; }, [x.h], 3);
          return finish(q, { h: x.h, t: '' }, o.map(function (y) { return { h: y.h, t: '' }; }));
        case 'vmulti':
          q.v = x.v; q.nw = x; q.w = x.w; q.head = { h: x.h, t: '' }; q.ask = '哪一組讀音全部都對？'; var fk = fakes(x), S0 = [];
          for (var fi = 0; fi < fk.length && S0.length < 3; fi++) { var c0 = x.R.slice(); c0[fi % c0.length] = fk[fi]; S0.push(c0.join('、')); }
          return finish(q, { t: x.R.join('、') }, S0.map(function (z) { return { t: z }; }));
        case 'vtone':
          q.v = x.v; q.nw = x; q.w = x.w; q.head = { h: x.h, t: '' }; var pt = parse(x.t); q.ask = '這個字唸第幾調？'; q.opts = (/[ptkh]$/.test(pt.base) ? [4, 8] : [1, 2, 3, 5, 7]).map(function (t) { return { tone: t, f: pt.base }; }); q.ans = q.opts.findIndex(function (z) { return z.tone === pt.tone; }); return q;
        case 'vnew':
          q.v = x.v; q.nw = x; q.head = { h: x.h, t: '' }; q.ask = '這個詞怎麼唸？'; return finish(q, { t: x.t }, fakes(x).slice(0, 3).map(function (r) { return { t: r }; }));
        case 'prov':
          q.p = x; q.audio = x.a; q.ask = '這句俗諺是什麼意思？';
          o = best(pool.prov, function (y) { return Math.abs(y.d.length - x.d.length) / 8; }, 6, function (y) { return y.id === x.id || overlap(x.d, y.d) >= 0.4; });
          return finish(q, { z: x.d }, uniq(o, function (y) { return y.d; }, [x.d], 3).map(function (y) { return { z: y.d }; }));
      }
    }
    function fromKey(key) { var i = key.indexOf(':'), t = key.slice(0, i), x = idx[t] && idx[t][key.slice(i + 1)]; return x ? make(t, x) : null; }
    pool.read = pool.read.filter(function (w) { return fakes(w).length >= 3; });
    var canRead = {}; pool.read.forEach(function (w) { canRead[w.id] = 1; });
    pool.vread = pool.vread.filter(function (x) { return canRead[x.w.id]; }); pool.vnew = pool.vnew.filter(function (x) { return fakes(x).length >= 3; }); pool.vmulti = pool.vmulti.filter(function (x) { return fakes(x).length >= 3; });
    ['vread', 'vmean', 'vnew', 'vcloze', 'vhear', 'vfind', 'vchar', 'vmulti', 'vtone'].forEach(function (k) { idx[k] = {}; pool[k].forEach(function (x) { idx[k][x.id] = x; }); if (!pool[k].length) delete pool[k]; });
    if (T.R) { pool.rule = []; T.R.forEach(function (r, i) { r.q.forEach(function (q, k) { pool.rule.push({ id: 'r' + (i + 1) + '-' + k, i: i, q: q }); }); }); idx.rule = {}; pool.rule.forEach(function (x) { idx.rule[x.id] = x; }); }
    var total = 0; Object.keys(pool).forEach(function (k) { total += pool[k].length; });
    /* ---------- 難易度：同題型內依內容排名（75%）＋題型本身難度（25%），所以每種題型都有易、中、難 ---------- */
    var BASE = { rule: .3, zsnd: 0, zfill: .1, hear: 0, mean: 0, pick: 0, vhear: 0, vcloze: 0, vmean: 0, ini: .3, vchar: .4, listen: .4, tone: .4, vtone: .5, fin: .5, cloze: .5, read: .5, vread: .5, vfind: .5, order: .6, sandhi: .8, vnew: .9, vmulti: 1, type: 1, prov: 1 };
    var rank = {}, D = {}, BK = {}, qOf = {}; W.forEach(function (w, i) { rank[w.id] = i / W.length; });
    function hash(s) { var h = 7; s = String(s); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 997 / 997; }
    function cost(t, x) {
      if (t === 'zsnd' || t === 'zfill') return (x.k === 'initial' ? /^(b|g|j|ng)$/.test(x.s) ? 1 : 0 : 1) + (/nn$|[ptkh]$/.test(x.s) && x.k === 'final' ? 1 : 0);
      if (t === 'order' || t === 'listen') return x.tiles.length + x.z.length / 12;
      if (t === 'rule') return x.i; if (t === 'prov') return x.d.length; if (t === 'tone' || t === 'vtone') return { 1: 0, 2: 0, 5: 1, 4: 1, 8: 1, 3: 2, 7: 2 }[x.tone || parse(x.t).tone];
      if (t === 'ini') return /^(b|g|j|ng)$/.test(x.ini) ? 2 : /h$/.test(x.ini) ? 1 : 0; if (t === 'fin') return /nn$|[ptkh]$/.test(x.fin) ? 2 : /m$|ng$/.test(x.fin) ? 1 : 0;
      var w = x.R ? x.w : x.w || x, n = (x.R ? x.n : w.n); return (w ? rank[w.id] * 2 : 1.6) + n * .35 + (x.R ? x.R.length * .3 : 0) + (x.v && x.v.g ? x.v.h.length / 40 : 0);
    }
    var ALL = [];
    Object.keys(pool).forEach(function (t) {
      D[t] = {}; BK[t] = [[], [], []];
      pool[t].map(function (x) { return [cost(t, x) + hash(x.id) * .01, x]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a, i, all) {
        var s = .75 * i / all.length + .25 * BASE[t], x = a[1], w = x.R ? x.w : x.w || (byId[x.id] === x ? x : null); ALL.push([s, t, x.id]); if (w) (qOf[w.id] = qOf[w.id] || []).push([t, x.id]);
      });
    });
    ALL.sort(function (a, b) { return a[0] - b[0]; }).forEach(function (a, i) { var d = Math.floor(i * 3 / ALL.length); D[a[1]][a[2]] = d; BK[a[1]][d].push(a[2]); }); // 三種難度題數相等，才能一直到輪完每次都三種齊全
    function diff(key) { var i = key.indexOf(':'); return D[key.slice(0, i)][key.slice(i + 1)]; }
    /* 抽題：亂數、只抽 seen 沒有的；n 題平均分給易中難。fresh／due 的詞各先配一題沒出過的。回傳題目代號 */
    function pickKeys(o) {
      var seen = o.seen, types = o.types || Object.keys(pool), out = [], got = {}, need = [0, 0, 0], used = [0, 0, 0], ord, i; Object.keys(seen).forEach(function (t) { for (var k in seen[t]) if (D[t] && D[t][k] >= 0) used[D[t][k]]++; }); ord = shuffle([0, 1, 2]).sort(function (a, b) { return used[a] - used[b]; }); // 多出的一題給用得最少的難度
      for (i = 0; i < o.n; i++) need[ord[i % 3]]++;
      function free(t, id) { return !(seen[t] && seen[t][id]) && !got[t + ':' + id]; }
      function add(t, id) { got[t + ':' + id] = 1; out.push(t + ':' + id); need[D[t][id]]--; }
      (o.words || []).forEach(function (w) { if (out.length >= o.n) return; var c = shuffle((qOf[w] || []).filter(function (q) { return types.indexOf(q[0]) >= 0 && free(q[0], q[1]); })); var g = c.filter(function (q) { return need[D[q[0]][q[1]]] > 0; })[0]; if (g) add(g[0], g[1]); });
      function one(d) { // 先抽題型再抽題，避免題數多的題型洗版
        return shuffle(types).some(function (t) {
          var b = BK[t][d], k, id; for (k = 0; k < 12 && b.length; k++) { id = b[Math.floor(rnd() * b.length)]; if (free(t, id)) { add(t, id); return true; } }
          var r = b.filter(function (id) { return free(t, id); }); if (!r.length) return false; add(t, r[Math.floor(rnd() * r.length)]); return true;
        });
      }
      [0, 1, 2].forEach(function (d) { while (need[d] > 0 && one(d)); });
      while (out.length < o.n && (one(0) || one(1) || one(2)));      // 某個難度全部出完了，才用其他難度補
      return shuffle(out);
    }
    /* 同一個詞換一題沒出過的；沒有就同題型、同難度換一題 */
    function another(key, seen) {
      var i = key.indexOf(':'), t = key.slice(0, i), id = key.slice(i + 1), x = idx[t][id], w = x.R ? x.w : x.w || (byId[id] === x ? x : null), f = function (q) { return !(seen[q[0]] && seen[q[0]][q[1]]); };
      var c = w ? qOf[w.id].filter(f) : []; var sm = c.filter(function (q) { return D[q[0]][q[1]] === D[t][id]; }); if (sm.length) c = sm; if (!c.length) c = BK[t][D[t][id]].map(function (z) { return [t, z]; }).filter(f);
      return c.length ? c[Math.floor(rnd() * c.length)].join(':') : null;
    }
    return { near: near, Z: Zd, zc: zc, diff: diff, BK: BK, pickKeys: pickKeys, another: another, W: W, S: S, P: P, U: U, byId: byId, byHan: byHan, single: single, pool: pool, idx: idx, total: total, make: make, fromKey: fromKey, shuffle: shuffle, themes: T.themes, isSyn: isSyn, V: V, vById: vById, vOf: vOf, vHT: vHT, SER: TV ? TV.S : {} };
  }
  var api = { parse: parse, sylls: sylls, sandhi: sandhi, strip: strip, num2mark: num2mark, norm: norm, accent: accent, setTone: setTone, overlap: overlap, lev: lev, TONE: TONE, TYPES: TYPES, IG: IG, FG: FG, Engine: Engine };
  if (typeof module !== 'undefined') module.exports = api; else root.TJCore = api;
})(typeof window !== 'undefined' ? window : this);
