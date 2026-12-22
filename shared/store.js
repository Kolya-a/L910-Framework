import { readFile, writeFile, rename } from 'node:fs/promises';
import { HttpError } from '../framework/errors.js';

const DATA = new URL('../data/', import.meta.url);

// name - путь без расширения, например "bank/clients"
export async function read(name) {
  try {
    return JSON.parse(await readFile(new URL(`${name}.json`, DATA), 'utf8'));
  } catch (cause) {
    console.error(cause);
    throw new HttpError(503, `Не удалось прочитать ${name}.json`);
  }
}

// Запись через временный файл: при сбое основной файл не повредится
export async function write(name, data) {
  try {
    const tmp = new URL(`${name}.json.tmp`, DATA);
    await writeFile(tmp, `${JSON.stringify(data, null, 2)}\n`);
    await rename(tmp, new URL(`${name}.json`, DATA));
  } catch (cause) {
    console.error(cause);
    throw new HttpError(503, `Не удалось записать ${name}.json`);
  }
}

// Все изменения идут по очереди, чтобы параллельные запросы не затирали друг друга
let queue = Promise.resolve();
export function locked(task) {
  const result = queue.then(task);
  queue = result.catch(() => {});
  return result;
}
