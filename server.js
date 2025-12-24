// FilmLedger Backend Server
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import http from 'http';
import movieRoutes from './routes/movies.js';
import enhancedRoutes from './routes/enhanced-movies.js';
import authRoutes from './routes/auth.js';
import journalRoutes from './routes/journal.js';
import { limiter, validateApiKey, errorHandler } from './middleware/security.js';
import { setupWebSocket } from './services/websocket.js';

dotenv.config();

const app = express();
const server = http.createServer(app);
const PORT = process.env.PORT || 2005;

setupWebSocket(server);

app.use(helmet());
const allowedOrigins = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://[::1]:5173',
  'https://film-ledger-frontend.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json());
app.use(limiter);

app.get('/', (req, res) => {
  res.json({ status: 'OK', message: 'FilmLedger API is running', version: '1.0.0' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'FilmLedger API is running' });
});

app.use('/api/auth', authRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/movies', validateApiKey, movieRoutes);
app.use('/api/enhanced', enhancedRoutes);
app.use(errorHandler);
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`FilmLedger Backend running on port ${PORT}`);
  console.log(`WebSocket server ready at ws://localhost:${PORT}/ws`);
});
