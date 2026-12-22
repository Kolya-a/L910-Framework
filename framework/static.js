import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

// Раздаёт файлы из папки root через потоки
export function serveStatic(root) {
  return async (req, res, next) => {
    if (req.method !== 'GET') return next();
    const file = path.join(root, req.path.endsWith('/') ? `${req.path}index.html` : req.path);
    const type = TYPES[path.extname(file)];
    // Проверка префикса не даёт выйти за пределы root через "../"
    if (!file.startsWith(root + path.sep)) return next();
    // "/bank" -> "/bank/"; адрес строится из пути на диске, а не из запроса
    if (!type) {
      const dir = await stat(file).catch(() => null);
      if (!dir?.isDirectory()) return next();
      res.writeHead(301, { Location: `/${path.relative(root, file)}/`.replaceAll('\\', '/') });
      return res.end();
    }
    const info = await stat(file).catch(() => null);
    if (!info?.isFile()) return next();
    res.setHeader('Content-Type', `${type}; charset=utf-8`);
    await pipeline(createReadStream(file), res);
  };
}
