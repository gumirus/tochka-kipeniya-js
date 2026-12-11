/* ==========================================================================
   reviews.js — страница отзывов «Точка Кипения» (чистый JS)
   ========================================================================== */
'use strict';

(() => {

  const KEY = 'tk_reviews';
  let base = [];
  let dishes = [];
  let rating = 0;

  let els = {};

  function all() {
    return [...App.storage.get(KEY, []), ...base];
  }

  function average(list) {
    if (!list.length) return '—';
    const s = list.reduce((a, r) => a + Number(r.rating), 0);
    return (s / list.length).toFixed(1);
  }

  function stars(n) {
    let h = '';
    for (let i = 1; i <= 5; i++) h += `<span class="${i <= n ? '' : 'dim'}">★</span>`;
    return h;
  }

  function card(r) {
    const own = r.id > 1_000_000;
    return `
      <article class="review-card">
        <div class="review-head">
          <div>
            <strong>${App.escapeHtml(r.author)}</strong>
            ${r.dishName ? `<div class="review-dish">о блюде «${App.escapeHtml(r.dishName)}»</div>` : ''}
          </div>
          <div style="text-align:right">
            <div class="review-stars">${stars(r.rating)}</div>
            <div class="review-date">${App.formatDate(r.date)}</div>
          </div>
        </div>
        <p class="review-text">${App.escapeHtml(r.text)}</p>
        ${own ? `<button type="button" class="btn-remove" data-id="${r.id}" style="margin-top:10px">Удалить</button>` : ''}
      </article>`;
  }

  function render() {
    const filter = els.filter ? els.filter.value : 'all';
    const everything = all();
    let list = [...everything].sort((a, b) => b.date.localeCompare(a.date));
    if (filter !== 'all') list = list.filter(r => Number(r.rating) === Number(filter));

    els.total.textContent = everything.length;
    els.avg.textContent = average(everything);

    if (!list.length) {
      els.list.innerHTML = `<div class="no-results"><p>Отзывов пока нет.</p></div>`;
      return;
    }

    els.list.innerHTML = list.map(card).join('');
    els.list.querySelectorAll('.btn-remove').forEach(btn => {
      btn.addEventListener('click', () => {
        if (!confirm('Удалить отзыв?')) return;
        App.storage.set(KEY, App.storage.get(KEY, []).filter(r => r.id !== Number(btn.dataset.id)));
        render();
        App.toast('Отзыв удалён');
      });
    });
  }

  function initStars() {
    const spans = els.rating.querySelectorAll('span');
    spans.forEach(sp => {
      sp.addEventListener('mouseenter', () => {
        const v = Number(sp.dataset.value);
        spans.forEach(s => s.classList.toggle('active', Number(s.dataset.value) <= v));
      });
      sp.addEventListener('click', () => {
        rating = Number(sp.dataset.value);
        spans.forEach(s => s.classList.toggle('active', Number(s.dataset.value) <= rating));
        els.ratingError.style.display = 'none';
      });
    });
    els.rating.addEventListener('mouseleave', () => {
      spans.forEach(s => s.classList.toggle('active', Number(s.dataset.value) <= rating));
    });
  }

  function fillDishes() {
    els.dish.innerHTML = '<option value="">— без привязки —</option>' +
      dishes.map(d => `<option value="${d.id}" data-name="${App.escapeHtml(d.name)}">${App.escapeHtml(d.name)}</option>`).join('');
  }

  function submit(e) {
    e.preventDefault();

    const author = els.author.value.trim();
    const text = els.text.value.trim();
    const opt = els.dish.selectedOptions[0];

    let ok = true;
    const aField = els.author.closest('.field');
    if (author.length < 2) { aField.classList.add('has-error'); ok = false; }
    else aField.classList.remove('has-error');

    const tField = els.text.closest('.field');
    if (text.length < 10) { tField.classList.add('has-error'); ok = false; }
    else tField.classList.remove('has-error');

    if (!rating) { els.ratingError.style.display = 'block'; ok = false; }

    if (!ok) { App.toast('Заполните поля и поставьте оценку', 'error'); return; }

    const review = {
      id: Date.now(),
      author,
      text,
      rating,
      date: new Date().toISOString().split('T')[0],
      dishId: opt && opt.value ? Number(opt.value) : null,
      dishName: opt && opt.value ? opt.dataset.name : null
    };

    App.storage.set(KEY, [review, ...App.storage.get(KEY, [])]);
    els.form.reset();
    rating = 0;
    els.rating.querySelectorAll('span').forEach(s => s.classList.remove('active'));
    render();
    App.toast('Спасибо за отзыв!');
  }

  /* Если пользователь вошёл — имя подставляем и блокируем */
  function applyUserIdentity() {
    const field = document.getElementById('reviewAuthor');
    if (!field) return;

    const hint = field.closest('.field')?.querySelector('.field-hint');
    const session = App.storage.get('tk_session', null);

    if (!session) {
      if (hint) hint.innerHTML = '<a href="login.html">Войдите</a>, и имя подставится само';
      return;
    }

    const users = App.storage.get('tk_users', []);
    const user = users.find(u =>
      u.login.toLowerCase() === (session.login || '').toLowerCase());

    const name = user?.name || session.name;
    if (!name) return;

    field.value = name;
    field.readOnly = true;
    field.classList.add('input-disabled');
    if (hint) hint.textContent = 'Имя из профиля — менять не нужно';
  }

  async function init() {
    els.list = document.getElementById('reviewsList');
    els.total = document.getElementById('totalReviews');
    els.avg = document.getElementById('avgRating');
    els.filter = document.getElementById('ratingFilter');
    els.form = document.getElementById('reviewForm');
    els.author = document.getElementById('reviewAuthor');
    applyUserIdentity();
    els.text = document.getElementById('reviewText');
    els.dish = document.getElementById('reviewDish');
    els.rating = document.getElementById('ratingInput');
    els.ratingError = document.getElementById('ratingError');

    if (!els.list) return;

    try {
      const [rev, menu] = await Promise.all([
        App.loadJson('data/reviews.json'),
        App.loadJson('data/menu.json').catch(() => ({ dishes: [] }))
      ]);
      base = rev.reviews || [];
      dishes = menu.dishes || [];
    } catch (e) { console.error(e); }

    fillDishes();
    initStars();
    els.filter.addEventListener('change', render);
    els.form.addEventListener('submit', submit);
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
