import { pool } from '../config/database';
import crypto from 'crypto';

export interface Card {
  id: number;
  user_id: number;
  card_type: 'credit' | 'debit' | 'prepaid';
  card_number_hash: string;
  last_four: string;
  expiry_month: number;
  expiry_year: number;
  cardholder_name: string;
  billing_address?: any;
  currency: string;
  balance?: number;
  limit_amount?: number;
  status: string;
  is_default: boolean;
  banking_system_id?: number;
  metadata?: any;
  created_at: Date;
  updated_at: Date;
}

export interface CreateCardData {
  user_id: number;
  card_type: 'credit' | 'debit' | 'prepaid';
  card_number: string;
  expiry_month: number;
  expiry_year: number;
  cardholder_name: string;
  cvv?: string;
  billing_address?: any;
  currency?: string;
  banking_system_id?: number;
  is_default?: boolean;
}

export interface UpdateCardData {
  expiry_month?: number;
  expiry_year?: number;
  cardholder_name?: string;
  billing_address?: any;
  is_default?: boolean;
  status?: string;
}

export class CardsRepository {
  private static hashCardData(data: string): string {
    return crypto.createHash('sha256').update(data).digest('hex');
  }

  async findAllByUserId(userId: number): Promise<Card[]> {
    const result = await pool.query(
      `SELECT id, card_type, last_four, expiry_month, expiry_year, 
              cardholder_name, currency, balance, limit_amount, status, 
              is_default, banking_system_id, created_at, updated_at
       FROM cards 
       WHERE user_id = $1 
       ORDER BY is_default DESC, created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  async findById(id: number, userId: number): Promise<Card | null> {
    const result = await pool.query(
      `SELECT id, card_type, last_four, expiry_month, expiry_year, 
              cardholder_name, currency, balance, limit_amount, status, 
              is_default, banking_system_id, created_at, updated_at
       FROM cards 
       WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  async findActiveById(id: number, userId: number): Promise<Card | null> {
    const result = await pool.query(
      `SELECT id, card_type, last_four, expiry_month, expiry_year, 
              cardholder_name, currency, balance, limit_amount, status, 
              is_default, banking_system_id
       FROM cards 
       WHERE id = $1 AND user_id = $2 AND status = 'active'`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  async create(data: CreateCardData): Promise<Card> {
    const lastFour = data.card_number.slice(-4);
    const cardNumberHash = CardsRepository.hashCardData(data.card_number);
    const cvvHash = data.cvv ? CardsRepository.hashCardData(data.cvv) : null;

    // If setting as default, unset other defaults
    if (data.is_default) {
      await pool.query(
        `UPDATE cards SET is_default = false WHERE user_id = $1`,
        [data.user_id]
      );
    }

    const result = await pool.query(
      `INSERT INTO cards (
        user_id, card_type, card_number_hash, last_four, expiry_month, 
        expiry_year, cardholder_name, cvv_hash, billing_address, 
        currency, is_default, banking_system_id, status
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'active')
      RETURNING id, card_type, last_four, expiry_month, expiry_year, 
                cardholder_name, currency, balance, limit_amount, status, 
                is_default, banking_system_id, created_at, updated_at`,
      [
        data.user_id,
        data.card_type,
        cardNumberHash,
        lastFour,
        data.expiry_month,
        data.expiry_year,
        data.cardholder_name,
        cvvHash,
        data.billing_address ? JSON.stringify(data.billing_address) : null,
        data.currency || 'USD',
        data.is_default || false,
        data.banking_system_id || null,
      ]
    );
    return result.rows[0];
  }

  async update(id: number, userId: number, data: UpdateCardData): Promise<Card> {
    // Verify card belongs to user
    const cardCheck = await pool.query(
      `SELECT id FROM cards WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (cardCheck.rows.length === 0) {
      throw new Error('Card not found');
    }

    // If setting as default, unset other defaults
    if (data.is_default === true) {
      await pool.query(
        `UPDATE cards SET is_default = false WHERE user_id = $1 AND id != $2`,
        [userId, id]
      );
    }

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (data.expiry_month !== undefined) {
      updates.push(`expiry_month = $${paramCount++}`);
      params.push(data.expiry_month);
    }
    if (data.expiry_year !== undefined) {
      updates.push(`expiry_year = $${paramCount++}`);
      params.push(data.expiry_year);
    }
    if (data.cardholder_name !== undefined) {
      updates.push(`cardholder_name = $${paramCount++}`);
      params.push(data.cardholder_name);
    }
    if (data.billing_address !== undefined) {
      updates.push(`billing_address = $${paramCount++}`);
      params.push(JSON.stringify(data.billing_address));
    }
    if (data.is_default !== undefined) {
      updates.push(`is_default = $${paramCount++}`);
      params.push(data.is_default);
    }
    if (data.status !== undefined) {
      updates.push(`status = $${paramCount++}`);
      params.push(data.status);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await pool.query(
      `UPDATE cards 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount}
       RETURNING id, card_type, last_four, expiry_month, expiry_year, 
                 cardholder_name, currency, balance, limit_amount, status, 
                 is_default, banking_system_id, updated_at`,
      params
    );
    return result.rows[0];
  }

  async deactivate(id: number, userId: number): Promise<void> {
    const result = await pool.query(
      `UPDATE cards 
       SET status = 'inactive', updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Card not found');
    }
  }

  async updateBalance(id: number, amount: number): Promise<void> {
    await pool.query(
      `UPDATE cards SET balance = balance - $1, updated_at = CURRENT_TIMESTAMP 
       WHERE id = $2`,
      [amount, id]
    );
  }
}

export const cardsRepository = new CardsRepository();

