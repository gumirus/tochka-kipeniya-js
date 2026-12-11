/* ==========================================================================
   banquet.js — калькулятор стоимости банкета
   ========================================================================== */
'use strict';

(() => {

  const PRICE_PER_PERSON = {
    banquet: 2500,
    buffet: 1800,
    coffee: 900
  };

  const FORMAT_NAMES = {
    banquet: 'Банкет',
    buffet: 'Фуршет',
    coffee: 'Кофе-брейк'
  };

  const HALL_NAMES = {
    main: 'Основной зал',
    terrace: 'Терраса',
    vip: 'VIP-зал'
  };

  /* надбавка за зал, % */
  const HALL_RATE = { main: 0, terrace: 10, vip: 25 };

  /* ---------- Поводы ---------- */
  const OCCASIONS = {
    'birthday-adult': {
      name: 'День рождения взрослый',
      duration: '2–3 часа',
      menuRate: 1,
      forceExtras: [],
      blockedExtras: [],
      formats: ['banquet', 'buffet', 'coffee'],
      discount: null,
      note: 'Торт уже в меню. Алкоголь — по желанию.'
    },
    'birthday-kids': {
      name: 'День рождения детский',
      duration: '2 часа',
      menuRate: 1,
      forceExtras: ['animator'],
      blockedExtras: ['music'],
      formats: ['banquet', 'buffet'],
      discount: null,
      note: 'Детская комната и аниматор включены. Без алкоголя.'
    },
    'anniversary': {
      name: 'Юбилей',
      duration: '3–4 часа',
      menuRate: 1,
      forceExtras: ['cake'],
      blockedExtras: [],
      formats: ['banquet', 'buffet'],
      discount: null,
      note: 'Торт и тосты. Обычно 3–4 часа.'
    },
    'wedding': {
      name: 'Свадьба',
      duration: '6 часов',
      menuRate: 1,
      forceExtras: ['decor'],
      blockedExtras: [],
      formats: ['banquet'],
      discount: null,
      note: 'Полный день: банкет, аперитив, декор. Регистрация и музыка — обсуждаем отдельно.'
    },
    'corporate': {
      name: 'Корпоратив',
      duration: '3–4 часа',
      menuRate: 1,
      forceExtras: [],
      blockedExtras: [],
      formats: ['banquet', 'buffet', 'coffee'],
      discount: { minGuests: 30, percent: 10 },
      note: 'От 30 человек — скидка 10%. Ведущий и проектор по запросу.'
    },
    'memorial': {
      name: 'Поминки',
      duration: '1–1,5 часа',
      menuRate: 0.7,
      forceExtras: [],
      blockedExtras: ['music', 'animator'],
      formats: ['banquet'],
      discount: null,
      note: 'Тихий отдельный зал, скромное меню. Без музыки и развлечений.'
    }
  };

  /* что входит в каждый формат */
  const COMPOSITION = {
    banquet: {
      title: 'Банкет — что входит',
      note: 'Полноценное застолье за столами',
      items: [
        'Салат на выбор (3 варианта)',
        'Суп',
        'Горячее на выбор: мясо, рыба или птица',
        'Гарнир',
        'Десерт',
        'Напиток: морс, лимонад или вода',
        'Хлеб, масло',
        'Обслуживание официантами'
      ]
    },
    buffet: {
      title: 'Фуршет — что входит',
      note: 'Закуски на один укус, гости стоят',
      items: [
        'Канапе (3 вида)',
        'Тарталетки с начинкой',
        'Профитроли',
        'Сырная тарелка',
        'Фруктовая нарезка',
        'Овощные палочки с соусом',
        'Напитки: вино, вода, морс',
        'Посуда и салфетки'
      ]
    },
    coffee: {
      title: 'Кофе-брейк — что входит',
      note: 'Короткая пауза, кофе и лёгкая закуска',
      items: [
        'Кофе или чай (2 чашки)',
        'Круассан или печенье',
        'Фрукты',
        'Вода',
        'Сахар, сливки'
      ]
    }
  };

  const fmt = n => n.toLocaleString('ru-RU') + ' ₽';

  const $ = id => document.getElementById(id);

  /* ---------- Расчёт ---------- */
  const MAX_GUESTS = 100;
  const MIN_GUESTS = 5;

  function readForm() {
    const el = $('bnGuests');
    let guests = parseInt(el?.value, 10) || 0;

    /* жёстко держим в пределах 5–100 прямо при вводе */
    if (guests > MAX_GUESTS) {
      guests = MAX_GUESTS;
      if (el) el.value = MAX_GUESTS;
    }

    const formatEl = document.querySelector('input[name="bnFormat"]:checked');
    const format = formatEl ? formatEl.value : 'banquet';

    const hall = $('bnHall')?.value || 'main';

    const occasion = $('bnOccasion')?.value || 'birthday-adult';

    const extras = [];
    document.querySelectorAll('#bnExtras input:checked').forEach(cb => {
      extras.push({
        key: cb.value,
        price: parseInt(cb.dataset.price, 10) || 0
      });
    });

    return { guests, format, hall, extras, occasion };
  }

  function calc({ guests, format, hall, extras, occasion }) {
    const occ = OCCASIONS[occasion] || OCCASIONS['birthday-adult'];

    const perPersonBase = PRICE_PER_PERSON[format] || 0;
    /* поминки — меню дешевле на 30% */
    const perPerson = Math.round(perPersonBase * occ.menuRate);

    const menuSum = perPerson * guests;
    const hallRate = HALL_RATE[hall] || 0;
    const hallSum = Math.round(menuSum * hallRate / 100);
    const extrasSum = extras.reduce((s, e) => s + e.price, 0);

    const beforeDiscount = menuSum + hallSum + extrasSum;

    /* корпоратив от 30 человек — скидка 10% */
    let discountPercent = 0;
    if (occ.discount && guests >= occ.discount.minGuests) {
      discountPercent = occ.discount.percent;
    }
    const discountSum = Math.round(beforeDiscount * discountPercent / 100);
    const total = beforeDiscount - discountSum;

    return {
      perPerson, perPersonBase, menuSum, hallRate, hallSum,
      extrasSum, discountPercent, discountSum, total, guests
    };
  }


  /* ---------- Повод: блокировка и обязательные услуги ---------- */
  const EXTRA_NAMES = {
    host: 'Ведущий',
    decor: 'Декор зала',
    music: 'Живая музыка',
    photo: 'Фотограф',
    animator: 'Аниматор',
    cake: 'Праздничный торт'
  };

  function applyOccasion(occasion) {
    const occ = OCCASIONS[occasion] || OCCASIONS['birthday-adult'];

    /* подсказка о длительности и особенностях */
    const hint = $('bnOccasionHint');
    if (hint) {
      hint.textContent = 'Длительность: ' + occ.duration + '. ' + occ.note;
    }

    /* разрешённые форматы */
    document.querySelectorAll('input[name="bnFormat"]').forEach(radio => {
      const allowed = occ.formats.includes(radio.value);
      radio.disabled = !allowed;
      const label = radio.closest('.bn-opt');
      if (label) label.classList.toggle('bn-opt-disabled', !allowed);
      if (!allowed && radio.checked) {
        /* переключаем на первый разрешённый */
        const first = occ.formats[0];
        const alt = document.querySelector(`input[name="bnFormat"][value="${first}"]`);
        if (alt) alt.checked = true;
      }
    });

    /* обязательные и запрещённые услуги */
    document.querySelectorAll('#bnExtras input').forEach(cb => {
      const key = cb.value;
      const blocked = occ.blockedExtras.includes(key);
      const forced = occ.forceExtras.includes(key);

      const label = cb.closest('.bn-extra');

      if (blocked) {
        cb.checked = false;
        cb.disabled = true;
        cb.dataset.auto = '';
        if (label) {
          label.classList.add('bn-extra-blocked');
          label.title = 'Недоступно для этого повода';
        }
        return;
      }

      cb.disabled = false;
      if (label) {
        label.classList.remove('bn-extra-blocked');
        label.removeAttribute('title');
      }

      if (forced) {
        /* включаем сами и помечаем, что это сделал автомат */
        if (!cb.checked) {
          cb.checked = true;
          cb.dataset.auto = '1';
        }
      } else if (cb.dataset.auto === '1') {
        /* повод сменился — снимаем то, что автомат ставил сам,
           но не трогаем выбор гостя */
        cb.checked = false;
        cb.dataset.auto = '';
      }
    });
  }

  /* ---------- Состав ---------- */
  function renderComposition(format) {
    const box = $('bnComposition');
    if (!box) return;

    const c = COMPOSITION[format];
    if (!c) { box.innerHTML = ''; return; }

    box.innerHTML = `
      <div class="bn-comp-card">
        <div class="bn-comp-head">
          <strong>${c.title}</strong>
          <span>${c.note}</span>
        </div>
        <ul class="bn-comp-list">
          ${c.items.map(i => `<li>${i}</li>`).join('')}
        </ul>
      </div>`;
  }

  /* ---------- Отрисовка ---------- */
  function render() {
    const form = readForm();
    applyOccasion(form.occasion);
    const r = calc(readForm());   /* перечитываем после смены формата/услуг */
    const valid = form.guests >= 5;

    $('bnPerPerson').textContent = valid ? fmt(r.perPerson) : '—';
    $('bnGuestCount').textContent = valid ? form.guests + ' чел.' : '—';
    $('bnMenuSum').textContent = valid ? fmt(r.menuSum) : '—';
    $('bnHallSum').textContent = !valid
      ? '—'
      : (r.hallRate > 0 ? fmt(r.hallSum) + ' (' + r.hallRate + '%)' : 'без надбавки');

    const extrasRow = $('bnExtrasRow');
    if (valid && r.extrasSum > 0) {
      extrasRow.style.display = '';
      $('bnExtrasSum').textContent = fmt(r.extrasSum);
    } else {
      extrasRow.style.display = 'none';
    }

    /* скидка (корпоратив) */
    const discRow = $('bnDiscountRow');
    if (discRow) {
      if (valid && r.discountPercent > 0) {
        discRow.style.display = '';
        $('bnDiscountSum').textContent = '−' + fmt(r.discountSum) + ' (' + r.discountPercent + '%)';
      } else {
        discRow.style.display = 'none';
      }
    }

    /* состав выбранного формата */
    renderComposition(form.format);

    /* без гостей итог не считаем — показываем прочерк */
    $('bnTotal').textContent = valid ? fmt(r.total) : '—';

    const perPersonTotal = valid
      ? Math.round(r.total / form.guests).toLocaleString('ru-RU') + ' ₽ на человека'
      : '';
    $('bnPerPersonTotal').textContent = perPersonTotal;
  }

  /* ---------- Проверки ---------- */
  function validate() {
    const form = readForm();

    if (!form.guests || form.guests < 5) {
      return { ok: false, msg: 'Укажите количество гостей — от 5 человек' };
    }
    if (form.guests > 100) {
      return { ok: false, msg: 'Больше 100 гостей — позвоните нам напрямую' };
    }

    const dateVal = $('bnDate')?.value;
    if (!dateVal) {
      return { ok: false, msg: 'Выберите дату банкета' };
    }
    const chosen = new Date(dateVal + 'T00:00:00');
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen < today) {
      return { ok: false, msg: 'Дата не может быть в прошлом' };
    }

    const name = $('bnName')?.value.trim();
    if (!name) {
      return { ok: false, msg: 'Впишите имя — мы должны знать, к кому обращаться' };
    }

    const phone = $('bnPhone')?.value.trim();
    if (!phone || phone.replace(/\D/g, '').length < 10) {
      return { ok: false, msg: 'Укажите телефон для связи' };
    }

    return { ok: true };
  }

  /* ---------- Отправка заявки ---------- */
  function submit() {
    const check = validate();
    const note = $('bnNote');

    if (!check.ok) {
      note.textContent = check.msg;
      note.className = 'bn-note bn-note-error';
      return;
    }

    const form = readForm();
    const r = calc(form);

    const booking = {
      id: 'bn-' + Date.now().toString(36),
      type: 'banquet',
      name: $('bnName').value.trim(),
      phone: $('bnPhone').value.trim(),
      date: $('bnDate').value,
      guests: form.guests,
      format: FORMAT_NAMES[form.format],
      hall: HALL_NAMES[form.hall],
      extras: form.extras.map(e => e.key),
      occasion: OCCASIONS[form.occasion]?.name || 'День рождения взрослый',
      occasionKey: form.occasion,
      total: r.total,
      status: 'Новая',
      created: new Date().toISOString()
    };

    try {
      const list = JSON.parse(localStorage.getItem('tk_bookings') || '[]');
      list.push(booking);
      localStorage.setItem('tk_bookings', JSON.stringify(list));

      note.textContent = 'Заявка отправлена. Итого: ' + fmt(r.total) +
        '. Мы позвоним в течение дня.';
      note.className = 'bn-note bn-note-ok';

      if (typeof App !== 'undefined' && App.toast) {
        App.toast('Заявка на банкет отправлена', 'success');
      }
    } catch (e) {
      note.textContent = 'Не удалось сохранить заявку. Попробуйте ещё раз.';
      note.className = 'bn-note bn-note-error';
    }
  }

  /* ---------- Подстановка из профиля ---------- */
  function fillFromProfile() {
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem('tk_session') || 'null');
    } catch (e) { return; }
    if (!session || !session.login) return;

    let users = [];
    try {
      users = JSON.parse(localStorage.getItem('tk_users') || '[]');
    } catch (e) { return; }

    const me = users.find(u => u.login === session.login);
    if (!me) return;

    const nameEl = $('bnName');
    const phoneEl = $('bnPhone');

    if (nameEl && me.name) {
      nameEl.value = me.name;
      nameEl.readOnly = true;
      nameEl.classList.add('bn-locked');
      const hint = document.createElement('div');
      hint.className = 'banquet-hint';
      hint.textContent = 'Имя из профиля — менять не нужно.';
      nameEl.parentNode.appendChild(hint);
    }

    if (phoneEl && me.phone) {
      phoneEl.value = me.phone;
      phoneEl.readOnly = true;
      phoneEl.classList.add('bn-locked');
      const hint = document.createElement('div');
      hint.className = 'banquet-hint';
      hint.textContent = 'Телефон из профиля. В рабочей версии здесь проверка кодом из СМС.';
      phoneEl.parentNode.appendChild(hint);
    }
  }

  /* ---------- Запуск ---------- */
  function init() {
    if (!$('bnGuests')) return;

    fillFromProfile();

    /* дата — не раньше сегодня (берём ЛОКАЛЬНУЮ дату, не UTC) */
    const dateEl = $('bnDate');
    if (dateEl) {
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      const today = now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
      dateEl.min = today;
      if (!dateEl.value || dateEl.value < today) dateEl.value = today;
    }

    /* считаем сразу и на любое изменение */
    ['bnGuests', 'bnHall', 'bnDate', 'bnName', 'bnPhone', 'bnOccasion'].forEach(id => {
      $(id)?.addEventListener('input', render);
      $(id)?.addEventListener('change', render);
    });

    document.querySelectorAll('input[name="bnFormat"], #bnExtras input').forEach(el => {
      el.addEventListener('change', () => {
        if (el.type === 'checkbox') el.dataset.auto = '';
        render();
      });
    });

    $('bnSubmit')?.addEventListener('click', submit);

    render();
  }

  document.addEventListener('DOMContentLoaded', init);

  /* для тестов */
  if (typeof window !== 'undefined') {
    window.BanquetCalc = { calc, readForm, PRICE_PER_PERSON, HALL_RATE };
  }
})();
