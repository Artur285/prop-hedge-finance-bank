import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Get payout requests for user
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM payout_requests WHERE user_id = $1 ORDER BY requested_at DESC`,
      [req.userId]
    );

    res.json({ payouts: result.rows });
  } catch (error) {
    console.error('Get payouts error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create payout request
router.post(
  '/request',
  authenticate,
  [
    body('amount').isFloat({ gt: 0 }),
    body('currency').optional().isString(),
    body('method').trim().notEmpty(),
    body('destination_details').optional(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { amount, currency = 'USD', method, destination_details } = req.body;

      // Ensure user has at least one passed challenge
      const passed = await pool.query(
        `SELECT COUNT(*) AS count FROM user_challenges WHERE user_id = $1 AND status = 'passed'`,
        [req.userId]
      );

      if (parseInt(passed.rows[0].count, 10) === 0) {
        return res.status(400).json({ error: 'No passed challenges eligible for payout' });
      }

      const result = await pool.query(
        `INSERT INTO payout_requests (user_id, amount, currency, method, destination_details, status)
         VALUES ($1, $2, $3, $4, $5, 'requested')
         RETURNING *`,
        [req.userId, amount, currency, method, destination_details || null]
      );

      res.status(201).json({ payout: result.rows[0] });
    } catch (error) {
      console.error('Create payout error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: update payout status
router.put(
  '/:id/status',
  authenticate,
  requireAdmin,
  [body('status').isIn(['requested', 'approved', 'rejected', 'paid'])],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status } = req.body;

      const result = await pool.query(
        `UPDATE payout_requests
         SET status = $1,
             processed_at = CASE WHEN $1 = 'paid' THEN CURRENT_TIMESTAMP ELSE processed_at END
         WHERE id = $2
         RETURNING *`,
        [status, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Payout request not found' });
      }

      res.json({ payout: result.rows[0] });
    } catch (error) {
      console.error('Update payout status error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;
