const $ = (s) => document.querySelector(s);
const PAGES = { home: '🏠 Главная', researches: '🔬 Исследования', employees: '👥 Сотрудники', equipment: '🧰 Оборудование', stats: '📊 Статистика' };
const STATUSES = ['В ожидании', 'В процессе', 'Завершено'];
let page = 'home';
let db = { researches: [], employees: [], equipment: [] };

// Экранирование пользовательских данных (защита от XSS)
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const date = (v) => new Date(v).toLocaleDateString('ru-RU');
const names = (ids) => ids.map((id) => db.employees.find((e) => e.id === id)?.name).filter(Boolean).join(', ') || 'не назначены';
const badge = (t) => `<span class="badge ${['Завершено', 'Работает', 'Исправно'].includes(t) ? 'ok' : t === 'В процессе' ? '' : 'wait'}">${esc(t)}</span>`;
const table = (heads, rows) => rows.length
  ? `<div class="table"><table><tr>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`
  : '<div class="card">Ничего не найдено. Измените поиск или добавьте запись.</div>';
const ACTIONS = { view: 'Подробнее', edit: 'Изменить', del: 'Удалить' };
const actions = (id) => Object.entries(ACTIONS).map(([act, label]) => {
  return `<button data-act="${act}" data-id="${esc(id)}" class="${act === 'del' ? 'danger' : ''}">${label}</button>`;
}).join('');

function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($('#toast').textContent = ''), 3500);
}

async function api(url, method = 'GET', body) {
  const res = await fetch('/api/lab' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error);
  return data;
}

async function load() {
  const keys = Object.keys(db);
  const lists = await Promise.all(keys.map((k) => api('/' + k)));
  keys.forEach((k, i) => (db[k] = lists[i]));
  render();
}

function summary() {
  const r = db.researches;
  const count = (s) => r.filter((x) => x.status === s).length;
  const cards = [['Исследований', r.length], ['Сотрудников', db.employees.length], ['Завершено', count('Завершено')], ['В процессе', count('В процессе')]];
  return `<div class="cards">${cards.map(([t, n]) => `<div class="card">${t}<strong>${n}</strong></div>`).join('')}</div>`;
}

function chart() {
  const total = db.researches.length || 1;
  return `<h2>Работа лаборатории</h2><div class="card">${STATUSES.map((s) => {
    const n = db.researches.filter((x) => x.status === s).length;
    return `${s}: ${n}<div class="bar"><i style="width:${(n / total) * 100}%"></i></div>`;
  }).join('')}Всего образцов: ${db.researches.reduce((sum, x) => sum + x.sampleCount, 0)}</div>`;
}

function render() {
  $('#nav').innerHTML = Object.entries(PAGES).map(([k, v]) => `<button data-page="${k}" class="${k === page ? 'active' : ''}">${v}</button>`).join('');
  $('#title').textContent = PAGES[page].slice(PAGES[page].indexOf(' ') + 1);
  const editable = page === 'researches' || page === 'employees';
  $('#filters').hidden = !editable;
  $('#status').hidden = page !== 'researches';
  $('#add').hidden = !editable;
  $('#add').textContent = page === 'employees' ? 'Добавить сотрудника' : 'Добавить исследование';

  const q = $('#search').value.toLowerCase();
  const found = (list) => list.filter((x) => x.name.toLowerCase().includes(q));
  let html = '';
  if (page === 'home') {
    const last = [...db.researches].sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)).slice(0, 5);
    html = summary() + '<h2>Последние исследования</h2>' + table(['Название', 'Дата', 'Статус'], last.map((r) => [esc(r.name), date(r.createdAt), badge(r.status)])) + chart();
  }
  if (page === 'stats') html = summary() + chart();
  if (page === 'equipment') html = table(['Название', 'Инвентарный номер', 'Состояние'], db.equipment.map((e) => [esc(e.name), esc(e.inventoryNumber), badge(e.condition)]));
  if (page === 'researches') {
    const status = $('#status').value;
    html = table(['Название', 'Образцы', 'Статус', 'Действия'], found(db.researches).filter((r) => !status || r.status === status)
      .map((r) => [esc(r.name), r.sampleCount, badge(r.status), actions(r.id)]));
  }
  if (page === 'employees') html = table(['ФИО', 'Специализация', 'Активность', 'Действия'], found(db.employees)
    .map((e) => [esc(e.name), esc(e.specialization.join(', ')), badge(e.isActive ? 'Работает' : 'Не работает'), actions(e.id)]));
  $('#view').innerHTML = html;
}

