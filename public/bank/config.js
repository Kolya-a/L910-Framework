import { mountCrud } from '/crud-ui.js';

const f = (name, label, type, extra = {}) => ({ name, label, type, ...extra });

mountCrud({
  api: '/api/bank',
  tabs: [
    { key: 'clients', title: 'Клиенты', fields: [
      f('name', 'Имя'), f('email', 'Email'), f('age', 'Возраст', 'number'),
      f('isActive', 'Активен', 'boolean'), f('phones', 'Телефоны', 'list'), f('registeredAt', 'Регистрация', 'date'),
    ] },
    { key: 'accounts', title: 'Счета', actions: [
      { label: 'Пополнить', url: '/transactions/deposit' },
      { label: 'Снять', url: '/transactions/withdraw' },
    ], fields: [
      f('clientId', 'Клиент', 'text', { ref: 'clients', refLabel: 'name' }),
      f('balance', 'Баланс', 'number'), f('currency', 'Валюта', 'text', { options: ['RUB', 'USD', 'EUR'] }),
      f('isBlocked', 'Заблокирован', 'boolean'), f('cards', 'Карты', 'list'), f('openedAt', 'Открыт', 'date'),
    ] },
    { key: 'transactions', title: 'Операции', readOnly: true, fields: [
      f('accountId', 'Счёт'), f('type', 'Тип'), f('amount', 'Сумма', 'number'), f('date', 'Дата', 'date'),
    ] },
  ],
});
