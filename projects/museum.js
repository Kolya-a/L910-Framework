import { Router } from '../framework/router.js';
import { crud } from '../shared/crud.js';
import { text, strings, bool, int } from '../shared/validate.js';

const router = new Router();

crud(router, '/exhibits', {
  file: 'museum/exhibits',
  dateField: 'acquiredAt',
  fields: {
    title: [text, 'Укажите название'],
    author: [text, 'Укажите автора'],
    // Отрицательный год - до нашей эры
    year: [int(-10000, 2100), 'Год: целое число от -10000 до 2100'],
    isOnDisplay: [bool, 'isOnDisplay: true или false'],
    materials: [strings, 'materials: массив строк'],
  },
});

crud(router, '/guides', {
  file: 'museum/guides',
  dateField: 'hiredAt',
  fields: {
    name: [text, 'Укажите ФИО'],
    experience: [int(0, 70), 'Стаж: от 0 до 70 лет'],
    isAvailable: [bool, 'isAvailable: true или false'],
    languages: [strings, 'languages: массив строк'],
  },
});

export default router;
