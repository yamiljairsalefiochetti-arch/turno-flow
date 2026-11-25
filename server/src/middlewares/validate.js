import { AppError } from '../utils/errors.js';

/**
 * Validador genérico basado en esquemas Zod compatible con Express 5
 * @param {Object} schemas - { body, query, params }
 */
export function validate(schemas) {
  return async (req, res, next) => {
    try {
      if (schemas.body) {
        req.body = await schemas.body.parseAsync(req.body);
      }
      if (schemas.query) {
        const parsedQuery = await schemas.query.parseAsync(req.query);
        // En Express 5, req.query tiene sólo getter; actualizamos las propiedades del objeto existente
        Object.keys(req.query).forEach(k => delete req.query[k]);
        Object.assign(req.query, parsedQuery);
      }
      if (schemas.params) {
        const parsedParams = await schemas.params.parseAsync(req.params);
        Object.keys(req.params).forEach(k => delete req.params[k]);
        Object.assign(req.params, parsedParams);
      }
      next();
    } catch (error) {
      if (error.errors) {
        const message = error.errors.map(e => `${e.path.join('.')}: ${e.message}`).join(', ');
        return next(new AppError(400, `Datos inválidos: ${message}`, error.errors));
      }
      next(error);
    }
  };
}
