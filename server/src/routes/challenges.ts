import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, requireAdmin, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get all challenges
router.get('/', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT c.*, u.name as created_by_name 
       FROM challenges c 
       LEFT JOIN users u ON c.created_by = u.id 
       WHERE c.status = 'active'
       ORDER BY c.created_at DESC`
    );
    res.json({ challenges: result.rows });
  } catch (error) {
    console.error('Get challenges error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get challenge by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT c.*, u.name as created_by_name 
       FROM challenges c 
       LEFT JOIN users u ON c.created_by = u.id 
       WHERE c.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    res.json({ challenge: result.rows[0] });
  } catch (error) {
    console.error('Get challenge error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create challenge (admin only)
router.post(
  '/',
  authenticate,
  requireAdmin,
  [
    body('name').trim().notEmpty(),
    body('initial_balance').isFloat({ min: 0 }),
    body('target_profit').isFloat({ min: 0 }),
    body('max_drawdown').isFloat({ min: 0, max: 100 }),
    body('duration_days').isInt({ min: 1 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name, description, initial_balance, target_profit, max_drawdown, duration_days } = req.body;

      const result = await pool.query(
        `INSERT INTO challenges (name, description, initial_balance, target_profit, max_drawdown, duration_days, created_by)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [name, description || null, initial_balance, target_profit, max_drawdown, duration_days, req.userId]
      );

      res.status(201).json({ challenge: result.rows[0] });
    } catch (error) {
      console.error('Create challenge error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Update challenge (admin only)
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { name, description, initial_balance, target_profit, max_drawdown, duration_days, status } = req.body;

      const updates: string[] = [];
      const values: any[] = [];
      let paramCount = 1;

      if (name !== undefined) {
        updates.push(`name = $${paramCount++}`);
        values.push(name);
      }
      if (description !== undefined) {
        updates.push(`description = $${paramCount++}`);
        values.push(description);
      }
      if (initial_balance !== undefined) {
        updates.push(`initial_balance = $${paramCount++}`);
        values.push(initial_balance);
      }
      if (target_profit !== undefined) {
        updates.push(`target_profit = $${paramCount++}`);
        values.push(target_profit);
      }
      if (max_drawdown !== undefined) {
        updates.push(`max_drawdown = $${paramCount++}`);
        values.push(max_drawdown);
      }
      if (duration_days !== undefined) {
        updates.push(`duration_days = $${paramCount++}`);
        values.push(duration_days);
      }
      if (status !== undefined) {
        updates.push(`status = $${paramCount++}`);
        values.push(status);
      }

      if (updates.length === 0) {
        return res.status(400).json({ error: 'No fields to update' });
      }

      values.push(id);
      const result = await pool.query(
        `UPDATE challenges SET ${updates.join(', ')} WHERE id = $${paramCount} RETURNING *`,
        values
      );

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Challenge not found' });
      }

      res.json({ challenge: result.rows[0] });
    } catch (error) {
      console.error('Update challenge error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Join a challenge
router.post('/:id/join', authenticate, async (req: AuthRequest, res) => {
  try {
    const { id } = req.params;
    const userId = req.userId!;

    // Check if challenge exists
    const challengeResult = await pool.query(
      'SELECT * FROM challenges WHERE id = $1 AND status = $2',
      [id, 'active']
    );

    if (challengeResult.rows.length === 0) {
      return res.status(404).json({ error: 'Challenge not found or inactive' });
    }

    const challenge = challengeResult.rows[0];

    // Check if user already joined
    const existingJoin = await pool.query(
      'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2',
      [userId, id]
    );

    if (existingJoin.rows.length > 0) {
      return res.status(400).json({ error: 'Already joined this challenge' });
    }

    // Calculate end date
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + challenge.duration_days);

    // Create user challenge
    const result = await pool.query(
      `INSERT INTO user_challenges (user_id, challenge_id, current_balance, end_date)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [userId, id, challenge.initial_balance, endDate]
    );

    res.status(201).json({ userChallenge: result.rows[0] });
  } catch (error) {
    console.error('Join challenge error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user's challenges
router.get('/user/my-challenges', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT uc.*, c.name, c.description, c.initial_balance, c.target_profit, c.max_drawdown, c.duration_days
       FROM user_challenges uc
       JOIN challenges c ON uc.challenge_id = c.id
       WHERE uc.user_id = $1
       ORDER BY uc.start_date DESC`,
      [req.userId]
    );

    res.json({ challenges: result.rows });
  } catch (error) {
    console.error('Get user challenges error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
