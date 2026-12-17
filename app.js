/* Ф-Тех / F-TECH SERVICE — демо-концепт. Калькулятор, перенос в заявку, трекинг входа. */
(function () {
  'use strict';

  /* ---------- ДАННЫЕ КАЛЬКУЛЯТОРА ----------
     Цены — только те, что организация сама указала на Яндекс.Картах.
     Всё остальное «от 40 BYN» = ставка нормочаса, помечено как ориентир. */
  var TYPES = {
    passenger: { label: 'Легковой' },
    commercial: { label: 'Коммерческий' },
    diesel: { label: 'Дизель · Гибрид' }
  };

  /* fixed: цена зависит от типа авто. hour: от 40 BYN (нижняя граница нормочаса) */
  var WORKS = [
    { id: 'oil', group: 'fixed', name: 'Замена масла в двигателе', note: 'с масляным фильтром', price: { passenger: 35, commercial: 40, diesel: 40 } },
    { id: 'pads-front', group: 'fixed', name: 'Передние тормозные колодки', note: 'чистка механизма и смазка направляющих', price: { passenger: 40, commercial: 40, diesel: 40 } },
    { id: 'pads-rear', group: 'fixed', name: 'Задние колодки (дисковые)', note: 'чистка механизма и смазка направляющих', price: { passenger: 40, commercial: 40, diesel: 40 } },

    { id: 'diag', group: 'hour', name: 'Компьютерная диагностика', note: 'по нормочасу', from: 40 },
    { id: 'endo', group: 'hour', name: 'Эндоскопия двигателя', note: 'по нормочасу', from: 40 },
    { id: 'susp', group: 'hour', name: 'Ремонт подвески', note: 'по нормочасу', from: 40 },
    { id: 'clutch', group: 'hour', name: 'Замена сцепления', note: 'по нормочасу', from: 40 },
    { id: 'heater', group: 'hour', name: 'Промывка отопителя', note: 'аппаратная, без разборки панели', from: 40 },
    { id: 'field', group: 'hour', name: 'Выездная диагностика', note: 'по адресу, по нормочасу', from: 40 }
  ];

  var selected = new Set();
  var activeType = 'passenger';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------- РЕНДЕР КАЛЬКУЛЯТОРА ---------- */
  function checkIcon() {
    return '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true"><path d="M4.5 12.5l5 5 10-11" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }

  function workRow(w) {
    var priceHtml;
    if (w.group === 'fixed') {
      priceHtml = '<b>' + w.price[activeType] + ' <em>BYN</em></b>';
    } else {
      priceHtml = '<b>от ' + w.from + ' <em>BYN</em></b>';
    }
    var checked = selected.has(w.id) ? ' checked' : '';
    return '<label class="calc-item">' +
      '<input type="checkbox" data-work="' + w.id + '"' + checked + '>' +
      '<span class="ci-box" aria-hidden="true">' + checkIcon() + '</span>' +
      '<span class="ci-name">' + w.name + '<small>' + w.note + '</small></span>' +
      '<span class="ci-price">' + priceHtml + '</span>' +
      '</label>';
  }

  function renderItems() {
    var fixedEl = $('#calcFixed');
    var hourEl = $('#calcHour');
    if (!fixedEl || !hourEl) return;
    fixedEl.innerHTML = WORKS.filter(function (w) { return w.group === 'fixed'; }).map(workRow).join('');
    hourEl.innerHTML = WORKS.filter(function (w) { return w.group === 'hour'; }).map(workRow).join('');
  }

  function priceOf(w) {
    return w.group === 'fixed' ? w.price[activeType] : w.from;
  }

  function isFrom(w) {
    return w.group === 'hour';
  }

  function currentSelection() {
    return WORKS.filter(function (w) { return selected.has(w.id); });
  }

  function renderSummary() {
    var listEl = $('#sumList');
    var totalEl = $('#sumTotal');
    var btn = $('#sumToForm');
    if (!listEl || !totalEl) return;

    var items = currentSelection();
    if (!items.length) {
      listEl.innerHTML = '<li class="sum-empty">Ничего не выбрано</li>';
      totalEl.textContent = '0 BYN';
      if (btn) btn.disabled = true;
      return;
    }

    var total = 0;
    var hasFrom = false;
    listEl.innerHTML = items.map(function (w) {
      var p = priceOf(w);
      total += p;
      if (isFrom(w)) hasFrom = true;
      return '<li><span>' + w.name + '</span><b>' + (isFrom(w) ? 'от ' : '') + p + ' BYN</b></li>';
    }).join('');

    totalEl.textContent = (hasFrom ? 'от ' : '') + total + ' BYN';
    if (btn) btn.disabled = false;
  }

  function sync() {
    renderSummary();
  }

  /* ---------- СОБЫТИЯ КАЛЬКУЛЯТОРА ---------- */
  function initCalc() {
    var panel = $('#calc');
    if (!panel) return;

    $$('.calc-tab', panel).forEach(function (tab) {
      tab.addEventListener('click', function () {
        activeType = tab.dataset.type;
        $$('.calc-tab', panel).forEach(function (t) {
          var on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        var typeField = $('#fType');
        if (typeField) typeField.value = TYPES[activeType].label;
        renderItems();
        sync();
      });
    });

    panel.addEventListener('change', function (e) {
      var input = e.target.closest ? e.target.closest('input[data-work]') : null;
      if (!input) return;
      if (input.checked) selected.add(input.dataset.work);
      else selected.delete(input.dataset.work);
      sync();
    });

    var reset = $('#sumReset');
    if (reset) {
      reset.addEventListener('click', function () {
        selected.clear();
        $$('input[data-work]', panel).forEach(function (i) { i.checked = false; });
        sync();
      });
    }

    var toForm = $('#sumToForm');
    if (toForm) {
      toForm.addEventListener('click', function () {
        var items = currentSelection();
        if (!items.length) return;
        var names = items.map(function (w) {
          return w.name + ' (' + (isFrom(w) ? 'от ' : '') + priceOf(w) + ' BYN)';
        });
        var comment = $('#fComment');
        var typeField = $('#fType');
        if (typeField) typeField.value = TYPES[activeType].label;
        if (comment) {
          comment.value = 'Работы: ' + names.join('; ');
          comment.parentNode.classList.remove('has-error');
        }
        var services = $('#fServices');
        if (services) services.value = 'Тип: ' + TYPES[activeType].label + ' · ' + names.join('; ');
        var target = $('#booking');
        if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    }

    renderItems();
    renderSummary();
  }

  /* ---------- ФОРМА ЗАЯВКИ ---------- */
  function initForm() {
    var form = $('#bookingForm');
    if (!form) return;

    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var nameEl = $('#fName');
      var phoneEl = $('#fPhone');
      var carEl = $('#fCar');
      var ok = true;

      [nameEl, phoneEl, carEl].forEach(function (el) {
        if (!el) return;
        var field = el.parentNode;
        var bad = !el.value.trim() || (el === phoneEl && el.value.replace(/\D/g, '').length < 9);
        field.classList.toggle('has-error', bad);
        if (bad) ok = false;
      });

      if (!ok) {
        var firstBad = $('.field.has-error input', form);
        if (firstBad) firstBad.focus();
        return;
      }

      var comment = $('#fComment');
      var services = $('#fServices');
      var typeField = $('#fType');

      var lines = [
        'ЗАЯВКА · ftech.by (демо)',
        'Проект: sto-fteh-demo',
        '',
        'Имя: ' + nameEl.value.trim(),
        'Телефон: ' + phoneEl.value.trim(),
        'Авто: ' + carEl.value.trim(),
        'Тип: ' + (typeField ? typeField.value : '—'),
        'Работы: ' + ((services && services.value.trim()) || 'не выбраны'),
        'Комментарий: ' + ((comment && comment.value.trim()) || '—'),
        '',
        'Отправлено: ' + new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Minsk' })
      ];

      var body = $('#modalBody');
      if (body) body.textContent = lines.join('\n');
      openModal();
      form.reset();
      selected.clear();
      $$('input[data-work]').forEach(function (i) { i.checked = false; });
      if (services) services.value = '';
      renderSummary();
    });
  }

  /* ---------- МОДАЛКА ---------- */
  var lastFocus = null;

  function openModal() {
    var modal = $('#modal');
    if (!modal) return;
    lastFocus = document.activeElement;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    var close = modal.querySelector('[data-close]');
    if (close) close.focus();
  }

  function closeModal() {
    var modal = $('#modal');
    if (!modal) return;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function initModal() {
    var modal = $('#modal');
    if (!modal) return;
    modal.addEventListener('click', function (e) {
      if (e.target.hasAttribute && e.target.hasAttribute('data-close')) closeModal();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && modal.classList.contains('is-open')) closeModal();
    });
  }

  /* ---------- ТРЕКИНГ ----------
     Вынесен в отдельный ./samola-track.js (как в sto-7dney / quantum-house / silent-car):
     один и тот же файл отвечает за событие "open" и клики по CTA.
     Здесь трекинг намеренно НЕ дублируется, иначе на загрузку уходит два POST /hit. */

  function initHeader() {
    var header = $('#siteHeader');
    if (!header) return;
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function init() {
    initHeader();
    initCalc();
    initForm();
    initModal();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
