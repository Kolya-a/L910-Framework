import { mountCrud } from '/crud-ui.js';

const f = (name, label, type) => ({ name, label, type });

mountCrud({
  api: '/api/theater',
  tabs: [
    { key: 'performances', title: 'Спектакли', fields: [
      f('title', 'Название'), f('author', 'Автор'), f('duration', 'Минуты', 'number'),
      f('isPremiere', 'Премьера', 'boolean'), f('genres', 'Жанры', 'list'), f('premiereDate', 'Дата премьеры', 'date'),
    ] },
    { key: 'halls', title: 'Залы', fields: [
      f('name', 'Название'), f('capacity', 'Мест', 'number'), f('hasBalcony', 'Балкон', 'boolean'),
      f('equipment', 'Оборудование', 'list'), f('openedAt', 'Открыт', 'date'),
    ] },
  ],
});
