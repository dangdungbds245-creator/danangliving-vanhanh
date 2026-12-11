/* DanangLiving – App Quản lý
 * Trang tĩnh; dữ liệu đọc/ghi qua API Apps Script (cong-chu-nha/QuanLy.gs). Chỉ vai_tro = "Quản lý".
 */
var API = 'https://danangliving-api.danangliving-vanhanh.workers.dev';
var KHOA = 'dl_ql_phien';
var S = { phien: DL.phien.lay(KHOA), d: null, tab: 'tong', nhom: 'chu', thang: null };
var $ = function (s, el) { return (el || document).querySelector(s); };
var app = $('#app');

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
function ngay(s) { if (!s) return ''; var p = String(s).split(' '), d = p[0].split('-'); return d.length < 3 ? s : d[2] + '/' + d[1] + '/' + d[0] + (p[1] ? ' ' + p[1] : ''); }
function thangVN(t) { var p = String(t).split('-'); return p[1] + '/' + p[0]; }
function homNay() { var d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); }
function gioTu(s) { return s ? (Date.now() - new Date(String(s).replace(' ', 'T') + (String(s).length > 10 ? ':00' : 'T00:00:00') + '+07:00').getTime()) / 36e5 : 0; }
function toast(msg, bad) {
  var t = $('#toast'); t.textContent = msg; t.className = 'toast' + (bad ? ' bad' : ''); t.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(function () { t.hidden = true; }, bad ? 5000 : 2800);
}
function chep(v) {
  (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast('Đã chép'); }).catch(function () { prompt('Chép nội dung:', v); });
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
function link(u) { return /^https:\/\//.test(String(u || '')) ? esc(u) : '#'; }
function tim(bang, k, v) { return (S.d[bang] || []).filter(function (x) { return String(x[k]) === String(v); })[0]; }
function tenChu(ma) { var c = tim('chu_nha', 'ma_chu', ma); return c ? c.ho_ten : ma; }
function tenKhach(ma) { var c = tim('khach_thue', 'ma_khach', ma); return c ? c.ho_ten : ma; }
function hdHieuLuc(maCan) { return S.d.hop_dong_thue.filter(function (h) { return h.ma_can === maCan && h.trang_thai === 'Đang hiệu lực'; })[0]; }
function daThu(maCan, thang) {
  return S.d.thu_chi.filter(function (t) { return t.ma_can === maCan && t.thang === thang && t.loai === 'Thu tiền thuê'; })
    .reduce(function (s, t) { return s + Number(t.so_tien || 0); }, 0);
}
function tag(t) {
  var c = { 'Có khách': 'ok', 'Trống': 'warn', 'Đang sửa': 'warn', 'Đang hiệu lực': 'ok', 'Đã kết thúc': '', 'Có': 'ok', 'Không': 'bad', 'Chờ duyệt': 'warn', 'Đã duyệt': 'ok', 'Từ chối': 'bad', 'Mới': 'bad', 'Đang xử lý': 'warn' }[t];
  return '<span class="tag ' + (c || '') + '">' + esc(t) + '</span>';
}

// ------------------------------------------------------------ đăng nhập (tài khoản nhân viên có vai trò Quản lý)
function manDangNhap(thongBao) {
  $('#btnLamMoi').hidden = true; $('#tabs').hidden = true;
  app.innerHTML = '<div class="login" style="max-width:420px;margin:24px auto">' +
    '<form id="fMk" autocomplete="on"><h1>Đăng nhập</h1><p class="sub">Dành cho quản lý DanangLiving.</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mật khẩu</span><input type="password" name="password" autocomplete="current-password" required></label>' +
    '<button class="btn">Đăng nhập</button><p class="err"></p>' +
    '<p class="sub quen">Quên mật khẩu? Đăng nhập bằng mã email bên dưới rồi đổi mật khẩu.</p>' +
    '<div class="foot" style="margin:14px 0 0"><button type="button" class="link" data-buoc="fEmail">Đăng nhập bằng mã gửi về email</button></div></form>' +
    '<form id="fEmail" class="hidden"><h1>Đăng nhập bằng email</h1><p class="sub">Dùng email của anh trong danh sách nhân viên (vai trò Quản lý).</p>' +
    '<label class="f"><span>Email</span><input type="email" name="email" autocomplete="email" required></label>' +
    '<button class="btn">Gửi mã</button><p class="err"></p><button type="button" class="btn ghost" data-buoc="fMk">‹ Quay lại</button></form>' +
    '<form id="fMa" class="hidden"><h1>Nhập mã</h1><label class="f"><span>Mã 6 số trong email</span><input type="tel" name="ma" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
    '<button class="btn">Đăng nhập</button><p class="err"></p><button type="button" class="btn ghost" data-buoc="fEmail">‹ Đổi email</button></form>' +
    '<form id="fKh" class="hidden" autocomplete="on"><h1>Đặt mật khẩu</h1><p class="sub">Nhập mã kích hoạt 6 số (menu DanangLiving → Tạo mã kích hoạt trong Google Sheet).</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mã kích hoạt</span><input type="tel" name="ma" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
    '<label class="f"><span>Mật khẩu mới (ít nhất 6 ký tự)</span><input type="password" name="password" autocomplete="new-password" required></label>' +
    '<label class="f"><span>Nhập lại mật khẩu mới</span><input type="password" name="mk2" autocomplete="new-password" required></label>' +
    '<button class="btn">Đặt mật khẩu và đăng nhập</button><p class="err"></p>' +
    '<button type="button" class="btn ghost" data-buoc="fMk">‹ Quay lại</button></form></div>';
  var hien = function (id) { ['fMk', 'fKh', 'fEmail', 'fMa'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); };
  app.querySelectorAll('[data-buoc]').forEach(function (b) { b.onclick = function () { $('#fKh').username.value = $('#fMk').username.value; hien(b.dataset.buoc); }; });
  var vao = function (r) {
    S.phien = r.phien; DL.phien.luu(KHOA, r.phien); DL.phien.luu('dl_nv_phien', r.phien); taiDuLieu();
    if (r.nenDoiMk) setTimeout(function () { moDoiMk(true); }, 900);
  };
  var gui = function (f, hanhDong, du, sauOk) {
    var b = $('button', f), err = $('.err', f), cu = b.textContent;
    b.disabled = true; b.textContent = 'Đang xử lý…'; err.textContent = '';
    api(hanhDong, du).then(function (r) {
      b.disabled = false; b.textContent = cu;
      if (!r.ok) { err.textContent = r.thongBao; return; }
      if (sauOk) return sauOk(r);
      vao(r);
    }).catch(function (e) { b.disabled = false; b.textContent = cu; err.textContent = e.message; });
  };
  $('#fEmail').onsubmit = function (e) {
    e.preventDefault(); var f = this, em = f.email.value.trim().toLowerCase();
    gui(f, 'guiMa', { email: em }, function () { S.email = em; hien('fMa'); toast('Đã gửi mã tới ' + em + '. Xem cả mục Spam.'); });
  };
  $('#fMa').onsubmit = function (e) { e.preventDefault(); gui(this, 'xacNhan', { email: S.email, ma: this.ma.value.trim() }); };
  if (thongBao) $('.err', $('#fMk')).textContent = thongBao;
  DL.nutSinhTrac($('#fMk .btn'), { app: 'nv', vao: vao, loi: function (m) { $('.err', $('#fMk')).textContent = m; } });
  $('#fMk').onsubmit = function (e) { e.preventDefault(); gui(this, 'dangNhap', { sdt: this.username.value.trim(), mk: this.password.value }); };
  $('#fKh').onsubmit = function (e) {
    e.preventDefault(); var f = this, err = $('.err', f);
    if (!/^\d{6}$/.test(f.ma.value.trim())) { err.textContent = 'Mã kích hoạt gồm 6 số.'; return; }
    if (f.password.value.length < 6) { err.textContent = 'Mật khẩu cần ít nhất 6 ký tự.'; return; }
    if (f.password.value !== f.mk2.value) { err.textContent = 'Hai lần nhập mật khẩu chưa giống nhau.'; return; }
    gui(f, 'kichHoat', { sdt: f.username.value.trim(), ma: f.ma.value.trim(), mk: f.password.value });
  };
}
function moDoiMk(nhac) { DLDoiMatKhau({ nhac: nhac, gui: function (cu, moi) { return api('doiMk', { mkCu: cu, mkMoi: moi }); } }); }

function dangXuat(hetPhien, loiNhan) {
  if ((!hetPhien || loiNhan) && S.phien) api('dangXuat').catch(function () {});
  DL.ngungTuDangXuat();
  if (S.phien && DL.phien.lay('dl_nv_phien') === S.phien) DL.phien.xoa('dl_nv_phien');
  S.phien = null; S.d = null; DL.phien.xoa(KHOA); dongSheet();
  manDangNhap(loiNhan || (hetPhien ? 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.' : ''));
}

function taiDuLieu(im) {
  if (!im) app.innerHTML = '<div class="loading">Đang tải dữ liệu…</div>';
  api('qlDuLieu').then(function (r) {
    if (!r.ok) {
      if (/quyền quản lý/.test(r.thongBao)) { S.phien = null; DL.phien.xoa(KHOA); manDangNhap(r.thongBao); return; }
      app.innerHTML = '<p class="err">' + esc(r.thongBao) + '</p>'; return;
    }
    S.d = r; S.thang = S.thang || r.thang_nay; $('#btnLamMoi').hidden = false; $('#tabs').hidden = false; ve();
    DL.tuDangXuat({ app: 'nv', phien: function () { return S.phien; }, het: function () { dangXuat(true, 'Đã tự đăng xuất vì lâu không dùng. Vui lòng đăng nhập lại.'); } });
  }).catch(function (e) { toast(e.message, true); });
}
$('#btnLamMoi').onclick = function () { taiDuLieu(); };
document.querySelectorAll('#tabs button').forEach(function (b) {
  b.onclick = function () { S.tab = b.dataset.tab; ve(); window.scrollTo(0, 0); };
});
function ve() {
  document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === S.tab); });
  if (S.tab === 'vh') { DL.phien.luu('dl_nv_phien', S.phien); app.innerHTML = '<iframe class="vh" src="../nhan-vien/?nhung=1" title="Vận hành"></iframe>'; return; }
  app.innerHTML = ({ tong: veTong, can: veCan, nguoi: veNguoi, tien: S.tienXem === 'bc' ? veBaoCao : veTien, khac: veKhac })[S.tab]();
  if (S.tab === 'tien') app.insertAdjacentHTML('afterbegin', '<div class="chips">' + [['thu', '💰 Tiền thuê & thu chi'], ['bc', '📄 Báo cáo tháng']].map(function (x) {
    return '<button data-tienxem="' + x[0] + '"' + ((S.tienXem || 'thu') === x[0] ? ' class="on"' : '') + '>' + x[1] + '</button>'; }).join('') + '</div>');
  ganSuKien();
}

