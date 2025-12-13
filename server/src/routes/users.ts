import express from 'express';
import { pool } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get user profile
router.get('/profile', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      'SELECT id, email, name, role, created_at FROM users WHERE id = $1',
      [req.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json({ user: result.rows[0] });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get leaderboard
router.get('/leaderboard', async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT 
        u.id,
        u.name,
        u.email,
        COUNT(DISTINCT uc.id) as challenges_completed,
        SUM(CASE WHEN uc.status = 'passed' THEN 1 ELSE 0 END) as challenges_passed,
        AVG(
          CASE 
            WHEN uc.status IN ('passed', 'failed', 'expired') 
            THEN ((uc.current_balance - c.initial_balance) / c.initial_balance * 100)
            ELSE NULL
          END
        ) as avg_profit_percentage
      FROM users u
      LEFT JOIN user_challenges uc ON u.id = uc.user_id
      LEFT JOIN challenges c ON uc.challenge_id = c.id
      WHERE u.role = 'trader'
      GROUP BY u.id, u.name, u.email
      ORDER BY challenges_passed DESC, avg_profit_percentage DESC
      LIMIT 50`
    );

    res.json({ leaderboard: result.rows });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
