/* DanangLiving – App Khách thuê (song ngữ Việt – Anh)
 * Trang tĩnh; dữ liệu đọc/ghi qua API Apps Script (cong-chu-nha/KhachThue.gs).
 */
var API = 'https://danangliving-api.danangliving-vanhanh.workers.dev';
var KHOA = 'dl_kt_phien';
var S = { phien: DL.phien.lay(KHOA), d: null, lang: localStorage.getItem('dl_kt_lang') || ((navigator.language || 'vi').slice(0, 2) === 'vi' ? 'vi' : 'en') };
var $ = function (s, el) { return (el || document).querySelector(s); };
var app = $('#app');

// ------------------------------------------------------------ ngôn ngữ
var T = {
  vi: {
    app: 'Khách thuê', login: 'Đăng nhập', loginSub: 'Dùng số điện thoại đã đăng ký trong hợp đồng thuê.', phone: 'Số điện thoại', pass: 'Mật khẩu',
    first: 'Lần đầu / Quên mật khẩu', forgot: 'Quên mật khẩu? Nhắn DanangLiving qua Zalo để được cấp lại.', changePw: '⚙︎ Cài đặt tài khoản', idle: 'Đã tự đăng xuất vì lâu không dùng. Vui lòng đăng nhập lại.', setPass: 'Đặt mật khẩu', setSub: 'Nhập mã kích hoạt 6 số DanangLiving gửi qua Zalo, rồi tự đặt mật khẩu.',
    code: 'Mã kích hoạt', newPass: 'Mật khẩu mới (ít nhất 6 ký tự)', newPass2: 'Nhập lại mật khẩu mới', setBtn: 'Đặt mật khẩu và đăng nhập', back: '‹ Quay lại',
    working: 'Đang xử lý…', code6: 'Mã kích hoạt gồm 6 số.', pass6: 'Mật khẩu cần ít nhất 6 ký tự.', passDiff: 'Hai lần nhập mật khẩu chưa giống nhau.',
    net: 'Không kết nối được. Kiểm tra mạng rồi thử lại.', expired: 'Phiên đăng nhập đã hết, vui lòng đăng nhập lại.',
    tabHome: 'Căn hộ', tabRent: 'Tiền thuê', tabIssue: 'Sự cố', tabGuide: 'Hướng dẫn', tabSet: 'Cài đặt', setSub: 'Giao diện, cỡ chữ, Face ID / vân tay và mật khẩu.',
    hello: 'Xin chào', yourApt: 'Căn hộ của bạn', until: 'Hợp đồng đến', rent: 'Tiền thuê', deposit: 'Tiền cọc',
    report: 'Báo sự cố', reportSub: 'Hư hỏng, cần sửa', guide: 'Hướng dẫn căn hộ', guideSub: 'Wifi, nội quy, khẩn cấp',
    payNow: 'Tiền thuê cần thanh toán', payPeriod: 'Kỳ', due: 'Hạn', paidAll: 'Bạn đã thanh toán đủ. Cảm ơn bạn!',
    bank: 'Ngân hàng', acc: 'Số tài khoản', accName: 'Chủ tài khoản', memo: 'Nội dung CK', copy: 'Chép', copied: 'Đã chép',
    payNote: 'Tiền chuyển thẳng vào tài khoản chủ nhà. Ghi đúng nội dung chuyển khoản. DanangLiving xác nhận trong 1–2 ngày làm việc. Chúng tôi không nhận tiền mặt.',
    noBank: 'Chưa có thông tin tài khoản nhận tiền. Vui lòng liên hệ DanangLiving.', history: 'Lịch sử thanh toán',
    st: { da: 'Đã thanh toán', mot_phan: 'Thanh toán một phần', chua: 'Chưa thanh toán' }, paidOf: 'đã nhận',
    issues: 'Sự cố đã báo', noIssue: 'Chưa có sự cố nào.', contact: 'Liên hệ', call: '📞 Gọi', zalo: '💬 Zalo',
    issueSt: { 'Mới': 'Mới – chờ phản hồi', 'Đang xử lý': 'Đang xử lý', 'Đã xử lý': 'Đã xử lý' },
    apt: 'Căn hộ', level: 'Mức độ', lv: { 'Khẩn cấp': 'Khẩn cấp', 'Thường': 'Thường', 'Nhẹ': 'Nhẹ' }, what: 'Sự cố gì?', whatHint: 'Ví dụ: Máy lạnh phòng ngủ không mát',
    photo: 'Ảnh (nên có)', photoHint: 'Bấm để chụp hoặc chọn ảnh', photoOk: '✓ Đã có ảnh · bấm để chụp lại', photoProc: 'Đang xử lý ảnh…',
    send: 'Gửi báo sự cố', sent: 'Đã gửi. DanangLiving sẽ phản hồi trong 2 giờ.', needWhat: 'Mô tả sự cố.', urgentNote: 'Khẩn cấp (rò nước, mất điện, cháy nổ, kẹt cửa): gửi xong hãy gọi hotline ngay.',
    sla: 'Phản hồi trong 2 giờ · xử lý hư hỏng thông thường trong 48 giờ.', noGuide: 'DanangLiving đang cập nhật hướng dẫn.', logout: 'Đăng xuất', logoutQ: 'Đăng xuất khỏi app?',
    noApt: 'Không tìm thấy hợp đồng đang hiệu lực.', saving: 'Đang gửi…', loading: 'Đang tải…'
  },
  en: {
    app: 'Residents', login: 'Sign in', loginSub: 'Use the phone number in your lease.', phone: 'Phone number', pass: 'Password',
    first: 'First time / Forgot password', forgot: 'Forgot your password? Message DanangLiving on Zalo for a new one.', changePw: '⚙︎ Account settings', idle: 'You were signed out after a period of inactivity. Please sign in again.', setPass: 'Set your password', setSub: 'Enter the 6-digit activation code DanangLiving sent you, then choose a password.',
    code: 'Activation code', newPass: 'New password (min. 6 characters)', newPass2: 'Repeat new password', setBtn: 'Set password and sign in', back: '‹ Back',
    working: 'Working…', code6: 'The activation code has 6 digits.', pass6: 'Password must be at least 6 characters.', passDiff: 'Passwords do not match.',
    net: 'Cannot connect. Check your network and try again.', expired: 'Your session has expired, please sign in again.',
    tabHome: 'Home', tabRent: 'Rent', tabIssue: 'Issues', tabGuide: 'Guide', tabSet: 'Settings', setSub: 'Appearance, text size, Face ID / fingerprint and password.',
    hello: 'Hello', yourApt: 'Your apartment', until: 'Lease ends', rent: 'Rent', deposit: 'Deposit',
    report: 'Report an issue', reportSub: 'Something broken?', guide: 'Apartment guide', guideSub: 'Wifi, rules, emergency',
    payNow: 'Rent due', payPeriod: 'Period', due: 'Due', paidAll: 'You are all paid up. Thank you!',
    bank: 'Bank', acc: 'Account no.', accName: 'Account name', memo: 'Transfer note', copy: 'Copy', copied: 'Copied',
    payNote: 'Money goes straight to the owner\'s account. Use the exact transfer note. DanangLiving confirms within 1–2 business days. We never collect cash.',
    noBank: 'Payment account not set yet. Please contact DanangLiving.', history: 'Payment history',
    st: { da: 'Paid', mot_phan: 'Partly paid', chua: 'Unpaid' }, paidOf: 'received',
    issues: 'Your reports', noIssue: 'No reports yet.', contact: 'Contact', call: '📞 Call', zalo: '💬 Zalo',
    issueSt: { 'Mới': 'New – awaiting reply', 'Đang xử lý': 'In progress', 'Đã xử lý': 'Resolved' },
    apt: 'Apartment', level: 'Urgency', lv: { 'Khẩn cấp': 'Urgent', 'Thường': 'Normal', 'Nhẹ': 'Minor' }, what: 'What is wrong?', whatHint: 'E.g. Bedroom air-con is not cooling',
    photo: 'Photo (recommended)', photoHint: 'Tap to take or choose a photo', photoOk: '✓ Photo added · tap to retake', photoProc: 'Processing photo…',
    send: 'Send report', sent: 'Sent. DanangLiving will reply within 2 hours.', needWhat: 'Please describe the issue.', urgentNote: 'Urgent (water leak, power cut, fire, locked out): after sending, call our hotline right away.',
    sla: 'Reply within 2 hours · common repairs within 48 hours.', noGuide: 'DanangLiving is updating this guide.', logout: 'Sign out', logoutQ: 'Sign out of the app?',
    noApt: 'No active lease found.', saving: 'Sending…', loading: 'Loading…'
  }
};
function t(k) { return T[S.lang][k]; }
function datNgonNgu(l) {
  S.lang = l; localStorage.setItem('dl_kt_lang', l); document.documentElement.lang = l;
  $('#btnNgonNgu').textContent = l === 'vi' ? 'EN' : 'VI'; $('#nhanApp').textContent = t('app');
}
$('#btnNgonNgu').onclick = function () { datNgonNgu(S.lang === 'vi' ? 'en' : 'vi'); if (S.d) veTrangChu(); else manDangNhap(); };

