/* ==========================================================================
   contact.js — контакты и бронирование «Точка Кипения»
   ========================================================================== */
'use strict';

(() => {

  const BOOKINGS_KEY = 'tk_bookings';

  /* ---------- Подстановка данных пользователя ---------- */
  function fillUserData() {
    const session = App.storage.get('tk_session', null);
    if (!session) return;

    const users = App.storage.get('tk_users', []);
    const user = users.find(u =>
      u.login.toLowerCase() === (session.login || '').toLowerCase());
    if (!user) return;

    const nameField = document.getElementById('bName');
    const phoneField = document.getElementById('bPhone');

    if (nameField && user.name) {
      nameField.value = user.name;
      nameField.readOnly = true;
      nameField.classList.add('input-disabled');
    }
    if (phoneField && user.phone) {
      phoneField.value = user.phone;
      phoneField.readOnly = true;
      phoneField.classList.add('input-disabled');
    }
  }

  /* ---------- Ошибки формы ---------- */
  function setError(field, message) {
    const err = field.closest('.field')?.querySelector('.field-error');
    field.classList.toggle('invalid', !!message);
    if (err) err.textContent = message || '';
    return !message;
  }

  function clearErrors(form) {
    form.querySelectorAll('.field-error').forEach(e => e.textContent = '');
    form.querySelectorAll('.invalid').forEach(e => e.classList.remove('invalid'));
  }

  /* ---------- Валидация ---------- */
  function validate() {
    let ok = true;
    const name = document.getElementById('bName');
    const phone = document.getElementById('bPhone');
    const date = document.getElementById('bDate');
    const time = document.getElementById('bTime');
    const guests = document.getElementById('bGuests');
    const today = new Date().toISOString().split('T')[0];

    if (name.value.trim().length < 2) {
      ok = setError(name, 'Укажите имя') && ok;
    } else setError(name, '');

    const digits = phone.value.replace(/\D/g, '');
    if (digits.length < 10) {
      ok = setError(phone, 'Укажите корректный телефон') && ok;
    } else setError(phone, '');

    if (!date.value) {
      ok = setError(date, 'Выберите дату') && ok;
    } else if (date.value < today) {
      ok = setError(date, 'Дата не может быть в прошлом') && ok;
    } else setError(date, '');

    if (!time.value) {
      ok = setError(time, 'Укажите время') && ok;
    } else if (time.value < '10:00' || time.value > '23:00') {
      ok = setError(time, 'Мы работаем с 10:00 до 23:00') && ok;
    } else setError(time, '');

    const g = Number(guests.value);
    if (!g || g < 1 || g > 20) {
      ok = setError(guests, 'От 1 до 20 гостей') && ok;
    } else setError(guests, '');

    return ok;
  }

  /* ---------- Отправка ---------- */
  function initForm() {
    const form = document.getElementById('bookingForm');
    if (!form) return;

    const dateInput = document.getElementById('bDate');
    const today = new Date().toISOString().split('T')[0];
    dateInput.min = today;
    dateInput.value = today;

    form.addEventListener('submit', e => {
      e.preventDefault();
      clearErrors(form);

      if (!validate()) {
        App.toast('Проверьте заполнение формы', 'error');
        return;
      }

      const booking = {
        id: Date.now(),
        name: document.getElementById('bName').value.trim(),
        phone: document.getElementById('bPhone').value.trim(),
        date: document.getElementById('bDate').value,
        time: document.getElementById('bTime').value,
        guests: Number(document.getElementById('bGuests').value),
        zone: document.getElementById('bZone').value,
        comment: document.getElementById('bComment').value.trim()
      };

      const list = App.storage.get(BOOKINGS_KEY, []);
      App.storage.set(BOOKINGS_KEY, [...list, booking]);

      form.reset();
      dateInput.value = today;
      fillUserData();

      App.toast(`Столик забронирован на ${App.formatDate(booking.date)}, ${booking.time}`, 'success');

      setTimeout(() => {
        if (confirm('Бронирование принято.\n\nПерейти в личный кабинет, чтобы увидеть бронь?')) {
          location.href = 'profile.html';
        }
      }, 700);
    });
  }

  function init() {
    fillUserData();
    initForm();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
