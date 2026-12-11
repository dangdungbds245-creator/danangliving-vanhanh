/* DanangLiving – App Nhân viên
 * Trang tĩnh; mọi dữ liệu đọc/ghi qua API Apps Script (cong-chu-nha/NhanVien.gs).
 */
var API = 'https://danangliving-api.danangliving-vanhanh.workers.dev';
var KHOA = 'dl_nv_phien';

var S = { phien: DL.phien.lay(KHOA), d: null };
var $ = function (s, el) { return (el || document).querySelector(s); };
var app = $('#app');
var html = document.documentElement;
if (/[?&]nhung=1/.test(location.search)) { document.documentElement.classList.add('nhung'); $('.top').hidden = true; }

// ------------------------------------------------------------ tiện ích
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function tien(n) { n = Math.round(Number(n || 0)); return (n < 0 ? '−' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; }
function soTu(s) { return Number(String(s || '').replace(/[^\d]/g, '')) || 0; }
/** 2000000 → "2.000.000" (luôn dùng dấu chấm phân cách hàng nghìn). */
function chamTien(n) { n = soTu(n); return n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }
/** Gõ tới đâu thêm dấu chấm tới đó, giữ đúng vị trí con trỏ. */
function dinhTien(i) {
  var vt = i.selectionStart == null ? i.value.length : i.selectionStart;
  var soTruoc = i.value.slice(0, vt).replace(/[^\d]/g, '').length;
  i.value = chamTien(i.value);
  var p = 0, dem = 0;
  while (p < i.value.length && dem < soTruoc) { if (/\d/.test(i.value[p])) dem++; p++; }
  try { i.setSelectionRange(p, p); } catch (e) {}
}
// Mọi ô có class "money" (hoặc data-tien) tự thêm dấu chấm khi gõ.
document.addEventListener('input', function (e) { var i = e.target; if (i.matches && i.matches('.money input, input[data-tien]')) dinhTien(i); }, true);
function ngayVN(s) { if (!s) return ''; var p = String(s).split(' '); var d = p[0].split('-'); return d[2] + '/' + d[1] + (p[1] ? ' ' + p[1] : ''); }
function homNay() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function bayGioLocal() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); }
function gioTu(s) { if (!s) return 0; return (Date.now() - new Date(String(s).replace(' ', 'T') + ':00+07:00').getTime()) / 36e5; }
function khoangGio(h) { if (h < 1) return Math.max(1, Math.round(h * 60)) + ' phút'; if (h < 48) return Math.round(h) + ' giờ'; return Math.round(h / 24) + ' ngày'; }

function toast(msg, bad) {
  var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, bad ? 4500 : 2800);
}

function api(hanhDong, extra) {
  var body = Object.assign({ hanhDong: hanhDong, phien: S.phien }, extra || {});
  return fetch(API, { method: 'POST', body: JSON.stringify(body) })
    .then(function (r) { return r.json(); })
    .catch(function () { return { ok: false, thongBao: 'Không kết nối được. Kiểm tra mạng rồi thử lại.' }; })
    .then(function (r) {
      if (r.thongBao === 'HET_PHIEN') { dangXuat(true); throw new Error('Phiên đăng nhập đã hết. Đăng nhập lại.'); }
      return r;
    });
}

