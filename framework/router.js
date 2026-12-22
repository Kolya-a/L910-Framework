import { HttpError } from './errors.js';

const METHODS = ['get', 'post', 'put', 'patch', 'delete'];
const split = (path) => path.split('/').filter(Boolean);

function decode(value) {
  try { return decodeURIComponent(value); }
  catch { throw new HttpError(400, 'Некорректный URL'); }
}

export class Router {
  routes = [];

  constructor() {
    for (const method of METHODS) {
      this[method] = (path, ...handlers) => this.add(method.toUpperCase(), path, handlers);
    }
  }

  add(method, path, handlers) {
    if (!handlers.length || handlers.some((h) => typeof h !== 'function')) {
      throw new TypeError(`Нет обработчика для ${method} ${path}`);
    }
    this.routes.push({ method, parts: split(path), handlers });
    return this;
  }

  // Подключает маршруты другого роутера под общим префиксом
  mount(prefix, router) {
    for (const route of router.routes) {
      this.routes.push({ ...route, parts: [...split(prefix), ...route.parts] });
    }
    return this;
  }

  // Сегмент ":id" попадает в params.id
  match(method, path) {
    const parts = split(path);
    const route = this.routes.find((r) =>
      r.method === method && r.parts.length === parts.length &&
      r.parts.every((part, i) => part.startsWith(':') || part === parts[i]));
    if (!route) return null;

    const params = {};
    route.parts.forEach((part, i) => {
      if (part.startsWith(':')) params[part.slice(1)] = decode(parts[i]);
    });
    return { handlers: route.handlers, params };
  }
}
