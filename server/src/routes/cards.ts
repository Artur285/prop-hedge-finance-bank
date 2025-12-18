import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';
import { cardsRepository } from '../repositories/cards.repository';
import { transactionsRepository } from '../repositories/transactions.repository';

const router = express.Router();

// Get user's cards
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const cards = await cardsRepository.findAllByUserId(req.userId!);
    res.json({ cards });
  } catch (error) {
    console.error('Get cards error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get single card
router.get('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const card = await cardsRepository.findById(parseInt(id), req.userId!);

    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    res.json({ card });
  } catch (error) {
    console.error('Get card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Add new card
router.post(
  '/',
  authenticate,
  [
    body('card_type').isIn(['credit', 'debit', 'prepaid']),
    body('card_number').isLength({ min: 13, max: 19 }),
    body('expiry_month').isInt({ min: 1, max: 12 }),
    body('expiry_year').isInt({ min: new Date().getFullYear() }),
    body('cardholder_name').trim().notEmpty(),
    body('cvv').optional().isLength({ min: 3, max: 4 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const card = await cardsRepository.create({
        user_id: req.userId!,
        card_type,
        card_number,
        expiry_month,
        expiry_year,
        cardholder_name,
        cvv,
        billing_address,
        currency,
        banking_system_id,
        is_default: req.body.is_default === true,
      });

      res.status(201).json({ card });
    } catch (error) {
      console.error('Add card error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Update card
router.put(
  '/:id',
  authenticate,
  [
    body('expiry_month').optional().isInt({ min: 1, max: 12 }),
    body('expiry_year').optional().isInt({ min: new Date().getFullYear() }),
    body('cardholder_name').optional().trim().notEmpty(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { expiry_month, expiry_year, cardholder_name, billing_address, is_default } = req.body;

      try {
        const card = await cardsRepository.update(parseInt(id), req.userId!, {
          expiry_month,
          expiry_year,
          cardholder_name,
          billing_address,
          is_default,
        });

        res.json({ card });
      } catch (error: any) {
        if (error.message === 'Card not found') {
          return res.status(404).json({ error: error.message });
        }
        throw error;
      }
    } catch (error) {
      console.error('Update card error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Delete/deactivate card
router.delete('/:id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;

    try {
      await cardsRepository.deactivate(parseInt(id), req.userId!);
      res.json({ message: 'Card deactivated successfully' });
    } catch (error: any) {
      if (error.message === 'Card not found') {
        return res.status(404).json({ error: error.message });
      }
      throw error;
    }
  } catch (error) {
    console.error('Delete card error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get card transactions
router.get('/:id/transactions', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const { limit = 50, offset = 0 } = req.query;

    // Verify card belongs to user
    const card = await cardsRepository.findById(parseInt(id), req.userId!);
    if (!card) {
      return res.status(404).json({ error: 'Card not found' });
    }

    const transactions = await transactionsRepository.findCardTransactionsByCardId(
      parseInt(id),
      req.userId!,
      parseInt(limit as string),
      parseInt(offset as string)
    );

    res.json({ transactions });
  } catch (error) {
    console.error('Get card transactions error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Process card payment (for remittances/payouts)
router.post(
  '/:id/pay',
  authenticate,
  [
    body('amount').isFloat({ gt: 0 }),
    body('currency').trim().notEmpty(),
    body('transaction_type').isIn(['remittance', 'payout', 'deposit']),
    body('reference_id').optional().trim(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { amount, currency, transaction_type, reference_id, remittance_id, payout_id, description } = req.body;

      // Verify card belongs to user and is active
      const card = await cardsRepository.findActiveById(parseInt(id), req.userId!);

      if (!card) {
        return res.status(404).json({ error: 'Card not found or inactive' });
      }

      // Check balance/limit for debit cards
      if (card.balance !== undefined && parseFloat(card.balance.toString()) < parseFloat(amount)) {
        return res.status(400).json({ error: 'Insufficient card balance' });
      }

      // Create transaction
      const transaction = await transactionsRepository.createCardTransaction({
        card_id: parseInt(id),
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

      // Update card balance if debit/prepaid
      if (card.balance !== undefined) {
        await cardsRepository.updateBalance(parseInt(id), parseFloat(amount));
      }

      res.status(201).json({ transaction });
    } catch (error) {
      console.error('Process card payment error:', error);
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
      const { status, payment_intent_id, external_transaction_id } = req.body;

      try {
        const transaction = await transactionsRepository.updateCardTransactionStatus(
          parseInt(id),
          status,
          payment_intent_id,
          external_transaction_id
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

export default router;
