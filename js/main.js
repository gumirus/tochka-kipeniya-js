/* ==========================================================================
   main.js — главная страница «Точка Кипения» (чистый JS)
   ========================================================================== */
'use strict';

(() => {

  let menuData = null;

  /* Карточка блюда */
  function dishCard(d) {
    return `
      <article class="dish-card fade-in" data-id="${d.id}">
        <div class="dish-card-img-wrap">
          <img class="dish-card-image" src="${App.escapeHtml(d.image)}" alt="${App.escapeHtml(d.name)}" loading="lazy">
          ${d.alcohol ? '<span class="age-badge">21+</span>' : ''}
        </div>
        <div class="dish-card-body">
          <h3>${App.escapeHtml(d.name)}</h3>
          <p>${App.escapeHtml(d.description)}</p>
          <div class="dish-card-footer">
            <span class="price">${App.formatPrice(d.price)}</span>
            <span class="weight">${App.escapeHtml(d.weight)}</span>
          </div>
        </div>
      </article>`;
  }

  /* Фирменные блюда */
  function renderSpecials(dishes) {
    const grid = document.getElementById('specialsGrid');
    if (!grid) return;
    const featured = dishes.filter(d => d.featured).slice(0, 3);
    grid.innerHTML = featured.map(dishCard).join('');
  }

  /* Популярные блюда */
  function renderPopular(dishes) {
    const grid = document.getElementById('popularDishes');
    if (!grid) return;
    grid.innerHTML = dishes.slice(0, 6).map(dishCard).join('');
  }

  /* Команда */
  const TEAM_BIO = {
    'Антонио Бьянки': {
      label: 'Наш шеф-повар',
      bio: [
        'Антонио родился в Милане и начал карьеру на кухне семейной траттории. Учился в кулинарной школе «Gambero Rosso», работал в ресторанах с двумя звёздами Мишлен в Милане и Париже.',
        'В «Точку Кипения» пришёл в 2018 году и с тех пор отвечает за всё меню ресторана — от сезонных новинок до классической карты. Автор фирменных блюд: тальятелле с белыми грибами и трюфельный ризотто.'
      ],
      facts: [
        { value: '15', label: 'лет опыта' },
        { value: '2★', label: 'Мишлен (прошлый опыт)' },
        { value: '2018', label: 'в нашей команде' }
      ]
    },
    'Анастасия Костюренко': {
      label: 'Су-шеф',
      bio: [
        'Анастасия окончила кулинарный колледж в Москве и стажировалась в Болонье, где изучала традиционную пасту и соусы северной Италии.',
        'В «Точке Кипения» отвечает за горячий цех и работу смены в отсутствие шефа. Ведёт авторские мастер-классы по приготовлению пасты и пиццы.'
      ],
      facts: [
        { value: '12', label: 'лет опыта' },
        { value: '3', label: 'года в команде' },
        { value: '40+', label: 'мастер-классов' }
      ]
    },
    'Дмитрий Волков': {
      label: 'Кондитер',
      bio: [
        'Дмитрий начинал как домашний кондитер, затем работал в нескольких московских пекарнях и ресторанах авторской кухни.',
        'Разработал всю десертную карту «Точки Кипения» — от классического тирамису до сезонных десертов с ягодами. Его лимонный тарт входит в топ позиций меню.'
      ],
      facts: [
        { value: '8', label: 'лет опыта' },
        { value: '12', label: 'авторских десертов' },
        { value: '2021', label: 'в нашей команде' }
      ]
    },
    'Елена Преображенская': {
      label: 'Сомелье',
      bio: [
        'Елена — сертифицированный сомелье, выпускница школы вина в Тбилиси. Стажировалась на винодельнях Тосканы и Бордо.',
        'Отвечает за винную карту ресторана — более 80 позиций — и помогает гостям подобрать вино к каждому блюду. Проводит вечера дегустаций.'
      ],
      facts: [
        { value: '10', label: 'лет опыта' },
        { value: '80+', label: 'позиций в винной карте' },
        { value: '2019', label: 'в нашей команде' }
      ]
    }
  };

  function renderTeam(team) {
    const grid = document.getElementById('teamGrid');
    if (!grid) return;
    grid.innerHTML = team.map(m => {
      const isChef = /шеф/i.test(m.role);
      return `
      <div class="team-card fade-in${isChef ? ' team-card-link' : ''}"
           ${isChef ? 'data-chef="1" title="Открыть страницу шефа"' : ''}>
        <div class="team-photo">
          <img src="${App.escapeHtml(m.photo)}" alt="${App.escapeHtml(m.name)}" loading="lazy">
          <span class="team-hint">Подробнее</span>
        </div>
        <h3>${App.escapeHtml(m.name)}</h3>
        <p class="team-role">${App.escapeHtml(m.role)}</p>
        <p class="team-exp">${App.escapeHtml(m.experience)}</p>
      </div>`;
    }).join('');

    /* Клик — модалка с описанием (модалка из app.js) */
    grid.querySelectorAll('.team-card').forEach((card, i) => {
      card.style.cursor = 'pointer';
      card.classList.add('team-card-click');
      card.addEventListener('click', () => {
        const member = team[i];
        if (!member) return;
        const extra = TEAM_BIO[member.name] || {};
        App.openTeamModal({
          ...member,
          bio: extra.bio || [],
          facts: extra.facts || []
        });
      });
    });
  }

  /* ---------- Бронирование ---------- */
  const BOOKINGS_KEY = 'tk_bookings';

  function setMinDate() {
    const el = document.getElementById('bookingDate');
    if (!el) return;
    const today = new Date().toISOString().split('T')[0];
    el.min = today;
    if (!el.value) el.value = today;
  }

  function fieldError(input, message) {
    const field = input.closest('.field');
    if (!field) return;
    const err = field.querySelector('.field-error');
    field.classList.toggle('has-error', !!message);
    if (err && message) err.textContent = message;
  }

  function validateBooking() {
    let ok = true;
    const name = document.getElementById('guestName');
    const phone = document.getElementById('guestPhone');
    const date = document.getElementById('bookingDate');
    const time = document.getElementById('bookingTime');
    const guests = document.getElementById('guestCount');

    [name, phone, date, time, guests].forEach(i => fieldError(i, ''));

    if (name.value.trim().length < 2) { fieldError(name, 'Укажите имя'); ok = false; }
    if (phone.value.replace(/\D/g, '').length < 10) { fieldError(phone, 'Не менее 10 цифр'); ok = false; }
    if (!date.value || date.value < new Date().toISOString().split('T')[0]) {
      fieldError(date, 'Дата не может быть в прошлом'); ok = false;
    }
    if (!time.value) { fieldError(time, 'Выберите время'); ok = false; }
    const g = Number(guests.value);
    if (!g || g < 1 || g > 20) { fieldError(guests, 'От 1 до 20 гостей'); ok = false; }
    return ok;
  }

  function renderBookings() {
    const box = document.getElementById('bookingsList');
    if (!box) return;
    const list = App.storage.get(BOOKINGS_KEY, []);
    if (!list.length) { box.innerHTML = ''; return; }

    const zones = { dining: 'Основной зал', terrace: 'Терраса', vip: 'VIP-зона' };
    box.innerHTML = list.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)).map(b => `
      <div class="booking-row" data-id="${b.id}">
        <div>
          <strong>${App.formatDate(b.date)}, ${b.time}</strong>
          <div class="booking-sub">${b.guests} ${App.plural(b.guests,'гость','гостя','гостей')} · ${zones[b.zone] || b.zone} · ${App.escapeHtml(b.name)}</div>
        </div>
        <button type="button" class="btn-remove" data-id="${b.id}">Отменить</button>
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

  function initBooking() {
    const form = document.getElementById('bookingForm');
    if (!form) return;
    setMinDate();

    form.addEventListener('submit', e => {
      e.preventDefault();
      if (!validateBooking()) { App.toast('Проверьте выделенные поля', 'error'); return; }

      const booking = {
        id: Date.now(),
        name: document.getElementById('guestName').value.trim(),
        phone: document.getElementById('guestPhone').value.trim(),
        date: document.getElementById('bookingDate').value,
        time: document.getElementById('bookingTime').value,
        guests: Number(document.getElementById('guestCount').value),
        zone: document.getElementById('zoneSelect').value
      };

      const list = App.storage.get(BOOKINGS_KEY, []);
      App.storage.set(BOOKINGS_KEY, [...list, booking]);
      form.reset();
      setMinDate();
      renderBookings();
      App.toast('Столик забронирован! Ждём вас в «Точке Кипения»');
    });

    form.querySelectorAll('input, select').forEach(i =>
      i.addEventListener('input', () => fieldError(i, '')));

    renderBookings();
  }

  /* ---------- Запуск ---------- */
  async function init() {
    try {
      menuData = await App.loadJson('data/menu.json');
      renderSpecials(menuData.dishes);
      renderPopular(menuData.dishes);
      /* если админ правил команду — берём её */
      let team = menuData.team || [];
      try {
        const saved = JSON.parse(localStorage.getItem('tk_team') || 'null');
        if (Array.isArray(saved) && saved.length) team = saved.filter(m => !m.hidden);
      } catch (e) { /* ignore */ }
      renderTeam(team);

      App.refreshFadeIn();
      App.bindDishCards(document.getElementById('specialsGrid'), menuData.dishes);
      App.bindDishCards(document.getElementById('popularDishes'), menuData.dishes);
    } catch (err) {
      console.error('Не удалось загрузить данные:', err);
    }
    initBooking();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
