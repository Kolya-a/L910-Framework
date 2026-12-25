import { mountCrud } from '/crud-ui.js';

const f = (name, label, type) => ({ name, label, type });

mountCrud({
  api: '/api/museum',
  tabs: [
    { key: 'exhibits', title: 'Экспонаты', fields: [
      f('title', 'Название'), f('author', 'Автор'), f('year', 'Год создания', 'number'),
      f('isOnDisplay', 'В экспозиции', 'boolean'), f('materials', 'Материалы', 'list'), f('acquiredAt', 'Поступил', 'date'),
    ] },
    { key: 'guides', title: 'Экскурсоводы', fields: [
      f('name', 'ФИО'), f('experience', 'Стаж, лет', 'number'), f('isAvailable', 'Свободен', 'boolean'),
      f('languages', 'Языки', 'list'), f('hiredAt', 'Принят', 'date'),
    ] },
  ],
});