// ------------------------------------------------------------ đăng nhập
function manDangNhap(thongBao) {
  $('#btnLamMoi').hidden = true;
  app.innerHTML =
    '<div class="login">' +
    '<form id="fMk" autocomplete="on"><h1>Đăng nhập</h1><p class="sub">Dùng số điện thoại đã đăng ký với quản lý.</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mật khẩu</span><input type="password" name="password" autocomplete="current-password" required></label>' +
    '<button class="btn">Đăng nhập</button><p class="err"></p>' +
    '<p class="sub quen">Quên mật khẩu? Nhắn quản lý qua Zalo để được cấp lại.</p>' +
    '<div class="foot" style="margin:14px 0 0"><button type="button" class="link" data-buoc="fEmail">Đăng nhập bằng mã email</button></div></form>' +

    '<form id="fKh" class="hidden" autocomplete="on"><h1>Đặt mật khẩu</h1><p class="sub">Nhập mã kích hoạt 6 số quản lý gửi qua Zalo, rồi tự đặt mật khẩu.</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mã kích hoạt</span><input type="tel" name="ma" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
    '<label class="f"><span>Mật khẩu mới (ít nhất 6 ký tự)</span><input type="password" name="password" autocomplete="new-password" required></label>' +
    '<label class="f"><span>Nhập lại mật khẩu mới</span><input type="password" name="mk2" autocomplete="new-password" required></label>' +
    '<button class="btn">Đặt mật khẩu và đăng nhập</button><p class="err"></p>' +
    '<button type="button" class="btn ghost" data-buoc="fMk">‹ Quay lại</button></form>' +

    '<form id="fEmail" class="hidden"><h1>Đăng nhập bằng email</h1><p class="sub">Mã 6 số sẽ gửi về email đã đăng ký.</p>' +
    '<label class="f"><span>Email</span><input type="email" name="email" autocomplete="email" inputmode="email" required value="' + esc(localStorage.getItem('dl_nv_email') || '') + '"></label>' +
    '<button class="btn">Gửi mã</button><p class="err"></p><button type="button" class="btn ghost" data-buoc="fMk">‹ Quay lại</button></form>' +

    '<form id="fMa" class="hidden"><h1>Nhập mã</h1><label class="f"><span>Mã 6 số trong email</span><input type="tel" name="ma" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></label>' +
    '<button class="btn">Đăng nhập</button><p class="err"></p><button type="button" class="btn ghost" data-buoc="fEmail">‹ Đổi email</button></form></div>';

  var hien = function (id) { ['fMk', 'fKh', 'fEmail', 'fMa'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); app.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; }); };
  app.querySelectorAll('[data-buoc]').forEach(function (b) { b.onclick = function () {
    if (b.dataset.buoc === 'fKh') $('#fKh').username.value = $('#fMk').username.value;
    hien(b.dataset.buoc);
  }; });
  var vao = function (r) { S.phien = r.phien; DL.phien.luu(KHOA, r.phien); taiDuLieu(); if (r.nenDoiMk) setTimeout(function () { moDoiMk(true); }, 900); };
  var gui = function (f, hanhDong, du, sauOk) {
    var b = $('button', f), err = $('.err', f), cu = b.textContent;
    b.disabled = true; b.textContent = 'Đang xử lý…'; err.textContent = '';
    api(hanhDong, du).then(function (r) {
      b.disabled = false; b.textContent = cu;
      if (!r.ok) { err.textContent = r.thongBao; return; }
      sauOk(r);
    }).catch(function (e) { b.disabled = false; b.textContent = cu; err.textContent = e.message; });
  };
  if (thongBao) $('.err', $('#fMk')).textContent = thongBao;
  DL.nutSinhTrac($('#fMk .btn'), { app: 'nv', vao: vao, loi: function (m) { $('.err', $('#fMk')).textContent = m; } });

  $('#fMk').onsubmit = function (e) {
    e.preventDefault(); var f = this;
    gui(f, 'dangNhap', { sdt: f.username.value.trim(), mk: f.password.value }, vao);
  };
  $('#fKh').onsubmit = function (e) {
    e.preventDefault(); var f = this, err = $('.err', f);
    if (!/^\d{6}$/.test(f.ma.value.trim())) { err.textContent = 'Mã kích hoạt gồm 6 số.'; return; }
    if (f.password.value.length < 6) { err.textContent = 'Mật khẩu cần ít nhất 6 ký tự.'; return; }
    if (f.password.value !== f.mk2.value) { err.textContent = 'Hai lần nhập mật khẩu chưa giống nhau.'; return; }
    gui(f, 'kichHoat', { sdt: f.username.value.trim(), ma: f.ma.value.trim(), mk: f.password.value }, vao);
  };
  $('#fEmail').onsubmit = function (e) {
    e.preventDefault(); var f = this, em = f.email.value.trim().toLowerCase();
    gui(f, 'guiMa', { email: em }, function () { localStorage.setItem('dl_nv_email', em); hien('fMa'); $('#fMa').ma.focus(); toast('Đã gửi mã tới ' + em + '. Xem cả mục Spam.'); });
  };
  $('#fMa').onsubmit = function (e) {
    e.preventDefault(); var f = this;
    gui(f, 'xacNhan', { email: localStorage.getItem('dl_nv_email'), ma: f.ma.value.trim() }, vao);
  };
}

function moDoiMk(nhac) { DLDoiMatKhau({ nhac: nhac, gui: function (cu, moi) { return api('doiMk', { mkCu: cu, mkMoi: moi }); } }); }