function showDetails(item) {
  const rows = page === 'researches'
    ? [['Образцов', item.sampleCount], ['Статус', item.status], ['Завершено', item.isCompleted ? 'Да' : 'Нет'], ['Сотрудники', names(item.researcherIds)], ['Создано', date(item.createdAt)]]
    : [['Возраст', item.age], ['Работает', item.isActive ? 'Да' : 'Нет'], ['Специализация', item.specialization.join(', ')], ['Принят', date(item.hiredAt)],
       ['Исследования', db.researches.filter((r) => r.researcherIds.includes(item.id)).map((r) => r.name).join(', ') || 'нет']];
  $('#dialog').innerHTML = `<h2>${esc(item.name)}</h2>${rows.map(([k, v]) => `<p><b>${k}:</b> ${esc(v)}</p>`).join('')}<form method="dialog"><button>Закрыть</button></form>`;
  $('#dialog').showModal();
}

const input = (label, name, value, type = 'text', extra = 'required') =>
  `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const select = (label, name, options, selected, extra = '') =>
  `<label>${label}<select name="${name}" ${extra}>${options.map(([v, t]) => `<option value="${esc(v)}" ${selected.includes(v) ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

function showForm(item) {
  const kind = page;
  const v = item || {};
  const day = (d) => (d ? d.slice(0, 10) : new Date().toISOString().slice(0, 10));
  const fields = kind === 'researches'
    ? input('Название', 'name', v.name) + input('Количество образцов', 'sampleCount', v.sampleCount ?? 1, 'number', 'min="0" required')
      + select('Статус', 'status', STATUSES.map((s) => [s, s]), [v.status])
      + select('Сотрудники (Ctrl для выбора нескольких)', 'researcherIds', db.employees.map((e) => [e.id, e.name]), v.researcherIds || [], 'multiple')
      + input('Дата создания', 'createdAt', day(v.createdAt), 'date')
    : input('ФИО', 'name', v.name) + input('Возраст', 'age', v.age ?? 25, 'number', 'min="18" max="100" required')
      + input('Специализации через запятую', 'specialization', (v.specialization || []).join(', '))
      + select('Активность', 'isActive', [['true', 'Работает'], ['false', 'Не работает']], [String(v.isActive ?? true)])
      + input('Дата трудоустройства', 'hiredAt', day(v.hiredAt), 'date');
  $('#dialog').innerHTML = `<h2>${item ? 'Изменить' : 'Добавить'}</h2><form>${fields}
    <button class="primary">Сохранить</button> <button type="button" id="cancel">Отмена</button></form>`;
  $('#cancel').onclick = () => $('#dialog').close();
  $('#dialog form').onsubmit = async (event) => {
    event.preventDefault();
    const form = new FormData(event.target);
    const data = Object.fromEntries(form);
    if (kind === 'researches') {
      data.sampleCount = Number(data.sampleCount);
      data.researcherIds = form.getAll('researcherIds');
    } else {
      data.age = Number(data.age);
      data.isActive = data.isActive === 'true';
      data.specialization = data.specialization.split(',').map((s) => s.trim()).filter(Boolean);
    }
    try {
      await api(item ? `/${kind}/${item.id}` : `/${kind}`, item ? 'PUT' : 'POST', data);
      $('#dialog').close();
      await load();
      toast('Сохранено');
    } catch (err) { toast(err.message); }
  };
  $('#dialog').showModal();
}

document.addEventListener('click', async (event) => {
  const b = event.target.closest('button');
  if (!b) return;
  if (b.dataset.page) { page = b.dataset.page; $('#search').value = ''; return render(); }
  if (b.id === 'add') return showForm();
  const { act, id } = b.dataset;
  if (!act) return;
  const item = db[page].find((x) => x.id === id);
  if (act === 'view') showDetails(item);
  if (act === 'edit') showForm(item);
  if (act === 'del' && confirm(`Удалить «${item.name}»?`)) {
    try { await api(`/${page}/${id}`, 'DELETE'); await load(); toast('Удалено'); }
    catch (err) { toast(err.message); }
  }
});
$('#search').oninput = render;
$('#status').onchange = render;
load().catch((err) => toast(err.message));