// ------------------------------------------------------------ tiện ích
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function tien(n) { n = Math.round(Number(n || 0)); return (n < 0 ? '−' : '') + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; }
function ngay(s) { if (!s) return ''; var d = String(s).slice(0, 10).split('-'); return d[2] + '/' + d[1] + '/' + d[0]; }
function thang(s) { var p = String(s).split('-'); return p[1] + '/' + p[0]; }
function toast(msg, bad) {
  var el = $('#toast'); el.textContent = msg; el.className = 'toast' + (bad ? ' bad' : ''); el.hidden = false;
  clearTimeout(toast._t); toast._t = setTimeout(function () { el.hidden = true; }, bad ? 4500 : 3000);
}
function api(hanhDong, extra) {
  var body = Object.assign({ hanhDong: hanhDong, phien: S.phien }, extra || {});
  return fetch(API, { method: 'POST', body: JSON.stringify(body) })
    .then(function (r) { return r.json(); })
    .catch(function () { return { ok: false, thongBao: t('net') }; })
    .then(function (r) {
      if (r.thongBao === 'HET_PHIEN') { dangXuat(true); throw new Error(t('expired')); }
      return r;
    });
}

// ------------------------------------------------------------ đăng nhập
function manDangNhap(thongBao) {
  $('#btnLamMoi').hidden = true;
  app.innerHTML = '<div class="login">' +
    '<form id="fMk" autocomplete="on"><h1>' + t('login') + '</h1><p class="sub">' + t('loginSub') + '</p>' +
    '<label class="f"><span>' + t('phone') + '</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>' + t('pass') + '</span><input type="password" name="password" autocomplete="current-password" required></label>' +
    '<button class="btn">' + t('login') + '</button><p class="err"></p>' +
    '<p class="sub quen">' + t('forgot') + '</p></form>' +
    '<form id="fKh" class="hidden" autocomplete="on"><h1>' + t('setPass') + '</h1><p class="sub">' + t('setSub') + '</p>' +
    '<label class="f"><span>' + t('phone') + '</span><input type="tel" name="username" inputmode="tel" autocomplete="username" required></label>' +
    '<label class="f"><span>' + t('code') + '</span><input type="tel" name="ma" inputmode="numeric" maxlength="6" autocomplete="one-time-code" required></label>' +
    '<label class="f"><span>' + t('newPass') + '</span><input type="password" name="password" autocomplete="new-password" required></label>' +
    '<label class="f"><span>' + t('newPass2') + '</span><input type="password" name="mk2" autocomplete="new-password" required></label>' +
    '<button class="btn">' + t('setBtn') + '</button><p class="err"></p>' +
    '<button type="button" class="btn ghost" data-buoc="fMk">' + t('back') + '</button></form></div>';

  var hien = function (id) { ['fMk', 'fKh'].forEach(function (x) { $('#' + x).classList.toggle('hidden', x !== id); }); app.querySelectorAll('.err').forEach(function (e) { e.textContent = ''; }); };
  app.querySelectorAll('[data-buoc]').forEach(function (b) { b.onclick = function () {
    if (b.dataset.buoc === 'fKh') $('#fKh').username.value = $('#fMk').username.value;
    hien(b.dataset.buoc);
  }; });
  var vao = function (r) { S.phien = r.phien; DL.phien.luu(KHOA, r.phien); taiDuLieu(); if (r.nenDoiMk) setTimeout(function () { moDoiMk(true); }, 900); };
  var gui = function (f, hanhDong, du) {
    var b = $('button', f), err = $('.err', f), cu = b.textContent;
    b.disabled = true; b.textContent = t('working'); err.textContent = '';
    api(hanhDong, du).then(function (r) {
      b.disabled = false; b.textContent = cu;
      if (!r.ok) { err.textContent = r.thongBao; return; }
      vao(r);
    }).catch(function (e) { b.disabled = false; b.textContent = cu; err.textContent = e.message; });
  };
  if (thongBao) $('.err', $('#fMk')).textContent = thongBao;
  DL.nutSinhTrac($('#fMk .btn'), { app: 'kh', en: S.lang === 'en', vao: vao, loi: function (m) { $('.err', $('#fMk')).textContent = m; } });
  $('#fMk').onsubmit = function (e) { e.preventDefault(); gui(this, 'ktDangNhap', { sdt: this.username.value.trim(), mk: this.password.value }); };
  $('#fKh').onsubmit = function (e) {
    e.preventDefault(); var f = this, err = $('.err', f);
    if (!/^\d{6}$/.test(f.ma.value.trim())) { err.textContent = t('code6'); return; }
    if (f.password.value.length < 6) { err.textContent = t('pass6'); return; }
    if (f.password.value !== f.mk2.value) { err.textContent = t('passDiff'); return; }
    gui(f, 'ktKichHoat', { sdt: f.username.value.trim(), ma: f.ma.value.trim(), mk: f.password.value });
  };
}

