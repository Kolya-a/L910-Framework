import http from 'node:http';
import { EventEmitter } from 'node:events';
import { Router } from './router.js';
import { HttpError } from './errors.js';
import { runChain } from './chain.js';
import { enhanceRequest } from './request.js';
import { enhanceResponse } from './response.js';

function defaultErrorHandler(error, req, res) {
  const status = error.status || 500;
  res.status(status).json({ error: status === 500 ? 'Внутренняя ошибка сервера' : error.message });
}

export class Application extends EventEmitter {
  router = new Router();
  middlewares = [];
  errorHandler = defaultErrorHandler;

  constructor() {
    super();
    for (const method of ['get', 'post', 'put', 'patch', 'delete']) {
      this[method] = (path, ...handlers) => {
        this.router[method](path, ...handlers);
        return this;
      };
    }
  }

  // use(fn) добавляет middleware, use('/prefix', router) подключает роутер
  use(first, router) {
    if (typeof first === 'function') this.middlewares.push(first);
    else this.router.mount(first, router);
    return this;
  }

  onError(handler) {
    this.errorHandler = handler;
    return this;
  }

  handle(req, res) {
    const fail = (error) => {
      if ((error.status || 500) >= 500) this.emit('failure', error);
      // Ответ уже начат: поменять статус нельзя
      if (res.headersSent) {
        if (!res.writableEnded) res.destroy();
        return;
      }
      try {
        this.errorHandler(error, req, res);
      } catch (handlerError) {
        this.emit('failure', handlerError);
        res.destroy();
      }
    };

    try {
      enhanceResponse(res);
      enhanceRequest(req);
      this.emit('request', req, res);
    } catch (error) {
      return fail(error);
    }

    // Маршрутизатор - последнее звено цепочки
    const route = (req, res) => {
      const found = this.router.match(req.method, req.path);
      if (!found) throw new HttpError(404, 'Маршрут не найден');
      req.params = found.params;
      runChain([...found.handlers, () => {
        throw new Error('next() вызван в последнем обработчике');
      }], req, res, fail);
    };
    runChain([...this.middlewares, route], req, res, fail);
  }

  listen(port, handler) {
    return http.createServer((req, res) => this.handle(req, res)).listen(port, handler);
  }
}
