import { pool } from '../config/database';

export interface Bank {
  id: number;
  user_id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  routing_number?: string;
  swift_code?: string;
  iban?: string;
  country: string;
  currency: string;
  account_type: 'checking' | 'savings' | 'business';
  is_verified: boolean;
  is_active: boolean;
  banking_system_id?: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateBankData {
  user_id: number;
  bank_name: string;
  account_number: string;
  account_holder_name: string;
  routing_number?: string;
  swift_code?: string;
  iban?: string;
  country: string;
  currency?: string;
  account_type?: 'checking' | 'savings' | 'business';
  banking_system_id?: number;
}

export interface UpdateBankData {
  account_holder_name?: string;
  routing_number?: string;
  swift_code?: string;
  iban?: string;
  account_type?: 'checking' | 'savings' | 'business';
  is_active?: boolean;
  is_verified?: boolean;
}

export class BanksRepository {
  async findAllByUserId(userId: number): Promise<Bank[]> {
    const result = await pool.query(
      `SELECT b.*, bs.name as banking_system_name, bs.code as banking_system_code
       FROM banks b
       LEFT JOIN banking_systems bs ON b.banking_system_id = bs.id
       WHERE b.user_id = $1 
       ORDER BY b.created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  async findById(id: number, userId: number): Promise<Bank | null> {
    const result = await pool.query(
      `SELECT b.*, bs.name as banking_system_name, bs.code as banking_system_code
       FROM banks b
       LEFT JOIN banking_systems bs ON b.banking_system_id = bs.id
       WHERE b.id = $1 AND b.user_id = $2`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  async findActiveById(id: number, userId: number): Promise<Bank | null> {
    const result = await pool.query(
      `SELECT b.*, bs.name as banking_system_name, bs.code as banking_system_code
       FROM banks b
       LEFT JOIN banking_systems bs ON b.banking_system_id = bs.id
       WHERE b.id = $1 AND b.user_id = $2 AND b.is_active = true`,
      [id, userId]
    );
    return result.rows[0] || null;
  }

  async create(data: CreateBankData): Promise<Bank> {
    const result = await pool.query(
      `INSERT INTO banks (
        user_id, bank_name, account_number, account_holder_name, 
        routing_number, swift_code, iban, country, currency, 
        account_type, banking_system_id, is_active
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, true)
      RETURNING *`,
      [
        data.user_id,
        data.bank_name,
        data.account_number,
        data.account_holder_name,
        data.routing_number || null,
        data.swift_code || null,
        data.iban || null,
        data.country,
        data.currency || 'USD',
        data.account_type || 'checking',
        data.banking_system_id || null,
      ]
    );
    return result.rows[0];
  }

  async update(id: number, userId: number, data: UpdateBankData): Promise<Bank> {
    // Verify bank belongs to user
    const bankCheck = await pool.query(
      `SELECT id FROM banks WHERE id = $1 AND user_id = $2`,
      [id, userId]
    );

    if (bankCheck.rows.length === 0) {
      throw new Error('Bank account not found');
    }

    const updates: string[] = [];
    const params: any[] = [];
    let paramCount = 1;

    if (data.account_holder_name !== undefined) {
      updates.push(`account_holder_name = $${paramCount++}`);
      params.push(data.account_holder_name);
    }
    if (data.routing_number !== undefined) {
      updates.push(`routing_number = $${paramCount++}`);
      params.push(data.routing_number);
    }
    if (data.swift_code !== undefined) {
      updates.push(`swift_code = $${paramCount++}`);
      params.push(data.swift_code);
    }
    if (data.iban !== undefined) {
      updates.push(`iban = $${paramCount++}`);
      params.push(data.iban);
    }
    if (data.account_type !== undefined) {
      updates.push(`account_type = $${paramCount++}`);
      params.push(data.account_type);
    }
    if (data.is_active !== undefined) {
      updates.push(`is_active = $${paramCount++}`);
      params.push(data.is_active);
    }
    if (data.is_verified !== undefined) {
      updates.push(`is_verified = $${paramCount++}`);
      params.push(data.is_verified);
    }

    updates.push(`updated_at = CURRENT_TIMESTAMP`);
    params.push(id);

    const result = await pool.query(
      `UPDATE banks 
       SET ${updates.join(', ')}
       WHERE id = $${paramCount}
       RETURNING *`,
      params
    );
    return result.rows[0];
  }

  async deactivate(id: number, userId: number): Promise<void> {
    const result = await pool.query(
      `UPDATE banks 
       SET is_active = false, updated_at = CURRENT_TIMESTAMP
       WHERE id = $1 AND user_id = $2
       RETURNING id`,
      [id, userId]
    );

    if (result.rows.length === 0) {
      throw new Error('Bank account not found');
    }
  }

  async verify(id: number, isVerified: boolean): Promise<Bank> {
    const result = await pool.query(
      `UPDATE banks 
       SET is_verified = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING *`,
      [isVerified, id]
    );

    if (result.rows.length === 0) {
      throw new Error('Bank account not found');
    }

    return result.rows[0];
  }
}

export const banksRepository = new BanksRepository();

