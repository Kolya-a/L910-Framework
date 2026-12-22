// Добавляет к стандартному req поля path, query, params, body.
// Заголовок Host не используется: его значение задаёт клиент.
export function enhanceRequest(req) {
  const [path, ...query] = req.url.split('?');
  req.path = path;
  req.query = Object.fromEntries(new URLSearchParams(query.join('?')));
  req.params = {};
  req.body = {};
}