function dangXuat(hetPhien, loiNhan) {
  if (!hetPhien && S.phien) api('dangXuat');
  if (loiNhan && S.phien) api('dangXuat').catch(function () {});
  DL.ngungTuDangXuat(); DL.anMenuDuoi();
  S.phien = null; S.d = null; DL.phien.xoa(KHOA);
  dongSheet(); manDangNhap(loiNhan || (hetPhien ? 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.' : ''));
}

// ------------------------------------------------------------ trang chính
function taiDuLieu(imLang) {
  if (!imLang) app.innerHTML = '<div class="loading">Đang tải dữ liệu…</div>';
  return api('duLieu').then(function (r) {
    if (!r.ok) { app.innerHTML = '<div class="loading">' + esc(r.thongBao) + '<br><br><button class="btn" onclick="taiDuLieu()">Thử lại</button></div>'; return; }
    S.d = r; S.canMap = {}; r.can.forEach(function (c) { S.canMap[c.ma_can] = c; });
    if (!html.classList.contains('nhung')) DL.tuDangXuat({ app: 'nv', phien: function () { return S.phien; }, het: function () { dangXuat(true, 'Đã tự đăng xuất vì lâu không dùng. Vui lòng đăng nhập lại.'); } });
    veTrangChinh();
  }).catch(function (e) { toast(e.message, true); });
}

function tenCan(ma) { var c = S.canMap[ma]; return c ? ma + ' · ' + c.du_an : ma; }

function veTrangChinh() {
  var d = S.d;
  $('#btnLamMoi').hidden = false;
  var gio = new Date().getHours();
  var chao = gio < 11 ? 'Chào buổi sáng' : gio < 14 ? 'Chào buổi trưa' : gio < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';

  var suCo = d.su_co.map(function (s) {
    var h = gioTu(s.thoi_gian_bao), lop = '', tag = '<span class="tag">' + esc(s.trang_thai) + '</span>';
    if (s.trang_thai === 'Mới' && h > 2) { lop = 'bad'; tag = '<span class="tag bad">Quá 2h chưa phản hồi</span>'; }
    else if (h > 48) { lop = 'bad'; tag = '<span class="tag bad">Quá 48h</span>'; }
    else if (s.trang_thai === 'Mới') { lop = 'warn'; tag = '<span class="tag warn">Mới · còn ' + khoangGio(2 - h) + '</span>'; }
    return { lop: lop, html: '<button class="card ' + lop + '" data-sc="' + esc(s.ma_sc) + '"><div class="l1"><span>' + esc(tenCan(s.ma_can)) + '</span>' + tag +
      '</div><div class="l2">' + (s.muc_do === 'Khẩn cấp' ? '🚨 ' : '') + esc(s.mo_ta) + ' · ' + khoangGio(h) + ' trước</div></button>' };
  }).sort(function (a, b) { return (b.lop === 'bad') - (a.lop === 'bad'); });

  var laToi = function (x) { return !x || x === d.toi.ten || x === d.toi.email; };
  var viec = d.viec.slice().sort(function (a, b) {
    return (laToi(b.nguoi_lam) - laToi(a.nguoi_lam)) || String(a.ngay).localeCompare(String(b.ngay));
  }).map(function (v) {
    var tre = v.ngay && v.ngay.slice(0, 10) < homNay();
    return '<button class="card' + (tre ? ' warn' : '') + '" data-cv="' + esc(v.ma_cv) + '"><div class="l1"><span>' + esc(v.loai) + ' · ' + esc(v.ma_can) +
      '</span><span class="tag' + (v.trang_thai === 'Đang làm' ? ' ok' : '') + '">' + esc(v.trang_thai) + '</span></div><div class="l2">' +
      esc(ngayVN(v.ngay)) + (!laToi(v.nguoi_lam) ? ' · ' + esc(String(v.nguoi_lam).split('@')[0]) : ' · việc của bạn') +
      (v.mo_ta ? ' · ' + esc(v.mo_ta) : '') + '</div></button>';
  });

  var khaiBao = d.khai_bao.map(function (k) {
    return '<button class="card bad" data-kb="' + esc(k.ma_khach) + '"><div class="l1"><span>' + esc(k.ho_ten) + '</span><span class="tag bad">Chưa khai báo</span></div>' +
      '<div class="l2">' + esc(k.quoc_tich) + ' · ' + esc(tenCan(k.ma_can)) + '</div></button>';
  });

  var deXuat = d.de_xuat.filter(function (x) { return x.trang_thai !== 'Đã hoàn thành' && x.trang_thai !== 'Từ chối'; }).map(function (x) {
    var lop = x.trang_thai === 'Chờ duyệt' ? 'warn' : 'ok';
    return '<button class="card" data-yc="' + esc(x.ma_yc) + '"><div class="l1"><span>' + esc(x.ma_can) + ' · ' + tien(x.so_tien_de_xuat) + '</span><span class="tag ' + lop + '">' +
      esc(x.trang_thai === 'Tự duyệt (dưới ngưỡng)' ? 'Tự duyệt' : x.trang_thai) + '</span></div><div class="l2">' + esc(x.noi_dung.replace(/ \(đề xuất: .*\)$/, '')) + '</div></button>';
  });

  var quaHan = d.can.filter(function (c) { return c.qua_han_kiem_tra; }).map(function (c) {
    return '<button class="card" data-kt="' + esc(c.ma_can) + '"><div class="l1"><span>' + esc(tenCan(c.ma_can)) + '</span><span class="tag warn">Quá 3 tháng</span></div>' +
      '<div class="l2">Kiểm tra gần nhất: ' + (c.kiem_tra_cuoi ? esc(ngayVN(c.kiem_tra_cuoi)) : 'chưa có') + ' · bấm để tạo việc kiểm tra</div></button>';
  });

  var thuChi = d.thu_chi.slice(0, 8).map(function (t) {
    return '<div class="card" style="cursor:default"><div class="l1"><span>' + esc(t.ma_can) + ' · ' + esc(t.loai) + '</span><span>' +
      (t.loai === 'Chi hộ' ? '−' : '+') + tien(t.so_tien) + '</span></div><div class="l2">' + esc(ngayVN(t.ngay)) + ' · ' + esc(t.noi_dung) + '</div></div>';
  });

  function sec(tieuDe, list, rong) {
    if (!list.length && !rong) return '';
    return '<section class="sec"><h3>' + tieuDe + (list.length ? '<em>' + list.length + '</em>' : '') + '</h3>' +
      (list.length ? list.join('') : '<div class="empty">' + rong + '</div>') + '</section>';
  }

  var nhung = html.classList.contains('nhung'), tab = nhung ? 'tatca' : (S.tab || 'nay');
  var dau = '<h1>' + chao + ', ' + esc(d.toi.ten.split(' ').pop()) + '</h1><p class="sub">Hôm nay bạn cần làm gì?</p>' +
    '<div class="actions">' +
    '<button class="act red" data-mo="suCo"><span class="em">🚨</span><b>Báo sự cố</b><span>Hư hỏng, khách báo</span></button>' +
    '<button class="act" data-mo="thuChi"><span class="em">🧾</span><b>Ghi thu / chi</b><span>Tiền thuê, chi hộ</span></button>' +
    '<button class="act" data-mo="deXuat"><span class="em">💰</span><b>Đề xuất chi</b><span>Từ ' + tien(d.nguong_duyet).replace(' đ', '') + ' cần chủ duyệt</span></button>' +
    '<button class="act" data-mo="viec"><span class="em">🧹</span><b>Tạo việc</b><span>Dọn, sửa, kiểm tra</span></button>' +
    '</div>';
  var ttSuCo = sec('Sự cố đang mở', suCo.map(function (x) { return x.html; }), 'Không có sự cố nào. 👍');
  var trang = {
    tatca: dau + sec('Khai báo tạm trú (12 giờ)', khaiBao) + ttSuCo + sec('Việc chưa xong', viec, 'Không còn việc nào.') +
      sec('Đề xuất chi', deXuat) + sec('Căn quá hạn kiểm tra', quaHan) + sec('Thu chi gần đây', thuChi),
    nay: dau + sec('Khai báo tạm trú (12 giờ)', khaiBao) + ttSuCo,
    suco: '<h1>Sự cố</h1>' + '<button class="btn" data-mo="suCo" style="margin:0 0 16px">🚨 Báo sự cố mới</button>' + ttSuCo,
    viec: '<h1>Công việc</h1>' + '<button class="btn" data-mo="viec" style="margin:0 0 16px">🧹 Tạo việc mới</button>' +
      sec('Việc chưa xong', viec, 'Không còn việc nào.') + sec('Căn quá hạn kiểm tra', quaHan) + sec('Khai báo tạm trú (12 giờ)', khaiBao),
    tien: '<h1>Thu chi</h1><div class="actions">' +
      '<button class="act" data-mo="thuChi"><span class="em">🧾</span><b>Ghi thu / chi</b><span>Tiền thuê, chi hộ</span></button>' +
      '<button class="act" data-mo="deXuat"><span class="em">💰</span><b>Đề xuất chi</b><span>Từ ' + tien(d.nguong_duyet).replace(' đ', '') + ' cần chủ duyệt</span></button></div>' +
      sec('Đề xuất chi', deXuat, 'Không có đề xuất nào đang chờ.') + sec('Thu chi gần đây', thuChi, 'Chưa có thu chi.'),
    caidat: '<h1>Cài đặt</h1><p class="sub">' + esc(d.toi.ten || d.toi.email) + ' · giao diện, cỡ chữ, Face ID / vân tay và mật khẩu.</p><div id="cdThan"></div>'
  };
  app.innerHTML = trang[tab];
  if (!nhung) DL.menuDuoi([['nay', '🏠', 'Hôm nay', khaiBao.length || ''], ['suco', '🚨', 'Sự cố', suCo.length || ''], ['viec', '🧹', 'Công việc', viec.length || ''],
    ['tien', '💰', 'Thu chi'], ['caidat', '⚙️', 'Cài đặt']], tab, function (t) { S.tab = t; veTrangChinh(); });
  if (tab === 'caidat') DL.veCaiDat($('#cdThan'), { app: 'nv', phien: S.phien, doiMk: function () { moDoiMk(false); }, dangXuat: function () { if (confirm('Đăng xuất khỏi app?')) dangXuat(); } });

  app.querySelectorAll('[data-mo]').forEach(function (b) { b.onclick = function () { FORM[b.dataset.mo](); }; });
  app.querySelectorAll('[data-sc]').forEach(function (b) { b.onclick = function () { FORM.xuLySuCo(b.dataset.sc); }; });
  app.querySelectorAll('[data-cv]').forEach(function (b) { b.onclick = function () { FORM.xuLyViec(b.dataset.cv); }; });
  app.querySelectorAll('[data-kb]').forEach(function (b) { b.onclick = function () { FORM.khaiBao(b.dataset.kb); }; });
  app.querySelectorAll('[data-yc]').forEach(function (b) { b.onclick = function () { FORM.xemDeXuat(b.dataset.yc); }; });
  app.querySelectorAll('[data-kt]').forEach(function (b) { b.onclick = function () { FORM.viec({ ma_can: b.dataset.kt, loai: 'Kiểm tra định kỳ' }); }; });
}

// ------------------------------------------------------------ các ô nhập
var F = {
  can: function (chon) {
    return '<label class="f"><span>Căn hộ <i>*</i></span><select name="ma_can" required><option value="">— Chọn căn —</option>' +
      S.d.can.map(function (c) {
        return '<option value="' + esc(c.ma_can) + '"' + (c.ma_can === chon ? ' selected' : '') + '>' + esc(c.ma_can + ' · ' + c.du_an + (c.toa ? ' · ' + c.toa + '-' + c.tang : '')) + '</option>';
      }).join('') + '</select></label>';
  },
  nguoi: function (chon) {
    var ds = (S.d.nhan_vien || []).slice(), toi = S.d.toi.ten;
    chon = chon || toi;
    return '<label class="f"><span>Giao cho</span><select name="nguoi_lam">' + ds.map(function (t) {
      return '<option value="' + esc(t) + '"' + (t === chon ? ' selected' : '') + '>' + esc(t) + (t === toi ? ' (bạn)' : '') + '</option>';
    }).join('') + '</select></label>';
  },
  seg: function (ten, nhan, ds, chon) {
    return '<div class="f"><span>' + nhan + ' <i>*</i></span><div class="seg">' + ds.map(function (x) {
      return '<label><input type="radio" name="' + ten + '" value="' + esc(x) + '"' + (x === chon ? ' checked' : '') + '><span>' + esc(x) + '</span></label>';
    }).join('') + '</div></div>';
  },
  tien: function (ten, nhan, batBuoc, goiY) {
    return '<label class="f" data-f="' + ten + '"><span>' + nhan + (batBuoc ? ' <i>*</i>' : '') + '</span><div class="money"><input type="text" inputmode="numeric" name="' + ten +
      '" placeholder="0" autocomplete="off"></div>' + (goiY ? '<small>' + goiY + '</small>' : '') + '</label>';
  },
  chu: function (ten, nhan, batBuoc, goiY, dai) {
    return '<label class="f"><span>' + nhan + (batBuoc ? ' <i>*</i>' : '') + '</span>' +
      (dai ? '<textarea name="' + ten + '" placeholder="' + esc(goiY || '') + '"></textarea>' : '<input type="text" name="' + ten + '" placeholder="' + esc(goiY || '') + '">') + '</label>';
  },
  ngay: function (ten, nhan, gt, loai) {
    return '<label class="f"><span>' + nhan + '</span><input type="' + (loai || 'date') + '" name="' + ten + '" value="' + gt + '"></label>';
  },
  anh: function (ten, nhan, batBuoc, goiY) {
    return '<div class="f" data-f="' + ten + '"><span>' + nhan + (batBuoc ? ' <i>*</i>' : '') + '</span><label class="photo"><input type="file" accept="image/*" name="' + ten + '">' +
      '<div class="ph">📷</div><div class="t">' + (goiY || 'Bấm để chụp hoặc chọn ảnh') + '</div></label></div>';
  }
};

function moSheet(tieuDe, html, guiDi, nutGui) {
  $('#sheetTitle').textContent = tieuDe;
  var f = $('#sheetForm');
  f.innerHTML = html + (guiDi ? '<p class="err"></p><button class="btn" type="submit">' + (nutGui || 'Lưu') + '</button>' : '');
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden';
  f.scrollTop = 0; $('.sheet-card').scrollTop = 0;
  S.anh = {};
  f.querySelectorAll('.money input').forEach(function (i) {
    i.addEventListener('input', function () { i.dispatchEvent(new Event('doi')); });
  });
  f.querySelectorAll('.photo input').forEach(function (i) {
    i.onchange = function () {
      var file = i.files[0], box = i.parentNode; if (!file) return;
      $('.t', box).textContent = 'Đang xử lý ảnh…';
      nenAnh(file).then(function (a) {
        S.anh[i.name] = a; box.classList.add('has');
        $('.ph', box).style.backgroundImage = 'url(' + a.url + ')'; $('.ph', box).textContent = '';
        $('.t', box).textContent = '✓ Đã có ảnh · bấm để chụp lại';
      }).catch(function () { $('.t', box).textContent = 'Không đọc được ảnh, thử lại'; });
    };
  });
  f.onsubmit = function (e) {
    e.preventDefault(); if (!guiDi) return;
    var b = $('button[type=submit]', f), err = $('.err', f);
    err.textContent = '';
    var du = {}; new FormData(f).forEach(function (v, k) { if (typeof v === 'string') du[k] = v.trim(); });
    Object.keys(S.anh).forEach(function (k) { du[k] = { mime: S.anh[k].mime, data: S.anh[k].data }; });
    var loi = guiDi.kiemTra ? guiDi.kiemTra(du) : '';
    if (loi) { err.textContent = loi; return; }
    b.disabled = true; var cu = b.textContent; b.textContent = 'Đang lưu…';
    api(guiDi.hanhDong, { d: du }).then(function (r) {
      b.disabled = false; b.textContent = cu;
      if (!r.ok) { err.textContent = r.thongBao; return; }
      dongSheet(); toast(guiDi.xong ? guiDi.xong(r) : 'Đã lưu ✓'); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; b.textContent = cu; err.textContent = e2.message; });
  };
}

function dongSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
$('#btnDong').onclick = dongSheet;
$('#sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') dongSheet(); });
$('#btnLamMoi').onclick = function () { taiDuLieu(); };