// ------------------------------------------------------------ 1. TỔNG QUAN
function veTong() {
  var d = S.d, can = d.can_ho;
  var coKhach = can.filter(function (c) { return c.trang_thai === 'Có khách'; }).length;
  var hd = d.hop_dong_thue.filter(function (h) { return h.trang_thai === 'Đang hiệu lực'; });
  var chuaThu = hd.filter(function (h) { return daThu(h.ma_can, d.thang_nay) < Number(h.gia_thue || 0); });
  var choDuyet = d.duyet_chi.filter(function (x) { return x.trang_thai === 'Chờ duyệt'; });
  var h = '<div class="bar"><h1>Chào ' + esc(d.toi.ten) + '</h1></div>' +
    '<div class="stats">' +
    '<div class="stat"><small>Căn đang quản lý</small><b>' + can.length + '</b></div>' +
    '<div class="stat ok"><small>Có khách</small><b>' + coKhach + ' / ' + can.length + '</b></div>' +
    '<div class="stat' + (chuaThu.length ? ' bad' : ' ok') + '"><small>Chưa thu tiền thuê T' + thangVN(d.thang_nay) + '</small><b>' + chuaThu.length + ' căn</b></div>' +
    '<div class="stat' + (d.su_co.length ? ' bad' : '') + '"><small>Sự cố đang mở</small><b>' + d.su_co.length + '</b></div>' +
    '<div class="stat"><small>Chờ chủ duyệt</small><b>' + choDuyet.length + '</b></div></div>';
  h += '<section class="sec"><h3>Cần chú ý hôm nay</h3>' + (d.canh_bao.length ? d.canh_bao.map(function (g) {
    return '<div class="warnbox"><b>' + esc(g.t) + ' (' + g.d.length + ')</b><ul>' + g.d.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></div>';
  }).join('') : '<p class="empty">Không có gì cần nhắc. 👍</p>') + '</section>';
  h += '<section class="sec"><h3>Sự cố đang mở</h3>' + (d.su_co.length ? '<div class="grid">' + d.su_co.map(function (s) {
    return '<div class="card' + (gioTu(s.thoi_gian_bao) > 48 || (s.trang_thai === 'Mới' && gioTu(s.thoi_gian_bao) > 2) ? ' bad' : '') + '"><div class="l1"><span>' + esc(s.ma_can) + '</span>' + tag(s.trang_thai) + '</div>' +
      '<div class="l2">' + (s.muc_do === 'Khẩn cấp' ? '🚨 ' : '') + esc(s.mo_ta) + '</div><div class="l3">' + esc(ngay(s.thoi_gian_bao)) + ' · ' + esc(s.nguoi_bao) + '</div></div>';
  }).join('') + '</div>' : '<p class="empty">Không có.</p>') + '</section>';
  h += '<section class="sec"><h3>Việc chưa xong</h3>' + (d.cong_viec.length ? '<div class="grid">' + d.cong_viec.map(function (v) {
    return '<div class="card"><div class="l1"><span>' + esc(v.loai) + ' · ' + esc(v.ma_can) + '</span>' + tag(v.trang_thai) + '</div><div class="l2">' + esc(ngay(v.ngay)) + ' · ' + esc(v.nguoi_lam) + (v.mo_ta ? ' · ' + esc(v.mo_ta) : '') + '</div></div>';
  }).join('') + '</div>' : '<p class="empty">Không có.</p>') + '</section>';
  h += '<div class="foot"><button class="link" id="btnThoat">Đăng xuất</button></div>';
  return h;
}

