// Aplicación Express: middlewares globales, rutas /api y manejo de errores.
import 'dotenv/config';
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
const sessionSecret = process.env.SESSION_SECRET;
const entornoProduccion = process.env.NODE_ENV === 'production';

if (entornoProduccion && !sessionSecret) {
  throw new Error('Debes configurar SESSION_SECRET en producción.');
}

app.use(session({
  name: 'sid',
  secret: sessionSecret || 'clave-desarrollo-solo-para-entorno-local',
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: entornoProduccion,
    sameSite: 'lax',
    maxAge: 1000 * 60 * 60 * 2 // 2 horas
  }
}));
// Rutas de la API.
app.use('/api', router);
app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
