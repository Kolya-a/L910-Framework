// Выполняет обработчики по очереди. Любая ошибка (throw, отклонённый промис,
// next(error)) попадает в onError, поэтому сервер не падает.
export function runChain(stack, req, res, onError) {
  const dispatch = (index) => {
    let called = false;
    const next = (error) => {
      if (called) return onError(new Error('next() вызван повторно'));
      called = true;
      return error ? onError(error) : dispatch(index + 1);
    };
    try {
      Promise.resolve(stack[index](req, res, next)).catch(onError);
    } catch (error) {
      onError(error);
    }
  };
  dispatch(0);
}
