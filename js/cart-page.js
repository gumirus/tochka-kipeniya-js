/* ==========================================================================
   cart-page.js — отдельная страница корзины
   ========================================================================== */
'use strict';

(() => {

  const CART_KEY = 'tk_cart';
  const ORDERS_KEY = 'tk_orders';

  function getCart() { return App.storage.get(CART_KEY, []); }

  function setCart(items) {
    App.storage.set(CART_KEY, items);
    render();
  }

  function total() {
    return getCart().reduce((s, i) => s + i.price * i.qty, 0);
  }

  function count() {
    return getCart().reduce((s, i) => s + i.qty, 0);
  }

  function render() {
    const box = document.getElementById('cartItems');
    if (!box) return;

    const cart = getCart();

    if (!cart.length) {
      box.innerHTML = `
        <div class="cart-empty-page">
          <div class="empty-icon">🛒</div>
          <h3>Корзина пуста</h3>
          <p>Выберите блюда в меню — они появятся здесь</p>
          <a href="menu.html" class="btn">Перейти в меню</a>
        </div>`;
      updateSummary();
      return;
    }

    box.innerHTML = cart.map(i => `
      <div class="cart-row">
        <img src="${App.escapeHtml(i.image)}" alt="${App.escapeHtml(i.name)}">
        <div class="cart-row-info">
          <h4>${App.escapeHtml(i.name)}</h4>
          <div class="cart-row-price">${App.formatPrice(i.price)}</div>
        </div>
        <div class="cart-qty">
          <button type="button" data-act="minus" data-id="${i.id}">−</button>
          <span>${i.qty}</span>
          <button type="button" data-act="plus" data-id="${i.id}">+</button>
        </div>
        <div class="cart-row-sum">${App.formatPrice(i.price * i.qty)}</div>
        <button type="button" class="cart-row-remove" data-act="remove" data-id="${i.id}">×</button>
      </div>`).join('');

    box.querySelectorAll('[data-act]').forEach(btn => {
      const id = Number(btn.dataset.id);
      btn.addEventListener('click', () => {
        const cart = getCart();
        const item = cart.find(x => x.id === id);
        if (!item) return;

        if (btn.dataset.act === 'plus') item.qty += 1;
        else if (btn.dataset.act === 'minus') item.qty -= 1;
        else if (btn.dataset.act === 'remove') item.qty = 0;

        setCart(cart.filter(x => x.qty > 0));
      });
    });

    updateSummary();
  }

  function updateSummary() {
    const c = count();
    const t = total();
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };

    set('sumCount', c);
    set('sumTotal', App.formatPrice(t));
    set('sumPay', App.formatPrice(t));

    const badge = document.getElementById('cartBadge');
    if (badge) {
      badge.textContent = c;
      badge.style.display = c ? '' : 'none';
    }

    const btn = document.getElementById('checkoutBtn');
    if (btn) btn.disabled = c === 0;
  }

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
    render();

    App.toast(`Заказ №${order.id} оформлен на ${App.formatPrice(order.total)}`, 'success');

    setTimeout(() => {
      if (confirm(`Заказ №${order.id} принят.\n\nПерейти в личный кабинет?`)) {
        location.href = 'profile.html';
      }
    }, 700);
  }

  function init() {
    render();
    document.getElementById('checkoutBtn')?.addEventListener('click', checkout);
  }

  document.addEventListener('DOMContentLoaded', init);
})();
