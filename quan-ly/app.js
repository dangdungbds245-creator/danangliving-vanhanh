/* DanangLiving – App Quản lý
 * Trang tĩnh; dữ liệu đọc/ghi qua API Apps Script (cong-chu-nha/QuanLy.gs). Chỉ vai_tro = "Quản lý".
 */
var API = 'https://script.google.com/macros/s/AKfycbxJPdtIWtl4HovZ_jhzaXvHHASVpoOmLqewzSX3JdgCZlier1NJ7vB36Bu8Ogop-OoU/exec';
var KHOA = 'dl_ql_phien';
var S = { phien: localStorage.getItem(KHOA), d: null, tab: 'tong', nhom: 'chu', thang: null };
var $ = function (s, el) { return (el || document).querySelector(s); };
var app = $('#app');

// ------------------------------------------------------------ tiện ích
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function tien(n) { return Number(n || 0).toLocaleString('vi-VN') + ' đ'; }
function soTu(s) { return Number(String(s || '').replace(/[^\d]/g, '')) || 0; }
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
    '<form id="fMk" autocomplete="on"><h1>Quản lý DanangLiving</h1><p class="sub">Đăng nhập bằng tài khoản nhân viên có vai trò <b>Quản lý</b>.</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mật khẩu</span><input type="password" name="password" autocomplete="current-password" required></label>' +
    '<button class="btn">Đăng nhập</button><p class="err"></p>' +
    '<button type="button" class="btn ghost" data-buoc="fKh">Lần đầu / Quên mật khẩu</button></form>' +
    '<form id="fKh" class="hidden" autocomplete="on"><h1>Đặt mật khẩu</h1><p class="sub">Nhập mã kích hoạt 6 số (menu DanangLiving → Tạo mã kích hoạt trong Google Sheet).</p>' +
    '<label class="f"><span>Số điện thoại</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>Mã kích hoạt</span><input type="tel" name="ma" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
    '<label class="f"><span>Mật khẩu mới (ít nhất 6 ký tự)</span><input type="password" name="password" autocomplete="new-password" required></label>' +
    '<label class="f"><span>Nhập lại mật khẩu mới</span><input type="password" name="mk2" autocomplete="new-password" required></label>' +
    '<button class="btn">Đặt mật khẩu và đăng nhập</button><p class="err"></p>' +
    '<button type="button" class="btn ghost" data-buoc="fMk">‹ Quay lại</button></form></div>';
  var hien = function (id) { ['fMk', 'fKh'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); };
  app.querySelectorAll('[data-buoc]').forEach(function (b) { b.onclick = function () { $('#fKh').username.value = $('#fMk').username.value; hien(b.dataset.buoc); }; });
  var gui = function (f, hanhDong, du) {
    var b = $('button', f), err = $('.err', f), cu = b.textContent;
    b.disabled = true; b.textContent = 'Đang xử lý…'; err.textContent = '';
    api(hanhDong, du).then(function (r) {
      b.disabled = false; b.textContent = cu;
      if (!r.ok) { err.textContent = r.thongBao; return; }
      S.phien = r.phien; localStorage.setItem(KHOA, r.phien); taiDuLieu();
    }).catch(function (e) { b.disabled = false; b.textContent = cu; err.textContent = e.message; });
  };
  if (thongBao) $('.err', $('#fMk')).textContent = thongBao;
  $('#fMk').onsubmit = function (e) { e.preventDefault(); gui(this, 'dangNhap', { sdt: this.username.value.trim(), mk: this.password.value }); };
  $('#fKh').onsubmit = function (e) {
    e.preventDefault(); var f = this, err = $('.err', f);
    if (!/^\d{6}$/.test(f.ma.value.trim())) { err.textContent = 'Mã kích hoạt gồm 6 số.'; return; }
    if (f.password.value.length < 6) { err.textContent = 'Mật khẩu cần ít nhất 6 ký tự.'; return; }
    if (f.password.value !== f.mk2.value) { err.textContent = 'Hai lần nhập mật khẩu chưa giống nhau.'; return; }
    gui(f, 'kichHoat', { sdt: f.username.value.trim(), ma: f.ma.value.trim(), mk: f.password.value });
  };
}
function dangXuat(hetPhien) {
  if (!hetPhien && S.phien) api('dangXuat').catch(function () {});
  S.phien = null; S.d = null; localStorage.removeItem(KHOA); dongSheet();
  manDangNhap(hetPhien ? 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.' : '');
}

function taiDuLieu(im) {
  if (!im) app.innerHTML = '<div class="loading">Đang tải dữ liệu…</div>';
  api('qlDuLieu').then(function (r) {
    if (!r.ok) {
      if (/quyền quản lý/.test(r.thongBao)) { S.phien = null; localStorage.removeItem(KHOA); manDangNhap(r.thongBao); return; }
      app.innerHTML = '<p class="err">' + esc(r.thongBao) + '</p>'; return;
    }
    S.d = r; S.thang = S.thang || r.thang_nay; $('#btnLamMoi').hidden = false; $('#tabs').hidden = false; ve();
  }).catch(function (e) { toast(e.message, true); });
}
$('#btnLamMoi').onclick = function () { taiDuLieu(); };
document.querySelectorAll('#tabs button').forEach(function (b) {
  b.onclick = function () { S.tab = b.dataset.tab; ve(); window.scrollTo(0, 0); };
});
function ve() {
  document.querySelectorAll('#tabs button').forEach(function (b) { b.classList.toggle('on', b.dataset.tab === S.tab); });
  app.innerHTML = ({ tong: veTong, can: veCan, nguoi: veNguoi, tien: veTien, bc: veBaoCao })[S.tab]();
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
  var bang = { chu: 'chu_nha', khach: 'khach_thue', nv: 'nhan_vien' }[n];
  var h = '<div class="chips">' + [['chu', 'Chủ nhà (' + d.chu_nha.length + ')'], ['khach', 'Khách thuê (' + d.khach_thue.length + ')'], ['nv', 'Nhân viên (' + d.nhan_vien.length + ')']].map(function (x) {
    return '<button data-nhom="' + x[0] + '"' + (x[0] === n ? ' class="on"' : '') + '>' + x[1] + '</button>';
  }).join('') + '</div><div class="bar"><h1>' + { chu: 'Chủ nhà', khach: 'Khách thuê', nv: 'Nhân viên' }[n] + '</h1><button class="btn sm" data-sua="' + bang + '">+ Thêm</button></div><div class="grid">';
  h += d[bang].map(function (x) {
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
      (sdt ? '<button class="mini go" data-ma="' + esc(sdt) + '">Mã kích hoạt</button>' : '<span>Chưa có SĐT để đăng nhập</span>') + '</div></div>';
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
      (x.link_chung_tu ? ' · <a href="' + esc(x.link_chung_tu) + '" target="_blank" rel="noopener">chứng từ</a>' : '') + '</div></div>';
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
    '<div class="bar"><h1>Báo cáo tháng ' + thangVN(t) + '</h1><button class="btn sm" id="btnTaoBC" data-t="' + t + '">' + (bc.length ? 'Tạo lại PDF' : 'Tạo báo cáo + PDF') + '</button></div>' +
    '<p class="sub">Hạn gửi chủ: trước ngày 5. Kiểm tra tab Tiền đã đủ thu chi rồi mới tạo PDF.</p>';
  var maChu = Object.keys(nhom);
  if (!maChu.length) return h + '<p class="empty">Chưa có báo cáo tháng này. Bấm "Tạo báo cáo + PDF".</p>';
  h += '<div class="grid">' + maChu.map(function (m) {
    var ds = nhom[m], chu = tim('chu_nha', 'ma_chu', m) || {};
    var tong = ds.reduce(function (s, r) { s.thu += Number(r.thuc_thu || 0); s.nhan += Number(r.chu_nhan || 0); s.ct += Number(r.chu_thanh_toan_cong_ty || 0); return s; }, { thu: 0, nhan: 0, ct: 0 });
    var pdf = ds.filter(function (r) { return r.link_pdf; })[0], gui = ds.filter(function (r) { return r.ngay_gui_zalo; })[0];
    return '<div class="card"><div class="l1"><span>' + esc(chu.ho_ten || m) + '</span>' + (gui ? '<span class="tag ok">Đã gửi ' + ngay(gui.ngay_gui_zalo).slice(0, 5) + '</span>' : '<span class="tag warn">Chưa gửi</span>') + '</div>' +
      '<div class="l2">' + ds.map(function (r) { return esc(r.ma_can); }).join(', ') + '<br>Thực thu ' + tien(tong.thu) + ' · Chủ nhận <b>' + tien(tong.nhan) + '</b><br>Chủ trả công ty (chi hộ + phí + VAT): ' + tien(tong.ct) + '</div>' +
      '<div class="l3">' + (pdf ? '<a class="mini" href="' + link(pdf.link_pdf) + '" target="_blank" rel="noopener">Mở PDF</a>' : '<span>Chưa có PDF</span>') +
      '<button class="mini" data-zalo="' + esc(m) + '" data-t="' + t + '">Chép tin Zalo</button>' +
      (gui ? '' : '<button class="mini go" data-dagui="' + esc(m) + '" data-t="' + t + '">Đánh dấu đã gửi</button>') + '</div></div>';
  }).join('') + '</div>';
  return h;
}

// ------------------------------------------------------------ sự kiện chung
function ganSuKien() {
  var b = $('#btnThoat'); if (b) b.onclick = function () { if (confirm('Đăng xuất?')) dangXuat(); };
  app.querySelectorAll('[data-nhom]').forEach(function (x) { x.onclick = function () { S.nhom = x.dataset.nhom; ve(); }; });
  app.querySelectorAll('[data-thang]').forEach(function (x) { x.onclick = function () { S.thang = x.dataset.thang; ve(); }; });
  app.querySelectorAll('[data-bcthang]').forEach(function (x) { x.onclick = function () { S.bcThang = x.dataset.bcthang; ve(); }; });
  app.querySelectorAll('[data-sua]').forEach(function (x) { x.onclick = function () { moForm(x.dataset.sua, x.dataset.dong ? tim(x.dataset.sua, '_dong', x.dataset.dong) : null); }; });
  app.querySelectorAll('[data-hdmoi]').forEach(function (x) { x.onclick = function () { moForm('hop_dong_thue', null, { ma_can: x.dataset.hdmoi, trang_thai: 'Đang hiệu lực', ky_thanh_toan: 'Hằng tháng' }); }; });
  app.querySelectorAll('[data-ma]').forEach(function (x) { x.onclick = function () { taoMa(x.dataset.ma); }; });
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
        'File PDF đính kèm. Xem chi tiết chứng từ trên Cổng Chủ nhà: https://vanhanh.danangliving.com.vn\nCảm ơn anh/chị đã tin tưởng DanangLiving.');
    };
  });
  var tbc = $('#btnTaoBC');
  if (tbc) tbc.onclick = function () {
    tbc.disabled = true; tbc.textContent = 'Đang tạo PDF… (vài chục giây)';
    api('qlBaoCao', { thang: tbc.dataset.t }).then(function (r) {
      if (!r.ok) { tbc.disabled = false; tbc.textContent = 'Thử lại'; return toast(r.thongBao, true); }
      toast('Đã tạo ' + r.pdf + ' file PDF ✓'); taiDuLieu(true);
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
  else if (kieu === 'money') inp = '<div class="money"><input type="text" inputmode="numeric" name="' + k + '" value="' + (v ? soTu(v).toLocaleString('vi-VN') : '') + '"></div>';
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
  f.querySelectorAll('.money input').forEach(function (i) { i.oninput = function () { var n = soTu(i.value); i.value = n ? n.toLocaleString('vi-VN') : ''; }; });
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
    '<label class="f"><span>Số tiền chủ nhận</span><div class="money"><input type="text" inputmode="numeric" name="so_tien" value="' + soTu(soTien).toLocaleString('vi-VN') + '"></div></label>' +
    '<label class="f"><span>Ngày nhận</span><input type="date" name="ngay" value="' + homNay() + '"></label>' +
    '<label class="f"><span>Ghi chú</span><input type="text" name="ghi_chu" placeholder="VD: chủ báo qua Zalo"></label>' +
    '<p class="err"></p><button class="btn green" type="submit">Xác nhận</button>');
  var f = $('#sheetForm');
  f.so_tien.oninput = function () { var n = soTu(f.so_tien.value); f.so_tien.value = n ? n.toLocaleString('vi-VN') : ''; };
  f.onsubmit = function (e) {
    e.preventDefault(); var b = $('button[type=submit]', f), err = $('.err', f);
    b.disabled = true;
    api('qlThuTien', { d: { ma_can: maCan, thang: S.thang, so_tien: soTu(f.so_tien.value), ngay: f.ngay.value, ghi_chu: f.ghi_chu.value } }).then(function (r) {
      b.disabled = false; if (!r.ok) { err.textContent = r.thongBao; return; }
      dongSheet(); toast('Đã ghi thu tiền thuê ✓'); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; err.textContent = e2.message; });
  };
}

function taoMa(sdt) {
  moSheet('Mã kích hoạt', '<div class="loading">Đang tạo mã…</div>');
  api('qlMaKichHoat', { sdt: sdt }).then(function (r) {
    if (!r.ok) { $('#sheetForm').innerHTML = '<p class="err">' + esc(r.thongBao) + '</p>'; return; }
    $('#sheetForm').innerHTML = r.ds.map(function (x, i) {
      var tin = x.loai === 'kh'
        ? 'DanangLiving gửi bạn mã kích hoạt app khách thuê / Your DanangLiving activation code: ' + x.ma + '\n(hạn / valid ' + r.gio + 'h)\nMở / Open: ' + x.link + '\n→ bấm "Lần đầu / Quên mật khẩu" / tap "First time / Forgot password", nhập SĐT, mã và đặt mật khẩu / enter phone, code and set your password.'
        : 'DanangLiving gửi anh/chị mã kích hoạt: ' + x.ma + ' (hạn ' + r.gio + ' giờ, dùng 1 lần).\nMở: ' + x.link + '\n→ bấm "Lần đầu / Quên mật khẩu", nhập số điện thoại, mã này rồi tự đặt mật khẩu.';
      return '<div class="info"><b>' + ({ chu: 'Chủ nhà', nv: 'Nhân viên', kh: 'Khách thuê' })[x.loai] + ': ' + esc(x.ten) + '</b></div><div class="code">' + esc(x.ma) + '</div>' +
        '<pre class="msg" id="tin' + i + '">' + esc(tin) + '</pre><button type="button" class="btn" data-chep="' + i + '">Chép tin nhắn gửi Zalo</button>';
    }).join('<hr style="border:0;border-top:1px solid var(--line);margin:18px 0">');
    $('#sheetForm').querySelectorAll('[data-chep]').forEach(function (b) { b.onclick = function () { chep($('#tin' + b.dataset.chep).textContent); }; });
  }).catch(function (e) { $('#sheetForm').innerHTML = '<p class="err">' + esc(e.message) + '</p>'; });
}

// ------------------------------------------------------------ khởi động
if (S.phien) taiDuLieu(); else manDangNhap();
