import { Pool } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://user:password@localhost:5432/propchallenges',
  ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
});

// Test connection
pool.on('connect', () => {
  console.log('Connected to database');
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'pre-fix',
      hypothesisId: 'H1',
      location: 'config/database.ts:13',
      message: 'db_connect_success',
      data: { hasSsl: process.env.NODE_ENV === 'production', connStringSet: Boolean(process.env.DATABASE_URL) },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
});

pool.on('error', (err) => {
  console.error('Database connection error:', err);
  // #region agent log
  fetch('http://127.0.0.1:7242/ingest/78e2110a-ed47-4b2d-81be-1da7c66c8ea3', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      sessionId: 'debug-session',
      runId: 'pre-fix',
      hypothesisId: 'H1',
      location: 'config/database.ts:24',
      message: 'db_connect_error',
      data: { error: err?.message },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
});

