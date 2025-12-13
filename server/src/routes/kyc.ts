import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Get latest KYC submission for user
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM kyc_submissions WHERE user_id = $1 ORDER BY submitted_at DESC LIMIT 1`,
      [req.userId]
    );

    res.json({ submission: result.rows[0] || null });
  } catch (error) {
    console.error('Get KYC error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Submit KYC
router.post(
  '/submit',
  authenticate,
  [
    body('document_type').trim().notEmpty(),
    body('document_number').trim().notEmpty(),
    body('country').trim().notEmpty(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { document_type, document_number, country } = req.body;

      const result = await pool.query(
        `INSERT INTO kyc_submissions (user_id, document_type, document_number, country, status)
         VALUES ($1, $2, $3, $4, 'pending')
         RETURNING *`,
        [req.userId, document_type, document_number, country]
      );

      res.status(201).json({ submission: result.rows[0] });
    } catch (error) {
      console.error('Submit KYC error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: update KYC status
router.put(
  '/:id/status',
  authenticate,
  requireAdmin,
  [body('status').isIn(['pending', 'approved', 'rejected'])],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status, rejection_reason } = req.body;

      const result = await pool.query(
        `UPDATE kyc_submissions
         SET status = $1,
             rejection_reason = $2,
             reviewed_at = CASE WHEN $1 IN ('approved','rejected') THEN CURRENT_TIMESTAMP ELSE reviewed_at END
         WHERE id = $3
         RETURNING *`,
        [status, rejection_reason || null, id]
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'KYC submission not found' });
      }

      res.json({ submission: result.rows[0] });
    } catch (error) {
      console.error('Update KYC status error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;
