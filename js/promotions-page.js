/* ==========================================================================
   promotions-page.js — акции страницы «Акции», с учётом правок из админки
   ========================================================================== */
'use strict';

(() => {

  /* Базовый список — то, что видно, если админ ничего не менял */
  const PROMO_BASE = [
    { title: 'Новогодний сет', text: 'Пять блюд + бокал шампанского для двоих — 4 990 ₽', badge: '🎄 Новогоднее', meta: 'с 20 декабря по 14 января', ny: true },
    { title: 'Корпоратив под ключ', text: 'Банкет на 10+ человек, ведущий и украшение зала — скидка 15%', badge: '🎅 Для компаний', meta: 'бронь за 5 дней', ny: true },
    { title: 'Новогодняя ночь', text: 'Праздничная программа, живая музыка и фейерверк — 7 900 ₽ с человека', badge: '🥂 Новый год', meta: '31 декабря, 21:00 – 03:00', ny: true },
    { title: 'Шампанское в подарок', text: 'Бутылка просекко при заказе от 5 000 ₽ в декабре', badge: '🍾 Подарок', meta: 'до 31 декабря', ny: true },
    { title: 'Счастливые часы', text: 'Скидка 20% на все напитки с 14:00 до 16:00 в будние дни', badge: '🔥 Горячее предложение', meta: 'Действует до 31 января 2027' },
    { title: 'День рождения', text: 'Именинникам — скидка 15% на весь счёт и десерт в подарок', badge: '🎉 Акция', meta: 'При предъявлении паспорта' },
    { title: 'Бизнес-ланч', text: 'Суп + горячее + напиток всего за 590 ₽ с 12:00 до 15:00', badge: '🍕 Комбо', meta: 'По будням' },
    { title: 'Романтический ужин', text: 'Два блюда + десерт + бутылка вина — 3 900 ₽ на двоих', badge: '💕 Для двоих', meta: 'По предварительной брони' },
    { title: 'Студенческая скидка', text: 'Скидка 10% на всё меню при предъявлении студенческого', badge: '🎓 Студентам', meta: 'Ежедневно' },
    { title: 'Утреннее меню', text: 'Завтраки с 8:00 до 11:00 — каша, омлет или сырники + кофе', badge: '🌅 Завтраки', meta: '590 ₽' }
  ];

  function card(p) {
    const cls = p.ny ? 'promo-card promo-new-year fade-in' : 'promo-card fade-in';
    const badgeCls = p.ny ? 'promo-badge promo-badge-ny' : 'promo-badge';
    return `
      <div class="${cls}">
        <div class="${badgeCls}">${esc(p.badge || '')}</div>
        <h3>${esc(p.title || '')}</h3>
        <p>${esc(p.text || '')}</p>
        <div class="promo-meta">${esc(p.meta || '')}</div>
      </div>`;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function init() {
    const grid = document.getElementById('promoGrid');
    if (!grid) return;

    let list = PROMO_BASE;
    try {
      const saved = JSON.parse(localStorage.getItem('tk_promos') || 'null');
      if (Array.isArray(saved) && saved.length) {
        /* у админки нет флага ny — новогодние узнаём по бейджу */
        list = saved.map(p => ({
          ...p,
          ny: p.ny != null ? p.ny : /🎄|🎅|🥂|🍾/.test(p.badge || '')
        }));
      }
    } catch (e) { /* битые данные — базовый список */ }

    grid.innerHTML = list.map(card).join('');

    /* проявляем карточки — иначе fade-in оставляет их невидимыми */
    if (typeof App !== 'undefined' && App.refreshFadeIn) {
      App.refreshFadeIn();
    } else {
      grid.querySelectorAll('.fade-in').forEach(el => el.classList.add('visible'));
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
