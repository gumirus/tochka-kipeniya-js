/* ==========================================================================
   profile.js — личный кабинет «Точка Кипения»
   ========================================================================== */
'use strict';

(() => {

  const SESSION_KEY = 'tk_session';
  const USERS_KEY = 'tk_users';
  const BOOKINGS_KEY = 'tk_bookings';
  const REVIEWS_KEY = 'tk_reviews';

  let session = null;
  let isAdminMode = false;

  /* ---------- Инициализация ---------- */
  function init() {
    session = App.storage.get(SESSION_KEY, null);

    /* Админ тоже может смотреть профиль — не выкидываем.
       Вместо перекидки показываем ссылку «В админку». */
    let isAdmin = false;
    if (session) {
      const users = App.storage.get(USERS_KEY, []);
      const me = users.find(u =>
        (u.login || '').toLowerCase() === (session.login || '').toLowerCase());
      isAdmin = !!(me && me.role === 'admin');
    }
    isAdminMode = isAdmin;


    if (!session) {
      document.getElementById('guestView').style.display = '';
      document.getElementById('profileView').style.display = 'none';
      const logout = document.getElementById('logoutBtn');
      if (logout) logout.textContent = 'Войти';
      if (logout) logout.href = 'login.html';
      bindGuestLogin();
      return;
    }

    document.getElementById('guestView').style.display = 'none';
    document.getElementById('profileView').style.display = '';

    fillUser();
    bindAvatarUpload();
    bindTabs();
    renderBookings();
    renderOrders();
    renderReviews();
    activateTabFromUrl();
    bindNewBooking();
    fillSettings();
    bindSettings();
    bindLogout();
    bindDeleteAccount();
  }

  /* ---------- Данные пользователя ---------- */
  function currentUser() {
    return App.storage.get(USERS_KEY, []).find(u =>
      u.login.toLowerCase() === (session.login || '').toLowerCase()) || null;
  }

  function fillUser() {
    const user = currentUser();
    const name = user?.name
      || (isAdminMode ? 'Администратор' : (session.name || 'Гость'));
    const email = session.login || '';
    const since = user?.created ? App.formatDate(user.created.slice(0, 10)) : '';

    document.getElementById('userName').textContent = name;
    document.getElementById('userEmail').textContent = email;
    document.getElementById('userSince').textContent = since ? 'С нами с ' + since : '';

    /* Админу — ссылка в панель управления (без принудительного перекидывания) */
    if (isAdminMode) {
      const emailEl = document.getElementById('userEmail');
      if (emailEl && !document.getElementById('toAdminLink')) {
        const a = document.createElement('a');
        a.id = 'toAdminLink';
        a.href = 'admin.html';
        a.className = 'to-admin-link';
        a.textContent = '⚙ В панель управления';
        emailEl.insertAdjacentElement('afterend', a);
      }
    }
    const bioEl = document.getElementById('userBio');
    if (bioEl) {
      bioEl.textContent = user?.bio || '';
      bioEl.style.display = user?.bio ? '' : 'none';
    }

    const initial = name.trim()[0]?.toUpperCase() || '?';
    const photoHtml = user?.avatar
      ? `<img src="${user.avatar}" alt="${App.escapeHtml(name)}">`
      : initial;

    /* Аватар в шапке */
    const avatar = document.getElementById('avatar');
    if (avatar) {
      avatar.innerHTML = photoHtml;
      avatar.classList.toggle('has-photo', !!user?.avatar);
    }

    /* Аватар в форме редактирования */
    const editAvatar = document.getElementById('editAvatar');
    if (editAvatar) {
      editAvatar.innerHTML = photoHtml;
      editAvatar.classList.toggle('has-photo', !!user?.avatar);
    }

    /* Кнопка «Удалить фото» */
    const removeBtn = document.getElementById('removePhoto');
    if (removeBtn) removeBtn.style.display = user?.avatar ? '' : 'none';
  }

  /* ---------- Загрузка фото профиля ---------- */
  function bindAvatarUpload() {
    const input = document.getElementById('avatarInput');
    if (!input) return;

    /* Удалить фото */
    const removeBtn = document.getElementById('removePhoto');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        if (!confirm('Удалить фото профиля?')) return;
        const users = App.storage.get(USERS_KEY, []);
        const idx = users.findIndex(u =>
          u.login.toLowerCase() === (session.login || '').toLowerCase());
        if (idx === -1) return;
        delete users[idx].avatar;
        App.storage.set(USERS_KEY, users);
        fillUser();
        App.toast('Фото удалено');
      });
    }

    input.addEventListener('change', e => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.type.startsWith('image/')) {
        App.toast('Выберите изображение', 'error');
        return;
      }
      if (file.size > 3 * 1024 * 1024) {
        App.toast('Файл больше 3 МБ', 'error');
        return;
      }

      const reader = new FileReader();
      reader.onload = ev => {
        const dataUrl = ev.target.result;

        /* Сжимаем до 300×300, чтобы не раздувать localStorage */
        const img = new Image();
        img.onload = () => {
          const size = 300;
          const canvas = document.createElement('canvas');
          canvas.width = size;
          canvas.height = size;
          const ctx = canvas.getContext('2d');

          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;
          ctx.drawImage(img, sx, sy, side, side, 0, 0, size, size);

          const compressed = canvas.toDataURL('image/jpeg', 0.85);

          const users = App.storage.get(USERS_KEY, []);
          const idx = users.findIndex(u =>
            u.login.toLowerCase() === (session.login || '').toLowerCase());
          if (idx === -1) { App.toast('Пользователь не найден', 'error'); return; }

          users[idx].avatar = compressed;
          const ok = App.storage.set(USERS_KEY, users);
          if (!ok) { App.toast('Не удалось сохранить фото', 'error'); return; }

          fillUser();
          App.toast('Фото обновлено');
        };
        img.onerror = () => App.toast('Не удалось прочитать изображение', 'error');
        img.src = dataUrl;
      };
      reader.onerror = () => App.toast('Ошибка чтения файла', 'error');
      reader.readAsDataURL(file);
    });
  }

  /* ---------- Вкладки ---------- */
  function bindTabs() {
    document.querySelectorAll('.profile-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
        document.querySelectorAll('.profile-panel').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
      });
    });
  }

  /* ---------- Вход без пароля: по контакту или номеру заказа ---------- */

  /** Приводит телефон к виду +7 (999) 123-45-67, почту — к нижнему регистру */
  function normalizeContact(raw) {
    const v = (raw || '').trim();
    if (!v) return '';
    if (v.includes('@')) return v.toLowerCase();
    let d = v.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    if (d.length === 11 && d[0] === '7') {
      return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
    }
    return v;
  }

  function bindGuestLogin() {
    const btn = document.getElementById('guestLoginBtn');
    const input = document.getElementById('guestContact');
    const err = document.getElementById('guestError');
    if (!btn || !input) return;

    function fail(msg) {
      if (!err) return;
      err.textContent = msg;
      err.hidden = false;
      input.classList.add('guest-input-error');
    }

    function tryLogin() {
      const norm = normalizeContact(input.value);
      if (!norm) { fail('Введите телефон или почту'); return; }

      const users = App.storage.get(USERS_KEY, []);
      const orders = App.storage.get('tk_orders', []);

      // 1. Есть аккаунт с таким контактом
      let user = users.find(u =>
        (u.login || '').toLowerCase() === norm.toLowerCase() ||
        (u.contact || '').toLowerCase() === norm.toLowerCase());

      // 2. Аккаунта нет, но есть заказы с этим контактом — создаём аккаунт
      if (!user) {
        const hasOrders = orders.some(o =>
          (o.login || '').toLowerCase() === norm.toLowerCase() ||
          (o.contact || '').toLowerCase() === norm.toLowerCase());
        if (hasOrders) {
          user = {
            name: 'Клиент', login: norm, contact: norm,
            contactKind: norm.includes('@') ? 'email' : 'phone',
            created: new Date().toISOString(), auto: true
          };
          users.push(user);
          App.storage.set(USERS_KEY, users);
        }
      }

      if (!user) {
        fail('Такого контакта у нас нет. Проверьте написание или оформите заказ.');
        return;
      }

      App.storage.set(SESSION_KEY, { name: user.name, login: user.login });
      App.toast('Добро пожаловать!');
      setTimeout(() => location.reload(), 400);
    }

    btn.addEventListener('click', tryLogin);
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); tryLogin(); }
    });
    input.addEventListener('input', () => {
      if (err) err.hidden = true;
      input.classList.remove('guest-input-error');
    });

    /* Поиск по номеру заказа */
    const orderBtn = document.getElementById('guestOrderBtn');
    const orderInput = document.getElementById('guestOrderNo');
    if (!orderBtn || !orderInput) return;

    function findByNumber() {
      const num = (orderInput.value || '').trim().replace(/^№/, '');
      if (!num) { fail('Введите номер заказа'); orderInput.focus(); return; }
      const orders = App.storage.get('tk_orders', []);
      const order = orders.find(o => String(o.id) === num);
      if (!order) {
        fail(`Заказ №${num} не найден в этом браузере. Заказы хранятся на устройстве, где их оформляли.`);
        return;
      }
      // Показываем заказ без создания аккаунта
      showOrderTicket(order);
    }

    orderBtn.addEventListener('click', findByNumber);
    orderInput.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); findByNumber(); }
    });
  }

  /** Показывает один заказ на месте формы входа */
  function showOrderTicket(order) {
    const guest = document.getElementById('guestView');
    if (!guest) return;
    const card = guest.querySelector('.guest-card');
    const items = (order.items || []).map(i =>
      `<div class="po-item"><span>${App.escapeHtml(i.name)} × ${i.qty}</span>
        <span>${App.formatPrice(i.price * i.qty)}</span></div>`).join('');

    card.innerHTML = `
      <div class="guest-icon">🧾</div>
      <h2>Заказ №${order.id}</h2>
      <p class="ticket-status">${order.status || 'Принят'} · ${App.formatDate((order.created || '').slice(0, 10))}</p>
      <div class="ticket-items">${items}</div>
      <div class="ticket-total">Итого: <strong>${App.formatPrice(order.total)}</strong></div>
      <p class="ticket-hint">Чтобы видеть этот заказ всегда, укажите контакт при следующем заказе.</p>
      <a href="menu.html" class="btn">В меню</a>`;
  }
  function activateTabFromUrl() {
    const tab = new URLSearchParams(location.search).get('tab');
    if (!tab) return;
    const btn = document.querySelector(`.profile-tab[data-tab="${tab}"]`);
    if (!btn) return;
    document.querySelectorAll('.profile-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.profile-panel').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('panel-' + tab)?.classList.add('active');
  }

  /* ---------- Бронирования ---------- */
  function renderBookings() {
    const box = document.getElementById('bookingsList');
    if (!box) return;

    const bookings = App.storage.get(BOOKINGS_KEY, []);
    const myName = (currentUser()?.name || session.name || '').trim().toLowerCase();
    const mine = bookings.filter(b => !b.name || b.name.trim().toLowerCase() === myName);

    if (!mine.length) {
      box.innerHTML = `
        <div class="empty-block">
          <div class="empty-icon">📅</div>
          <h3>Пока нет бронирований</h3>
          <p>Забронируйте столик на главной странице</p>
          <a href="index.html#booking" class="btn">Забронировать</a>
        </div>`;
      return;
    }

    const zones = { dining: 'Основной зал', terrace: 'Терраса', vip: 'VIP-зона' };
    mine.sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time));

    box.innerHTML = mine.map(b => `
      <div class="profile-booking">
        <div class="pb-left">
          <div class="pb-date">${App.formatDate(b.date)}, ${b.time}</div>
          <div class="pb-meta">${b.guests} ${App.plural(b.guests,'гость','гостя','гостей')} ·
            ${zones[b.zone] || b.zone}</div>
          ${b.comment ? `<div class="pb-comment">${App.escapeHtml(b.comment)}</div>` : ''}
        </div>
        <div class="pb-right">
          <span class="pb-status">Подтверждено</span>
          <button type="button" class="btn-remove" data-id="${b.id}">Отменить</button>
        </div>
      </div>`).join('');

    box.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Отменить бронирование?')) return;
        const left = App.storage.get(BOOKINGS_KEY, []).filter(x => x.id !== Number(btn.dataset.id));
        App.storage.set(BOOKINGS_KEY, left);
        renderBookings();
        App.toast('Бронирование отменено');
      });
    });
  }

  /* ---------- Отзывы ---------- */
  function renderReviews() {
    const box = document.getElementById('reviewsList');
    if (!box) return;

    const own = App.storage.get(REVIEWS_KEY, []);
    if (!own.length) {
      box.innerHTML = `
        <div class="empty-block">
          <div class="empty-icon">💬</div>
          <h3>Вы ещё не оставляли отзывов</h3>
          <p>Поделитесь впечатлением о блюдах</p>
          <a href="reviews.html" class="btn">Оставить отзыв</a>
        </div>`;
      return;
    }

    box.innerHTML = own
      .sort((a, b) => b.date.localeCompare(a.date))
      .map(r => `
        <div class="profile-review">
          <div class="pr-head">
            <div>
              <strong>${App.escapeHtml(r.author)}</strong>
              ${r.dishName ? `<div class="pr-dish">о блюде «${App.escapeHtml(r.dishName)}»</div>` : ''}
            </div>
            <div class="pr-right">
              <div class="pr-stars">${'★'.repeat(r.rating)}${'☆'.repeat(5 - r.rating)}</div>
              <div class="pr-date">${App.formatDate(r.date)}</div>
            </div>
          </div>
          <p class="pr-text">${App.escapeHtml(r.text)}</p>
          <button type="button" class="btn-remove" data-id="${r.id}">Удалить</button>
        </div>`).join('');

    box.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Удалить отзыв?')) return;
        App.storage.set(REVIEWS_KEY, own.filter(r => r.id !== Number(btn.dataset.id)));
        renderReviews();
        App.toast('Отзыв удалён');
      });
    });
  }

  /* ---------- Настройки ---------- */
  function fillSettings() {
    const user = currentUser();
    document.getElementById('setName').value = user?.name || session.name || '';
    document.getElementById('setEmail').value = session.login || '';
    document.getElementById('setPhone').value = user?.phone || '';
    document.getElementById('setBio').value = user?.bio || '';
  }

  function bindSettings() {
    const form = document.getElementById('settingsForm');
    if (!form) return;

    form.addEventListener('submit', e => {
      e.preventDefault();
      const name = document.getElementById('setName').value.trim();
      const phone = document.getElementById('setPhone').value.trim();
      const bio = document.getElementById('setBio').value.trim();

      if (name.length < 2) { App.toast('Имя слишком короткое', 'error'); return; }
      if (bio.length > 500) { App.toast('«О себе» — не более 500 символов', 'error'); return; }

      const users = App.storage.get(USERS_KEY, []);
      const idx = users.findIndex(u => u.login.toLowerCase() === (session.login || '').toLowerCase());
      if (idx === -1) { App.toast('Пользователь не найден', 'error'); return; }

      users[idx].name = name;
      users[idx].phone = phone;
      users[idx].bio = bio;
      App.storage.set(USERS_KEY, users);

      session.name = name;
      App.storage.set(SESSION_KEY, session);

      fillUser();
      App.toast('Профиль обновлён');
    });
  }

  /* ---------- Выход ---------- */
  function bindLogout() {
    const logout = document.getElementById('logoutBtn');
    if (!logout) return;
    logout.addEventListener('click', e => {
      e.preventDefault();
      localStorage.removeItem(SESSION_KEY);
      App.toast('Вы вышли из аккаунта');
      setTimeout(() => location.href = 'index.html', 700);
    });
  }

  /* ---------- Удаление аккаунта ---------- */
  function bindDeleteAccount() {
    const btn = document.getElementById('deleteAccount');
    if (!btn) return;

    btn.addEventListener('click', () => {
      if (!confirm('Удалить аккаунт? Это действие необратимо.')) return;
      if (!confirm('Точно удалить? Все брони и отзывы будут потеряны.')) return;

      const users = App.storage.get(USERS_KEY, [])
        .filter(u => u.login.toLowerCase() !== (session.login || '').toLowerCase());
      App.storage.set(USERS_KEY, users);
      localStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(BOOKINGS_KEY);
      localStorage.removeItem(REVIEWS_KEY);

      App.toast('Аккаунт удалён');
      setTimeout(() => location.href = 'index.html', 900);
    });
  }


  /* ---------- Новое бронирование из профиля ---------- */
  function bindNewBooking() {
    const btn = document.getElementById('newBookingBtn');
    const modal = document.getElementById('bookingModal');
    const form = document.getElementById('modalBookingForm');
    if (!btn || !modal || !form) return;

    const dateInput = document.getElementById('mDate');
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;

    const open = () => {
      modal.classList.add('active');
      document.body.style.overflow = 'hidden';
    };
    const close = () => {
      modal.classList.remove('active');
      document.body.style.overflow = '';
    };

    btn.addEventListener('click', open);
    document.getElementById('closeBookingModal').addEventListener('click', close);
    modal.addEventListener('click', e => { if (e.target === modal) close(); });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && modal.classList.contains('active')) close();
    });

    form.addEventListener('submit', e => {
      e.preventDefault();

      const date = document.getElementById('mDate').value;
      const time = document.getElementById('mTime').value;
      const guests = Number(document.getElementById('mGuests').value);

      if (!date || date < today) { App.toast('Выберите корректную дату', 'error'); return; }
      if (!time) { App.toast('Укажите время', 'error'); return; }
      if (guests < 1 || guests > 20) { App.toast('Гостей от 1 до 20', 'error'); return; }

      const booking = {
        id: Date.now(),
        name: currentUser()?.name || session.name || 'Гость',
        phone: currentUser()?.phone || '',
        date, time, guests,
        zone: document.getElementById('mZone').value,
        comment: document.getElementById('mComment').value.trim()
      };

      const list = App.storage.get(BOOKINGS_KEY, []);
      App.storage.set(BOOKINGS_KEY, [...list, booking]);

      form.reset();
      dateInput.value = today;
      close();
      renderBookings();
      App.toast('Столик забронирован!');
    });
  }

  /* ---------- Мои заказы ---------- */
  function renderOrders() {
    const box = document.getElementById('ordersList');
    if (!box) return;

    const all = App.storage.get('tk_orders', []);
    const login = (session?.login || '').toLowerCase();

    // Свои заказы (по контакту)
    const mine = all.filter(o => {
      const ol = (o.login || '').toLowerCase();
      if (login) return ol === login;
      return !ol;
    });
    // Гостевые заказы без контакта — показываем тоже, с меткой
    const unlinked = login ? all.filter(o => !o.login) : [];
    const orders = [...mine, ...unlinked];

    const bannerHtml = unlinked.length ? `
      <div class="orders-banner">
        <div class="ob-text">
          <strong>Есть ${unlinked.length} ${App.plural(unlinked.length,'заказ','заказа','заказов')} без контакта</strong>
          <span>Оформили как гость. Привязать к вашему аккаунту?</span>
        </div>
        <button type="button" class="ob-btn" id="linkGuestOrders">Привязать</button>
      </div>` : '';

    if (!orders.length) {
      box.innerHTML = bannerHtml + `
        <div class="empty-block">
          <div class="empty-icon">🛒</div>
          <h3>Заказов пока нет</h3>
          <p>Выберите блюда в меню и оформите заказ</p>
          <a href="menu.html" class="btn">Перейти в меню</a>
        </div>`;
      bindLinkGuest(box);
      return;
    }

    box.innerHTML = bannerHtml + orders
      .sort((a, b) => (b.created || '').localeCompare(a.created || ''))
      .map(o => `
        <div class="profile-order">
          <div class="po-head">
            <div class="po-number">Заказ №${o.id}</div>
            <div class="po-marks">
              ${!o.login ? '<span class="po-guest">без контакта</span>' : ''}
              <span class="po-status">${o.status || 'Принят'}</span>
            </div>
          </div>
          <div class="po-items">
            ${(o.items || []).map(i => `
              <div class="po-item">
                <span>${App.escapeHtml(i.name)} × ${i.qty}</span>
                <span>${App.formatPrice(i.price * i.qty)}</span>
              </div>`).join('')}
          </div>
          <div class="po-total">Итого: <strong>${App.formatPrice(o.total)}</strong></div>
        </div>`).join('');

    bindLinkGuest(box);
  }

  /** Кнопка «Привязать» гостевые заказы к текущему аккаунту */
  function bindLinkGuest(box) {
    const btn = box.querySelector('#linkGuestOrders');
    if (!btn) return;
    btn.addEventListener('click', () => {
      const all = App.storage.get('tk_orders', []);
      let n = 0;
      all.forEach(o => {
        if (!o.login) {
          o.login = session.login;
          o.contact = session.login;
          o.user = session.name || 'Клиент';
          n++;
        }
      });
      App.storage.set('tk_orders', all);
      App.toast(`Привязано ${n} ${App.plural(n,'заказ','заказа','заказов')}`, 'success');
      renderOrders();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