function moDoiMk(nhac) { DLDoiMatKhau({ nhac: nhac, en: S.lang === 'en', gui: function (cu, moi) { return api('ktDoiMk', { mkCu: cu, mkMoi: moi }); } }); }

function dangXuat(hetPhien, loiNhan) {
  if ((!hetPhien || loiNhan) && S.phien) api('ktDangXuat').catch(function () {});
  DL.ngungTuDangXuat(); DL.anMenuDuoi();
  S.phien = null; S.d = null; DL.phien.xoa(KHOA);
  dongSheet(); manDangNhap(loiNhan || (hetPhien ? t('expired') : ''));
}

// ------------------------------------------------------------ trang chủ
function taiDuLieu(im) {
  if (!im) app.innerHTML = '<div class="loading">' + t('loading') + '</div>';
  api('ktDuLieu').then(function (r) {
    if (!r.ok) { app.innerHTML = '<p class="err">' + esc(r.thongBao) + '</p>'; return; }
    S.d = r; veTrangChu();
    DL.tuDangXuat({ app: 'kh', phien: function () { return S.phien; }, het: function () { dangXuat(true, t('idle')); } });
  }).catch(function (e) { toast(e.message, true); });
}

function qrUrl(c, k) {
  if (!c.ngan_hang || !c.so_tai_khoan) return '';
  return 'https://img.vietqr.io/image/' + encodeURIComponent(c.ngan_hang.replace(/\s+/g, '')) + '-' + encodeURIComponent(c.so_tai_khoan) +
    '-compact2.png?amount=' + Math.max(0, k.so_tien - k.da_thu) + '&addInfo=' + encodeURIComponent(k.noi_dung_ck) + '&accountName=' + encodeURIComponent(c.chu_tai_khoan);
}