/** Thu nhỏ ảnh ở điện thoại (cạnh dài 1600px, JPEG) để gửi nhanh. */
function nenAnh(file) {
  return new Promise(function (ok, loi) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      var du = c.toDataURL('image/jpeg', 0.8); URL.revokeObjectURL(url);
      ok({ mime: 'image/jpeg', data: du.split(',')[1], url: du });
    };
    img.onerror = loi; img.src = url;
  });
}

function canCo(du, ten, thongBao) { return du[ten] ? '' : thongBao; }

// ------------------------------------------------------------ các biểu mẫu
var FORM = {
  suCo: function () {
    moSheet('Báo sự cố',
      F.can() + F.seg('muc_do', 'Mức độ', ['Khẩn cấp', 'Thường', 'Nhẹ'], 'Thường') +
      F.chu('mo_ta', 'Sự cố gì?', true, 'Ví dụ: Máy lạnh phòng ngủ không mát', true) +
      F.chu('nguoi_bao', 'Ai báo?', false, 'Ví dụ: Khách KT01 qua Zalo (để trống = bạn)') +
      F.anh('anh', 'Ảnh hiện trạng', false) +
      '<div class="info">Cam kết: phản hồi khách trong <b>2 giờ</b>, xử lý hư hỏng thường trong 48 giờ.</div>',
      { hanhDong: 'baoSuCo', kiemTra: function (d) { return canCo(d, 'ma_can', 'Chọn căn hộ.') || canCo(d, 'mo_ta', 'Mô tả sự cố.'); }, xong: function () { return 'Đã ghi sự cố ✓ Nhớ phản hồi khách trong 2 giờ.'; } },
      'Gửi báo sự cố');
  },

  thuChi: function () {
    moSheet('Ghi thu / chi',
      F.can() + F.seg('loai', 'Loại', ['Thu tiền thuê', 'Chi hộ'], 'Chi hộ') +
      F.tien('so_tien', 'Số tiền', true) +
      F.chu('noi_dung', 'Nội dung', true, 'Ví dụ: Thay bóng đèn bếp') +
      F.ngay('ngay', 'Ngày', homNay()) +
      F.anh('anh', 'Ảnh hóa đơn / chứng từ', false, 'Chi hộ bắt buộc có ảnh') +
      '<div class="note" id="nhacChi">Không nhận tiền mặt. Khoản chi từ ' + tien(S.d.nguong_duyet) + ' phải tạo <b>Đề xuất chi</b> để chủ duyệt trước.</div>',
      { hanhDong: 'ghiThuChi', kiemTra: function (d) {
        return canCo(d, 'ma_can', 'Chọn căn hộ.') || canCo(d, 'loai', 'Chọn loại.') || (soTu(d.so_tien) > 0 ? '' : 'Nhập số tiền.') ||
          canCo(d, 'noi_dung', 'Nhập nội dung.') || (d.loai === 'Chi hộ' && !d.anh ? 'Chi hộ phải chụp ảnh hóa đơn / chứng từ.' : '');
      } });
    var f = $('#sheetForm');
    var capNhat = function () {
      var chi = f.loai.value === 'Chi hộ';
      $('[data-f=anh] > span', f).innerHTML = 'Ảnh hóa đơn / chứng từ' + (chi ? ' <i>*</i>' : '');
      $('#nhacChi').classList.toggle('hidden', !chi);
    };
    f.querySelectorAll('[name=loai]').forEach(function (r) { r.onchange = capNhat; }); capNhat();
  },

  deXuat: function () {
    var ng = S.d.nguong_duyet;
    moSheet('Đề xuất chi',
      F.can() + F.chu('noi_dung', 'Cần chi cho việc gì?', true, 'Ví dụ: Thay máy giặt hỏng bo mạch', true) +
      F.tien('so_tien_de_xuat', 'Số tiền đề xuất', true) +
      '<div class="note" id="nhacDuyet"></div>' +
      F.tien('bao_gia_1', 'Báo giá 1', false) + F.anh('anh_bao_gia_1', 'Ảnh báo giá 1', false) +
      '<div id="khoiBg2">' + F.tien('bao_gia_2', 'Báo giá 2', false) + F.anh('anh_bao_gia_2', 'Ảnh báo giá 2', false) + '</div>' +
      F.anh('anh_hien_trang', 'Ảnh hiện trạng', false),
      { hanhDong: 'deXuatChi', kiemTra: function (d) {
        var st = soTu(d.so_tien_de_xuat);
        var l = canCo(d, 'ma_can', 'Chọn căn hộ.') || canCo(d, 'noi_dung', 'Nhập nội dung.') || (st > 0 ? '' : 'Nhập số tiền đề xuất.');
        if (!l && st >= ng && !(soTu(d.bao_gia_1) && soTu(d.bao_gia_2) && d.anh_bao_gia_1 && d.anh_bao_gia_2)) l = 'Từ ' + tien(ng) + ' cần đủ 2 báo giá, mỗi báo giá có ảnh.';
        return l;
      }, xong: function (r) { return r.choDuyet ? 'Đã gửi chủ duyệt ✓ Chờ chủ bấm duyệt trên cổng.' : 'Đã ghi ✓ Dưới ngưỡng: làm ngay, báo chủ sau.'; } },
      'Gửi đề xuất');
    var f = $('#sheetForm');
    var capNhat = function () {
      var can = soTu(f.so_tien_de_xuat.value) >= ng, sao = can ? ' <i>*</i>' : '';
      var n = $('#nhacDuyet');
      n.className = 'note' + (can ? '' : ' ok');
      n.innerHTML = can ? 'Từ ' + tien(ng) + ': <b>chủ phải duyệt trước khi làm</b>. Cần 2 báo giá có ảnh.' : 'Dưới ' + tien(ng) + ': được làm ngay, báo chủ sau.';
      ['bao_gia_1', 'anh_bao_gia_1', 'bao_gia_2', 'anh_bao_gia_2'].forEach(function (k) {
        var s = $('[data-f=' + k + '] > span', f); s.innerHTML = s.textContent.replace(' *', '') + sao;
      });
    };
    f.so_tien_de_xuat.addEventListener('doi', capNhat); capNhat();
  },

  viec: function (mac) {
    mac = mac || {};
    moSheet('Tạo việc',
      F.can(mac.ma_can) + F.seg('loai', 'Loại việc', ['Dọn', 'Sửa', 'Kiểm tra định kỳ', 'Bàn giao', 'Trả phòng'], mac.loai || 'Dọn') +
      F.ngay('ngay', 'Ngày làm', homNay()) +
      F.nguoi(mac.nguoi_lam) +
      F.chu('mo_ta', 'Ghi chú', false, 'Ví dụ: Dọn trước khi khách mới vào 14h', true) +
      F.anh('anh_truoc', 'Ảnh trước khi làm', false),
      { hanhDong: 'taoViec', kiemTra: function (d) { return canCo(d, 'ma_can', 'Chọn căn hộ.') || canCo(d, 'loai', 'Chọn loại việc.'); }, xong: function () { return 'Đã tạo việc ✓'; } },
      'Tạo việc');
  },

  xuLyViec: function (ma) {
    var v = S.d.viec.filter(function (x) { return x.ma_cv === ma; })[0]; if (!v) return;
    var kiemTra = v.loai === 'Kiểm tra định kỳ';
    moSheet(v.loai + ' · ' + v.ma_can,
      '<div class="info"><b>' + esc(tenCan(v.ma_can)) + '</b>Ngày ' + esc(ngayVN(v.ngay)) + ' · ' + esc(v.nguoi_lam || '') + (v.mo_ta ? '<br>' + esc(v.mo_ta) : '') + '</div>' +
      F.seg('trang_thai', 'Cập nhật', ['Đang làm', 'Hoàn thành'], v.trang_thai === 'Đang làm' ? 'Hoàn thành' : 'Đang làm') +
      (v.link_anh_truoc ? '' : F.anh('anh_truoc', 'Ảnh trước khi làm', false)) +
      F.anh('anh_sau', 'Ảnh sau khi làm', false, 'Bắt buộc khi Hoàn thành') +
      (kiemTra ? F.anh('anh_checklist', 'Ảnh checklist kiểm tra', false, 'Bắt buộc khi Hoàn thành') : ''),
      { hanhDong: 'capNhatViec', kiemTra: function (d) {
        d.ma_cv = ma;
        if (d.trang_thai === 'Hoàn thành' && !d.anh_sau) return 'Hoàn thành phải chụp ảnh sau khi làm.';
        if (d.trang_thai === 'Hoàn thành' && kiemTra && !d.anh_checklist) return 'Kiểm tra định kỳ phải chụp checklist.';
        return '';
      }, xong: function () { return 'Đã cập nhật ✓'; } });
  },

  xuLySuCo: function (ma) {
    var s = S.d.su_co.filter(function (x) { return x.ma_sc === ma; })[0]; if (!s) return;
    var h = gioTu(s.thoi_gian_bao);
    moSheet('Sự cố · ' + s.ma_can,
      '<div class="info"><b>' + esc(tenCan(s.ma_can)) + '</b>' + esc(s.mo_ta) + '<br>Mức độ: ' + esc(s.muc_do) + ' · báo lúc ' + esc(ngayVN(s.thoi_gian_bao)) +
      ' (' + khoangGio(h) + ' trước) · ' + esc(s.nguoi_bao) + '</div>' +
      F.seg('trang_thai', 'Trạng thái mới', ['Đang xử lý', 'Chờ chủ duyệt', 'Đã xử lý'], s.trang_thai === 'Mới' ? 'Đang xử lý' : 'Đã xử lý') +
      '<div id="khoiChiPhi">' + F.tien('chi_phi', 'Chi phí (nếu có)', false, 'Nhớ ghi khoản chi hộ ở mục Ghi thu / chi kèm hóa đơn') + '</div>' +
      '<div class="note ok">Lần cập nhật đầu tiên sẽ ghi giờ phản hồi khách.</div>',
      { hanhDong: 'capNhatSuCo', kiemTra: function (d) { d.ma_sc = ma; return ''; } });
    var f = $('#sheetForm');
    var cn = function () { $('#khoiChiPhi').classList.toggle('hidden', f.trang_thai.value !== 'Đã xử lý'); };
    f.querySelectorAll('[name=trang_thai]').forEach(function (r) { r.onchange = cn; }); cn();
  },

  khaiBao: function (ma) {
    var k = S.d.khai_bao.filter(function (x) { return x.ma_khach === ma; })[0]; if (!k) return;
    moSheet('Khai báo tạm trú',
      '<div class="info"><b>' + esc(k.ho_ten) + '</b>' + esc(k.quoc_tich) + ' · ' + esc(tenCan(k.ma_can)) + '</div>' +
      '<div class="note">Khách nước ngoài phải khai báo trong <b>12 giờ</b> kể từ khi nhận phòng.</div>' +
      F.ngay('thoi_gian', 'Đã khai báo lúc', bayGioLocal(), 'datetime-local') +
      F.anh('anh', 'Ảnh bằng chứng đã khai báo', true, 'Chụp màn hình xác nhận / biên nhận'),
      { hanhDong: 'khaiBao', kiemTra: function (d) { d.ma_khach = ma; return d.anh ? '' : 'Chụp ảnh bằng chứng đã khai báo.'; }, xong: function () { return 'Đã lưu khai báo ✓'; } },
      'Lưu khai báo');
  },

  xemDeXuat: function (ma) {
    var x = S.d.de_xuat.filter(function (y) { return y.ma_yc === ma; })[0]; if (!x) return;
    var lamDuoc = x.trang_thai === 'Đã duyệt' || x.trang_thai === 'Tự duyệt (dưới ngưỡng)';
    moSheet('Đề xuất · ' + x.ma_can,
      '<div class="info"><b>' + tien(x.so_tien_de_xuat) + '</b>' + esc(x.noi_dung) + '<br>Tạo ' + esc(ngayVN(x.ngay_tao)) + ' · <b style="display:inline">' + esc(x.trang_thai) + '</b>' +
      (x.nguoi_duyet ? '<br>Người duyệt: ' + esc(x.nguoi_duyet) : '') + (x.ghi_chu_chu ? '<br>Chủ ghi chú: ' + esc(x.ghi_chu_chu) : '') + '</div>' +
      (lamDuoc ? '<div class="note ok">Đã được phép làm. Làm xong, bấm nút dưới và nhớ ghi khoản <b>Chi hộ</b> kèm hóa đơn.</div>'
        : '<div class="note">Đang chờ chủ duyệt trên Cổng Chủ nhà. Chưa được làm.</div>'),
      lamDuoc ? { hanhDong: 'xongDeXuat', kiemTra: function (d) { d.ma_yc = ma; return ''; }, xong: function () { return 'Đã đánh dấu hoàn thành ✓'; } } : null,
      'Đã làm xong');
  }
};

// ------------------------------------------------------------ khởi động
if (S.phien) taiDuLieu(); else manDangNhap();
