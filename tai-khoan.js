/* DanangLiving – phần dùng chung cho cả 4 app (Chủ nhà, Khách thuê, Nhân viên, Quản lý):
 *  - Giao diện Sáng / Tối / Theo máy, cỡ chữ (lưu riêng trên từng máy)
 *  - Cài đặt bảo mật do quản lý đặt: tự đăng xuất khi không dùng, thoát app phải đăng nhập lại
 *  - Face ID / vân tay (passkey) để đăng nhập nhanh
 *  - Hộp "Cài đặt tài khoản"
 * Nạp file này trong <head> để giao diện áp dụng ngay, không bị nháy màu.
 */
(function () {
  var MAC_DINH_API = 'https://danangliving-api.danangliving-vanhanh.workers.dev';
  var html = document.documentElement;
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} return null; };
  var DL = window.DL = {};

  // ------------------------------------------------------------ giao diện + cỡ chữ
  var CO_CHU = { nho: 0.92, vua: 1, lon: 1.1, rat: 1.22 };
  var mayToi = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
  DL.apDung = function () {
    var gd = ls('dl_giao_dien') || 'sang', cc = ls('dl_co_chu') || 'vua';
    var toi = gd === 'toi' || (gd === 'may' && mayToi && mayToi.matches);
    html.setAttribute('data-gd', toi ? 'toi' : 'sang');
    html.style.zoom = CO_CHU[cc] || 1;
    var m = document.querySelector('meta[name=theme-color]'); if (m) m.content = toi ? '#151a26' : '#1f2a44';
  };
  if (mayToi && mayToi.addEventListener) mayToi.addEventListener('change', DL.apDung);

  var CSS_TOI = 'html[data-gd=toi]{color-scheme:dark;--sand:#11141b;--sand-2:#232a3a;--white:#1a1f2b;--ink:#e6e8ee;--muted:#9ba3b4;--line:#2d3446;' +
    '--navy:#2a3757;--navy-2:#3a4a72;--ok:#5cc39a;--ok-bg:#163029;--warn:#e3ad52;--warn-bg:#33280f;--bad:#ef7f7f;--bad-bg:#3b1d1d}' +
    'html[data-gd=toi] body{background:var(--sand);color:var(--ink)}' +
    'html[data-gd=toi] a{color:#b9c6e6}' +
    // các ô đang để nền trắng cố định
    'html[data-gd=toi] :is(input,select,textarea,.tabs,.stat,.chips button,.warnbox,.code,pre.msg,.seg span,.lg-card,.lg-f input,.modal .box,.btn.r,.btn.s,.card,.act,.login,.sheet-card,.sheet-head,.call a){background-color:var(--white);color:var(--ink)}' +
    'html[data-gd=toi] :is(.btn.ghost,.lg-btn.ghost,.mini,.copy,.pill,.tag,.tabs button.on,.btn.s,h1,h2,h3,.brand-dark){color:var(--ink)}' +
    'html[data-gd=toi] :is(.mini.go,.chips button.on,.seg input:checked+span){color:#fff}' +
    'html[data-gd=toi] .mini.xoa{color:var(--bad)} html[data-gd=toi] .photo{background:var(--sand-2)} html[data-gd=toi] .act.red{background:var(--bad-bg);border-color:#5a2a2a}' +
    'html[data-gd=toi] .card:active{background:var(--sand-2)} html[data-gd=toi] tr.total td{background:var(--sand-2)} html[data-gd=toi] .kpi.alert{background:var(--warn-bg)}' +
    'html[data-gd=toi] .pay .qr{background:#fff}' +
    'html[data-gd=toi] .dlmk form{background:var(--white);color:var(--ink)} html[data-gd=toi] .dlmk input{background:var(--sand);color:var(--ink);border-color:var(--line)} html[data-gd=toi] .dlmk button.g{color:var(--ink);border-color:var(--line)}' +
    // hộp cài đặt tài khoản
    '.dltk{position:fixed;inset:0;z-index:90;background:rgba(10,14,22,.6);display:flex;align-items:flex-end;justify-content:center;font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif}' +
    '@media(min-width:640px){.dltk{align-items:center}}' +
    '.dltk .h{background:var(--sand,#f6f1e8);color:var(--ink,#1f2a44);width:100%;max-width:520px;max-height:92vh;overflow:auto;border-radius:20px 20px 0 0;padding:16px 16px calc(20px + env(safe-area-inset-bottom))}' +
    '@media(min-width:640px){.dltk .h{border-radius:20px}}' +
    '.dltk .dau{display:flex;align-items:center;justify-content:space-between;margin:0 0 10px}.dltk .dau b{font-size:20px}' +
    '.dltk .x{border:0;background:none;font-size:28px;line-height:1;color:var(--muted,#6b7385);cursor:pointer;padding:0 4px}' +
    '.dlcd .o{background:var(--white,#fff);border:1px solid var(--line,#e4ddd0);border-radius:16px;padding:14px;margin-bottom:12px}' +
    '.dlcd .o h4{margin:0 0 4px;font-size:16px}.dlcd .o p{margin:0 0 10px;color:var(--muted,#6b7385);font-size:13.5px;line-height:1.45}' +
    '.dlcd .chon{display:flex;gap:6px;flex-wrap:wrap}.dlcd .chon button{flex:1;min-width:70px;border:1px solid var(--line,#e4ddd0);background:var(--sand,#f6f1e8);color:var(--ink,#1f2a44);border-radius:12px;padding:10px 6px;font:inherit;font-weight:600;cursor:pointer}' +
    '.dlcd .chon button.on{background:var(--navy,#1f2a44);border-color:var(--navy,#1f2a44);color:#fff}' +
    '.dlcd .tb{display:flex;align-items:center;gap:10px;border-top:1px solid var(--line,#e4ddd0);padding:10px 0}.dlcd .tb:first-of-type{border-top:0}' +
    '.dlcd .tb div{flex:1;font-size:14px}.dlcd .tb small{display:block;color:var(--muted,#6b7385);font-size:12.5px}' +
    '.dlcd .nho{border:1px solid var(--line,#e4ddd0);background:var(--white,#fff);color:var(--bad,#b23b3b);border-radius:10px;padding:6px 14px;font:inherit;font-weight:600;cursor:pointer}' +
    '.dlcd .lon{display:block;width:100%;border:0;border-radius:14px;padding:14px;font:inherit;font-size:16px;font-weight:700;background:var(--navy,#1f2a44);color:#fff;cursor:pointer;margin-top:8px}' +
    '.dlcd .lon.phu{background:transparent;color:var(--ink,#1f2a44);border:1px solid var(--line,#e4ddd0)}.dlcd .lon[disabled]{opacity:.6}' +
    '.dlcd .loi{color:var(--bad,#b23b3b);font-size:14px;margin:8px 0 0;min-height:0}.dlcd .ok{color:var(--ok,#2f7d5b)}' +
    '.dl-sinh{display:flex!important;align-items:center;justify-content:center;gap:8px}' +
    '.dlcd .lon.thoat{background:transparent;color:var(--bad,#b23b3b);border:1px solid var(--line,#e4ddd0)}' +
    // menu dưới dùng chung cho cả 4 app
    'body.co-tabs main,body.co-tabs #main{padding-bottom:calc(110px + env(safe-area-inset-bottom))}' +
    '.tabs{position:fixed;left:0;right:0;bottom:0;z-index:6;background:#fff;border-top:1px solid var(--line,#e4ddd0);display:flex;justify-content:center;padding:6px 6px max(14px, calc(8px + env(safe-area-inset-bottom)));font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif}' +
    '.tabs[hidden]{display:none}' +
    '.tabs button{flex:1;max-width:150px;background:none;border:0;padding:6px 2px;font-size:11.5px;color:var(--muted,#6b7385);cursor:pointer;border-radius:10px;font-weight:600;position:relative;font-family:inherit}' +
    '.tabs button span{display:block;font-size:20px;line-height:1.2}' +
    '.tabs button.on{color:var(--navy,#1f2a44);background:var(--sand,#f6f1e8)}' +
    '.tabs button i{position:absolute;top:2px;left:50%;margin-left:8px;background:var(--bad,#b23b3b);color:#fff;font-style:normal;font-size:10.5px;font-weight:700;border-radius:9px;padding:0 5px;line-height:16px}' +
    'html[data-gd=toi] .dlcd .chon button.on,html[data-gd=toi] .chips button.on,html[data-gd=toi] .tabs button.on{background:#a8834a;border-color:#a8834a;color:#fff}';
  var st = document.createElement('style'); st.id = 'dlTaiKhoanCss'; st.textContent = CSS_TOI;
  (document.head || html).appendChild(st);
  DL.apDung();

  // ------------------------------------------------------------ gọi máy chủ
  DL.goi = function (du) {
    return fetch(window.API || MAC_DINH_API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(du) })
      .then(function (r) { return r.json(); });
  };

  // ------------------------------------------------------------ cài đặt bảo mật (quản lý đặt, áp dụng cho mọi người)
  DL.baoMat = function () { try { return JSON.parse(ls('dl_bm') || '{}'); } catch (e) { return {}; } };
  DL.taiBaoMat = function () {
    return DL.goi({ hanhDong: 'bmCauHinh' }).then(function (r) { if (r && r.ok) ls('dl_bm', JSON.stringify({ phut: r.phut, ngay: r.ngay, dong: r.dong })); return DL.baoMat(); })
      .catch(function () { return DL.baoMat(); });
  };
  DL.taiBaoMat();

  /** Lưu phiên: nếu bật "thoát app phải đăng nhập lại" thì chỉ giữ trong phiên trình duyệt. */
  DL.phien = {
    lay: function (k) { try { return sessionStorage.getItem(k) || localStorage.getItem(k); } catch (e) { return null; } },
    luu: function (k, v) {
      try {
        if (DL.baoMat().dong) { sessionStorage.setItem(k, v); localStorage.removeItem(k); }
        else { localStorage.setItem(k, v); sessionStorage.removeItem(k); }
      } catch (e) {}
    },
    xoa: function (k) { try { sessionStorage.removeItem(k); localStorage.removeItem(k); } catch (e) {} }
  };

  // ------------------------------------------------------------ tự đăng xuất khi không dùng
  var hen = null, chamMay = 0;
  /** o = { app, phien: function () -> token, het: function () } */
  DL.tuDangXuat = function (o) {
    DL.ngungTuDangXuat();
    var kiem = function () {
      var bm = DL.baoMat(); if (!bm.phut || !o.phien()) return;
      var cuoi = Number(ls('dl_hoat_dong') || Date.now());
      if (Date.now() - cuoi > bm.phut * 6e4) { DL.ngungTuDangXuat(); o.het(); }
    };
    var cham = function () {
      kiem(); if (!hen) return;
      ls('dl_hoat_dong', String(Date.now()));
      // báo máy chủ "vẫn đang dùng" tối đa mỗi phút một lần
      if (Date.now() - chamMay > 6e4 && o.phien()) { chamMay = Date.now(); DL.goi({ hanhDong: 'bmCham', app: o.app, phien: o.phien() }).catch(function () {}); }
    };
    ls('dl_hoat_dong', String(Date.now()));
    DL._cham = cham;
    ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { window.addEventListener(e, cham, { passive: true, capture: true }); });
    document.addEventListener('visibilitychange', kiem);
    hen = setInterval(kiem, 15000);
    DL.taiBaoMat();
  };
  DL.ngungTuDangXuat = function () {
    if (hen) clearInterval(hen); hen = null;
    if (DL._cham) ['pointerdown', 'keydown', 'touchstart', 'scroll'].forEach(function (e) { window.removeEventListener(e, DL._cham, { capture: true }); });
  };

  // ------------------------------------------------------------ Face ID / vân tay (passkey)
  var b64u = function (buf) { var s = ''; new Uint8Array(buf).forEach(function (c) { s += String.fromCharCode(c); }); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  var tuB64u = function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; };
  var dsMay = function (app) { try { return JSON.parse(ls('dl_wa_' + app) || '[]'); } catch (e) { return []; } };
  var luuDsMay = function (app, ds) { ls('dl_wa_' + app, ds.length ? JSON.stringify(ds) : null); };
  DL.coSinhTrac = function () { return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext); };
  DL.tenMay = function () {
    var u = navigator.userAgent;
    if (/iPhone/.test(u)) return 'iPhone'; if (/iPad/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return 'iPad';
    if (/Android/.test(u)) return 'Android'; if (/Macintosh/.test(u)) return 'Máy Mac'; if (/Windows/.test(u)) return 'Máy Windows'; return 'Thiết bị';
  };
  var loiSinhTrac = function (e, en) {
    if (e && (e.name === 'NotAllowedError' || e.name === 'AbortError')) return en ? 'Cancelled.' : 'Đã hủy hoặc hết thời gian.';
    if (e && e.name === 'InvalidStateError') return en ? 'This device is already turned on.' : 'Thiết bị này đã bật rồi.';
    return (e && e.message) || (en ? 'Something went wrong.' : 'Có lỗi, vui lòng thử lại.');
  };

  DL.batSinhTrac = function (app, phien, en) {
    return DL.goi({ hanhDong: 'bmDangKyBatDau', app: app, phien: phien }).then(function (s) {
      if (!s.ok) throw new Error(s.thongBao);
      return navigator.credentials.create({ publicKey: {
        challenge: tuB64u(s.thuThach), rp: { name: 'DanangLiving', id: location.hostname },
        user: { id: tuB64u(s.user.id), name: s.user.name, displayName: s.user.displayName },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        excludeCredentials: (s.daCo || []).map(function (id) { return { type: 'public-key', id: tuB64u(id) }; }),
        timeout: 60000, attestation: 'none'
      } });
    }).then(function (c) {
      var res = c.response;
      if (!res.getPublicKey || !res.getPublicKey()) throw new Error(en ? 'Please update iOS / Android / your browser.' : 'Máy này cần cập nhật iOS / Android / trình duyệt mới dùng được.');
      return DL.goi({ hanhDong: 'bmDangKyXong', app: app, phien: phien, id: c.id, khoaCong: b64u(res.getPublicKey()), alg: res.getPublicKeyAlgorithm(), clientData: b64u(res.clientDataJSON), ten: DL.tenMay() })
        .then(function (r) { if (!r.ok) throw new Error(r.thongBao); var ds = dsMay(app); if (ds.indexOf(c.id) < 0) ds.push(c.id); luuDsMay(app, ds); return r; });
    }).catch(function (e) { throw new Error(loiSinhTrac(e, en)); });
  };

  DL.dangNhapSinhTrac = function (app, en) {
    var ds = dsMay(app);
    return DL.goi({ hanhDong: 'bmDangNhapBatDau', app: app }).then(function (s) {
      if (!s.ok) throw new Error(s.thongBao);
      return navigator.credentials.get({ publicKey: {
        challenge: tuB64u(s.thuThach), rpId: location.hostname, userVerification: 'required', timeout: 60000,
        allowCredentials: ds.map(function (id) { return { type: 'public-key', id: tuB64u(id) }; })
      } });
    }).then(function (a) {
      return DL.goi({ hanhDong: 'bmDangNhapXong', app: app, id: a.id, clientData: b64u(a.response.clientDataJSON), authData: b64u(a.response.authenticatorData), chuKy: b64u(a.response.signature) })
        .then(function (r) { if (r.xoaMay) luuDsMay(app, dsMay(app).filter(function (x) { return x !== a.id; })); if (!r.ok) throw new Error(r.thongBao); return r; });
    }).catch(function (e) { throw new Error(loiSinhTrac(e, en)); });
  };

  /** Thêm nút "Đăng nhập bằng Face ID / vân tay" vào form đăng nhập (chỉ hiện khi máy này đã bật). */
  DL.nutSinhTrac = function (sauNut, o) {
    if (!sauNut || !DL.coSinhTrac() || !dsMay(o.app).length) return;
    var b = document.createElement('button'); b.type = 'button'; b.className = (o.lop || 'btn ghost') + ' dl-sinh';
    var nhan = o.en ? '🔐 Sign in with Face ID / fingerprint' : '🔐 Đăng nhập bằng Face ID / vân tay';
    b.textContent = nhan;
    sauNut.insertAdjacentElement('afterend', b);
    b.onclick = function () {
      b.disabled = true; b.textContent = o.en ? 'Verifying…' : 'Đang xác thực…';
      DL.dangNhapSinhTrac(o.app, o.en).then(function (r) { b.disabled = false; b.textContent = nhan; o.vao(r); })
        .catch(function (e) { b.disabled = false; b.textContent = nhan; o.loi(e.message); if (!dsMay(o.app).length) b.remove(); });
    };
  };

  // ------------------------------------------------------------ hộp "Cài đặt tài khoản"
  /** Vẽ trang cài đặt vào el. o = { app, phien: token, en, doiMk: fn, dangXuat: fn (tùy chọn) } */
  DL.veCaiDat = function (el, o) {
    var en = !!o.en, T = en
      ? { t: 'Account settings', gd: 'Appearance', sang: 'Light', toi: 'Dark', may: 'Auto', cc: 'Text size', nho: 'Small', vua: 'Normal', lon: 'Large', rat: 'Extra large',
          st: 'Face ID / fingerprint', stp: 'Turn on for each phone or computer you use. Next time just tap "Sign in with Face ID / fingerprint".',
          bat: 'Turn on Face ID / fingerprint on this device', tat: 'Turn off', ngay: 'On since', chua: 'Not turned on for any device yet.', khong: 'This device/browser does not support Face ID / fingerprint sign-in.',
          bm: 'Sign-in security', mk: 'Change password', dong: 'Close', may2: 'This device', ok: '✓ Turned on. Next time tap "Sign in with Face ID / fingerprint".' }
      : { t: 'Cài đặt tài khoản', gd: 'Giao diện', sang: 'Sáng', toi: 'Tối', may: 'Theo máy', cc: 'Cỡ chữ', nho: 'Nhỏ', vua: 'Vừa', lon: 'Lớn', rat: 'Rất lớn',
          st: 'Face ID / vân tay', stp: 'Bật trên từng điện thoại hoặc máy tính anh/chị dùng. Lần sau ở màn hình đăng nhập chỉ cần bấm "Đăng nhập bằng Face ID / vân tay".',
          bat: 'Bật Face ID / vân tay trên thiết bị này', tat: 'Tắt', ngay: 'Bật ngày', chua: 'Chưa bật trên thiết bị nào.', khong: 'Thiết bị / trình duyệt này chưa hỗ trợ đăng nhập bằng Face ID / vân tay.',
          bm: 'Bảo mật đăng nhập', mk: 'Đổi mật khẩu', dong: 'Đóng', may2: 'Máy này', ok: '✓ Đã bật. Lần sau bấm "Đăng nhập bằng Face ID / vân tay".' };
    var w = el; w.classList.add('dlcd');
    var chon = function (khoa, ds, md) {
      var v = ls(khoa) || md;
      return '<div class="chon" data-khoa="' + khoa + '">' + ds.map(function (x) { return '<button type="button" data-v="' + x[0] + '"' + (x[0] === v ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>';
    };
    w.innerHTML =       '<div class="o"><h4>' + T.gd + '</h4>' + chon('dl_giao_dien', [['sang', '☀︎ ' + T.sang], ['toi', '☾ ' + T.toi], ['may', T.may]], 'sang') + '</div>' +
      '<div class="o"><h4>' + T.cc + '</h4>' + chon('dl_co_chu', [['nho', T.nho], ['vua', T.vua], ['lon', T.lon], ['rat', T.rat]], 'vua') + '</div>' +
      '<div class="o" id="dlSinh"><h4>' + T.st + '</h4><p>' + T.stp + '</p><div id="dlDs"><p>…</p></div><p class="loi" id="dlLoi"></p></div>' +
      '<div class="o" id="dlBm"></div>' +
      (o.doiMk ? '<button type="button" class="lon phu" id="dlMk">' + T.mk + '</button>' : '') +
      (o.dangXuat ? '<button type="button" class="lon thoat" id="dlThoat">' + (en ? 'Sign out' : 'Đăng xuất') + '</button>' : '');
    var dong = o.dong || function () {};
    if (o.dangXuat) w.querySelector('#dlThoat').onclick = o.dangXuat;
    w.querySelectorAll('.chon').forEach(function (c) {
      c.onclick = function (e) {
        var b = e.target.closest('button'); if (!b) return;
        ls(c.dataset.khoa, b.dataset.v); c.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); }); DL.apDung();
      };
    });
    if (o.doiMk) w.querySelector('#dlMk').onclick = function () { dong(); o.doiMk(); };

    var loiEl = w.querySelector('#dlLoi');
    var ve = function () {
      DL.goi({ hanhDong: 'bmLay', app: o.app, phien: o.phien }).then(function (r) {
        if (!r.ok) { w.querySelector('#dlDs').innerHTML = ''; loiEl.textContent = r.thongBao === 'HET_PHIEN' ? (en ? 'Session expired, please sign in again.' : 'Phiên đã hết, vui lòng đăng nhập lại.') : r.thongBao; return; }
        var cua = dsMay(o.app);
        var h = r.thiet_bi.length ? r.thiet_bi.map(function (t) {
          return '<div class="tb"><div><b>' + esc(t.ten) + (cua.indexOf(t.id) >= 0 ? ' · ' + T.may2 : '') + '</b><small>' + T.ngay + ' ' + esc(String(t.ngay).slice(0, 10)) + '</small></div>' +
            '<button type="button" class="nho" data-tat="' + esc(t.id) + '">' + T.tat + '</button></div>';
        }).join('') : '<p>' + T.chua + '</p>';
        var daBat = r.thiet_bi.some(function (t) { return cua.indexOf(t.id) >= 0; });
        if (!DL.coSinhTrac()) h += '<p>' + T.khong + '</p>';
        else if (!daBat) h += '<button type="button" class="lon" id="dlBat">' + T.bat + '</button>';
        w.querySelector('#dlDs').innerHTML = h;
        w.querySelectorAll('[data-tat]').forEach(function (b) {
          b.onclick = function () {
            b.disabled = true;
            DL.goi({ hanhDong: 'bmXoa', app: o.app, phien: o.phien, id: b.dataset.tat }).then(function (k) {
              if (!k.ok) { loiEl.textContent = k.thongBao; b.disabled = false; return; }
              luuDsMay(o.app, dsMay(o.app).filter(function (x) { return x !== b.dataset.tat; })); ve();
            });
          };
        });
        var bat = w.querySelector('#dlBat');
        if (bat) bat.onclick = function () {
          bat.disabled = true; loiEl.textContent = '';
          DL.batSinhTrac(o.app, o.phien, en).then(function () { loiEl.className = 'loi ok'; loiEl.textContent = T.ok; ve(); })
            .catch(function (e) { bat.disabled = false; loiEl.className = 'loi'; loiEl.textContent = e.message; });
        };
        var bm = w.querySelector('#dlBm'), dsBm = [];
        dsBm.push(r.phut ? (en ? 'Auto sign-out after ' + r.phut + ' min of inactivity' : 'Tự đăng xuất sau ' + r.phut + ' phút không dùng') : (en ? 'No auto sign-out' : 'Không tự đăng xuất khi không dùng'));
        dsBm.push(en ? 'Sign in again at least every ' + r.ngay + ' days' : 'Đăng nhập lại sau tối đa ' + r.ngay + ' ngày');
        if (r.dong) dsBm.push(en ? 'Closing the app signs you out' : 'Thoát app / đóng trình duyệt phải đăng nhập lại');
        bm.innerHTML = '<h4>' + T.bm + '</h4><p style="margin:0">' + dsBm.join(' · ') + (en ? '.' : '. Do quản lý DanangLiving cài đặt.') + '</p>';
      }).catch(function (e) { loiEl.textContent = e.message; });
    };
    ve();
  };
  DL.moCaiDat = function (o) {
    var en = !!o.en, w = document.createElement('div'); w.className = 'dltk';
    w.innerHTML = '<div class="h" role="dialog"><div class="dau"><b>' + (en ? 'Account settings' : 'Cài đặt tài khoản') + '</b><button class="x" type="button" aria-label="Đóng">×</button></div><div class="than"></div></div>';
    document.body.appendChild(w);
    var dong = function () { w.remove(); };
    w.querySelector('.x').onclick = dong;
    w.onclick = function (e) { if (e.target === w) dong(); };
    var o2 = {}; for (var k in o) o2[k] = o[k]; o2.dong = dong;
    DL.veCaiDat(w.querySelector('.than'), o2);
  };

  /** Menu dưới: ds = [[ma, biểu tượng, nhãn, số đếm]], chon(ma) khi bấm. */
  DL.menuDuoi = function (ds, dangMo, chon) {
    var n = document.getElementById('dlTabs');
    if (!n) { n = document.createElement('nav'); n.id = 'dlTabs'; n.className = 'tabs'; document.body.appendChild(n); }
    n.hidden = false; document.body.classList.add('co-tabs');
    n.innerHTML = ds.map(function (x) {
      return '<button type="button" data-tab="' + x[0] + '"' + (x[0] === dangMo ? ' class="on"' : '') + '><span>' + x[1] + '</span>' + esc(x[2]) + (x[3] ? '<i>' + x[3] + '</i>' : '') + '</button>';
    }).join('');
    n.onclick = function (e) { var b = e.target.closest('button'); if (b) { chon(b.dataset.tab); window.scrollTo(0, 0); } };
  };
  DL.anMenuDuoi = function () { var n = document.getElementById('dlTabs'); if (n) n.hidden = true; document.body.classList.remove('co-tabs'); };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
})();
