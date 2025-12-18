import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { cardsRepository } from '../repositories/cards.repository';
import { banksRepository } from '../repositories/banks.repository';
import { transactionsRepository } from '../repositories/transactions.repository';

const router = express.Router();

// Get pricing structure
router.get('/pricing', async (req, res) => {
  try {
    const { from_currency, to_currency, method, amount } = req.query;

    let query = `
      SELECT * FROM pricing_structure 
      WHERE is_active = true
    `;
    const params: any[] = [];
    let paramCount = 1;

    if (from_currency) {
      query += ` AND from_currency = $${paramCount++}`;
      params.push(from_currency);
    }
    if (to_currency) {
      query += ` AND to_currency = $${paramCount++}`;
      params.push(to_currency);
    }
    if (method) {
      query += ` AND method = $${paramCount++}`;
      params.push(method);
    }
    if (amount) {
      const amountNum = parseFloat(amount as string);
      query += ` AND (min_amount IS NULL OR min_amount <= $${paramCount}) AND (max_amount IS NULL OR max_amount >= $${paramCount})`;
      params.push(amountNum);
      paramCount++;
    }

    query += ` ORDER BY from_currency, to_currency, method`;

    const result = await pool.query(query, params);
    res.json({ pricing: result.rows });
  } catch (error) {
    console.error('Get pricing error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Calculate remittance cost
router.post(
  '/calculate',
  [
    body('from_currency').trim().notEmpty(),
    body('to_currency').trim().notEmpty(),
    body('amount').isFloat({ gt: 0 }),
    body('method').trim().notEmpty(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { from_currency, to_currency, amount, method } = req.body;
      const amountNum = parseFloat(amount);

      // Get pricing structure
      const pricingResult = await pool.query(
        `SELECT * FROM pricing_structure 
         WHERE from_currency = $1 AND to_currency = $2 AND method = $3 
         AND is_active = true
         AND (min_amount IS NULL OR min_amount <= $4)
         AND (max_amount IS NULL OR max_amount >= $4)
         ORDER BY created_at DESC
         LIMIT 1`,
        [from_currency, to_currency, method, amountNum]
      );

      if (pricingResult.rows.length === 0) {
        return res.status(404).json({ error: 'Pricing not found for this configuration' });
      }

      const pricing = pricingResult.rows[0];
      let fee = 0;
      const exchangeRate = parseFloat(pricing.exchange_rate || '1');

      // Calculate fee based on fee_type
      if (pricing.fee_type === 'percentage') {
        fee = amountNum * (parseFloat(pricing.fee_value) / 100);
      } else if (pricing.fee_type === 'fixed') {
        fee = parseFloat(pricing.fee_value);
      } else if (pricing.fee_type === 'tiered') {
        // Simple tiered: fixed + percentage
        fee = parseFloat(pricing.fee_value) + (amountNum * 0.01);
      }

      const totalAmount = amountNum + fee;
      const recipientAmount = amountNum * exchangeRate;

      res.json({
        from_currency,
        to_currency,
        amount: amountNum,
        exchange_rate: exchangeRate,
        fee,
        total_amount: totalAmount,
        recipient_amount: recipientAmount,
        method,
        pricing_structure_id: pricing.id,
      });
    } catch (error) {
      console.error('Calculate remittance error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get user remittances
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT r.*, ps.fee_type, ps.fee_value
       FROM remittances r
       LEFT JOIN pricing_structure ps ON r.pricing_structure_id = ps.id
       WHERE r.user_id = $1 
       ORDER BY r.created_at DESC`,
      [req.userId]
    );

    res.json({ remittances: result.rows });
  } catch (error) {
    console.error('Get remittances error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create remittance
router.post(
  '/',
  authenticate,
  [
    body('from_currency').trim().notEmpty(),
    body('to_currency').trim().notEmpty(),
    body('amount').isFloat({ gt: 0 }),
    body('method').trim().notEmpty(),
    body('recipient_name').optional().trim(),
    body('recipient_account').optional().trim(),
    body('recipient_country').optional().trim(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        from_currency,
        to_currency,
        amount,
        method,
        recipient_name,
        recipient_account,
        recipient_country,
        card_id,
        use_cloud_gateway,
        gateway_id,
      } = req.body;

      const amountNum = parseFloat(amount);

      // Calculate pricing
      const pricingResult = await pool.query(
        `SELECT * FROM pricing_structure 
         WHERE from_currency = $1 AND to_currency = $2 AND method = $3 
         AND is_active = true
         AND (min_amount IS NULL OR min_amount <= $4)
         AND (max_amount IS NULL OR max_amount >= $4)
         ORDER BY created_at DESC
         LIMIT 1`,
        [from_currency, to_currency, method, amountNum]
      );

      if (pricingResult.rows.length === 0) {
        return res.status(404).json({ error: 'Pricing not found for this configuration' });
      }

      const pricing = pricingResult.rows[0];
      let fee = 0;
      const exchangeRate = parseFloat(pricing.exchange_rate || '1');

      if (pricing.fee_type === 'percentage') {
        fee = amountNum * (parseFloat(pricing.fee_value) / 100);
      } else if (pricing.fee_type === 'fixed') {
        fee = parseFloat(pricing.fee_value);
      } else if (pricing.fee_type === 'tiered') {
        fee = parseFloat(pricing.fee_value) + (amountNum * 0.01);
      }

      const totalAmount = amountNum + fee;
      const recipientAmount = amountNum * exchangeRate;

      const { card_id, bank_id } = req.body;

      // Verify payment method if provided
      if (card_id) {
        const card = await cardsRepository.findActiveById(card_id, req.userId!);
        if (!card) {
          return res.status(404).json({ error: 'Card not found or inactive' });
        }
      }

      if (bank_id) {
        const bank = await banksRepository.findActiveById(bank_id, req.userId!);
        if (!bank) {
          return res.status(404).json({ error: 'Bank account not found or inactive' });
        }
      }

      const result = await pool.query(
        `INSERT INTO remittances (
          user_id, from_currency, to_currency, amount, exchange_rate, fee, 
          total_amount, recipient_amount, method, recipient_name, 
          recipient_account, recipient_country, pricing_structure_id, status
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, 'pending')
        RETURNING *`,
        [
          req.userId,
          from_currency,
          to_currency,
          amountNum,
          exchangeRate,
          fee,
          totalAmount,
          recipientAmount,
          method,
          recipient_name || null,
          recipient_account || null,
          recipient_country || null,
          pricing.id,
        ]
      );

      const remittance = result.rows[0];

      // Create card transaction if card_id provided
      if (card_id) {
        try {
          await transactionsRepository.createCardTransaction({
            card_id,
            user_id: req.userId!,
            remittance_id: remittance.id,
            transaction_type: 'remittance',
            amount: totalAmount,
            currency: from_currency,
            description: `Remittance to ${to_currency}`,
            status: 'pending',
            reference_id: `REM-${remittance.id}`,
          });

          // Update card balance if debit/prepaid
          const card = await cardsRepository.findActiveById(card_id, req.userId!);
          if (card && (card.card_type === 'debit' || card.card_type === 'prepaid') && card.balance !== undefined) {
            await cardsRepository.updateBalance(card_id, totalAmount);
          }
        } catch (paymentError) {
          console.error('Payment processing error:', paymentError);
          // Continue - payment can be processed later
        }
      }

      // Create bank transaction if bank_id provided
      if (bank_id) {
        try {
          await transactionsRepository.createBankTransaction({
            bank_id,
            user_id: req.userId!,
            remittance_id: remittance.id,
            transaction_type: 'remittance',
            amount: totalAmount,
            currency: from_currency,
            description: `Remittance to ${to_currency}`,
            status: 'pending',
            reference_id: `REM-${remittance.id}`,
          });
        } catch (paymentError) {
          console.error('Bank transfer processing error:', paymentError);
          // Continue - payment can be processed later
        }
      }

      res.status(201).json({ remittance });
    } catch (error) {
      console.error('Create remittance error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Update remittance status
router.put(
  '/:id/status',
  authenticate,
  requireAdmin,
  [body('status').isIn(['pending', 'processing', 'completed', 'failed', 'cancelled'])],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status } = req.body;

      let updateQuery = `UPDATE remittances SET status = $1`;
      const params: any[] = [status];
      let paramCount = 2;

      if (status === 'processing') {
        updateQuery += `, processed_at = CURRENT_TIMESTAMP`;
      } else if (status === 'completed') {
        updateQuery += `, completed_at = CURRENT_TIMESTAMP`;
      }

      updateQuery += ` WHERE id = $${paramCount} RETURNING *`;
      params.push(id);

      const result = await pool.query(updateQuery, params);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Remittance not found' });
      }

      res.json({ remittance: result.rows[0] });
    } catch (error) {
      console.error('Update remittance status error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Manage pricing structure
router.post(
  '/pricing',
  authenticate,
  requireAdmin,
  [
    body('service_type').trim().notEmpty(),
    body('from_currency').trim().notEmpty(),
    body('to_currency').trim().notEmpty(),
    body('method').trim().notEmpty(),
    body('fee_type').isIn(['fixed', 'percentage', 'tiered']),
    body('fee_value').isFloat({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        service_type,
        from_currency,
        to_currency,
        method,
        fee_type,
        fee_value,
        exchange_rate,
        min_amount,
        max_amount,
      } = req.body;

      const result = await pool.query(
        `INSERT INTO pricing_structure (
          service_type, from_currency, to_currency, method, fee_type, 
          fee_value, exchange_rate, min_amount, max_amount
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING *`,
        [
          service_type,
          from_currency,
          to_currency,
          method,
          fee_type,
          fee_value,
          exchange_rate || null,
          min_amount || null,
          max_amount || null,
        ]
      );

      res.status(201).json({ pricing: result.rows[0] });
    } catch (error) {
      console.error('Create pricing error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;

