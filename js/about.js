/* ==========================================================================
   about.js — страница «О нас»: команда с модалкой и FAQ
   ========================================================================== */
'use strict';

(() => {

  /* Команда с полными описаниями */
  const TEAM_BASE = [
    {
      id: 'staff-1',
      name: 'Антонио Бьянки',
      role: 'Шеф-повар',
      short: '15 лет опыта в ресторанах Мишлен',
      label: 'Наш шеф-повар',
      photo: 'images/team/1-chef.jpg',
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
    {
      id: 'staff-2',
      name: 'Анастасия Костюренко',
      role: 'Су-шеф',
      short: 'Специалист по итальянской кухне',
      label: 'Су-шеф',
      photo: 'images/team/2-sous-chef.jpg',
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
    {
      id: 'staff-3',
      name: 'Дмитрий Волков',
      role: 'Кондитер',
      short: 'Автор уникальных десертов',
      label: 'Кондитер',
      photo: 'images/team/3-pastry.jpg',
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
    {
      id: 'staff-4',
      name: 'Елена Преображенская',
      role: 'Сомелье',
      short: 'Эксперт по винным сочетаниям',
      label: 'Сомелье',
      photo: 'images/team/4-sommelier.jpg',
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
  ];

  /* Если админ менял команду — берём данные из tk_team */
  let TEAM = TEAM_BASE;
  try {
    const saved = JSON.parse(localStorage.getItem('tk_team') || 'null');
    if (Array.isArray(saved) && saved.length) {
      const visible = saved.filter(m => !m.hidden);
      TEAM = visible.map((m, i) => {
        /* сопоставляем по id, запасной вариант — по имени, потом по порядку */
        const base = (m.id && TEAM_BASE.find(b => b.id === m.id))
          || TEAM_BASE.find(b => b.name === m.name)
          || TEAM_BASE[i] || {};
        return {
          id: m.id || base.id,
          name: m.name || base.name,
          role: m.role || base.role,
          short: m.experience || base.short || '',
          label: m.role || base.label || '',
          photo: m.photo || base.photo,
          bio: m.bio ? String(m.bio).split(/\n+/).filter(Boolean) : (base.bio || []),
          facts: base.facts || []
        };
      });
    }
  } catch (e) { /* повреждённые данные — оставляем базовые */ }

  /* ---------- Карточка ---------- */
  function teamCard(m, i) {
    return `
      <article class="team-card fade-in team-card-click" data-member="${i}" tabindex="0"
               role="button" aria-label="Подробнее о ${App.escapeHtml(m.name)}">
        <div class="team-photo">
          <img src="${App.escapeHtml(m.photo)}" alt="${App.escapeHtml(m.name)}" loading="lazy">
          <span class="team-hint">Подробнее</span>
        </div>
        <div class="team-card-body">
          <h3>${App.escapeHtml(m.name)}</h3>
          <div class="team-role">${App.escapeHtml(m.role)}</div>
          <p>${App.escapeHtml(m.short)}</p>
        </div>
      </article>`;
  }

  /* ---------- Модалка ---------- */
  function openMember(m) {
    document.getElementById('mmPhoto').src = m.photo;
    document.getElementById('mmPhoto').alt = m.name;
    document.getElementById('mmLabel').textContent = m.label;
    document.getElementById('mmName').textContent = m.name;
    document.getElementById('mmRole').textContent = m.short;

    document.getElementById('mmBio').innerHTML =
      m.bio.map(p => `<p>${App.escapeHtml(p)}</p>`).join('');

    document.getElementById('mmFacts').innerHTML =
      (m.facts || []).map(f => `
        <div class="member-fact">
          <strong>${App.escapeHtml(f.value)}</strong>
          <span>${App.escapeHtml(f.label)}</span>
        </div>`).join('');

    document.getElementById('memberModal').classList.add('active');
    document.body.style.overflow = 'hidden';
  }

  function closeMember() {
    const modal = document.getElementById('memberModal');
    if (modal) modal.classList.remove('active');
    document.body.style.overflow = '';
  }

  /* ---------- FAQ ---------- */
  function initFaq() {
    document.querySelectorAll('.faq-question').forEach(btn => {
      btn.addEventListener('click', () => {
        const item = btn.closest('.faq-item');
        const wasOpen = item.classList.contains('open');
        document.querySelectorAll('.faq-item').forEach(i => i.classList.remove('open'));
        if (!wasOpen) item.classList.add('open');
      });
    });
  }

  function init() {
    const grid = document.getElementById('teamGrid');

    if (grid) {
      grid.innerHTML = TEAM.map(teamCard).join('');
      App.refreshFadeIn();

      grid.addEventListener('click', e => {
        const card = e.target.closest('[data-member]');
        if (!card) return;
        openMember(TEAM[Number(card.dataset.member)]);
      });

      grid.addEventListener('keydown', e => {
        if (e.key !== 'Enter' && e.key !== ' ') return;
        const card = e.target.closest('[data-member]');
        if (!card) return;
        e.preventDefault();
        openMember(TEAM[Number(card.dataset.member)]);
      });
    }

    document.getElementById('closeMemberModal')?.addEventListener('click', closeMember);
    document.getElementById('memberModal')?.addEventListener('click', e => {
      if (e.target.id === 'memberModal') closeMember();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeMember();
    });

    initFaq();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
