// Formato único de respuesta exitosa: { ok: true, ...datos }.
export const responder = (res, datos = {}, status = 200) => res.status(status).json({ ok: true, ...datos });
