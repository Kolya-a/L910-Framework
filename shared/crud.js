import { randomUUID } from 'node:crypto';
import { HttpError } from '../framework/errors.js';
import { read, write, locked } from './store.js';
import { date } from './validate.js';

export function findById(items, id, message = 'Запись не найдена') {
  const item = items.find((entry) => entry.id === id);
  if (!item) throw new HttpError(404, message);
  return item;
}

/**
 * Регистрирует GET, POST, PUT, PATCH, DELETE для одной сущности.
 * fields    - { поле: [проверка, сообщение] }, лишние поля отбрасываются
 * dateField - дата создания; если не передана, подставляется автоматически
 * prepare   - дополнительные проверки и вычисляемые поля
 * afterSave, beforeRemove, afterRemove - связи между сущностями
 */
export function crud(router, path, options) {
  const { file, fields, dateField, prepare, afterSave, beforeRemove, afterRemove } = options;

  function validate(body, partial) {
    const result = {};
    for (const [key, [check, message]] of Object.entries(fields)) {
      if (partial && body[key] === undefined) continue;
      if (!check(body[key])) throw new HttpError(400, message);
      result[key] = body[key];
    }
    if (body[dateField] !== undefined) {
      if (!date(body[dateField])) throw new HttpError(400, `${dateField}: некорректная дата`);
      result[dateField] = body[dateField];
    }
    if (!Object.keys(result).length) throw new HttpError(400, 'Нет полей для изменения');
    return result;
  }

  router.get(path, async (req, res) => res.json(await read(file)));

  router.get(`${path}/:id`, async (req, res) => {
    res.json(findById(await read(file), req.params.id));
  });

  router.post(path, (req, res) => locked(async () => {
    const items = await read(file);
    const data = validate(req.body, false);
    await prepare?.(data, null);
    const item = { id: randomUUID(), [dateField]: new Date().toISOString(), ...data };
    await write(file, [...items, item]);
    await afterSave?.(item, null);
    res.status(201).json(item);
  }));

  const update = (partial) => (req, res) => locked(async () => {
    const items = await read(file);
    const old = findById(items, req.params.id);
    const data = validate(req.body, partial);
    await prepare?.(data, old);
    // PUT заменяет запись целиком и идемпотентен.
    // PATCH намеренно не идемпотентен: каждый вызов увеличивает revision.
    const item = partial
      ? { ...old, ...data, revision: (old.revision || 0) + 1, updatedAt: new Date().toISOString() }
      : { id: old.id, [dateField]: old[dateField], ...data };
    await write(file, items.map((entry) => (entry === old ? item : entry)));
    await afterSave?.(item, old);
    res.json(item);
  });
  router.put(`${path}/:id`, update(false));
  router.patch(`${path}/:id`, update(true));

  router.delete(`${path}/:id`, (req, res) => locked(async () => {
    const items = await read(file);
    const item = findById(items, req.params.id);
    await beforeRemove?.(item);
    await write(file, items.filter((entry) => entry !== item));
    await afterRemove?.(item);
    res.json(item);
  }));
}
