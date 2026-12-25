/*! 台語自學 app.js — 介面、學習流程、進度 — © 2026 詹宗龍（臺中明道中學）保留一切權利。 */
(function () {
  'use strict';
  var C = window.TJCore, E = C.Engine(window.TJ, null, window.TJV), $ = function (i) { return document.getElementById(i); }, main = $('main'), sheet = $('sheet'), sheetIn = $('sheetIn');
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var I = {
    spk: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9v6h4l5 5V4L7 9zm13.5 3A4.5 4.5 0 0 0 14 8v8a4.5 4.5 0 0 0 2.5-4zM14 3.2v2.1a7 7 0 0 1 0 13.4v2.1a9 9 0 0 0 0-17.6z"/></svg>',
    star: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2.5 2.9 6.1 6.6.9-4.8 4.6 1.2 6.6L12 17.5l-5.9 3.2 1.2-6.6L2.5 9.5l6.6-.9z"/></svg>'
  };

  /* ---------- 進度（只存本機） ---------- */
  var KEY = 'taigi-self-1', mem = false;
  function blank() { return { xp: 0, days: {}, last: '', streak: 0, w: {}, seen: {}, cyc: {}, wrong: {}, fav: {}, paid: {}, vw: {}, opt: { n: 10, kind: 'all', slow: 0 }, lv: 1 }; }
  var st = blank();
  function merge(o) { var b = blank(); if (o && typeof o === 'object') Object.keys(b).forEach(function (k) { if (o[k] != null && typeof o[k] === typeof b[k]) b[k] = o[k]; }); b.opt = Object.assign(blank().opt, b.opt); return b; }
  try { st = merge(JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { mem = true; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { mem = true; } }
  function day(n) { var d = new Date(); d.setDate(d.getDate() + (n || 0)); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function today() { return st.days[day()] || (st.days[day()] = { xp: 0, q: 0 }); }
  function touch() { var d = day(); if (st.last === d) return; st.streak = st.last === day(-1) ? st.streak + 1 : 1; st.last = d; }
  function streak() { return st.last === day() || st.last === day(-1) ? st.streak : 0; }

  var VT = ['vread', 'vcloze', 'vhear', 'vmean', 'vfind', 'vchar', 'vnew', 'vmulti', 'vtone'].filter(function (t) { return E.pool[t]; });   // 影片題型
  /* 等級：門檻由題庫總數自動算，題庫變大不必手動重訂；曾到過的等級不會倒退 */
  var LV = ['開口新手', '聽音學徒', '聲調新兵', '聲母小將', '韻母能手', '變調見習生', '詞彙收集者', '例句跟讀員', '日常會話者', '聽力好手', '拼音熟手', '變調高手', '俗諺愛好者', '流利說話者', '台語導覽員', '市場通', '講古學徒', '講古師傅', '台語達人', '台語宗師'];
  function need(l) { return l <= 1 ? 0 : Math.round(E.total * 8 * Math.pow((l - 1) / 19, 2.6) / 10) * 10 + (l - 1) * 40; }
  function level() { var l = 1; while (l < 20 && st.xp >= need(l + 1)) l++; if (l > st.lv) st.lv = l; return Math.max(l, st.lv); }
  function xp(n, once) {
    if (once) { if (st.paid[once]) return 0; st.paid[once] = 1; }
    var a = level(); st.xp += n; today().xp += n; touch(); if (level() > a) toast('升級：Lv.' + level() + ' ' + LV[level() - 1]); return n;
  }

  function lvCard() { var l = level(), a = need(l), b = need(l + 1); return '<div class="lvc"><span class="bd">🏅<b>Lv.' + l + '</b></span><div class="mn"><b>' + LV[l - 1] + '</b>' + bar(st.xp - a, b - a) + '<small>' + (l < 20 ? '再 ' + n(Math.max(0, b - st.xp)) + ' XP 升級' : '已達最高等級') + '</small></div></div>'; }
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
  function url(a) { return /^\d+$/.test(a) ? BASE + 'subak/' + Math.floor(a / 1000) + '/' + a + '.mp3' : BASE + a + '.mp3'; }
  function clr() { if (cur) cur.classList.remove('load', 'playing'); cur = null; }
  function play(a, el) {
    var my = ++tok; clr(); try { au.pause(); } catch (e) {}
    cur = el || null; if (cur) { cur.classList.remove('err'); cur.classList.add('load'); }
    if (String(a).indexOf('tl:') === 0) return holo(a.slice(3), my);
    au.src = url(a); au.playbackRate = au.defaultPlaybackRate = st.opt.slow ? 0.72 : 1; if ('preservesPitch' in au) au.preservesPitch = true;
    var fail = function (e) { if (my !== tok || e && e.name === 'AbortError') return; var c = cur; clr(); if (e && e.name === 'NotAllowedError') { if (c) toast('點一下喇叭就會播放'); return; } if (c) c.classList.add('err'); toast('播不出來，請檢查網路後再點一次'); };
    au.onplaying = function () { if (my === tok && cur) { cur.classList.remove('load'); cur.classList.add('playing'); } };
    au.onended = function () { if (my === tok) clr(); }; au.onerror = function () { fail(); };
    var p = au.play(); if (p && p.catch) p.catch(fail);
  }
  /* 辭典沒有錄到的詞：用 snd-plus（整詞錄音優先，查無才組合音節），用到才載入 */
  var sp = null;
  function holo(tl, my) {
    if (!sp) sp = new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'https://cyril-mingdao.github.io/taigi-class-games/assets/snd-plus.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
    sp.then(function () { if (my !== tok) return; var c = cur; clr(); window.holo(c, tl); }, function () { sp = null; if (my !== tok) return; var c = cur; clr(); if (c) c.classList.add('err'); toast('播不出來，請檢查網路後再點一次'); });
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

  /* ---------- 路由：非首頁只留一筆歷史，手機返回鍵先關詞卡、再回首頁 ---------- */
  var V = {}, view = 'home', sub = null, TABS = [['learn', '⚡學習'], ['home', '🏠首頁'], ['sound', '🔊發音'], ['words', '📚詞彙'], ['sents', '💬例句'], ['video', '🎬影片'], ['quiz', '📝測驗'], ['review', '🔁複習'], ['mine', '⭐我的']];
  function show(v, s) {
    if (v !== 'video' || s !== sub) V.video.q = '';
    view = V[v] ? v : 'home'; sub = s == null ? null : s; run = null; tok++; clr(); try { au.pause(); } catch (e) {} stopRec();
    $('tabs').innerHTML = TABS.map(function (t) { return '<button data-go="' + t[0] + '" class="' + (t[0] === view ? 'on' : '') + '"' + (t[0] === view ? ' aria-current="page"' : '') + '>' + t[1] + '</button>'; }).join('');
    main.className = ''; main.scrollTop = 0; V[view](sub);
  }
  function go(v, s) {
    closeSheet(true); if (v === 'video' && s == null) s = VK || Object.keys(E.SER)[0]; var h = '#' + v + (s != null ? '/' + s : '');
    if (v === 'home') { if (view !== 'home') { if (history.state && history.state.in) { history.back(); return; } history.replaceState(null, '', location.pathname + location.search); } show('home'); return; }
    if (history.state && history.state.in) history.replaceState({ in: 1 }, '', h); else history.pushState({ in: 1 }, '', h);
    show(v, s);
  }
  window.addEventListener('popstate', function () { if (!sheet.hidden) { closeSheet(true); if (view !== 'home') { history.pushState({ in: 1 }, '', '#' + view + (sub != null ? '/' + sub : '')); return; } } show('home'); });

  /* ---------- 首頁 ---------- */
  var full = E.S.filter(function (s) { return /[。！？]$/.test(s.han) && s.tiles.length >= 3 && s.han.length <= 11; });
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  V.home = function () {
    var s = full[hash(day()) % full.length], d = due().length, L = learned();
    var soundN = did('tone') + did('ini') + did('fin'), steps = [
      ['sound', 'tone', '1 聽懂聲調', '台語靠聲調分辨意思。先聽熟八聲調的高低。', did('tone') + ' / ' + n(E.pool.tone.length) + ' 題', did('tone') >= 20],
      ['sound', 'ini', '2 認識臺羅', '會聲母、韻母，看到拼音就唸得出來。', n(did('ini') + did('fin')) + ' / ' + n(E.pool.ini.length + E.pool.fin.length) + ' 題', did('ini') + did('fin') >= 20],
      ['sound', 'sandhi', '3 掌握變調', '同一個字放進詞裡會換調，這是開口自然的關鍵。', did('sandhi') + ' / ' + E.pool.sandhi.length + ' 題', did('sandhi') >= 10],
      ['words', null, '4 累積詞句', '每天三個新詞，舊詞快忘記時會自動回來。', n(L) + ' / ' + n(E.W.length) + ' 詞', false]];
    var now = steps.findIndex(function (x) { return !x[5]; });
    var ic = { hear: '👂', mean: '💡', pick: '🎯', read: '🔤', type: '⌨️', cloze: '🧩', order: '🧱', listen: '🎧', tone: '🎵', ini: '👄', fin: '🗣️', sandhi: '🔀', prov: '📜', vread: '📰', vmean: '🗞️', vnew: '🆕', vcloze: '📻', vhear: '🎙️', vfind: '🔍', vchar: '🀄', vmulti: '👯', vtone: '🎼' };
    var ti = ['💬', '👪', '🩺', '🍚', '🏠', '🐾', '⏰', '⛅', '🚌', '🏫', '💼', '🎭', '😊', '🏃', '🎨', '🏛️'], tv = dayVideo();
    main.innerHTML = '<div class="page"><section class="hero"><div><div class="kick">每天十題・真人發音</div><h1><span>開口講台語，</span><span class="y">一天進步一點</span></h1><p>' + n(E.W.length) + ' 個常用詞、' + n(E.total) + ' 題練習、' + n(E.V.length) + ' 支台語短片，先教再考，忘記的詞會自動回來。</p></div>' +
      '<div class="hr">' + lvCard() +
      '<div class="acts"><button class="btn" data-go="learn">開始今日學習</button><button class="btn w" data-go="review">複習 ' + d + '</button><button class="btn w" data-go="mine">錯題 ' + Object.keys(st.wrong).length + '</button></div>' +
      '<div class="st4"><div><b>' + streak() + '</b><span>連續天數</span></div><div><b>' + n(today().xp) + '</b><span>今日 XP</span></div><div><b>' + n(today().q) + '</b><span>今日題數</span></div><div><b>' + n(L) + '</b><span>學過的詞</span></div></div></div></section>' +
      '<section class="today"><div class="card say"><div class="row">' + spk(s.a) + '<h2 class="nw">今日一句</h2>' + favBtn(s.id) + '</div>' + sent(s.g) + '<p class="zh">' + esc(s.z) + '</p></div>' + (tv ? vCard(tv, '今日影片') : '') + '</section>' +
      '<form class="find" id="find"><h2>🔎 查台語詞</h2><input id="fq" type="search" autocomplete="off" enterkeyhint="search" aria-label="查詞：華語、台語漢字或臺羅" placeholder="華語、漢字或臺羅"><button class="btn">查詞</button></form><div id="fr"></div>' +
      '<h2 class="sec">從哪裡開始</h2><section class="path">' + steps.map(function (x, i) { return '<button data-go="' + x[0] + '"' + (x[1] ? ' data-sub="' + x[1] + '"' : '') + ' class="' + (i === now ? 'now' : '') + '"><h3>' + x[2] + '</h3><p>' + x[3] + '</p><small>' + x[4] + '</small></button>'; }).join('') + '</section>' +
      '<h2 class="sec">看影片學台語</h2><section class="prac c5">' + Object.keys(E.SER).map(function (k) { return '<button data-go="video" data-sub="' + k + '"><span class="ic2">🎬</span><b>' + E.SER[k][0] + '</b><span>' + E.SER[k][1] + '</span><small><i>' + n(E.V.filter(function (v) { return v.k === k; }).length) + ' 支</i></small></button>'; }).join('') + '</section>' +
      '<h2 class="sec">練習入口</h2><section class="prac">' + Object.keys(E.pool).map(function (t) { return '<button data-act="drill" data-t="' + t + '"><span class="ic2">' + ic[t] + '</span><b>' + C.TYPES[t] + '</b><small><i>' + n(did(t)) + ' / ' + n(E.pool[t].length) + '</i></small></button>'; }).join('') + '</section>' +
      '<h2 class="sec">詞彙主題</h2><section class="prac">' + E.themes.map(function (t, i) { return '<button data-go="words" data-sub="' + i + '"' + (i ? '' : ' class="core"') + '><span class="ic2">' + ti[i] + '</span><b>' + t + '</b><small><i>' + n(E.W.filter(function (w) { return w.th === i; }).length) + ' 詞</i></small></button>'; }).join('') + '</section>' +
      '<footer><span>詞目、解說、例句與錄音：<a href="https://sutian.moe.edu.tw/" target="_blank" rel="noopener">教育部《臺灣台語常用詞辭典》</a>（CC BY-NC-ND 2.5 TW）。<br>影片：' + ['yz', 'jq', 'yk', 'nw'].filter(function (k) { return E.SER[k]; }).map(function (k) { return '<a href="' + esc(E.SER[k][2]) + '" target="_blank" rel="noopener">' + E.SER[k][1] + '</a>'; }).join('、') + '，以官方播放器嵌入，著作權屬原單位；更新到 ' + (window.TJV ? window.TJV.day : '') + '。<br>學習進度只存在這台裝置。</span><span class="nw" style="margin-left:auto;align-self:flex-end">© 2026 詹宗龍（臺中明道中學）</span></footer></div>';
    if (mem) toast('這個瀏覽器不能儲存，關閉後進度會消失');
  };

  /* ---------- 影片：作答後或主動點開才載入，不自動播 ---------- */
  var VK = '', VI = { full: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v2.5H5.5V10H3zm11 0h7v7h-2.5V5.5H14zM3 14h2.5v4.5H10V21H3zm15.5 0H21v7h-7v-2.5h4.5z"/></svg>', link: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7h-2.5V7.3l-8.2 8.2-1.8-1.8 8.2-8.2H14zM3 5h7v2.5H5.5v11h11V14H19v7H3z"/></svg>' };
  function mmss(s) { return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  function vLink(v) { return v.k === 'fb' ? 'https://www.facebook.com/ttvtaigi/videos/' + v.id + '/' : 'https://www.youtube.com/watch?v=' + v.id + (v.s ? '&t=' + v.s + 's' : ''); }
  function vRatio(v) { return v.tall ? 9 / 16 : 16 / 9; }
  function fitV(el) { // 寬、高兩個上限取小的，框的比例固定，不用 max-height 硬切
    var v = E.vById[el.dataset.v], p = el.parentElement, inQ = p.classList.contains('vslot'), W = p.clientWidth, H;
    if (inQ) { var a = p.closest('.ask'), cs = getComputedStyle(a); H = a.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom) - 52; var hd = Math.min(a.clientHeight * 0.24, 110), ok = (H - hd) * vRatio(v) >= (v.tall ? 170 : Math.min(W - 6, 300)); a.querySelector('.stage').style.display = ok ? '' : 'none'; H -= ok ? hd : -6; } else { var cd = sheetIn, mx = innerHeight * (innerWidth <= 700 ? 0.92 : 1) - (innerWidth <= 700 ? 8 : Math.min(60, innerWidth * 0.04) + 8); el.style.width = '100px'; el.querySelector('.vfr').style.height = '0'; var sd = cd.querySelector('.vside'), wide = innerWidth > 820 || innerHeight <= 460, pb = parseFloat(getComputedStyle(cd).paddingBottom); sd.style.setProperty('--z', 1); sd.style.maxHeight = '';
      H = wide ? mx - (p.getBoundingClientRect().top - cd.getBoundingClientRect().top) - pb - 54 : mx - cd.scrollHeight - 8;
      if (!wide && H * vRatio(v) < W * 0.7) H = mx * 0.38; sd.style.maxHeight = Math.max(60, wide ? H + 44 : mx - (p.getBoundingClientRect().top - cd.getBoundingClientRect().top) - pb - 70 - Math.min(H, W / vRatio(v))) + 'px'; fitZ(sd, 0.4); }
    var w = Math.max(90, Math.min(W - 6, H * vRatio(v), v.tall ? 420 : 1100)); el.style.width = Math.floor(w) + 6 + 'px'; el.querySelector('.vfr').style.height = Math.floor(w / vRatio(v)) + 'px';
    return Math.floor(w);
  }
  function mountV(slot, v) {
    slot.innerHTML = '<div class="vid" data-v="' + v.id + '"><div class="vbar"><span>▶ ' + E.SER[v.k][0] + (v.s ? ' · ' + mmss(v.s) + ' 起' : '') + '</span><button data-act="vfull" title="影片全螢幕" aria-label="影片全螢幕">' + VI.full + '</button><a href="' + vLink(v) + '" target="_blank" rel="noopener" title="看原影片" aria-label="看原影片">' + VI.link + '</a></div><div class="vfr"></div></div>';
    var el = slot.firstChild, w = fitV(el);
    if (E.SER[v.k][3] || (location.protocol === 'file:' && v.k !== 'fb')) { /* 雙擊檔案開啟時沒有來源網址，YouTube 會回錯誤 153 */ el.querySelector('.vbar a').remove(); el.querySelector('.vbar button').outerHTML = '<a data-seen="' + v.id + '" href="' + vLink(v) + '" target="_blank" rel="noopener" title="看原影片" aria-label="看原影片">' + VI.link + '</a>'; el.querySelector('.vfr').innerHTML = '<a class="vgo" data-seen="' + v.id + '" href="' + vLink(v) + '" target="_blank" rel="noopener"><img alt="" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg"><span>▶ 到 YouTube 看</span></a>'; return; }
    var f = document.createElement('iframe');
    f.src = v.k === 'fb' ? 'https://www.facebook.com/plugins/video.php?href=' + encodeURIComponent(vLink(v)) + '&show_text=false&autoplay=false&width=' + w : 'https://www.youtube-nocookie.com/embed/' + v.id + '?rel=0&playsinline=1' + (v.s ? '&start=' + v.s : '');
    f.title = v.h; f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen; web-share'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
    var t = setTimeout(function () { if (el.isConnected) { var b = document.createElement('div'); b.className = 'vfb'; b.innerHTML = '<span>影片還沒載入</span><a href="' + vLink(v) + '" target="_blank" rel="noopener">到原網頁看</a>'; el.querySelector('.vfr').appendChild(b); f._b = b; } }, 9000);
    f.onload = function () { clearTimeout(t); if (f._b) f._b.remove(); }; el.querySelector('.vfr').appendChild(f);
  }
  window.addEventListener('blur', function () { setTimeout(function () { var a = document.activeElement; if (a && a.tagName === 'IFRAME') { tok++; clr(); try { au.pause(); } catch (e) {} var b = a.closest('.vid'); if (b) saw(b.dataset.v); } }, 0); });
  function saw(id) { if (st.vw[id]) return; st.vw[id] = 1; xp(2, 'v' + id); save(); }
  document.addEventListener('click', function (e) { var a = e.target.closest('[data-seen]'); if (a) saw(a.dataset.seen); });
  function reV() { document.querySelectorAll('.vid').forEach(function (e) { if (!e.classList.contains('big') && document.fullscreenElement !== e) fitV(e); }); }
  window.addEventListener('resize', function () { setTimeout(reV, 120); }); document.addEventListener('fullscreenchange', function () { setTimeout(reV, 120); });
  function vCard(v, tag) { return '<button class="vc" data-vid="' + v.id + '"><span class="th">' + (v.k === 'fb' ? '<span>逐工新聞</span>' : '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + v.id + '/mqdefault.jpg">') + '</span><span class="in">' + (tag ? '<small style="margin:0">' + tag + '</small>' : '') + '<b>' + esc(v.h) + '</b>' + (v.t ? '<span class="tl">' + esc(v.t) + '</span>' : '') + '<small>' + E.SER[v.k][1] + (st.vw[v.id] ? '・看過' : '') + '</small></span></button>'; }
  function dayVideo() { var L = E.V.filter(function (v) { return v.k !== 'fb' && v.k !== 'nw' && !E.SER[v.k][3] && v.w.length; }); return L.length ? L[hash('v' + day()) % L.length] : null; }
  function openVideo(v) {
    if (!v) return; tok++; clr(); try { au.pause(); } catch (e) {}
    var ws = v.w.map(byId).filter(Boolean), seg = v.g ? v.g.filter(function (g) { return g.length > 2; }) : [];
    openWord.back = openWord.back || document.activeElement;
    sheetIn.innerHTML = '<button class="close" data-act="close">關閉</button><div class="vsh"><h2>' + esc(v.h) + (v.t ? ' <span class="tl" style="font-weight:500">' + esc(v.t) + '</span>' : '') + '</h2><div class="vs"></div><div class="vside">' +
      (ws.length ? '<div class="list">' + ws.map(function (w) { return item(w); }).join('') + '</div>' : '') + (seg.length ? '<div class="pair">' + seg.map(function (g) { return '<button data-pen="' + esc(g[0] + '|' + g[1]) + '">' + esc(g[0]) + ' <span class="tl">' + esc(g[1]) + '</span></button>'; }).join('') + '</div>' : '') +
      '<p class="note">來源：<a href="' + esc(E.SER[v.k][2]) + '" target="_blank" rel="noopener" style="color:inherit">' + E.SER[v.k][1] + '</a>，著作權屬原單位。</p></div></div>';
    sheet.hidden = false; sheetIn.scrollTop = 0; mountV(sheetIn.querySelector('.vs'), v); sheetIn.querySelector('.close').focus({ preventScroll: true });
  }
  function vFor(q) { return q.v || (q.w && (E.vOf[q.w.id] || [])[0]) || (q.u && E.vHT[q.u.h + '|' + q.u.t.toLowerCase()]) || null; }
  V.video = function (k, m) {
    if (!E.V.length) { main.innerHTML = '<div class="page"><div class="empty">影片資料沒有載入，請重新整理頁面。</div></div>'; return; }
    if (!E.SER[k]) k = Object.keys(E.SER)[0]; VK = k; var L = E.V.filter(function (v) { return v.k === k; }), seen = L.filter(function (v) { return st.vw[v.id]; }).length, q = V.video.q || '';
    if (q) L = L.filter(function (v) { return v.h.indexOf(q) >= 0 || C.strip(v.t).replace(/[^a-z]/g, '').indexOf(C.strip(q).replace(/[^a-z]/g, '') || '#') >= 0; });
    main.innerHTML = '<div class="page"><div class="chips">' + Object.keys(E.SER).map(function (x) { return '<button class="chip ' + (x === k ? 'on' : '') + '" data-go="video" data-sub="' + x + '">' + E.SER[x][0] + '</button>'; }).join('') + '</div><div class="row"><h2 class="sec">' + E.SER[k][1] + '</h2><span class="nw">共 ' + n(L.length) + ' 支' + (seen ? '，看過 ' + seen + ' 支' : '') + '</span><a class="btn o" style="text-decoration:none;margin-left:auto" href="' + esc(E.SER[k][2]) + '" target="_blank" rel="noopener">看粉專</a></div>' +
      '<form class="find" id="vfind" style="padding:12px"><input id="vq" type="search" autocomplete="off" enterkeyhint="search" aria-label="找影片" placeholder="找影片：漢字或臺羅" value="' + esc(q) + '"><button class="btn">找</button></form>' +
      (L.length ? '<div class="vlist">' + L.slice(0, m || 40).map(function (v) { return vCard(v); }).join('') + '</div>' + (L.length > (m || 40) ? '<div><button class="btn o" data-act="more" data-k="' + ((m || 40) + 40) + '">再顯示 40 支</button></div>' : '') : '<div class="empty">這個系列沒有「' + esc(q) + '」。</div>') + '</div>';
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
    (window.TJD.Z[q] || []).forEach(function (h) { (D.by[h] || []).slice(0, 1).forEach(add); });
    (D.by[q] || []).forEach(add);
    D.filter(function (x) { return x.d === q + '。' || x.d.split(/[。、，]/).indexOf(q) >= 0; }).sort(function (a, c) { return rk(a) - rk(c) || a.d.length - c.d.length; }).forEach(add);
    D.filter(function (x) { return x.h.indexOf(q) >= 0; }).sort(function (a, c) { return a.h.length - c.h.length; }).forEach(add);
    if (q.length > 1) D.filter(function (x) { return x.d.indexOf(q) >= 0; }).sort(function (a, c) { return a.d.length - c.d.length; }).forEach(add);
    return out;
  }
  function item(x, bx) { return '<div class="it">' + spk(x.a || 'tl:' + x.t, 'sm') + '<button class="m" data-word="' + x.id + '"><b>' + esc(x.h) + '</b><span class="tl">' + esc(x.t) + '</span><span class="z">' + esc(x.d ? (x.d.length > 46 ? x.d.slice(0, 45) + '…' : x.d) : '與華語同詞') + '</span></button>' + (bx || '') + '</div>'; }

  /* ---------- 詞卡 ---------- */
  function sylTable(w) {
    var sd = C.sandhi(w.t, w.h, E.idx.sandhi[w.id] ? 'ok' : ''), many = sd.list.length > 1, h = Array.from(w.h).filter(function (c) { return !/[\s，。！？、]/.test(c); }), al = h.length === sd.list.length;
    if (sd.list.length > 8) return '';
    var sh = many && sd.sure;
    return '<h3>拆開來唸</h3><table class="syl"><tr><th></th><th>聲母</th><th>韻母</th><th>本調</th>' + (sh ? '<th>詞中唸</th>' : '') + '</tr>' + sd.list.map(function (p, i) {
      return '<tr><td><b>' + (al ? esc(h[i]) : '<span class="tl">' + esc(p.s) + '</span>') + '</b></td><td class="tl">' + (p.ini || '－') + '</td><td class="tl">' + esc(p.fin) + '</td><td>' + (p.light ? '輕聲' : p.tone + ' ' + contour(p.tone)) + '</td>' + (sh ? '<td>' + (p.to === p.tone ? '不變' : '<b>' + p.to + '</b> ' + contour(p.to, '#c62828')) + '</td>' : '') + '</tr>';
    }).join('') + '</table>' + (many && !sh ? '<p class="note">這個詞的變調要看詞的結構，請以錄音為準。</p>' : '');
  }
  function wordHtml(w, o) {
    o = o || {}; var c = E.byId[w.id], sd = C.sandhi(w.t, w.h, E.idx.sandhi[w.id] ? 'ok' : ''), acc = (window.TJ.acc || {})[w.id], a = w.a || 'tl:' + w.t;
    var exs = c ? c.s.slice(0, o.teach ? 1 : 3) : [], ac = '';
    if (acc && !o.teach) { var m = {}; acc.forEach(function (v, i) { (m[v] = m[v] || []).push(window.TJ.accH[i]); }); ac = '<h3>各地唸法</h3><div class="tags">' + Object.keys(m).map(function (k) { return '<span><b class="tl">' + esc(k) + '</b> ' + m[k].join('、') + '</span>'; }).join('') + '</div>'; }
    return '<div class="wd" data-t="a"><div class="wh"><span class="hz">' + esc(w.h) + '</span><span class="tl">' + esc(w.t) + '</span><span class="sp">' + spk(a) + '<button class="btn o" data-act="slow" aria-pressed="' + !!st.opt.slow + '">' + (st.opt.slow ? '慢速中' : '慢速') + '</button>' + (c ? favBtn('w' + w.id) : '') + '</span></div>' +
      '<p class="df">' + (w.pos ? '<span class="pos">' + esc(w.pos) + '</span>' : '') + (w.d ? esc(w.d) : '與華語同詞，重點在發音。') + '</p>' +
      '<div class="wtabs">' + [['a', '意思例句'], ['b', '拆音'], ['c', '跟讀']].map(function (t) { return t[0] !== 'a' && sd.list.length > 8 ? '' : '<button class="chip' + (t[0] === 'a' ? ' on' : '') + '" data-act="wtab" data-k="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="cols"><div class="pb">' + sylTable(w) + ac + '</div><div class="pa">' + (exs.length ? '<h3>例句</h3>' + exs.map(function (i) { var s = E.S[i]; return '<div class="ex">' + spk(s.a, 'sm') + '<div>' + sent(s.g) + '<p>' + esc(s.z) + '</p></div></div>'; }).join('') : '') + '</div></div>' +
      vBtns(w) + (sd.list.length <= 8 ? micBox(w, sd, a) : '') +
      (o.teach ? '' : '<p class="note">' + (w.id ? '<a href="https://sutian.moe.edu.tw/zh-hant/su/' + w.id + '/" target="_blank" rel="noopener" style="color:inherit">看教育部辭典原頁</a>' : '辭典沒有這個詞條，發音由單字錄音組合。') + '</p>') + '</div>';
  }
  function vBtns(w) { var L = (E.vOf[w.id] || []).slice(0, 4); return L.length ? '<div class="vw"><h3>影片</h3><div class="pair">' + L.map(function (v) { return '<button data-vin="' + v.id + '">▶ ' + E.SER[v.k][0] + '</button>'; }).join('') + '</div></div>' : ''; }
  function openWord(w) { if (!w) return; sheetIn.innerHTML = '<button class="close" data-act="close">關閉</button>' + wordHtml(w); sheet.hidden = false; sheetIn.scrollTop = 0; bindMic(sheetIn); fitAll(); openWord.back = openWord.back || document.activeElement; sheetIn.querySelector('.close').focus({ preventScroll: true }); if (E.byId[w.id]) { xp(1, 'c' + w.id); save(); } }
  function closeSheet(q) { if (sheet.hidden) return; sheet.hidden = true; stopRec(); sheetIn.innerHTML = ''; tok++; clr(); try { au.pause(); } catch (e) {} if (!q && openWord.back && openWord.back.focus) openWord.back.focus({ preventScroll: true }); openWord.back = null; }
  function byId(id) { return E.byId[id] || (D || []).find(function (x) { return x.id == id; }); }
  function pen(k) {
    var i = k.indexOf('|'), h = k.slice(0, i), t = k.slice(i + 1), lo = t.toLowerCase(), eq = function (x) { return x.t.toLowerCase() === lo; };
    var c = (E.byHan[h] || []).filter(eq)[0]; if (c) return openWord(c);
    var fb = { id: 0, h: h, t: t, a: E.single[h + '|' + lo] || 0, d: '' };
    toast('查詢中…'); dict().then(function () { $('toast').hidden = true; var L = D.by[h] || [], x = L.filter(eq)[0]; if (!x) { fb.d = '（辭典沒有單獨收這個詞）'; } openWord(x || fb); }, function () { fb.d = '（詞庫載入失敗，只能先聽發音）'; openWord(fb); });
  }

  /* ---------- 跟讀：錄音＋音高線（不打分數） ---------- */
  var R = null;
  function micAllowed() { var p = document.permissionsPolicy || document.featurePolicy; try { if (p && p.allowsFeature && !p.allowsFeature('microphone')) return false; } catch (e) {} return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder); }
  function micBox(w, sd, a) {
    var tgt = sd.list.map(function (p) { return sd.sure || sd.list.length === 1 ? (p.light ? 0 : p.to) : (p.light ? 0 : -1); });
    if (!micAllowed()) return '<div class="mic"><h3>跟讀對照</h3><p>這個視窗不能用麥克風。' + (window.top !== window ? '<a href="' + esc(location.href) + '" target="_blank" rel="noopener">開新分頁</a>就能錄音；' : '') + '也可以先聽、再大聲唸三次。</p></div>';
    return '<div class="mic" data-tgt="' + tgt.join(',') + '"><h3>跟讀對照</h3><div class="row">' + '<button class="btn o" data-play="' + esc(a) + '">聽原音</button><button class="btn" data-act="rec">錄我的聲音</button><button class="btn o" data-act="mine" hidden>聽我的</button></div><canvas hidden></canvas><p class="note"></p></div>';
  }
  var MICTIP = '按下開始錄，再按一次結束。錄音只留在這個頁面，不會上傳。';
  function bindMic(root) { var b = root.querySelector('.mic .note'); if (b) b.textContent = MICTIP; }
  function stopRec() { if (R && R.mr && R.mr.state === 'recording') { try { R.mr.stop(); } catch (e) {} } if (R && R.stream) R.stream.getTracks().forEach(function (t) { t.stop(); }); }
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
        bl.arrayBuffer().then(function (b) { return ac.decodeAudioData(b); }).then(function (buf) { drawPitch(box, pitch(buf.getChannelData(0), buf.sampleRate)); ac.close(); }, function () { note.textContent = '錄好了，可以點「聽我的」比較；這個瀏覽器畫不出音高線。'; });
      };
      mr.start(); btn.disabled = false; btn.textContent = '唸完了'; btn.classList.add('rec'); note.textContent = '錄音中，請唸出這個詞。'; R.t = setTimeout(function () { if (mr.state === 'recording') mr.stop(); }, 6000);
    }).catch(function (e) { btn.disabled = false; note.textContent = e && e.name === 'NotAllowedError' ? '麥克風沒有開放。請點網址列左邊的圖示，允許麥克風後再試。' : e && e.name === 'NotFoundError' ? '找不到麥克風，請接上後再試。' : '麥克風無法使用（' + (e && e.name || '不明原因') + '）。'; });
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
    c.hidden = false; fitAll(); var dpr = window.devicePixelRatio || 1, W = c.clientWidth, H = c.clientHeight, g = c.getContext('2d'); c.width = W * dpr; c.height = H * dpr; g.scale(dpr, dpr); g.lineCap = 'round';
    var T = box.dataset.tgt.split(',').map(Number), known = T.every(function (t) { return t >= 0; }), i;
    if (known) { g.strokeStyle = '#FFD400'; g.lineWidth = 14; T.forEach(function (t, i) { var p = t ? C.TONE[t][1] : [2, 2], s = t === 4 || t === 8 ? 0.55 : 0.8, x0 = (i + 0.1) / T.length * W, x1 = (i + 0.1 + s) / T.length * W, y = function (v) { return H - 16 - (v - 1) / 4 * (H - 32); }; g.beginPath(); g.moveTo(x0, y(p[0])); g.lineTo(x1, y(p[1])); g.stroke(); }); }
    var v = f.filter(function (z) { return z !== null; }).sort(function (a, b) { return a - b; }), lo = v[Math.floor(v.length * 0.04)], hi = v[Math.floor(v.length * 0.96)], sp = Math.max(6, hi - lo), mid = (hi + lo) / 2;
    g.strokeStyle = '#111'; g.lineWidth = 4; var on = false; g.beginPath(); for (i = 0; i < f.length; i++) { if (f[i] === null) { on = false; continue; } var X = 8 + i / f.length * (W - 16), Y = Math.max(5, Math.min(H - 5, H / 2 - (f[i] - mid) / sp * (H - 32))); if (on) g.lineTo(X, Y); else g.moveTo(X, Y); on = true; } g.stroke();
    note.textContent = known ? '黃線是應有的高低走向，黑線是你的聲音。看走向像不像，不看位置；這不是評分。' : '黑線是你的聲音高低。點「聽原音」比較走向；這不是評分。'; xp(3, 'r' + day() + box.dataset.tgt); save();
  }
  window.__tj = { pitch: pitch, drawPitch: drawPitch, E: E, teach: function (id) { start({ items: [{ teach: E.byId[id] }] }); }, quest: function (k) { start({ items: [E.fromKey(k)] }); }, word: function (id) { openWord(E.byId[id]); } };

  /* ---------- 答題引擎 ---------- */
  var run = null;
  function start(r) { run = Object.assign({ i: 0, ok: 0, xp: 0, miss: [], again: {}, rep: {}, dl: [[0, 0], [0, 0], [0, 0]] }, r); main.className = 'fix'; step(); }
  function step() {
    tok++; clr(); try { au.pause(); } catch (e) {} stopRec();
    if (run.i >= run.items.length) return finish();
    var it = run.items[run.i]; if (it.teach) return teach(it.teach); quest(it);
  }
  function rtop() { return '<div class="rtop"><button class="xbtn" data-act="quit">結束</button>' + bar(run.i, run.items.length) + (run.items[run.i].key ? '<span class="lv d' + E.diff(run.items[run.i].key) + '" title="難易度">' + '易中難'[E.diff(run.items[run.i].key)] + '</span>' : '') + '<span>' + (run.i + 1) + ' / ' + run.items.length + '</span></div>'; }
  function teach(w) {
    main.innerHTML = '<div class="run">' + rtop() + '<div class="card teach">' + wordHtml(w, { teach: 1 }) + '</div><div class="fb"><span class="say2">先聽，再跟著唸。</span><button class="btn" data-act="next">會了，下一個</button></div></div>'; bindMic(main); fitAll();
    if (!st.w[w.id]) st.w[w.id] = [0, day()]; save(); auto(w.a);
  }
  function auto(a) { var b = main.querySelector('[data-play="' + String(a).replace(/"/g, '') + '"]'); setTimeout(function () { if (b && b.isConnected) play(a, b); }, 180); }
  function optHtml(o, i, q) {
    var x, k = 'one'; // one＝不折行；zz＝可折行的解說
    if (o.tone) { x = '<span class="hz">第 ' + o.tone + ' 調 ' + C.TONE[o.tone][0] + '</span>' + contour(o.tone); k = 'one tn'; }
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
    if (q.zh && q.type !== 'read' && q.type !== 'type') s += q.type === 'pick' ? '<div class="fitb zz" data-max="64" style="width:100%;flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center"><span style="text-wrap:balance">' + esc(q.zh) + '</span></div>' : '<div class="zz" style="font-size:clamp(16px,2.7dvh,26px)">' + esc(q.zh) + '</div>';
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
  function fitCard(e) { // 縮到 75% 以下字會太小：改成分頁，每頁一屏
    var d = e && e.querySelector('.wd'); if (!d) return; var mx = e.classList.contains('teach') ? 1.7 : 1; d.classList.remove('tabbed'); fitZ(e, 0.4, mx); // 學習卡放大到填滿
    if (+e.style.getPropertyValue('--z') < 0.75) { d.classList.add('tabbed'); fitZ(e, 0.4, mx); }
  }
  function fitF(e, max, min) { for (var f = max; f >= min; f -= 0.5) { e.style.fontSize = f + 'px'; if (!over(e)) return; } }
  function fitAll() {
    var sg = main.querySelector('.stage'), sy = main.querySelector('.fb .say2'); if (sy) { sy.style.fontSize = ''; if (over(sy)) fitF(sy, parseFloat(getComputedStyle(sy).fontSize), 11); }
    fitZ(main.querySelector('.tiles'), 0.4, 2); fitCard(main.querySelector('.teach')); fitZ(main.querySelector('.flash>.card')); fitZ(main.querySelector('.done'));
    if (sg) { sg.style.setProperty('--z', 1); sg.classList.remove('tight', 'tight2'); fit1(); ['tight', 'tight2'].forEach(function (c) { if (sg.scrollHeight > sg.clientHeight + 1) { sg.classList.add(c); fit1(); } }); fitZ(sg); }
    if (!sheet.hidden) { var sh = sheetIn.querySelector('.vsh') ? null : sheetIn; if (sh) fitCard(sh); else reV(); }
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
  function fit1() {
    fitOpts();
    main.querySelectorAll('.fit').forEach(function (e) { var m = +e.dataset.max, p = e.parentElement, cs = getComputedStyle(p), w = p.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); e.style.whiteSpace = 'nowrap'; e.style.display = 'inline-block'; e.style.fontSize = '100px'; var g = document.createRange(); g.selectNodeContents(e); var r = g.getBoundingClientRect(), k = Math.min(m, w * 0.95 / r.width * 100), kids = p.querySelectorAll('.fit').length, row = cs.flexDirection === 'row', gap = parseFloat(cs.rowGap) || 0, oth = 0, box; [].forEach.call(p.children, function (c) { if (!c.classList.contains('fit')) oth += c.classList.contains('fitb') ? p.clientHeight * 0.5 : c.offsetHeight + gap; }); box = row ? p.clientHeight * kids : Math.max(24, (p.clientHeight - oth - gap * (kids - 1)) * 0.94); e.style.fontSize = Math.max(9.5, Math.min(k, box / kids / 1.35 * (e.classList.contains('hz') && kids > 1 ? 1.2 : kids > 1 ? 0.7 : 1))) + 'px'; });
    main.querySelectorAll('.fitb').forEach(function (e) { var lo = 10, hi = +e.dataset.max, i; for (i = 0; i < 7; i++) { var m = (lo + hi) / 2; e.style.fontSize = m + 'px'; if (e.scrollHeight <= e.clientHeight + 1 && e.scrollWidth <= e.clientWidth + 1) lo = m; else hi = m; } e.style.fontSize = Math.floor(lo * 2) / 2 + 'px'; });
  }
  var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(fitAll, 80); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
  function drawLine() { var q = run.q; $('line').innerHTML = run.pick.map(function (i, k) { return '<button class="tile" data-un="' + k + '">' + esc(q.tiles[i][0]) + '</button>'; }).join(''); main.querySelectorAll('[data-tile]').forEach(function (b) { b.classList.toggle('used', run.pick.indexOf(+b.dataset.tile) >= 0); }); }
  function settle(ok, note) {
    if (run.done) return; run.done = true; var q = run.q, got; today().q++; var dl = run.dl[E.diff(q.key)]; dl[1]++; if (ok) dl[0]++;
    if (q.w) grade(q.w.id, ok);
    if (ok) { got = xp(st.paid[q.key] ? 3 : 10); st.paid[q.key] = 1; run.ok++; if (st.wrong[q.key]) delete st.wrong[q.key]; }
    else { got = xp(2); st.wrong[q.key] = day(); if (!run.again[q.key]) { run.again[q.key] = 1; run.miss.push(q); if (run.retry && !run.rep[q.key]) { var ak = E.another(q.key, st.seen), again = ak && E.fromKey(ak); if (again) { mark(ak); run.rep[ak] = 1; run.items.push(again); } } } }
    run.xp += got; save();
    main.querySelectorAll('.opt').forEach(function (b, i) { b.disabled = true; b.classList.add(i === q.ans ? 'r' : i === note ? 'x' : 'd'); });
    var w = q.w, t = '<b class="' + (ok ? 'good' : 'bad') + '">' + (ok ? '答對' : '答錯') + '</b>　';
    if (q.type === 'type') t += (ok ? '' : '正解 ') + '<b class="tl">' + esc(q.answer) + '</b>　' + esc(w.d || '');
    else if (q.type === 'order' || q.type === 'listen') t += '<b>' + esc(q.s.han) + '</b>　' + esc(q.s.z);
    else if (q.type === 'cloze') t += '<b>' + esc(q.s.han) + '</b>';
    else if (q.type === 'prov') t += '<b>' + esc(q.p.han) + '</b>';
    else if (q.u) t += '<b>' + esc(q.u.h) + '</b> <span class="tl">' + esc(q.u.t) + '</span>，第 ' + q.u.tone + ' 調（' + C.TONE[q.u.tone][0] + '）';
    else if (q.type === 'sandhi') { var p = q.sd.list[0]; t += p.why === '仔前變調' ? '「仔」前面的字有自己的變調規則：第 ' + p.tone + ' 調變第 ' + p.to + ' 調。' : '不在詞尾就要變調：第 ' + p.tone + ' 調變第 ' + p.to + ' 調。'; }
    else if (q.nw) t += '<b>' + esc(q.nw.h) + '</b> <span class="tl">' + esc(q.nw.R.join('／')) + '</span>' + (q.nw.w && q.nw.w.d ? '　' + esc(q.nw.w.d) : '');
    else t += '<b>' + esc(w.h) + '</b> <span class="tl">' + esc(w.t) + '</span>' + (q.type === 'mean' || q.type === 'vmean' ? '' : '　' + esc(w.d || '與華語同詞'));
    $('fb').innerHTML = '<div class="say2">' + t + '</div>' + (w ? '<button class="btn o" style="min-width:0" data-word="' + w.id + '">詞卡</button>' : '') + '<button class="btn" data-act="next">' + (run.i + 1 < run.items.length ? '下一題' : '看結果') + '</button>';
    var v = vFor(q), box = main.querySelector('.qbox'); if (v) { box.classList.add('v'); var ask = main.querySelector('.ask'), sg = ask.querySelector('.stage'), sl = document.createElement('div'); if (q.at == null || q.bl) sg.innerHTML = '<div class="fitb head1 keep" data-max="54" style="width:100%;flex:1 1 0;min-height:0;display:flex;align-items:center;justify-content:center"><span>' + esc(v.h) + (v.t ? ' <span class="tl" style="font-weight:500">' + esc(v.t) + '</span>' : '') + '</span></div>'; sl.className = 'vslot'; ask.appendChild(sl); mountV(sl, v); }
    fitAll(); if (v) { reV(); fit1(); }
    if (!q.audio && q.type === 'cloze') auto2(q.s.a); else if (!q.audio && w) auto2(w.a);
    var nb = main.querySelector('[data-act=next]'); if (nb && !q.input) nb.focus({ preventScroll: true }); else if (nb) setTimeout(function () { nb.focus({ preventScroll: true }); }, 60);
  }
  function auto2(a) { play(a, null); }
  function finish() {
    var r = run, ask = r.items.filter(function (x) { return !x.teach; }).length, d = due().length; run = null; touch(); save();
    var words = r.items.filter(function (x) { return x.teach; }).map(function (x) { return x.teach; });
    main.innerHTML = '<div class="done"><b class="n">' + r.ok + ' / ' + ask + '</b><p style="font-size:22px">得到 ' + r.xp + ' XP，連續 ' + streak() + ' 天。</p><p class="row" style="justify-content:center">' + r.dl.map(function (d, i) { return '<span class="lv d' + i + '">' + '易中難'[i] + ' ' + d[0] + ' / ' + d[1] + '</span>'; }).join('') + '</p>' + lvCard() + (words.length ? '<div class="list" style="width:100%">' + words.map(function (w) { return item(w); }).join('') + '</div>' : '') +
      '<div class="row" style="justify-content:center"><button class="btn" data-act="' + r.next + '">' + r.more + '</button>' + (r.miss.length ? '<button class="btn o" data-act="wrong">練錯題 ' + Object.keys(st.wrong).length + ' 題</button>' : '') + '</div></div>';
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

  /* ---------- 發音 ---------- */
  var HOW = { p: 'ㄅ', ph: 'ㄆ', b: '濁音，華語沒有；雙唇閉住就出聲', m: 'ㄇ', t: 'ㄉ', th: 'ㄊ', n: 'ㄋ', l: 'ㄌ', k: 'ㄍ', kh: 'ㄎ', g: '濁音，華語沒有；舌根抵住就出聲', ng: '鼻音，像「ㄤ」收尾的聲音放到字頭', h: 'ㄏ', ts: 'ㄗ；接 i 時像ㄐ', tsh: 'ㄘ；接 i 時像ㄑ', s: 'ㄙ；接 i 時像ㄒ', j: '濁音；許多地方唸成 l' };
  var FIN = [['單母音', 'a i u e o oo'], ['複母音', 'ai au ia io iu ua ue ui iau uai'], ['鼻音收尾', 'am im iam an in un ian uan ang ing ong iang iong m ng'], ['鼻化韻（氣從鼻子出來）', 'ann inn enn ainn iann iunn iaunn uann uainn'], ['入聲（短促，收 p t k h）', 'ap ip iap at it ut iat uat ak ik ok iok ah ih eh oh uh iah ioh uah ueh']];
  var FH = { a: 'ㄚ', i: 'ㄧ', u: 'ㄨ', e: 'ㄝ', o: '嘴型較扁，近ㄜ', oo: 'ㄛ，嘴巴較圓', ai: 'ㄞ', au: 'ㄠ', ia: 'ㄧㄚ', iu: 'ㄧㄨ', ua: 'ㄨㄚ', ue: 'ㄨㄝ', ui: 'ㄨㄧ', iau: 'ㄧㄠ', uai: 'ㄨㄞ', an: 'ㄢ', in: 'ㄧㄣ', un: 'ㄨㄣ', uan: 'ㄨㄢ', ang: 'ㄤ', ing: 'ㄧㄥ', ong: 'ㄛㄥ', iong: 'ㄧㄛㄥ', iang: 'ㄧㄤ', am: 'ㄚ 之後閉嘴', im: 'ㄧ 之後閉嘴', iam: 'ㄧㄚ 之後閉嘴' };
  function exw(f) { var o = []; E.W.some(function (w) { if (!w.light && w.n <= 2) { var p = C.parse(w.t.split('-')[0]); if (f(p) && !o.some(function (x) { return x.h[0] === w.h[0]; })) o.push(w); } return o.length >= 3; }); return o; }
  function sndCard(s, how, L) { return '<div class="snd"><span class="big">' + s + '</span><span class="how">' + how + '</span><span class="exs">' + L.map(function (w) { return '<button data-play="' + w.a + '">' + esc(w.h) + ' <span class="tl">' + esc(w.t) + '</span></button>'; }).join('') + '</span></div>'; }
  V.sound = function (s) {
    s = s || 'tone'; var h = '<div class="page"><div class="chips">' + [['tone', '聲調'], ['ini', '聲母'], ['fin', '韻母'], ['sandhi', '變調']].map(function (x) { return '<button class="chip ' + (x[0] === s ? 'on' : '') + '" data-go="sound" data-sub="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="btn" style="margin-left:auto" data-act="drill" data-t="' + s + '">練' + { tone: '聽聲調', ini: '聽聲母', fin: '聽韻母', sandhi: '變調' }[s] + '</button></div>';
    if (s === 'tone') h += '<div class="tones">' + [1, 2, 3, 4, 5, 6, 7, 8].map(function (t) { var x = t === 6 ? [C.TONE[2][0], 0, '狗', 'káu', 4329] : C.TONE[t]; return '<button data-play="' + x[4] + '"><span class="hz">' + x[2] + '</span><span><span class="n">第 ' + t + ' 調 ' + x[0] + '</span><br><span class="tl">' + x[3] + '</span></span>' + contour(t === 6 ? 2 : t) + '</button>'; }).join('') + '</div><p style="font-size:18px;line-height:1.7;color:#444">口訣：獅、虎、豹、鱉、猴、狗、象、鹿。第 6 調和第 2 調相同；第 4、8 調短促，字尾有 p、t、k、h。</p>';
    if (s === 'ini') h += '<div class="sounds">' + Object.keys(HOW).map(function (k) { return sndCard(k, HOW[k], exw(function (p) { return p.ini === k; })); }).join('') + sndCard('－', '沒有聲母，直接從韻母開始', exw(function (p) { return !p.ini; })) + '</div>';
    if (s === 'fin') h += FIN.map(function (g) { return '<h2 class="sec">' + g[0] + '</h2><div class="sounds">' + g[1].split(' ').map(function (k) { var L = exw(function (p) { return p.finBare === k; }); if (!L.length) return ''; return sndCard(k, FH[k] || (/nn$/.test(k) ? '把 ' + k.slice(0, -2) + ' 唸進鼻子裡' : /[ptkh]$/.test(k) ? k.slice(0, -1) + ' 唸到一半就' + { p: '閉嘴', t: '用舌尖擋住', k: '用舌根擋住', h: '收在喉嚨' }[k.slice(-1)] : k === 'ng' ? '像「黃」n̂g，舌根出鼻音' : k === 'm' ? '閉著嘴出鼻音' : k === 'ian' ? '像ㄧㄢ' : ''), L); }).join('') + '</div>'; }).join('');
    if (s === 'sandhi') h += '<div class="rules"><div class="card rule"><h3>不在詞尾，就要變調</h3><p>「花園」的「花」單獨唸第 1 調，放在前面變第 7 調；最後一個字「園」不變。</p></div><div class="card rule"><h3>一般字的變調圈</h3><svg class="ring" viewBox="0 0 260 190" role="img" aria-label="第1調變第7調，第7調變第3調，第3調變第2調，第2調變第1調，第5調變第7調">' + ring() + '</svg></div><div class="card rule"><h3>短促的字</h3><p>字尾 p、t、k：第 4 調和第 8 調互換。<br>字尾 h：第 4 調變第 2 調，第 8 調變第 3 調。</p></div><div class="card rule"><h3>「仔」前面另有規則</h3><p>第 2、3、4 調變第 1 調；第 1、5、7、8 調變第 7 調。例如「椅仔」的「椅」。</p></div></div><h2 class="sec">同一個字，聽兩次</h2><div class="slist">' + E.pool.sandhi.filter(function (w) { return E.single[Array.from(w.h)[0] + '|' + C.sylls(w.t)[0].s]; }).slice(0, 30).map(function (w) { var p = C.sandhi(w.t, w.h, 'ok').list[0], c = Array.from(w.h)[0]; return '<div class="it" style="flex-direction:column"><div class="pair"><button data-play="' + E.single[c + '|' + p.s] + '">' + c + ' <span class="tl">' + esc(p.s) + '</span></button><button data-play="' + w.a + '">' + esc(w.h) + ' <span class="tl">' + esc(w.t) + '</span></button></div><p style="margin:0">「' + c + '」第 ' + p.tone + ' 調 → 第 ' + p.to + ' 調</p></div>'; }).join('') + '</div><p style="color:#444;line-height:1.6">第 5 調在偏泉腔地區變第 3 調，本站採偏漳腔的第 7 調。「地動」這類「主角＋動作」的詞，前字不變調。</p>';
    main.innerHTML = h + '</div>';
  };
  function ring() {
    var P = { 1: [55, 40], 7: [205, 40], 3: [205, 150], 2: [55, 150], 5: [130, 95] }, A = [[1, 7], [7, 3], [3, 2], [2, 1], [5, 7]];
    return '<defs><marker id="ah" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0 8 4 0 8z" fill="#111"/></marker></defs>' + A.map(function (a) { var p = P[a[0]], q = P[a[1]], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy); return '<path d="M' + (p[0] + dx / l * 30) + ' ' + (p[1] + dy / l * 30) + 'L' + (q[0] - dx / l * 32) + ' ' + (q[1] - dy / l * 32) + '" stroke="#111" stroke-width="4" marker-end="url(#ah)"/>'; }).join('') + Object.keys(P).map(function (k) { return '<circle cx="' + P[k][0] + '" cy="' + P[k][1] + '" r="25" fill="#FFD400"/><text x="' + P[k][0] + '" y="' + (P[k][1] + 9) + '" text-anchor="middle" font-size="26" font-weight="900" fill="#111">' + k + '</text>'; }).join('');
  }

  /* ---------- 詞彙、例句 ---------- */
  function state(w) { var r = st.w[w.id]; return r ? '<span class="bx">' + (r[0] >= 4 ? '已熟' : '學習中') + '</span>' : ''; }
  function more(L, k, f) { return L.slice(0, k).map(f).join('') + (L.length > k ? '<button class="btn o" data-act="more" data-k="' + (k + 60) + '">再顯示 60 筆</button>' : ''); }
  V.words = function (s, k) {
    if (s == null || s === '') { main.innerHTML = '<div class="page"><h2 class="sec">' + n(E.W.length) + ' 個常用詞，挑一個主題</h2><div class="themes">' + E.themes.map(function (t, i) { var L = E.W.filter(function (w) { return w.th === i; }), d = L.filter(function (w) { return st.w[w.id]; }).length; return '<button data-go="words" data-sub="' + i + '"><b>' + t + '</b>' + bar(d, L.length) + '<small>學過 ' + d + ' / ' + L.length + ' 詞</small></button>'; }).join('') + '</div></div>'; return; }
    var L = E.W.filter(function (w) { return w.th === +s; });
    main.innerHTML = '<div class="page"><div class="chips"><button class="chip" data-go="words">所有主題</button><h2 class="sec">' + E.themes[+s] + '</h2><button class="btn" style="margin-left:auto" data-go="learn" data-sub="' + s + '">學這一類</button></div><div class="list">' + more(L, k || 60, function (w) { return item(w, state(w)); }) + '</div></div>';
  };
  function sItem(s) { return '<div class="it">' + spk(s.a) + '<div style="flex:1;min-width:0">' + sent(s.g) + '<p>' + esc(s.z || s.d) + '</p></div>' + favBtn(s.z ? s.id : 'p' + s.id) + '</div>'; }
  V.sents = function (s, k) {
    s = s || 'short'; var L = s === 'prov' ? E.P : E.pool.listen.filter(function (x) { return /[。！？]$/.test(x.han) && (s === 'short' ? x.tiles.length <= 4 : s === 'mid' ? x.tiles.length > 4 && x.tiles.length <= 7 : x.tiles.length > 7); });
    main.innerHTML = '<div class="page"><div class="chips">' + [['short', '短句'], ['mid', '中句'], ['long', '長句'], ['prov', '俗諺']].map(function (x) { return '<button class="chip ' + (x[0] === s ? 'on' : '') + '" data-go="sents" data-sub="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '<button class="btn" style="margin-left:auto" data-act="drill" data-t="' + (s === 'prov' ? 'prov' : 'order') + '">' + (s === 'prov' ? '考俗諺' : '練聽句重組') + '</button></div><p style="color:#444;font-size:17px">共 ' + n(L.length) + ' 句。點任何一個詞看詞卡。</p><div class="slist">' + more(L, k || 60, sItem) + '</div></div>';
  };

  /* ---------- 測驗、複習、我的 ---------- */
  var KIND = { all: ['全部', Object.keys(E.pool)], hear: ['聽力', ['hear', 'listen', 'order']], read: ['讀音拼寫', ['read', 'type']], mean: ['詞義', ['mean', 'pick', 'cloze']], snd: ['聲調發音', ['tone', 'ini', 'fin', 'sandhi']], prov: ['俗諺', ['prov']], vid: ['影片', VT] };
  V.quiz = function () {
    var o = st.opt, a = didAll(); if (!KIND[o.kind]) o.kind = 'all';
    main.innerHTML = '<div class="page"><div><h2 class="sec">已練習 ' + n(a) + ' / ' + n(E.total) + ' 題' + (st.cyc.all ? '（第 ' + (st.cyc.all + 1) + ' 輪）' : '') + '</h2><div style="margin-top:12px">' + bar(a, E.total) + '</div></div><h2 class="sec">範圍</h2><div class="chips">' + Object.keys(KIND).map(function (k) { return '<button class="chip ' + (o.kind === k ? 'on' : '') + '" data-act="kind" data-k="' + k + '">' + KIND[k][0] + '</button>'; }).join('') + '</div><h2 class="sec">題數</h2><div class="chips">' + [10, 20, 30, 50].map(function (k) { return '<button class="chip ' + (o.n === k ? 'on' : '') + '" data-act="num" data-k="' + k + '">' + k + ' 題</button>'; }).join('') + '</div><div><button class="btn" data-act="quiz">開始測驗</button></div><div class="themes">' + Object.keys(E.pool).map(function (t) { return '<button data-act="drill" data-t="' + t + '"><b>' + C.TYPES[t] + '</b>' + bar(did(t), E.pool[t].length) + '<small>' + n(did(t)) + ' / ' + n(E.pool[t].length) + ' 題</small></button>'; }).join('') + '</div></div>';
  };
  function drill(ts, k, more, act) { start({ items: take({ n: k, types: ts }), next: act, more: more, drill: 1 }); }
  V.review = function () {
    var d = due(), soon = Object.keys(st.w).filter(function (i) { return st.w[i][1] === day(1); }).length;
    if (!d.length) { main.innerHTML = '<div class="page"><h2 class="sec">今天沒有要複習的詞</h2><div class="empty">' + (learned() ? '明天有 ' + soon + ' 個詞會回來。學過的詞答對後，會隔 1、2、4、8 天再出現；答錯當天就再來。' : '先學幾個新詞，之後會照記憶的狀況自動安排複習。') + '</div><div><button class="btn" data-go="learn">學新詞</button></div></div>'; return; }
    flash(d.slice(0, 20), 0, false);
  };
  function flash(L, i, open) {
    if (i >= L.length) { var d = due().length; main.className = ''; main.innerHTML = '<div class="done"><b class="n">' + L.length + '</b><p style="font-size:22px">個詞複習完了' + (d ? '，還有 ' + d + ' 個。' : '，今天的份都完成。') + '</p><button class="btn" data-go="' + (d ? 'review' : 'learn') + '">' + (d ? '繼續複習' : '學新詞') + '</button></div>'; flash.s = null; return; }
    var w = E.byId[L[i]], s = w.s.length ? E.S[w.s[0]] : null; flash.s = { L: L, i: i }; main.className = 'fix';
    main.innerHTML = '<div class="run"><div class="rtop">' + bar(i, L.length) + '<span>' + (i + 1) + ' / ' + L.length + '</span></div><div class="flash"><div class="card">' + '<span class="hz" style="font-size:clamp(46px,13dvh,130px);font-weight:900;line-height:1.1">' + esc(w.h) + '</span>' + (open ? '<div class="row" style="justify-content:center">' + spk(w.a) + '<span class="tl" style="font-size:30px">' + esc(w.t) + '</span></div><p style="font-size:clamp(18px,2.8dvh,28px);line-height:1.5">' + esc(w.d || '與華語同詞') + '</p>' + (s ? '<div class="ex" style="text-align:left">' + spk(s.a, 'sm') + '<div>' + sent(s.g) + '<p>' + esc(s.z) + '</p></div></div>' : '') : '<p style="font-size:20px;color:#555">先唸出來，再想意思。</p>') + '</div></div><div class="fb" style="justify-content:center">' + (open ? '<button class="btn w" data-act="fno">還不熟</button><button class="btn" data-act="fok">記得</button>' : '<button class="btn" data-act="fopen">看答案</button>') + '</div></div>';
    fitAll(); if (open) auto(w.a);
  }
  V.mine = function () {
    var wk = Object.keys(st.wrong).length, F = Object.keys(st.fav), fw = [], fs = [];
    F.forEach(function (k) { if (k[0] === 'w') { var w = E.byId[k.slice(1)]; if (w) fw.push(w); } else if (k[0] === 'p') { var p = E.idx.prov[k.slice(1)] || E.P.find(function (x) { return 'p' + x.id === k; }); if (p) fs.push(p); } else { var s = E.S.find(function (x) { return x.id === k; }); if (s) fs.push(s); } });
    main.innerHTML = '<div class="page"><h2 class="sec">我的等級</h2>' + lvCard() + '<div class="lvs">' + LV.map(function (x, i) { var l = i + 1, me = level(); return '<div class="' + (l === me ? 'now' : l < me ? 'ok' : '') + '"><b>Lv.' + l + '</b><span>' + x + '</span><small>' + n(need(l)) + ' XP</small></div>'; }).join('') + '</div><p class="note">新題答對 10 XP，練過的題答對 3 XP，答錯 2 XP，看一支影片 2 XP。</p><h2 class="sec">錯題 ' + wk + ' 題</h2>' + (wk ? '<div><button class="btn" data-act="wrong">只練錯題</button></div>' : '<div class="empty">答錯的題目會自動收進來，答對後移除。</div>') +
      '<h2 class="sec">收藏</h2>' + (fw.length || fs.length ? '<div class="list">' + fw.map(function (w) { return item(w, favBtn('w' + w.id)); }).join('') + '</div><div class="slist">' + fs.map(sItem).join('') + '</div>' : '<div class="empty">點星號，就能把詞和句子收在這裡。</div>') +
      '<h2 class="sec">進度備份</h2><div class="empty"><p>進度只存在這個瀏覽器。換手機或電腦時，先下載再到新裝置匯入。</p><div class="row" style="margin-top:14px"><button class="btn" data-act="exp">下載進度</button><button class="btn o" data-act="imp">匯入進度</button><input type="file" id="impf" accept=".json,application/json" hidden></div></div></div>';
  };

  /* ---------- 事件 ---------- */
  var ACT = {
    vfull: function (b) { var e = b.closest('.vid'), r = e.requestFullscreen || e.webkitRequestFullscreen; if (document.fullscreenElement === e) { document.exitFullscreen(); return; } if (e.classList.contains('big')) { e.classList.remove('big'); reV(); return; } var f = function () { e.classList.add('big'); }; if (!r) return f(); var p = r.call(e); if (p && p.catch) p.catch(f); },
    wtab: function (b) { var d = b.closest('.wd'); d.dataset.t = b.dataset.k; d.querySelectorAll('.wtabs .chip').forEach(function (x) { x.classList.toggle('on', x === b); }); fitAll(); },
    close: function () { closeSheet(); }, quit: function () { go('home'); }, next: function () { if (run) { run.i++; step(); } },
    slow: function (b) { st.opt.slow = st.opt.slow ? 0 : 1; save(); document.querySelectorAll('[data-act=slow]').forEach(function (x) { x.textContent = st.opt.slow ? '慢速中' : '慢速'; x.setAttribute('aria-pressed', !!st.opt.slow); }); var p = b.parentElement.querySelector('.spk'); if (p) play(p.dataset.play, p); },
    lesson: function () { go('learn', lastTh); }, rec: rec1, mine: function (b) { var u = b.closest('.mic')._u; if (u) { tok++; clr(); au.onerror = au.onended = au.onplaying = null; au.src = u; au.playbackRate = 1; au.play().catch(function () { toast('播不出來，請重錄一次'); }); } },
    more: function (b) { var y = main.scrollTop; V[view](sub, +b.dataset.k); main.scrollTop = y; },
    drill: function (b) { var t = b.dataset.t; main.scrollTop = 0; ACT.drill.t = t; drill([t], 10, '再練 10 題', 'again'); }, again: function () { drill([ACT.drill.t], 10, '再練 10 題', 'again'); },
    kind: function (b) { st.opt.kind = b.dataset.k; save(); V.quiz(); }, num: function (b) { st.opt.n = +b.dataset.k; save(); V.quiz(); },
    quiz: function () { drill(KIND[st.opt.kind][1], st.opt.n, '再測一次', 'quiz'); },
    wrong: function () { var Q = E.shuffle(Object.keys(st.wrong)).map(function (k) { var q = E.fromKey(k); if (!q) delete st.wrong[k]; return q; }).filter(Boolean).slice(0, 20); if (!Q.length) { go('mine'); return; } start({ items: Q, next: 'wrong', more: '繼續練錯題' }); },
    fopen: function () { flash(flash.s.L, flash.s.i, true); }, fok: function () { fl(true); }, fno: function () { fl(false); },
    exp: function () { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(st)], { type: 'application/json' })); a.download = '台語自學進度_' + day() + '.json'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000); }, imp: function () { $('impf').click(); }
  };
  function fl(ok) { var s = flash.s, id = s.L[s.i]; grade(id, ok); if (ok) xp(5, 'f' + day() + id); else { xp(2, 'f' + day() + id); if (s.L.slice(s.i + 1).indexOf(id) < 0 && s.L.length < 40) s.L.push(id); } save(); flash(s.L, s.i + 1, false); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest('[data-vid],[data-vin],[data-play],[data-fav],[data-act],[data-word],[data-pen],[data-opt],[data-tile],[data-un],[data-go]');
    if (!b) { if (e.target === sheet) closeSheet(); return; } var d = b.dataset;
    if (d.vid) openVideo(E.vById[d.vid]);
    else if (d.vin) openVideo(E.vById[d.vin]);
    else if (d.play) play(d.play, b);
    else if (d.fav) { if (st.fav[d.fav]) delete st.fav[d.fav]; else st.fav[d.fav] = 1; save(); document.querySelectorAll('[data-fav="' + d.fav + '"]').forEach(function (x) { x.classList.toggle('on', !!st.fav[d.fav]); x.setAttribute('aria-pressed', !!st.fav[d.fav]); }); }
    else if (d.act) ACT[d.act](b);
    else if (d.word) openWord(byId(d.word));
    else if (d.pen) pen(d.pen);
    else if (d.opt) { if (run && !run.done) settle(+d.opt === run.q.ans, +d.opt); }
    else if (d.tile) { if (!run || run.done || b.classList.contains('used')) return; run.pick.push(+d.tile); drawLine(); if (run.pick.length === run.q.tiles.length) settle(run.pick.map(function (i) { return run.q.tiles[i][0]; }).join('') === run.q.answer); }
    else if (d.un) { if (run && !run.done) { run.pick.splice(+d.un, 1); drawLine(); } }
    else if (d.go) go(d.go, d.sub);
  });
  document.addEventListener('submit', function (e) {
    e.preventDefault();
    if (e.target.id === 'typ') { var v = $('ti').value; if (run && !run.done && v.trim()) { $('ti').readOnly = true; var ok = run.q.accept.indexOf(C.norm(v)) >= 0; $('ti').style.background = ok ? '#c9f2d9' : '#ffd6d2'; settle(ok); } }
    if (e.target.id === 'vfind') { V.video.q = $('vq').value.trim(); V.video(VK); }
    if (e.target.id === 'find') { var q = $('fq').value; $('fr').innerHTML = '<div class="empty">查詢中…</div>'; dict().then(function () { var L = find(q); $('fr').innerHTML = L.length ? '<div class="list">' + L.map(function (x) { return item(x); }).join('') + '</div>' : '<div class="empty">查不到「' + esc(q) + '」，換個說法再試。</div>'; }, function () { $('fr').innerHTML = '<div class="empty">詞庫載入失敗，請檢查網路後再查一次。</div>'; }); }
  });
  document.addEventListener('input', function (e) { if (e.target.id !== 'ti' || e.isComposing) return; var el = e.target, v = el.value; if (!/[A-Za-z][1-9]/.test(v)) return; var c = el.selectionStart, a = C.num2mark(v.slice(0, c)), b = C.num2mark(v.slice(c)); if (a + b !== v) { el.value = a + b; el.setSelectionRange(a.length, a.length); } });
  document.addEventListener('change', function (e) { if (e.target.id !== 'impf' || !e.target.files[0]) return; e.target.files[0].text().then(function (t) { var o = JSON.parse(t); if (!o || typeof o.xp !== 'number' || typeof o.w !== 'object') throw 0; st = merge(o); save(); go('mine'); toast('進度已匯入'); }).catch(function () { toast('這不是台語自學的進度檔'); }); });
  document.addEventListener('keydown', function (e) {
    var bg = document.querySelector('.vid.big'); if (e.key === 'Escape' && bg) { bg.classList.remove('big'); reV(); return; }
    if (e.key === 'Escape' && !sheet.hidden) { closeSheet(); return; }
    if (e.target.classList && e.target.classList.contains('gw') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.target.click(); return; }
    if (!run || !sheet.hidden || e.target.tagName === 'INPUT' || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-5]$/.test(e.key)) { var o = main.querySelector('[data-opt="' + (e.key - 1) + '"]'); if (o && !run.done) o.click(); }
    else if (e.key === ' ' || e.key === 'r') { var s = main.querySelector('.stage [data-play],.wh [data-play]'); if (s) { e.preventDefault(); play(s.dataset.play, s); } }
  });
  var h = location.hash.slice(1).split('/');
  if (h[0] && V[h[0]]) { history.replaceState(null, '', location.pathname + location.search); history.pushState({ in: 1 }, '', '#' + h.join('/')); show(h[0], h[1]); } else show('home');
})();
