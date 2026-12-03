// Aplicación Express: middlewares globales, rutas /api y manejo de errores.
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import router from './src/routes/index.js';
import { manejarErrores, rutaNoEncontrada } from './src/middlewares/errores.js';

const app = express();

// Origen permitido del frontend.
const origenes = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) : 'http://localhost:5173';

// CORS debe permitir el envío de cookies.
app.use(cors({origin: origenes, credentials: true,}));
app.use(express.json({ limit: '1mb' }));
// Configuración de sesiones.
app.use(session({
  name: 'sid',
  secret: process.env.SESSION_SECRET || 'clave-desarrollo-cambiar-antes-de-produccion',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 2, // 2 horas
  },
}));
// Rutas de la API.
app.use('/api', router);
app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
