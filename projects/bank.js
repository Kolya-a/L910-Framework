import { randomUUID } from 'node:crypto';
import { Router } from '../framework/router.js';
import { HttpError } from '../framework/errors.js';
import { read, write, locked } from '../shared/store.js';
import { crud, findById } from '../shared/crud.js';
import { text, strings, bool, int, oneOf, email, money, round } from '../shared/validate.js';

const CURRENCIES = ['RUB', 'USD', 'EUR'];
const CLIENTS = 'bank/clients';
const ACCOUNTS = 'bank/accounts';
const TRANSACTIONS = 'bank/transactions';

async function addTransaction(accountId, type, amount) {
  const list = await read(TRANSACTIONS);
  const item = { id: randomUUID(), accountId, type, amount, date: new Date().toISOString() };
  await write(TRANSACTIONS, [...list, item]);
  return item;
}

const router = new Router();

crud(router, '/clients', {
  file: CLIENTS,
  dateField: 'registeredAt',
  fields: {
    name: [text, 'Укажите имя клиента'],
    email: [email, 'Укажите корректный email'],
    age: [int(14, 120), 'Возраст: от 14 до 120'],
    isActive: [bool, 'isActive: true или false'],
    phones: [strings, 'phones: массив строк'],
  },
  async beforeRemove(client) {
    const accounts = await read(ACCOUNTS);
    if (accounts.some((a) => a.clientId === client.id)) {
      throw new HttpError(409, 'Сначала удалите счета клиента');
    }
  },
});

crud(router, '/accounts', {
  file: ACCOUNTS,
  dateField: 'openedAt',
  fields: {
    clientId: [text, 'Укажите clientId'],
    balance: [money, 'balance: неотрицательное число (до копеек)'],
    currency: [oneOf(...CURRENCIES), `Валюта: ${CURRENCIES.join(', ')}`],
    isBlocked: [bool, 'isBlocked: true или false'],
    cards: [strings, 'cards: массив строк'],
  },
  async prepare(data) {
    if (data.clientId !== undefined) findById(await read(CLIENTS), data.clientId, 'Клиент не найден');
    if (data.balance !== undefined) data.balance = round(data.balance);
  },
  // Любое изменение баланса остаётся в истории операций
  async afterSave(account, old) {
    const difference = round(account.balance - (old?.balance ?? 0));
    if (difference !== 0) await addTransaction(account.id, old ? 'adjustment' : 'deposit', difference);
  },
});

router.get('/transactions', async (req, res) => {
  const list = await read(TRANSACTIONS);
  const { accountId } = req.query;
  res.json(accountId ? list.filter((t) => t.accountId === accountId) : list);
});

const operation = (type) => (req, res) => locked(async () => {
  const { accountId, amount } = req.body;
  if (!money(amount) || round(amount) <= 0) throw new HttpError(400, 'amount: положительное число (до копеек)');

  const accounts = await read(ACCOUNTS);
  const account = findById(accounts, accountId, 'Счёт не найден');
  if (account.isBlocked) throw new HttpError(409, 'Счёт заблокирован');
  if (type === 'withdraw' && round(amount) > account.balance) throw new HttpError(409, 'Недостаточно средств');

  account.balance = round(account.balance + (type === 'deposit' ? amount : -amount));
  await write(ACCOUNTS, accounts);
  const transaction = await addTransaction(account.id, type, round(amount));
  res.status(201).json({ transaction, balance: account.balance });
});

router.post('/transactions/deposit', operation('deposit'));
router.post('/transactions/withdraw', operation('withdraw'));

export default router;