// ------------------------------------------------------------ 2. CĂN HỘ + HỢP ĐỒNG
function veCan() {
  var d = S.d;
  var h = '<div class="bar"><h1>Căn hộ (' + d.can_ho.length + ')</h1><button class="btn sm" data-sua="can_ho">+ Thêm căn</button></div><div class="grid">';
  h += d.can_ho.map(function (c) {
    var hd = hdHieuLuc(c.ma_can), thu = hd ? daThu(c.ma_can, d.thang_nay) : 0;
    return '<div class="card"><div class="l1"><span>' + esc(c.ma_can) + '</span>' + tag(c.trang_thai) + '</div>' +
      '<div class="l2">' + esc(c.du_an) + (c.toa ? ' · ' + esc(c.toa) + '-' + esc(c.tang) : '') + (c.so_pn ? ' · ' + esc(c.so_pn) + 'PN' : '') + '</div>' +
      '<div class="l2">Chủ: ' + esc(tenChu(c.ma_chu)) + (hd ? '<br>Khách: ' + esc(tenKhach(hd.ma_khach)) + ' · ' + tien(hd.gia_thue) + ' · đến ' + ngay(hd.ngay_ket_thuc) : '') + '</div>' +
      '<div class="l3">' + (hd ? (thu >= hd.gia_thue ? tag('Đã thu T' + thangVN(d.thang_nay)) : '<span class="tag bad">Chưa thu T' + thangVN(d.thang_nay) + '</span>') : '') +
      '<button class="mini" data-sua="can_ho" data-dong="' + c._dong + '">Sửa</button>' +
      (hd ? '<button class="mini" data-sua="hop_dong_thue" data-dong="' + hd._dong + '">Hợp đồng</button>' : '<button class="mini go" data-hdmoi="' + esc(c.ma_can) + '">+ Hợp đồng</button>') + '</div></div>';
  }).join('') + '</div>';
  var cu = d.hop_dong_thue.filter(function (x) { return x.trang_thai !== 'Đang hiệu lực'; });
  if (cu.length) h += '<section class="sec" style="margin-top:22px"><h3>Hợp đồng đã kết thúc</h3><div class="grid">' + cu.map(function (x) {
    return '<button class="card" data-sua="hop_dong_thue" data-dong="' + x._dong + '"><div class="l1"><span>' + esc(x.ma_can) + ' · ' + esc(tenKhach(x.ma_khach)) + '</span>' + tag(x.trang_thai) + '</div>' +
      '<div class="l2">' + ngay(x.ngay_bat_dau) + ' – ' + ngay(x.ngay_ket_thuc) + ' · ' + tien(x.gia_thue) + '</div></button>';
  }).join('') + '</div></section>';
  return h;
}

// ------------------------------------------------------------ 3. CON NGƯỜI
function veNguoi() {
  var d = S.d, n = S.nhom;
  var bang = { chu: 'chu_nha', khach: 'khach_thue', nv: 'nhan_vien', ql: 'nhan_vien' }[n];
  var laQl = function (x) { return x.vai_tro === 'Quản lý'; };
  var ds = n === 'nv' ? d.nhan_vien.filter(function (x) { return !laQl(x); }) : n === 'ql' ? d.nhan_vien.filter(laQl) : d[bang];
  var h = '<div class="chips">' + [['chu', 'Chủ nhà (' + d.chu_nha.length + ')'], ['khach', 'Khách thuê (' + d.khach_thue.length + ')'],
    ['nv', 'Nhân viên (' + d.nhan_vien.filter(function (x) { return !laQl(x); }).length + ')'], ['ql', 'Quản lý (' + d.nhan_vien.filter(laQl).length + ')']].map(function (x) {
    return '<button data-nhom="' + x[0] + '"' + (x[0] === n ? ' class="on"' : '') + '>' + x[1] + '</button>';
  }).join('') + '</div><div class="bar"><h1>' + { chu: 'Chủ nhà', khach: 'Khách thuê', nv: 'Nhân viên', ql: 'Quản lý' }[n] + '</h1><button class="btn sm" data-sua="' + bang + '"' + (n === 'ql' ? ' data-mac="ql"' : n === 'nv' ? ' data-mac="nv"' : '') + '>+ Thêm</button></div><div class="grid">';
  if (!ds.length) h += '<p class="empty">Chưa có ai.</p>';
  h += ds.map(function (x) {
    var sdt = n === 'chu' ? x.sdt_zalo : x.sdt, dong2 = '', the = '';
    if (n === 'chu') {
      var cs = d.can_ho.filter(function (c) { return c.ma_chu === x.ma_chu; }).map(function (c) { return c.ma_can; });
      dong2 = (cs.length ? cs.join(', ') : 'Chưa có căn') + (x.noi_song ? ' · ' + esc(x.noi_song) : '');
      if (!x.so_tai_khoan) the = '<span class="tag warn">Thiếu số TK</span>';
    } else if (n === 'khach') {
      var hd = d.hop_dong_thue.filter(function (h2) { return String(h2.ma_khach) === String(x.ma_khach) && h2.trang_thai === 'Đang hiệu lực'; })[0];
      dong2 = esc(x.quoc_tich) + (hd ? ' · đang thuê ' + esc(hd.ma_can) : ' · không có HĐ hiệu lực');
      var vn = /^(việt nam|vn)$/i.test(String(x.quoc_tich).trim());
      if (hd && !vn) the = x.ngay_khai_bao_tam_tru ? '<span class="tag ok">Đã khai báo</span>' : '<span class="tag bad">Chưa khai báo</span>';
    } else {
      dong2 = esc(x.vai_tro) + (x.email ? ' · ' + esc(x.email) : '');
      the = tag(x.dang_lam);
    }
    return '<div class="card"><div class="l1"><span>' + esc(x.ho_ten) + '</span>' + the + '</div><div class="l2">' + (sdt ? esc(sdt) + ' · ' : '') + dong2 + '</div>' +
      '<div class="l3"><button class="mini" data-sua="' + bang + '" data-dong="' + x._dong + '">Sửa</button>' +
      (sdt ? capMkNut(n === 'chu' ? 'chu' : n === 'khach' ? 'kh' : 'nv', sdt) : '<span>Chưa có SĐT để đăng nhập</span>') +
      (n === 'chu' ? '<button class="mini" data-link="' + esc(x.ma_chu) + '">' + (S.d.ma_truy_cap[x.ma_chu] ? '🔗 Link riêng' : 'Tạo link riêng') + '</button>' : '') +
      '<button class="mini xoa" data-xoa="' + bang + '" data-dong="' + x._dong + '">Xóa</button></div></div>';
  }).join('') + '</div>';
  return h;
}

