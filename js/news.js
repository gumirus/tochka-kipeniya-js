/* ==========================================================================
   news.js — страница новостей «Точка Кипения»
   ========================================================================== */
'use strict';

(() => {

  let items = [];

  function card(n) {
    return `
      <article class="news-card fade-in" data-id="${n.id}">
        <img src="${App.escapeHtml(n.image)}" alt="${App.escapeHtml(n.title)}" loading="lazy">
        <div class="news-card-body">
          <span class="news-date">${App.escapeHtml(n.date)}</span>
          <h3>${App.escapeHtml(n.title)}</h3>
          <p>${App.escapeHtml(n.text)}</p>
          <button class="btn btn-small news-btn" type="button" data-id="${n.id}">Подробнее</button>
        </div>
      </article>`;
  }

  function openModal(n) {
    document.getElementById('nmImage').src = n.image;
    document.getElementById('nmImage').alt = n.title;
    document.getElementById('nmDate').textContent = n.date;
    document.getElementById('nmTitle').textContent = n.title;
    document.getElementById('nmText').textContent = n.full;
    document.getElementById('newsModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    document.getElementById('newsModal').classList.remove('active');
    document.body.style.overflow = '';
  }

  async function init() {
    const grid = document.getElementById('newsGrid');
    try {
      items = await App.loadJson('data/news.json');
    } catch (e) {
      grid.innerHTML = '<p style="text-align:center;padding:40px">Не удалось загрузить новости</p>';
      return;
    }

    grid.innerHTML = items.map(card).join('');
    App.refreshFadeIn();

    grid.addEventListener('click', e => {
      const btn = e.target.closest('.news-btn');
      if (!btn) return;
      const n = items.find(x => x.id === Number(btn.dataset.id));
      if (n) openModal(n);
    });

    document.getElementById('closeNewsModal').addEventListener('click', closeModal);
    document.getElementById('newsModal').addEventListener('click', e => {
      if (e.target.id === 'newsModal') closeModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeModal();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