function veThanhToan(c) {
  var canTra = c.ky.filter(function (k) { return k.trang_thai !== 'da' && k.thang <= S.d.thang_nay; }).reverse();
  var h = '<div class="pay">';
  if (!canTra.length) {
    h += '<div class="note ok" style="margin:0">✓ ' + t('paidAll') + '</div>';
  } else {
    var k = canTra[0], con = k.so_tien - k.da_thu;
    h += '<small style="color:var(--muted)">' + t('payNow') + ' · ' + t('payPeriod') + ' ' + thang(k.thang) + (k.den_thang !== k.thang ? '–' + thang(k.den_thang) : '') + '</small>' +
      '<div class="amt">' + tien(con) + '</div><div style="font-size:14px;color:var(--muted)">' + t('due') + ' ' + ngay(k.han) +
      (k.da_thu ? ' · ' + t('paidOf') + ' ' + tien(k.da_thu) : '') + '</div>';
    if (canTra.length > 1) h += '<div class="note" style="margin-top:10px">+ ' + (canTra.length - 1) + ' ' + (S.lang === 'vi' ? 'kỳ khác chưa thanh toán' : 'more unpaid period(s)') + '</div>';
    var q = qrUrl(c, k);
    if (q) {
      h += '<img class="qr" alt="VietQR" src="' + esc(q) + '" onerror="this.remove()">' +
        '<dl><dt>' + t('bank') + '</dt><dd>' + esc(c.ngan_hang) + '</dd><span></span>' +
        '<dt>' + t('acc') + '</dt><dd>' + esc(c.so_tai_khoan) + '</dd><button class="copy" data-copy="' + esc(c.so_tai_khoan) + '">' + t('copy') + '</button>' +
        '<dt>' + t('accName') + '</dt><dd>' + esc(c.chu_tai_khoan) + '</dd><span></span>' +
        '<dt>' + t('memo') + '</dt><dd>' + esc(k.noi_dung_ck) + '</dd><button class="copy" data-copy="' + esc(k.noi_dung_ck) + '">' + t('copy') + '</button></dl>' +
        '<div class="note ok">' + t('payNote') + '</div>';
    } else h += '<div class="note">' + t('noBank') + '</div>';
  }
  h += '</div>';
  var ls = c.ky.filter(function (k) { return k.thang <= S.d.thang_nay; });
  if (ls.length) {
    h += '<section class="sec hist"><h3>' + t('history') + '</h3>' + ls.map(function (k) {
      var lop = k.trang_thai === 'da' ? 'ok' : (k.trang_thai === 'mot_phan' ? 'warn' : 'bad');
      return '<div class="card"><div class="l1"><span>' + t('payPeriod') + ' ' + thang(k.thang) + '</span><span class="tag ' + lop + '">' + t('st')[k.trang_thai] + '</span></div>' +
        '<div class="l2">' + tien(k.so_tien) + (k.da_thu && k.trang_thai !== 'da' ? ' · ' + t('paidOf') + ' ' + tien(k.da_thu) : '') + '</div></div>';
    }).join('') + '</section>';
  }
  return h;
}