// ------------------------------------------------------------ 4. TIỀN
function veTien() {
  var d = S.d, t = S.thang;
  var hd = d.hop_dong_thue.filter(function (h) { return h.trang_thai === 'Đang hiệu lực'; });
  var tongPhai = 0, tongThu = 0;
  var h = '<div class="chips">' + [d.thang_nay, d.thang_truoc].map(function (x) { return '<button data-thang="' + x + '"' + (x === t ? ' class="on"' : '') + '>Tháng ' + thangVN(x) + '</button>'; }).join('') + '</div>';
  var ds = hd.map(function (x) {
    var thu = daThu(x.ma_can, t), phai = Number(x.gia_thue || 0); tongPhai += phai; tongThu += Math.min(thu, phai);
    return '<div class="card' + (thu >= phai ? '' : ' warn') + '"><div class="l1"><span>' + esc(x.ma_can) + ' · ' + esc(tenKhach(x.ma_khach)) + '</span>' +
      (thu >= phai ? '<span class="tag ok">Đã thu</span>' : (thu ? '<span class="tag warn">Thu một phần</span>' : '<span class="tag bad">Chưa thu</span>')) + '</div>' +
      '<div class="l2">' + tien(phai) + (thu && thu < phai ? ' · đã nhận ' + tien(thu) : '') + ' · chủ ' + esc(tenChu((tim('can_ho', 'ma_can', x.ma_can) || {}).ma_chu)) + '</div>' +
      (thu >= phai ? '' : '<div class="l3"><button class="mini go" data-thu="' + esc(x.ma_can) + '" data-tien="' + (phai - thu) + '">Xác nhận chủ đã nhận tiền</button></div>') + '</div>';
  }).join('');
  h += '<div class="stats"><div class="stat"><small>Phải thu T' + thangVN(t) + '</small><b>' + tien(tongPhai) + '</b></div>' +
    '<div class="stat ok"><small>Đã thu</small><b>' + tien(tongThu) + '</b></div>' +
    '<div class="stat' + (tongPhai - tongThu ? ' bad' : '') + '"><small>Còn thiếu</small><b>' + tien(tongPhai - tongThu) + '</b></div></div>';
  h += '<section class="sec"><h3>Tiền thuê từng căn</h3><div class="grid">' + (ds || '<p class="empty">Chưa có hợp đồng hiệu lực.</p>') + '</div></section>';
  var gd = d.thu_chi.filter(function (x) { return x.thang === t; }).sort(function (a, b) { return a.ngay < b.ngay ? 1 : -1; });
  h += '<section class="sec"><h3>Thu chi tháng ' + thangVN(t) + ' (' + gd.length + ')</h3>' + (gd.length ? '<div class="grid">' + gd.map(function (x) {
    return '<div class="card"><div class="l1"><span>' + esc(x.ma_can) + ' · ' + esc(x.loai) + '</span><span>' + tien(x.so_tien) + '</span></div><div class="l2">' + ngay(x.ngay) + ' · ' + esc(x.noi_dung) +
      (x.link_chung_tu ? ' · <a href="' + link(x.link_chung_tu) + '" target="_blank" rel="noopener">chứng từ</a>' : '') + ' · ' + esc(x.nguoi_ghi || '') + '</div>' +
      '<div class="l3"><button class="mini" data-gd="' + esc(x.ma_gd) + '">Sửa / Hủy</button></div></div>';
  }).join('') + '</div>' : '<p class="empty">Chưa có.</p>') + '</section>';
  h += '<section class="sec"><h3>Đề xuất chi gần đây</h3>' + (d.duyet_chi.length ? '<div class="grid">' + d.duyet_chi.map(function (x) {
    return '<div class="card"><div class="l1"><span>' + esc(x.ma_can) + ' · ' + tien(x.so_tien_de_xuat) + '</span>' + tag(x.trang_thai) + '</div><div class="l2">' + esc(x.noi_dung) + (x.ghi_chu_chu ? '<br>Chủ: ' + esc(x.ghi_chu_chu) : '') + '</div></div>';
  }).join('') + '</div>' : '<p class="empty">Chưa có.</p>') + '</section>';
  return h;
}

// ------------------------------------------------------------ 5. BÁO CÁO THÁNG
function veBaoCao() {
  var d = S.d, t = S.bcThang || d.thang_truoc;
  var bc = d.bao_cao.filter(function (r) { return String(r.thang) === t; });
  var nhom = {};
  bc.forEach(function (r) { (nhom[r.ma_chu] = nhom[r.ma_chu] || []).push(r); });
  var h = '<div class="chips">' + [d.thang_truoc, d.thang_nay].map(function (x) { return '<button data-bcthang="' + x + '"' + (x === t ? ' class="on"' : '') + '>Tháng ' + thangVN(x) + '</button>'; }).join('') + '</div>' +
    '<div class="bar"><h1>Báo cáo tháng ' + thangVN(t) + '</h1><button class="btn sm" id="btnTaoBC" data-t="' + t + '">' + (bc.length ? 'Cập nhật báo cáo' : 'Tạo báo cáo') + '</button></div>' +
    '<p class="sub">Hạn gửi chủ: trước ngày 5. Kiểm tra tab Tiền đã đủ thu chi. Báo cáo luôn tính theo số liệu mới nhất; mở báo cáo → In / Lưu PDF để gửi chủ.</p>';
  var maChu = Object.keys(nhom);
  if (!maChu.length) return h + '<p class="empty">Chưa có báo cáo tháng này. Bấm "Tạo báo cáo".</p>';
  h += '<div class="grid">' + maChu.map(function (m) {
    var ds = nhom[m], chu = tim('chu_nha', 'ma_chu', m) || {};
    var tong = ds.reduce(function (s, r) { s.thu += Number(r.thuc_thu || 0); s.nhan += Number(r.chu_nhan || 0); s.ct += Number(r.chu_thanh_toan_cong_ty || 0); return s; }, { thu: 0, nhan: 0, ct: 0 });
    var pdf = ds.filter(function (r) { return r.link_pdf; })[0], gui = ds.filter(function (r) { return r.ngay_gui_zalo; })[0];
    return '<div class="card"><div class="l1"><span>' + esc(chu.ho_ten || m) + '</span>' + (gui ? '<span class="tag ok">Đã gửi ' + ngay(gui.ngay_gui_zalo).slice(0, 5) + '</span>' : '<span class="tag warn">Chưa gửi</span>') + '</div>' +
      '<div class="l2">' + ds.map(function (r) { return esc(r.ma_can); }).join(', ') + '<br>Thực thu ' + tien(tong.thu) + ' · Chủ nhận <b>' + tien(tong.nhan) + '</b><br>Chủ trả công ty (chi hộ + phí + VAT): ' + tien(tong.ct) + '</div>' +
      '<div class="l3">' + (pdf ? '<a class="mini" href="' + link(pdf.link_pdf) + '" target="_blank" rel="noopener">Mở báo cáo</a>' : '<span>Chưa có báo cáo</span>') +
      '<button class="mini" data-zalo="' + esc(m) + '" data-t="' + t + '">Chép tin Zalo</button>' +
      (gui ? '' : '<button class="mini go" data-dagui="' + esc(m) + '" data-t="' + t + '">Đánh dấu đã gửi</button>') + '</div></div>';
  }).join('') + '</div>';
  return h;
}

