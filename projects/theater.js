import { Router } from '../framework/router.js';
import { crud } from '../shared/crud.js';
import { text, strings, bool, int } from '../shared/validate.js';

const router = new Router();

crud(router, '/performances', {
  file: 'theater/performances',
  dateField: 'premiereDate',
  fields: {
    title: [text, 'Укажите название'],
    author: [text, 'Укажите автора'],
    duration: [int(1, 600), 'Длительность: от 1 до 600 минут'],
    isPremiere: [bool, 'isPremiere: true или false'],
    genres: [strings, 'genres: массив строк'],
  },
});

crud(router, '/halls', {
  file: 'theater/halls',
  dateField: 'openedAt',
  fields: {
    name: [text, 'Укажите название зала'],
    capacity: [int(1, 100000), 'Вместимость: целое число от 1'],
    hasBalcony: [bool, 'hasBalcony: true или false'],
    equipment: [strings, 'equipment: массив строк'],
  },
});

export default router;
