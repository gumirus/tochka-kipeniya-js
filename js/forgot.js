/* ==========================================================================
   forgot.js — восстановление пароля (локальная версия)
   ========================================================================== */
'use strict';

(() => {

  const USERS_KEY = 'tk_users';
  const SESSION_KEY = 'tk_session';

  function setError(field, msg) {
    const err = field.closest('.field')?.querySelector('.field-error');
    field.classList.toggle('invalid', !!msg);
    if (err) err.textContent = msg || '';
    return !msg;
  }

  /* Простой хеш — только чтобы пароль не лежал открытым в localStorage */
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return 'h' + Math.abs(h).toString(36);
  }

  function showResetForm(user) {
    const card = document.querySelector('.auth-card');
    card.innerHTML = `
      <h1>Новый пароль</h1>
      <p class="auth-sub">Аккаунт: ${App.escapeHtml(user.login)}</p>
      <form id="resetForm" novalidate>
        <div class="field">
          <label for="rPass">Новый пароль</label>
          <input type="password" id="rPass" placeholder="Минимум 6 символов" required>
          <div class="field-error"></div>
        </div>
        <div class="field">
          <label for="rPass2">Повторите пароль</label>
          <input type="password" id="rPass2" placeholder="Ещё раз" required>
          <div class="field-error"></div>
        </div>
        <button type="submit" class="btn btn-block">Сохранить пароль</button>
      </form>`;

    document.getElementById('resetForm').addEventListener('submit', e => {
      e.preventDefault();
      const p1 = document.getElementById('rPass');
      const p2 = document.getElementById('rPass2');

      let ok = true;
      if (p1.value.length < 6) ok = setError(p1, 'Минимум 6 символов') && ok;
      else setError(p1, '');
      if (p1.value !== p2.value) ok = setError(p2, 'Пароли не совпадают') && ok;
      else setError(p2, '');

      if (!ok) return;

      const users = App.storage.get(USERS_KEY, []);
      const idx = users.findIndex(u => u.login.toLowerCase() === user.login.toLowerCase());
      if (idx === -1) { App.toast('Пользователь не найден', 'error'); return; }

      users[idx].password = hash(p1.value);
      App.storage.set(USERS_KEY, users);

      App.toast('Пароль изменён', 'success');
      setTimeout(() => location.href = 'login.html', 900);
    });
  }

  function init() {
    const form = document.getElementById('forgotForm');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();
      const email = document.getElementById('fEmail');

      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) {
        setError(email, 'Введите корректный email');
        return;
      }
      setError(email, '');

      const users = App.storage.get(USERS_KEY, []);
      const user = users.find(u =>
        u.login.toLowerCase() === email.value.trim().toLowerCase());

      if (!user) {
        setError(email, 'Аккаунт с таким email не найден');
        return;
      }

      showResetForm(user);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
