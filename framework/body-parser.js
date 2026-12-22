import { HttpError } from './errors.js';

// Аналог body-parser: читает поток запроса по частям и разбирает JSON
export function bodyParser(limit = 1e6) {
  return async (req, res, next) => {
    if (!['POST', 'PUT', 'PATCH'].includes(req.method)) return next();

    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= limit) chunks.push(chunk);
    }
    if (size > limit) throw new HttpError(413, 'Слишком большой запрос');

    const text = Buffer.concat(chunks).toString('utf8');
    if (text.trim()) {
      try { req.body = JSON.parse(text); }
      catch { throw new HttpError(400, 'Некорректный JSON'); }
      if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
        throw new HttpError(400, 'Ожидается JSON-объект');
      }
    }
    next();
  };
}
