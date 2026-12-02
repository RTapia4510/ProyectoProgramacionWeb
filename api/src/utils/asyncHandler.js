// Permite usar funciones async en los controladores de Express 4 sin try/catch repetido.
export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
