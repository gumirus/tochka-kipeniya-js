/* ============================================================
   Order Modal — красивое подтверждение заказа + авторегистрация
   ------------------------------------------------------------
   Владелец: при оформлении заказа предлагаем телефон или почту.
   Ввёл контакт → аккаунт создаётся на лету → заказ привязан
   к нему → в профиле клиент видит свой заказ.
   Пусто → оформляем как гость (заказ есть, в профиле не появится).
   Поле НЕ обязательное.
   ============================================================ */
(function () {
  'use strict';

  const USERS_KEY = 'tk_users';
  const SESSION_KEY = 'tk_session';
  const ORDERS_KEY = 'tk_orders';

  /* ---------- Проверка формата контакта ---------- */

  /** Возвращает 'phone' | 'email' | null */
  function detectContact(raw) {
    const v = (raw || '').trim();
    if (!v) return null;
    if (/^[^\s@]+@[^\s@]+\.[a-zA-Zа-яА-Я]{2,}$/.test(v)) return 'email';
    const digits = v.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) return 'phone';
    return null;
  }

  /** Красивое отображение телефона: +7 (999) 123-45-67 */
  function normalizeContact(raw, kind) {
    const v = (raw || '').trim();
    if (kind === 'email') return v.toLowerCase();
    let d = v.replace(/\D/g, '');
    if (d.length === 11 && d[0] === '8') d = '7' + d.slice(1);
    if (d.length === 10) d = '7' + d;
    if (d.length === 11 && d[0] === '7') {
      return `+7 (${d.slice(1, 4)}) ${d.slice(4, 7)}-${d.slice(7, 9)}-${d.slice(9, 11)}`;
    }
    return v;
  }

  /* ---------- Аккаунт ---------- */

  /**
   * Находит пользователя по контакту или создаёт нового.
   * Возвращает объект пользователя.
   */
  function upsertUser(contact, kind, name) {
    const users = App.storage.get(USERS_KEY, []);
    const login = contact.toLowerCase();
    let user = users.find(u => (u.login || '').toLowerCase() === login);

    if (!user) {
      const niceName = (!name || name === 'Гость') ? 'Клиент' : name;
      user = {
        name: niceName,
        login,
        contact,
        contactKind: kind,
        created: new Date().toISOString(),
        auto: true          // создан автоматически при заказе
      };
      users.push(user);
      App.storage.set(USERS_KEY, users);
    } else if (!user.contact) {
      user.contact = contact;
      user.contactKind = kind;
      App.storage.set(USERS_KEY, users);
    }

    App.storage.set(SESSION_KEY, { name: user.name, login: user.login });
    return user;
  }

  /** Привязывает заказ к пользователю (по id заказа). */
  function linkOrder(orderId, user) {
    const orders = App.storage.get(ORDERS_KEY, []);
    const idx = orders.findIndex(o => String(o.id) === String(orderId));
    if (idx === -1) return null;
    orders[idx].login = user.login;
    orders[idx].contact = user.contact;
    orders[idx].user = user.name;
    App.storage.set(ORDERS_KEY, orders);
    return orders[idx];
  }

  /* ---------- Разметка ---------- */

  function buildModal(order) {
    const wrap = document.createElement('div');
    wrap.className = 'om-overlay';
    wrap.id = 'orderModalOverlay';
    wrap.innerHTML = `
      <div class="om-modal" role="dialog" aria-modal="true" aria-labelledby="omTitle">
        <div class="om-icon">✓</div>
        <h2 class="om-title" id="omTitle">Заказ №${order.id} принят</h2>
        <p class="om-sum">Сумма: <strong>${App.formatPrice(order.total)}</strong></p>
        <p class="om-hint">Хотите видеть свои заказы? Оставьте телефон или почту —
          мы сохраним заказ за вами.</p>

        <label class="om-label" for="omContact">Телефон или почта</label>
        <input class="om-input" id="omContact" type="text" inputmode="text"
               placeholder="+7 (999) 123-45-67 или mail@example.com"
               autocomplete="tel">
        <div class="om-error" id="omError" hidden>Проверьте формат: телефон от 10 цифр или почта</div>

        <div class="om-actions">
          <button type="button" class="om-btn om-btn-primary" id="omGoProfile">Перейти в профиль</button>
          <button type="button" class="om-btn om-btn-ghost" id="omContinue">Продолжить выбор</button>
        </div>
        <button type="button" class="om-skip" id="omSkip">Оформить как гость</button>
      </div>`;
    return wrap;
  }

  /* ---------- Показ ---------- */

  function show(order) {
    // Не плодим дубли
    document.getElementById('orderModalOverlay')?.remove();

    // Прячем тосты — модалка сама сообщает результат
    document.querySelectorAll('.toast.show').forEach(t => t.classList.remove('show'));

    const overlay = buildModal(order);
    document.body.appendChild(overlay);
    document.body.style.overflow = 'hidden';

    const input = overlay.querySelector('#omContact');
    const error = overlay.querySelector('#omError');
    const btnProfile = overlay.querySelector('#omGoProfile');
    const btnContinue = overlay.querySelector('#omContinue');
    const btnSkip = overlay.querySelector('#omSkip');

    setTimeout(() => input.focus(), 80);

    function close() {
      overlay.remove();
      document.body.style.overflow = '';
    }

    /** Пробует привязать контакт. Возвращает true, если всё ок. */
    function tryLink() {
      const kind = detectContact(input.value);
      if (!kind) {
        error.hidden = false;
        input.classList.add('om-input-error');
        input.focus();
        return false;
      }
      error.hidden = true;
      input.classList.remove('om-input-error');

      const contact = normalizeContact(input.value, kind);
      const user = upsertUser(contact, kind, order.user);
      linkOrder(order.id, user);
      App.toast(`Заказ №${order.id} привязан к ${contact}`, 'success');
      return true;
    }

    btnProfile.addEventListener('click', () => {
      if (input.value.trim() && !tryLink()) return;
      if (!input.value.trim()) {
        // без контакта — просто в профиль как гость
        App.toast('Заказ сохранён. Укажите контакт, чтобы видеть его в профиле', 'error');
      }
      close();
      location.href = 'profile.html?tab=orders';
    });

    btnContinue.addEventListener('click', () => {
      if (input.value.trim()) tryLink();
      close();
    });

    btnSkip.addEventListener('click', () => {
      // Гость: показываем номер заказа — по нему можно найти заказ позже
      const body = overlay.querySelector('.om-modal');
      body.innerHTML = `
        <div class="om-icon">✓</div>
        <h2 class="om-title">Заказ №${order.id} принят</h2>
        <p class="om-sum">Сумма: <strong>${App.formatPrice(order.total)}</strong></p>
        <div class="om-ticket">
          <div class="om-ticket-label">Номер вашего заказа</div>
          <div class="om-ticket-no" id="omOrderNo">${order.id}</div>
          <button type="button" class="om-copy" id="omCopy">Скопировать номер</button>
        </div>
        <p class="om-hint">Запомните номер — по нему найдёте заказ в личном кабинете,
          даже без телефона.</p>
        <div class="om-actions">
          <button type="button" class="om-btn om-btn-primary" id="omClose">Готово</button>
        </div>`;

      const copy = overlay.querySelector('#omCopy');
      copy?.addEventListener('click', () => {
        const text = String(order.id);
        if (navigator.clipboard?.writeText) {
          navigator.clipboard.writeText(text).then(
            () => { copy.textContent = 'Скопировано ✓'; },
            () => { copy.textContent = text; }
          );
        } else {
          copy.textContent = text;
        }
      });

      overlay.querySelector('#omClose')?.addEventListener('click', close);
    });

    // Enter в поле — «в профиль»
    input.addEventListener('keydown', e => {
      if (e.key === 'Enter') { e.preventDefault(); btnProfile.click(); }
    });

    // Клик по фону — не закрываем (заказ уже оформлен, лучше явная кнопка)
    overlay.addEventListener('click', e => {
      if (e.target === overlay) App.toast('Выберите: профиль, продолжить или гость', 'error');
    });
  }

  window.OrderModal = { show, detectContact, normalizeContact };

  document.addEventListener('DOMContentLoaded', () => {
    // Если пришли по ссылке из «рассылки»: profile.html?order=3773&c=...
    const params = new URLSearchParams(location.search);
    const contact = params.get('c');
    if (contact && !App.storage.get(SESSION_KEY, null)) {
      const kind = detectContact(contact);
      if (kind) {
        upsertUser(normalizeContact(contact, kind), kind, 'Клиент');
        const clean = location.pathname + (params.get('order') ? `?order=${params.get('order')}` : '');
        history.replaceState(null, '', clean);
      }
    }
  });
})();