function veTrangChu() {
  var d = S.d, en = S.lang === 'en', tab = S.tab || 'nha'; $('#btnLamMoi').hidden = false;
  if (!d.can.length) { app.innerHTML = '<p class="empty">' + t('noApt') + '</p>'; return; }
  var ten = String(d.toi.ten || '').trim(), h = '';
  var chuaTra = 0; d.can.forEach(function (c) { chuaTra += c.ky.filter(function (k) { return k.trang_thai !== 'da' && k.thang <= d.thang_nay; }).length; });
  var dsSuCo = d.su_co.length ? d.su_co.map(function (s) {
    var lop = s.trang_thai === 'Đã xử lý' ? 'ok' : (s.trang_thai === 'Đang xử lý' ? 'warn' : '');
    return '<div class="card" style="cursor:default"><div class="l1"><span>' + esc(s.ma_can) + ' · ' + ngay(s.thoi_gian_bao) + '</span><span class="tag ' + lop + '">' +
      esc(t('issueSt')[s.trang_thai] || s.trang_thai) + '</span></div><div class="l2">' + esc(s.mo_ta) + '</div></div>';
  }).join('') : '<p class="empty">' + t('noIssue') + '</p>';
  var nutSuCo = '<button class="act red" data-suco="1"><span class="em">🛠️</span><b>' + t('report') + '</b><span>' + t('reportSub') + '</span></button>';
  if (tab === 'nha') {
    h = '<h1>' + t('hello') + ', ' + esc(ten) + '</h1><p class="sub">' + t('sla') + '</p>';
    d.can.forEach(function (c) {
      h += '<div class="hero"><small>' + t('yourApt') + '</small><h2>' + esc(c.ma_can) + '</h2><p>' + esc(c.du_an) + (c.toa ? ' · ' + esc(c.toa) + '-' + esc(c.tang) : '') + '</p>' +
        '<div class="row"><div>' + t('rent') + '<b>' + tien(c.gia_thue) + '</b></div><div>' + t('until') + '<b>' + ngay(c.ngay_ket_thuc) + '</b></div>' +
        (c.tien_coc ? '<div>' + t('deposit') + '<b>' + tien(c.tien_coc) + '</b></div>' : '') + '</div></div>';
    });
    h += chuaTra ? '<button class="note" data-tab-den="tien" style="display:block;width:100%;text-align:left;border:0;cursor:pointer;font:inherit">💳 ' + (en ? chuaTra + ' rent period(s) to pay – tap to view' : 'Có ' + chuaTra + ' kỳ tiền thuê cần thanh toán – bấm để xem') + ' ›</button>'
      : '<div class="note ok">✓ ' + t('paidAll') + '</div>';
    h += '<div class="actions">' + nutSuCo + '<button class="act" data-tab-den="hd"><span class="em">📘</span><b>' + t('guide') + '</b><span>' + t('guideSub') + '</span></button></div>';
    if (d.hotline) {
      var so = d.hotline.replace(/[^\d+]/g, ''), zl = String(d.zalo || d.hotline).replace(/[^\d]/g, '');
      h += '<section class="sec"><h3>' + t('contact') + '</h3><div class="call"><a href="tel:' + esc(so) + '">' + t('call') + ' ' + esc(d.hotline) + '</a>' +
        '<a href="https://zalo.me/' + esc(zl) + '" target="_blank" rel="noopener">' + t('zalo') + '</a></div></section>';
    }
  } else if (tab === 'tien') {
    h = '<h1>' + t('tabRent') + '</h1>';
    d.can.forEach(function (c) { if (d.can.length > 1) h += '<h3 style="margin:14px 0 8px">' + esc(c.ma_can) + '</h3>'; h += veThanhToan(c); });
  } else if (tab === 'suco') {
    h = '<h1>' + t('tabIssue') + '</h1><p class="sub">' + t('sla') + '</p><div class="actions" style="grid-template-columns:1fr">' + nutSuCo + '</div>' +
      '<section class="sec"><h3>' + t('issues') + '</h3>' + dsSuCo + '</section>';
  } else if (tab === 'hd') {
    var hd = d.huong_dan;
    h = '<h1>' + t('guide') + '</h1>' + (hd.length ? hd.map(function (x, i) {
      return '<details class="hd"' + (i === 0 ? ' open' : '') + '><summary>' + esc(en ? x.tieu_de_en : x.tieu_de_vi) + '</summary><div>' + esc(en ? x.noi_dung_en : x.noi_dung_vi) + '</div></details>';
    }).join('') : '<p class="empty">' + t('noGuide') + '</p>');
  } else {
    h = '<h1>' + t('tabSet') + '</h1><p class="sub">' + esc(ten) + ' · ' + t('setSub') + '</p><div id="cdThan"></div>';
  }
  app.innerHTML = h;
  DL.menuDuoi([['nha', '🏠', t('tabHome')], ['tien', '💳', t('tabRent'), chuaTra || ''], ['suco', '🛠️', t('tabIssue')], ['hd', '📘', t('tabGuide')], ['caidat', '⚙️', t('tabSet')]],
    tab, function (x) { S.tab = x; veTrangChu(); });
  if (tab === 'caidat') DL.veCaiDat($('#cdThan'), { app: 'kh', phien: S.phien, en: en, doiMk: function () { moDoiMk(false); }, dangXuat: function () { if (confirm(t('logoutQ'))) dangXuat(); } });
  app.querySelectorAll('[data-suco]').forEach(function (b) { b.onclick = moSuCo; });
  app.querySelectorAll('[data-tab-den]').forEach(function (b) { b.onclick = function () { S.tab = b.dataset.tabDen; veTrangChu(); window.scrollTo(0, 0); }; });
  app.querySelectorAll('[data-copy]').forEach(function (b) {
    b.onclick = function () {
      var v = b.dataset.copy;
      (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast(t('copied') + ': ' + v); }).catch(function () { prompt(t('copy'), v); });
    };
  });
}

