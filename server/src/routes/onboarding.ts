import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get onboarding profile
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM onboarding_profiles WHERE user_id = $1',
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.json({
        profile: {
          full_name: '',
          country: '',
          phone: '',
          experience_level: '',
          objectives: '',
          risk_acceptance: false,
          status: 'incomplete',
        },
      });
    }

    res.json({ profile: result.rows[0] });
  } catch (error) {
    console.error('Get onboarding error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Upsert onboarding profile
router.post(
  '/',
  authenticate,
  [
    body('full_name').trim().notEmpty(),
    body('country').trim().notEmpty(),
    body('phone').trim().notEmpty(),
    body('experience_level').trim().notEmpty(),
    body('objectives').trim().notEmpty(),
    body('risk_acceptance').isBoolean(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        full_name,
        country,
        phone,
        experience_level,
        objectives,
        risk_acceptance,
      } = req.body;

      const result = await pool.query(
        `INSERT INTO onboarding_profiles (
          user_id, full_name, country, phone, experience_level, objectives, risk_acceptance, status, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'complete', CURRENT_TIMESTAMP)
        ON CONFLICT (user_id) DO UPDATE SET
          full_name = EXCLUDED.full_name,
          country = EXCLUDED.country,
          phone = EXCLUDED.phone,
          experience_level = EXCLUDED.experience_level,
          objectives = EXCLUDED.objectives,
          risk_acceptance = EXCLUDED.risk_acceptance,
          status = 'complete',
          updated_at = CURRENT_TIMESTAMP
        RETURNING *`,
        [
          req.userId,
          full_name,
          country,
          phone,
          experience_level,
          objectives,
          risk_acceptance,
        ]
      );

      res.status(201).json({ profile: result.rows[0] });
    } catch (error) {
      console.error('Save onboarding error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;
