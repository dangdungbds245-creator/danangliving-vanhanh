/* DanangLiving – hộp "Đổi mật khẩu" dùng chung cho 4 app.
 * DLDoiMatKhau({ gui: function (mkCu, mkMoi) -> Promise<{ok, thongBao}>, en: false, nhac: false })
 *   nhac = true: vừa đăng nhập bằng mật khẩu được cấp → mời đổi (có nút "Để sau").
 */
(function () {
  var CSS = '.dlmk{position:fixed;inset:0;z-index:100;background:rgba(20,26,40,.6);display:flex;align-items:flex-end;justify-content:center;font-family:"Be Vietnam Pro",system-ui,-apple-system,sans-serif}' +
    '@media(min-width:640px){.dlmk{align-items:center}}' +
    '.dlmk form{background:#fff;color:#1f2a44;width:100%;max-width:440px;border-radius:20px 20px 0 0;padding:22px 18px calc(22px + env(safe-area-inset-bottom))}' +
    '@media(min-width:640px){.dlmk form{border-radius:20px}}' +
    '.dlmk h2{margin:0 0 4px;font-size:21px}.dlmk p{color:#6b7385;font-size:14px;margin:0 0 16px}' +
    '.dlmk label{display:block;margin:0 0 14px}.dlmk label span{display:block;font-weight:600;font-size:14px;margin-bottom:6px}' +
    '.dlmk input{width:100%;box-sizing:border-box;border:1px solid #e4ddd0;border-radius:12px;padding:12px 13px;font-size:16px;outline:none;font-family:inherit}' +
    '.dlmk input:focus{border-color:#a8834a;box-shadow:0 0 0 3px rgba(168,131,74,.15)}' +
    '.dlmk button{display:block;width:100%;border:0;border-radius:14px;padding:15px;font-size:16px;font-weight:700;background:#1f2a44;color:#fff;cursor:pointer;margin-top:6px;font-family:inherit}' +
    '.dlmk button.g{background:transparent;color:#1f2a44;border:1px solid #e4ddd0;margin-top:10px}.dlmk button[disabled]{opacity:.6}' +
    '.dlmk .e{color:#b23b3b;font-size:14px;min-height:20px;margin:8px 0 0}.dlmk .ok{color:#2f7d5b;font-weight:600;font-size:15px;margin:6px 0 0}';
  var VI = { t: 'Đổi mật khẩu', nhac: 'Bạn đang dùng mật khẩu do DanangLiving cấp. Nên đổi sang mật khẩu riêng của bạn.', sub: 'Mật khẩu mới ít nhất 6 ký tự.',
    cu: 'Mật khẩu hiện tại', moi: 'Mật khẩu mới', moi2: 'Nhập lại mật khẩu mới', luu: 'Đổi mật khẩu', sau: 'Để sau', dong: 'Đóng',
    dang: 'Đang lưu…', it: 'Mật khẩu mới cần ít nhất 6 ký tự.', khac: 'Hai lần nhập mật khẩu mới chưa giống nhau.', xong: '✓ Đã đổi mật khẩu.' };
  var EN = { t: 'Change password', nhac: 'You are using a password issued by DanangLiving. Please change it to your own.', sub: 'At least 6 characters.',
    cu: 'Current password', moi: 'New password', moi2: 'Repeat new password', luu: 'Change password', sau: 'Later', dong: 'Close',
    dang: 'Saving…', it: 'New password must be at least 6 characters.', khac: 'New passwords do not match.', xong: '✓ Password changed.' };

  window.DLDoiMatKhau = function (o) {
    var L = o.en ? EN : VI;
    if (!document.getElementById('dlmkCss')) { var st = document.createElement('style'); st.id = 'dlmkCss'; st.textContent = CSS; document.head.appendChild(st); }
    var w = document.createElement('div'); w.className = 'dlmk';
    w.innerHTML = '<form autocomplete="on"><h2>' + L.t + '</h2><p>' + (o.nhac ? L.nhac + ' ' : '') + L.sub + '</p>' +
      '<label><span>' + L.cu + '</span><input type="password" name="cu" autocomplete="current-password" required></label>' +
      '<label><span>' + L.moi + '</span><input type="password" name="moi" autocomplete="new-password" minlength="6" required></label>' +
      '<label><span>' + L.moi2 + '</span><input type="password" name="moi2" autocomplete="new-password" required></label>' +
      '<button type="submit">' + L.luu + '</button><p class="e"></p><button type="button" class="g">' + (o.nhac ? L.sau : L.dong) + '</button></form>';
    document.body.appendChild(w);
    var f = w.querySelector('form'), e = f.querySelector('.e'), b = f.querySelector('button[type=submit]');
    var dong = function () { w.remove(); };
    f.querySelector('.g').onclick = dong;
    w.onclick = function (ev) { if (ev.target === w) dong(); };
    f.onsubmit = function (ev) {
      ev.preventDefault(); e.textContent = '';
      if (f.moi.value.length < 6) { e.textContent = L.it; return; }
      if (f.moi.value !== f.moi2.value) { e.textContent = L.khac; return; }
      b.disabled = true; b.textContent = L.dang;
      Promise.resolve(o.gui(f.cu.value, f.moi.value)).then(function (r) {
        b.disabled = false; b.textContent = L.luu;
        if (!r || !r.ok) { e.textContent = (r && r.thongBao) || 'Có lỗi, vui lòng thử lại.'; return; }
        f.innerHTML = '<h2>' + L.t + '</h2><p class="ok">' + L.xong + '</p><button type="button">' + L.dong + '</button>';
        f.querySelector('button').onclick = dong;
      }).catch(function (x) { b.disabled = false; b.textContent = L.luu; e.textContent = x.message; });
    };
    setTimeout(function () { f.cu.focus(); }, 50);
  };
})();
