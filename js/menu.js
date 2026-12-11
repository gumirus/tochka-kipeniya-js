/* ==========================================================================
   menu.js — страница меню «Точка Кипения» (чистый JS)
   ========================================================================== */
'use strict';

(() => {

  const state = { all: [], categories: [], category: 'all', query: '' };

  const els = {};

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
          <button type="button" class="btn btn-cart" data-add-cart="${d.id}">В корзину</button>
        </div>
      </article>`;
  }

  function renderChips() {
    els.chips.innerHTML = state.categories.map(c => `
      <button type="button" class="chip ${state.category === c.id ? 'active' : ''}" data-id="${c.id}">
        ${App.escapeHtml(c.name)}
      </button>`).join('');

    els.chips.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        state.category = btn.dataset.id;
        /* запоминаем выбор в адресе, чтобы пережить перезагрузку */
        if (state.category === 'all') {
          history.replaceState(null, '', location.pathname);
        } else {
          history.replaceState(null, '', '#' + state.category);
        }
        els.chips.querySelectorAll('.chip').forEach(b => b.classList.toggle('active', b === btn));
        render();
      });
    });
  }

  function filtered() {
    let items = state.all;
    if (state.category !== 'all') {
      items = items.filter(i => {
        const cats = i.categories || [i.category];
        return cats.includes(state.category);
      });
    }
    if (state.query) {
      const q = state.query.toLowerCase().trim();
      items = items.filter(i =>
        i.name.toLowerCase().includes(q) || i.description.toLowerCase().includes(q));
    }
    return items;
  }

  function render() {
    const items = filtered();
    els.count.textContent = `${items.length} ${App.plural(items.length,'блюдо','блюда','блюд')}`;

    if (!items.length) {
      els.grid.innerHTML = `<div class="no-results"><p>Ничего не найдено. Попробуйте изменить фильтр.</p></div>`;
      return;
    }
    els.grid.innerHTML = items.map(dishCard).join('');
    App.currentDishes = state.all;
    App.refreshFadeIn();
    App.bindDishCards(els.grid, items);
  }

  async function init() {
    els.grid = document.getElementById('menuGrid');
    els.chips = document.getElementById('categoryChips');
    els.count = document.getElementById('resultsCount');
    const search = document.getElementById('searchInput');

    if (!els.grid) return;

    search.addEventListener('input', e => { state.query = e.target.value; render(); });

    try {
      const data = await App.loadJson('data/menu.json');
      /* Если админ правил меню — берём его версию */
    const custom = App.storage.get('tk_menu', null);
    state.all = custom || data.dishes || [];
      state.categories = data.categories || [{ id: 'all', name: 'Все блюда' }];

      /* восстанавливаем фильтр из адреса */
      const hash = (location.hash || '').replace('#', '');
      if (hash && state.categories.some(c => c.id === hash)) {
        state.category = hash;
      }

      renderChips();
      render();
    } catch (err) {
      console.error(err);
      els.grid.innerHTML = `<div class="no-results"><p>Не удалось загрузить меню.</p></div>`;
    }
  }

  /* кнопки назад/вперёд в браузере */
  window.addEventListener('hashchange', () => {
    const hash = (location.hash || '').replace('#', '') || 'all';
    if (state.categories.some(c => c.id === hash) && state.category !== hash) {
      state.category = hash;
      if (els.chips) {
        els.chips.querySelectorAll('.chip').forEach(b =>
          b.classList.toggle('active', b.dataset.id === hash));
      }
      render();
    }
  });

  document.addEventListener('DOMContentLoaded', init);
})();
