/*! 練出台語好工夫 app.js — 介面、學習流程、進度 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
(function () {
  'use strict';
  var C = window.TJCore, E = C.Engine(window.TJ, null, window.TJV), $ = function (i) { return document.getElementById(i); }, main = $('main'), sheet = $('sheet'), sheetIn = $('sheetIn');
  var RPU = 'https://script.google.com/macros/s/AKfycbzXwchI2_zx2-V0YzZ9G4vDz-NufTNxuwg462JPsHvRczgSI-WUhUGtFrtykO1pMMTICg/exec', rpOn = /^https:/.test(RPU); // 回報收件網址；空的時候不出現回報鈕
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var I = {
    spk: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    star: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>'
  };

  /* ---------- 進度（只存本機） ---------- */
  var KEY = 'taigi-self-1', mem = false;
  function blank() { return { xp: 0, days: {}, last: '', streak: 0, w: {}, seen: {}, cyc: {}, wrong: {}, fav: {}, paid: {}, vw: {}, vr: {}, z: {}, zv: 2, wk: {}, opt: { n: 10, kind: 'all', slow: 0 }, lv: 1 }; }
  var st = blank();
  function merge(o) { var b = blank(); if (o && typeof o === 'object') Object.keys(b).forEach(function (k) { if (o[k] != null && typeof o[k] === typeof b[k]) b[k] = o[k]; }); b.opt = Object.assign(blank().opt, b.opt);
    if (o && typeof o === 'object' && o.zv !== 2) { /* v13 把「台語規則」從第 15 課移到第 1 課：舊進度跟著換課號 */ var mv = function (m, pre) { var t = {}; Object.keys(m).forEach(function (k) { var x = k.match(new RegExp('^' + pre + '(\\d+)$')), i = x && +x[1]; t[i ? pre + (i === 15 ? 1 : i + 1) : k] = m[k]; }); return t; }; b.z = mv(b.z, ''); b.paid = mv(b.paid, 'z'); b.zv = 2; }
    return b; }
  try { st = merge(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { mem = true; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { mem = true; } }
  function day(n) { var d = new Date(); d.setDate(d.getDate() + (n || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return st.days[day()] || (st.days[day()] = { xp: 0, q: 0 }); }
  function touch() { var d = day(); if (st.last === d) return; st.streak = st.last === day(-1) ? st.streak + 1 : 1; st.last = d; }
  function streak() { return st.last === day() || st.last === day(-1) ? st.streak : 0; }

  var VT = ['vread', 'vcloze', 'vhear', 'vmean', 'vfind', 'vchar', 'vnew', 'vmulti', 'vtone'].filter(function (t) { return E.pool[t]; });   // 影片題型
  /* 等級：門檻由題庫總數自動算，題庫變大不必手動重訂；曾到過的等級不會倒退 */
  var LV = ['開口新手', '聽音學徒', '聲調新兵', '聲母小將', '韻母能手', '變調見習生', '詞彙收集者', '例句跟讀員', '日常會話者', '聽力好手', '拼音熟手', '變調高手', '俗諺愛好者', '流利說話者', '台語導覽員', '市場通', '講古學徒', '講古師傅', '台語達人', '台語宗師'];
  function bear(l, lz) { return '<img class="bear"' + (lz ? ' loading="lazy"' : '') + ' alt="" width="320" height="320" src="img/bear/' + l + '.webp">'; } // 代表動物：臺灣黑熊，20 級各一個成長階段（GPT 繪圖，tools/art）
  /* 比照英文站：Lv.2～5 固定 100／300／600／1,000，之後每級所需逐級增加；整個題庫練完一輪約到最高級 */
  function need(l) { return l <= 5 ? [0, 0, 100, 300, 600, 1000][l] : Math.round(1000 * Math.pow(E.total * 10.1 / 1000, (l - 5) / 15) / 100) * 100; }
  function level() { var l = 1; while (l < 20 && st.xp >= need(l + 1)) l++; if (l > st.lv) st.lv = l; return Math.max(l, st.lv); }
  function xp(n, once) {
    if (once) { if (st.paid[once]) return 0; st.paid[once] = 1; }
    var a = level(); st.xp += n; today().xp += n; touch(); if (level() > a) lvUp(); reLv(); return n;
  }
  /* 練習行為（點讀、聽音、收藏、查詞…）：入帳成功才跳 +XP；key 讓同一項只計一次，cap＝每天最多幾次 */
  function gain(v, key, cap) {
    if (st.paid[key]) return 0;
    if (cap) { var t = today(), c = key.charAt(0); if (!t.c) t.c = {}; if ((t.c[c] || 0) >= cap) return 0; t.c[c] = (t.c[c] || 0) + 1; }
    v = xp(v, key); save(); if (v) pop(v); return v;
  }
  function pop(v) {
    var o = document.querySelector('.xp-pop'); if (o) o.remove(); var t = document.createElement('div'); t.className = 'xp-pop' + (main.className === 'fix' && sheet.hidden ? ' up' : ''); t.setAttribute('role', 'status'); t.textContent = '+' + v + ' XP'; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 1550);
  }
  function lvUp() {
    var o = document.querySelector('.lv-toast'), l = level(); if (o) o.remove(); var t = document.createElement('button'); t.className = 'lv-toast' + (main.className === 'fix' ? ' up' : ''); t.setAttribute('role', 'status');
    t.innerHTML = bear(l) + '<span><b><span class="nw">升級了！</span><span class="nw">Lv.' + l + '「' + LV[l - 1] + '」</span></b><small>' + (l < 20 ? '下一級：「' + LV[l] + '」' : '已達最高級，XP 繼續累計') + '</small></span>';
    t.onclick = function () { t.remove(); }; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200);
  }
  function reLv() { document.querySelectorAll('.lvc').forEach(function (e) { var d = document.createElement('div'); d.innerHTML = lvCard(e.classList.contains('cp')); e.replaceWith(d.firstChild); }); } // 畫面上的等級卡即時更新

  function lvCard(cp) {
    var l = level(), a = need(l), b = l < 20 ? need(l + 1) : 0, x = Math.max(0, st.xp - a);
    return '<div class="lvc' + (cp ? ' cp' : '') + '"><span class="bd">' + bear(l) + '<b>Lv.' + l + '</b></span><div class="mn"><div class="lt"><b>' + LV[l - 1] + '</b><span>累計 ' + n(st.xp) + ' XP</span></div>' + bar(l < 20 ? x : 1, l < 20 ? b - a : 1) +
      '<small>' + (l < 20 ? '<span>距離 Lv.' + (l + 1) + '「' + LV[l] + '」</span> <span>還差 ' + n(Math.max(0, b - st.xp)) + ' XP</span> <span class="k">（本級 ' + n(x) + ' / ' + n(b - a) + '）</span>' : '<span>🏆 已達最高級</span> <span>XP 繼續累計</span>') + '</small></div></div>';
  }
  /* 間隔複習：答對往後推，答錯今天再來 */
  var GAP = [0, 1, 2, 4, 8, 16, 32, 64];
  function rec(id) { return st.w[id]; }
  function grade(id, ok) {
    var r = st.w[id]; if (!r) return;
    if (ok) { if (r[1] <= day()) { r[0] = Math.min(GAP.length - 1, r[0] + 1); r[1] = day(GAP[r[0]]); } }
    else { r[0] = 0; r[1] = day(); }
  }
  function due() { var d = day(); return Object.keys(st.w).filter(function (i) { return E.byId[i] && st.w[i][1] <= d; }).sort(function (a, b) { return st.w[a][1] < st.w[b][1] ? -1 : 1; }); }
  function learned() { return Object.keys(st.w).filter(function (i) { return E.byId[i]; }).length; }

  /* 出題佇列：同題型全部出完才重來 */
  function seenSet(t) { return st.seen[t] || (st.seen[t] = {}); }
  Object.keys(st.seen).forEach(function (t) { if (!E.idx[t]) delete st.seen[t]; else Object.keys(st.seen[t]).forEach(function (i) { if (!E.idx[t][i]) delete st.seen[t][i]; }); }); // 每週換題庫後清掉不存在的
  function did(t) { return Object.keys(seenSet(t)).length; }
  function didAll() { return Object.keys(E.pool).reduce(function (a, t) { return a + did(t); }, 0); }
  function mark(k) { var i = k.indexOf(':'); seenSet(k.slice(0, i))[k.slice(i + 1)] = 1; }
  function seenQ() { var s = {}; Object.keys(st.seen).forEach(function (t) { s[t] = Object.create(st.seen[t]); }); run.items.forEach(function (x) { if (!x.key) return; var i = x.key.indexOf(':'), t = x.key.slice(0, i); (s[t] = s[t] || {})[x.key.slice(i + 1)] = 1; }); return s; } // 出過的＋這一輪排在後面的：答錯換題時兩種都要避開
  /* 全部題目輪過一遍才重來；只練單一題型而該題型出完時，借已出過的題，不清除全站紀錄 */
  function take(o) {
    if (didAll() >= E.total) { st.seen = {}; st.cyc.all = (st.cyc.all || 0) + 1; save(); }
    o.seen = st.seen; var K = E.pickKeys(o);
    if (K.length < o.n) { var tmp = {}; K.forEach(function (k) { var i = k.indexOf(':'), t = k.slice(0, i); (tmp[t] = tmp[t] || {})[k.slice(i + 1)] = 1; }); K = K.concat(E.pickKeys({ n: o.n - K.length, seen: tmp, types: o.types })); }
    return K.map(E.fromKey).filter(Boolean);
  }

  /* ---------- 播音 ---------- */
  var au = new Audio(), cur = null, tok = 0; au.preload = 'auto';
  var BASE = 'https://sutian.moe.edu.tw/media/senn/mp3/imtong/';
  var MY = 'https://cyril-mingdao.github.io/spell/audio/'; // 詹老師自錄的 17 個聲母、76 個韻母（網址尾的 v 跟 spell 版號，換錄音就要改）
  /* 聲調示範：老師自錄的 a、á、à、ah、â、ā、a̍h（tone.js 記哪幾調錄好了）；還沒錄的先用口訣字 */
  var TV = { 1: 'a', 2: 'á', 3: 'à', 4: 'ah', 5: 'â', 6: 'á', 7: 'ā', 8: 'a̍h' };
  function coda(t, f) { return (+t === 4 || +t === 8) && /[ptk]$/.test(f || '') ? f.slice(-1) : ''; } /* 入聲字尾 p、t、k：示範音和標音跟著字尾走 */
  function tnA(t, f) { var k = +t === 6 ? 2 : t, v = window.TJTONE || {}, c = coda(t, f); if (c && v[k + c]) k += c; return v[k] ? 'tn:' + k : +t === 6 ? '4329' : C.TONE[t] && C.TONE[t][4] ? String(C.TONE[t][4]) : ''; }
  function tt(t, f) { var c = coda(t, f); return TV[t] ? '<b class="tt">' + (c ? TV[t].slice(0, -1) + c : TV[t]) + '</b>' : ''; }
  /* 錄音代號：tn: 自錄聲調、my: 自錄聲母韻母、數字＝辭典詞目、數字/數字＝辭典例句（翻譯系統給的格式） */
  function url(a) { a = String(a); return a.indexOf('tn:') === 0 ? 'audio/tone/' + a.slice(3) + '.mp3?v=' + window.TJTONE[a.slice(3)] : a.indexOf('my:') === 0 ? MY + a.slice(3) + '.mp3?v=12' : /^\d+\/\d+$/.test(a) ? BASE + 'leku/' + a + '.mp3' : /^\d+$/.test(a) ? BASE + 'subak/' + Math.floor(a / 1000) + '/' + a + '.mp3' : BASE + a + '.mp3'; }
  function noSnd() { toast(navigator.onLine === false ? '沒有網路，連上後再點一次' : '這段錄音暫時播不出來，請再點一次'); }
  function clr() { if (window.MdSnd) window.MdSnd.stop(); /* 組合音另有播放器，換音或關字卡時要一起停 */ if (cur) cur.classList.remove('load', 'playing'); cur = null; }
  function seq(L) { var i = 0; (function nx() { if (i < L.length) { var x = L[i++]; play(x.dataset.play, x, nx); } })(); } // 依序播：每塊播完才播下一塊
  function sylSeq(b) { seq([].slice.call(b.closest('.sy').querySelectorAll('.pi[data-play],.pf[data-play]')).concat(b)); } // 字卡喇叭：聲母→韻母→整個音節接著播
  function play(a, el, cb) {
    var my = ++tok; clr(); try { au.pause(); } catch (e) {}
    cur = el || null; if (cur) { cur.classList.remove('err'); cur.classList.add('load'); }
    if (String(a).indexOf('tl:') === 0) return holo(a.slice(3), my);
    au.src = url(a); au.playbackRate = au.defaultPlaybackRate = st.opt.slow ? 0.72 : 1; if ('preservesPitch' in au) au.preservesPitch = true;
    var fail = function (e) { if (my !== tok || e && e.name === 'AbortError') return; var c = cur; clr(); if (e && e.name === 'NotAllowedError') { if (c) toast('點一下喇叭就會播放'); return; } if (c) c.classList.add('err'); noSnd(); };
    au.onplaying = function () { if (my === tok && cur) { cur.classList.remove('load'); cur.classList.add('playing'); } };
    au.onended = function () { if (my !== tok) return; clr(); if (cb) setTimeout(function () { if (my === tok) cb(); }, 140); }; au.onerror = function () { fail(); };
    var p = au.play(); if (p && p.catch) p.catch(fail);
  }
  /* 組合音要每個字都有錄音才播；少一個字（竺、姜、莫…）就說明，不要沒聲音或漏唸 */
  function whole(tl) { var w = console.warn, ok = true, L; console.warn = function (m) { if (/查無錄音/.test(m)) ok = false; else w.apply(console, arguments); }; try { L = window.MdSnd.resolve(tl); } finally { console.warn = w; } return ok && L.length > 0; } // snd-plus 缺音節時只用 console.warn 通知
  /* 辭典沒有錄到的詞：用 snd-plus（整詞錄音優先，查無才組合音節），用到才載入 */
  var sp = null;
  function holo(tl, my) {
    if (!sp) sp = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cyril-mingdao.github.io/taigi-class-games/assets/snd-plus.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    sp.then(function () { if (my !== tok) return; var c = cur; clr(); if (!whole(tl)) { toast('辭典沒有這個音的錄音，請照臺羅拼讀'); return; } window.holo(c, tl); }, function () { sp = null; if (my !== tok) return; var c = cur; clr(); if (c) c.classList.add('err'); noSnd(); });
  }
  function spk(a, cls) { return '<button class="spk ' + (cls || '') + '" data-play="' + esc(a) + '" aria-label="播放發音">' + I.spk + '</button>'; }

  /* ---------- 共用元件 ---------- */
  function toast(m) { var t = $('toast'); t.textContent = m; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2600); }
  function contour(t, col) {
    if (!t) return '<svg class="ct" viewBox="0 0 60 34" aria-hidden="true"><circle cx="30" cy="22" r="4" fill="' + (col || '#111') + '"/></svg>';
    var p = C.TONE[t] ? C.TONE[t][1] : [3, 3], s = t === 4 || t === 8, y = function (v) { return 32 - v * 5.6; };
    return '<svg class="ct" viewBox="0 0 60 34" aria-hidden="true"><path d="M' + (s ? 20 : 6) + ' ' + y(p[0]) + 'L' + (s ? 38 : 54) + ' ' + y(p[1]) + '" stroke="' + (col || '#111') + '" stroke-width="5" stroke-linecap="round" fill="none"/></svg>';
  }
  function gw(g, o) {
    if (!g[1]) return '<span class="gw p">' + esc(g[0]) + '</span>';
    if (o && o.blank === g[0]) return '<span class="gw blank" aria-label="空格">&nbsp;</span>';
    var tl = o && o.noTl ? '' : '<span class="tl">' + esc(g[1]) + '</span>';
    return o && o.dead ? '<span class="gw">' + esc(g[0]) + tl + '</span>' : '<span class="gw" role="button" tabindex="0" data-pen="' + esc(g[0] + '|' + g[1]) + '">' + esc(g[0]) + tl + '</span>';
  }
  function sent(g, o) { // 標點跟前一個詞綁在一起（「 跟後一個），不會自己掉到下一行
    var L = []; g.forEach(function (x, i) { var h = gw(x, o); if (L.length && ((!x[1] && x[0] !== '「') || (g[i - 1][0] === '「' && !g[i - 1][1]))) L[L.length - 1].push(h); else L.push([h]); });
    return '<div class="sent">' + L.map(function (a) { return a.length > 1 ? '<span class="gk">' + a.join('') + '</span>' : a[0]; }).join('') + '</div>'; }
  function bar(v, m) { return '<div class="bar"><i style="width:' + (m ? Math.min(100, v / m * 100) : 0) + '%"></i></div>'; }
  function n(x) { return Number(x).toLocaleString('en-US'); }
  function favBtn(k) { return '<button class="star ' + (st.fav[k] ? 'on' : '') + '" data-fav="' + k + '" aria-label="收藏" aria-pressed="' + !!st.fav[k] + '">' + I.star + '</button>'; }

  /* ---------- 路由：一層一筆歷史 ----------
     PS＝頁面層（首頁 › 詞彙 › 主題 › 練習），SK＝視窗層（影片 › 詞卡 › 詞卡）。畫面以 PS、SK 為準，瀏覽器歷史由 sync() 對齊；
     「返回」「結束」、Esc、手機返回鍵都走 up()：退一層，回到原來的捲動位置與分頁。歷史只在使用者點擊時新增，Android 才不會跳過。 */
  var V = {}, view = 'home', sub = null, TABS = [['learn', '學習'], ['home', '首頁'], ['zero', '從零'], ['sound', '發音'], ['words', '詞彙'], ['sents', '例句'], ['video', '影片'], ['quiz', '測驗'], ['review', '複習'], ['mine', '我的']];
  var PS = [{ v: 'home' }], SK = [], hist = 0, busy = false;
  function show(v, s, k) {
    if (v !== 'video' || s !== sub) V.video.q = '';
    view = V[v] ? v : 'home'; sub = s == null ? null : s; run = null; tok++; clr(); try { au.pause(); } catch (e) {} stopRec();
    $('tabs').innerHTML = TABS.map(function (t) { return '<button data-go="' + t[0] + '" class="' + (t[0] === view ? 'on' : '') + '"' + (t[0] === view ? ' aria-current="page"' : '') + '>' + t[1] + '</button>'; }).join('');
    main.className = ''; main.scrollTop = 0; V[view](sub, k);
  }
  function top1() { return PS[PS.length - 1]; }
  function isRun(p) { return p.over || p.v === 'learn' || p.v === 'review' || (p.v === 'zero' && p.s != null); } // 做完就過去的頁：往下一頁時不留在返回路上
  function go(v, s, tab) {
    closeSheet(true); if (v === 'video' && s == null) s = VK || Object.keys(E.SER)[0]; if (s === '') s = null;
    var e = { v: v, s: s == null ? null : String(s) }, y = 0, at = -1, t = top1();
    if (v === 'home') PS = [{ v: 'home' }]; else if (tab) PS = [{ v: 'home' }, e];
    else {
      PS.forEach(function (p, i) { if (!p.over && p.v === v && (p.s == null ? null : p.s) === e.s) at = i; });
      if (at >= 0) { y = at < PS.length - 1 ? PS[at].y || 0 : 0; e = PS[at]; PS.length = at + 1; }
      else { if (PS.length > 1 && (isRun(t) || (t.v === v && (t.s != null || (v !== 'words' && v !== 'zero'))))) PS.pop(); else t.y = main.scrollTop; PS.push(e); } // 同頁換分類＝取代，往內層＝疊上去
    }
    show(v, e.s, e.k); main.scrollTop = y; sync();
  }
  function enter() { var t = top1(); if (t.over) return; if (PS.length > 1 && isRun(t)) PS.pop(); else t.y = main.scrollTop; PS.push({ v: view, s: sub, over: 1 }); sync(); } // 從某頁開始一輪練習
  function up() {
    if (rpBx && !rpBx.hidden) { rpClose(); return; }
    var q = $('tqrfull'), bg = document.querySelector('.vid.big'); if (q && !q.hidden) { q.click(); return; } if (bg) { bg.classList.remove('big'); fitAll(); return; }
    if (SK.length) { popSheet(); return; } if (PS.length < 2) return;
    PS.pop(); var p = top1(); show(p.v, p.s, p.k); fitAll(); /* 瀏覽器返回鍵不經過按鈕，要自己縮放 */ main.scrollTop = p.y || 0;
  }
  function back() { up(); sync(); }
  function sync() {
    if (busy) return; var w = PS.length - 1 + SK.length, t = top1(), u = t.v === 'home' ? location.pathname + location.search : '#' + t.v + (t.s != null ? '/' + t.s : '');
    if (w < hist) { clearTimeout(sync.t); sync.t = setTimeout(function () { var x = PS.length - 1 + SK.length; if (busy || x >= hist) return sync(); busy = true; history.go(x - hist); }, 40); return; } // 稍等一下：使用者剛按的返回還在路上時，不會多退一層
    while (hist < w) { hist++; history.pushState({ d: hist }, '', u); } history.replaceState({ d: hist }, '', u);
  }
  window.addEventListener('popstate', function (e) {
    var d = e.state && e.state.d || 0, k = hist - d; hist = d; if (busy) { busy = false; sync(); return; }
    while (k-- > 0) up(); sync();
  });

  /* ---------- 首頁 ---------- */
  var full = E.S.filter(function (s) { return /[。！？]$/.test(s.han) && s.tiles.length >= 3 && s.han.length <= 11; });
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  V.home = function () {
    var s = full[hash(day()) % full.length], d = due().length, L = learned();
    var zn = zNext();
    var ic = { hear: '👂', mean: '💡', pick: '🎯', read: '🔤', type: '⌨️', cloze: '🧩', order: '🧱', listen: '🎧', zsnd: '🌱', zfill: '✏️', tone: '🎵', ini: '👄', fin: '🗣️', sandhi: '🔀', rule: '📏', prov: '📜', vread: '📰', vmean: '🗞️', vnew: '🆕', vcloze: '📻', vhear: '🎙️', vfind: '🔍', vchar: '🀄', vmulti: '👯', vtone: '🎼' };
    var ti = ['💬', '👪', '🩺', '🍚', '🏠', '🐾', '⏰', '⛅', '🚌', '🏫', '💼', '🎭', '😊', '🏃', '🎨', '🏛️'], tv = dayVideo();
    main.innerHTML = '<div class="page"><section class="hero"><div><div class="kick">捷講喙會順</div><h1><span class="y">練出台語好工夫</span></h1><p><span class="nw">不會拼音也能開始：</span><span class="nw">先上 15 課，</span><span class="nw">再練 ' + n(E.W.length) + ' 個常用詞、</span><span class="nw">' + n(E.total) + ' 題練習、</span><span class="nw">' + n(E.V.length) + ' 支台語短片。</span></p></div>' +
      '<div class="hr">' + lvCard() +
      '<div class="acts"><button class="btn" data-go="zero"' + (zn ? ' data-sub="' + zn + '">上第 ' + zn + ' 課' : '>複習 15 課') + '</button><button class="btn' + (zn ? ' w' : '') + '" data-go="learn">開始今日學習</button><button class="btn w" data-go="review">複習 ' + d + '</button><button class="btn w" data-go="mine">錯題 ' + Object.keys(st.wrong).length + '</button></div>' +
      '<div class="st4"><div><b>' + streak() + '</b><span>連續天數</span></div><div><b>' + n(today().xp) + '</b><span>今日 XP</span></div><div><b>' + n(today().q) + '</b><span>今日題數</span></div><div><b>' + n(L) + '</b><span>學過的詞</span></div></div></div></section>' +
      '<section class="today"><div class="card say"><div class="row">' + spk(s.a) + '<h2 class="nw">今日一句</h2>' + favBtn(s.id) + '</div><div class="mid">' + sent(s.g) + '<p class="zh">' + esc(s.z) + '</p></div></div>' + (tv ? vCard(tv, '今日影片').replace('class="vc"', 'class="vc tdv"') : '') + '</section>' +
      '<form class="find" id="find"><h2>🔎 查台語詞</h2><div class="fl2" role="group" aria-label="輸入的語言"><button type="button" class="chip on" data-act="flang" data-k="t" aria-pressed="true">台語</button><button type="button" class="chip" data-act="flang" data-k="z" aria-pressed="false">華語</button></div><input id="fq" type="search" maxlength="40" autocomplete="off" enterkeyhint="search" aria-label="輸入台語漢字或臺羅" placeholder="台語漢字或臺羅"><button class="btn">查詞</button></form><div id="fr"></div>' +
      '<h2 class="sec">從零開始，15 課</h2>' + zGrid() +
      '<button class="rgo" data-go="sound" data-sub="rule"><b>台語十大規則</b><span>先懂規則，發音就不會錯</span></button><div class="row vhm"><h2 class="sec">看影片學台語</h2><div class="vbt">' + favBn() + shufBn('all') + '</div></div><section class="prac vs">' + Object.keys(E.SER).map(function (k) { return '<button data-go="video" data-sub="' + k + '"><span class="ic2">🎬</span><b>' + E.SER[k][0] + '</b><span style="word-break:keep-all">' + E.SER[k][1].replace('主播', '主播<wbr>').replace('台語台南', '台語台<wbr>南') + '</span><small><i>' + n(E.V.filter(function (v) { return v.k === k; }).length) + ' 支</i></small></button>'; }).join('') + '</section>' +
      '<h2 class="sec">練習入口</h2><section class="prac">' + Object.keys(E.pool).map(function (t) { return '<button data-act="drill" data-t="' + t + '"><span class="ic2">' + ic[t] + '</span><b>' + C.TYPES[t] + '</b><small><i>' + n(did(t)) + ' / ' + n(E.pool[t].length) + '</i></small></button>'; }).join('') + '</section>' +
      '<h2 class="sec">詞彙主題</h2><section class="prac">' + E.themes.map(function (t, i) { return '<button data-go="words" data-sub="' + i + '"' + (i ? '' : ' class="core"') + '><span class="ic2">' + ti[i] + '</span><b>' + t + '</b><small><i>' + n(E.W.filter(function (w) { return w.th === i; }).length) + ' 詞</i></small></button>'; }).join('') + '</section>' +
      (rpOn ? '<a class="mgc" href="manage.html" aria-label="管理設定，需要密碼"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="10.5" width="16" height="10.5" rx="2"/><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5v2.5"/></svg><b>管理設定</b><span>輸入密碼</span></a>' : '') + '<footer>' + srcList() + '<span class="visit nw" id="visit">' + visitText() + '</span>' + (window.TJU ? '<span class="visit upd nw">網頁更新：<b>' + window.TJU + '時</b></span>' : '') + '<span class="visit nw cp">© 2026 詹宗龍（臺中明道中學）</span></footer></div>';
    if (mem) toast('這個瀏覽器不能儲存，關閉後進度會消失');
  };

  /* ---------- 影片：作答後或主動點開才載入，不自動播 ---------- */
  var VK = '', RP = 'all', VI = { play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.500v17l15-8.500z"/></svg>', pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h5v16H5zm9 0h5v16h-5z"/></svg>', hrt: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.6 10.6 19.3C5.6 14.8 2.4 11.9 2.4 8.3 2.4 5.4 4.7 3.2 7.5 3.2c1.7 0 3.4.8 4.5 2.1 1.1-1.3 2.8-2.1 4.5-2.1 2.8 0 5.1 2.2 5.1 5.1 0 3.6-3.2 6.5-8.2 11z"/></svg>', shuf: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 3 22 7l-5.500 4V8.300h-1.700l-7.300 8.900H2v-2.600h4.300l7.300-8.900h2.900zM2 5.700h5.500l2.700 3.300-1.700 2L6.300 8.300H2zm10.600 8.200 1.700-2 .5.700v2h1.700V13l5.500 4-5.500 4v-2.700h-2.900z"/></svg>', full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v2.5H5.5V10H3zm11 0h7v7h-2.5V5.5H14zM3 14h2.5v4.5H10V21H3zm15.5 0H21v7h-7v-2.5h4.5z"/></svg>', link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2.5V7.3l-8.2 8.2-1.8-1.8 8.2-8.2H14zM3 5h7v2.5H5.5v11h11V14H19v7H3z"/></svg>' };
  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function vLink(v) { return v.f ? 'https://www.facebook.com/ttvtaigi/videos/' + v.f + '/' + (v.s ? '?t=' + v.s : '') : /* v.f＝臉書影片編號：台視的 YouTube 不可站外播放，改嵌同一支臉書版 */ 'https://www.youtube.com/watch?v=' + v.id + (v.s ? '&t=' + v.s + 's' : ''); }
  function vRatio(v) { return v.tall ? 9 / 16 : 16 / 9; }
  function fitV(el) { var pb0 = el.querySelector('.vpb'), PB = pb0 && pb0.parentElement === el ? pb0.offsetHeight : 0; // 寬、高兩個上限取小的，框的比例固定，不用 max-height 硬切
    var v = E.vById[el.dataset.v], p = el.parentElement, inQ = p.classList.contains('vslot'), W = p.clientWidth, H;
    if (inQ) { var a = p.closest('.ask'), cs = getComputedStyle(a); H = a.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 52 - PB; var hd = Math.min(a.clientHeight * 0.24, 110), ok = (H - hd) * vRatio(v) >= (v.tall ? 170 : Math.min(W - 6, 300)); a.querySelector('.stage').style.display = ok ? '' : 'none'; H -= ok ? hd : -6; } else { var cd = p.closest('.card'), vq = cd.querySelector('.vsh'); vq.classList.toggle('tallv', innerHeight <= 460 || (innerWidth > 820 && !!v.tall)); var mx = innerHeight * (innerWidth <= 700 ? 0.92 : 1) - (innerWidth <= 700 ? 8 : Math.min(60, innerWidth * 0.04) + 8); el.style.width = '100px'; el.querySelector('.vfr').style.height = '0'; var sd = cd.querySelector('.vside'), wide = innerWidth > 820 || innerHeight <= 460, pb = parseFloat(getComputedStyle(cd).paddingBottom); sd.style.setProperty('--z', 1); sd.style.maxHeight = '';
      H = wide ? mx - (p.getBoundingClientRect().top - cd.getBoundingClientRect().top) - pb - 54 - PB : mx - cd.scrollHeight - 8;
      if (!wide && (H + PB) * vRatio(v) < W * 0.7) H = mx * 0.38 - PB; sd.style.maxHeight = Math.max(60, wide ? H + 44 + PB : mx - (p.getBoundingClientRect().top - cd.getBoundingClientRect().top) - pb - 70 - PB - Math.min(H, W / vRatio(v))) + 'px'; if (!wide) { fitZ(sd, 0.4, 1.5); var so = sd.scrollHeight - sd.clientHeight; if (so > 0) { H = Math.min(H, W / vRatio(v)) - so - 2; sd.style.maxHeight = parseFloat(sd.style.maxHeight) + so + 2 + 'px'; } } }
    if (!inQ && wide) { var vs = cd.querySelector('.vsh'), full = vs.clientWidth, gp = parseFloat(getComputedStyle(vs).columnGap) || 0; W = Math.min(full * (innerHeight <= 460 ? 0.54 : innerWidth > 820 ? 0.68 : 0.58), H * vRatio(v) + 6, v.tall ? 480 : 1400); vs.style.gridTemplateColumns = Math.floor(W) + 'px minmax(0,1fr)'; var h2 = vs.querySelector('h2'), hq = vs.classList.contains('tallv') ? h2.offsetHeight + (parseFloat(getComputedStyle(vs).rowGap) || 0) : 0; sd.style.maxHeight = sd.style.height = Math.max(60, (innerHeight <= 460 ? Math.floor(H) : Math.floor(W / vRatio(v))) + 44 + PB - hq) + 'px'; fitZ(sd, 0.4, 2.6); } else if (!inQ) { sd.style.height = ''; cd.querySelector('.vsh').style.gridTemplateColumns = ''; }
    var w = Math.max(90, Math.min(W - 6, H * vRatio(v), v.tall ? 480 : 1400)); el.style.width = Math.floor(w) + 6 + 'px'; el.querySelector('.vfr').style.height = Math.floor(w / vRatio(v)) + 'px';
    if (!inQ) { var hh = cd.querySelector('.vsh h2'), hf; hh.style.fontSize = ''; if (wide) for (hf = parseFloat(getComputedStyle(hh).fontSize); hf > 15 && cd.scrollHeight > cd.clientHeight; hf--) hh.style.fontSize = hf - 1 + 'px'; } // 標題太長先縮標題，不縮影片
    if (!inQ) { var ov = cd.scrollHeight - cd.clientHeight; if (ov > 0) { w = Math.max(90, w - (ov + 2) * vRatio(v)); el.style.width = Math.floor(w) + 6 + 'px'; el.querySelector('.vfr').style.height = Math.floor(w / vRatio(v)) + 'px'; } } // 還有滑軌就把影片縮到剛好放得下
    el.classList.toggle('tiny', inQ && w < 220); // 題目裡影片太窄，進度條放不下就收起來，全螢幕時仍有
    var lb = el.querySelector('.vbar>span'), f, k = 0; if (lb) { lb.dataset.t = lb.dataset.t || lb.textContent; var ls = lb.dataset.t.split(' · ')[0], T = [lb.dataset.t, ls, ls.replace('▶ ', ''), '']; for (; k < 4; k++) { lb.textContent = T[k]; for (f = 15; f >= 11; f--) { lb.style.fontSize = f + 'px'; if (lb.scrollWidth <= lb.clientWidth) { k = 9; break; } } } } // 影片列放不下：縮字→收掉秒數→收掉名稱，不出現被切的字
    return Math.floor(w);
  }
  function favV(id) { var on = !!st.fav['v:' + id]; return '<button class="hrt' + (on ? ' on' : '') + '" data-fav="v:' + id + '" title="我的最愛" aria-label="我的最愛" aria-pressed="' + on + '">' + VI.hrt + '</button>'; }
  function mountV(slot, v, auto) { slot.innerHTML = '<div class="vid"></div>'; loadV(slot.firstChild, v, auto); }
  function loadV(el, v, auto) { // 換片時 .vid 不換，全螢幕才不會跳掉
    var inQ = el.parentElement.classList.contains('vslot'), nx = '<div class="vsn">' + VI.shuf + '<b>換下一支</b></div>', no = !v.f && (E.SER[v.k][3] || location.protocol === 'file:'); /* 雙擊檔案開啟時沒有來源網址，YouTube 會回錯誤 153 */
    clearTimeout(el._t); clearInterval(el._iv); el._t = 0; el._pl = 0; el._c = null; el._dr = 0; el._au = !!auto; el.classList.remove('nobar'); el.dataset.v = v.id; el.style.setProperty('--r', vRatio(v).toFixed(4));
    el.innerHTML = '<div class="vbar"><span>▶ ' + E.SER[v.k][0] + (v.s ? ' · ' + mmss(v.s) + ' 起' : '') + '</span>' + favV(v.id) + (inQ ? '' : '<button data-act="vnext" title="隨機換下一支" aria-label="隨機換下一支">' + VI.shuf + '</button>') + (no ? '' : '<button data-act="vfull" title="影片全螢幕" aria-label="影片全螢幕">' + VI.full + '</button>') + '<a' + (no ? ' data-seen="' + v.id + '"' : '') + ' href="' + vLink(v) + '" target="_blank" rel="noopener" title="看原影片" aria-label="看原影片">' + VI.link + '</a></div><div class="vfr">' + (inQ ? '' : '<div class="vsw">' + nx + '<div class="vsm"></div>' + nx + '</div>') + '</div>' + (no ? '' : '<div class="vpb"><button data-act="vplay" title="播放／暫停" aria-label="播放">' + VI.play + '</button><input type="range" class="vrg" min="0" max="1" step="0.1" value="0" disabled aria-label="影片進度，拖動可跳到任一秒"><span class="vtm">0:00 / 0:00</span></div>');
    placeP(el); var box = el.querySelector('.vsm') || el.querySelector('.vfr'), full = isFull(el), w = full ? 0 : fitV(el); if (!inQ) swipe(el); if (full) w = Math.floor(Math.min(box.clientWidth, box.clientHeight * vRatio(v)));
    if (no) { box.innerHTML = '<a class="vgo" data-seen="' + v.id + '" href="' + vLink(v) + '" target="_blank" rel="noopener"><img alt="" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg"><span>▶ 到 YouTube 看</span></a>'; return; }
    var c = el._c = { on: false, t: v.s || 0, d: 0 }, late = setTimeout(function () { if (el._c === c && !c.d) { el.classList.add('nobar'); if (!isFull(el)) reV(); } }, 12000); // 讀不到進度就收起進度條，影片照樣能看
    c.up = function () { if (el._c !== c || !el.isConnected) { clearInterval(c.iv); return; } if (c.d && el.classList.contains('nobar')) { el.classList.remove('nobar'); if (!isFull(el)) reV(); } if (c.d) clearTimeout(late); if (c.on) { el._pl = 1; if (el._au && !el._t) { el._au = false; el._t = setTimeout(function () { el._t = 0; if (el._c === c && el.isConnected) { st.vw[v.id] = 1; gain(10, 'v' + v.id); save(); } }, 20000); } } drawP(el); }; // 自動播的影片，真的播了 20 秒才算看過
    if (v.f && location.protocol !== 'file:') fbLoad(el, box, v, w, auto, c); else plain(el, box, v, w, auto, c);
  }
  function plain(el, box, v, w, auto, c) { // 一般嵌入：YouTube 用 postMessage 讀進度；臉書官方工具載不到時也走這裡（沒有進度條）
    var f = document.createElement('iframe');
    f.src = v.f ? 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent('https://www.facebook.com/ttvtaigi/videos/' + v.f + '/') + '&show_text=false&autoplay=false&width=' + w + (v.s ? '&t=' + v.s : '') : 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1&enablejsapi=1' + (/^http/.test(location.origin) ? '&origin=' + encodeURIComponent(location.origin) : '') + (auto ? '&autoplay=1' : '') + (v.s ? '&start=' + v.s : '');
    f.title = v.h; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    var t = setTimeout(function () { slow(box, v, f); }, 9000);
    f.onload = function () { clearTimeout(t); if (f._b) f._b.remove(); if (v.f) return; var k = 0, h = setInterval(function () { if (++k > 40 || c.d || !f.isConnected) { clearInterval(h); return; } f.contentWindow.postMessage('{"event":"listening","id":1,"channel":"widget"}', '*'); }, 250); }; box.appendChild(f);
    if (v.f) { el.classList.add('nobar'); if (!isFull(el)) reV(); return; }
    var cmd = function (fn, a) { if (f.contentWindow) f.contentWindow.postMessage(JSON.stringify({ event: 'command', func: fn, args: a || [] }), '*'); };
    c.win = f.contentWindow; c.play = function () { cmd('playVideo'); }; c.pause = function () { cmd('pauseVideo'); }; c.seek = function (x, end) { cmd('seekTo', [x, !!end]); };
  }
  window.addEventListener('message', function (e) { // YouTube 播放器回報進度
    if (!/^https:\/\/www\.youtube(-nocookie)?\.com$/.test(e.origin) || typeof e.data !== 'string') return; var o; try { o = JSON.parse(e.data).info; } catch (x) { return; } if (!o || typeof o !== 'object') return;
    document.querySelectorAll('.vid').forEach(function (el) { var c = el._c; if (!c || c.win !== e.source) return; if (o.duration > 0) c.d = o.duration; if (typeof o.currentTime === 'number' && (o.currentTime || c.on)) c.t = o.currentTime; if (typeof o.playerState === 'number') c.on = o.playerState === 1 || o.playerState === 3; c.up(); });
  });
  var fbP = null, fbN = 0, fbW = {}, fbBad = false; // fbBad＝這次連線臉書不給用官方工具（會轉去登入頁），之後直接用一般嵌入
  function fbSdk() { // 臉書官方播放工具，第一次開臉書影片才載入
    if (!fbP) fbP = new Promise(function (ok, no) {
      var r = document.createElement('div'), x = document.createElement('script'), t = setTimeout(no, 7000); r.id = 'fb-root'; document.body.appendChild(r);
      window.fbAsyncInit = function () { clearTimeout(t); window.FB.init({ xfbml: false, version: 'v21.0' }); window.FB.Event.subscribe('xfbml.ready', function (m) { if (m.type === 'video' && fbW[m.id]) { fbW[m.id](m.instance); delete fbW[m.id]; } }); ok(); };
      x.src = 'https://connect.facebook.net/zh_TW/sdk.js'; x.async = true; x.onerror = function () { clearTimeout(t); no(); }; document.head.appendChild(x);
    }).catch(function () { fbP = null; throw 0; }); return fbP;
  }
  function fbLoad(el, box, v, w, auto, c) {
    if (fbBad) { plain(el, box, v, w, auto, c); return; }
    var t, bad = function () { clearTimeout(t); if (c.seek || el._c !== c || !el.isConnected) return; fbBad = true; var o = box.querySelector('.fbw'); if (o) o.remove(); plain(el, box, v, w, auto, c); };
    t = setTimeout(bad, 10000);
    fbSdk().then(function () {
      if (el._c !== c || !el.isConnected) return; var id = 'fbv' + (++fbN), d = document.createElement('div'); d.className = 'fbw'; d.innerHTML = '<div class="fb-video" id="' + id + '" data-href="https://www.facebook.com/ttvtaigi/videos/' + v.f + '/" data-width="' + Math.max(220, w) + '" data-show-text="false" data-lazy="false"></div>';
      new MutationObserver(function (_, ob) { var f = d.querySelector('iframe'); if (f) { ob.disconnect(); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; f.addEventListener('load', function () { setTimeout(bad, 3500); }); } }).observe(d, { childList: true, subtree: true });
      fbW[id] = function (I) {
        clearTimeout(t); if (el._c !== c || !d.isConnected) return; var on = function (b) { return function () { c.on = b; c.up(); }; };
        I.subscribe('startedPlaying', on(true)); I.subscribe('paused', on(false)); I.subscribe('finishedPlaying', on(false));
        c.play = function () { I.play(); }; c.pause = function () { I.pause(); }; c.seek = function (x) { I.seek(x); };
        if (v.s) I.seek(v.s); /* 臉書伺服器用 Permissions-Policy: autoplay=() 禁止外部啟動有聲播放，第一次一定要在影片上點；播過後才能由進度條的播放鈕控制 */
        c.iv = el._iv = setInterval(function () { c.d = I.getDuration() || 0; c.t = I.getCurrentPosition() || 0; c.up(); }, 250);
      }; box.appendChild(d); window.FB.XFBML.parse(d);
    }, bad);
  }
  function slow(box, v, o) { if (!o.isConnected) return; var b = document.createElement('div'); b.className = 'vfb'; b.innerHTML = '<span>影片還沒載入</span><a href="' + vLink(v) + '" target="_blank" rel="noopener">到原網頁看</a>'; box.appendChild(b); o._b = b; }
  function placeP(el) { // 題目裡空間小：進度條併進上方那一列；全螢幕和影片頁放在影片下方
    var p = el.querySelector('.vpb'), b = el.querySelector('.vbar'), up = el.parentElement.classList.contains('vslot') && !isFull(el); if (!p) return; el.classList.toggle('inl', up);
    if (up && p.parentElement !== b) b.insertBefore(p, b.children[1]); else if (!up && p.parentElement !== el) el.appendChild(p);
  }
  function drawP(el) {
    var c = el._c, r = el.querySelector('.vrg'), b = el.querySelector('.vpb button'); if (!r || !c) return; var x = el._dr ? +r.value : Math.min(c.t, c.d || c.t);
    if (c.d) { r.disabled = false; if (+r.max !== c.d) r.max = c.d; } if (!el._dr) r.value = x; r.style.setProperty('--p', (c.d ? x / c.d * 100 : 0) + '%');
    var t = mmss(Math.floor(x)) + ' / ' + mmss(Math.floor(c.d)), m = el.querySelector('.vtm'); if (m.textContent !== t) { m.textContent = t; r.setAttribute('aria-valuetext', t); }
    if (b._on !== c.on) { b._on = c.on; b.innerHTML = c.on ? VI.pause : VI.play; b.setAttribute('aria-label', c.on ? '暫停' : '播放'); }
  }
  document.addEventListener('input', function (e) { // 飛梭：拖動時畫面跟著跳，放開才定位
    if (e.target.className !== 'vrg') return; var el = e.target.closest('.vid'), c = el._c, n = Date.now(); if (!el._dr) el._wp = c.on; el._dr = 1; clearTimeout(el._dt); el._dt = setTimeout(function () { el._dr = 0; }, 1500); drawP(el); if (c.seek && n - (el._ds || 0) > 300) { el._ds = n; c.seek(+e.target.value, false); }
  });
  document.addEventListener('change', function (e) { if (e.target.className !== 'vrg') return; var el = e.target.closest('.vid'), c = el._c; clearTimeout(el._dt); c.t = +e.target.value; if (c.seek) { c.seek(c.t, true); if (el._wp) c.play(); } el._wp = 0; el._dt = setTimeout(function () { el._dr = 0; }, 400); drawP(el); }); // 播放器回報新位置前先不更新，拖鈕才不會彈回去
  function isFull(el) { return el.classList.contains('big') || document.fullscreenElement === el || document.webkitFullscreenElement === el; }
  /* 左右滑：播放器放在三格捲軸的中間，手指在影片上滑也會帶動捲軸，不必蓋東西在播放器上；停在旁邊那格就換片 */
  function midV(sw) { if (sw && sw.clientWidth) { sw._w = sw.clientWidth; sw.scrollLeft = sw.clientWidth; } }
  function swipe(el) {
    var sw = el.querySelector('.vsw'), t; midV(sw);
    sw.addEventListener('scroll', function () { clearTimeout(t); t = setTimeout(function () { var W = sw.clientWidth, x = sw.scrollLeft; if (!W || !sw.isConnected) return; if (W !== sw._w) { midV(sw); return; } if (x < 2 || x > 2 * W - 2) nextV(el); }, 90); });
    if (window.ResizeObserver) new ResizeObserver(function () { if (sw.clientWidth !== sw._w) midV(sw); }).observe(sw);
  }
  function favL() { return Object.keys(st.fav).filter(function (k) { return k.slice(0, 2) === 'v:' && E.vById[k.slice(2)]; }).reverse().map(function (k) { return E.vById[k.slice(2)]; }); }
  function pickV(k, now) { // 先抽沒看過也沒滑過的，都抽完才重來
    var L = (k === 'fav' ? favL() : k === 'all' ? E.V : E.V.filter(function (v) { return v.k === k; })).filter(function (v) { return (v.f || !E.SER[v.k][3]) && v.id !== now; }), A = L.filter(function (v) { return !st.vr[v.id] && (k === 'fav' || !st.vw[v.id]); });
    if (!A.length) A = L.filter(function (v) { return !st.vr[v.id]; }); if (!A.length) { L.forEach(function (v) { delete st.vr[v.id]; }); A = L; }
    var v = A[Math.floor(Math.random() * A.length)]; if (v) { st.vr[v.id] = 1; save(); } return v;
  }
  function nextV(el) {
    var old = el.dataset.v, v = pickV(RP, old) || pickV(E.vById[old].k, old); if (!v) { midV(el.querySelector('.vsw')); return; } st.vr[old] = 1; save();
    var c = el.closest('.card'), x = vHtml(v); c.querySelector('.vsh h2').innerHTML = x[0]; var sd = c.querySelector('.vside'); sd.innerHTML = x[1]; sd.scrollTop = 0; SK.forEach(function (k) { if (k.el === c) k.key = 'v' + v.id; });
    loadV(el, v, 1); sync();
  }
  function topV() { var k = SK[SK.length - 1]; return k && k.el.querySelector('.vsw') ? k.el.querySelector('.vid') : null; }
  var tx0 = null;
  document.addEventListener('touchstart', function (e) { var t = e.touches[0]; tx0 = e.touches.length === 1 && topV() && sheetIn.contains(e.target) && !e.target.closest('.vsw,.vpb') && t.clientX > 24 && t.clientX < innerWidth - 24 ? [t.clientX, t.clientY] : null; }, { passive: true });
  document.addEventListener('touchend', function (e) { if (!tx0) return; var t = e.changedTouches[0], x = Math.abs(t.clientX - tx0[0]), y = Math.abs(t.clientY - tx0[1]), v = topV(); tx0 = null; if (v && x > 60 && x > y * 2) nextV(v); }, { passive: true }); // 影片以外的地方滑也可以
  window.addEventListener('blur', function () { setTimeout(function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME') { tok++; clr(); try { au.pause(); } catch (e) {} var b = a.closest('.vid'); if (b) saw(b.dataset.v, b); } }, 0); });
  function saw(id, el) { // 看過就記；頁內影片點開播放 20 秒後給 XP，另開原網頁的無法得知看多久，只給 2
    st.vw[id] = 1; save(); if (!el) { gain(2, 'v' + id); return; } el._pl = 1; if (el._t) return;
    el._t = setTimeout(function () { el._t = 0; if (el.isConnected) gain(10, 'v' + id); }, 20000);
  }
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-seen]'); if (a) saw(a.dataset.seen); });
  function reV() { document.querySelectorAll('.vid').forEach(function (e) { if (e.closest('.card[hidden]')) return; placeP(e); if (!isFull(e)) fitV(e); midV(e.querySelector('.vsw')); }); }
  document.addEventListener('fullscreenchange', function () { setTimeout(fitAll, 120); });
  function vCard(v, tag) { return '<button class="vc" data-vid="' + v.id + '"><span class="th">' + '<span>' + E.SER[v.k][0] + '</span><img loading="lazy" alt="" onerror="this.remove()" src="' + (v.k === 'fb' ? 'img/fb/' + v.id + '.webp' : 'https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg') + '"><i class="hb" data-hb="' + v.id + '"' + (st.fav['v:' + v.id] ? '' : ' hidden') + '>' + VI.hrt + '</i></span><span class="in">' + (tag ? '<small style="margin:0">' + tag + '</small>' : '') + '<b>' + (v.k === 'jw' || v.k === 'hn' || v.k === 'tk' ? esc(v.h).replace(' ', '<br>') : v.k === 'sx' || v.k === 'th' ? esc(v.h).replace('」', '」<br>') : esc(v.h)) + '</b>' + (v.t ? '<span class="tl">' + esc(v.t) + '</span>' : '') + '<small>' + E.SER[v.k][1] + (st.vw[v.id] ? '・看過' : '') + '</small></span></button>'; }
  function dayList() { return E.V.filter(function (v) { return v.k !== 'fb' && v.k !== 'nw' && (v.f || !E.SER[v.k][3]) && v.w.length && v.h.length + (v.t || '').length * 0.55 <= 14; }); } // 標題短的才放首頁，說明一行放得下
  function dayVideo() { var L = dayList(); return L.length ? L[hash('v' + day()) % L.length] : null; }
  function vTitle(v) { var g = v.g; return g && g.map(function (x) { return x[0]; }).join('') === v.h ? g.map(function (x) { return x[0].length > 1 && x[0].length < 7 ? '<span class="nw">' + esc(x[0]) + '</span>' : esc(x[0]); }).join('') : esc(v.h); } // 標題不從詞中間斷行
  function vHtml(v) {
    var ws = v.w.map(byId).filter(Boolean), seg = v.g ? v.g.filter(function (g) { return g.length > 2; }) : [];
    return [vTitle(v) + (v.t ? ' <span class="tl vtl">' + esc(v.t).split(' ').map(function (x) { return '<span class="nw">' + x + '</span>'; }).join(' ') + '</span>' : ''),
      (ws.length ? '<div class="list">' + ws.map(function (w) { return item(w); }).join('') + '</div>' : '') + (seg.length ? '<div class="pair">' + seg.map(function (g) { return '<button data-pen="' + esc(g[0] + '|' + g[1]) + '">' + esc(g[0]) + ' <span class="tl">' + esc(g[1]) + '</span></button>'; }).join('') + '</div>' : '') +
      '<p class="note"><span class="nw">來源：<a href="' + esc(E.SER[v.k][2]) + '" target="_blank" rel="noopener" style="color:inherit">' + E.SER[v.k][1] + '</a>，</span><span class="nw">著作權屬原單位。</span>' + rpB() + '</p>'];
  }
  function openVideo(v, rp) { // rp＝隨機播放的範圍，由「隨機播放」鈕進來才自動播
    if (!v) return; var x = vHtml(v);
    if (!addSheet('v' + v.id, '影片', '<div class="vsh"><h2>' + x[0] + '</h2><div class="vs"></div><div class="vside">' + x[1] + '</div></div>')) return;
    RP = rp || (view === 'video' && VK === 'fav' ? 'fav' : v.k);
    mountV(sheetIn.querySelector('.vs'), v, !!rp); sheetIn.querySelector('.close').focus({ preventScroll: true });
    if ((st.opt.sw || 0) < 3) { st.opt.sw = (st.opt.sw || 0) + 1; save(); toast('左右滑動，隨機換下一支'); }
  }
  function favBn() { var m = favL().length; return '<button class="btn w" data-go="video" data-sub="fav">' + VI.hrt + '我的最愛' + (m ? ' ' + m : '') + '</button>'; }
  function shufBn(k) { return '<button class="btn" data-act="shuf" data-k="' + k + '">' + VI.shuf + '隨機播放</button>'; }
  function vFor(q) { return q.v || (q.w && (E.vOf[q.w.id] || [])[0]) || (q.u && E.vHT[q.u.h + '|' + q.u.t.toLowerCase()]) || null; }
  V.video = function (k, m) {
    if (!E.V.length) { main.innerHTML = '<div class="page"><div class="empty">影片資料沒有載入，請重新整理頁面。</div></div>'; return; }
    var fv = k === 'fav'; if (!fv && !E.SER[k]) k = Object.keys(E.SER)[0]; VK = k; var L = fv ? favL() : E.V.filter(function (v) { return v.k === k; }), all = L.length, seen = L.filter(function (v) { return st.vw[v.id]; }).length, q = V.video.q || '';
    if (q) L = L.filter(function (v) { return v.h.indexOf(q) >= 0 || C.strip(v.t).replace(/[^a-z]/g, '').indexOf(C.strip(q).replace(/[^a-z]/g, '') || '#') >= 0; });
    main.innerHTML = '<div class="page">' + lvCard(1) + '<div class="chips vch">' + Object.keys(E.SER).map(function (x) { return '<button class="chip ' + (x === k ? 'on' : '') + '" data-go="video" data-sub="' + x + '">' + E.SER[x][0] + '</button>'; }).join('') + '</div><div class="row vhd"><h2 class="sec">' + (fv ? '我的最愛' : E.SER[k][1]) + '</h2><span class="nw">共 ' + n(L.length) + ' 支' + (seen ? '，看過 ' + seen + ' 支' : '') + '</span><form class="vfs" id="vfind"><input id="vq" type="search" autocomplete="off" enterkeyhint="search" aria-label="找影片" placeholder="找影片：漢字或臺羅" value="' + esc(q) + '"><button class="btn">找</button></form><div class="vbt">' + (fv ? '' : favBn()) + (all ? shufBn(k) : '') + (fv ? '' : '<a class="btn o" style="text-decoration:none" href="' + esc(E.SER[k][2]) + '" target="_blank" rel="noopener">' + (/youtube/.test(E.SER[k][2]) ? '看頻道' : '看粉專') + '</a>') + '</div></div>' +
      (L.length ? '<div class="vlist">' + L.slice(0, m || 40).map(function (v) { return vCard(v); }).join('') + '</div>' + (L.length > (m || 40) ? '<div><button class="btn o" data-act="more" data-k="' + ((m || 40) + 40) + '">再顯示 40 支</button></div>' : '') : '<div class="empty">' + (all ? (fv ? '我的最愛裡' : '這個系列') + '沒有「' + esc(q) + '」。' : '打開影片，點影片上方的愛心，就會收在這裡。') + '</div>') + '</div>';
  };

  /* ---------- 查詞 ---------- */
  var dictP = null, D = null;
  function dict() {
    if (!dictP) dictP = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'dict.js'; s.onerror = function () { dictP = null; no(); };
      s.onload = function () { D = window.TJD.D.map(function (x) { return { id: x[0], h: x[1], t: x[2], a: x[3], d: x[4], b: C.strip(x[2]).replace(/[^a-z]/g, ''), nt: C.norm(x[2]) }; }); D.by = {}; D.forEach(function (x) { (D.by[x.h] = D.by[x.h] || []).push(x); }); ok(); }; document.head.appendChild(s);
    }); return dictP;
  }
  function find(q) {
    q = q.trim(); if (!q) return [];
    var out = [], got = {}, add = function (x) { if (!got[x.id] && out.length < 60) { got[x.id] = 1; out.push(x); } }, rk = function (x) { return E.byId[x.id] ? 0 : 1; };
    if (/^[A-Za-z0-9\s\-\u00c0-\u024f\u0300-\u036f\u1e00-\u1eff]+$/.test(q)) {
      var m = C.norm(q), b = C.strip(q).replace(/[^a-z]/g, ''), toned = m !== b;
      D.filter(function (x) { return x.nt === m; }).sort(function (a, c) { return rk(a) - rk(c); }).forEach(add);
      if (!toned) { D.filter(function (x) { return x.b === b; }).sort(function (a, c) { return rk(a) - rk(c); }).forEach(add); if (b.length > 2) D.filter(function (x) { return x.b.indexOf(b) === 0; }).sort(function (a, c) { return a.b.length - c.b.length; }).forEach(add); }
      return out;
    }
    (D.by[q] || []).forEach(add); D.filter(function (x) { return x.h.indexOf(q) >= 0; }).sort(function (a, c) { return a.h.length - c.h.length; }).forEach(add);
    return out;
  }
  /* 華語查詢（v26）：先用台語翻譯系統翻成台語，再列出譯文裡每個詞和其他講法的詞條，最後補辭典解說相符的詞 */
  function findZ(q, x) {
    var out = [], got = {}, add = function (w) { if (!got[w.id] && out.length < 60) { got[w.id] = 1; out.push(w); } }, rk = function (w) { return E.byId[w.id] ? 0 : 1; };
    var c = x && x._c, L = c ? (x._mem && c.memory ? window.TaigiMT.reverse(c.memory[1]).tokens : c.tokens).filter(function (t) { return !t.raw && t.tg; }) : [];
    L.forEach(function (t) { var P = D.by[t.tg] || [], tl = C.norm(t.tl || ''); P.filter(function (w) { return w.nt === tl; }).concat(P).slice(0, L.length > 1 ? 1 : 9).forEach(add); });
    if (L.length < 2) {
      if (L[0]) (L[0].alts || []).forEach(function (a) { if (a.src !== 'i' && a.tg !== q) (D.by[a.tg] || []).slice(0, 1).forEach(add); });
      (window.TJD.Z[q] || []).forEach(function (h) { (D.by[h] || []).slice(0, 1).forEach(add); });
      D.filter(function (w) { return w.d === q + '。' || w.d.split(/[。、，]/).indexOf(q) >= 0; }).sort(function (a, b) { return rk(a) - rk(b) || a.d.length - b.d.length; }).forEach(add);
      if (q.length > 1) D.filter(function (w) { return w.d.indexOf(q) >= 0; }).sort(function (a, b) { return a.d.length - b.d.length; }).forEach(add);
    }
    return out;
  }
  function fLang(k) { var z = k === 'z', q = $('fq'); document.querySelectorAll('[data-act=flang]').forEach(function (b) { var on = b.dataset.k === k; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); q.placeholder = z ? '輸入華語，翻成台語' : '台語漢字或臺羅'; q.setAttribute('aria-label', z ? '輸入華語' : '輸入台語漢字或臺羅'); $('find').dataset.k = k; }
  function fList(L) { return '<div class="list">' + L.map(function (x) { return item(x); }).join('') + '</div>'; }
  function runFind() {
    var q = $('fq').value.trim(), fr = $('fr'), z = $('find').dataset.k === 'z' && /[\u3400-\u9fff]/.test(q), my = runFind.n = (runFind.n || 0) + 1; if (!q) { fr.innerHTML = ''; $('fq').focus(); return; }
    var xp = function (L) { if (L.length && runFind.x !== q) { runFind.x = q; gain(3, 'q' + L[0].id, 10); } };
    fr.innerHTML = '<div class="empty">' + (z ? '翻譯並查詢中…' : '查詢中…') + '</div>';
    dict().then(function () {
      if (my !== runFind.n || !fr.isConnected) return; var L;
      if (!z) { L = find(q); xp(L); fr.innerHTML = L.length ? fList(L) : '<div class="empty">查不到台語「' + esc(q) + '」。' + (/[\u3400-\u9fff]/.test(q) ? '<br><button type="button" class="btn" data-act="fz">改用華語查</button>' : '換個拼法再試。') + '</div>'; return; }
      var put = function (x) { var L = findZ(q, x), e = fr.querySelector('.frl'); if (!e) return; xp(L); e.innerHTML = L.length ? '<h2 class="sec">' + (x ? '相關的台語詞' : '翻譯載不到，先列出辭典裡的詞') + '</h2>' + fList(L) : x ? '' : '<div class="empty">翻譯詞庫載入失敗，請檢查網路後再查一次。</div>'; };
      trLoad().then(function () {
        if (my !== runFind.n || !fr.isConnected) return;
        fr.innerHTML = '<h2 class="sec">台語翻譯</h2><div class="tr"><textarea class="trq" hidden></textarea><div class="tro"></div></div><div class="frl"></div>';
        var x = fr.querySelector('.tr'); x._cb = put; x.querySelector('.trq').value = q; trRun(x);
      }, function () { if (my !== runFind.n || !fr.isConnected) return; fr.innerHTML = '<div class="frl"></div>'; put(null); });
    }, function () { if (my === runFind.n) fr.innerHTML = '<div class="empty">詞庫載入失敗，請檢查網路後再查一次。</div>'; });
  }
  function item(x, bx) { return '<div class="it">' + spk(x.a || 'tl:' + x.t, 'sm') + '<button class="m" data-word="' + x.id + '"><b>' + esc(x.h) + '</b><span class="tl">' + esc(x.t) + '</span><span class="z">' + esc(x.d ? (x.d.length > 46 ? x.d.slice(0, 45) + '…' : x.d) : '與華語同詞') + '</span></button>' + (bx || '') + '</div>'; }

  /* ---------- 詞卡 ---------- */
  /* 拼音字卡：聲母、韻母用詹老師自己錄的音，聲調播口訣字，音節與整詞播教育部錄音 */
  function tile(k, a, b, sm) { return a ? '<button class="pt ' + k + '" data-play="' + esc(a) + '"><b class="tl">' + b + '</b><small>' + sm + '</small></button>' : '<span class="pt ' + k + '"><b class="tl">' + b + '</b><small>' + sm + '</small></span>'; }
  /* 教育部台語辭典連結：題庫裡有同字同音的詞條就直達該頁，其餘開辭典查詢頁 */
  function moe(h, t, id) { if (!id && t) { var c = (E.byHan[h] || []).filter(function (x) { return x.t.toLowerCase() === t.toLowerCase(); })[0]; if (c) id = c.id; } return 'https://sutian.moe.edu.tw/zh-hant/' + (id ? 'su/' + id + '/' : 'tshiau/?lui=tai_su&tsha=' + encodeURIComponent(h)); }
  function moeA(h, t, id) { return '<a class="mz" href="' + moe(h, t, id) + '" target="_blank" rel="noopener" title="到教育部台語辭典查「' + esc(h) + '」">' + esc(h) + '</a>'; }
  function sylTable(w) {
    var sd = C.sandhi(w.t, w.h, E.idx.sandhi[w.id] ? 'ok' : ''), many = sd.list.length > 1, h = Array.from(w.h).filter(function (c) { return !/[\s，。！？、]/.test(c); }), al = h.length === sd.list.length, Z = E.Z;
    if (sd.list.length > 8) return '';
    var sh = many && sd.sure;
    return '<h3>拼音字卡<small>點漢字查辭典</small></h3><div class="pz' + (sd.list.length > 2 ? ' m3' : '') + '">' + sd.list.map(function (p, i) {
      var T = C.TONE[p.tone], u = ((window.TJ.U || {})[p.base] || {})[p.tone], f = p.finBare, has = Z.F[f] != null && f !== 'ooh';
      return '<div class="sy' + (many && !i ? ' cur' : '') + '"><div class="tz">' + (p.ini ? tile('pi', 'my:initial/' + p.ini, p.ini, Z.I[p.ini]) : '') + tile('pf', has ? 'my:final/' + f : '', f, (Z.F[f] || '韻母') + (/[ptkh]$/.test(f) ? '・短' : '')) +
        (p.light ? tile('tn', '', '輕', '輕聲') : tile('tn', tnA(p.tone, f), p.tone, T ? T[0] : '')) + '</div><div class="sbr">' + (al ? moeA(h[i], p.s) : '') + '<button class="sb" data-play="' + esc(p.light || !u ? 'tl:' + p.s : u[2]) + '"><span class="tl">' + esc(p.s) + '</span>' + I.spk + '</button></div>' +
        (sh && !p.light && p.to !== p.tone ? '<span class="sd">在詞裡唸第 ' + p.to + ' 調' + contour(p.to, '#c62828') + '</span>' : '') + '</div>';
    }).join('') + '</div><button class="btn o sp1" data-act="spell">拼給我聽</button>'; // 沒把握的詞，「以錄音為準」寫在變調說明裡
  }
  /* 變調規則動畫（版面與紅箭頭沿用詹老師 spell 網站）：本調轉紅，紅色由箭尾刷到箭頭，指向變調後的調號；多音節輪流播 */
  var SDV = { h: 388, N: { 1: [100, 62], 2: [300, 62], 4: [500, 62], 5: [205, 200], 7: [100, 338], 3: [300, 338], 8: [500, 338] }, m: 200, L: 116, d: [151, 270, 40], t: [176, 206, 236] };
  function sdArr(v) { var a = v.N[1][1], b = v.N[7][1]; return [[1, 7, 100, v.m, 0, v.L], [2, 1, 200, a, 90, 60], [3, 2, 300, v.m, 180, v.L], [4, 2, 400, a, 90, 60], [4, 8, 514, v.m, 0, v.L], [5, 7, v.d[0], v.d[1], 45, v.d[2]], [7, 3, 200, b, -90, 60], [8, 3, 400, b, 90, 60], [8, 4, 486, v.m, 180, v.L]]; }
  var SDA = sdArr(SDV);
  function sdTo(p) { var h = /h$/.test(p.finBare); return { 1: 7, 2: 1, 3: 2, 4: h ? 2 : 8, 5: 7, 7: 3, 8: h ? 3 : 4 }[p.tone] || 0; }
  function sdSvg(x) { return sdOne(x, SDV); }
  /* 全部規則的總圖（發音頁、第 14 課）：九條箭頭輪流亮，點哪一條就停在哪一條 */
  var SDR = [[1, 7], [7, 3], [3, 2], [2, 1], [5, 7], [4, 8, 'p、t、k'], [8, 4, 'p、t、k'], [4, 2, 'h'], [8, 3, 'h']];
  function sdaCap(i) { var r = SDR[i]; return (r[2] ? '字尾 ' + r[2] + '：' : '') + '第 ' + r[0] + ' 調變第 ' + r[1] + ' 調'; }
  function sdaBox() { return '<div class="sda" data-i="0"><div class="sdg">' + sdSvg({ n: 1, to: 7, a: 1 }) + '</div><p class="sdac" aria-live="off">' + sdaCap(0) + '</p><div class="sdab">' + SDR.map(function (r, i) { return '<button data-act="sda" data-k="' + i + '"' + (i ? '' : ' class="on"') + '>' + r[0] + '→' + r[1] + '</button>'; }).join('') + '</div></div>'; }
  function sdaShow(b, i) { var r = SDR[i]; b.dataset.i = i; b.querySelector('.sdg').innerHTML = sdSvg({ n: r[0], to: r[1], a: 1 }); b.querySelector('.sdac').textContent = sdaCap(i); b.querySelectorAll('.sdab button').forEach(function (x, k) { x.classList.toggle('on', k === i); }); }
  setInterval(function () { document.querySelectorAll('.sda:not([data-pin])').forEach(function (b) { if (b.offsetParent && !document.hidden && !b.querySelector('.playing,.load')) sdaShow(b, (+b.dataset.i + 1) % SDR.length); }); }, 3000);
  function sdOne(x, v) {
    var SDN = v.N, ar = sdArr(v).map(function (a) { var on = x.a && a[0] === x.n && a[1] === x.to, L = a[5], d = 'M0 ' + -L / 2 + 'V' + (L / 2 - 4), hd = 'M-11 ' + (L / 2 - 15) + 'L0 ' + (L / 2 - 3) + 'L11 ' + (L / 2 - 15), g = '<path d="' + d + '"/><path d="' + hd + '"/>';
      return '<g transform="translate(' + a[2] + ' ' + a[3] + ') rotate(' + a[4] + ')"><g class="ab">' + g + '</g>' + (on ? '<g class="ar"><path class="al" pathLength="1" d="' + d + '"/><path class="ah" d="' + hd + '"/></g>' : '') + '</g>'; }).join('');
    var nd = Object.keys(SDN).map(function (k) { var c = SDN[k], T = C.TONE[k], on = +k === x.n, to = x.to && x.to !== x.n && +k === x.to; return '<g class="nd' + (on ? ' on' : to ? ' to' : '') + '" data-play="' + tnA(k) + '" transform="translate(' + c[0] + ' ' + c[1] + ')"><title>聽第 ' + k + ' 調「' + TV[k] + '」</title><rect x="-57" y="-41" width="114" height="82" rx="16"/><image href="img/tone/' + k + '.webp" x="-9" y="-31" width="62" height="62"/><text x="-32" y="19">' + k + '</text></g>'; }).join('');
    return '<svg class="sdm" viewBox="38 6 524 ' + v.h + '" role="img" aria-label="變調規則：1 變 7，7 變 3，3 變 2，2 變 1，5 變 7；收 h 的 4 變 2、8 變 3；收 p t k 的 4 和 8 互換">' + ar + '<text class="lb" x="400" y="' + (SDN[1][1] - 18) + '">h</text><text class="lb" x="400" y="' + (SDN[7][1] - 18) + '">h</text>' + ['p', 't', 'k'].map(function (k, i) { return '<text class="lb" x="546" y="' + v.t[i] + '">' + k + '</text>'; }).join('') + nd + '</svg>';
  }
  function sdList(w, sd, h, al) {
    var L = sd.list, one = L.length === 1, aaa = L.length === 3 && h[0] === h[1] && h[1] === h[2];
    return L.map(function (p, i) {
      var g = sdTo(p), c = al ? '「' + h[i] + '」' : p.s + ' ', x = { h: al ? h[i] : p.s, n: p.tone, to: 0, a: 0 };
      if (p.light) { x.n = 0; x.c = c + '唸輕聲，不變調。'; return x; } if (!g) { x.c = c + '是第 ' + p.tone + ' 調，請以錄音為準。'; return x; }
      if (one) { x.to = g; x.a = 1; x.c = '單獨\u2060唸第 ' + p.tone + ' 調；後面還有字，就變第 ' + g + ' 調。'; }
      else if (p.why === '仔前變調') { x.to = p.to; x.a = SDA.some(function (a) { return a[0] === p.tone && a[1] === p.to; }) && g === p.to; x.c = c + '在「仔」前面：' + (p.to === p.tone ? '還是第 ' + p.tone + ' 調。' : '第 ' + p.tone + ' 調變第 ' + p.to + ' 調。'); }
      else if (i === L.length - 1) x.c = c + '在詞尾，唸第 ' + p.tone + ' 調，不變。'; else if (p.why === '輕聲前不變') x.c = c + '後面是輕聲，還是唸第 ' + p.tone + ' 調。';
      else if (aaa && !i && /[1578]/.test(p.tone)) { x.to = 9; x.c = '三疊字 AAA 的第一個字：第 ' + p.tone + ' 調變第 9 調。'; }
      else if (aaa) { x.to = g; x.a = 1; x.c = c + (i ? '在中間' : '是三疊字的第一個字') + '，照原變調規則：第 ' + p.tone + ' 調變第 ' + g + ' 調。'; }
      else { x.to = g; x.a = 1; x.c = sd.sure ? c + '不在詞尾：第 ' + p.tone + ' 調變第 ' + g + ' 調。' : '一般規則：第 ' + p.tone + ' 調變第 ' + g + ' 調。' + '這個詞以錄音為準。'; }
      return x;
    });
  }
  function sdBox(w, sd) {
    if (sd.list.length > 8) return ''; var h = Array.from(w.h).filter(function (c) { return !/[\s，。！？、]/.test(c); }), L = sdList(w, sd, h, h.length === sd.list.length);
    return '<div class="pd"><div class="sdr" data-i="0" data-l="' + esc(JSON.stringify(L)) + '">' + '<div class="sdt"><h3>變調規則</h3>' + (L.length > 1 ? '<div class="sdc">' + L.map(function (x, i) { return '<button data-act="sdp" data-k="' + i + '"' + (i ? '' : ' class="on"') + '>' + esc(x.h) + (x.a || x.to ? '<i>' + x.n + (x.to !== x.n ? '→' + x.to : '') + '</i>' : '<i>' + (x.n || '輕') + '</i>') + '</button>'; }).join('') + '</div>' : '') + '<p class="sdx">' + sdCap(L) + '</p></div><div class="sdg">' + sdSvg(L[0]) + '</div></div></div>';
  }
  /* 字卡、說明、變調圖放同一個等大格子：直式 2 欄（7 字以上 3 欄）、橫式依字數 3～5 欄；剛好排滿，說明沒有格子可放時就排成下面一行 */
  function pbBox(n) {
    var pc = n > 6 ? 3 : 2, lc = [0, 3, 4, 4, 3, 3, 4, 4, 5][n] || 4, f = function (c) { var full = n + 2 <= Math.ceil((n + 1) / c) * c; return [c, Math.ceil((n + 1) / c), full]; }, P = f(pc), L = f(lc);
    return '<div class="pb' + (P[2] ? ' tp' : '') + (L[2] ? ' tl' : '') + (n > 8 ? ' nog' : '') + '" style="--pc:' + P[0] + ';--pr:' + P[1] + ';--lc:' + L[0] + ';--lr:' + L[1] + '">';
  }
  function sdCap(L, i) { return L.map(function (x, k) { return '<span' + (k === (i || 0) ? ' class="on"' : '') + '>' + esc(x.c.replace(/第 (\d) 調/g, '第\u00a0$1\u00a0調')).replace(/詞尾|輕聲|錄音|規則|前面|還有字|為準/g, function (m) { return m.split('').join('\u2060'); }).replace(/[^。；：]+[。；：]?/g, '<b>$&</b>') + '</span>'; }).join(''); } // 每句都先佔位，換句時版面不跳
  function sdShow(b, i) { var L = JSON.parse(b.dataset.l); b.dataset.i = i; b.querySelector('.sdg').innerHTML = sdSvg(L[i]); b.querySelector('.sdx').innerHTML = sdCap(L, i); b.querySelectorAll('.sdc button').forEach(function (x, k) { x.classList.toggle('on', k === i); }); var P = b.closest('.pb'); if (P) P.querySelectorAll('.sy').forEach(function (x, k) { x.classList.toggle('cur', k === i); }); } // 正在說明的那個字，上面的字卡同步亮紅框
  document.addEventListener('click', function (e) { var y = e.target.closest && e.target.closest('.pb .sy'), r = y && y.closest('.pb').querySelector('.sdr'); if (!r || !r.querySelector('.sdc')) return; r.dataset.pin = 1; sdShow(r, [].indexOf.call(y.parentNode.children, y)); }, true); // 點哪張字卡就看哪個字的變調
  setInterval(function () { document.querySelectorAll('.sdr:not([data-pin])').forEach(function (b) { if (!b.offsetParent || document.hidden || (b.closest('.pb') || b).querySelector('.playing,.load')) return; var n = b.querySelectorAll('.sdc button').length; if (n > 1) sdShow(b, (+b.dataset.i + 1) % n); }); }, 3600);

  function dfH(w, c) { return '<p class="' + c + '">' + (w.pos ? '<span class="pos">' + esc(w.pos) + '</span>' : '') + (w.d ? esc(w.d) : '與華語同詞，重點在發音。') + '</p>'; } // df2：寬螢幕把解釋放在詞的右邊，省下一整列
  function wordHtml(w, o) {
    o = o || {}; var c = E.byId[w.id], sd = C.sandhi(w.t, w.h, E.idx.sandhi[w.id] ? 'ok' : ''), acc = (window.TJ.acc || {})[w.id], a = w.a || 'tl:' + w.t;
    var exs = c ? c.s.slice(0, o.teach ? 1 : 3) : [], ac = '';
    if (acc && !o.teach) { var m = {}; acc.forEach(function (v, i) { (m[v] = m[v] || []).push(window.TJ.accH[i]); }); ac = '<h3>各地唸法</h3><div class="tags">' + Object.keys(m).map(function (k) { return '<span><b class="tl">' + esc(k) + '</b> ' + m[k].join('、') + '</span>'; }).join('') + '</div>'; }
    return '<div class="wd' + (exs.length || ac ? '' : ' noex') + '" data-t="b"><div class="wh"><span class="hz">' + moeA(w.h, w.t, w.id) + '</span><span class="tl">' + esc(w.t) + '</span>' + dfH(w, 'df2') + '<span class="sp">' + spk(a) + '<button class="btn o" data-act="slow" aria-pressed="' + !!st.opt.slow + '">' + (st.opt.slow ? '慢速中' : '慢速') + '</button><button class="btn trb" data-act="trans">翻譯</button>' + (c ? favBtn('w' + w.id) : '') + (o.teach ? '' : rpB()) + '</span></div>' +
      dfH(w, 'df') +
      '<div class="wtabs">' + [['b', '拼音'], ['a', '例句'], ['c', '跟讀'], ['t', '翻譯']].map(function (t) { return t[0] !== 'a' && sd.list.length > 8 ? '' : '<button class="chip' + (t[0] === 'b' ? ' on' : '') + '" data-act="wtab" data-k="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="cols">' + pbBox(sd.list.length) + '<div class="p1">' + sylTable(w) + '</div>' + sdBox(w, sd) + (ac ? '<div class="ac">' + ac + '</div>' : '') + '</div><div class="pa">' + (exs.length ? '<h3>例句</h3>' + exs.map(function (i) { var s = E.S[i]; return '<div class="ex">' + spk(s.a, 'sm') + '<div>' + sent(s.g) + '<p>' + esc(s.z) + '</p></div></div>'; }).join('') : '') + '</div></div>' +
      trBox(w, c) + vBtns(w) + (sd.list.length <= 8 ? micBox(w, sd, a) : '') +
      (o.teach ? '' : '<p class="note">' + (w.id ? '<a href="https://sutian.moe.edu.tw/zh-hant/su/' + w.id + '/" target="_blank" rel="noopener" style="color:inherit">看教育部辭典原頁</a>' : '辭典沒有這個詞條，發音由單字錄音組合。') + '</p>') + '</div>';
  }
  /* ---------- 翻譯（v9）：引擎與詞庫直接取用詹老師「台語翻譯系統」，用到才載入，那邊每週更新這裡自動跟上 ---------- */
  var TRB = 'https://cyril-mingdao.github.io/taigi-translate/', trP = null, trNum = false, TRS = ['你吃飽了嗎？', '今天天氣很好，我想要去海邊。', '我們一起去公園玩好不好？', '這個多少錢？太貴了！'];
  function trJs(f) { return new Promise(function (ok, no) { var e = document.createElement('script'); e.src = TRB + f; e.onload = ok; e.onerror = function () { e.remove(); no(); }; document.head.appendChild(e); }); }
  function trLoad() {
    if (!trP) trP = Promise.all([trJs('dict.js'), trJs('taigi-mt.js')]).then(function () {
      window.TaigiMT.init(window.TAIGI_DICT); window.TAIGI_DICT = null; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = TRB + 'fonts/tauhu.css'; document.head.appendChild(l);
      var again = function () { document.querySelectorAll('.tr').forEach(function (x) { if (x._c && !x._touch) trRun(x, 1); }); };
      trJs('sent.js').then(function () { window.TaigiMT.addSentences(window.TAIGI_SENT); window.TAIGI_SENT = null; again(); }, function () {});
      trJs('itaigi.js').then(function () { window.TaigiMT.addItaigi(window.TAIGI_IT); window.TAIGI_IT = null; }, function () {});
    }, function (e) { trP = null; throw e; });
    return trP;
  }
  function trBox(w, c) {
    var z = c && c.s.length ? E.S[c.s[0]].z : ''; if (!z || z.length > 40) z = TRS[(w.id || 0) % TRS.length];
    return '<div class="tr"><form class="trf"><button type="button" class="chip trd" data-act="trdir" title="切換翻譯方向">華→台</button><textarea class="trq" rows="1" maxlength="40" autocomplete="off" enterkeyhint="go" aria-label="輸入要翻譯的句子">' + esc(z) + '</textarea><button type="button" class="trm" data-act="trmic" title="語音輸入（講華語）" aria-label="語音輸入"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3" fill="currentColor"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg></button><button class="btn">翻譯</button></form><div class="tro"></div></div>';
  }
  function trOpen(d) { var x = d.querySelector('.tr'); if (!x._c) trRun(x); }
  function trDir(x) { x.querySelector('.trd').textContent = x._rev ? '台→華' : '華→台'; x.querySelector('.trm').hidden = !!x._rev; }
  function trRun(x, bg) {
    var q = x.querySelector('.trq').value.trim(), o = x.querySelector('.tro'), my = x._n = (x._n || 0) + 1; if (!q) { x._c = null; o.innerHTML = '<p class="trw">先輸入要翻譯的句子。</p>'; fitAll(); return; }
    if (!bg && !window.TaigiMT) o.innerHTML = '<p class="trw">翻譯詞庫載入中…</p>';
    trLoad().then(function () { if (my !== x._n) return; var T = window.TaigiMT; x._c = x._rev ? T.reverse(q) : T.translate(q); x._zh = x._rev ? x._c.zh : q; x._c.zh = x._zh; x._mem = !!x._c.memory; x._i = -1; x._touch = !bg && x._used; trDraw(x); },
      function () { if (my !== x._n) return; o.innerHTML = '<p class="trw">翻譯詞庫載入失敗，請檢查網路後再按一次「翻譯」。</p>'; fitAll(); });
  }
  function trHan(x) { var c = x._c; return c ? x._mem && c.memory ? c.memory[1] : c.han : ''; }
  function trTl(x) { var c = x._c; return c ? x._mem && c.memory ? c.memory[2] || window.TaigiMT.romanize(c.memory[1]) : c.tl : ''; }
  function trT(t) { return trNum ? window.TaigiMT.toNumeric(t) : t; }
  /* 整句臺羅照字數分回各詞；分不回去就整句顯示，不亂配 */
  function trSplit(L, tl) {
    var S = [], m, re = /(-{0,2})([A-Za-z\u00c0-\u024f\u0300-\u036f\u1e00-\u1eff\u207f]+)/g, k = 0, tot = 0, cn = function (h) { return (h.match(/[\u2e80-\u9fff\uf900-\ufaff]|[\ud840-\ud8ff][\udc00-\udfff]/g) || []).length; };
    while (m = re.exec(tl)) S.push(m); L.forEach(function (t) { tot += t.raw ? 0 : cn(t.tg); }); if (tot !== S.length) return null;
    return L.map(function (t) { if (t.raw) return ''; return S.slice(k, k += cn(t.tg)).map(function (a, i) { return (i || a[1] === '--' ? a[1] || ' ' : '') + a[2]; }).join(''); });
  }
  function trGlue(L, f) { var o = []; L.forEach(function (t, i) { var h = f(t, i); if (!h) return; if (t.raw && o.length) o[o.length - 1].push(h); else o.push([h]); }); return o.map(function (a) { return a.length > 1 ? '<span class="gk">' + a.join('') + '</span>' : a[0]; }).join(''); }
  function trFit() { document.querySelectorAll('.trq').forEach(function (q) { if (!q.offsetParent) return; q.rows = 1; if (q.scrollHeight > q.clientHeight + 2) q.rows = 2; }); }
  function trFit2() { var up = 0; document.querySelectorAll('.trq').forEach(function (q) { if (q.offsetParent && q.rows < 4 && q.scrollHeight > q.clientHeight + 2) { q.rows++; up = 1; } }); return up; } // 句子放不下就變兩行，看得到整句
  function trDraw(x) {
    var c = x._c, T = window.TaigiMT, o = x.querySelector('.tro'), mem = x._mem && c.memory, L = mem ? T.reverse(c.memory[1]).tokens : c.tokens, P = trSplit(L, trTl(x)), s;
    if (!P && !mem) P = L.map(function (t) { return t.tl; });
    s = P ? '<div class="sent trs">' + trGlue(L, function (t, i) { return t.raw ? '<span class="gw p">' + esc(t.tg) + '</span>' : !t.tg ? '' : '<button type="button" class="gw' + (i === x._i ? ' on' : '') + (!mem && t.alts && t.alts.length > 1 ? ' al' : '') + '" data-act="trpick" data-i="' + i + '">' + esc(t.tg) + '<span class="tl">' + esc(trT(P[i])) + '</span></button>'; }) + '</div>' : '<div class="sent trs"><span class="gw p">' + esc(trHan(x)) + '<span class="tl">' + esc(trT(trTl(x))) + '</span></span></div>';
    if (x._rev) s += '<p class="trz"><b>華語</b>' + esc(c.zh || '') + '</p>';
    var t = L[x._i], url = 'https://hapsing.ithuan.tw/bangtsam?taibun=' + encodeURIComponent(trTl(x).replace(/\s+/g, ' ').trim());
    if (t) { var al = mem ? [] : (t.alts || []).map(function (a, k) { return [a, k]; }).filter(function (a) { return a[0].tg; }).slice(0, 6); s += '<div class="trc"><b>' + esc(t.tg) + '</b><button type="button" class="chip on" data-pen="' + esc(t.tg + '|' + P[x._i].replace(/^-+/, '')) + '">看詞卡</button><a class="chip" href="' + moe(t.tg, P[x._i]) + '" target="_blank" rel="noopener">查辭典</a>' + (al.length > 1 ? '<span>換講法</span>' + al.map(function (a) { return '<button type="button" class="chip' + (a[0].tg === t.tg ? ' cu' : '') + '" data-act="trset" data-k="' + a[1] + '">' + esc(a[0].tg) + (a[0].src === 'i' ? '<small>網友</small>' : '') + '</button>'; }).join('') : '') + '</div>'; }
    s += '<div class="trb2"><button type="button" class="chip on" data-act="trsay">▶ 逐詞錄音</button><button type="button" class="chip" data-act="trit" data-u="' + esc(url) + '">▶ 整句合成音</button><a class="chip" href="' + esc(url) + '" rel="noopener" title="下載整句語音 MP3（意傳科技）">下載語音</a><button type="button" class="chip" data-act="trcopy" data-k="h">複製漢字</button><button type="button" class="chip" data-act="trcopy" data-k="t">複製臺羅</button><button type="button" class="chip" data-act="trnum">' + (trNum ? '改調符' : '改數字調') + '</button>' + (c.memory ? '<button type="button" class="chip" data-act="trmem">' + (mem ? '改逐詞翻譯' : '改辭典例句') + '</button>' : '') + '</div>';
    if (!t) { var ex = T.examples(L.filter(function (k) { return !k.raw && k.tg; }).map(function (k) { return k.tg; }).sort(function (a, b) { return b.length - a.length; }), 2, 1).filter(function (r) { return r[1] !== trHan(x) && r[1].length <= 24; })[0]; if (ex) s += '<div class="ex tre">' + (ex[3] ? spk(ex[3], 'sm') : '') + '<div><div class="h">' + esc(ex[1]) + '</div><div class="tl">' + esc(trT(ex[2] || T.romanize(ex[1]))) + '</div><p>' + esc(ex[0]) + '</p></div></div>'; }
    o.innerHTML = s + '<p class="trw">' + (mem ? '<b>這句是教育部辭典例句。</b>' : '機器翻譯不會百分之百正確，') + (mem ? '' : '<b>請校對後再使用。</b>') + '<b>點詞聽發音，還能看詞卡、換講法。</b></p>'; if (x._cb) x._cb(x); fitAll();
  }
  function trWord(x) { // 點翻譯句裡的詞：先播教育部整詞錄音，查無才用 snd-plus 組合
    var b = x.querySelector('.trs .gw.on'); if (!b) return; var h = b.firstChild.nodeValue, i = +b.dataset.i, c = x._c, mem = x._mem && c.memory, L = mem ? window.TaigiMT.reverse(c.memory[1]).tokens : c.tokens, P = trSplit(L, trTl(x)), t = String(P ? P[i] : L[i].tl).trim().replace(/^-+/, ''), lo = t.toLowerCase(), eq = function (w) { return w.t.toLowerCase() === lo && w.a; };
    var w = (E.byHan[h] || []).filter(eq)[0] || (D && D.by[h] || []).filter(eq)[0]; play(w ? w.a : E.single[h + '|' + lo] || 'tl:' + t, b);
  }
  function trCopy(t) { if (!t) return; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).catch(function () { var a = document.createElement('textarea'), ok; a.value = t; document.body.appendChild(a); a.select(); ok = document.execCommand('copy'); a.remove(); if (!ok) throw 0; }).then(function () { toast('已複製'); }, function () { toast('複製失敗，請長按文字自行選取'); }); }
  function trIt(b) { // 意傳科技「媠聲」整句合成，免費展示服務，一分鐘約 3 句；同一句重聽用瀏覽器快取
    if (b.classList.contains('playing')) { tok++; clr(); au.pause(); return; } var my = ++tok; clr(); try { au.pause(); } catch (e) {} cur = b; b.classList.add('load'); au.src = b.dataset.u; au.playbackRate = au.defaultPlaybackRate = st.opt.slow ? 0.72 : 1;
    var bad = function (e) { if (my !== tok || e && e.name === 'AbortError') return; clr(); toast('整句語音一分鐘約可合成 3 句，請稍等再試'); };
    au.onplaying = function () { if (my === tok && cur) { cur.classList.remove('load'); cur.classList.add('playing'); } }; au.onended = function () { if (my === tok) clr(); }; au.onerror = function () { bad(); }; var p = au.play(); if (p && p.catch) p.catch(bad);
  }
  var trR = null;
  function trMic(b) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition, x = b.closest('.tr'), q = x.querySelector('.trq'); if (!SR) { toast('這個瀏覽器不支援語音輸入，請用 Chrome、Edge 或 Safari'); return; } if (trR) { trR.stop(); return; }
    tok++; clr(); try { au.pause(); } catch (e) {} trR = new SR(); trR.lang = 'zh-TW'; trR.interimResults = true; var fin = false;
    trR.onresult = function (e) { var t = ''; for (var i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = true; } q.value = t.slice(0, 40); };
    trR.onerror = function (e) { toast({ 'not-allowed': '沒有麥克風權限，請允許使用麥克風', 'service-not-allowed': '沒有麥克風權限，請允許使用麥克風', 'no-speech': '沒有聽到聲音，請再試一次', 'audio-capture': '找不到麥克風', network: '語音輸入需要連上網路' }[e.error] || '語音輸入失敗，請改用打字'); };
    trR.onend = function () { trR = null; b.classList.remove('rec'); if (fin && x.isConnected) trRun(x); }; try { trR.start(); b.classList.add('rec'); } catch (e) { trR = null; toast('語音輸入開不起來，請改用打字'); }
  }
  function vBtns(w) { var L = (E.vOf[w.id] || []).slice(0, 4); return L.length ? '<div class="vw"><h3>影片</h3><div class="pair">' + L.map(function (v) { return '<button data-vin="' + v.id + '">▶ ' + E.SER[v.k][0] + '</button>'; }).join('') + '</div></div>' : ''; }
  function addSheet(key, name, html) { // 疊一張；已經開過的就退回那一張。下面那張只藏起來，影片、分頁、捲動位置都還在
    for (var i = 0; i < SK.length; i++) if (SK[i].key === key) { while (SK.length > i + 1) popSheet(); sync(); return false; }
    tok++; clr(); try { au.pause(); } catch (e) {} stopRec(); hush();
    var f = document.activeElement, n = SK.length, c = document.createElement('div'); if (n) { sheetIn.hidden = true; sheetIn.id = ''; }
    c.className = 'card' + (n ? ' bk' : ''); c.id = 'sheetIn';
    c.innerHTML = '<div class="sbar">' + (n ? '<button class="close back" data-act="back">← 返回<span>' + SK[n - 1].name + '</span></button>' : '') + '<button class="close" data-act="close">關閉</button></div>' + html;
    sheet.appendChild(c); sheetIn = c; sheet.hidden = false; sheet.setAttribute('aria-label', name); SK.push({ key: key, name: name, el: c, f: f }); sync(); return true;
  }
  function popSheet() {
    var L = SK.pop(); if (!L) return; stopRec(); tok++; clr(); try { au.pause(); } catch (e) {} L.el.remove(); var t = SK[SK.length - 1];
    if (t) { sheetIn = t.el; sheetIn.id = 'sheetIn'; sheetIn.hidden = false; sheet.setAttribute('aria-label', t.name); fitAll(); } else sheet.hidden = true;
    if (L.f && L.f.isConnected && L.f.focus) L.f.focus({ preventScroll: true });
  }
  function closeSheet() { while (SK.length > 1) { var t = SK.splice(SK.length - 2, 1)[0]; t.el.remove(); SK[SK.length - 1].f = t.f; } popSheet(); }
  function hush() { document.querySelectorAll('.vid').forEach(function (e) { // 開詞卡時先停影片，才聽得到發音：能控制的就暫停在原處，不能控制的才重新載入
    if (!e._pl) return; e._pl = 0; clearTimeout(e._t); e._t = 0; if (e._c && e._c.pause) { e._c.pause(); return; } var f = e.querySelector('iframe'); if (f) f.replaceWith(f.cloneNode()); /* 換新的而不是改 src，才不會多一筆瀏覽紀錄 */ }); }
  function openWord(w) {
    if (!w || !addSheet('w' + w.h + '|' + w.t, '詞卡', wordHtml(w))) return; bindMic(sheetIn); fitAll();
    var pb = sheetIn.querySelector('.sp .spk'); if (pb) play(pb.dataset.play, pb); /* 點讀：開字卡就發音 */ sheetIn.querySelector('.close').focus({ preventScroll: true }); gain(1, 'c' + (w.id || w.h + w.t));
  }
  function byId(id) { return E.byId[id] || (D || []).find(function (x) { return x.id == id; }); }
  function pen(k) {
    var i = k.indexOf('|'), h = k.slice(0, i), t = k.slice(i + 1), lo = t.toLowerCase(), eq = function (x) { return x.t.toLowerCase() === lo; };
    var c = (E.byHan[h] || []).filter(eq)[0]; if (c) return openWord(c);
    var zw = E.zc.filter(function (x) { return x.h === h && x.t === t; })[0], fb = { id: 0, h: h, t: t, a: E.single[h + '|' + lo] || (zw && zw.a) || 0, d: '' };
    toast('查詢中…'); dict().then(function () { $('toast').hidden = true; var L = D.by[h] || [], x = L.filter(eq)[0]; if (!x) { fb.d = zw ? zw.z : '（辭典沒有單獨收這個詞）'; } openWord(x || fb); }, function () { fb.d = zw ? zw.z : '（詞庫載入失敗，只能先聽發音）'; openWord(fb); });
  }

  /* ---------- 跟讀：錄音＋評分（score.js，與點讀筆同一套）＋音高線 ---------- */
  var R = null, myA = null;
  function micAllowed() { var p = document.permissionsPolicy || document.featurePolicy; try { if (p && p.allowsFeature && !p.allowsFeature('microphone')) return false; } catch (e) {} return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
  function micBox(w, sd, a) {
    var tgt = sd.list.map(function (p) { return sd.sure || sd.list.length === 1 ? (p.light ? 0 : p.to) : (p.light ? 0 : -1); });
    if (!micAllowed()) return '<div class="mic"><h3>跟讀評分</h3><p>這個視窗不能用麥克風。' + (window.top !== window ? '<a href="' + esc(location.href) + '" target="_blank" rel="noopener">開新分頁</a>就能錄音；' : '') + '也可以先聽、再大聲唸三次。</p></div>';
    return '<div class="mic" data-w="' + esc(w.h) + '" data-tgt="' + tgt.join(',') + '" data-n="' + sd.list.length + '" data-a="' + esc(a) + '"><h3>跟讀評分</h3><div class="row">' + '<button class="btn o" data-play="' + esc(a) + '">聽原音</button><button class="btn" data-act="rec">錄我的聲音</button><button class="btn o" data-act="mine" hidden>聽我的</button></div><div class="sc" hidden></div><canvas hidden></canvas><p class="note"></p></div>';
  }
  var MICTIP = '按下開始錄，再按一次結束。錄音只留在這個頁面，不會上傳。';
  function bindMic(root) { var b = root.querySelector('.mic .note'); if (b) b.textContent = MICTIP; }
  function stopRec() { if (trR) { try { trR.abort(); } catch (e) {} }  if (R && R.mr && R.mr.state === 'recording') { try { R.mr.stop(); } catch (e) {} } if (R && R.stream) R.stream.getTracks().forEach(function (t) { t.stop(); }); }
  function rec1(btn) {
    var box = btn.closest('.mic'), note = box.querySelector('.note');
    if (R && R.mr && R.mr.state === 'recording') { R.mr.stop(); return; }
    btn.disabled = true; note.textContent = '等待麥克風…'; tok++; clr(); try { au.pause(); } catch (e) {}
    navigator.mediaDevices.getUserMedia({ audio: true }).then(function (sm) {
      if (!box.isConnected) { sm.getTracks().forEach(function (t) { t.stop(); }); return; }
      var ch = [], mr = new MediaRecorder(sm); R = { mr: mr, stream: sm };
      mr.ondataavailable = function (e) { if (e.data.size) ch.push(e.data); };
      mr.onstop = function () {
        sm.getTracks().forEach(function (t) { t.stop(); }); clearTimeout(R && R.t); if (!box.isConnected) return;
        btn.textContent = '重錄'; btn.classList.remove('rec'); var bl = new Blob(ch, { type: mr.mimeType }); if (box._u) URL.revokeObjectURL(box._u); box._u = URL.createObjectURL(bl); box.querySelector('[data-act=mine]').hidden = false;
        var AC = window.AudioContext || window.webkitAudioContext, ac = new AC();
        bl.arrayBuffer().then(function (b) { return ac.decodeAudioData(b); }).then(function (buf) { drawPitch(box, pitch(buf.getChannelData(0), buf.sampleRate)); ac.close(); judge(box, buf); }, function () { note.textContent = '錄好了，可以點「聽我的」比較；這段錄音無法評分，請再錄一次。'; });
      };
      mr.start(); btn.disabled = false; btn.textContent = '唸完了'; btn.classList.add('rec'); note.textContent = '錄音中，請唸出這個詞。'; R.t = setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 6000);
    }).catch(function (e) { btn.disabled = false; note.textContent = e && e.name === 'NotAllowedError' ? '麥克風沒有開放。請點網址列左邊的圖示，允許麥克風後再試。' : e && e.name === 'NotFoundError' ? '找不到麥克風，請接上後再試。' : '麥克風無法使用（' + (e && e.name || '不明原因') + '）。'; });
  }
  /* 評分：節奏音量走勢 50%、音節數量 30%、聲音長度 20%；沒有整詞範例音的詞只畫音高線 */
  function toRec(box) { var d = box.closest('.wd'); if (!d) return; d.dataset.t = 'c'; d.querySelectorAll('.wtabs .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.k === 'c'); }); } // 分數出來後字卡可能改成分頁，要停在跟讀這一頁
  function judge(box, buf) {
    var e = box.querySelector('.sc'), S = window.TJScore, n = +box.dataset.n; e.hidden = false; e.className = 'sc'; e.innerHTML = '<p>正在比對聲音…</p>';
    if (!S) { e.innerHTML = '<p>評分程式沒有載入，請重新整理網頁。</p>'; return; }
    var f = S.features(S.mono(buf), buf.sampleRate), mx = Math.max.apply(null, [0].concat(f.rms));
    if (f.rms.length < 8 || mx < 0.008) { e.innerHTML = '<p>聲音太小或太短，這次不評分。請靠近麥克風再錄一次。</p>'; fitAll(); return; }
    S.ref(box.dataset.a).then(function (r) {
      if (!box.isConnected) return; if (!r) { e.innerHTML = '<p>這個詞沒有整詞的範例錄音，所以不評分，請看音高線。</p>'; toRec(box); fitAll(); if (!box.querySelector('canvas').hidden) drawPitch(box, box._p); return; }
      var j = S.judge(f, r, n); box._j = j; e.className = 'sc ' + j.lv;
      e.innerHTML = '<div class="st"><b>' + j.total + '<small> 分</small></b><span>' + j.say + '</span></div>' + ['節奏音量', '音節數量', '聲音長度'].map(function (t, i) { return '<div class="si ' + (j.s[i] >= 70 ? 'ok' : j.s[i] >= 40 ? 'mid' : 'low') + '"><b>' + t + '</b><span>' + j.tip[i] + '</span><em>' + j.s[i] + '</em></div>'; }).join(''); toRec(box); fitAll(); if (!box.querySelector('canvas').hidden) drawPitch(box, box._p); box.querySelector('.note').textContent = '分數比的是聲音像不像，不判斷單字對錯。' + (box.querySelector('canvas').hidden ? '' : box.dataset.tgt.indexOf('-1') < 0 ? '聲調看音高線：黃線是標準走向，黑線是你的聲音。' : '黑線是你的聲音高低。'); fitAll();
    }, function () { if (box.isConnected) { e.innerHTML = '<p>讀不到範例的比對資料，請檢查網路後再錄一次。</p>'; fitAll(); } });
  }
  /* 自相關求基頻，回傳 [時間, 半音或 null]；能量太小或不像週期波的片段留空 */
  function pitch(x, sr) {
    var k = Math.max(1, Math.floor(sr / 12000)), y = [], i, j; for (i = 0; i + k <= x.length; i += k) { var s = 0; for (j = 0; j < k; j++) s += x[i + j]; y.push(s / k); } sr /= k;
    var N = Math.floor(sr * 0.04), hop = Math.floor(sr * 0.01), lo = Math.floor(sr / 420), hi = Math.floor(sr / 75), F = [], mx = 0;
    for (i = 0; i + N + hi < y.length; i += hop) { var e = 0; for (j = 0; j < N; j++) e += y[i + j] * y[i + j]; e = Math.sqrt(e / N); mx = Math.max(mx, e); F.push([i, e]); }
    var out = F.map(function (f) {
      if (f[1] < mx * 0.12 || f[1] < 0.003) return null; var r = [], bi = 0, b = 0;
      for (var L = lo; L <= hi; L++) { var a = 0, p = 0, q = 0; for (j = 0; j < N; j++) { var u = y[f[0] + j], v = y[f[0] + j + L]; a += u * v; p += u * u; q += v * v; } r[L] = a / Math.sqrt(p * q + 1e-12); if (r[L] > b) { b = r[L]; bi = L; } }
      if (b < 0.6) return null; for (L = lo + 1; L < bi; L++) if (r[L] > b * 0.92 && r[L] >= r[L - 1] && r[L] >= (r[L + 1] || 0)) { bi = L; break; } return 12 * Math.log2(sr / bi / 100);
    });
    var g = out.filter(function (v) { return v !== null; }).sort(function (a, b) { return a - b; }), md = g[g.length >> 1]; out = out.map(function (v) { return v === null || Math.abs(v - md) > 11 ? null : v - md; });
    var a = out.findIndex(function (v) { return v !== null; }), z = out.length - 1; while (z > a && out[z] === null) z--; return a < 0 ? [] : out.slice(a, z + 1);
  }
  function drawPitch(box, f) {
    var c = box.querySelector('canvas'), note = box.querySelector('.note'); if (f.filter(function (v) { return v !== null; }).length < 6) { c.hidden = true; note.textContent = '聲音太小或太短，畫不出音高線，請靠近麥克風再錄一次。'; return; }
    c.hidden = false; box._p = f; toRec(box); fitAll(); var dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr); g.lineCap = 'round';
    var T = box.dataset.tgt.split(',').map(Number), known = T.every(function (t) { return t >= 0; }), i;
    if (known) { g.strokeStyle = '#FFD400'; g.lineWidth = 14; T.forEach(function (t, i) { var p = t ? C.TONE[t][1] : [2, 2], s = t === 4 || t === 8 ? 0.55 : 0.8, x0 = (i + 0.1) / T.length * W, x1 = (i + 0.1 + s) / T.length * W, y = function (v) { return H - 16 - (v - 1) / 4 * (H - 32); }; g.beginPath(); g.moveTo(x0, y(p[0])); g.lineTo(x1, y(p[1])); g.stroke(); }); }
    var v = f.filter(function (z) { return z !== null; }).sort(function (a, b) { return a - b; }), lo = v[Math.floor(v.length * 0.04)], hi = v[Math.floor(v.length * 0.96)], sp = Math.max(6, hi - lo), mid = (hi + lo) / 2;
    g.strokeStyle = '#111'; g.lineWidth = 4; var on = false; g.beginPath(); for (i = 0; i < f.length; i++) { if (f[i] === null) { on = false; continue; } var X = 8 + i / f.length * (W - 16), Y = Math.max(5, Math.min(H - 5, H / 2 - (f[i] - mid) / sp * (H - 32))); if (on) g.lineTo(X, Y); else g.moveTo(X, Y); on = true; } g.stroke();
    note.textContent = known ? '黃線是應有的高低走向，黑線是你的聲音。看走向像不像，不看位置。' : '黑線是你的聲音高低。點「聽原音」比較走向。'; gain(3, 'r' + day() + box.dataset.w);
  }
  window.__tj = { startRun: start, fake: function (ok, tot, nw, ms) { run.ok = ok; run.items = Array(tot).fill({}).concat(E.W.slice(0, nw).map(function (w) { return { teach: w }; })); run.miss = ms ? [1] : []; run.dl = [[Math.min(ok, 40), 40], [3, 30], [2, 30]]; run.next = 'lesson'; run.more = '下一課：八個聲調'; finish(); }, items: function () { return run.items.map(function (x) { return x.key || ''; }); }, wordHtml: wordHtml, C: C, ans: function () { return run.q.ans; }, need: need, gain: gain, st: function () { return st; }, fitDay: fitDay, dayList: dayList, pitch: pitch, drawPitch: drawPitch, judge: judge, E: E, teach: function (id) { start({ items: [{ teach: E.byId[id], show: 1 }] }); }, tq: function (id, only) { start({ items: [{ teach: E.byId[id], only: only }] }); }, tqplan: tqPlan, tqs: function () { return run && run.tq; }, tqans: function () { var T = run.tq; return T.B[T.q[0]].ans; }, quest: function (k) { start({ items: [E.fromKey(k)] }); }, word: function (id) { openWord(E.byId[id]); } };

  /* ---------- 答題引擎 ---------- */
  var run = null;
  function start(r) { run = Object.assign({ i: 0, ok: 0, xp: 0, miss: [], again: {}, rep: {}, dl: [[0, 0], [0, 0], [0, 0]] }, r); main.className = 'fix'; step(); }
  function step() {
    tok++; clr(); try { au.pause(); } catch (e) {} stopRec();
    if (run.i >= run.items.length) return finish();
    var it = run.items[run.i]; run.tq = null; if (it.teach) return it.show ? teach(it.teach) : tqStart(it); if (it.card) return zcard(it); quest(it);
  }
  function rtop() { return '<div class="rtop"><button class="xbtn" data-act="quit">結束</button>' + rpB() + bar(run.i, run.items.length) + (run.items[run.i].key ? '<span class="lv d' + E.diff(run.items[run.i].key) + '" title="難易度">' + '易中難'[E.diff(run.items[run.i].key)] + '</span>' : '') + '<span>' + (run.i + 1) + ' / ' + run.items.length + '</span></div>'; }
  /* ---------- 新詞用測驗學：意思→聲母→韻母→聲調→變調，一次考一塊；答錯馬上看到「你選什麼、正確是什麼」，錯的當場再考，這一輪最後再考一次 ---------- */
  function tqPlan(w, only) {
    var sd = C.sandhi(w.t, w.h, E.idx.sandhi[w.id] ? 'ok' : ''), L = sd.list, B = [], c, wt = function (k) { return (st.wk[k] || 0) * 2 + Math.random(); }, top = function (A) { return A.sort(function (a, b) { return b.p - a.p; })[0]; };
    function opt(b, R, W) { b.opts = E.shuffle([R].concat(W)); b.ans = b.opts.indexOf(R); return b; }
    function mk(k, i) {
      var p = L[i], b = { k: k, i: i };
      if (k === 'm') { var q = E.fromKey('mean:' + w.id); b.opts = q.opts; b.ans = q.ans; b.ask = '這個詞是什麼意思？'; b.right = w.d; return b; }
      var who = L.length > 1 ? '第 ' + (i + 1) + ' 個字的' : '';
      if (k === 'i') { b.ask = '聽一聽，' + who + '聲母是哪一個？'; b.right = p.ini; b.wk = 'i:' + p.ini; return opt(b, { t: p.ini }, E.near('initial', p.ini, 1).map(function (t) { return { t: t }; })); }
      if (k === 'f') { b.ask = '聽一聽，' + who + '韻母是哪一個？'; b.right = p.finBare; b.wk = 'f:' + p.finBare; return opt(b, { t: p.finBare }, E.near('final', p.finBare, 1).map(function (t) { return { t: t }; })); }
      if (k === 't') { b.ask = who ? who + '本調是第幾調？' : '聽一聽，是第幾調？'; b.right = p.tone; b.wk = 't:' + p.tone; b.opts = (/[ptkh]$/.test(p.finBare) ? [4, 8] : [1, 2, 3, 5, 7]).map(function (t) { return { tone: t, f: p.finBare }; }); b.ans = b.opts.findIndex(function (o) { return o.tone === p.tone; }); return b; }
      var z = E.fromKey('sandhi:' + w.id); b.opts = z.opts; b.ans = z.ans; b.ask = z.ask; b.right = p.to; b.wk = 't:' + p.to; return b;
    }
    if (only) return { sd: sd, B: only.map(function (o) { return mk(o[0], o[1]); }) };
    if (E.idx.mean[w.id]) B.push(mk('m', 0));
    if (L.length <= 8) {
      if (c = top(L.map(function (p, i) { return { i: i, p: p.ini && (!p.light || w.light) ? wt('i:' + p.ini) : -1 }; })), c.p >= 0) B.push(mk('i', c.i));
      if (c = top(L.map(function (p, i) { return { i: i, p: (!p.light || w.light) && E.Z.F[p.finBare] != null ? wt('f:' + p.finBare) : -1 }; })), c.p >= 0) B.push(mk('f', c.i));
      if (c = top(L.map(function (p, i) { return { i: i, p: !p.light && C.TONE[p.tone] && p.tone !== 9 && p.tone !== 6 && (L.length === 1 || i === L.length - 1 && !L[i].light) ? wt('t:' + p.tone) : -1 }; })), c.p >= 0) B.push(mk('t', c.i)); /* 本調只考聽得到的：單字詞或詞尾字 */
      if (E.idx.sandhi[w.id]) B.push(mk('s', 0));
    }
    return { sd: sd, B: B };
  }
  function tqStart(it) {
    var w = it.teach, P = tqPlan(w, it.only); if (!st.w[w.id]) { st.w[w.id] = [0, day()]; save(); } if (!P.B.length) return teach(w);
    run.tq = { it: it, w: w, sd: P.sd, B: P.B, q: P.B.map(function (b, i) { return i; }), miss: [], done: false }; tqShow();
  }
  function tqTiles(T) { // 字卡先蓋起來：考過的那一塊才翻開
    var cur = T.B[T.q[0]], h = Array.from(T.w.h).filter(function (c) { return !/[\s，。！？、]/.test(c); }), L = T.sd.list; if (L.length > 8) return '';
    return '<div class="tqs' + (L.length > 3 ? ' w' : '') + '">' + L.map(function (p, i) {
      function cell(k, v, sub) {
        var b = T.B.filter(function (x) { return x.k === k && x.i === i; })[0], on = b === cur, open = !b || b.ok || (on && T.done); if (v === '') return '';
        return '<span class="pt ' + { i: 'pi', f: 'pf', t: 'tn' }[k] + (on ? ' now' : '') + (b && b.bad ? ' bad' : b && b.ok ? ' ok' : '') + '"><b class="tl">' + (open ? v : '？') + '</b><small>' + (open ? sub : { i: '聲母', f: '韻母', t: '聲調' }[k]) + '</small></span>';
      }
      var t = C.TONE[p.tone];
      return '<div class="tqy"><b class="hz">' + (h.length === L.length ? esc(h[i]) : i + 1) + '</b><div>' + cell('i', p.ini, E.Z.I[p.ini] || '') + cell('f', p.finBare, E.Z.F[p.finBare] || '韻母') + (p.light ? cell('t', '輕', '輕聲') : cell('t', p.tone, t ? t[0] : '')) + '</div></div>';
    }).join('') + '</div>';
  }
  function tqShow() {
    tok++; clr(); try { au.pause(); } catch (e) {} var T = run.tq, b = T.B[T.q[0]], w = T.w, o = b.opts, long = o.some(function (x) { return x.z && x.z.length > (innerWidth < 900 ? 5 : 14); }); T.done = false; T.cur = b; T.mine = '';
    main.innerHTML = '<div class="run tq">' + rtop() + '<div class="qbox' + (long ? ' long' + (o.every(function (x) { return x.z.length <= 16; }) ? ' mid' : '') : '') + '"><div class="card ask"><h2>' + (b.bad ? '<span class="tag">再考</span> ' : '') + esc(b.ask) + '</h2><div class="stage"><div class="row tqa">' + spk(w.a || 'tl:' + w.t, 'big') + '<button class="btn o" data-act="slow">' + (st.opt.slow ? '慢速中' : '慢速') + '</button></div>' + (b.k !== 'm' && T.sd.list.length <= 8 ? tqTiles(T) : '<div class="hz fit" data-max="230">' + esc(w.h) + '</div>') + '</div></div><div class="opts ' + (long || o[0].tone ? '' : 'two') + '">' + o.map(function (x, i) { return optHtml(x, i, { type: 'tq' }); }).join('') + '</div></div><div class="fb" id="fb"><span class="say2"><span class="nw">新詞測驗，</span><span class="nw">第 ' + (T.B.length - T.q.length + 1) + ' / ' + T.B.length + ' 關</span></span></div></div>';
    fitAll(); auto(w.a || 'tl:' + w.t);
  }
  function tqSnd(b, o) { return b.k === 'i' ? 'my:initial/' + o.t : b.k === 'f' ? (E.Z.F[o.t] != null && o.t !== 'ooh' ? 'my:final/' + o.t : '') : o.tone ? tnA(o.tone, o.f) : ''; }
  function tqName(b, o) { return o.tone ? '第 ' + o.tone + ' 調（' + C.TONE[o.tone][0] + '）' : o.t ? '<span class="tl">' + esc(o.t) + '</span>（' + ((b.k === 'i' ? E.Z.I : E.Z.F)[o.t] || '韻母') + '）' : '「' + esc(o.z) + '」'; }
  function tqAns(n) {
    var T = run.tq, b = T.B[T.q[0]], ok = n === b.ans, X = b.opts[n], Y = b.opts[b.ans], got = 0, h; if (T.done) return; T.done = true; T.mine = rpOpt(X); today().q++;
    if (ok) { b.ok = 1; if (!b.bad) { got = xp(2, 'k' + T.w.id + b.k + b.i); if (b.wk && st.wk[b.wk] && !T.it.only) { /* 同一輪補考不扣，下次學新詞答對才算記住 */ if (--st.wk[b.wk] < 1) delete st.wk[b.wk]; } } T.q.shift(); }
    else { got = 0; if (!b.bad) T.miss.push({ k: b.k, i: b.i, mine: X }); b.bad = 1; if (b.wk) st.wk[b.wk] = Math.min(9, (st.wk[b.wk] || 0) + 1); T.q.push(T.q.shift()); }
    run.xp += got; save(); main.querySelectorAll('.opt').forEach(function (e, i) { e.disabled = true; e.classList.add(i === b.ans ? 'r' : i === n ? 'x' : 'd'); });
    if (ok) h = '<b class="good">答對</b>' + (got ? ' <span class="xg">+2 XP</span>' : '') + '　<span class="nw">' + (b.k === 'm' ? '' : tqName(b, Y)) + '</span>';
    else h = '<b class="bad">答錯</b>　' + (b.k === 'm' ? '正確是' + tqName(b, Y) : '<span class="nw">你選 <s>' + tqName(b, X) + '</s>，</span><span class="nw">正確是 <b>' + tqName(b, Y) + '</b>。</span>');
    var a1 = ok ? '' : tqSnd(b, X), a2 = ok ? '' : tqSnd(b, Y), t = main.querySelector('.tqs'), cur = b;
    if (t) { var q0 = T.q; T.q = [T.B.indexOf(cur)]; t.outerHTML = tqTiles(T); T.q = q0; }
    $('fb').classList.toggle('two', !!(a1 && a2)); $('fb').innerHTML = '<div class="say2">' + h + '</div>' + (a1 && a2 ? '<span class="tqc"><button class="btn o" data-play="' + a1 + '">你選的</button><button class="btn o" data-play="' + a2 + '">正確的</button></span>' : '') + '<button class="btn" data-act="next">' + (T.q.length ? '下一關' : '看字卡') + '</button>';
    fitAll(); var nb = main.querySelector('[data-act=next]'); nb.focus({ preventScroll: true });
    if (ok) { var s = tqSnd(b, Y); if (s) play(s, null); clearTimeout(tqAns.t); tqAns.t = setTimeout(function () { if (run && run.tq === T && T.done && nb.isConnected) tqNext(); }, 1500); } /* 答對自動往下 */
    else if (a1 && a2) seq([].slice.call(main.querySelectorAll('.tqc [data-play]'))); else play(T.w.a || 'tl:' + T.w.t, null);
  }
  function tqNext() {
    var T = run.tq, it = T.it; clearTimeout(tqAns.t); if (!T.done) return; if (T.q.length) return tqShow(); run.tq = null;
    if (T.miss.length && !it.only) run.items.push({ teach: T.w, only: T.miss.map(function (m) { return [m.k, m.i]; }) }); // 錯的部分，這一輪最後再考一次
    if (it.only && !T.miss.length) { run.i++; return step(); }
    teach(T.w, T.miss);
  }
  function teach(w, miss) { // 測驗完翻開整張字卡，剛剛錯的地方用紅色標出來
    miss = miss || []; var it = run.items[run.i];
    main.innerHTML = '<div class="run tch">' + rtop() + '<div class="card teach">' + wordHtml(w, { teach: 1 }) + '</div><div class="fb">' + (it.show ? '' : '<span class="tqm">' + (miss.length ? '<b class="bad">錯 ' + miss.length + ' 處</b>' : '<b class="good">全對</b>') + '</span>') + (miss.length ? '<button class="btn o" data-act="tqre">再考一次</button>' : '') + '<button class="btn" data-act="next">' + (run.i + 1 < run.items.length ? '下一題' : '看結果') + '</button></div></div>'; bindMic(main);
    miss.forEach(function (m) { var y = main.querySelectorAll('.sy')[m.i], e = m.k === 'm' ? null : m.k === 's' ? y && y.querySelector('.sd') : y && y.querySelector('.' + { i: 'pi', f: 'pf', t: 'tn' }[m.k]); if (m.k === 'm') main.querySelectorAll('.df,.df2').forEach(function (x) { x.classList.add('bad'); }); if (e) { e.classList.add('bad'); var g = document.createElement('i'); g.className = 'was'; g.textContent = '✗ ' + (m.mine.tone || m.mine.t); e.appendChild(g); } });
    fitAll(); if (!st.w[w.id]) st.w[w.id] = [0, day()]; save(); auto(w.a);
  }
  function auto(a) { var b = main.querySelector('[data-play="' + String(a).replace(/"/g, '') + '"]'); setTimeout(function () { if (b && b.isConnected) play(a, b); }, 180); }
  function optHtml(o, i, q) {
    var x, k = 'one'; // one＝不折行；zz＝可折行的解說
    if (o.tone) { x = '<span class="hz">第 ' + o.tone + ' 調 ' + C.TONE[o.tone][0] + '</span>' + contour(o.tone) + tt(o.tone, o.f); k = 'one tn'; }
    else if (o.z) { x = '<span class="zz">' + esc(o.z) + '</span>'; if (o.z.length > 9) k = 'mul'; }
    else if (o.h) x = '<span class="hz">' + esc(o.h) + '</span>' + (!o.t || q.type === 'hear' ? '' : '<span class="tl">' + esc(o.t) + '</span>');
    else x = '<span class="tl so">' + esc(o.t).split('、').map(function (t, n, a) { return '<span class="nw">' + t + (n < a.length - 1 ? '、' : '') + '</span>'; }).join('') + '</span>';
    return '<button class="opt" data-opt="' + i + '"><span class="no">' + (i + 1) + '</span><span class="tx ' + k + '"><span class="in">' + x + '</span></span></button>';
  }
  function quest(q) {
    mark(q.key); save(); run.q = q; run.done = false; run.pick = []; var s = '', long = q.opts && q.opts.some(function (o) { return o.z && o.z.length > (innerWidth < 900 ? 5 : 14); });
    if (q.audio && ['sandhi'].indexOf(q.type) < 0) s += '<div class="row" style="justify-content:center">' + spk(q.audio, 'big') + '<button class="btn o" data-act="slow">' + (st.opt.slow ? '慢速中' : '慢速') + '</button></div>';
    if (q.at != null) s += '<div class="fitb head1 keep" data-max="96" style="width:100%;flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center"><span>' + q.v.g.map(function (g, i) { return i === q.at && !q.plain ? (q.bl ? '<mark>　　</mark>' : '<mark>' + esc(g[0]) + '</mark>') : esc(g[0]); }).join('') + '</span></div>';
    if (q.tlq) s += '<div class="tl fit" data-max="190">' + esc(q.tlq) + '</div>';
    if (q.head) s += '<div class="hz fit" data-max="' + (q.head.t ? 190 : 220) + '">' + esc(q.head.h) + '</div>' + (q.head.t ? '<div class="tl fit" data-max="80">' + esc(q.head.t) + '</div>' : '');
    if (q.type === 'sandhi') s += '<div class="pair">' + (q.audio0 ? '<button data-play="' + q.audio0 + '">單獨唸</button>' : '') + '<button data-play="' + q.audio + '">在詞裡唸</button></div>';
    if (q.type === 'cloze') s += '<div class="fitb" data-max="84" style="width:100%;flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center">' + sent(q.s.g, { blank: q.blank, dead: 1 }) + '</div>';
    if (q.type === 'order') s += '<div class="line" id="line" aria-label="已排好的詞"></div>';
    if (q.zh && q.type !== 'read' && q.type !== 'type') s += q.type === 'pick' || q.r ? '<div class="fitb zz" data-max="' + (q.r ? 100 : 64) + '" style="' + (q.r ? 'font-weight:900;color:#111;' : '') + 'width:100%;flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center"><span style="text-wrap:' + (q.zh.length < 9 ? 'nowrap' : 'balance') + '">' + esc(q.zh) + '</span></div>' : '<div class="zz" style="font-size:clamp(16px,2.7dvh,26px)">' + esc(q.zh) + '</div>';
    var A;
    if (q.input) A = '<form class="typ" id="typ"><input id="ti" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="done" aria-label="輸入臺羅" placeholder="例：tsiah8-png7"><p>聲調打數字就好，' + '<span class="nw">例如 lang5 會變成 lâng。</span>' + '<span class="nw">連字號可以省略。</span></p><button class="btn">送出</button></form>';
    else if (q.tiles) A = '<div class="tiles" id="tiles">' + q.tiles.map(function (g, i) { return '<button class="tile" data-tile="' + i + '">' + esc(g[0]) + '<span class="tl">' + esc(g[1]) + '</span></button>'; }).join('') + '</div>';
    else A = '<div class="opts ' + (long || q.opts[0].tone || (q.type === 'vmulti' && q.opts.some(function (o) { return o.t.length > (innerWidth < 900 ? 12 : 24); })) || (innerWidth < 480 && q.opts.some(function (o) { return o.t && q.type !== 'hear' && o.t.length > 10; })) ? '' : 'two') + '">' + q.opts.map(function (o, i) { return optHtml(o, i, q); }).join('') + '</div>';
    main.innerHTML = '<div class="run">' + rtop() + '<div class="qbox' + (long ? ' long' + (q.opts.every(function (o) { return o.z.length <= 16; }) ? ' mid' : '') : '') + '"><div class="card ask"><h2>' + esc(q.ask) + '</h2><div class="stage">' + s + '</div></div>' + A + '</div><div class="fb" id="fb"><span class="say2" style="color:#666">' + (q.tiles ? '點詞往上排，點上面的詞可以收回。' : q.input ? '' : '<span class="nw">' + C.TYPES[q.type] + '</span>') + '</span></div></div>';
    fitAll(); if (q.audio && q.type !== 'sandhi') auto(q.audio); if (q.input && window.matchMedia('(hover:hover)').matches) $('ti').focus();
  }
  /* 字級：單行量一次等比換算；多行二分搜尋。字不出框 */
  function over(e) { return e.scrollHeight > e.clientHeight + 1 || e.scrollWidth > e.clientWidth + 1; }
  function fitZ(e, min, max) { // 放不下就等比縮小內容（CSS 變數 --z），找得到的最大比例
    if (!e) return; max = max || 1; e.style.setProperty('--z', max); if (!over(e)) return; var lo = min || 0.4, hi = max, i, m;
    for (i = 0; i < 7; i++) { m = (lo + hi) / 2; e.style.setProperty('--z', m); if (over(e)) hi = m; else lo = m; } e.style.setProperty('--z', lo);
  }
  function fitTz(d) { // 拼音磚的字比磚寬（例：uann、iap）：整張卡的磚一起縮到剛好
    var L = [].slice.call(d.querySelectorAll('.tz')).filter(function (x) { return x.offsetParent; }), z = 1; L.forEach(function (x) { x.style.zoom = ''; }); L.forEach(function (x) { if (x.scrollWidth > x.clientWidth) z = Math.min(z, x.clientWidth / x.scrollWidth * 0.98); }); if (z < 1) L.forEach(function (x) { x.style.zoom = z.toFixed(3); });
  }
  function fitCard(e) { // 縮到 75% 以下字會太小：改成分頁，每頁一屏
    var d = e && e.querySelector('.wd'); if (!d) return; var mx = innerWidth <= 560 && d.dataset.t === 'b' ? 1 : e.classList.contains('teach') ? 1.7 : innerWidth > 820 ? 1.35 : 1, tr = d.dataset.t === 't'; if (tr) d.dataset.t = 'b'; /* 要不要分頁看字卡本身，翻譯畫面不影響 */ d.classList.remove('tabbed'); var W = innerWidth > 820 && innerHeight > 700 ? 0.85 : 0.88; fitZ(e, 0.4, mx); // 學習卡放大到填滿
    if (+e.style.getPropertyValue('--z') < W) { d.classList.add('tabbed'); if (!tr) fitZ(e, 0.4, mx); } if (tr) { d.dataset.t = 't'; d.classList.remove('lean'); fitZ(e, 0.4, mx); if (+e.style.getPropertyValue('--z') < 0.72) { d.classList.add('lean'); fitZ(e, 0.4, mx); } /* 句子太長：先收掉相關例句，字才不會太小 */ } fitTz(d);
  }
  function fitF(e, max, min) { for (var f = max; f >= min; f -= 0.5) { e.style.fontSize = f + 'px'; if (!over(e)) return; } }
  function fitDay() { // 今日一句：和影片卡一樣高，句子放大到剛好填滿，不留空白
    var c = main.querySelector('.today>.say'), v = main.querySelector('.tdv'); if (!c) return; var cp = v && v.querySelector('.in'), q; if (cp) { cp.classList.remove('sh'); cp.style.removeProperty('--f'); var big = parseFloat(getComputedStyle(cp).fontSize), fits = function (lo) { for (q = big; q >= lo; q -= 0.5) { cp.style.setProperty('--f', q + 'px'); if (cp.scrollWidth <= cp.clientWidth) return 1; } }; if (!fits(13)) { cp.classList.add('sh'); fits(11); } } /* 影片說明固定一行：先縮字，再不夠才收掉來源 */ c.style.alignSelf = 'start';
    var side = v && Math.abs(v.offsetTop - c.offsetTop) < 4, h = side ? v.offsetHeight : 0, s = c.querySelector('.sent'), f, mx = side ? 130 : 46; if (side) { v.style.alignSelf = 'start'; h = v.offsetHeight; v.style.alignSelf = ''; }
    var lone = function () { var L = s.children, z = L.length, y = z && L[z - 1].offsetTop; return z > 2 && L[0].offsetTop !== y && L[z - 2].offsetTop < y - 4 && Array.from(L[z - 1].textContent.replace(/[a-zà-ỿ\u0300-\u036f\s\-?？。！，]/gi, '')).length < 3; }; // 最後一行只剩一兩個字就再縮
    for (f = mx; f > 26; f -= 2) { s.style.fontSize = f + 'px'; s.style.maxWidth = ''; for (var k = 95; k > 45 && lone(); k -= 5) s.style.maxWidth = k + '%'; /* 斷成兩行時兩行平均 */ c.querySelector('.zh').style.fontSize = Math.max(18, Math.min(38, f * 0.42)) + 'px'; if (s.scrollWidth <= s.clientWidth + 1 && (side ? c.offsetHeight <= h : s.offsetHeight < f * 4.2) && (f < 30 || !lone())) break; }
    c.style.alignSelf = '';
  }
  function fitAll() {
    fitDay(); trFit(); fitRg();
    var sg = main.querySelector('.stage'), sy = main.querySelector('.fb .say2'); if (sy) { if (sy._h) { sy.innerHTML = sy._h; sy._h = ''; } sy.style.fontSize = ''; if (over(sy)) fitF(sy, parseFloat(getComputedStyle(sy).fontSize), 11); if (over(sy)) { sy._h = sy.innerHTML; for (var lt = sy.lastChild; lt && lt.nodeType === 3 && over(sy) && lt.data.length > 4;) lt.data = lt.data.replace(/…$/, '').slice(0, -2) + '…'; } } /* 極小畫面縮到 11 還放不下：解說末尾用…收住，全文在詞卡 */
    fitZ(main.querySelector('.tiles'), 0.4, 2); fitCard(main.querySelector('.teach')); fitZ(main.querySelector('.flash>.card')); fitZ(main.querySelector('.done'));
    if (sg) { sg.style.setProperty('--z', 1); sg.classList.remove('tight', 'tight2'); fit1(); ['tight', 'tight2'].forEach(function (c) { if (sg.scrollHeight > sg.clientHeight + 1) { sg.classList.add(c); fit1(); } }); fitZ(sg, 0.4, sg.querySelector('.tqs') ? 3 : 1); }
    if (!sheet.hidden) { var sh = sheetIn.querySelector('.vsh') ? null : sheetIn; if (sh) fitCard(sh); else reV(); }
    for (var tn = 0; tn < 3 && trFit2(); tn++) { fitCard(main.querySelector('.teach')); if (!sheet.hidden) fitCard(sheetIn); } // 字卡縮放後輸入框變窄，再確認一次整句看得到
    if (sg && main.querySelector('.vid')) { reV(); fit1(); } // 影片決定標題區剩多高，標題字級要在影片之後再算
  }
  /* 選項：以整個框置中，四個用同一個字級放到最大；從大小看不出答案 */
  function fitOpts() {
    var box = main.querySelector('.opts'); if (!box) return; box.classList.remove('wrap');
    var L = [].slice.call(box.querySelectorAll('.opt')).filter(function (e) { return e.offsetParent; }).map(function (e) { var t = e.querySelector('.tx'); return { t: t, n: t.firstChild, mul: t.classList.contains('mul') }; }); if (!L.length) return;
    var free = getComputedStyle(L[0].t).overflowY === 'visible', mul = L.some(function (x) { return x.mul; }); // free＝手機作答後，列高由字決定
    function ok(f) {
      box.style.fontSize = f + 'px';
      return L.every(function (x) { var r = x.n.getBoundingClientRect(); return r.width <= x.t.clientWidth * (x.mul ? 1 : 0.97) + 0.5 && x.n.scrollWidth <= x.n.clientWidth + 1 && (free || (r.height <= x.t.clientHeight * 0.92 && x.t.scrollHeight <= x.t.clientHeight + 1)); });
    }
    function find(hi) { var lo = 9, i, m; if (ok(hi)) return hi; for (i = 0; i < 9; i++) { m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; } return Math.floor(lo * 2) / 2; }
    var hi = free ? (mul ? 14 : 21) : mul ? 60 : 200, f = find(hi);
    if (f < 15 && !mul) { box.classList.add('wrap'); f = find(hi); }
    ok(f);
  }
  function inBox(e) { var g = document.createRange(), b = e.getBoundingClientRect(), r; g.selectNodeContents(e); r = g.getBoundingClientRect(); return r.top >= b.top - 1 && r.bottom <= b.bottom + 1 && r.left >= b.left - 1 && r.right <= b.right + 1 && e.scrollWidth <= e.clientWidth + 1; }
  function fit1() {
    fitOpts();
    main.querySelectorAll('.fit').forEach(function (e) { var m = +e.dataset.max, p = e.parentElement, cs = getComputedStyle(p), w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); e.style.whiteSpace = 'nowrap'; e.style.display = 'inline-block'; e.style.fontSize = '100px'; var g = document.createRange(); g.selectNodeContents(e); var r = g.getBoundingClientRect(), k = Math.min(m, w * 0.95 / r.width * 100), kids = p.querySelectorAll('.fit').length, row = cs.flexDirection === 'row', gap = parseFloat(cs.rowGap) || 0, oth = 0, box; [].forEach.call(p.children, function (c) { if (!c.classList.contains('fit')) oth += c.classList.contains('fitb') ? p.clientHeight * 0.5 : c.offsetHeight + gap; }); box = row ? p.clientHeight * kids : Math.max(24, (p.clientHeight - oth - gap * (kids - 1)) * 0.94); e.style.fontSize = Math.max(9.5, Math.min(k, box / kids / 1.35 * (e.classList.contains('hz') && kids > 1 ? 1.2 : kids > 1 ? 0.7 : 1))) + 'px'; });
    main.querySelectorAll('.fitb').forEach(function (e) { var lo = 10, hi = +e.dataset.max, i; for (i = 0; i < 7; i++) { var m = (lo + hi) / 2; e.style.fontSize = m + 'px'; if (inBox(e)) lo = m; else hi = m; } e.style.fontSize = Math.floor(lo * 2) / 2 + 'px'; });
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitAll, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  function drawLine() { var q = run.q; $('line').innerHTML = run.pick.map(function (i, k) { return '<button class="tile" data-un="' + k + '">' + esc(q.tiles[i][0]) + '</button>'; }).join(''); main.querySelectorAll('[data-tile]').forEach(function (b) { b.classList.toggle('used', run.pick.indexOf(+b.dataset.tile) >= 0); }); }
  function diffT(a, b) { // a＝你的、b＝正確；不同的字母標紅
    var x = Array.from(a.normalize('NFC')), y = Array.from(b.normalize('NFC')), p = 0, q = 0; while (p < x.length && x[p] === y[p]) p++; while (q < x.length - p && q < y.length - p && x[x.length - 1 - q] === y[y.length - 1 - q]) q++;
    return '<span class="tl">' + esc(x.slice(0, p).join('')) + '<mark class="df0">' + esc(x.slice(p, x.length - q).join('') || '少') + '</mark>' + esc(q ? x.slice(-q).join('') : '') + '</span>';
  }
  function settle(ok, note) {
    if (run.done) return; run.done = true; var q = run.q, got; run.mine = q.input ? $('ti').value : q.tiles ? run.pick.map(function (i) { return q.tiles[i][0]; }).join('') : q.opts ? rpOpt(q.opts[note]) : ''; today().q++; var dl = run.dl[E.diff(q.key)]; dl[1]++; if (ok) dl[0]++;
    if (q.w) grade(q.w.id, ok);
    if (ok) { got = xp(run.next === 'wrong' && st.wrong[q.key] ? 12 : 10); run.ok++; if (st.wrong[q.key]) delete st.wrong[q.key]; }
    else { got = xp(2); st.wrong[q.key] = day(); if (!run.again[q.key]) { run.again[q.key] = 1; run.miss.push(q); if (run.zn) run.items.push(E.fromKey(q.key)); if (run.retry && !run.rep[q.key]) { var ak = E.another(q.key, seenQ()), again = ak && E.fromKey(ak); if (again) { mark(ak); run.rep[ak] = 1; run.items.push(again); } } } }
    run.xp += got; save();
    main.querySelectorAll('.opt').forEach(function (b, i) { b.disabled = true; b.classList.add(i === q.ans ? 'r' : i === note ? 'x' : 'd'); });
    var w = q.w, t = '<b class="' + (ok ? 'good' : 'bad') + '">' + (ok ? '答對' : '答錯') + '</b> <span class="xg">+' + got + ' XP</span>　';
    if (q.r) t += '規則 ' + (q.r.i + 1) + '：<b>' + esc(window.TJ.R[q.r.i].t.replace(/\|/g, '')) + '</b>　' + esc(window.TJ.R[q.r.i].z);
    else if (q.z) t += '<b class="tl">' + esc(q.z.s) + '</b> ' + (q.z.hint || '') + '　<b>' + esc(q.z.h) + '</b> <span class="tl">' + esc(q.z.t) + '</span>' + (q.z.z === q.z.h ? '' : '　' + esc(q.z.z));
    else if (q.type === 'type') t += (ok ? '' : '<span class="dw">你寫 ' + diffT(C.num2mark($('ti').value.trim()), q.answer) + '，</span>正解 ') + '<b class="tl">' + esc(q.answer) + '</b>　' + esc(w.d || '');
    else if (q.type === 'order' || q.type === 'listen') t += '<b>' + esc(q.s.han) + '</b>　' + esc(q.s.z);
    else if (q.type === 'cloze') t += '<b>' + esc(q.s.han) + '</b>';
    else if (q.type === 'prov') t += '<b>' + esc(q.p.han) + '</b>';
    else if (q.u) t += '<b>' + esc(q.u.h) + '</b> <span class="tl">' + esc(q.u.t) + '</span>，第 ' + q.u.tone + ' 調（' + C.TONE[q.u.tone][0] + '）';
    else if (q.type === 'sandhi') { var p = q.sd.list[0]; t += p.why === '仔前變調' ? '「仔」前面的字有自己的變調規則：第 ' + p.tone + ' 調變第 ' + p.to + ' 調。' : '不在詞尾就要變調：第 ' + p.tone + ' 調變第 ' + p.to + ' 調。'; }
    else if (q.nw) t += '<b>' + esc(q.nw.h) + '</b> <span class="tl">' + esc(q.nw.R.join('／')) + '</span>' + (q.nw.w && q.nw.w.d ? '　' + esc(q.nw.w.d) : '');
    else t += (!ok && q.type === 'read' && q.opts[note] ? '<span class="dw">你選 ' + diffT(q.opts[note].t, w.t) + '，</span>正解 ' : '') + '<b>' + esc(w.h) + '</b> <span class="tl">' + esc(w.t) + '</span>' + (q.type === 'mean' || q.type === 'vmean' ? '' : '　' + esc(w.d || '與華語同詞'));
    $('fb').innerHTML = '<div class="say2">' + t + '</div>' + (w ? '<button class="btn o" style="min-width:0" data-word="' + w.id + '">詞卡</button>' : '') + '<button class="btn" data-act="next">' + (run.i + 1 < run.items.length ? '下一題' : '看結果') + '</button>';
    var v = vFor(q), box = main.querySelector('.qbox'); if (v) { box.classList.add('v'); var ask = main.querySelector('.ask'), sg = ask.querySelector('.stage'), sl = document.createElement('div'); if (q.at == null || q.bl) sg.innerHTML = '<div class="fitb head1 keep" data-max="54" style="width:100%;flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center"><span>' + esc(v.h) + (v.t ? ' <span class="tl" style="font-weight:500">' + esc(v.t) + '</span>' : '') + '</span></div>'; sl.className = 'vslot'; ask.appendChild(sl); mountV(sl, v); }
    fitAll();
    if (!q.audio && q.type === 'cloze') auto2(q.s.a); else if (!q.audio && w) auto2(w.a); else if (q.after) auto2(q.after);
    var nb = main.querySelector('[data-act=next]'); if (nb && !q.input) nb.focus({ preventScroll: true }); else if (nb) setTimeout(function () { nb.focus({ preventScroll: true }); }, 60);
  }
  function auto2(a) { play(a, null); }
  function finish() {
    var r = run, ask = r.items.filter(function (x) { return !x.teach && !x.card; }).length, d = due().length; run = null; touch(); if (r.zn) { st.z[r.zn] = Math.max(st.z[r.zn] || 1, Math.round(r.ok / Math.max(1, ask) * 100)); r.xp += xp(20, 'z' + r.zn); } save();
    var words = r.items.filter(function (x) { return x.teach && !x.only; }).map(function (x) { return x.teach; });
    main.innerHTML = '<div class="done"><b class="n">' + r.ok + ' / ' + ask + '</b><p style="font-size:22px">得到 ' + r.xp + ' XP，連續 ' + streak() + ' 天。</p><p class="row" style="justify-content:center">' + r.dl.map(function (d, i) { return '<span class="lv d' + i + '">' + '易中難'[i] + ' ' + d[0] + ' / ' + d[1] + '</span>'; }).join('') + '</p>' + lvCard() + (words.length ? '<div class="list" style="width:100%">' + words.map(function (w) { return item(w); }).join('') + '</div>' : '') +
      '<div class="row" style="justify-content:center"><button class="btn" data-act="' + r.next + '">' + r.more + '</button>' + (r.miss.length ? '<button class="btn o" data-act="wrong">練錯題 ' + Object.keys(st.wrong).length + ' 題</button>' : '') + '<button class="btn o" data-act="quit">返回</button></div></div>';
    fitAll();
  }

  /* ---------- 學習：先教再考，舊詞優先 ---------- */
  function lesson(th) {
    // 新詞也亂數：常用度前、中、後段各一個
    var L = E.W.filter(function (w) { return !st.w[w.id] && (th == null || w.th === th); }), c = Math.ceil(L.length / 3), nw = [0, 1, 2].map(function (i) { var p = L.slice(i * c, i * c + c); return p[Math.floor(Math.random() * p.length)]; }).filter(Boolean);
    var old = E.shuffle(due().slice(0, 12)).slice(0, 3); // 先抽題再標記新詞，所以新詞不會被當成到期的詞
    return nw.map(function (w) { return { teach: w }; }).concat(take({ n: 10, words: nw.map(function (w) { return w.id; }).concat(old) }));
  }
  V.learn = function (th) { th = th == null || th === '' ? null : +th; lastTh = th; start({ items: lesson(th), retry: true, next: 'lesson', more: '再學一輪' }); };
  var lastTh = null;

  /* ---------- 觸擊人次：全站累計（Abacus，免註冊），每次開啟算一次；只送計數請求，不送個資 ---------- */
  var VISK = 'taigi-self-visits', visits = 0; try { visits = +localStorage.getItem(VISK) || 0; } catch (e) { }
  /* 頁尾說明：粗體名稱（平台）：說明，網址另起一行；影片支數直接從題庫算，每次更新自動跟著變 */
  function srcList() {
    var G = [], R = [], li = function (b, p, t, u) { R.push('<li><b>' + esc(b) + '</b>' + (p ? '（' + p + '）' : '') + (t ? '：' + t + '。' : '') + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + esc(u) + '</a>' : '') + '</li>'); };
    li('聲母、韻母錄音與圖卡', '', '取自詹宗龍《台羅拼音系統》，共 14 課；圖卡插圖由詹宗龍於 Noun Project 合法購買授權使用', 'https://cyril-mingdao.github.io/Taiwanese-Romanization/');
    li('詞目、解說、例句與錄音', '', '取自教育部《臺灣台語常用詞辭典》，採 CC BY-NC-ND 2.5 TW 授權', 'https://sutian.moe.edu.tw/');
    Object.keys(E.SER).forEach(function (k) { var x = E.SER[k], g = G.filter(function (y) { return y.u === x[2]; })[0], c = E.V.filter(function (v) { return v.k === k; }).length; if (!c) return; if (!g) G.push(g = { n: x[1], u: x[2], s: [], p: [] }); g.s.push('<span class="nw">' + esc(x[0]) + ' ' + n(c) + ' 支</span>'); E.V.forEach(function (v) { if (v.k !== k) return; var f = v.f ? 'Facebook' : 'YouTube'; if (g.p.indexOf(f) < 0) g.p.push(f); }); });
    G.forEach(function (g, i) { li('影片系列' + '一二三四五六七八九十'[i] + '「' + g.n + '」', g.p.join('、'), g.s.join('、'), g.u); });
    li('影片播放', '', '以官方播放器嵌入，著作權屬原單位；更新到 ' + (window.TJV ? window.TJV.day : ''));
    li('翻譯', '', '詹宗龍台語翻譯系統；標「網友」的講法來自 iTaigi 愛台語（CC0），整句合成音來自<span class="nw">意傳科技</span>', 'https://cyril-mingdao.github.io/taigi-translate/');
    li('學習進度', '', '只存在這台裝置');
    if (rpOn) R.push('<li><b>問題回報</b>：發現錯誤，請按 ' + rpB() + '</li>');
    return '<ol class="src">' + R.join('') + '</ol>';
  }
  function visitText() { return '觸擊人次 <b>' + (visits ? visits.toLocaleString('zh-TW') : '…') + '</b>'; }
  (function () { // 只有正式網址才累加；本機預覽與測試只讀數字，連不上就保留上次的數字
    var c = window.AbortController && new AbortController(); if (c) setTimeout(function () { c.abort(); }, 6000); if (!window.fetch) return;
    fetch('https://abacus.jasoncameron.dev/' + (location.hostname === 'cyril-mingdao.github.io' ? 'hit' : 'get') + '/cyril-mingdao-taigi-self/visits', { cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', signal: c ? c.signal : undefined }).then(function (r) { return r.ok ? r.json() : 0; }).then(function (j) {
      if (!j || !(j.value > 0)) return; visits = j.value; try { localStorage.setItem(VISK, visits); } catch (e) { } var b = document.getElementById('visit'); if (b) b.innerHTML = visitText();
    }).catch(function () { });
  })();

  /* ---------- 從零開始 15 課：一屏一組圖卡，聽完就練 ---------- */
  function zNext() { for (var i = 0; i < E.Z.L.length; i++) if (!st.z[i + 1]) return i + 1; return 0; }
  function zGrid() {
    var nx = zNext();
    return '<section class="zl">' + E.Z.L.map(function (l, i) {
      var S = l.k === 'rule' ? '10 個重點' : l.k === 'tone' ? '獅 虎 豹 鱉' : l.k === 'sandhi' ? '1→7→3→2→1' : [].concat.apply([], l.s).map(function (c) { return c[0]; }).filter(function (x, k, a) { return a.indexOf(x) === k; }).slice(0, 6).join(' ');
      return '<button data-go="zero" data-sub="' + (i + 1) + '" class="' + (st.z[i + 1] ? 'ok' : i + 1 === nx ? 'now' : '') + '"><small>第 ' + (i + 1) + ' 課' + (st.z[i + 1] ? ' ✓' : '') + '</small><b>' + l.t + '</b><span class="tl">' + S + '</span></button>'; }).join('') + '</section>';
  }
  var ZX = [['台羅拼音系統', '完整講義', 'Taiwanese-Romanization'], ['拆解台語羅馬字', '看圖拆音', 'Analysis-of-Romanization'], ['拼音互動遊戲', '拼出音節', 'spell'], ['聽華語拼台羅', '從注音學', 'Similar-sounds-Mandarin'], ['聽韓語拼台羅', '從韓語學', 'Similar-sounds'], ['聽日語拼台羅', '從日語學', 'Similar-sounds-JP'], ['聽越語拼台羅', '從越語學', 'Similar-sounds-VN'], ['台語合音', '連音說法', 'Harmony'], ['台語文詞彙與語法', '往上進階', 'taigi-grammar'], ['進階練習', '口說拼寫', 'advanced-practice']];
  V.zero = function (s) {
    var i = +s, l = E.Z.L[i - 1], done = Object.keys(st.z).length;
    if (!l) {
      main.innerHTML = '<div class="page">' + lvCard(1) + '<h2 class="sec">從零開始，15 課</h2><div>' + bar(done, E.Z.L.length) + '</div>' + zGrid() + '<h2 class="sec">詹老師的其他教材</h2><section class="zl zx">' + ZX.map(function (x) { return '<a href="https://cyril-mingdao.github.io/' + x[2] + '/" target="_blank" rel="noopener"><b>' + x[0] + '</b><span>' + x[1] + '</span></a>'; }).join('') + '</section></div>'; return;
    }
    V.zero.n = i; var Q = [], K = function (k) { Q.push(E.fromKey(k)); }, last = i === E.Z.L.length;
    if (l.k === 'tone') { Q.push({ card: l, at: 0 }); E.shuffle([1, 2, 3, 4, 5, 7, 8]).forEach(function (t) { var L = E.pool.tone.filter(function (u) { return u.tone === t; }); K('tone:' + L[Math.floor(Math.random() * L.length)].id); }); }
    else if (l.k === 'sandhi') { Q.push({ card: l, at: 0 }); E.shuffle(E.pool.sandhi).slice(0, 8).forEach(function (w) { K('sandhi:' + w.id); }); }
    else if (l.k === 'rule') [0, 1].forEach(function (at) { Q.push({ card: l, at: at }); E.shuffle([0, 1, 2, 3, 4]).forEach(function (k) { var L = E.pool.rule.filter(function (x) { return x.i === at * 5 + k; }); K('rule:' + L[Math.floor(Math.random() * L.length)].id); }); });
    else l.s.forEach(function (c, at) {
      Q.push({ card: l, at: at }); var got = {};
      if (l.k === 'h') E.shuffle(E.pool.zsnd.filter(function (x) { return x.k === (at ? 'final' : 'initial') && (!at || /^(a|i|u|e|oo|o|au)$/.test(x.s)); })).slice(0, 6).forEach(function (x) { K('zsnd:' + x.id); });
      else E.shuffle(c).forEach(function (x) { var k = (x[1] === 'i' ? 'initial/' : 'final/') + x[0]; if (!got[k]) { got[k] = 1; K('zsnd:' + k); } });
      E.shuffle(c.filter(function (x) { return E.idx.zfill[x[5]]; })).slice(0, l.s.length > 1 ? 1 : 2).forEach(function (x) { K('zfill:' + x[5]); });
    });
    start({ items: Q, zn: i, next: 'znext', more: last ? '開始今日學習' : '下一課：' + E.Z.L[i].t });
  };
  function ruleGrid(a, b) { return '<div class="rg">' + window.TJ.R.slice(a, b).map(function (r, i) { return '<div class="rc"><span class="rn">' + (a + i + 1) + '</span><div class="rh"><b class="rt">' + r.t.split(/([^＝＋；|]+[＝＋；]?)/).filter(function (x) { return x && x !== '|'; }).map(function (x) { return '<span class="nw ib">' + esc(x.trim()) + '</span>'; }).join('') + '</b>' + (r.s ? '<small>' + (r.s.indexOf('→') > 0 ? '<span class="ib">' + ('（' + esc(r.s) + '）').replace('、', '、</span><span class="ib">').replace('AAA', '<b class="a3">AAA</b>') + '</span>' : '（' + esc(r.s) + '）') + '</small>' : '') + '</div><p>' + esc(r.z).replace(/[^。；，：]+[。；，：]/g, '<span class="ib">$&</span>') + '</p><span class="re">' + r.x.map(function (x) { return '<button data-play="' + esc(String(x[2])) + '">' + esc(x[0]) + ' <span class="tl">' + esc(x[1]) + '</span></button>'; }).join('') + '</span></div>'; }).join('') + '</div>'; }
  var SR3 = [['不在詞尾，就要變調', '「花園」的「花」單獨唸第 1 調，放在前面變第 7 調；「園」在詞尾，不變。', [['花園', 'hue-hn̂g', 26209]]], ['短促的字', '字尾 p、t、k：4 和 8 互換。字尾 h：4 變 2，8 變 3。', [['學校', 'ha̍k-hāu', 11622]]], ['「仔」前面的字', '2、3、4 調變第 1 調；1、5、7、8 調變第 7 調。', [['椅仔', 'í-á', 8492], ['樹仔', 'tshiū-á', 11706]]]].map(function (r) { return '<div class="rc"><b class="rt">' + r[0] + '</b><p>' + r[1].replace(/[^。；，]+[。；，]/g, '<span class="ib">$&</span>') + '</p><span class="re">' + r[2].map(function (x) { return '<button data-play="' + x[2] + '">' + x[0] + ' <span class="tl">' + x[1] + '</span></button>'; }).join('') + '</span></div>'; }).join('');
  function fitRg() { document.querySelectorAll('.rg').forEach(function (g) { // 規則卡：同一頁所有卡片用同一個字級，放大到最滿那張剛好放得下；編號、標題、說明、例詞各自排在同一條線
    g.style.fontSize = ''; if (getComputedStyle(g).getPropertyValue('--fx').trim() !== '1') return; var L = [].slice.call(g.children), lo = 9, hi = 46, i, m;
    function bad() { return over(g) || L.some(function (c) { return over(c) || [].some.call(c.querySelectorAll('.nw,.re button'), function (e) { return e.offsetLeft < 4 || e.offsetLeft + e.offsetWidth > c.clientWidth - 4; }); }); }
    for (i = 0; i < 9; i++) { m = (lo + hi) / 2; g.style.fontSize = m + 'px'; if (bad()) hi = m; else lo = m; } g.style.fontSize = lo + 'px'; }); }
  /* 八個聲調卡：「從零」八個聲調和「發音→聲調」共用這一份，要改標示只改這裡 */
  function toneCards(c) {
    return '<div class="tones ' + c + '">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) { var x = t === 6 ? [C.TONE[2][0], 0, '狗', 'káu', 4329] : C.TONE[t]; return '<button data-play="' + tnA(t) + '">' + tt(t) + '<span><span class="n">第 ' + t + ' 調 ' + x[0] + '</span><br><span class="tl"><b>' + x[2] + '</b> ' + x[3] + '</span></span><img class="ta" src="img/tone/' + t + '.webp" width="320" height="320" alt="' + x[2] + '"><span class="tc">' + contour(t === 6 ? 2 : t) + '<b class="yy' + (t > 4 ? ' yg' : '') + '">' + (t > 4 ? '陽' : '陰') + '平上去入'[(t - 1) % 4] + '</b></span></button>'; }).join('') + '</div>';
  }
  function zcard(it) {
    var l = it.card, c = l.s[it.at], h;
    if (l.k === 'tone') h = toneCards('zg n8');
    else if (l.k === 'sandhi') h = '<div class="zg zr"><div class="card">' + sdaBox() + '</div><div class="rg r3">' + SR3 + '</div></div>';
    else if (l.k === 'rule') h = ruleGrid(it.at * 5, it.at * 5 + 5);
    else h = '<div class="zg n' + c.length + '">' + c.map(function (x) {
      return '<div class="zc"><button class="zs" data-play="my:' + (x[1] === 'i' ? 'initial/' : 'final/') + x[0] + '" aria-label="聽 ' + x[0] + '"><b class="tl">' + x[0] + '</b><small>' + (x[1] === 'i' ? E.Z.I : E.Z.F)[x[0]] + '</small>' + I.spk + '</button><button class="zw" data-pen="' + esc(x[2] + '|' + x[3]) + '"><img src="img/z' + x[5] + '.png" alt="' + esc(x[3]) + '"><span class="zn">' + esc(x[2]) + (x[4] !== x[2] ? '<i>' + esc(x[4]) + '</i>' : '') + '</span></button></div>'; }).join('') + '</div>';
    main.innerHTML = '<div class="run">' + rtop() + h + '<div class="fb"><span class="say2">' + esc(l.tip[it.at]) + '</span>' + (l.k === 'sandhi' || l.k === 'rule' ? '' : '<button class="btn o" data-act="zall">整組聽</button>') + '<button class="btn" data-act="next">開始練</button></div></div>'; fitAll();
  }

  /* ---------- 發音 ---------- */
  /* 注音對照只有一份：E.Z.I、E.Z.F（zero.js），「從零」圖卡、「發音」、字卡都用它；這裡只補充怎麼唸 */
  var INI = 'p ph b m t th n l k kh g ng h ts tsh s j'.split(' '), HOW = { b: '華語沒有；雙唇閉住就出聲', g: '華語沒有；舌根抵住就出聲', ng: '像「ㄤ」收尾的聲音放到字頭', ts: '接 i 時像ㄐ', tsh: '接 i 時像ㄑ', s: '接 i 時像ㄒ', j: '許多地方唸成 l' };
  var FIN = [['單母音', 'a i u e o oo'], ['複母音', 'ai au ia io iu ua ue ui iau uai'], ['鼻音收尾', 'am im iam an in un ian uan ang ing ong iang iong m ng'], ['鼻化韻（氣從鼻子出來）', 'ann inn enn ainn iann iunn iaunn uann uainn'], ['入聲（短促，收 p t k h）', 'ap ip iap at it ut iat uat ak ik ok iok ah ih eh oh uh iah ioh uah ueh']];
  var FH = { o: '，嘴型較扁', oo: '，嘴巴較圓', am: ' 之後閉嘴', im: ' 之後閉嘴', iam: ' 之後閉嘴', m: '，閉著嘴出鼻音', ng: '，像「黃」n̂g，舌根出鼻音' };
  function finHow(k) { return E.Z.F[k] + (FH[k] || (/nn$/.test(k) ? ' 唸進鼻子裡' : /[ptkh]$/.test(k) ? ' 唸到一半就' + { p: '閉嘴', t: '用舌尖擋住', k: '用舌根擋住', h: '收在喉嚨' }[k.slice(-1)] : '')); }
  function exw(f) { var o = []; E.W.some(function (w) { if (!w.light && w.n <= 2) { var p = C.parse(w.t.split('-')[0]); if (f(p) && !o.some(function (x) { return x.h[0] === w.h[0]; })) o.push(w); } return o.length >= 3; }); return o; }
  function sndCard(s, how, L, my) { return '<div class="snd">' + (my ? '<button class="big" data-play="my:' + my + '" aria-label="聽 ' + s + '">' + s + '</button>' : '<span class="big">' + s + '</span>') + '<span class="how">' + how + '</span><span class="exs">' + L.map(function (w) { return '<button data-play="' + w.a + '">' + esc(w.h) + ' <span class="tl">' + esc(w.t) + '</span></button>'; }).join('') + '</span></div>'; }
  V.sound = function (s) {
    s = s || 'tone'; var h = '<div class="page' + (s === 'fin' ? '' : ' fl') + '">' + lvCard(1) + '<div class="chips">' + [['tone', '聲調'], ['ini', '聲母'], ['fin', '韻母'], ['sandhi', '變調'], ['rule', '規則']].map(function (x) { return '<button class="chip ' + (x[0] === s ? 'on' : '') + '" data-go="sound" data-sub="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="btn" style="margin-left:auto" data-act="drill" data-t="' + s + '">練' + { tone: '聽聲調', ini: '聽聲母', fin: '聽韻母', sandhi: '變調', rule: '規則' }[s] + '</button></div>';
    if (s === 'rule') h += ruleGrid(0, 10);
    if (s === 'tone') h += toneCards('') + '<p style="font-size:18px;line-height:1.7;color:#444">口訣：獅、虎、豹、鱉、猴、狗、象、鹿。<br>聲調分平、上、去、入，各有陰陽：第 1～4 調是陰，第 5～8 調是陽。第 6 調和第 2 調相同；第 4、8 調短促，<span class="nw">字尾有 p、t、k、h。</span></p>';
    if (s === 'ini') h += '<div class="sounds">' + INI.map(function (k) { return sndCard(k, E.Z.I[k] + (HOW[k] ? '；' + HOW[k] : ''), exw(function (p) { return p.ini === k; }), 'initial/' + k); }).join('') + sndCard('－', '沒有聲母，直接從韻母開始', exw(function (p) { return !p.ini; })) + '</div>';
    if (s === 'fin') h += FIN.map(function (g) { return '<h2 class="sec">' + g[0] + '</h2><div class="sounds">' + g[1].split(' ').map(function (k) { var L = exw(function (p) { return p.finBare === k; }); if (!L.length) return ''; return sndCard(k, finHow(k), L, 'final/' + k); }).join('') + '</div>'; }).join('');
    if (s === 'sandhi') h += '<div class="srow"><div class="card">' + sdaBox() + '</div><div class="rg r3">' + SR3 + '</div></div><h2 class="sec">同一個字，聽兩次</h2><div class="slist">' + E.pool.sandhi.filter(function (w) { return E.single[Array.from(w.h)[0] + '|' + C.sylls(w.t)[0].s]; }).slice(0, 30).map(function (w) { var p = C.sandhi(w.t, w.h, 'ok').list[0], c = Array.from(w.h)[0]; return '<div class="it" style="flex-direction:column"><div class="pair"><button data-play="' + E.single[c + '|' + p.s] + '">' + c + ' <span class="tl">' + esc(p.s) + '</span></button><button data-play="' + w.a + '">' + esc(w.h) + ' <span class="tl">' + esc(w.t) + '</span></button></div><p style="margin:0">「' + c + '」第 ' + p.tone + ' 調 → 第 ' + p.to + ' 調</p></div>'; }).join('') + '</div><p style="color:#444;line-height:1.6">第 5 調在偏泉腔地區變第 3 調，本站採偏漳腔的第 7 調。「地動」這類「主角＋動作」的詞，前字不變調。</p>';
    main.innerHTML = h + '</div>'; fitRg();
  };

  /* ---------- 詞彙、例句 ---------- */
  function state(w) { var r = st.w[w.id]; return r ? '<span class="bx">' + (r[0] >= 4 ? '已熟' : '學習中') + '</span>' : ''; }
  function more(L, k, f) { return L.slice(0, k).map(f).join('') + (L.length > k ? '<button class="btn o" data-act="more" data-k="' + (k + 60) + '">再顯示 60 筆</button>' : ''); }
  V.words = function (s, k) {
    if (s == null || s === '') { main.innerHTML = '<div class="page fl">' + lvCard(1) + '<h2 class="sec">' + n(E.W.length) + ' 個常用詞，挑一個主題</h2><div class="themes">' + E.themes.map(function (t, i) { var L = E.W.filter(function (w) { return w.th === i; }), d = L.filter(function (w) { return st.w[w.id]; }).length; return '<button data-go="words" data-sub="' + i + '"><b>' + t + '</b>' + bar(d, L.length) + '<small>學過 ' + d + ' / ' + L.length + ' 詞</small></button>'; }).join('') + '</div></div>'; return; }
    var L = E.W.filter(function (w) { return w.th === +s; });
    main.innerHTML = '<div class="page">' + lvCard(1) + '<div class="chips"><button class="chip" data-go="words">所有主題</button><h2 class="sec">' + E.themes[+s] + '</h2><button class="btn" style="margin-left:auto" data-go="learn" data-sub="' + s + '">學這一類</button></div><div class="list">' + more(L, k || 60, function (w) { return item(w, state(w)); }) + '</div></div>';
  };
  function sItem(s) { return '<div class="it">' + spk(s.a) + '<div style="flex:1;min-width:0">' + sent(s.g) + '<p>' + esc(s.z || s.d) + '</p></div>' + favBtn(s.z ? s.id : 'p' + s.id) + '</div>'; }
  V.sents = function (s, k) {
    s = s || 'short'; var L = s === 'prov' ? E.P : E.pool.listen.filter(function (x) { return /[。！？]$/.test(x.han) && (s === 'short' ? x.tiles.length <= 4 : s === 'mid' ? x.tiles.length > 4 && x.tiles.length <= 7 : x.tiles.length > 7); });
    main.innerHTML = '<div class="page">' + lvCard(1) + '<div class="chips">' + [['short', '短句'], ['mid', '中句'], ['long', '長句'], ['prov', '俗諺']].map(function (x) { return '<button class="chip ' + (x[0] === s ? 'on' : '') + '" data-go="sents" data-sub="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="btn" style="margin-left:auto" data-act="drill" data-t="' + (s === 'prov' ? 'prov' : 'order') + '">' + (s === 'prov' ? '考俗諺' : '練聽句重組') + '</button></div><p style="color:#444;font-size:17px">共 ' + n(L.length) + ' 句。點任何一個詞看詞卡。</p><div class="slist">' + more(L, k || 60, sItem) + '</div></div>';
  };

  /* ---------- 測驗、複習、我的 ---------- */
  var KIND = { all: ['全部', Object.keys(E.pool)], hear: ['聽力', ['hear', 'listen', 'order']], read: ['讀音拼寫', ['read', 'type']], mean: ['詞義', ['mean', 'pick', 'cloze']], snd: ['聲調發音', ['zsnd', 'zfill', 'tone', 'ini', 'fin', 'sandhi', 'rule']], prov: ['俗諺', ['prov']], vid: ['影片', VT] };
  V.quiz = function () {
    var o = st.opt, a = didAll(); if (!KIND[o.kind]) o.kind = 'all';
    main.innerHTML = '<div class="page qz">' + lvCard(1) + '<div><h2 class="sec">已練習 ' + n(a) + ' / ' + n(E.total) + ' 題' + (st.cyc.all ? '（第 ' + (st.cyc.all + 1) + ' 輪）' : '') + '</h2><div style="margin-top:12px">' + bar(a, E.total) + '</div></div><div class="qs"><div><h2 class="sec">範圍</h2><div class="chips">' + Object.keys(KIND).map(function (k) { return '<button class="chip ' + (o.kind === k ? 'on' : '') + '" data-act="kind" data-k="' + k + '">' + KIND[k][0] + '</button>'; }).join('') + '</div></div><div><h2 class="sec">題數</h2><div class="chips">' + [10, 20, 30, 50].map(function (k) { return '<button class="chip ' + (o.n === k ? 'on' : '') + '" data-act="num" data-k="' + k + '">' + k + ' 題</button>'; }).join('') + '</div></div><button class="btn" data-act="quiz">開始測驗</button></div><div class="themes">' + Object.keys(E.pool).map(function (t) { return '<button data-act="drill" data-t="' + t + '"><b>' + C.TYPES[t] + '</b>' + bar(did(t), E.pool[t].length) + '<small>' + n(did(t)) + ' / ' + n(E.pool[t].length) + ' 題</small></button>'; }).join('') + '</div></div>';
  };
  function drill(ts, k, more, act) { enter(); start({ items: take({ n: k, types: ts }), next: act, more: more, drill: 1 }); }
  V.review = function () {
    var d = due(), soon = Object.keys(st.w).filter(function (i) { return st.w[i][1] === day(1); }).length;
    if (!d.length) { main.innerHTML = '<div class="page rv">' + lvCard(1) + '<div class="empty"><b>今天沒有要複習的詞</b><p>' + (learned() ? '明天有 ' + soon + ' 個詞會回來。學過的詞答對後，會隔 1、2、4、8 天再出現；答錯當天就再來。' : '先學幾個新詞，之後會照記憶的狀況自動安排複習。') + '</p><div class="row"><button class="btn" data-go="learn">學新詞</button><button class="btn w" data-go="quiz">去測驗</button></div></div></div>'; return; }
    flash(d.slice(0, 20), 0, false);
  };
  function flash(L, i, open) {
    if (i >= L.length) { var d = due().length; main.className = ''; main.innerHTML = '<div class="done"><b class="n">' + L.length + '</b><p style="font-size:22px">個詞複習完了' + (d ? '，還有 ' + d + ' 個。' : '，今天的份都完成。') + '</p>' + lvCard() + '<button class="btn" data-go="' + (d ? 'review' : 'learn') + '">' + (d ? '繼續複習' : '學新詞') + '</button></div>'; flash.s = null; return; }
    var w = E.byId[L[i]], s = w.s.length ? E.S[w.s[0]] : null; flash.s = { L: L, i: i }; main.className = 'fix';
    main.innerHTML = '<div class="run"><div class="rtop"><button class="xbtn" data-act="quit">結束</button>' + rpB() + bar(i, L.length) + '<span>' + (i + 1) + ' / ' + L.length + '</span></div><div class="flash"><div class="card">' + '<span class="hz" style="font-size:clamp(46px,13dvh,130px);font-weight:900;line-height:1.1">' + esc(w.h) + '</span>' + (open ? '<div class="row" style="justify-content:center">' + spk(w.a) + '<span class="tl" style="font-size:30px">' + esc(w.t) + '</span></div><p style="font-size:clamp(18px,2.8dvh,28px);line-height:1.5">' + esc(w.d || '與華語同詞') + '</p>' + (s ? '<div class="ex" style="text-align:left">' + spk(s.a, 'sm') + '<div>' + sent(s.g) + '<p>' + esc(s.z) + '</p></div></div>' : '') : '<p style="font-size:20px;color:#555">先唸出來，再想意思。</p>') + '</div></div><div class="fb end">' + (open ? '<button class="btn w" data-act="fno">還不熟</button><button class="btn" data-act="fok">記得</button>' : '<button class="btn" data-act="fopen">看答案</button>') + '</div></div>';
    fitAll(); if (open) auto(w.a);
  }
  V.mine = function () {
    var wz = Object.keys(st.wk).sort(function (a, b) { return st.wk[b] - st.wk[a]; }).slice(0, 12).map(function (k) { var t = k[0], v = k.slice(2), a = t === 'i' ? 'my:initial/' + v : t === 'f' ? 'my:final/' + v : C.TONE[v] ? tnA(v) : ''; return a ? '<button data-play="' + a + '">' + { i: '聲母 ', f: '韻母 ', t: '' }[t] + '<b class="tl">' + (t === 't' ? '第 ' + v + ' 調' : esc(v)) + '</b><small>錯 ' + st.wk[k] + ' 次</small></button>' : ''; }).join('');
    var wk = Object.keys(st.wrong).length, F = Object.keys(st.fav), fw = [], fs = [];
    F.forEach(function (k) { if (k[0] === 'w') { var w = E.byId[k.slice(1)]; if (w) fw.push(w); } else if (k[0] === 'p') { var p = E.idx.prov[k.slice(1)] || E.P.find(function (x) { return 'p' + x.id === k; }); if (p) fs.push(p); } else { var s = E.S.find(function (x) { return x.id === k; }); if (s) fs.push(s); } });
    main.innerHTML = '<div class="page"><h2 class="sec">我的等級</h2>' + lvCard() + '<div class="lvs">' + LV.map(function (x, i) { var l = i + 1, me = level(); return '<div class="' + (l === me ? 'now' : l < me ? 'ok' : '') + '">' + bear(l, 1) + '<b>Lv.' + l + '</b><span>' + x + '</span><small>' + n(need(l)) + ' XP</small></div>'; }).join('') + '</div><h2 class="sec">怎麼得到 XP</h2><div class="xpw">' + [['10', '答對一題'], ['2', '答錯也有'], ['12', '錯題練對'], ['5', '複習記得'], ['2', '新詞過一關'], ['20', '從零上完一課'], ['10', '影片看 20 秒'], ['3', '查新詞'], ['3', '錄音跟讀'], ['1', '點讀聽音收藏']].map(function (x) { return '<div><b>+' + x[0] + '</b><span>' + x[1] + '</span></div>'; }).join('') + '</div><ol class="note nl"><li>點讀、聽音、收藏、影片和從零的課，同一項只計一次。</li><li>查新詞每天最多 10 個。</li></ol><h2 class="sec">常錯的音</h2>' + (wz ? '<div class="wz">' + wz + '</div>' : '<div class="empty">新詞測驗答錯的聲母、韻母、聲調會記在這裡，之後會優先考你。</div>') + '<h2 class="sec">錯題 ' + wk + ' 題</h2>' + (wk ? '<div><button class="btn" data-act="wrong">只練錯題</button></div>' : '<div class="empty">答錯的題目會自動收進來，答對後移除。</div>') +
      '<h2 class="sec">收藏</h2>' + (favL().length ? '<div class="vbt" style="margin:0">' + favBn() + shufBn('fav') + '</div>' : '') + (fw.length || fs.length ? '<div class="list">' + fw.map(function (w) { return item(w, favBtn('w' + w.id)); }).join('') + '</div><div class="slist">' + fs.map(sItem).join('') + '</div>' : '<div class="empty">點星號，就能把詞和句子收在這裡。</div>') +
      '<h2 class="sec">進度備份</h2><div class="empty"><p>進度只存在這個瀏覽器。換手機或電腦時，先下載再到新裝置匯入。</p><div class="row" style="margin-top:14px"><button class="btn" data-act="exp">下載進度</button><button class="btn o" data-act="imp">匯入進度</button><input type="file" id="impf" accept=".json,application/json" hidden></div></div></div>';
  };

  /* ---------- 事件 ---------- */
  /* ---------- 回報：自動帶入是哪一題、哪張卡，使用者只選原因（v30；收件程式 tools/回報/Code.gs） ---------- */
  function rpB() { return rpOn ? '<button class="rpb" data-act="rp" title="這裡有錯，告訴老師">回報</button>' : ''; }
  function rpOpt(o) { return !o ? '' : o.h || o.z || o.t || (o.tone ? '第 ' + o.tone + ' 調' : ''); }
  function rpAt() { // id 前綴：q 題目、n 新詞測驗、w 詞卡、v 影片、z 從零圖卡、p 頁面；title 給老師看，show 給使用者看（不可洩漏答案）
    var k = SK.length ? SK[SK.length - 1].key : '', wid = function (w) { return 'w:' + w.h + '|' + w.t; }, w, v, q, it, T;
    if (k[0] === 'w') return { id: 'w:' + k.slice(1), kind: '詞卡', title: k.slice(1).replace('|', ' '), show: '詞卡「' + k.slice(1).split('|')[0] + '」' };
    if (k[0] === 'v') { v = E.vById[k.slice(1)]; return { id: 'v:' + v.id, kind: '影片', title: E.SER[v.k][0] + ' ' + v.h, show: '影片「' + v.h + '」' }; }
    if (run && (it = run.items[run.i])) {
      if (T = run.tq) return { id: 'n:' + T.w.h + '|' + T.w.t, kind: '新詞測驗', title: T.w.h + ' ' + T.w.t + '｜' + T.cur.ask, show: '這一題：' + T.cur.ask, mine: T.mine || '' };
      if (w = it.teach) return { id: wid(w), kind: '詞卡', title: w.h + ' ' + w.t, show: '詞卡「' + w.h + '」' };
      if (it.card) return { id: 'z:' + (run.zn || 0), kind: '從零圖卡', title: '第 ' + run.zn + ' 課第 ' + (it.at + 1) + ' 頁', show: '第 ' + run.zn + ' 課圖卡' };
      q = run.q; w = q.s ? q.s.han : q.p ? q.p.han : q.w ? q.w.h + ' ' + q.w.t : q.u ? q.u.h + ' ' + q.u.t : q.z ? q.z.h + ' ' + q.z.t : q.v ? q.v.h : q.r ? window.TJ.R[q.r.i].t.replace(/\|/g, '') : '';
      return { id: 'q:' + q.key, kind: '題目', title: C.TYPES[q.type] + '｜' + w, show: '這一題：' + q.ask, mine: run.done ? run.mine : '' };
    }
    if (flash.s && view === 'review' && main.querySelector('.flash')) { w = E.byId[flash.s.L[flash.s.i]]; return { id: wid(w), kind: '詞卡', title: w.h + ' ' + w.t, show: '詞卡「' + w.h + '」' }; }
    k = TABS.filter(function (t) { return t[0] === view; })[0][1]; return { id: 'p:' + view + (sub != null ? '/' + sub : ''), kind: '頁面', title: k, show: '「' + k + '」這一頁' };
  }
  var rpBx = null, rpBusy = false, rpF = null, rpAtNow = null;
  function rpDay() { var d = day(); try { var o = JSON.parse(localStorage.getItem('taigi-self-report')); if (o && o.d === d) return o; } catch (e) {} return { d: d, n: 0, k: [] }; }
  function rpDev() { // 匿名裝置代碼：亂數，不含個人資料，只用來分辨是不是同一台裝置
    var v = rpDev.v || ''; if (!v) try { v = localStorage.getItem('taigi-self-report-dev') || ''; } catch (e) {}
    if (!/^d[a-z0-9]{7}$/.test(v)) { v = 'd' + Array.from(crypto.getRandomValues(new Uint8Array(7)), function (x) { return 'abcdefghijkmnpqrstuvwxyz23456789'[x & 31]; }).join(''); try { localStorage.setItem('taigi-self-report-dev', v); } catch (e) {} }
    return rpDev.v = v;
  }
  function rpClose() { rpBx.hidden = true; $('app').inert = sheet.inert = false; if (rpF && rpF.isConnected) rpF.focus({ preventScroll: true }); }
  function rpSend(why, note) {
    if (rpBusy) return; var a = rpAtNow, o = rpDay(), k = a.id + '|' + why, c = new AbortController(), tm;
    if (why !== '其他' && o.k.indexOf(k) >= 0) { rpClose(); toast('這裡今天回報過了，感謝你'); return; }
    if (o.n >= 20) { rpClose(); toast('今天回報夠多了，明天再來'); return; }
    rpBusy = true; rpBx.classList.add('busy'); tm = setTimeout(function () { c.abort(); }, 20000);
    fetch(RPU, { method: 'POST', signal: c.signal, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ id: a.id, kind: a.kind, title: a.title.slice(0, 80), mine: (a.mine || '').slice(0, 60), scr: innerWidth + 'x' + innerHeight, ver: window.TJU || '', why: why, note: note || '', dev: rpDev() }) })
      .then(function (r) { return r.json(); }).then(function (j) {
        var m = { paused: '目前暫停回報', busy: '今天收滿了', item: '這一題收滿了', other: '今天收滿了', dev: '今天回報夠多了', blocked: '這台不能回報' }[j.error];
        if (!j.ok && !m) throw 0; if (j.ok) { o.n++; if (why !== '其他') o.k.push(k); try { localStorage.setItem('taigi-self-report', JSON.stringify(o)); } catch (e) {} }
        rpClose(); toast(j.ok ? '收到了，感謝你！' : m);
      }).catch(function () { toast('沒有送出去，請再按一次'); }).then(function () { clearTimeout(tm); rpBusy = false; rpBx.classList.remove('busy'); });
  }
  function rpOpen() {
    clr(); try { au.pause(); } catch (e) {} stopRec(); clearTimeout(tqAns.t); /* 答對自動往下的計時先停 */ rpF = document.activeElement; var a = rpAtNow = rpAt(), q = a.kind === '題目' || a.kind === '新詞測驗';
    if (!rpBx) {
      rpBx = document.createElement('div'); rpBx.className = 'rp'; rpBx.setAttribute('role', 'dialog'); rpBx.setAttribute('aria-modal', 'true'); rpBx.setAttribute('aria-label', '回報問題'); document.body.insertBefore(rpBx, $('toast'));
      rpBx.addEventListener('click', function (e) { var b = e.target.closest('button'); if (e.target === rpBx || b && b.className === 'rp-x') rpClose(); else if (b && b.dataset.why) rpSend(b.dataset.why, rpBx.querySelector('input').value.trim()); e.stopPropagation(); });
      rpBx.addEventListener('submit', function (e) { e.preventDefault(); e.stopPropagation(); var v = rpBx.querySelector('input').value.trim(); if (v) rpSend('其他', v); else toast('先寫哪裡有問題'); });
      window.addEventListener('keydown', function (e) { if (rpBx.hidden) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); rpClose(); } }, true);
    }
    rpBx.innerHTML = '<div class="rp-c"><div class="rp-h"><b>哪裡有問題？</b><button type="button" class="rp-x" aria-label="關閉">✕</button></div><p class="rp-at">' + esc(a.show) + '</p><div class="rp-g">' + [q ? '答案不對' : '畫面跑掉', '發音不對', '文字不對', '播不出來'].map(function (w) { return '<button type="button" data-why="' + w + '">' + w + '</button>'; }).join('') + '</div><form class="rp-f"><input maxlength="100" placeholder="其他問題" aria-label="其他問題，請不要寫姓名" autocomplete="off"><button>送出</button></form><p class="rp-n"><span class="nw">請別寫姓名。</span><span class="nw">會記錄畫面大小</span><span class="nw">和匿名裝置代碼。</span></p></div>';
    rpBx.hidden = false; $('app').inert = sheet.inert = true; rpBx.querySelector('.rp-g button').focus({ preventScroll: true });
  }

  var ACT = {
    rp: function () { rpOpen(); },
    rec: function (b) { rec1(b); },
    mine: function (b) { var u = b.closest('.mic')._u; if (!u) return; tok++; clr(); try { au.pause(); } catch (e) {} if (myA) myA.pause(); myA = new Audio(u); myA.play().catch(function () { toast('播不出來，請再錄一次'); }); },
    vplay: function (b) { var el = b.closest('.vid'), c = el._c; if (!c || !c.play) return; if (c.on) { c.pause(); return; } tok++; clr(); try { au.pause(); } catch (e) {} c.play(); if (E.vById[el.dataset.v].f) { setTimeout(function () { if (el._c === c && !c.on) toast('請點影片中間的播放鈕'); else if (el._c === c) saw(el.dataset.v, el); }, 1200); return; } saw(el.dataset.v, el); },
    vnext: function (b) { nextV(b.closest('.vid')); },
    shuf: function (b) { var v = pickV(b.dataset.k); if (v) openVideo(v, b.dataset.k); },
    vfull: function (b) { var e = b.closest('.vid'), r = e.requestFullscreen || e.webkitRequestFullscreen; if (document.fullscreenElement === e) { document.exitFullscreen(); return; } if (e.classList.contains('big')) { e.classList.remove('big'); fitAll(); return; } var f = function () { e.classList.add('big'); placeP(e); }; if (!r) return f(); var p = r.call(e); if (p && p.catch) p.catch(f); },
    wtab: function (b) { var d = b.closest('.wd'); d.dataset.t = b.dataset.k; d.querySelectorAll('.wtabs .chip').forEach(function (x) { x.classList.toggle('on', x === b); }); if (b.dataset.k === 't') trOpen(d); fitAll(); },
    trans: function (b) { var d = b.closest('.wd'), on = d.dataset.t !== 't'; d.dataset.t = on ? 't' : 'b'; d.querySelectorAll('.wtabs .chip').forEach(function (x) { x.classList.toggle('on', x.dataset.k === d.dataset.t); }); b.textContent = on ? '看字卡' : '翻譯'; if (on) trOpen(d); fitAll(); },
    trdir: function (b) { var x = b.closest('.tr'); x._rev = !x._rev; trDir(x); var c = x._c, q = x.querySelector('.trq'); if (c && c.tokens.length) q.value = x._rev ? trHan(x) : c.zh || x._zh || ''; trRun(x); },
    trmic: function (b) { trMic(b); },
    trpick: function (b) { var x = b.closest('.tr'); x._i = +b.dataset.i; trDraw(x); trWord(x); },
    trset: function (b) { var x = b.closest('.tr'), c = x._c, k = c.tokens[x._i], a = k.alts[+b.dataset.k]; k.tg = a.tg; k.src = a.src; var z = c.zh; x._c = window.TaigiMT.finish(c.tokens, c.memory); x._c.zh = z; x._mem = false; trDraw(x); trWord(x); },
    trmem: function (b) { var x = b.closest('.tr'); x._mem = !x._mem; x._i = -1; trDraw(x); },
    flang: function (b) { fLang(b.dataset.k); if ($('fq').value.trim()) runFind(); else $('fq').focus(); }, fz: function () { fLang('z'); runFind(); },
    trnum: function (b) { trNum = !trNum; document.querySelectorAll('.tr').forEach(function (x) { if (x._c) trDraw(x); }); },
    trcopy: function (b) { var x = b.closest('.tr'); trCopy(b.dataset.k === 'h' ? trHan(x) : trT(trTl(x))); },
    trsay: function (b) { play('tl:' + trTl(b.closest('.tr')), b); },
    trit: function (b) { trIt(b); },
    close: function () { closeSheet(); sync(); }, back: back, quit: back, next: function () { if (run) { if (run.tq) return tqNext(); run.i++; step(); } }, tqre: function () { if (run) tqStart(run.items[run.i]); }, sda: function (b) { var x = b.closest('.sda'); x.dataset.pin = 1; sdaShow(x, +b.dataset.k); },
    slow: function (b) { st.opt.slow = st.opt.slow ? 0 : 1; save(); document.querySelectorAll('[data-act=slow]').forEach(function (x) { x.textContent = st.opt.slow ? '慢速中' : '慢速'; x.setAttribute('aria-pressed', !!st.opt.slow); }); var p = b.parentElement.querySelector('.spk'); if (p) play(p.dataset.play, p); },
    lesson: function () { go('learn', lastTh); }, znext: function () { var i = +V.zero.n; if (i < E.Z.L.length) go('zero', i + 1); else go('learn'); }, zall: function () { seq([].slice.call(main.querySelectorAll('.zg [data-play]'))); },
    sdp: function (b) { var r = b.closest('.sdr'); r.dataset.pin = 1; sdShow(r, +b.dataset.k); }, /* 自己點過就停在那一個字 */
    spell: function (b) { var w = b.closest('.wd'), L = [].slice.call(w.querySelectorAll('.pz [data-play]')), one = w.querySelectorAll('.sy').length === 1; seq(L.filter(function (x) { return !x.classList.contains('tn') && x.dataset.play.indexOf('tl:') < 0 && !(one && x.classList.contains('sb')); }).concat(w.querySelector('.sp .spk'))); }, /* 聲母→韻母→音節，最後整詞 */
    more: function (b) { var y = main.scrollTop; top1().k = +b.dataset.k; V[view](sub, +b.dataset.k); main.scrollTop = y; },
    drill: function (b) { var t = b.dataset.t; main.scrollTop = 0; ACT.drill.t = t; drill([t], 10, '再練 10 題', 'again'); }, again: function () { drill([ACT.drill.t], 10, '再練 10 題', 'again'); },
    kind: function (b) { st.opt.kind = b.dataset.k; save(); V.quiz(); }, num: function (b) { st.opt.n = +b.dataset.k; save(); V.quiz(); },
    quiz: function () { drill(KIND[st.opt.kind][1], st.opt.n, '再測一次', 'quiz'); },
    wrong: function () { var Q = E.shuffle(Object.keys(st.wrong)).map(function (k) { var q = E.fromKey(k); if (!q) delete st.wrong[k]; return q; }).filter(Boolean).slice(0, 20); if (!Q.length) { go('mine'); return; } enter(); start({ items: Q, next: 'wrong', more: '繼續練錯題' }); },
    fopen: function () { flash(flash.s.L, flash.s.i, true); }, fok: function () { fl(true); }, fno: function () { fl(false); },
    exp: function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })); a.download = '台語好工夫_進度_' + day() + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }, imp: function () { $('impf').click(); }
  };
  function fl(ok) { var s = flash.s, id = s.L[s.i]; grade(id, ok); gain(ok ? 5 : 2, 'f' + day() + id + (ok ? 'k' : 'h')); if (!ok) { if (s.L.slice(s.i + 1).indexOf(id) < 0 && s.L.length < 40) s.L.push(id); } save(); flash(s.L, s.i + 1, false); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vid],[data-vin],[data-play],[data-fav],[data-act],[data-word],[data-pen],[data-opt],[data-tile],[data-un],[data-go]');
    if (!b) { if (e.target === sheet) { closeSheet(); sync(); } return; } var d = b.dataset;
    if (d.vid) openVideo(E.vById[d.vid]);
    else if (d.vin) openVideo(E.vById[d.vin]);
    else if (d.play) { if (b.classList.contains('sb')) sylSeq(b); else play(d.play, b); if (!b.closest('.ask')) gain(1, 'p' + (b.classList.contains('sb') ? 's' : '') + d.play); }
    else if (d.fav) { if (st.fav[d.fav]) delete st.fav[d.fav]; else { st.fav[d.fav] = 1; gain(1, 's' + d.fav); } save(); document.querySelectorAll('[data-fav="' + d.fav + '"]').forEach(function (x) { x.classList.toggle('on', !!st.fav[d.fav]); x.setAttribute('aria-pressed', !!st.fav[d.fav]); });
      if (d.fav.slice(0, 2) === 'v:') { var fo = !!st.fav[d.fav]; document.querySelectorAll('[data-hb="' + d.fav.slice(2) + '"]').forEach(function (x) { x.hidden = !fo; }); toast(fo ? '已加入我的最愛' : '已從我的最愛移除'); if (view === 'video') { var y = main.scrollTop; V.video(VK); main.scrollTop = y; } } }
    else if (d.act) ACT[d.act](b);
    else if (d.word) openWord(byId(d.word));
    else if (d.pen) pen(d.pen);
    else if (d.opt) { if (run && run.tq) tqAns(+d.opt); else if (run && !run.done) settle(+d.opt === run.q.ans, +d.opt); }
    else if (d.tile) { if (!run || run.done || b.classList.contains('used')) return; run.pick.push(+d.tile); drawLine(); if (run.pick.length === run.q.tiles.length) settle(run.pick.map(function (i) { return run.q.tiles[i][0]; }).join('') === run.q.answer); }
    else if (d.un) { if (run && !run.done) { run.pick.splice(+d.un, 1); drawLine(); } }
    else if (d.go) go(d.go, d.sub, !!b.closest('#tabs'));
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault(); if (e.target.className === 'trf') { var tx = e.target.closest('.tr'); tx._used = true; document.activeElement.blur(); trRun(tx); return; }
    if (e.target.id === 'typ') { var v = $('ti').value; if (run && !run.done && v.trim()) { $('ti').readOnly = true; var ok = run.q.accept.indexOf(C.norm(v)) >= 0; $('ti').style.background = ok ? '#c9f2d9' : '#ffd6d2'; settle(ok); } }
    if (e.target.id === 'vfind') { V.video.q = $('vq').value.trim(); V.video(VK); }
    if (e.target.id === 'find') runFind();
  });
  document.addEventListener('input', function (e) { if (e.target.id !== 'ti' || e.isComposing) return; var el = e.target, v = el.value; if (!/[A-Za-z][1-9]/.test(v)) return; var c = el.selectionStart, a = C.num2mark(v.slice(0, c)), b = C.num2mark(v.slice(c)); if (a + b !== v) { el.value = a + b; el.setSelectionRange(a.length, a.length); } });
  document.addEventListener('change', function (e) { if (e.target.id !== 'impf' || !e.target.files[0]) return; e.target.files[0].text().then(function (t) { var o = JSON.parse(t); if (!o || typeof o.xp !== 'number' || typeof o.w !== 'object') throw 0; st = merge(o); save(); go('mine'); toast('進度已匯入'); }).catch(function () { toast('這不是練出台語好工夫的進度檔'); }); });
  document.addEventListener('input', function (e) { if (e.target.className !== 'trq') return; e.target.closest('.tr')._used = true; if (/\n/.test(e.target.value)) e.target.value = e.target.value.replace(/\n/g, ''); fitAll(); });
  document.addEventListener('keydown', function (e) {
    if (e.target.className === 'trq') { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.target.form.requestSubmit(); } if (e.key !== 'Escape') return; }
    var bg = document.querySelector('.vid.big'); if (e.key === 'Escape' && bg) { bg.classList.remove('big'); fitAll(); return; }
    if (e.key === 'Escape' && !sheet.hidden) { back(); return; }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && topV() && e.target.tagName !== 'INPUT') { e.preventDefault(); nextV(topV()); return; }
    if (e.target.classList && e.target.classList.contains('gw') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); return; }
    if (!run || !sheet.hidden || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-5]$/.test(e.key)) { var o = main.querySelector('[data-opt="' + (e.key - 1) + '"]'); if (o && !run.done) o.click(); }
    else if (e.key === ' ' || e.key === 'r') { var s = main.querySelector('.stage [data-play],.wh [data-play]'); if (s) { e.preventDefault(); play(s.dataset.play, s); } }
  });
  var h = location.hash.slice(1).split('/');
  hist = history.state && history.state.d || 0; if (h[0] === 'home' || !V[h[0]]) h = [];
  if (h[0]) { if (h[1] != null && (h[0] === 'words' || h[0] === 'zero')) PS.push({ v: h[0], s: null }); PS.push({ v: h[0], s: h[1] == null ? null : h[1] }); show(h[0], h[1]); } else show('home');
  sync();
  (function () { // ?rp=回報代碼：老師從試算表直接打開被回報的那一題、詞卡或影片
    var m = /[?&]rp=([^&]+)/.exec(location.search), k, t, v, q; if (!m) return; try { k = decodeURIComponent(m[1]); } catch (e) { return; } t = k[0]; v = k.slice(2);
    if (t === 'q' && (q = E.fromKey(v))) { enter(); start({ items: [q], next: 'lesson', more: '學新詞' }); } else if (t === 'w' || t === 'n') pen(v); else if (t === 'v') openVideo(E.vById[v]); else if (t === 'z') go('zero', v); else if (t === 'p') go(v.split('/')[0], v.split('/')[1]);
  })();
})();