// ------------------------------------------------------------ sự kiện chung
function ganSuKien() {
  var b = $('#btnThoat'); if (b) b.onclick = function () { if (confirm('Đăng xuất?')) dangXuat(); };
  var dm = $('#btnDoiMk'); if (dm) dm.onclick = function () { DL.moCaiDat({ app: 'nv', phien: S.phien, doiMk: function () { moDoiMk(false); } }); };
  app.querySelectorAll('[data-tienxem]').forEach(function (x) { x.onclick = function () { S.tienXem = x.dataset.tienxem; ve(); }; });
  app.querySelectorAll('[data-link]').forEach(function (x) { x.onclick = function () { moLinkRieng(x.dataset.link); }; });
  app.querySelectorAll('[data-gd]').forEach(function (x) { x.onclick = function () { moSuaThuChi(x.dataset.gd); }; });
  app.querySelectorAll('[data-xoahd]').forEach(function (x) {
    x.onclick = function () {
      var r = tim('huong_dan', '_dong', x.dataset.xoahd); if (!confirm('Xóa mục "' + r.tieu_de_vi + '"?')) return;
      api('qlXoaHuongDan', { d: { _dong: r._dong, _goc: r.tieu_de_vi } }).then(function (k) { if (!k.ok) return toast(k.thongBao, true); toast('Đã xóa'); taiDuLieu(true); });
    };
  });
  var nh = $('#btnNhac'); if (nh) nh.onclick = function () {
    nh.disabled = true;
    api('qlNhac', { bat: nh.dataset.bat === '1' }).then(function (r) { nh.disabled = false; if (!r.ok) return toast(r.thongBao, true); toast('Đã cập nhật ✓'); taiDuLieu(true); });
  };
  var bmf = $('#fBaoMat'); if (bmf) bmf.onsubmit = function (e) {
    e.preventDefault(); var b = $('button[type=submit]', bmf); b.disabled = true;
    api('qlCaiDat', { d: { tu_dang_xuat_phut: bmf.tu_dang_xuat_phut.value, phien_toi_da_ngay: bmf.phien_toi_da_ngay.value, thoat_app_dang_xuat: bmf.thoat_app_dang_xuat.checked ? 'Có' : 'Không' } }).then(function (r) {
      b.disabled = false; if (!r.ok) return toast(r.thongBao, true);
      toast('Đã lưu cài đặt bảo mật ✓'); DL.taiBaoMat(); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; toast(e2.message, true); });
  };
  var cd = $('#fCaiDat'); if (cd) cd.onsubmit = function (e) {
    e.preventDefault(); var du = {}, b = $('button', cd);
    cd.querySelectorAll('input').forEach(function (i) { du[i.name] = i.value; });
    b.disabled = true;
    api('qlCaiDat', { d: du }).then(function (r) { b.disabled = false; if (!r.ok) return toast(r.thongBao, true); toast('Đã lưu cài đặt ✓'); taiDuLieu(true); });
  };
  app.querySelectorAll('[data-nhom]').forEach(function (x) { x.onclick = function () { S.nhom = x.dataset.nhom; ve(); }; });
  app.querySelectorAll('[data-thang]').forEach(function (x) { x.onclick = function () { S.thang = x.dataset.thang; ve(); }; });
  app.querySelectorAll('[data-bcthang]').forEach(function (x) { x.onclick = function () { S.bcThang = x.dataset.bcthang; ve(); }; });
  app.querySelectorAll('[data-sua]').forEach(function (x) { x.onclick = function () {
    var mac = x.dataset.mac ? { vai_tro: x.dataset.mac === 'ql' ? 'Quản lý' : 'Nhân viên', dang_lam: 'Có' } : null;
    moForm(x.dataset.sua, x.dataset.dong ? tim(x.dataset.sua, '_dong', x.dataset.dong) : null, mac);
  }; });
  app.querySelectorAll('[data-xoa]').forEach(function (x) { x.onclick = function () { xoaNguoi(x.dataset.xoa, tim(x.dataset.xoa, '_dong', x.dataset.dong)); }; });
  app.querySelectorAll('[data-hdmoi]').forEach(function (x) { x.onclick = function () { moForm('hop_dong_thue', null, { ma_can: x.dataset.hdmoi, trang_thai: 'Đang hiệu lực', ky_thanh_toan: 'Hằng tháng' }); }; });
  app.querySelectorAll('[data-capmk]').forEach(function (x) { x.onclick = function () { capMk(x.dataset.capmk, x.dataset.sdt, x.dataset.lai === '1'); }; });
  app.querySelectorAll('[data-thu]').forEach(function (x) { x.onclick = function () { moThuTien(x.dataset.thu, x.dataset.tien); }; });
  app.querySelectorAll('[data-dagui]').forEach(function (x) {
    x.onclick = function () {
      x.disabled = true;
      api('qlDaGui', { thang: x.dataset.t, ma_chu: x.dataset.dagui }).then(function (r) { if (!r.ok) { x.disabled = false; return toast(r.thongBao, true); } toast('Đã ghi ngày gửi ✓'); taiDuLieu(true); })
        .catch(function (e) { x.disabled = false; toast(e.message, true); });
    };
  });
  app.querySelectorAll('[data-zalo]').forEach(function (x) {
    x.onclick = function () {
      var m = x.dataset.zalo, t = x.dataset.t, chu = tim('chu_nha', 'ma_chu', m) || {};
      var ds = S.d.bao_cao.filter(function (r) { return String(r.thang) === t && r.ma_chu === m; });
      var nhan = ds.reduce(function (s, r) { return s + Number(r.chu_nhan || 0); }, 0), ct = ds.reduce(function (s, r) { return s + Number(r.chu_thanh_toan_cong_ty || 0); }, 0);
      chep('Kính gửi anh/chị ' + (chu.ho_ten || '') + ',\nDanangLiving gửi báo cáo đối soát tháng ' + thangVN(t) + ' (căn ' + ds.map(function (r) { return r.ma_can; }).join(', ') + ').\n' +
        '- Số anh/chị nhận: ' + tien(nhan) + '\n- Chi hộ + phí quản lý + VAT cần thanh toán cho công ty: ' + tien(ct) + '\n' +
        'Báo cáo chi tiết (file PDF đính kèm) và ảnh chứng từ xem trên Cổng Chủ nhà: https://vanhanh.danangliving.com.vn/chu-nha/\nCảm ơn anh/chị đã tin tưởng DanangLiving.');
    };
  });
  var tbc = $('#btnTaoBC');
  if (tbc) tbc.onclick = function () {
    tbc.disabled = true; tbc.textContent = 'Đang tạo…';
    api('qlBaoCao', { thang: tbc.dataset.t }).then(function (r) {
      if (!r.ok) { tbc.disabled = false; tbc.textContent = 'Thử lại'; return toast(r.thongBao, true); }
      toast('Đã tạo báo cáo cho ' + r.pdf + ' chủ ✓'); taiDuLieu(true);
    }).catch(function (e) { tbc.disabled = false; tbc.textContent = 'Thử lại'; toast(e.message, true); });
  };
}

// ------------------------------------------------------------ tấm trượt + biểu mẫu
function moSheet(tieuDe, html) {
  $('#sheetTitle').textContent = tieuDe; $('#sheetForm').innerHTML = html;
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; $('.sheet-card').scrollTop = 0;
}
function dongSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
$('#btnDong').onclick = dongSheet;
$('#sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') dongSheet(); });

