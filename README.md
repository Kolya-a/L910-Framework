# L910-Framework

Самописный веб-фреймворк на Node.js (аналог Express) и четыре приложения на нём: банк, театр, лаборатория, музей.
Внешних зависимостей нет.

## Запуск
Нужен Node.js 18+.

    npm i
    npm start

Откройте http://localhost:3000 - главная страница со ссылками на проекты.
Другой порт: переменная окружения `PORT`.

## Структура
- `framework/` - `application.js` (сервер, обработка ошибок), `router.js`, `chain.js` (цепочка middleware),
  `request.js`, `response.js`, `body-parser.js`, `static.js`, `errors.js`
- `shared/` - `crud.js` (общие CRUD-маршруты), `store.js` (JSON-файлы), `validate.js`
- `projects/` - маршруты и правила четырёх приложений
- `data/` - JSON-файлы каждого приложения
- `public/` - главная страница и интерфейсы

## Роутинг
| Префикс | Сущности с полным CRUD | Дополнительно |
|---|---|---|
| `/api/bank` | `/clients`, `/accounts` | GET `/transactions`, POST `/transactions/deposit`, `/transactions/withdraw` |
| `/api/theater` | `/performances`, `/halls` | |
| `/api/lab` | `/researches`, `/employees` | GET `/equipment` |
| `/api/museum` | `/exhibits`, `/guides` | |

| Метод | Путь | Действие |
|---|---|---|
| GET | `/сущность` | список |
| GET | `/сущность/:id` | одна запись |
| POST | `/сущность` | создать (все поля обязательны, дата - по желанию) |
| PUT | `/сущность/:id` | заменить целиком (идемпотентно) |
| PATCH | `/сущность/:id` | изменить часть полей; `revision` растёт с каждым вызовом (не идемпотентно) |
| DELETE | `/сущность/:id` | удалить, в ответе удалённая запись |

    curl -X PATCH http://localhost:3000/api/theater/halls/h1 -d '{"capacity":550}'
    curl -X POST http://localhost:3000/api/bank/transactions/deposit -d '{"accountId":"a1","amount":500}'

## Сущности
`id` везде string (у новых записей UUID). Лишние поля отбрасываются.

| Сущность | string | number | boolean | Date string | Array |
|---|---|---|---|---|---|
| clients | name, email | age | isActive | registeredAt | phones |
| accounts | clientId, currency (RUB/USD/EUR) | balance | isBlocked | openedAt | cards |
| performances | title, author | duration | isPremiere | premiereDate | genres |
| halls | name | capacity | hasBalcony | openedAt | equipment |
| researches | name, status | sampleCount | isCompleted (из status) | createdAt | researcherIds |
| employees | name | age | isActive | hiredAt | specialization |
| exhibits | title, author | year (отрицательный - до н. э.) | isOnDisplay | acquiredAt | materials |
| guides | name | experience | isAvailable | hiredAt | languages |

## Связи
- Клиента со счетами удалить нельзя (409).
- Изменение баланса записывается в историю; история остаётся после удаления счёта.
- Удалённый сотрудник убирается из исследований.

## Фреймворк

    const app = new Application();          // наследует EventEmitter
    app.use((req, res, next) => next());    // middleware
    const router = new Router();
    router.get('/items/:id', (req, res) => res.json({ id: req.params.id }));
    app.use('/api', router);                // подключение роутера с префиксом
    app.onError((err, req, res) => res.status(err.status || 500).send('Ошибка'));
    app.listen(3000, () => {});

Есть `req.body`, `req.params`, `req.query`, `res.status()`, `res.send()`, `res.json()`.
Ошибки из `throw`, `async`-обработчиков и `next(err)` попадают в обработчик ошибок.
Коды: 400, 404, 409, 413, 500, 503.

## Ограничения
Операция, меняющая два файла (баланс и история), не является транзакцией: при сбое диска
между записями они могут разойтись. Приложение рассчитано на один процесс сервера.
