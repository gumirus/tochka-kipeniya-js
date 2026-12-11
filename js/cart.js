/* ==========================================================================
   cart.js — корзина «Точка Кипения»
   ========================================================================== */
'use strict';

(() => {

  const CART_KEY = 'tk_cart';
  const ORDERS_KEY = 'tk_orders';

  const menuCache = {};

  /* ---------- Хранилище ---------- */
  function getCart() {
    return App.storage.get(CART_KEY, []);
  }

  function setCart(items) {
    App.storage.set(CART_KEY, items);
    updateBadge();
    renderCart();
  }

  function count() {
    return getCart().reduce((s, i) => s + i.qty, 0);
  }

  function total() {
    return getCart().reduce((s, i) => s + i.price * i.qty, 0);
  }

  /* ---------- Добавление ---------- */
  function add(dish) {
    const cart = getCart();
    const found = cart.find(i => i.id === dish.id);
    if (found) {
      found.qty += 1;
    } else {
      cart.push({ id: dish.id, name: dish.name, price: dish.price, image: dish.image, qty: 1 });
    }
    menuCache[dish.id] = dish;
    setCart(cart);
    App.toast(`«${dish.name}» в корзине`, 'success');
  }

  function changeQty(id, delta) {
    const cart = getCart();
    const item = cart.find(i => i.id === id);
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) {
      setCart(cart.filter(i => i.id !== id));
    } else {
      setCart(cart);
    }
  }

  function remove(id) {
    setCart(getCart().filter(i => i.id !== id));
  }

  /* ---------- Бейдж ---------- */
  function updateBadge() {
    const badge = document.getElementById('cartBadge');
    if (!badge) return;
    const n = count();
    badge.textContent = n;
    badge.style.display = n ? '' : 'none';
  }

  /* ---------- Отрисовка корзины ---------- */
  function renderCart() {
    const body = document.getElementById('cartBody');
    const totalEl = document.getElementById('cartTotal');
    if (!body) return;

    const cart = getCart();

    if (!cart.length) {
      body.innerHTML = `
        <div class="cart-empty">
          <div class="icon">🛒</div>
          <p>Корзина пуста</p>
          <p style="font-size:13px">Добавьте блюда из меню</p>
        </div>`;
      if (totalEl) totalEl.textContent = '0 ₽';
      const btn = document.getElementById('checkoutBtn');
      if (btn) btn.disabled = true;
      return;
    }

    body.innerHTML = cart.map(i => `
      <div class="cart-item">
        <img src="${App.escapeHtml(i.image)}" alt="${App.escapeHtml(i.name)}">
        <div class="cart-item-info">
          <div class="cart-item-name">${App.escapeHtml(i.name)}</div>
          <div class="cart-item-price">${App.formatPrice(i.price)}</div>
        </div>
        <div class="cart-qty">
          <button type="button" data-act="minus" data-id="${i.id}">−</button>
          <span>${i.qty}</span>
          <button type="button" data-act="plus" data-id="${i.id}">+</button>
        </div>
        <button type="button" data-act="remove" data-id="${i.id}"
          style="background:none;border:none;color:#C62828;cursor:pointer;font-size:16px">×</button>
      </div>`).join('');

    body.querySelectorAll('[data-act]').forEach(btn => {
      const id = Number(btn.dataset.id);
      btn.addEventListener('click', () => {
        if (btn.dataset.act === 'plus') changeQty(id, 1);
        else if (btn.dataset.act === 'minus') changeQty(id, -1);
        else if (btn.dataset.act === 'remove') remove(id);
      });
    });

    if (totalEl) totalEl.textContent = App.formatPrice(total());
    const checkout = document.getElementById('checkoutBtn');
    if (checkout) checkout.disabled = false;
  }

  /* ---------- Оформление ---------- */
  function checkout() {
    const cart = getCart();
    if (!cart.length) return;

    const session = App.storage.get('tk_session', null);
    const users = App.storage.get('tk_users', []);
    const user = session ? users.find(u =>
      u.login.toLowerCase() === (session.login || '').toLowerCase()) : null;

    const order = {
      id: Math.floor(1000 + Math.random() * 9000),
      user: user?.name || session?.name || 'Гость',
      created: new Date().toISOString(),
      status: 'Принят',
      items: cart.map(i => ({ name: i.name, price: i.price, qty: i.qty })),
      total: total()
    };

    App.storage.set(ORDERS_KEY, [...App.storage.get(ORDERS_KEY, []), order]);
    App.storage.set(CART_KEY, []);
    updateBadge();
    renderCart();
    closePanel();

    App.toast(`Заказ №${order.id} оформлен!`, 'success');

    /* Предложение посмотреть в профиле */
    setTimeout(() => {
      if (confirm(`Заказ №${order.id} на ${App.formatPrice(order.total)} принят.\n\nПерейти в профиль?`)) {
        location.href = 'profile.html';
      }
    }, 600);
  }

  /* ---------- Панель ---------- */
  function openPanel() {
    document.getElementById('cartPanel')?.classList.add('open');
    document.getElementById('cartOverlay')?.classList.add('open');
    document.body.style.overflow = 'hidden';
    renderCart();
  }

  function closePanel() {
    document.getElementById('cartPanel')?.classList.remove('open');
    document.getElementById('cartOverlay')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  /* ---------- Инициализация ---------- */
  function init() {
    const cartBtn = document.getElementById('cartBtn');
    if (cartBtn) {
      cartBtn.addEventListener('click', e => {
        e.preventDefault();
        openPanel();
      });
    }

    document.getElementById('closeCart')?.addEventListener('click', closePanel);
    document.getElementById('cartOverlay')?.addEventListener('click', closePanel);
    document.getElementById('checkoutBtn')?.addEventListener('click', checkout);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closePanel();
    });

    updateBadge();
    renderCart();

    /* Кнопки «В корзину» на карточках */
    document.addEventListener('click', e => {
      const btn = e.target.closest('[data-add-cart]');
      if (!btn) return;
      e.preventDefault();
      e.stopPropagation();
      const id = Number(btn.dataset.addCart);
      const dish = menuCache[id] || App.currentDishes?.find(d => d.id === id);
      if (dish) add(dish);
    });
  }

  /* Экспорт */
  window.Cart = { add, open: openPanel, close: closePanel, count, total };

  document.addEventListener('DOMContentLoaded', init);
})();