/* [tên cột, nhãn, bắt buộc, kiểu]. Kiểu: text | tel | email | date | money | so | area | mảng lựa chọn | 'chu' | 'can' | 'khach' */
var TRUONG = {
  chu_nha: { ten: 'chủ nhà', khoa: 'ma_chu', ds: [['ho_ten', 'Họ tên', 1], ['sdt_zalo', 'SĐT / Zalo (dùng để đăng nhập)', 1, 'tel'], ['email', 'Email', 0, 'email'], ['noi_song', 'Nơi sống'],
    ['ngan_hang', 'Ngân hàng (VD: Vietcombank, Techcombank, MBBank)'], ['so_tai_khoan', 'Số tài khoản nhận tiền thuê', 0, 'tel'], ['chu_tai_khoan', 'Chủ tài khoản (HOA, không dấu)'],
    ['stk_4_so_cuoi', '4 số cuối TK (hiện trên cổng chủ)', 0, 'tel'], ['ngay_hd_uy_quyen', 'Ngày ký HĐ ủy quyền', 0, 'date'], ['ghi_chu', 'Ghi chú', 0, 'area']] },
  can_ho: { ten: 'căn hộ', khoa: 'ma_can', ds: [['ma_can', 'Mã căn (VD: SC-A1205)', 1, 'ma'], ['ma_chu', 'Chủ nhà', 1, 'chu'], ['du_an', 'Dự án', 1], ['toa', 'Tòa'], ['tang', 'Tầng', 0, 'so'],
    ['dien_tich_m2', 'Diện tích (m²)', 0, 'so'], ['so_pn', 'Số phòng ngủ', 0, 'so'], ['noi_that', 'Nội thất', 0, ['Đầy đủ', 'Cơ bản', 'Không']], ['loai_thue', 'Loại thuê', 0, ['Dài hạn', 'Ngắn ngày']],
    ['trang_thai', 'Trạng thái', 1, ['Trống', 'Có khách', 'Đang sửa', 'Đang dọn', 'Chủ đang ở']], ['ngay_tiep_nhan', 'Ngày tiếp nhận', 0, 'date'], ['ghi_chu', 'Ghi chú', 0, 'area']] },
  khach_thue: { ten: 'khách thuê', khoa: 'ma_khach', ds: [['ho_ten', 'Họ tên', 1], ['sdt', 'Số điện thoại (dùng để đăng nhập)', 1, 'tel'], ['quoc_tich', 'Quốc tịch', 1],
    ['so_giay_to', 'Số CCCD / hộ chiếu'], ['ghi_chu', 'Ghi chú', 0, 'area']] },
  hop_dong_thue: { ten: 'hợp đồng thuê', khoa: 'ma_hd', ds: [['ma_can', 'Căn hộ', 1, 'can'], ['ma_khach', 'Khách thuê', 1, 'khach'], ['ngay_bat_dau', 'Ngày bắt đầu', 1, 'date'],
    ['ngay_ket_thuc', 'Ngày kết thúc', 1, 'date'], ['gia_thue', 'Giá thuê / tháng', 1, 'money'], ['tien_coc', 'Tiền cọc', 0, 'money'],
    ['ky_thanh_toan', 'Kỳ thanh toán', 1, ['Hằng tháng', 'Hằng quý', '6 tháng', 'Hằng năm']], ['ngay_nhan_phong', 'Ngày nhận phòng', 0, 'date'],
    ['trang_thai', 'Trạng thái', 1, ['Đang hiệu lực', 'Đã kết thúc', 'Đã hủy']], ['ghi_chu', 'Ghi chú', 0, 'area']] },
  huong_dan: { ten: 'mục hướng dẫn', khoa: 'tieu_de_vi', ds: [['ma_can', 'Áp dụng cho căn (để trống = mọi căn)', 0, 'can'], ['tieu_de_vi', 'Tiêu đề (tiếng Việt)', 1], ['tieu_de_en', 'Title (English)'],
    ['noi_dung_vi', 'Nội dung (tiếng Việt)', 1, 'area'], ['noi_dung_en', 'Content (English)', 0, 'area'], ['thu_tu', 'Thứ tự hiển thị', 0, 'so']] },
  nhan_vien: { ten: 'nhân viên', khoa: 'ho_ten', ds: [['ho_ten', 'Họ tên', 1], ['sdt', 'Số điện thoại (dùng để đăng nhập)', 1, 'tel'], ['email', 'Email', 0, 'email'],
    ['vai_tro', 'Vai trò', 1, ['Nhân viên', 'Quản lý']], ['dang_lam', 'Đang làm (Không = khóa tài khoản)', 1, ['Có', 'Không']], ['ghi_chu', 'Ghi chú', 0, 'area']] }
};

function oNhap(f, gt, sua) {
  var k = f[0], nhan = f[1] + (f[2] ? ' <i>*</i>' : ''), kieu = f[3] || 'text', v = gt == null ? '' : String(gt);
  var lc = function (ds, nhanFn) { return '<select name="' + k + '"><option value="">— Chọn —</option>' + ds.map(function (o) { var val = o[0], lab = o[1]; return '<option value="' + esc(val) + '"' + (String(val) === v ? ' selected' : '') + '>' + esc(lab) + '</option>'; }).join('') + '</select>'; };
  var inp;
  if (Array.isArray(kieu)) inp = lc(kieu.map(function (x) { return [x, x]; }));
  else if (kieu === 'chu') inp = lc(S.d.chu_nha.map(function (c) { return [c.ma_chu, c.ho_ten + ' (' + c.ma_chu + ')']; }));
  else if (kieu === 'can') inp = lc(S.d.can_ho.map(function (c) { return [c.ma_can, c.ma_can + ' · ' + c.du_an]; }));
  else if (kieu === 'khach') inp = lc(S.d.khach_thue.map(function (c) { return [c.ma_khach, c.ho_ten + (c.sdt ? ' · ' + c.sdt : '')]; }));
  else if (kieu === 'area') inp = '<textarea name="' + k + '">' + esc(v) + '</textarea>';
  else if (kieu === 'money') inp = '<div class="money"><input type="text" inputmode="numeric" name="' + k + '" value="' + (v ? chamTien(v) : '') + '"></div>';
  else if (kieu === 'date') inp = '<input type="date" name="' + k + '" value="' + esc(v.slice(0, 10)) + '">';
  else inp = '<input type="' + (kieu === 'tel' || kieu === 'email' ? kieu : 'text') + '" name="' + k + '" value="' + esc(v) + '"' + (kieu === 'so' ? ' inputmode="decimal"' : '') + (kieu === 'ma' && sua ? ' readonly' : '') + '>';
  return '<label class="f"><span>' + nhan + '</span>' + inp + '</label>';
}

function moForm(bang, dong, mac) {
  var sp = TRUONG[bang], x = dong || mac || {};
  moSheet((dong ? 'Sửa ' : 'Thêm ') + sp.ten, sp.ds.map(function (f) { return oNhap(f, x[f[0]], !!dong); }).join('') +
    (bang === 'nhan_vien' ? '<p class="note">Vai trò <b>Quản lý</b> vào được app này. Đổi "Đang làm" thành <b>Không</b> để khóa tài khoản ngay.</p>' : '') +
    (bang === 'hop_dong_thue' ? '<p class="note">Lưu hợp đồng "Đang hiệu lực" sẽ tự đổi căn sang <b>Có khách</b>; kết thúc hợp đồng thì căn về <b>Trống</b> và khách bị khóa app.</p>' : '') +
    '<p class="err"></p><button class="btn" type="submit">Lưu</button>');
  var f = $('#sheetForm');
  f.onsubmit = function (e) {
    e.preventDefault();
    var du = {}, err = $('.err', f), b = $('button[type=submit]', f);
    sp.ds.forEach(function (fd) { var el = f.elements[fd[0]]; du[fd[0]] = el ? (fd[3] === 'money' ? String(soTu(el.value) || '') : el.value.trim()) : ''; });
    var thieu = sp.ds.filter(function (fd) { return fd[2] && !du[fd[0]]; })[0];
    if (thieu) { err.textContent = 'Nhập ' + thieu[1].replace(/\s*\(.*\)/, '') + '.'; return; }
    if (dong) { du._dong = dong._dong; du._goc = dong[sp.khoa]; }
    b.disabled = true; b.textContent = 'Đang lưu…';
    api('qlLuu', { bang: bang, d: du }).then(function (r) {
      b.disabled = false; b.textContent = 'Lưu';
      if (!r.ok) { err.textContent = r.thongBao; return; }
      dongSheet(); toast('Đã lưu ' + r.ma + ' ✓'); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; b.textContent = 'Lưu'; err.textContent = e2.message; });
  };
}

