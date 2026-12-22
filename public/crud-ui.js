// Общий интерфейс таблиц и форм. Пользовательские данные вставляются только
// как текст (textContent), поэтому XSS невозможен.
const $ = (selector) => document.querySelector(selector);

function el(tag, props = {}, ...children) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...children);
  return node;
}

function toast(message) {
  $('#toast').textContent = message;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => ($('#toast').textContent = ''), 3500);
}

export function mountCrud({ api, tabs }) {
  let tab = tabs[0];
  const db = {};

  async function request(url, method = 'GET', body) {
    const res = await fetch(api + url, { method, body: body && JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error);
    return data;
  }

  // Выполняет действие, перезагружает данные и показывает результат
  async function run(action, message) {
    try {
      await action();
      $('#dialog').close();
      await load();
      toast(message);
    } catch (error) {
      toast(error.message);
    }
  }

  async function load() {
    const lists = await Promise.all(tabs.map((t) => request(`/${t.key}`)));
    tabs.forEach((t, i) => (db[t.key] = lists[i]));
    render();
  }

  function format(field, value) {
    if (field.ref) return db[field.ref].find((x) => x.id === value)?.[field.refLabel] ?? value ?? '';
    if (field.type === 'boolean') return value ? 'Да' : 'Нет';
    if (field.type === 'list') return (value || []).join(', ');
    if (field.type === 'date') return value ? new Date(value).toLocaleDateString('ru-RU') : '';
    return String(value ?? '');
  }

  function render() {
    $('#nav').replaceChildren(...tabs.map((t) => el('button', {
      textContent: t.title,
      className: t === tab ? 'active' : '',
      onclick: () => { tab = t; render(); },
    })));
    $('#title').textContent = tab.title;
    $('#add').hidden = Boolean(tab.readOnly);

    const rows = db[tab.key].map((item) => {
      const cells = tab.fields.map((f) => el('td', { textContent: format(f, item[f.name]) }));
      if (!tab.readOnly) {
        const buttons = [
          ...(tab.actions || []).map((a) => el('button', { textContent: a.label, onclick: () => ask(a, item) })),
          el('button', { textContent: 'Изменить', onclick: () => showForm(item) }),
          el('button', { textContent: 'Удалить', className: 'danger', onclick: () => remove(item) }),
        ];
        cells.push(el('td', {}, ...buttons));
      }
      return el('tr', {}, ...cells);
    });
    const heads = [...tab.fields.map((f) => f.label), ...(tab.readOnly ? [] : ['Действия'])]
      .map((h) => el('th', { textContent: h }));
    $('#view').replaceChildren(rows.length
      ? el('div', { className: 'table' }, el('table', {}, el('tr', {}, ...heads), ...rows))
      : el('div', { className: 'card', textContent: 'Записей пока нет.' }));
  }

  function remove(item) {
    if (confirm('Удалить запись?')) run(() => request(`/${tab.key}/${item.id}`, 'DELETE'), 'Удалено');
  }

  function ask(action, item) {
    const amount = prompt(`${action.label}: сумма`);
    if (amount === null) return;
    run(() => request(action.url, 'POST', { accountId: item.id, amount: Number(amount.replace(',', '.')) }), 'Выполнено');
  }

  function control(field, value) {
    if (field.ref || field.options || field.type === 'boolean') {
      const options = field.ref ? db[field.ref].map((x) => [x.id, x[field.refLabel]])
        : field.options ? field.options.map((o) => [o, o])
        : [['true', 'Да'], ['false', 'Нет']];
      const select = el('select', { name: field.name },
        ...options.map(([v, t]) => el('option', { value: v, textContent: t })));
      if (value !== undefined) select.value = String(value);
      return select;
    }
    const type = field.type === 'number' || field.type === 'date' ? field.type : 'text';
    const shown = field.type === 'list' ? (value || []).join(', ')
      : field.type === 'date' ? (value || new Date().toISOString()).slice(0, 10)
      : value ?? '';
    return el('input', { name: field.name, type, value: shown, required: field.type !== 'list', step: 'any' });
  }

  function parse(field, raw) {
    if (field.type === 'number') return Number(raw);
    if (field.type === 'boolean') return raw === 'true';
    if (field.type === 'list') return raw.split(',').map((s) => s.trim()).filter(Boolean);
    return raw;
  }

  function showForm(item) {
    const inputs = tab.fields.map((f) =>
      el('label', {}, f.type === 'list' ? `${f.label} (через запятую)` : f.label, control(f, item?.[f.name])));
    const form = el('form', {}, ...inputs,
      el('button', { className: 'primary', textContent: 'Сохранить' }), ' ',
      el('button', { type: 'button', textContent: 'Отмена', onclick: () => $('#dialog').close() }));
    form.onsubmit = (event) => {
      event.preventDefault();
      const values = new FormData(form);
      const data = Object.fromEntries(tab.fields.map((f) => [f.name, parse(f, values.get(f.name) ?? '')]));
      run(() => request(item ? `/${tab.key}/${item.id}` : `/${tab.key}`, item ? 'PUT' : 'POST', data), 'Сохранено');
    };
    $('#dialog').replaceChildren(el('h2', { textContent: item ? 'Изменить' : 'Добавить' }), form);
    $('#dialog').showModal();
  }

  $('#add').onclick = () => showForm();
  load().catch((error) => toast(error.message));
}
