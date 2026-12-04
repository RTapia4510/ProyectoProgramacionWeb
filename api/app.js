import express from 'express';
import cors from 'cors';
import trabajosRoutes from './src/routes/trabajos.routes.js';

const app = express();

app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

app.get('/', (req, res) => {
  res.json({ mensaje: 'API del proyecto', code: 200 });
});

app.use('/api', trabajosRoutes);

export default app;