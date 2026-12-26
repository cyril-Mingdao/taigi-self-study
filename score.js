/*! 練出台語好工夫 score.js：跟讀評分 — © 2026 詹宗龍（臺中明道中學）保留一切權利。
   評判方式與點讀筆 cyril-mingdao.github.io/pen/ 相同：節奏音量走勢 50%、音節數量 30%、聲音長度 20%。
   只比「聲音像不像」，不是逐字發音辨識。範例的比對數據由 tools/build_feat.js 從教育部《臺灣台語常用詞辭典》詞條音檔算出，本站不放音檔。 */
(function (G) {
  var SR = 16000, FS = 400, HOP = 160, MAXS = 60, MAXF = 2000;
  function mono(b) { var n = b.numberOfChannels, x = b.getChannelData(0); if (n < 2) return x; var o = new Float32Array(b.length); for (var c = 0; c < n; c++) { var d = b.getChannelData(c); for (var i = 0; i < d.length; i++) o[i] += d[i] / n; } return o; }
  function resample(s, from) { if (from === SR) return s; var r = from / SR, n = Math.max(1, Math.floor(s.length / r)), o = new Float32Array(n); for (var i = 0; i < n; i++) { var p = i * r, a = Math.floor(p), b = Math.min(a + 1, s.length - 1), f = p - a; o[i] = s[a] * (1 - f) + s[b] * f; } return o; }
  function features(x, sr) { var s = resample(x, sr), m = MAXS * SR, R = [], Z = []; if (s.length > m) s = s.subarray(0, m); for (var st = 0; st + FS <= s.length; st += HOP) { var q = 0, c = 0; for (var i = 0; i < FS; i++) { var v = s[st + i]; q += v * v; if (i > 0 && (s[st + i - 1] >= 0) !== (v >= 0)) c++; } R.push(Math.sqrt(q / FS)); Z.push(c / FS); } return trim({ rms: R, zcr: Z }, 0.08); }
  function trim(f, th) { var mx = Math.max.apply(null, [1e-6].concat(f.rms)) * th, a = 0, b = f.rms.length; while (a < b && f.rms[a] < mx) a++; while (b > a && f.rms[b - 1] < mx) b--; return b - a < 3 ? f : { rms: f.rms.slice(a, b), zcr: f.zcr.slice(a, b) }; }
  function zs(a) { var n = a.length, m = a.reduce(function (x, y) { return x + y; }, 0) / n, s = Math.sqrt(a.reduce(function (x, y) { return x + (y - m) * (y - m); }, 0) / n) || 1; return a.map(function (v) { return (v - m) / s; }); }
  function pool(f, k) { var p = function (a) { var o = []; for (var i = 0; i < a.length; i += k) { var g = a.slice(i, i + k); o.push(g.reduce(function (x, y) { return x + y; }, 0) / g.length); } return o; }; return { rms: p(f.rms), zcr: p(f.zcr) }; }
  function dtw(A, B) {
    var k = Math.ceil(Math.max(A.rms.length, B.rms.length) / MAXF); if (k > 1) { A = pool(A, k); B = pool(B, k); }
    var n = A.rms.length, m = B.rms.length, i, j; if (n < 2 || m < 2) return 0; var ra = zs(A.rms), rb = zs(B.rms), za = zs(A.zcr), zb = zs(B.zcr), D = [];
    for (i = 0; i <= n; i++) D[i] = new Float64Array(m + 1).fill(Infinity); D[0][0] = 0;
    for (i = 1; i <= n; i++) for (j = 1; j <= m; j++) { var x = ra[i - 1] - rb[j - 1], y = za[i - 1] - zb[j - 1]; D[i][j] = Math.sqrt(x * x + y * y) + Math.min(D[i - 1][j], D[i][j - 1], D[i - 1][j - 1]); }
    var L = 0; i = n; j = m; while (i > 0 || j > 0) { L++; if (!i) { j--; continue; } if (!j) { i--; continue; } var d = D[i - 1][j - 1], u = D[i - 1][j], l = D[i][j - 1]; if (d <= u && d <= l) { i--; j--; } else if (u <= l) i--; else j--; }
    return Math.round(Math.max(0, Math.min(100, 100 * Math.exp(-D[n][m] / Math.max(1, L) / 1.1) + 20)));
  }
  function peaks(r) {
    if (!r || r.length < 3) return 0; var e = r.map(function (_, i) { var s = 0, c = 0; for (var j = Math.max(0, i - 2); j <= Math.min(r.length - 1, i + 2); j++) { s += r[j]; c++; } return s / c; }), mx = Math.max.apply(null, [1e-6].concat(e)), N = e.map(function (v) { return v / mx; }), P = [], K = [], i;
    for (i = 1; i < N.length - 1; i++) if (N[i] >= N[i - 1] && N[i] > N[i + 1] && N[i] >= 0.15) P.push(i);
    P.forEach(function (p) { if (!K.length) { K.push(p); return; } var q = K[K.length - 1], v = Infinity; for (var i = q; i <= p; i++) v = Math.min(v, N[i]); if (p - q < 9 || v > Math.min(N[p], N[q]) * 0.78) { if (N[p] > N[q]) K[K.length - 1] = p; return; } K.push(p); }); return K.length;
  }
  function sylScore(d, e) { if (!e) return null; return Math.round(100 * Math.max(0, 1 - Math.max(0, Math.abs(d - e) - Math.max(1.2, e * 0.12)) / e / 0.4)); }
  function durScore(a, b) { if (!(a > 0) || !(b > 0)) return null; return Math.round(100 * Math.max(0, 1 - Math.max(0, Math.abs(Math.log(a / b)) - 0.15) / 0.55)); }
  /* rec、ref：features() 的結果；n：應有音節數 */
  function judge(rec, ref, n) {
    var d = peaks(rec.rms), a = rec.rms.length * HOP / SR, b = ref.rms.length * HOP / SR, S = [dtw(rec, ref), sylScore(d, n), durScore(a, b)], W = [0.5, 0.3, 0.2], w = 0, t = 0;
    S.forEach(function (s, i) { if (s !== null) { w += W[i]; t += s * W[i]; } }); t = Math.round(t / w); var low = Math.min.apply(null, S.filter(function (s) { return s !== null; })), r = a / b;
    return { total: t, s: S, lv: t >= 70 ? 'ok' : t >= 40 ? 'mid' : 'low',
      say: t >= 70 && low >= 70 ? '太棒了，三項都很接近範例！' : t >= 70 ? '整體不錯，但有一項還差一點。' : t >= 40 ? '有點像了，看哪一項分數較低再加強。' : '落差還蠻大的，先聽範例音，再跟著慢慢唸。',
      tip: ['音量起伏像不像範例', '唸出 ' + d + '／應有 ' + n + (d < n * 0.9 ? '，可能漏唸' : d > n * 1.1 ? '，可能多唸' : ''), '你 ' + a.toFixed(1) + '／範例 ' + b.toFixed(1) + ' 秒' + (r < 0.85 ? '，太趕' : r > 1.18 ? '，太慢' : '')] };
  }
  function pack(f) { var n = f.rms.length, mx = Math.max.apply(null, [1e-6].concat(f.rms)), u = new Uint8Array(n * 2); for (var i = 0; i < n; i++) { u[i] = Math.round(f.rms[i] / mx * 255); u[n + i] = Math.round(f.zcr[i] * 255); } return u; }
  function unpack(s) { var b = atob(s), n = b.length / 2, R = [], Z = []; for (var i = 0; i < n; i++) { R.push(b.charCodeAt(i) / 255); Z.push(b.charCodeAt(n + i) / 255); } return { rms: R, zcr: Z }; }
  var C = {}, STEP = 200;
  function ref(a) { a = String(a); if (!/^\d+$/.test(a)) return Promise.resolve(null); var k = Math.floor(a / STEP); if (!C[k]) C[k] = fetch('feat/' + k + '.json').then(function (r) { if (r.status === 404) return {}; if (!r.ok) throw 0; return r.json(); }).catch(function (e) { delete C[k]; throw e; }); return C[k].then(function (j) { return j[a] ? unpack(j[a]) : null; }); }
  var X = { mono: mono, features: features, judge: judge, peaks: peaks, pack: pack, unpack: unpack, ref: ref, STEP: STEP };
  if (typeof module !== 'undefined' && module.exports) module.exports = X; else G.TJScore = X;
})(typeof window !== 'undefined' ? window : this);
