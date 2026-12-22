export const text = (v) => typeof v === 'string' && v.trim().length > 0;
export const strings = (v) => Array.isArray(v) && v.every(text);
export const bool = (v) => typeof v === 'boolean';
export const int = (min, max) => (v) => Number.isInteger(v) && v >= min && v <= max;
export const oneOf = (...list) => (v) => list.includes(v);
export const email = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

// Неотрицательная сумма не более чем с двумя знаками после запятой
export const money = (v) =>
  typeof v === 'number' && v >= 0 && v <= 1e12 && Math.abs(v * 100 - Math.round(v * 100)) < 1e-3;
export const round = (v) => Math.round(v * 100) / 100;

// "2026-12-22" или ISO-строка; несуществующие даты вроде 31 февраля отклоняются
export const date = (v) => {
  if (typeof v !== 'string' || !/^\d{4}-\d{2}-\d{2}(T[\d:.]+(Z|[+-]\d{2}:\d{2})?)?$/.test(v)) return false;
  if (Number.isNaN(Date.parse(v))) return false;
  const day = v.slice(0, 10);
  const parsed = new Date(day);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(day);
};
