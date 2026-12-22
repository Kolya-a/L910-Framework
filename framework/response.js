// Добавляет к стандартному res методы status(), send(), json()
export function enhanceResponse(res) {
  res.status = (code) => {
    res.statusCode = code;
    return res;
  };
  res.send = (data = '') => {
    if (res.writableEnded) return res;
    if (typeof data === 'object' && data !== null && !Buffer.isBuffer(data)) return res.json(data);
    if (!res.hasHeader('Content-Type')) res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.end(Buffer.isBuffer(data) ? data : String(data));
    return res;
  };
  res.json = (data) => {
    if (res.writableEnded) return res;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify(data));
    return res;
  };
}
