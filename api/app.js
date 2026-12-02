// Aplicación Express: middlewares globales, rutas /api y manejo de errores.
import express from 'express';
import cors from 'cors';
import router from './src/routes/index.js';
import { manejarErrores, rutaNoEncontrada } from './src/middlewares/errores.js';

const app = express();
const origenes = process.env.CORS_ORIGIN ? process.env.CORS_ORIGIN.split(',').map((o) => o.trim()) : true;

app.use(cors({ origin: origenes }));
app.use(express.json({ limit: '1mb' }));
app.use('/api', router);
app.use(rutaNoEncontrada);
app.use(manejarErrores);

export default app;
