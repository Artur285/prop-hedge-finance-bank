import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Get all banking systems
router.get('/systems', async (req, res) => {
  try {
    const { country, currency, is_active } = req.query;
    let query = `SELECT * FROM banking_systems WHERE 1=1`;
    const params: any[] = [];
    let paramCount = 1;

    if (country) {
      query += ` AND country = $${paramCount++}`;
      params.push(country);
    }
    if (currency) {
      query += ` AND currency = $${paramCount++}`;
      params.push(currency);
    }
    if (is_active !== undefined) {
      query += ` AND is_active = $${paramCount++}`;
      params.push(is_active === 'true');
    }

    query += ` ORDER BY name`;

    const result = await pool.query(query, params);
    res.json({ systems: result.rows });
  } catch (error) {
    console.error('Get banking systems error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get banking system by ID
router.get('/systems/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT * FROM banking_systems WHERE id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Banking system not found' });
    }

    res.json({ system: result.rows[0] });
  } catch (error) {
    console.error('Get banking system error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Create banking system
router.post(
  '/systems',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('code').trim().notEmpty(),
    body('currency').trim().notEmpty(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        name,
        code,
        country,
        currency,
        api_endpoint,
        api_key,
        supported_methods,
        fee_structure,
        config,
      } = req.body;

      const result = await pool.query(
        `INSERT INTO banking_systems (
          name, code, country, currency, api_endpoint, api_key,
          supported_methods, fee_structure, config
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          name,
          code,
          country || null,
          currency,
          api_endpoint || null,
          api_key || null,
          supported_methods ? JSON.stringify(supported_methods) : null,
          fee_structure ? JSON.stringify(fee_structure) : null,
          config ? JSON.stringify(config) : null,
        ]
      );

      res.status(201).json({ system: result.rows[0] });
    } catch (error: any) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Banking system code already exists' });
      }
      console.error('Create banking system error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Update banking system
router.put(
  '/systems/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const {
        name,
        country,
        currency,
        api_endpoint,
        api_key,
        is_active,
        supported_methods,
        fee_structure,
        config,
      } = req.body;

      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (name !== undefined) {
        updates.push(`name = $${paramCount++}`);
        values.push(name);
      }
      if (country !== undefined) {
        updates.push(`country = $${paramCount++}`);
        values.push(country);
      }
      if (currency !== undefined) {
        updates.push(`currency = $${paramCount++}`);
        values.push(currency);
      }
      if (api_endpoint !== undefined) {
        updates.push(`api_endpoint = $${paramCount++}`);
        values.push(api_endpoint);
      }
      if (api_key !== undefined) {
        updates.push(`api_key = $${paramCount++}`);
        values.push(api_key);
      }
      if (is_active !== undefined) {
        updates.push(`is_active = $${paramCount++}`);
        values.push(is_active);
      }
      if (supported_methods !== undefined) {
        updates.push(`supported_methods = $${paramCount++}`);
        values.push(JSON.stringify(supported_methods));
      }
      if (fee_structure !== undefined) {
        updates.push(`fee_structure = $${paramCount++}`);
        values.push(JSON.stringify(fee_structure));
      }
      if (config !== undefined) {
        updates.push(`config = $${paramCount++}`);
        values.push(JSON.stringify(config));
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      updates.push(`updated_at = CURRENT_TIMESTAMP`);
      values.push(id);

      const result = await pool.query(
        `UPDATE banking_systems SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Banking system not found' });
      }

      res.json({ system: result.rows[0] });
    } catch (error) {
      console.error('Update banking system error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get cloud payment gateways
router.get('/gateways', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, provider, supported_currencies, supported_methods, is_active
       FROM cloud_payment_gateways
       WHERE is_active = true
       ORDER BY name`
    );

    res.json({ gateways: result.rows });
  } catch (error) {
    console.error('Get payment gateways error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Create payment gateway
router.post(
  '/gateways',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('provider').trim().notEmpty(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        name,
        provider,
        api_key,
        api_secret,
        webhook_url,
        supported_currencies,
        supported_methods,
        config,
      } = req.body;

      const result = await pool.query(
        `INSERT INTO cloud_payment_gateways (
          name, provider, api_key, api_secret, webhook_url,
          supported_currencies, supported_methods, config
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *`,
        [
          name,
          provider,
          api_key || null,
          api_secret || null,
          webhook_url || null,
          supported_currencies ? JSON.stringify(supported_currencies) : null,
          supported_methods ? JSON.stringify(supported_methods) : null,
          config ? JSON.stringify(config) : null,
        ]
      );

      res.status(201).json({ gateway: result.rows[0] });
    } catch (error) {
      console.error('Create payment gateway error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Process payment through cloud gateway
router.post(
  '/gateways/:id/process',
  authenticate,
  [
    body('amount').isFloat({ gt: 0 }),
    body('currency').trim().notEmpty(),
    body('method').trim().notEmpty(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { amount, currency, method, card_id, remittance_id, metadata } = req.body;

      // Get gateway
      const gatewayResult = await pool.query(
        `SELECT * FROM cloud_payment_gateways WHERE id = $1 AND is_active = true`,
        [id]
      );

      if (gatewayResult.rows.length === 0) {
        return res.status(404).json({ error: 'Payment gateway not found' });
      }

      const gateway = gatewayResult.rows[0];

      // Simulate cloud payment processing
      // In production, this would call the actual gateway API
      const paymentResult = {
        transaction_id: `TXN-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        status: 'processing',
        amount,
        currency,
        method,
        gateway_id: id,
      };

      // If card_id provided, create card transaction
      if (card_id) {
        await pool.query(
          `INSERT INTO card_transactions (
            card_id, user_id, remittance_id, transaction_type, amount, currency,
            status, external_transaction_id, metadata
          )
          VALUES ($1, $2, $3, 'cloud_payment', $4, $5, 'processing', $6, $7)`,
          [
            card_id,
            req.userId,
            remittance_id || null,
            amount,
            currency,
            paymentResult.transaction_id,
            metadata ? JSON.stringify(metadata) : null,
          ]
        );
      }

      res.status(201).json({ payment: paymentResult });
    } catch (error) {
      console.error('Process cloud payment error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;




