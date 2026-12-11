/* ==========================================================================
   admin.js — панель управления «Точка Кипения»
   Ванильный JS, данные в localStorage
   ========================================================================== */
'use strict';

(() => {

  /* ---------- Ключи хранилища ---------- */
  const K = {
    session: 'tk_session',
    users: 'tk_users',
    menu: 'tk_menu',          // переопределение блюд из админки
    orders: 'tk_orders',
    bookings: 'tk_bookings',
    reviews: 'tk_reviews',
    team: 'tk_team',
    promos: 'tk_promos',
    news: 'tk_news'
  };

  const STATE = {
    section: 'dashboard',
    dishes: [],       // базовые из JSON
    team: [],         // базовые из JSON
    session: null,
    user: null
  };

  /* ---------- Утилиты ---------- */
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];

  const esc = s => String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  const rub = n => Number(n || 0).toLocaleString('ru-RU') + ' ₽';

  const dateFmt = iso => {
    if (!iso) return '—';
    const d = new Date(iso.length <= 10 ? iso + 'T12:00:00' : iso);
    if (isNaN(d)) return iso;
    return d.toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const dtFmt = iso => {
    if (!iso) return '—';
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleString('ru-RU', {
      day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit'
    });
  };

  const get = (key, def) => {
    try {
      const v = localStorage.getItem(key);
      return v ? JSON.parse(v) : def;
    } catch (e) { return def; }
  };

  const set = (key, val) => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
      return true;
    } catch (e) {
      toast('Не удалось сохранить: хранилище переполнено', 'error');
      return false;
    }
  };

  function toast(msg, type = '') {
    let el = document.querySelector('.admin-toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'admin-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.className = 'admin-toast show ' + type;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 2600);
  }

  /* ---------- Модалка ---------- */
  function openModal(title, html) {
    $('#adminModalTitle').textContent = title;
    $('#adminModalBody').innerHTML = html;
    $('#adminModal').classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    $('#adminModal').classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ---------- Данные ---------- */
  function menuDishes() {
    const custom = get(K.menu, null);
    if (custom) return custom;
    return STATE.dishes;
  }

  function saveDishes(list) {
    set(K.menu, list);
  }

  function teamList() {
    const custom = get(K.team, null);
    return custom || STATE.team;
  }

  function promoList() {
    return get(K.promos, PROMOS_DEFAULT);
  }

  const PROMOS_DEFAULT = [
    { id: 1, title: 'Новогодний сет', text: 'Пять блюд + бокал шампанского для двоих — 4 990 ₽', badge: '🎄 Новогоднее', meta: 'с 20 декабря по 14 января' },
    { id: 2, title: 'Корпоратив под ключ', text: 'Банкет на 10+ человек, ведущий и украшение зала — скидка 15%', badge: '🎅 Для компаний', meta: 'бронь за 5 дней' },
    { id: 3, title: 'Новогодняя ночь', text: 'Праздничная программа, живая музыка и фейерверк — 7 900 ₽ с человека', badge: '🥂 Новый год', meta: '31 декабря, 21:00 – 03:00' },
    { id: 4, title: 'Шампанское в подарок', text: 'Бутылка просекко при заказе от 5 000 ₽ в декабре', badge: '🍾 Подарок', meta: 'до 31 декабря' },
    { id: 5, title: 'Счастливые часы', text: 'Скидка 20% на все напитки с 14:00 до 16:00 в будние дни', badge: '🔥 Горячее предложение', meta: 'Действует до 31 января 2027' },
    { id: 6, title: 'День рождения', text: 'Именинникам — скидка 15% на весь счёт и десерт в подарок', badge: '🎉 Акция', meta: 'При предъявлении паспорта' },
    { id: 7, title: 'Бизнес-ланч', text: 'Суп + горячее + напиток всего за 590 ₽ с 12:00 до 15:00', badge: '🍕 Комбо', meta: 'По будням' },
    { id: 8, title: 'Романтический ужин', text: 'Два блюда + десерт + бутылка вина — 3 900 ₽ на двоих', badge: '💕 Для двоих', meta: 'По предварительной брони' },
    { id: 9, title: 'Студенческая скидка', text: 'Скидка 10% на всё меню при предъявлении студенческого', badge: '🎓 Студентам', meta: 'Ежедневно' },
    { id: 10, title: 'Утреннее меню', text: 'Завтраки с 8:00 до 11:00 — каша, омлет или сырники + кофе', badge: '🌅 Завтраки', meta: '590 ₽' }
  ];

  /* ---------- Проверка доступа ---------- */
  function checkAccess() {
    STATE.session = get(K.session, null);
    const users = get(K.users, []);

    if (!STATE.session) return false;

    const user = users.find(u =>
      (u.login || '').toLowerCase() === (STATE.session.login || '').toLowerCase());

    if (!user || user.role !== 'admin') return false;

    STATE.user = user;
    return true;
  }

  /* ---------- Рендер: Дашборд ---------- */
  function renderDashboard() {
    const users = get(K.users, []).filter(u => u.role !== 'admin');
    const dishes = menuDishes();
    const orders = get(K.orders, []);
    const bookings = get(K.bookings, []);
    const reviews = get(K.reviews, []);

    const activeOrders = orders.filter(o => o.status !== 'Отменён');
    const revenue = activeOrders.reduce((s, o) => s + Number(o.total || 0), 0);

    /* лента активности */
    const feed = [];
    orders.slice(-8).forEach(o => feed.push({
      t: o.created || new Date().toISOString(),
      icon: '🧾',
      title: `Заказ №${o.id} на ${rub(o.total)}`,
      meta: `${o.user || 'Гость'} · ${o.status || 'Принят'}`
    }));
    bookings.slice(-8).forEach(b => feed.push({
      t: b.created || (b.date ? b.date + 'T12:00:00' : new Date().toISOString()),
      icon: '📅',
      title: `Бронь: ${b.name}, ${b.guests} гост.`,
      meta: `${dateFmt(b.date)}, ${b.time || ''}`
    }));
    reviews.slice(-8).forEach(r => feed.push({
      t: r.created || (r.date ? r.date + 'T12:00:00' : new Date().toISOString()),
      icon: '💬',
      title: `${r.author} оставил отзыв`,
      meta: `${'★'.repeat(r.rating || 0)} ${(r.text || '').slice(0, 60)}`
    }));

    feed.sort((a, b) => String(b.t).localeCompare(String(a.t)));
    const top = feed.slice(0, 12);

    return `
      <div class="stats-grid">
        <div class="stat-card sc-blue">
          <div class="stat-label">Клиенты</div>
          <div class="stat-value">${users.length}</div>
          <div class="stat-sub">зарегистрировано</div>
        </div>
        <div class="stat-card sc-green">
          <div class="stat-label">Блюда в меню</div>
          <div class="stat-value">${dishes.length}</div>
          <div class="stat-sub">позиций</div>
        </div>
        <div class="stat-card sc-orange">
          <div class="stat-label">Заказы</div>
          <div class="stat-value">${activeOrders.length}</div>
          <div class="stat-sub">на ${rub(revenue)}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Бронирования</div>
          <div class="stat-value">${bookings.length}</div>
          <div class="stat-sub">всего</div>
        </div>
      </div>

      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>📋 Лента активности</h2>
        </div>
        ${top.length ? `<div class="feed-list">${top.map(f => `
          <div class="feed-item">
            <div class="feed-icon">${f.icon}</div>
            <div class="feed-body">
              <div class="feed-title">${esc(f.title)}</div>
              <div class="feed-meta">${esc(f.meta)} · ${dtFmt(f.t)}</div>
            </div>
          </div>`).join('')}</div>`
        : `<div class="admin-empty"><div class="icon">📭</div><p>Событий пока нет</p></div>`}
      </div>`;
  }

  /* ---------- Рендер: Меню ---------- */
  function renderMenu() {
    const dishes = menuDishes();
    const cats = {
      salads: 'Салаты', soups: 'Супы', main: 'Горячие блюда',
      sushi: 'Холодные блюда', desserts: 'Десерты', drinks: 'Напитки',
      appetizer: 'Закуски', soup: 'Супы', dessert: 'Десерты', beverage: 'Напитки'
    };

    return `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>🍽 Меню ресторана (${dishes.length})</h2>
          <button class="admin-btn admin-btn-primary" id="addDishBtn">+ Добавить блюдо</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th></th>
                <th>Название</th>
                <th>Категория</th>
                <th class="num">Цена</th>
                <th>Вес</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${dishes.map(d => `
                <tr>
                  <td><img class="admin-thumb" src="${esc(d.image)}" alt=""></td>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td>${esc(cats[d.category] || d.category || '—')}</td>
                  <td class="num mono">${rub(d.price)}</td>
                  <td>${esc(d.weight || '—')}</td>
                  <td>
                    <div class="table-actions">
                      <button class="admin-btn admin-btn-sm" data-edit-dish="${d.id}">Изменить</button>
                      <button class="admin-btn admin-btn-sm admin-btn-danger" data-del-dish="${d.id}">Удалить</button>
                    </div>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Заказы ---------- */
  const ORDER_STATUSES = ['Принят', 'Готовится', 'Готов', 'Доставлен', 'Отменён'];

  function statusClass(s) {
    if (s === 'Отменён') return 'st-cancel';
    if (s === 'Готов' || s === 'Доставлен') return 'st-done';
    if (s === 'Готовится') return 'st-work';
    return 'st-new';
  }

  function renderOrders() {
    const orders = get(K.orders, []).slice().reverse();

    if (!orders.length) {
      return `<div class="admin-panel"><div class="admin-empty">
        <div class="icon">🧾</div><p>Заказов пока нет</p>
      </div></div>`;
    }

    return `
      <div class="admin-panel">
        <div class="admin-panel-head"><h2>🧾 Все заказы (${orders.length})</h2></div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>№</th><th>Клиент</th><th>Состав</th>
              <th class="num">Сумма</th><th>Статус</th><th></th>
            </tr></thead>
            <tbody>
              ${orders.map(o => `
                <tr>
                  <td class="mono">${o.id}</td>
                  <td>${esc(o.user || 'Гость')}</td>
                  <td>${(o.items || []).map(i => `${esc(i.name)} ×${i.qty}`).join(', ') || '—'}</td>
                  <td class="num mono">${rub(o.total)}</td>
                  <td>
                    <select class="admin-status-select" data-order-status="${o.id}"
                      style="padding:5px 9px;border-radius:7px;background:var(--a-bg);border:1px solid var(--a-border);color:var(--a-text);font-size:12px">
                      ${ORDER_STATUSES.map(s => `<option ${s === (o.status || 'Принят') ? 'selected' : ''}>${s}</option>`).join('')}
                    </select>
                  </td>
                  <td>
                    <button class="admin-btn admin-btn-sm admin-btn-danger" data-del-order="${o.id}">Удалить</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Бронирования ---------- */
  const BOOKING_STATUSES = ['Новая', 'Подтверждена', 'Выполнена', 'Отменена'];

  function renderBookings() {
    const list = get(K.bookings, []).slice().reverse();

    if (!list.length) {
      return `<div class="admin-panel"><div class="admin-empty">
        <div class="icon">📅</div><p>Бронирований пока нет</p>
      </div></div>`;
    }

    return `
      <div class="admin-panel">
        <div class="admin-panel-head"><h2>📅 Все бронирования (${list.length})</h2></div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>Клиент</th><th>Телефон</th><th>Дата</th>
              <th>Время</th><th class="num">Гостей</th><th>Повод</th><th>Зона</th>
              <th class="num">Сумма</th><th>Статус</th><th></th>
            </tr></thead>
            <tbody>
              ${list.map(b => {
                const zones = { dining: 'Зал', terrace: 'Терраса', vip: 'VIP' };
                const st = b.status || 'Новая';
                return `<tr>
                  <td><strong>${esc(b.name)}</strong></td>
                  <td class="mono">${esc(b.phone || '—')}</td>
                  <td>${dateFmt(b.date)}</td>
                  <td class="mono">${esc(b.time || '—')}</td>
                  <td class="num">${b.guests || '—'}</td>
                  <td>${esc(b.occasion || '—')}</td>
                  <td>${b.type === 'banquet' ? 'Банкет' : esc(zones[b.zone] || b.zone || '—')}</td>
                  <td class="num">${b.total ? b.total.toLocaleString('ru-RU') + ' ₽' : '—'}</td>
                  <td><span class="status-pill ${st === 'Отменена' ? 'st-cancel' : st === 'Выполнена' ? 'st-done' : st === 'Подтверждена' ? 'st-work' : 'st-new'}">${esc(st)}</span></td>
                  <td>
                    <div class="table-actions">
                      <button class="admin-btn admin-btn-sm" data-bk-status="${b.id}">Статус</button>
                      <button class="admin-btn admin-btn-sm admin-btn-danger" data-del-bk="${b.id}">Удалить</button>
                    </div>
                  </td>
                </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Сотрудники ---------- */
  function renderStaff() {
    const team = teamList();

    return `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>👥 Сотрудники ресторана (${team.length})</h2>
          <button class="admin-btn admin-btn-primary" id="addStaffBtn">+ Добавить сотрудника</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th></th><th>Имя</th><th>Должность</th><th>Опыт</th><th></th></tr></thead>
            <tbody>
              ${team.map((m, i) => `
                <tr>
                  <td><img class="admin-thumb" src="${esc(m.photo || 'images/placeholder.jpg')}" alt=""></td>
                  <td><strong>${esc(m.name)}</strong></td>
                  <td>${esc(m.role)}</td>
                  <td>${esc(m.experience || '—')}</td>
                  <td>
                    <div class="table-actions">
                      <button class="admin-btn admin-btn-sm" data-edit-staff="${i}">Изменить</button>
                      <button class="admin-btn admin-btn-sm admin-btn-danger" data-del-staff="${i}">Удалить</button>
                    </div>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Клиенты ---------- */
  function renderClients() {
    const users = get(K.users, []).filter(u => u.role !== 'admin');

    if (!users.length) {
      return `<div class="admin-panel"><div class="admin-empty">
        <div class="icon">🧑</div><p>Клиентов пока нет</p>
      </div></div>`;
    }

    return `
      <div class="admin-panel">
        <div class="admin-panel-head"><h2>🧑 Клиенты ресторана (${users.length})</h2></div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr>
              <th>Имя</th><th>Email</th><th>Телефон</th><th>О себе</th><th>Регистрация</th>
            </tr></thead>
            <tbody>
              ${users.map(u => `
                <tr>
                  <td><strong>${esc(u.name || '—')}</strong></td>
                  <td class="mono">${esc(u.login || '—')}</td>
                  <td class="mono">${esc(u.phone || '—')}</td>
                  <td>${esc((u.bio || '').slice(0, 50)) || '—'}</td>
                  <td>${dateFmt(u.created)}</td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Акции ---------- */
  function renderPromos() {
    const promos = promoList();

    return `
      <div class="admin-panel">
        <div class="admin-panel-head">
          <h2>🎁 Управление акциями (${promos.length})</h2>
          <button class="admin-btn admin-btn-primary" id="addPromoBtn">+ Добавить акцию</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>Акция</th><th>Описание</th><th>Условия</th><th></th></tr></thead>
            <tbody>
              ${promos.map(p => `
                <tr>
                  <td><strong>${esc(p.title)}</strong><br><span style="font-size:11px;color:var(--a-muted)">${esc(p.badge || '')}</span></td>
                  <td>${esc(p.text)}</td>
                  <td>${esc(p.meta || '—')}</td>
                  <td><button class="admin-btn admin-btn-sm admin-btn-danger" data-del-promo="${p.id}">Удалить</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Отзывы ---------- */
  function renderReviews() {
    const list = get(K.reviews, []).slice().reverse();

    if (!list.length) {
      return `<div class="admin-panel"><div class="admin-empty">
        <div class="icon">💬</div><p>Отзывов пока нет</p>
      </div></div>`;
    }

    return `
      <div class="admin-panel">
        <div class="admin-panel-head"><h2>💬 Отзывы гостей (${list.length})</h2></div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead><tr><th>Автор</th><th>Оценка</th><th>Отзыв</th><th>Блюдо</th><th>Дата</th><th></th></tr></thead>
            <tbody>
              ${list.map(r => `
                <tr>
                  <td><strong>${esc(r.author)}</strong></td>
                  <td style="color:var(--a-primary);white-space:nowrap">${'★'.repeat(r.rating || 0)}${'☆'.repeat(5 - (r.rating || 0))}</td>
                  <td>${esc((r.text || '').slice(0, 80))}</td>
                  <td>${esc(r.dishName || '—')}</td>
                  <td>${dateFmt(r.date)}</td>
                  <td><button class="admin-btn admin-btn-sm admin-btn-danger" data-del-review="${r.id}">Удалить</button></td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  /* ---------- Рендер: Профиль админа ---------- */
  function renderProfile() {
    const u = STATE.user || {};
    /* если своего фото нет — берём из карточки сотрудника с таким же именем */
    let profPhoto = u.avatar || '';
    if (!profPhoto) {
      const mate = teamList().find(m => (m.name || '').trim().toLowerCase() === (u.name || '').trim().toLowerCase());
      if (mate && mate.photo) profPhoto = mate.photo;
    }

    return `
      <div class="admin-panel" style="max-width:560px">
        <div class="admin-panel-head"><h2>⚙️ Профиль администратора</h2></div>
        <div class="admin-panel-body">
          <form id="adminProfileForm">

            <div class="admin-field">
              <label>Фото профиля</label>
              <div class="photo-upload-block">
                <div class="photo-preview photo-preview-round" id="apPreview">
                  ${profPhoto ? `<img src="${esc(profPhoto)}" alt="">` : '<span>' + esc((u.name || 'A')[0].toUpperCase()) + '</span>'}
                </div>
                <div class="photo-upload-actions">
                  <button type="button" class="admin-btn admin-btn-sm" id="apPickPhoto">📁 Загрузить фото</button>
                  ${u.avatar ? '<button type="button" class="admin-btn admin-btn-sm admin-btn-danger" id="apClearPhoto">Удалить</button>' : ''}
                  <div class="photo-hint">JPG или PNG. Обрежется в круг 400×400.</div>
                </div>
              </div>
              <input type="hidden" id="apAvatar" value="${esc(u.avatar || '')}">
            </div>

            <div class="admin-field">
              <label>Имя</label>
              <input type="text" id="apName" value="${esc(u.name || '')}" placeholder="Введите ваше имя">
              <div class="photo-hint" style="margin-top:6px">
                Впишите своё имя — оно будет в шапке админки.
                Можно не вписывать, если ниже выбрана карточка сотрудника.
              </div>
            </div>
            <div class="admin-field">
              <label>Email (логин)</label>
              <input type="email" value="${esc(u.login || '')}" disabled>
            </div>
            <div class="admin-field">
              <label>Телефон</label>
              <input type="tel" id="apPhone" value="${esc(u.phone || '')}">
            </div>
            <div class="admin-field">
              <label>О себе</label>
              <textarea id="apBio" rows="4">${esc(u.bio || '')}</textarea>
            </div>

            <div class="admin-field admin-link-block">
              <label class="admin-check">
                <input type="checkbox" id="apShowOnSite" ${u.staffId ? 'checked' : ''}>
                <span>Показывать меня на сайте как сотрудника</span>
              </label>
              <div class="photo-hint" style="margin:6px 0 10px">
                Если галочка снята — гости вас не увидят.
                Если стоит — ваша карточка появится на главной странице сайта.
              </div>
              <select id="apStaffId" ${u.staffId ? '' : 'disabled'}>
                <option value="">— выберите карточку —</option>
                ${teamList().map(m => `<option value="${esc(m.id || '')}" ${u.staffId === m.id ? 'selected' : ''}>${esc(m.name)} — ${esc(m.role || '')}</option>`).join('')}
              </select>
            </div>

            <div class="admin-form-actions">
              <button type="submit" class="admin-btn admin-btn-primary">Сохранить</button>
            </div>
          </form>
        </div>
      </div>`;
  }

  /* ---------- Роутинг разделов ---------- */
  const TITLES = {
    dashboard: 'Дашборд',
    menu: 'Управление меню',
    orders: 'Заказы',
    bookings: 'Бронирования',
    staff: 'Сотрудники',
    clients: 'Клиенты',
    promos: 'Акции',
    reviews: 'Отзывы',
    profile: 'Профиль'
  };

  const RENDERERS = {
    dashboard: renderDashboard,
    menu: renderMenu,
    orders: renderOrders,
    bookings: renderBookings,
    staff: renderStaff,
    clients: renderClients,
    promos: renderPromos,
    reviews: renderReviews,
    profile: renderProfile
  };

  function renderSection(name) {
    STATE.section = name;
    $('#pageTitle').textContent = TITLES[name] || name;
    $$('.admin-nav-item').forEach(b =>
      b.classList.toggle('active', b.dataset.section === name));
    $('#adminContent').innerHTML = (RENDERERS[name] || renderDashboard)();
    updateBadges();
    bindSectionEvents(name);
    $('#sidebar').classList.remove('open');
  }

  function updateBadges() {
    const orders = get(K.orders, []).filter(o => (o.status || 'Принят') === 'Принят');
    const bookings = get(K.bookings, []).filter(b => (b.status || 'Новая') === 'Новая');

    const bo = $('#badgeOrders');
    const bb = $('#badgeBookings');
    if (bo) { bo.textContent = orders.length; bo.hidden = !orders.length; }
    if (bb) { bb.textContent = bookings.length; bb.hidden = !bookings.length; }
  }

  /* ---------- События разделов ---------- */
  function bindSectionEvents(name) {
    if (name === 'menu') {
      $('#addDishBtn')?.addEventListener('click', () => dishForm(null));
      $$('[data-edit-dish]').forEach(b =>
        b.addEventListener('click', () => dishForm(Number(b.dataset.editDish))));
      $$('[data-del-dish]').forEach(b =>
        b.addEventListener('click', () => delDish(Number(b.dataset.delDish))));
    }

    if (name === 'orders') {
      $$('[data-order-status]').forEach(sel =>
        sel.addEventListener('change', () => changeOrderStatus(Number(sel.dataset.orderStatus), sel.value)));
      $$('[data-del-order]').forEach(b =>
        b.addEventListener('click', () => delOrder(Number(b.dataset.delOrder))));
    }

    if (name === 'bookings') {
      $$('[data-bk-status]').forEach(b =>
        b.addEventListener('click', () => bookingStatusModal(Number(b.dataset.bkStatus))));
      $$('[data-del-bk]').forEach(b =>
        b.addEventListener('click', () => delBooking(Number(b.dataset.delBk))));
    }

    if (name === 'staff') {
      $('#addStaffBtn')?.addEventListener('click', () => staffForm());
      $$('[data-edit-staff]').forEach(b =>
        b.addEventListener('click', () => staffForm(Number(b.dataset.editStaff))));
      $$('[data-del-staff]').forEach(b =>
        b.addEventListener('click', () => delStaff(Number(b.dataset.delStaff))));
    }

    if (name === 'promos') {
      $('#addPromoBtn')?.addEventListener('click', promoForm);
      $$('[data-del-promo]').forEach(b =>
        b.addEventListener('click', () => delPromo(Number(b.dataset.delPromo))));
    }

    if (name === 'reviews') {
      $$('[data-del-review]').forEach(b =>
        b.addEventListener('click', () => delReview(Number(b.dataset.delReview))));
    }

    if (name === 'profile') {
      $('#adminProfileForm')?.addEventListener('submit', saveAdminProfile);

      /* галочка включает/выключает выбор карточки */
      const chk = $('#apShowOnSite');
      const sel = $('#apStaffId');
      if (chk && sel) {
        const sync = () => { sel.disabled = !chk.checked; };
        chk.addEventListener('change', sync);
        sync();
      }

      $('#apPickPhoto')?.addEventListener('click', () => {
        pickImage(400, dataUrl => {
          $('#apAvatar').value = dataUrl;
          $('#apPreview').innerHTML = `<img src="${dataUrl}" alt="">`;
        });
      });

      $('#apClearPhoto')?.addEventListener('click', () => {
        $('#apAvatar').value = '';
        const name = $('#apName')?.value || 'A';
        $('#apPreview').innerHTML = `<span>${name[0].toUpperCase()}</span>`;
        $('#apClearPhoto').style.display = 'none';
      });
    }
  }


  /* ---------- Загрузка фото с компьютера ---------- */
  function pickImage(maxSize, onDone) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.style.display = 'none';
    document.body.appendChild(input);

    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) { input.remove(); return; }

      if (!file.type.startsWith('image/')) {
        toast('Выберите изображение', 'error');
        input.remove();
        return;
      }
      if (file.size > 8 * 1024 * 1024) {
        toast('Файл больше 8 МБ', 'error');
        input.remove();
        return;
      }

      const reader = new FileReader();
      reader.onload = ev => {
        const img = new Image();
        img.onload = () => {
          const side = Math.min(img.width, img.height);
          const sx = (img.width - side) / 2;
          const sy = (img.height - side) / 2;

          const canvas = document.createElement('canvas');
          canvas.width = maxSize;
          canvas.height = maxSize;
          canvas.getContext('2d')
            .drawImage(img, sx, sy, side, side, 0, 0, maxSize, maxSize);

          onDone(canvas.toDataURL('image/jpeg', 0.85));
          input.remove();
        };
        img.onerror = () => {
          toast('Не удалось прочитать изображение', 'error');
          input.remove();
        };
        img.src = ev.target.result;
      };
      reader.onerror = () => {
        toast('Ошибка чтения файла', 'error');
        input.remove();
      };
      reader.readAsDataURL(file);
    });

    input.click();
  }

  /* ---------- CRUD: блюда ---------- */
  function dishForm(id) {
    const dishes = menuDishes();
    const d = id != null ? dishes.find(x => x.id === id) : null;

    openModal(d ? '✏️ Редактировать блюдо' : 'Добавить блюдо', `
      <form id="dishForm">
        <div class="admin-field">
          <label>Название *</label>
          <input type="text" id="dfName" value="${d ? esc(d.name) : ''}" required>
        </div>
        <div class="admin-form-row">
          <div class="admin-field">
            <label>Категория</label>
            <select id="dfCat">
              ${[['salads','Салаты'],['soups','Супы'],['main','Горячие блюда'],['desserts','Десерты'],['drinks','Напитки'],['sushi','Холодные блюда']]
                .map(([v, t]) => `<option value="${v}" ${d && d.category === v ? 'selected' : ''}>${t}</option>`).join('')}
            </select>
          </div>
          <div class="admin-field">
            <label>Цена, ₽ *</label>
            <input type="number" id="dfPrice" value="${d ? d.price : ''}" min="0" required>
          </div>
        </div>
        <div class="admin-form-row">
          <div class="admin-field">
            <label>Вес / объём</label>
            <input type="text" id="dfWeight" value="${d ? esc(d.weight || '') : ''}" placeholder="250 г">
          </div>
          <div class="admin-field">
            <label>Фото блюда</label>
            <div class="photo-upload-block">
              <div class="photo-preview" id="dfPreview">
                ${d && d.image ? `<img src="${esc(d.image)}" alt="">` : '<span>нет фото</span>'}
              </div>
              <div class="photo-upload-actions">
                <button type="button" class="admin-btn admin-btn-sm" id="dfPickPhoto">📁 Загрузить фото</button>
                <button type="button" class="admin-btn admin-btn-sm admin-btn-danger" id="dfClearPhoto" ${d && d.image ? '' : 'style="display:none"'}>Удалить</button>
                <div class="photo-hint">JPG или PNG, до 8 МБ. Обрежется в квадрат.</div>
              </div>
            </div>
            <input type="hidden" id="dfImage" value="${d ? esc(d.image || '') : ''}">
          </div>
        </div>
        <div class="admin-field">
          <label>Описание</label>
          <textarea id="dfDesc" rows="3">${d ? esc(d.description || '') : ''}</textarea>
        </div>
        <div class="admin-form-actions">
          <button type="button" class="admin-btn" id="dfCancel">Отмена</button>
          <button type="submit" class="admin-btn admin-btn-primary">${d ? 'Сохранить' : 'Добавить'}</button>
        </div>
      </form>`);

    $('#dfCancel').addEventListener('click', closeModal);

    /* Загрузка фото блюда */
    $('#dfPickPhoto').addEventListener('click', () => {
      pickImage(800, dataUrl => {
        $('#dfImage').value = dataUrl;
        $('#dfPreview').innerHTML = `<img src="${dataUrl}" alt="">`;
        $('#dfClearPhoto').style.display = '';
      });
    });

    $('#dfClearPhoto').addEventListener('click', () => {
      $('#dfImage').value = '';
      $('#dfPreview').innerHTML = '<span>нет фото</span>';
      $('#dfClearPhoto').style.display = 'none';
    });

    $('#dishForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#dfName').value.trim();
      const price = Number($('#dfPrice').value);

      if (!name || !(price >= 0)) { toast('Заполните название и цену', 'error'); return; }

      const list = menuDishes().slice();
      const payload = {
        name,
        category: $('#dfCat').value,
        price,
        weight: $('#dfWeight').value.trim(),
        image: $('#dfImage').value.trim() || 'images/placeholder.jpg',
        description: $('#dfDesc').value.trim()
      };

      if (d) {
        const idx = list.findIndex(x => x.id === d.id);
        list[idx] = { ...list[idx], ...payload };
      } else {
        list.push({ id: Date.now(), ...payload });
      }

      saveDishes(list);
      closeModal();
      renderSection('menu');
      toast(d ? 'Блюдо обновлено' : 'Блюдо добавлено', 'success');
    });
  }

  function delDish(id) {
    const d = menuDishes().find(x => x.id === id);
    if (!d) return;
    if (!confirm(`Удалить «${d.name}»?`)) return;
    saveDishes(menuDishes().filter(x => x.id !== id));
    renderSection('menu');
    toast('Блюдо удалено');
  }

  /* ---------- CRUD: заказы ---------- */
  function changeOrderStatus(id, status) {
    const list = get(K.orders, []).slice();
    const o = list.find(x => Number(x.id) === Number(id));
    if (!o) return;
    o.status = status;
    set(K.orders, list);
    updateBadges();
    toast(`Заказ №${id}: ${status}`, 'success');
  }

  function delOrder(id) {
    if (!confirm(`Удалить заказ №${id}?`)) return;
    set(K.orders, get(K.orders, []).filter(o => Number(o.id) !== Number(id)));
    renderSection('orders');
    toast('Заказ удалён');
  }

  /* ---------- CRUD: брони ---------- */
  function bookingStatusModal(id) {
    const list = get(K.bookings, []);
    const b = list.find(x => Number(x.id) === Number(id));
    if (!b) return;

    openModal('Статус бронирования', `
      <p style="color:var(--a-muted);margin:0 0 16px">
        ${esc(b.name)} · ${dateFmt(b.date)}, ${esc(b.time || '')}
      </p>
      <form id="bkStatusForm">
        <div class="admin-field">
          <label>Статус</label>
          <select id="bkNewStatus">
            ${BOOKING_STATUSES.map(s => `<option ${s === (b.status || 'Новая') ? 'selected' : ''}>${s}</option>`).join('')}
          </select>
        </div>
        <div class="admin-form-actions">
          <button type="button" class="admin-btn" id="bksCancel">Отмена</button>
          <button type="submit" class="admin-btn admin-btn-primary">Сохранить</button>
        </div>
      </form>`);

    $('#bksCancel').addEventListener('click', closeModal);
    $('#bkStatusForm').addEventListener('submit', e => {
      e.preventDefault();
      b.status = $('#bkNewStatus').value;
      set(K.bookings, list);
      closeModal();
      renderSection('bookings');
      toast('Статус обновлён', 'success');
    });
  }

  function delBooking(id) {
    if (!confirm('Удалить бронирование?')) return;
    set(K.bookings, get(K.bookings, []).filter(b => Number(b.id) !== Number(id)));
    renderSection('bookings');
    toast('Бронирование удалено');
  }

  /* ---------- CRUD: сотрудники ---------- */
  function staffForm(index) {
    const isEdit = typeof index === 'number';
    const list = teamList();
    const cur = isEdit ? list[index] : null;

    openModal(isEdit ? 'Изменить сотрудника' : 'Добавить сотрудника', `
      <form id="staffForm">
        <div class="admin-field">
          <label>Имя *</label>
          <input type="text" id="sfName" placeholder="Имя Фамилия" required value="${cur ? esc(cur.name) : ''}">
        </div>
        <div class="admin-field">
          <label>Должность</label>
          <input type="text" id="sfRole" placeholder="Су-шеф" value="${cur ? esc(cur.role || '') : ''}">
        </div>
        <div class="admin-form-row">
          <div class="admin-field">
            <label>Коротко о сотруднике</label>
            <input type="text" id="sfExp" placeholder="Например: 5 лет опыта" value="${cur ? esc(cur.experience || '') : ''}">
            <div class="photo-hint" style="margin-top:6px">Одна строка под именем на сайте.</div>
          </div>
          <div class="admin-field">
            <label>Фото</label>
            <div class="photo-upload-block">
              <div class="photo-preview" id="sfPreview">${cur && cur.photo ? `<img src="${esc(cur.photo)}" alt="">` : '<span>нет фото</span>'}</div>
              <div class="photo-upload-actions">
                <button type="button" class="admin-btn admin-btn-sm" id="sfPickPhoto">📁 Загрузить фото</button>
                <div class="photo-hint">JPG или PNG. Обрежется в квадрат 500×500.</div>
              </div>
            </div>
            <input type="hidden" id="sfPhoto" value="${cur ? esc(cur.photo || '') : ''}">
          </div>
        </div>
        ${isEdit ? `
        <div class="admin-field">
          <label>О сотруднике</label>
          <textarea id="sfBio" rows="5" placeholder="Чем занимался, где учился, за что отвечает здесь">${esc(cur.bio || '')}</textarea>
          <div class="photo-hint" style="margin-top:6px">
            Этот текст гость прочитает, когда нажмёт на фото сотрудника на сайте.
          </div>
        </div>` : ''}
        <div class="admin-form-actions">
          <button type="button" class="admin-btn" id="sfCancel">Отмена</button>
          <button type="submit" class="admin-btn admin-btn-primary">${isEdit ? 'Сохранить' : 'Добавить'}</button>
        </div>
      </form>`);

    $('#sfCancel').addEventListener('click', closeModal);

    $('#sfPickPhoto').addEventListener('click', () => {
      pickImage(500, dataUrl => {
        $('#sfPhoto').value = dataUrl;
        $('#sfPreview').innerHTML = `<img src="${dataUrl}" alt="">`;
      });
    });

    $('#staffForm').addEventListener('submit', e => {
      e.preventDefault();
      const name = $('#sfName').value.trim();
      if (!name) { toast('Укажите имя', 'error'); return; }

      const next = list.slice();
      const data = {
        name,
        role: $('#sfRole').value.trim() || 'Сотрудник',
        experience: $('#sfExp').value.trim(),
        photo: $('#sfPhoto').value.trim() || 'images/placeholder.jpg'
      };
      if (isEdit) {
        const bioEl = $('#sfBio');
        if (bioEl) data.bio = bioEl.value.trim();
        next[index] = Object.assign({}, cur, data);
      } else {
        data.id = 'staff-' + Date.now().toString(36);
        next.push(data);
      }

      set(K.team, next);
      closeModal();
      renderSection('staff');
      toast(isEdit ? 'Сотрудник обновлён' : 'Сотрудник добавлен', 'success');
    });
  }

  function delStaff(index) {
    const list = teamList().slice();
    if (!list[index]) return;
    if (!confirm(`Удалить «${list[index].name}»?`)) return;
    list.splice(index, 1);
    set(K.team, list);
    renderSection('staff');
    toast('Сотрудник удалён');
  }

  /* ---------- CRUD: акции ---------- */
  function promoForm() {
    openModal('Добавить акцию', `
      <form id="promoForm">
        <div class="admin-field">
          <label>Название *</label>
          <input type="text" id="pfTitle" placeholder="Счастливые часы" required>
        </div>
        <div class="admin-field">
          <label>Описание *</label>
          <textarea id="pfText" rows="3" placeholder="Скидка 20% на напитки" required></textarea>
        </div>
        <div class="admin-form-row">
          <div class="admin-field">
            <label>Бейдж</label>
            <input type="text" id="pfBadge" placeholder="🔥 Горячее">
          </div>
          <div class="admin-field">
            <label>Условия</label>
            <input type="text" id="pfMeta" placeholder="По будням">
          </div>
        </div>
        <div class="admin-form-actions">
          <button type="button" class="admin-btn" id="pfCancel">Отмена</button>
          <button type="submit" class="admin-btn admin-btn-primary">Добавить</button>
        </div>
      </form>`);

    $('#pfCancel').addEventListener('click', closeModal);
    $('#promoForm').addEventListener('submit', e => {
      e.preventDefault();
      const title = $('#pfTitle').value.trim();
      const text = $('#pfText').value.trim();
      if (!title || !text) { toast('Заполните название и описание', 'error'); return; }

      const list = promoList().slice();
      list.push({
        id: Date.now(),
        title, text,
        badge: $('#pfBadge').value.trim(),
        meta: $('#pfMeta').value.trim()
      });

      set(K.promos, list);
      closeModal();
      renderSection('promos');
      toast('Акция добавлена', 'success');
    });
  }

  function delPromo(id) {
    if (!confirm('Удалить акцию?')) return;
    set(K.promos, promoList().filter(p => Number(p.id) !== Number(id)));
    renderSection('promos');
    toast('Акция удалена');
  }

  /* ---------- Удаление отзыва ---------- */
  function delReview(id) {
    if (!confirm('Удалить отзыв?')) return;
    set(K.reviews, get(K.reviews, []).filter(r => Number(r.id) !== Number(id)));
    renderSection('reviews');
    toast('Отзыв удалён');
  }

  /* ---------- Профиль админа ---------- */
  function saveAdminProfile(e) {
    e.preventDefault();
    const users = get(K.users, []);
    const idx = users.findIndex(u => u.login === STATE.user.login);
    if (idx === -1) { toast('Пользователь не найден', 'error'); return; }

    const oldName = (users[idx].name || '').trim().toLowerCase();
    users[idx].name = $('#apName').value.trim();
    users[idx].phone = $('#apPhone').value.trim();
    users[idx].bio = $('#apBio').value.trim();

    const avatar = $('#apAvatar')?.value || '';
    if (avatar) users[idx].avatar = avatar;
    else delete users[idx].avatar;

    /* переносим в карточку сотрудника ТОЛЬКО если владелец явно включил галочку */
    const linkEl = $('#apShowOnSite');
    const linkId = $('#apStaffId')?.value || '';
    const teamCopy = teamList().map(m => ({ ...m }));
    const mate = linkId ? teamCopy.find(m => m.id === linkId) : null;
    const wantsSite = !!(linkEl && linkEl.checked && mate);

    /* имя можно не вписывать, если выбрана карточка — берём её имя */
    if (!users[idx].name && wantsSite) {
      users[idx].name = mate.name;
      const el = $('#apName');
      if (el) el.value = mate.name;
    }

    if (!users[idx].name) {
      toast('Впишите имя или выберите карточку сотрудника', 'error');
      return;
    }

    if (wantsSite) {
      mate.name = users[idx].name;
      if (users[idx].avatar) mate.photo = users[idx].avatar;
      if (users[idx].bio) mate.experience = users[idx].bio;
      mate.hidden = false;
      users[idx].staffId = linkId;
      set(K.team, teamCopy);
    } else {
      /* галочка снята — возвращаем карточке исходные данные сотрудника */
      if (users[idx].staffId) {
        const own = teamCopy.find(m => m.id === users[idx].staffId);
        const base = (STATE.team || []).find(m => m.id === users[idx].staffId);
        if (own) {
          if (base) {
            own.name = base.name;
            own.role = base.role;
            own.experience = base.experience;
            own.photo = base.photo;
          }
          own.hidden = false;
          set(K.team, teamCopy);
        }
      }
      delete users[idx].staffId;
    }

    set(K.users, users);

    STATE.user = users[idx];
    STATE.session.name = users[idx].name;
    set(K.session, STATE.session);

    updateSidebarUser();
    toast('Профиль сохранён', 'success');
  }

  /* ---------- Сайдбар: пользователь ---------- */
  function updateSidebarUser() {
    const u = STATE.user || {};
    const name = (u.name || '').trim() || 'Администратор';
    $('#adminName').textContent = name;

    const av = $('#adminAvatar');
    /* фото: из профиля, иначе — из карточки сотрудника с таким же именем */
    let photo = u.avatar || '';
    if (!photo) {
      const mate = teamList().find(m => (m.name || '').trim().toLowerCase() === name.trim().toLowerCase());
      if (mate && mate.photo) photo = mate.photo;
    }
    if (photo) {
      av.innerHTML = `<img src="${esc(photo)}" alt="">`;
    } else {
      av.textContent = name.trim()[0]?.toUpperCase() || 'A';
    }
  }

  /* ---------- Часы ---------- */
  function tickClock() {
    const el = $('#adminClock');
    if (!el) return;
    const now = new Date();
    el.textContent = now.toLocaleString('ru-RU', {
      weekday: 'short', day: 'numeric', month: 'long',
      hour: '2-digit', minute: '2-digit'
    });
  }

  /* ---------- Запуск ---------- */
  async function init() {
    if (!checkAccess()) {
      $('#deniedView').style.display = 'grid';
      $('#adminApp').style.display = 'none';
      return;
    }

    $('#deniedView').style.display = 'none';
    $('#adminApp').style.display = 'flex';

    updateSidebarUser();
    tickClock();
    setInterval(tickClock, 30000);

    /* Загружаем базовые данные из JSON */
    try {
      const menu = await App.loadJson('data/menu.json');
      STATE.dishes = menu.dishes || [];
      STATE.team = menu.team || [];
    } catch (e) {
      STATE.dishes = [];
      STATE.team = [];
    }

    /* команда подгрузилась — перерисовываем аватар в сайдбаре */
    updateSidebarUser();

    /* Навигация */
    $$('.admin-nav-item').forEach(btn => {
      btn.addEventListener('click', () => renderSection(btn.dataset.section));
    });

    /* Бургер */
    $('#adminBurger')?.addEventListener('click', () => {
      $('#sidebar').classList.toggle('open');
    });

    /* Модалка */
    $('#adminModalClose')?.addEventListener('click', closeModal);
    $('#adminModal')?.addEventListener('click', e => {
      if (e.target.id === 'adminModal') closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeModal();
    });

    /* Выход */
    $('#adminLogout')?.addEventListener('click', () => {
      localStorage.removeItem(K.session);
      location.href = 'index.html';
    });

    renderSection('dashboard');
  }

  document.addEventListener('DOMContentLoaded', init);
})();
