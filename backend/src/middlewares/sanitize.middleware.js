const DANGEROUS_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

const isDangerousKey = (key) =>
  DANGEROUS_KEYS.has(key) || key.startsWith('$') || key.includes('.');

export const sanitizeValue = (value) => {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeValue(item));
  }

  if (value !== null && typeof value === 'object') {
    const clean = {};

    for (const [key, nestedValue] of Object.entries(value)) {
      if (isDangerousKey(key)) {
        continue;
      }
      clean[key] = sanitizeValue(nestedValue);
    }

    return clean;
  }

  return value;
};

const replaceObjectContents = (target, sanitized) => {
  for (const key of Object.keys(target)) {
    delete target[key];
  }
  Object.assign(target, sanitized);
};

export const sanitizeNoSql = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }

  if (req.query && typeof req.query === 'object') {
    replaceObjectContents(req.query, sanitizeValue(req.query));
  }

  if (req.params && typeof req.params === 'object') {
    replaceObjectContents(req.params, sanitizeValue(req.params));
  }

  return next();
};

export default sanitizeNoSql;
