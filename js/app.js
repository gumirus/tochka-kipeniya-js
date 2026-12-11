/* ==========================================================================
   app.js — общие утилиты «Точка Кипения» (чистый JS-вариант)
   ========================================================================== */
'use strict';

const App = (() => {

  function toast(message, type = 'success') {
    let el = document.querySelector('.toast');
    if (!el) {
      el = document.createElement('div');
      el.className = 'toast';
      document.body.appendChild(el);
    }
    el.textContent = message;
    el.classList.toggle('toast-error', type === 'error');
    void el.offsetWidth;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3200);
  }

  function escapeHtml(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatPrice(v) {
    return new Intl.NumberFormat('ru-RU').format(v) + ' ₽';
  }

  function formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-');
    const months = ['января','февраля','марта','апреля','мая','июня',
                    'июля','августа','сентября','октября','ноября','декабря'];
    return `${Number(d)} ${months[Number(m) - 1]} ${y}`;
  }

  function plural(n, one, few, many) {
    const m10 = n % 10, m100 = n % 100;
    if (m10 === 1 && m100 !== 11) return one;
    if (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20)) return few;
    return many;
  }

  async  function loadJson(path) {
    /* version-параметр отбивает кэш браузера при обновлении данных */
    const url = path + (path.includes('?') ? '&' : '?') + 'v=20261211z';
    const r = await fetch(url, { cache: 'no-store' });
    if (!r.ok) throw new Error('Не удалось загрузить ' + path);
    return r.json();
  }

  const storage = {
    get(key, fallback = []) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch (e) { console.error(e); return false; }
    }
  };

  /* Бургер-меню */
  function initBurger() {
    const btn = document.getElementById('burgerBtn');
    const nav = document.getElementById('mainNav');
    if (!btn || !nav) return;
    btn.addEventListener('click', () => {
      btn.classList.toggle('active');
      nav.classList.toggle('mobile-open');
      document.body.classList.toggle('menu-open');
    });
    nav.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => {
        btn.classList.remove('active');
        nav.classList.remove('mobile-open');
        document.body.classList.remove('menu-open');
      });
    });
  }

  /* Появление элементов при скролле */
  let fadeObserver = null;

  function initFadeIn() {
    if (!fadeObserver) {
      fadeObserver = new IntersectionObserver(entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            e.target.classList.add('visible');
            fadeObserver.unobserve(e.target);
          }
        });
      }, { threshold: 0.12 });
    }
    document.querySelectorAll('.fade-in:not(.visible)').forEach(el => fadeObserver.observe(el));
  }

  /* Повторная инициализация после динамической вставки */
  function refreshFadeIn() { initFadeIn(); }

  /* Счётчики статистики */
  function initCounters() {
    const nums = document.querySelectorAll('.stat-number[data-target]');
    if (!nums.length) return;
    const animate = el => {
      const target = Number(el.dataset.target);
      const dur = 1600;
      const start = performance.now();
      const step = now => {
        const p = Math.min(1, (now - start) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased);
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = target;
      };
      requestAnimationFrame(step);
    };
    const io = new IntersectionObserver(entries => {
      entries.forEach(e => {
        if (e.isIntersecting) { animate(e.target); io.unobserve(e.target); }
      });
    }, { threshold: 0.5 });
    nums.forEach(n => io.observe(n));
  }

  /* Подсветка активного пункта меню (с учётом якорей) */
  function navLinks() {
    const nav = document.getElementById('mainNav') || document.querySelector('.nav');
    return nav ? [...nav.querySelectorAll('a')] : [];
  }

  function highlightNav() {
    const path = location.pathname.split('/').pop() || 'index.html';
    const hash = location.hash || '';
    const links = navLinks();
    links.forEach(l => l.classList.remove('active'));
    if (!links.length) return;

    /* 1. Якорь на текущей странице */
    if (hash) {
      const byAnchor = links.find(a => {
        const href = a.getAttribute('href') || '';
        const [file, frag] = href.split('#');
        const target = file || 'index.html';
        return target === path && ('#' + (frag || '')) === hash;
      });
      if (byAnchor) { byAnchor.classList.add('active'); return; }
    }

    /* 2. Обычная страница */
    const byPage = links.find(a => (a.getAttribute('href') || '') === path);
    if (byPage) byPage.classList.add('active');
  }

  /* Пересчёт при смене якоря */
  window.addEventListener('hashchange', highlightNav);

  /* Клик по якорной ссылке на той же странице */
  function initAnchorNav() {
    navLinks().forEach(link => {
      if ((link.getAttribute('href') || '').includes('#')) {
        link.addEventListener('click', () => setTimeout(highlightNav, 10));
      }
    });
  }

  /* ---------- Модалка блюда ---------- */
  let dishModalEl = null;

  /* ---------- Полноэкранный просмотр фото ---------- */
  let lightboxEl = null;

  function ensureLightbox() {
    if (lightboxEl) return lightboxEl;

    lightboxEl = document.createElement('div');
    lightboxEl.className = 'lightbox';
    lightboxEl.id = 'lightbox';
    lightboxEl.innerHTML = `
      <div class="lightbox-bg" id="lightboxBg"></div>
      <button class="lightbox-close" type="button" aria-label="Закрыть">&times;</button>
      <div class="lightbox-hint">Нажмите в любом месте, чтобы закрыть</div>
      <img src="" alt="" id="lightboxImg">
      <div class="lightbox-caption" id="lightboxCaption"></div>`;

    document.body.appendChild(lightboxEl);

    lightboxEl.addEventListener('click', closeLightbox);

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && lightboxEl.classList.contains('active')) {
        e.stopPropagation();
        closeLightbox();
      }
    });

    return lightboxEl;
  }

  function openLightbox(src, caption) {
    const el = ensureLightbox();
    el.querySelector('#lightboxImg').src = src;
    el.querySelector('#lightboxImg').alt = caption || '';
    const bg = el.querySelector('#lightboxBg');
    if (bg) bg.style.backgroundImage = `url("${src}")`;
    el.querySelector('#lightboxCaption').textContent = caption || '';
    el.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeLightbox() {
    if (!lightboxEl) return;
    lightboxEl.classList.remove('active');
    /* если модалка блюда ещё открыта — вернуть блокировку скролла */
    if (dishModalEl && dishModalEl.classList.contains('active')) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
  }

  function ensureDishModal() {
    if (dishModalEl) return dishModalEl;

    dishModalEl = document.createElement('div');
    dishModalEl.className = 'dish-modal-overlay';
    dishModalEl.id = 'dishModal';
    dishModalEl.innerHTML = `
      <div class="dish-modal-content">
        <button class="dish-modal-close" type="button" aria-label="Закрыть">&times;</button>
        <div class="dish-modal-layout">
          <div class="dish-modal-image" id="dmImageBox">
            <img src="" alt="" id="dmImage">
            <div class="dish-modal-img-zoom">🔍</div>
          </div>
          <div class="dish-modal-info">
            <h2 id="dmName"></h2>
            <div class="dish-modal-meta">
              <span class="dish-modal-weight" id="dmWeight"></span>
              <span class="dish-modal-price" id="dmPrice"></span>
              <span class="age-badge age-badge-inline" id="dmAge" style="display:none">21+</span>
            </div>
            <div class="dish-modal-desc" id="dmDesc"></div>
            <div class="dish-modal-ingredients">
              <h4>🧂 Состав</h4>
              <p id="dmIngredients"></p>
            </div>
          </div>
        </div>
      </div>`;
    document.body.appendChild(dishModalEl);

    dishModalEl.addEventListener('click', e => {
      if (e.target === dishModalEl) closeDishModal();
    });
    dishModalEl.querySelector('.dish-modal-close').addEventListener('click', closeDishModal);

    /* Клик по фото — полноэкранный просмотр */
    const imgBox = dishModalEl.querySelector('#dmImageBox');
    imgBox.addEventListener('click', e => {
      e.stopPropagation();
      const img = imgBox.querySelector('img');
      if (img && img.src) openLightbox(img.src, img.alt);
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && dishModalEl.classList.contains('active')) closeDishModal();
    });

    return dishModalEl;
  }

  function openDishModal(dish) {
    const el = ensureDishModal();
    el.querySelector('#dmImage').src = dish.image || 'images/placeholder.jpg';
    el.querySelector('#dmImage').alt = dish.name;
    el.querySelector('#dmName').textContent = dish.name;
    el.querySelector('#dmWeight').textContent = dish.weight || '';
    const ageEl = el.querySelector('#dmAge');
    if (ageEl) ageEl.style.display = dish.alcohol ? '' : 'none';
    el.querySelector('#dmPrice').textContent = formatPrice(dish.price);
    el.querySelector('#dmDesc').textContent = dish.description || 'Описание отсутствует';
    el.querySelector('#dmIngredients').textContent = dish.ingredients || 'Состав уточняйте у официанта';
    el.querySelector('#dmImageBox').classList.remove('zoomed');
    el.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeDishModal() {
    if (!dishModalEl) return;
    dishModalEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  function bindDishCards(container, dishes) {
    if (!container) return;
    container.querySelectorAll('.dish-card').forEach(card => {
      const id = Number(card.dataset.id);
      const dish = dishes.find(d => d.id === id);
      if (!dish) return;
      card.style.cursor = 'pointer';
      card.addEventListener('click', e => {
        if (e.target.closest('.btn')) return;
        openDishModal(dish);
      });
    });
  }

  /* ---------- Модалка фото сотрудника ---------- */
  let teamModalEl = null;

  function ensureTeamModal() {
    if (teamModalEl) return teamModalEl;
    teamModalEl = document.createElement('div');
    teamModalEl.className = 'team-modal-overlay';
    teamModalEl.id = 'teamModal';
    teamModalEl.innerHTML = `
      <div class="team-modal-inner">
        <img src="" alt="" id="tmImage">
        <div class="team-modal-caption">
          <h3 id="tmName"></h3>
          <div class="role" id="tmRole"></div>
          <div class="exp" id="tmExp"></div>
          <div class="tm-bio" id="tmBio"></div>
          <div class="tm-facts" id="tmFacts"></div>
        </div>
      </div>`;
    document.body.appendChild(teamModalEl);

    teamModalEl.addEventListener('click', e => {
      if (e.target === teamModalEl) closeTeamModal();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && teamModalEl.classList.contains('active')) closeTeamModal();
    });
    return teamModalEl;
  }

  function openTeamModal(member) {
    const el = ensureTeamModal();
    el.querySelector('#tmImage').src = member.photo;
    el.querySelector('#tmImage').alt = member.name;
    el.querySelector('#tmName').textContent = member.name;
    el.querySelector('#tmRole').textContent = member.role;
    el.querySelector('#tmExp').textContent = member.experience || '';

    const bioEl = el.querySelector('#tmBio');
    const factsEl = el.querySelector('#tmFacts');
    const bio = member.bio || [];
    const facts = member.facts || [];

    bioEl.innerHTML = bio.map(p => `<p>${escapeHtml(p)}</p>`).join('');
    bioEl.style.display = bio.length ? '' : 'none';

    factsEl.innerHTML = facts.map(f => `
      <div class="tm-fact">
        <strong>${escapeHtml(f.value)}</strong>
        <span>${escapeHtml(f.label)}</span>
      </div>`).join('');
    factsEl.style.display = facts.length ? '' : 'none';

    el.classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeTeamModal() {
    if (!teamModalEl) return;
    teamModalEl.classList.remove('active');
    document.body.style.overflow = '';
  }

  function bindTeamCards(container, team) {
    if (!container) return;
    container.querySelectorAll('.team-card').forEach(card => {
      const name = card.querySelector('h3')?.textContent.trim();
      const member = team.find(m => m.name === name);
      if (!member) return;
      card.style.cursor = 'pointer';
      card.addEventListener('click', () => openTeamModal(member));
    });
  }

  /* Кнопка в шапке: Войти или имя пользователя */
  function initHeaderUser() {
    const holder = document.querySelector('.header-actions');
    if (!holder) return;

    const session = storage.get('tk_session', null);
    /* ищем именно ссылку «Войти», не трогая корзину и другие кнопки */
    const link = holder.querySelector('a[href="login.html"], a.user-link');
    if (!link) return;

    if (session && session.name) {
      const users = storage.get('tk_users', []);
      const user = users.find(u =>
        (u.login || '').toLowerCase() === (session.login || '').toLowerCase());

      const isAdmin = user && user.role === 'admin';

      /* Админу — сразу в панель, клиентского профиля у него нет */
      link.href = isAdmin ? 'admin.html' : 'profile.html';
      link.textContent = isAdmin ? 'Панель' : session.name.split(' ')[0];
      link.classList.add('user-link');
      if (isAdmin) link.classList.add('admin-entry-link');
    } else {
      link.href = 'login.html';
      link.textContent = 'Войти';
      link.classList.remove('user-link');
    }
  }


  /* Текущий год в подписи — обновляется сам */
  function initCopyYear() {
    const el = document.getElementById('copyYear');
    if (el) el.textContent = new Date().getFullYear();
  }

  function init() {
    highlightNav();
    initAnchorNav();
    initBurger();
    initFadeIn();
    initCounters();
    initHeaderUser();
    initCopyYear();
  }

  document.addEventListener('DOMContentLoaded', init);

  return { toast, escapeHtml, formatPrice, formatDate, plural, loadJson, storage, refreshFadeIn, openLightbox, closeLightbox, openDishModal, closeDishModal, bindDishCards, openTeamModal, closeTeamModal, bindTeamCards };
})();
