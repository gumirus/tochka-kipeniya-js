/* ==========================================================================
   auth.js — демо-авторизация и регистрация (localStorage)
   ========================================================================== */
'use strict';

(() => {

  const USERS_KEY = 'tk_users';
  const SESSION_KEY = 'tk_session';

  function users() { return App.storage.get(USERS_KEY, []); }

  function saveUsers(list) { return App.storage.set(USERS_KEY, list); }

  /* Простой хеш (демо; в реальном проекте — bcrypt на сервере) */
  function hash(str) {
    let h = 0;
    for (let i = 0; i < str.length; i++) {
      h = ((h << 5) - h + str.charCodeAt(i)) | 0;
    }
    return 'h' + Math.abs(h).toString(36);
  }

  function fieldError(input, msg) {
    const field = input.closest('.field');
    if (!field) return;
    field.classList.toggle('has-error', !!msg);
    if (msg) field.querySelector('.field-error').textContent = msg;
  }

  /* ---------- Вход ---------- */
  function initLogin() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();
      const login = document.getElementById('loginEmail');
      const pass = document.getElementById('loginPassword');

      fieldError(login, '');
      fieldError(pass, '');

      if (!login.value.trim()) { fieldError(login, 'Введите email или телефон'); return; }
      if (!pass.value) { fieldError(pass, 'Введите пароль'); return; }

      const found = users().find(u =>
        u.login.toLowerCase() === login.value.trim().toLowerCase() &&
        u.password === hash(pass.value));

      if (!found) { App.toast('Неверный логин или пароль', 'error'); return; }

      App.storage.set(SESSION_KEY, { name: found.name, login: found.login });
      App.toast('Добро пожаловать, ' + found.name + '!');
      setTimeout(() => location.href = 'profile.html', 900);
    });

    /* Ссылка «Зарегистрироваться» открывает модалку регистрации */
    const regLink = document.getElementById('registerLink');
    if (regLink) {
      regLink.addEventListener('click', e => {
        e.preventDefault();
        showRegisterModal();
      });
    }
  }

  /* ---------- Регистрация (модалка) ---------- */
  function showRegisterModal() {
    let overlay = document.getElementById('regModal');
    if (overlay) { overlay.classList.add('active'); return; }

    overlay = document.createElement('div');
    overlay.id = 'regModal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.55);display:grid;place-items:center;padding:20px;z-index:2000;';
    overlay.innerHTML = `
      <div style="background:#fff;padding:34px;border-radius:12px;max-width:420px;width:100%">
        <h2 style="font-family:var(--font-heading,serif);font-size:26px;margin-bottom:18px">Регистрация</h2>
        <form id="regForm" novalidate>
          <div class="field" style="margin-bottom:14px">
            <label style="display:block;font-size:12px;font-weight:600;text-transform:uppercase;margin-bottom:6px">Имя</label>
            <input type="text" id="regName" style="width:100%;padding:11px 13px;border:1px solid #E8E0D6;border-radius:6px;font-size:15px">
            <div class="field-error" style="color:#C62828;font-size:12px;display:none"></div>
          </div>
          <div class="field" style="margin-bottom:14px">
            <label style="display:block;font-size:12px;font-weight:600;text-transform:uppercase;margin-bottom:6px">Email</label>
            <input type="email" id="regEmail" style="width:100%;padding:11px 13px;border:1px solid #E8E0D6;border-radius:6px;font-size:15px">
            <div class="field-error" style="color:#C62828;font-size:12px;display:none"></div>
          </div>
          <div class="field" style="margin-bottom:14px">
            <label style="display:block;font-size:12px;font-weight:600;text-transform:uppercase;margin-bottom:6px">Пароль</label>
            <input type="password" id="regPass" style="width:100%;padding:11px 13px;border:1px solid #E8E0D6;border-radius:6px;font-size:15px">
            <div class="field-error" style="color:#C62828;font-size:12px;display:none"></div>
          </div>
          <button type="submit" class="btn btn-block" style="width:100%">Создать аккаунт</button>
        </form>
        <div style="text-align:center;margin-top:14px">
          <a href="#" id="closeReg" style="color:#7A7A7A;font-size:13px">Отмена</a>
        </div>
      </div>`;
    document.body.appendChild(overlay);

    overlay.querySelector('#closeReg').addEventListener('click', e => {
      e.preventDefault();
      overlay.remove();
    });

    overlay.querySelector('#regForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = overlay.querySelector('#regName');
      const email = overlay.querySelector('#regEmail');
      const pass = overlay.querySelector('#regPass');

      [name, email, pass].forEach(i => {
        i.style.borderColor = '#E8E0D6';
        const err = i.parentElement.querySelector('.field-error');
        if (err) err.style.display = 'none';
      });

      let ok = true;
      if (name.value.trim().length < 2) {
        name.style.borderColor = '#C62828';
        name.parentElement.querySelector('.field-error').textContent = 'Укажите имя';
        name.parentElement.querySelector('.field-error').style.display = 'block';
        ok = false;
      }
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value.trim())) {
        email.style.borderColor = '#C62828';
        email.parentElement.querySelector('.field-error').textContent = 'Неверный email';
        email.parentElement.querySelector('.field-error').style.display = 'block';
        ok = false;
      }
      if (pass.value.length < 6) {
        pass.style.borderColor = '#C62828';
        pass.parentElement.querySelector('.field-error').textContent = 'Минимум 6 символов';
        pass.parentElement.querySelector('.field-error').style.display = 'block';
        ok = false;
      }
      if (!ok) return;

      const list = users();
      if (list.some(u => u.login.toLowerCase() === email.value.trim().toLowerCase())) {
        App.toast('Пользователь с таким email уже есть', 'error');
        return;
      }

      list.push({
        name: name.value.trim(),
        login: email.value.trim(),
        password: hash(pass.value),
        role: 'user',
        created: new Date().toISOString()
      });
      saveUsers(list);

      App.storage.set(SESSION_KEY, { name: name.value.trim(), login: email.value.trim() });
      App.toast('Аккаунт создан!');
      overlay.remove();
      setTimeout(() => location.href = 'profile.html', 900);
    });
  }


  /* ---------- Демо-вход администратором ---------- */
  function initDemoAdmin() {
    const link = document.getElementById('demoAdmin');
    if (!link) return;

    link.addEventListener('click', e => {
      e.preventDefault();

      const users = App.storage.get('tk_users', []);
      let admin = users.find(u => u.role === 'admin');

      if (!admin) {
        admin = {
          name: '',
          login: 'admin@beanscene.ru',
          password: hash('admin123'),
          role: 'admin',
          phone: '',
          bio: '',
          created: new Date().toISOString()
        };
        users.push(admin);
        App.storage.set('tk_users', users);
      }

      App.storage.set('tk_session', { name: admin.name, login: admin.login });
      location.href = 'admin.html';
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLogin();
    initDemoAdmin();
  });
})();
