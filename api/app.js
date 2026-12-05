import express from 'express';
import cors from 'cors';
import trabajosRoutes from './src/routes/trabajos.routes.js';
import entregablesRoutes from './src/routes/entregables.routes.js';
import sistemaRoutes from './src/routes/sistema.routes.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ mensaje: 'API del proyecto', code: 200 });
});

app.use('/api', trabajosRoutes);
app.use('/api', entregablesRoutes);
app.use('/api', sistemaRoutes);

export default app;