function moThuTien(maCan, soTien) {
  moSheet('Xác nhận đã nhận tiền thuê',
    '<div class="info"><b>' + esc(maCan) + ' · tháng ' + thangVN(S.thang) + '</b>Chỉ bấm khi chủ nhà đã báo nhận được tiền (hoặc gửi ảnh sao kê).</div>' +
    '<label class="f"><span>Số tiền chủ nhận</span><div class="money"><input type="text" inputmode="numeric" name="so_tien" value="' + chamTien(soTien) + '"></div></label>' +
    '<label class="f"><span>Ngày nhận</span><input type="date" name="ngay" value="' + homNay() + '"></label>' +
    '<label class="f"><span>Ghi chú</span><input type="text" name="ghi_chu" placeholder="VD: chủ báo qua Zalo"></label>' +
    '<p class="err"></p><button class="btn green" type="submit">Xác nhận</button>');
  var f = $('#sheetForm');
  f.onsubmit = function (e) {
    e.preventDefault(); var b = $('button[type=submit]', f), err = $('.err', f);
    b.disabled = true;
    api('qlThuTien', { d: { ma_can: maCan, thang: S.thang, so_tien: soTu(f.so_tien.value), ngay: f.ngay.value, ghi_chu: f.ghi_chu.value } }).then(function (r) {
      b.disabled = false; if (!r.ok) { err.textContent = r.thongBao; return; }
      dongSheet(); toast('Đã ghi thu tiền thuê ✓'); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; err.textContent = e2.message; });
  };
}

