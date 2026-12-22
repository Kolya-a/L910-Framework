import { Router } from '../framework/router.js';
import { HttpError } from '../framework/errors.js';
import { read, write } from '../shared/store.js';
import { crud } from '../shared/crud.js';
import { text, strings, bool, int, oneOf } from '../shared/validate.js';

const STATUSES = ['В ожидании', 'В процессе', 'Завершено'];
const RESEARCHES = 'lab/researches';
const EMPLOYEES = 'lab/employees';

const router = new Router();

crud(router, '/researches', {
  file: RESEARCHES,
  dateField: 'createdAt',
  fields: {
    name: [text, 'Укажите название'],
    sampleCount: [int(0, 1e6), 'Количество образцов: целое число от 0'],
    researcherIds: [strings, 'researcherIds: массив ID'],
    status: [oneOf(...STATUSES), `Статус: ${STATUSES.join(', ')}`],
  },
  async prepare(data) {
    if (data.researcherIds) {
      const ids = new Set((await read(EMPLOYEES)).map((e) => e.id));
      if (!data.researcherIds.every((id) => ids.has(id))) throw new HttpError(400, 'Сотрудник не найден');
    }
    // isCompleted всегда вычисляется из статуса
    if (data.status) data.isCompleted = data.status === 'Завершено';
  },
});

crud(router, '/employees', {
  file: EMPLOYEES,
  dateField: 'hiredAt',
  fields: {
    name: [text, 'Укажите ФИО'],
    age: [int(18, 100), 'Возраст: от 18 до 100'],
    isActive: [bool, 'isActive: true или false'],
    specialization: [strings, 'specialization: массив строк'],
  },
  // Удалённый сотрудник убирается из исследований
  async afterRemove({ id }) {
    const list = await read(RESEARCHES);
    for (const r of list) r.researcherIds = r.researcherIds.filter((x) => x !== id);
    await write(RESEARCHES, list);
  },
});

router.get('/equipment', async (req, res) => res.json(await read('lab/equipment')));

export default router;
