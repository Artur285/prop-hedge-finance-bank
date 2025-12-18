import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { banksRepository } from '../repositories/banks.repository';
import { transactionsRepository } from '../repositories/transactions.repository';

const router = express.Router();

// Get user's bank accounts
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const banks = await banksRepository.findAllByUserId(req.userId!);
    res.json({ banks });
  } catch (error) {
    console.error('Get banks error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single bank account
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const bank = await banksRepository.findById(parseInt(id), req.userId!);

    if (!bank) {
      return res.status(404).json({ error: 'Bank account not found' });
    }

    res.json({ bank });
  } catch (error) {
    console.error('Get bank error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new bank account
router.post(
  '/',
  authenticate,
  [
    body('bank_name').trim().notEmpty(),
    body('account_number').trim().notEmpty(),
    body('account_holder_name').trim().notEmpty(),
    body('country').trim().notEmpty(),
    body('account_type').optional().isIn(['checking', 'savings', 'business']),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const bank = await banksRepository.create({
        user_id: req.userId!,
        bank_name,
        account_number,
        account_holder_name,
        routing_number,
        swift_code,
        iban,
        country,
        currency,
        account_type,
        banking_system_id,
      });

      res.status(201).json({ bank });
    } catch (error) {
      console.error('Add bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Update bank account
router.put(
  '/:id',
  authenticate,
  [
    body('account_holder_name').optional().trim().notEmpty(),
    body('account_type').optional().isIn(['checking', 'savings', 'business']),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const {
        account_holder_name,
        routing_number,
        swift_code,
        iban,
        account_type,
        is_active,
      } = req.body;

      try {
        const bank = await banksRepository.update(parseInt(id), req.userId!, {
          account_holder_name,
          routing_number,
          swift_code,
          iban,
          account_type,
          is_active,
        });

        res.json({ bank });
      } catch (error: any) {
        if (error.message === 'Bank account not found') {
          return res.status(404).json({ error: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('Update bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Delete/deactivate bank account
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    try {
      await banksRepository.deactivate(parseInt(id), req.userId!);
      res.json({ message: 'Bank account deactivated successfully' });
    } catch (error: any) {
      if (error.message === 'Bank account not found') {
        return res.status(404).json({ error: error.message });
      }
      throw error;
    }
  } catch (error) {
    console.error('Delete bank error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get bank transactions
router.get('/:id/transactions', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Verify bank belongs to user
    const bank = await banksRepository.findById(parseInt(id), req.userId!);
    if (!bank) {
      return res.status(404).json({ error: 'Bank account not found' });
    }

    const transactions = await transactionsRepository.findBankTransactionsByBankId(
      parseInt(id),
      req.userId!,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ transactions });
  } catch (error) {
    console.error('Get bank transactions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Process bank transfer (for remittances/payouts)
router.post(
  '/:id/transfer',
  authenticate,
  [
    body('amount').isFloat({ gt: 0 }),
    body('currency').trim().notEmpty(),
    body('transaction_type').isIn(['remittance', 'payout', 'deposit', 'withdrawal']),
    body('reference_id').optional().trim(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const {
        amount,
        currency,
        transaction_type,
        reference_id,
        remittance_id,
        payout_id,
        description,
      } = req.body;

      // Verify bank belongs to user and is active
      const bank = await banksRepository.findActiveById(parseInt(id), req.userId!);

      if (!bank) {
        return res.status(404).json({ error: 'Bank account not found or inactive' });
      }

      // Create transaction
      const transaction = await transactionsRepository.createBankTransaction({
        bank_id: parseInt(id),
        user_id: req.userId!,
        transaction_type,
        amount: parseFloat(amount),
        currency,
        description,
        remittance_id,
        payout_id,
        reference_id,
        status: 'pending',
      });

      res.status(201).json({ transaction });
    } catch (error) {
      console.error('Process bank transfer error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Verify bank account
router.put(
  '/:id/verify',
  authenticate,
  requireAdmin,
  [body('is_verified').isBoolean()],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { is_verified } = req.body;

      try {
        const bank = await banksRepository.verify(parseInt(id), is_verified);
        res.json({ bank });
      } catch (error: any) {
        if (error.message === 'Bank account not found') {
          return res.status(404).json({ error: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('Verify bank error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Update transaction status
router.put(
  '/transactions/:id/status',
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
      const { status, reference_id } = req.body;

      try {
        const transaction = await transactionsRepository.updateBankTransactionStatus(
          parseInt(id),
          status,
          reference_id
        );

        res.json({ transaction });
      } catch (error: any) {
        if (error.message === 'Transaction not found') {
          return res.status(404).json({ error: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('Update transaction status error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get available banking systems
router.get('/systems/list', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT id, name, code, country, currency, supported_methods, is_active
       FROM banking_systems 
       WHERE is_active = true
       ORDER BY name`,
      []
    );

    res.json({ banking_systems: result.rows });
  } catch (error) {
    console.error('Get banking systems error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;

