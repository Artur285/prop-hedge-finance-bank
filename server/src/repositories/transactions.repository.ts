import { pool } from '../config/database';

export interface CardTransaction {
  id: number;
  card_id: number;
  user_id: number;
  remittance_id?: number;
  payout_id?: number;
  transaction_type: string;
  amount: number;
  currency: string;
  description?: string;
  status: string;
  external_transaction_id?: string;
  payment_intent_id?: string;
  metadata?: any;
  created_at: Date;
  processed_at?: Date;
}

export interface BankTransaction {
  id: number;
  bank_id: number;
  user_id: number;
  remittance_id?: number;
  payout_id?: number;
  transaction_type: string;
  amount: number;
  currency: string;
  description?: string;
  status: string;
  reference_id?: string;
  metadata?: any;
  created_at: Date;
  processed_at?: Date;
}

export interface CreateCardTransactionData {
  card_id: number;
  user_id: number;
  remittance_id?: number;
  payout_id?: number;
  transaction_type: string;
  amount: number;
  currency: string;
  description?: string;
  status?: string;
  reference_id?: string;
  payment_intent_id?: string;
  metadata?: any;
}

export interface CreateBankTransactionData {
  bank_id: number;
  user_id: number;
  remittance_id?: number;
  payout_id?: number;
  transaction_type: string;
  amount: number;
  currency: string;
  description?: string;
  status?: string;
  reference_id?: string;
  metadata?: any;
}

export class TransactionsRepository {
  // Card Transactions
  async findCardTransactionsByCardId(
    cardId: number,
    userId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<CardTransaction[]> {
    const result = await pool.query(
      `SELECT * FROM card_transactions 
       WHERE card_id = $1 AND user_id = $2
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [cardId, userId, limit, offset]
    );
    return result.rows;
  }

  async findCardTransactionById(id: number): Promise<CardTransaction | null> {
    const result = await pool.query(
      `SELECT * FROM card_transactions WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async createCardTransaction(data: CreateCardTransactionData): Promise<CardTransaction> {
    const result = await pool.query(
      `INSERT INTO card_transactions (
        card_id, user_id, remittance_id, payout_id, transaction_type, 
        amount, currency, description, status, reference_id, payment_intent_id, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
      RETURNING *`,
      [
        data.card_id,
        data.user_id,
        data.remittance_id || null,
        data.payout_id || null,
        data.transaction_type,
        data.amount,
        data.currency,
        data.description || null,
        data.status || 'pending',
        data.reference_id || null,
        data.payment_intent_id || null,
        data.metadata ? JSON.stringify(data.metadata) : null,
      ]
    );
    return result.rows[0];
  }

  async updateCardTransactionStatus(
    id: number,
    status: string,
    paymentIntentId?: string,
    externalTransactionId?: string
  ): Promise<CardTransaction> {
    const updates: string[] = ['status = $1'];
    const params: any[] = [status];
    let paramCount = 2;

    if (paymentIntentId) {
      updates.push(`payment_intent_id = $${paramCount++}`);
      params.push(paymentIntentId);
    }
    if (externalTransactionId) {
      updates.push(`external_transaction_id = $${paramCount++}`);
      params.push(externalTransactionId);
    }
    if (status === 'processing' || status === 'completed') {
      updates.push(`processed_at = CURRENT_TIMESTAMP`);
    }

    params.push(id);

    const result = await pool.query(
      `UPDATE card_transactions 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new Error('Transaction not found');
    }

    return result.rows[0];
  }

  // Bank Transactions
  async findBankTransactionsByBankId(
    bankId: number,
    userId: number,
    limit: number = 50,
    offset: number = 0
  ): Promise<BankTransaction[]> {
    const result = await pool.query(
      `SELECT * FROM bank_transactions 
       WHERE bank_id = $1 AND user_id = $2
       ORDER BY created_at DESC
       LIMIT $3 OFFSET $4`,
      [bankId, userId, limit, offset]
    );
    return result.rows;
  }

  async findBankTransactionById(id: number): Promise<BankTransaction | null> {
    const result = await pool.query(
      `SELECT * FROM bank_transactions WHERE id = $1`,
      [id]
    );
    return result.rows[0] || null;
  }

  async createBankTransaction(data: CreateBankTransactionData): Promise<BankTransaction> {
    const result = await pool.query(
      `INSERT INTO bank_transactions (
        bank_id, user_id, remittance_id, payout_id, transaction_type, 
        amount, currency, description, status, reference_id, metadata
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
      RETURNING *`,
      [
        data.bank_id,
        data.user_id,
        data.remittance_id || null,
        data.payout_id || null,
        data.transaction_type,
        data.amount,
        data.currency,
        data.description || null,
        data.status || 'pending',
        data.reference_id || null,
        data.metadata ? JSON.stringify(data.metadata) : null,
      ]
    );
    return result.rows[0];
  }

  async updateBankTransactionStatus(
    id: number,
    status: string,
    referenceId?: string
  ): Promise<BankTransaction> {
    const updates: string[] = ['status = $1'];
    const params: any[] = [status];
    let paramCount = 2;

    if (referenceId) {
      updates.push(`reference_id = $${paramCount++}`);
      params.push(referenceId);
    }
    if (status === 'processing' || status === 'completed') {
      updates.push(`processed_at = CURRENT_TIMESTAMP`);
    }

    params.push(id);

    const result = await pool.query(
      `UPDATE bank_transactions 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new Error('Transaction not found');
    }

    return result.rows[0];
  }
}

export const transactionsRepository = new TransactionsRepository();

