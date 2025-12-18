import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { pool } from './config/database';
import authRoutes from './routes/auth';
import challengeRoutes from './routes/challenges';
import tradeRoutes from './routes/trades';
import userRoutes from './routes/users';
import payoutRoutes from './routes/payouts';
import remittanceRoutes from './routes/remittances';
import consultingRoutes from './routes/consulting';
import cardsRoutes from './routes/cards';
import banksRoutes from './routes/banks';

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
app.use('/api/payouts', payoutRoutes);
app.use('/api/remittances', remittanceRoutes);
app.use('/api/consulting', consultingRoutes);
app.use('/api/cards', cardsRoutes);
app.use('/api/banks', banksRoutes);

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

      CREATE TABLE IF NOT EXISTS payout_requests (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        amount DECIMAL(15, 2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'USD',
        method VARCHAR(50) NOT NULL,
        destination_details JSONB,
        status VARCHAR(50) DEFAULT 'requested',
        requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        processed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS pricing_structure (
        id SERIAL PRIMARY KEY,
        service_type VARCHAR(50) NOT NULL,
        from_currency VARCHAR(10) NOT NULL,
        to_currency VARCHAR(10) NOT NULL,
        method VARCHAR(50) NOT NULL,
        fee_type VARCHAR(20) NOT NULL,
        fee_value DECIMAL(15, 4) NOT NULL,
        exchange_rate DECIMAL(15, 6),
        min_amount DECIMAL(15, 2),
        max_amount DECIMAL(15, 2),
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS remittances (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        from_currency VARCHAR(10) NOT NULL,
        to_currency VARCHAR(10) NOT NULL,
        amount DECIMAL(15, 2) NOT NULL,
        exchange_rate DECIMAL(15, 6),
        fee DECIMAL(15, 2) NOT NULL,
        total_amount DECIMAL(15, 2) NOT NULL,
        recipient_amount DECIMAL(15, 2) NOT NULL,
        method VARCHAR(50) NOT NULL,
        recipient_name VARCHAR(255),
        recipient_account VARCHAR(255),
        recipient_country VARCHAR(100),
        status VARCHAR(50) DEFAULT 'pending',
        pricing_structure_id INTEGER REFERENCES pricing_structure(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        processed_at TIMESTAMP,
        completed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS consulting_services (
        id SERIAL PRIMARY KEY,
        tier INTEGER NOT NULL,
        name VARCHAR(255) NOT NULL,
        description TEXT,
        price DECIMAL(15, 2) NOT NULL,
        currency VARCHAR(10) DEFAULT 'USD',
        duration_hours INTEGER,
        features JSONB,
        is_active BOOLEAN DEFAULT true,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS consulting_bookings (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        consulting_service_id INTEGER REFERENCES consulting_services(id),
        scheduled_at TIMESTAMP NOT NULL,
        status VARCHAR(50) DEFAULT 'scheduled',
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        completed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS banks (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        bank_name VARCHAR(255) NOT NULL,
        account_number VARCHAR(100) NOT NULL,
        account_holder_name VARCHAR(255) NOT NULL,
        routing_number VARCHAR(50),
        swift_code VARCHAR(50),
        iban VARCHAR(50),
        country VARCHAR(100) NOT NULL,
        currency VARCHAR(10) DEFAULT 'USD',
        account_type VARCHAR(50) DEFAULT 'checking',
        is_verified BOOLEAN DEFAULT false,
        is_active BOOLEAN DEFAULT true,
        banking_system_id INTEGER REFERENCES banking_systems(id),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS banking_systems (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        code VARCHAR(50) UNIQUE NOT NULL,
        country VARCHAR(100),
        currency VARCHAR(10) NOT NULL,
        api_endpoint VARCHAR(255),
        api_key VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        supported_methods JSONB,
        fee_structure JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cards (
        id SERIAL PRIMARY KEY,
        user_id INTEGER REFERENCES users(id),
        card_type VARCHAR(50) NOT NULL,
        card_number_hash VARCHAR(255) NOT NULL,
        last_four VARCHAR(4) NOT NULL,
        expiry_month INTEGER NOT NULL,
        expiry_year INTEGER NOT NULL,
        cardholder_name VARCHAR(255) NOT NULL,
        billing_address JSONB,
        currency VARCHAR(10) DEFAULT 'USD',
        balance DECIMAL(15, 2) DEFAULT 0,
        limit_amount DECIMAL(15, 2),
        status VARCHAR(50) DEFAULT 'active',
        is_default BOOLEAN DEFAULT false,
        banking_system_id INTEGER REFERENCES banking_systems(id),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS card_transactions (
        id SERIAL PRIMARY KEY,
        card_id INTEGER REFERENCES cards(id),
        user_id INTEGER REFERENCES users(id),
        remittance_id INTEGER REFERENCES remittances(id),
        payout_id INTEGER REFERENCES payout_requests(id),
        transaction_type VARCHAR(50) NOT NULL,
        amount DECIMAL(15, 2) NOT NULL,
        currency VARCHAR(10) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        external_transaction_id VARCHAR(255),
        payment_intent_id VARCHAR(255),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        processed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS bank_transactions (
        id SERIAL PRIMARY KEY,
        bank_id INTEGER REFERENCES banks(id),
        user_id INTEGER REFERENCES users(id),
        remittance_id INTEGER REFERENCES remittances(id),
        payout_id INTEGER REFERENCES payout_requests(id),
        transaction_type VARCHAR(50) NOT NULL,
        amount DECIMAL(15, 2) NOT NULL,
        currency VARCHAR(10) NOT NULL,
        description TEXT,
        status VARCHAR(50) DEFAULT 'pending',
        reference_id VARCHAR(255),
        metadata JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        processed_at TIMESTAMP
      );

      CREATE TABLE IF NOT EXISTS cloud_payment_gateways (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        provider VARCHAR(100) NOT NULL,
        api_key VARCHAR(255),
        api_secret VARCHAR(255),
        webhook_url VARCHAR(255),
        is_active BOOLEAN DEFAULT true,
        supported_currencies JSONB,
        supported_methods JSONB,
        config JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );

      CREATE INDEX IF NOT EXISTS idx_user_challenges_user ON user_challenges(user_id);
      CREATE INDEX IF NOT EXISTS idx_user_challenges_challenge ON user_challenges(challenge_id);
      CREATE INDEX IF NOT EXISTS idx_trades_user ON trades(user_id);
      CREATE INDEX IF NOT EXISTS idx_trades_challenge ON trades(challenge_id);
      CREATE INDEX IF NOT EXISTS idx_payout_requests_user ON payout_requests(user_id);
      CREATE INDEX IF NOT EXISTS idx_remittances_user ON remittances(user_id);
      CREATE INDEX IF NOT EXISTS idx_remittances_status ON remittances(status);
      CREATE INDEX IF NOT EXISTS idx_consulting_bookings_user ON consulting_bookings(user_id);
      CREATE INDEX IF NOT EXISTS idx_consulting_bookings_service ON consulting_bookings(consulting_service_id);
      CREATE INDEX IF NOT EXISTS idx_banks_user ON banks(user_id);
      CREATE INDEX IF NOT EXISTS idx_banks_active ON banks(is_active);
      CREATE INDEX IF NOT EXISTS idx_cards_user ON cards(user_id);
      CREATE INDEX IF NOT EXISTS idx_cards_active ON cards(is_active);
      CREATE INDEX IF NOT EXISTS idx_card_transactions_card ON card_transactions(card_id);
      CREATE INDEX IF NOT EXISTS idx_card_transactions_user ON card_transactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_bank_transactions_bank ON bank_transactions(bank_id);
      CREATE INDEX IF NOT EXISTS idx_bank_transactions_user ON bank_transactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_cards_user ON cards(user_id);
      CREATE INDEX IF NOT EXISTS idx_cards_status ON cards(status);
      CREATE INDEX IF NOT EXISTS idx_card_transactions_card ON card_transactions(card_id);
      CREATE INDEX IF NOT EXISTS idx_card_transactions_user ON card_transactions(user_id);
      CREATE INDEX IF NOT EXISTS idx_card_transactions_remittance ON card_transactions(remittance_id);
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