function soChuan(s) { s = String(s || '').replace(/\D/g, ''); if (s.indexOf('84') === 0 && s.length >= 11) s = '0' + s.slice(2); if (s && s[0] !== '0') s = '0' + s; return s; }
/** Nút cấp mật khẩu + trạng thái tài khoản (chưa cấp / đã cấp, chưa đổi / người dùng đã đổi). */
function capMkNut(loai, sdt) {
  var tt = (S.d.tai_khoan || {})[loai + '_' + soChuan(sdt)];
  return (tt ? '<span class="tag ' + (tt === 'doi' ? 'ok' : 'warn') + '">' + (tt === 'doi' ? 'Đã tự đặt MK' : 'Đã cấp MK') + '</span>' : '') +
    '<button class="mini go" data-capmk="' + loai + '" data-sdt="' + esc(sdt) + '" data-lai="' + (tt ? '1' : '0') + '">' + (tt ? 'Cấp lại mật khẩu' : 'Cấp mật khẩu') + '</button>';
}
function xoaNguoi(bang, r) {
  var khoa = { chu_nha: 'ma_chu', khach_thue: 'ma_khach', nhan_vien: 'ho_ten' }[bang];
  var loai = { chu_nha: 'chủ nhà', khach_thue: 'khách thuê', nhan_vien: r.vai_tro === 'Quản lý' ? 'quản lý' : 'nhân viên' }[bang];
  if (!confirm('Xóa ' + loai + ' "' + r.ho_ten + '"?\n\nNgười này bị xóa khỏi danh sách và mất quyền đăng nhập ngay. Không hoàn tác được.' +
    (bang === 'nhan_vien' ? '\n\nNếu chỉ tạm nghỉ, nên bấm Sửa → Đang làm = Không thay vì xóa.' : ''))) return;
  api('qlXoa', { bang: bang, d: { _dong: r._dong, _goc: r[khoa] } }).then(function (k) {
    if (!k.ok) return toast(k.thongBao, true);
    toast('Đã xóa ' + r.ho_ten); taiDuLieu(true);
  }).catch(function (e) { toast(e.message, true); });
}
function capMk(loai, sdt, lai) {
  if (lai && !confirm('Cấp mật khẩu mới cho số ' + sdt + '?\nMật khẩu cũ hết hiệu lực và người này bị đăng xuất khỏi mọi máy.')) return;
  moSheet('Cấp mật khẩu', '<div class="loading">Đang tạo…</div>');
  api('qlCapMatKhau', { loai: loai, sdt: sdt }).then(function (r) {
    if (!r.ok) { $('#sheetForm').innerHTML = '<p class="err">' + esc(r.thongBao) + '</p>'; return; }
    var tin = r.loai === 'kh'
      ? 'DanangLiving – tài khoản app khách thuê / Your resident app account\nMở / Open: ' + r.link + '\nSố điện thoại / Phone: ' + r.sdt + '\nMật khẩu / Password: ' + r.mk + '\nVui lòng đổi mật khẩu sau khi đăng nhập. / Please change your password after signing in.'
      : 'DanangLiving gửi anh/chị tài khoản ' + ({ chu: 'Cổng Chủ nhà', nv: 'App Vận hành' })[r.loai] + ':\nMở: ' + r.link + '\nSố điện thoại: ' + r.sdt + '\nMật khẩu: ' + r.mk + '\nAnh/chị đăng nhập rồi bấm "Đổi mật khẩu" để đặt mật khẩu riêng.';
    $('#sheetForm').innerHTML = '<div class="info"><b>' + ({ chu: 'Chủ nhà', nv: 'Nhân viên', kh: 'Khách thuê' })[r.loai] + ': ' + esc(r.ten) + '</b><br>Mật khẩu chỉ hiện 1 lần – chép gửi Zalo riêng cho người này.</div>' +
      '<div class="code">' + esc(r.mk) + '</div><pre class="msg" id="tinMk">' + esc(tin) + '</pre><button type="button" class="btn" id="btnChepMk">Chép tin nhắn gửi Zalo</button>';
    $('#btnChepMk').onclick = function () { chep($('#tinMk').textContent); };
    taiDuLieu(true);
  }).catch(function (e) { $('#sheetForm').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}

// ------------------------------------------------------------ 6. KHÁC: cài đặt, hướng dẫn căn hộ, nhắc việc
function veKhac() {
  var d = S.d, nhac = d.nhac || {}, bat = nhac.sang && nhac.thang;
  var giaTri = {}; d.cai_dat_ds.forEach(function (r) { giaTri[r.ten] = r.gia_tri; });
  var o = function (k, nhan, goiY) { return '<label class="f"><span>' + nhan + '</span><input type="text" name="' + k + '" value="' + esc(giaTri[k] == null ? '' : giaTri[k]) + '" placeholder="' + esc(goiY || '') + '"></label>'; };
  var h = '<div class="bar"><h1>Cài đặt & công cụ</h1></div>';
  h += '<section class="sec"><h3>Nhắc việc tự động</h3><div class="card" style="cursor:default"><div class="l1"><span>Email 7 giờ sáng mỗi ngày + tự tạo báo cáo ngày 1</span>' +
    (nhac.loi ? '<span class="tag warn">Chưa cấp quyền</span>' : (bat ? '<span class="tag ok">Đang bật</span>' : '<span class="tag bad">Đang tắt</span>')) + '</div>' +
    '<div class="l2">Gửi tới ' + esc(giaTri.email_quan_ly || '(chưa có email quản lý)') + ' khi có sự cố quá giờ, hợp đồng sắp hết, khách chưa khai báo, căn tới hạn kiểm tra…</div>' +
    '<div class="l3"><button class="mini go" id="btnNhac" data-bat="' + (bat ? '0' : '1') + '">' + (bat ? 'Tắt' : 'Bật') + '</button></div></div></section>';
  h += '<section class="sec"><h3>Cài đặt chung</h3><form id="fCaiDat" class="card" style="cursor:default">' +
    o('ten_cong_ty', 'Tên công ty (hiện trên báo cáo tháng)') + o('phi_quan_ly', 'Phí quản lý (0.1 = 10%)', '0.1') + o('vat_phi', 'VAT trên phí (0.1 = 10%, 0.08 = 8%)', '0.1') +
    '<label class="f"><span>Ngưỡng chủ phải duyệt</span><div class="money"><input type="text" inputmode="numeric" name="nguong_duyet" value="' + chamTien(giaTri.nguong_duyet) + '" placeholder="2.000.000"></div></label>' + o('email_quan_ly', 'Email nhận nhắc việc & báo sự cố') + o('hotline', 'Hotline / Zalo hiện cho khách', '0905…') +
    '<button class="btn" type="submit">Lưu cài đặt</button></form></section>';
  var chonO = function (ten, nhan, ds, gt) { return '<label class="f"><span>' + nhan + '</span><select name="' + ten + '">' + ds.map(function (x) { return '<option value="' + x[0] + '"' + (String(x[0]) === String(gt) ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></label>'; };
  h += '<section class="sec"><h3>Bảo mật đăng nhập (áp dụng cho mọi thành viên)</h3><form id="fBaoMat" class="card" style="cursor:default">' +
    chonO('tu_dang_xuat_phut', 'Tự đăng xuất khi không dùng', [[0, 'Không tự đăng xuất'], [5, '5 phút'], [15, '15 phút'], [30, '30 phút'], [60, '1 giờ'], [240, '4 giờ']], giaTri.tu_dang_xuat_phut || 0) +
    chonO('phien_toi_da_ngay', 'Bắt đăng nhập lại sau tối đa', [[1, '1 ngày'], [7, '7 ngày'], [30, '30 ngày'], [90, '90 ngày']], giaTri.phien_toi_da_ngay || 90) +
    '<label class="f" style="display:flex;gap:12px;align-items:center"><input type="checkbox" name="thoat_app_dang_xuat" style="width:22px;height:22px;flex:none;accent-color:var(--navy)"' + (giaTri.thoat_app_dang_xuat === 'Có' ? ' checked' : '') + '><span style="margin:0">Thoát app hoặc đóng trình duyệt thì phải đăng nhập lại</span></label>' +
    '<p class="sub" style="margin:0 0 6px">Đăng nhập lại vẫn dùng được Face ID / vân tay cho nhanh. Thay đổi thời gian có hiệu lực ngay; tùy chọn thoát app áp dụng từ lần đăng nhập sau.</p>' +
    '<button class="btn" type="submit">Lưu cài đặt</button></form></section>';
  h += '<section class="sec"><div class="bar"><h3 style="flex:1;margin:0">Hướng dẫn căn hộ cho khách (song ngữ)</h3><button class="btn sm" data-sua="huong_dan">+ Thêm mục</button></div><div class="grid">' +
    d.huong_dan.slice().sort(function (a, b) { return Number(a.thu_tu || 99) - Number(b.thu_tu || 99); }).map(function (x) {
      return '<div class="card" style="cursor:default"><div class="l1"><span>' + esc(x.tieu_de_vi) + '</span><span class="tag">' + esc(x.ma_can || 'Mọi căn') + '</span></div>' +
        '<div class="l2" style="white-space:pre-line">' + esc(String(x.noi_dung_vi).slice(0, 140)) + '</div>' +
        '<div class="l3"><button class="mini" data-sua="huong_dan" data-dong="' + x._dong + '">Sửa</button><button class="mini" data-xoahd="' + x._dong + '">Xóa</button></div></div>';
    }).join('') + '</div></section>';
  h += '<section class="sec"><h3>Dữ liệu gốc</h3><p class="sub">Mọi việc đã làm được trong app. Dữ liệu lưu trên Cloudflare D1. Tải về file Excel để xem toàn bộ hoặc sao lưu (nên tải mỗi tháng).</p>' +
    '<a class="mini" href="' + link(d.link_sheet) + '" target="_blank" rel="noopener">⬇︎ Tải dữ liệu (Excel)</a></section>';
  h += '<div class="foot"><button class="link" id="btnDoiMk">⚙︎ Cài đặt tài khoản</button> · <button class="link" id="btnThoat">Đăng xuất</button></div>';
  return h;
}

function moLinkRieng(maChu) {
  var chu = tim('chu_nha', 'ma_chu', maChu), ma = S.d.ma_truy_cap[maChu];
  var ve2 = function (lk) {
    moSheet('Link đăng nhập riêng', '<div class="info"><b>' + esc(chu.ho_ten) + '</b>Chủ bấm link là vào cổng, không cần mật khẩu. Ai có link đều vào được – chỉ gửi riêng cho chủ; nghi lộ thì tạo link mới (link cũ hết hiệu lực).</div>' +
      (lk ? '<pre class="msg">' + esc(lk) + '</pre><button type="button" class="btn" id="btnChepLk">Chép link</button>' : '<p class="empty">Chưa có link.</p>') +
      '<button type="button" class="btn ghost" id="btnTaoLk">' + (lk ? 'Tạo link mới' : 'Tạo link') + '</button>' +
      (lk ? '<button type="button" class="btn ghost" id="btnThuHoi" style="color:var(--bad)">Thu hồi link</button>' : ''));
    var c = $('#btnChepLk'); if (c) c.onclick = function () { chep(lk); };
    var goi = function (thuHoi) {
      api('qlLinkRieng', { ma_chu: maChu, thuHoi: thuHoi }).then(function (r) {
        if (!r.ok) return toast(r.thongBao, true);
        if (r.link) S.d.ma_truy_cap[maChu] = r.link.split('ma=')[1]; else delete S.d.ma_truy_cap[maChu];
        toast(thuHoi ? 'Đã thu hồi' : 'Đã tạo link ✓'); ve(); ve2(r.link);
      }).catch(function (e) { toast(e.message, true); });
    };
    $('#btnTaoLk').onclick = function () { goi(false); };
    var th = $('#btnThuHoi'); if (th) th.onclick = function () { if (confirm('Thu hồi link? Chủ sẽ phải đăng nhập bằng mật khẩu.')) goi(true); };
  };
  ve2(ma ? 'https://vanhanh.danangliving.com.vn/chu-nha/?ma=' + ma : '');
}

function moSuaThuChi(maGd) {
  var x = tim('thu_chi', 'ma_gd', maGd);
  moSheet('Sửa giao dịch',
    oNhap(['ma_can', 'Căn hộ', 1, 'can'], x.ma_can) + oNhap(['loai', 'Loại', 1, ['Thu tiền thuê', 'Chi hộ']], x.loai) +
    oNhap(['noi_dung', 'Nội dung', 1], x.noi_dung) + oNhap(['so_tien', 'Số tiền', 1, 'money'], x.so_tien) +
    '<p class="err"></p><button class="btn" type="submit">Lưu</button>' +
    '<button type="button" class="btn ghost" id="btnHuyGd" style="color:var(--bad)">Hủy giao dịch này</button>');
  var f = $('#sheetForm'), err = $('.err', f);
  var gui = function (du) {
    du.ma_gd = maGd;
    api('qlSuaThuChi', { d: du }).then(function (r) { if (!r.ok) { err.textContent = r.thongBao; return; } dongSheet(); toast('Đã lưu ✓'); taiDuLieu(true); })
      .catch(function (e) { err.textContent = e.message; });
  };
  f.onsubmit = function (e) { e.preventDefault(); gui({ ma_can: f.ma_can.value, loai: f.loai.value, noi_dung: f.noi_dung.value.trim(), so_tien: soTu(f.so_tien.value) }); };
  $('#btnHuyGd').onclick = function () { var l = prompt('Lý do hủy (số tiền về 0, vẫn giữ dòng để đối chiếu):'); if (l !== null) gui({ huy: true, ly_do: l }); };
}

// ------------------------------------------------------------ khởi động
if (S.phien) taiDuLieu(); else manDangNhap();