// ------------------------------------------------------------ tấm trượt
function moSheet(tieuDe, html) {
  $('#sheetTitle').textContent = tieuDe; $('#sheetForm').innerHTML = html;
  $('#sheet').hidden = false; document.body.style.overflow = 'hidden'; $('.sheet-card').scrollTop = 0;
}
function dongSheet() { $('#sheet').hidden = true; document.body.style.overflow = ''; }
$('#btnDong').onclick = dongSheet;
$('#sheet').addEventListener('click', function (e) { if (e.target.id === 'sheet') dongSheet(); });
$('#btnLamMoi').onclick = function () { taiDuLieu(); };

function moHuongDan() {
  var hd = S.d.huong_dan, en = S.lang === 'en';
  moSheet(t('guide'), hd.length ? hd.map(function (x, i) {
    return '<details class="hd"' + (i === 0 ? ' open' : '') + '><summary>' + esc(en ? x.tieu_de_en : x.tieu_de_vi) + '</summary><div>' + esc(en ? x.noi_dung_en : x.noi_dung_vi) + '</div></details>';
  }).join('') : '<p class="empty">' + t('noGuide') + '</p>');
}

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

function moSuCo() {
  var d = S.d, anh = null;
  var mucDo = ['Khẩn cấp', 'Thường', 'Nhẹ'];
  moSheet(t('report'),
    (d.can.length > 1 ? '<label class="f"><span>' + t('apt') + '</span><select name="ma_can">' + d.can.map(function (c) { return '<option value="' + esc(c.ma_can) + '">' + esc(c.ma_can + ' · ' + c.du_an) + '</option>'; }).join('') + '</select></label>'
      : '<input type="hidden" name="ma_can" value="' + esc(d.can[0].ma_can) + '">') +
    '<div class="f"><span>' + t('level') + '</span><div class="seg">' + mucDo.map(function (m) {
      return '<label><input type="radio" name="muc_do" value="' + m + '"' + (m === 'Thường' ? ' checked' : '') + '><span>' + t('lv')[m] + '</span></label>';
    }).join('') + '</div></div>' +
    '<p class="note hidden" id="ghiChuKhan">' + t('urgentNote') + '</p>' +
    '<label class="f"><span>' + t('what') + ' <i>*</i></span><textarea name="mo_ta" placeholder="' + esc(t('whatHint')) + '"></textarea></label>' +
    '<div class="f"><span>' + t('photo') + '</span><label class="photo"><input type="file" accept="image/*" name="anh"><div class="ph">📷</div><div class="t">' + t('photoHint') + '</div></label></div>' +
    '<p class="err"></p><button class="btn" type="submit">' + t('send') + '</button>');
  var f = $('#sheetForm');
  f.querySelectorAll('input[name=muc_do]').forEach(function (r) { r.onchange = function () { $('#ghiChuKhan').classList.toggle('hidden', r.value !== 'Khẩn cấp'); }; });
  var inp = $('.photo input', f), box = inp.parentNode;
  inp.onchange = function () {
    var file = inp.files[0]; if (!file) return;
    $('.t', box).textContent = t('photoProc');
    nenAnh(file).then(function (a) {
      anh = a; box.classList.add('has'); $('.ph', box).style.backgroundImage = 'url(' + a.url + ')'; $('.ph', box).textContent = ''; $('.t', box).textContent = t('photoOk');
    }).catch(function () { $('.t', box).textContent = t('photoHint'); });
  };
  f.onsubmit = function (e) {
    e.preventDefault();
    var err = $('.err', f), b = $('button[type=submit]', f);
    var du = { ma_can: f.ma_can.value, muc_do: (f.querySelector('input[name=muc_do]:checked') || {}).value, mo_ta: f.mo_ta.value.trim() };
    if (!du.mo_ta) { err.textContent = t('needWhat'); return; }
    if (anh) du.anh = { mime: anh.mime, data: anh.data };
    b.disabled = true; b.textContent = t('saving'); err.textContent = '';
    api('ktBaoSuCo', { d: du }).then(function (r) {
      b.disabled = false; b.textContent = t('send');
      if (!r.ok) { err.textContent = r.thongBao; return; }
      dongSheet(); toast(t('sent')); taiDuLieu(true);
    }).catch(function (e2) { b.disabled = false; b.textContent = t('send'); err.textContent = e2.message; });
  };
}

// ------------------------------------------------------------ khởi động
datNgonNgu(S.lang);
if (S.phien) taiDuLieu(); else manDangNhap();
