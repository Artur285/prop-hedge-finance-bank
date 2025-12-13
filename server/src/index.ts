import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './config/database';
import authRoutes from './routes/auth';
import challengeRoutes from './routes/challenges';
import tradeRoutes from './routes/trades';
import userRoutes from './routes/users';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/trades', tradeRoutes);
app.use('/api/users', userRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'Prop Challenge Platform API' });
});

// Initialize database
async function initializeDatabase() {
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'pre-fix',
      hypothesisId: 'H1',
      location: 'index.ts:33',
      message: 'initialize_database_start',
      data: { hasDatabaseUrl: Boolean(process.env.DATABASE_URL) },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'trader',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS challenges (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        initial_balance DECIMAL(15, 2) NOT NULL,
        target_profit DECIMAL(15, 2) NOT NULL,
        max_drawdown DECIMAL(5, 2) NOT NULL,
        duration_days INTEGER NOT NULL,
        status VARCHAR(50) DEFAULT 'active',
        created_by INTEGER REFERENCES users(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS user_challenges (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        challenge_id INTEGER REFERENCES challenges(id),
        current_balance DECIMAL(15, 2) NOT NULL,
        start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        end_date TIMESTAMP,
        status VARCHAR(50) DEFAULT 'active',
        UNIQUE(user_id, challenge_id)
      );

      CREATE TABLE IF NOT EXISTS trades (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        challenge_id INTEGER REFERENCES challenges(id),
        symbol VARCHAR(50) NOT NULL,
        type VARCHAR(10) NOT NULL,
        quantity DECIMAL(15, 4) NOT NULL,
        entry_price DECIMAL(15, 4) NOT NULL,
        exit_price DECIMAL(15, 4),
        pnl DECIMAL(15, 2) DEFAULT 0,
        status VARCHAR(50) DEFAULT 'open',
        entry_time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        exit_time TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_user_challenges_user ON user_challenges(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_challenges_challenge ON user_challenges(challenge_id);
      CREATE INDEX IF NOT EXISTS idx_trades_user ON trades(user_id);
      CREATE INDEX IF NOT EXISTS idx_trades_challenge ON trades(challenge_id);
    `);
    console.log('Database tables initialized');
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'debug-session',
        runId: 'pre-fix',
        hypothesisId: 'H1',
        location: 'index.ts:88',
        message: 'initialize_database_success',
        data: { databaseUrl: Boolean(process.env.DATABASE_URL) },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
      // #region agent log
      fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId: 'debug-session',
          runId: 'pre-fix',
          hypothesisId: 'H3',
          location: 'index.ts:92',
          message: 'server_listen_success',
          data: { port: PORT },
          timestamp: Date.now(),
        }),
      }).catch(() => {});
      // #endregion
    });
  } catch (err) {
    console.error('Database initialization error:', err);
    // #region agent log
    fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId: 'debug-session',
        runId: 'pre-fix',
        hypothesisId: 'H1',
        location: 'index.ts:97',
        message: 'initialize_database_error',
        data: { error: (err as Error)?.message },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    process.exit(1);
  }
}

initializeDatabase();

export default app;


