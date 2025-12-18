import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest, requireAdmin } from '../middleware/auth';

const router = express.Router();

// Get all consulting services
router.get('/services', async (req, res) => {
  try {
    const { tier } = req.query;
    let query = `SELECT * FROM consulting_services WHERE is_active = true`;
    const params: any[] = [];

    if (tier) {
      query += ` AND tier = $1`;
      params.push(parseInt(tier as string));
    }

    query += ` ORDER BY tier, price`;

    const result = await pool.query(query, params);
    res.json({ services: result.rows });
  } catch (error) {
    console.error('Get consulting services error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get consulting service by ID
router.get('/services/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `SELECT * FROM consulting_services WHERE id = $1 AND is_active = true`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Consulting service not found' });
    }

    res.json({ service: result.rows[0] });
  } catch (error) {
    console.error('Get consulting service error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Book consulting service
router.post(
  '/book',
  authenticate,
  [
    body('consulting_service_id').isInt(),
    body('scheduled_at').isISO8601(),
    body('notes').optional().trim(),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { consulting_service_id, scheduled_at, notes } = req.body;

      // Verify service exists
      const serviceResult = await pool.query(
        `SELECT * FROM consulting_services WHERE id = $1 AND is_active = true`,
        [consulting_service_id]
      );

      if (serviceResult.rows.length === 0) {
        return res.status(404).json({ error: 'Consulting service not found' });
      }

      const result = await pool.query(
        `INSERT INTO consulting_bookings (user_id, consulting_service_id, scheduled_at, notes, status)
         VALUES ($1, $2, $3, $4, 'scheduled')
         RETURNING *`,
        [req.userId, consulting_service_id, scheduled_at, notes || null]
      );

      res.status(201).json({ booking: result.rows[0] });
    } catch (error) {
      console.error('Book consulting error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get user bookings
router.get('/bookings', authenticate, async (req: AuthRequest, res) => {
  try {
    const result = await pool.query(
      `SELECT cb.*, cs.tier, cs.name as service_name, cs.price, cs.currency, cs.duration_hours
       FROM consulting_bookings cb
       JOIN consulting_services cs ON cb.consulting_service_id = cs.id
       WHERE cb.user_id = $1
       ORDER BY cb.scheduled_at DESC`,
      [req.userId]
    );

    res.json({ bookings: result.rows });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Admin: Create/Update consulting service
router.post(
  '/services',
  authenticate,
  requireAdmin,
  [
    body('tier').isInt({ min: 1 }),
    body('name').trim().notEmpty(),
    body('price').isFloat({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { tier, name, description, price, currency, duration_hours, features } = req.body;

      const result = await pool.query(
        `INSERT INTO consulting_services (tier, name, description, price, currency, duration_hours, features)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [
          tier,
          name,
          description || null,
          price,
          currency || 'USD',
          duration_hours || null,
          features ? JSON.stringify(features) : null,
        ]
      );

      res.status(201).json({ service: result.rows[0] });
    } catch (error) {
      console.error('Create consulting service error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Admin: Update booking status
router.put(
  '/bookings/:id/status',
  authenticate,
  requireAdmin,
  [body('status').isIn(['scheduled', 'completed', 'cancelled'])],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { status } = req.body;

      let updateQuery = `UPDATE consulting_bookings SET status = $1`;
      const params: any[] = [status];

      if (status === 'completed') {
        updateQuery += `, completed_at = CURRENT_TIMESTAMP`;
      }

      updateQuery += ` WHERE id = $2 RETURNING *`;
      params.push(id);

      const result = await pool.query(updateQuery, params);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Booking not found' });
      }

      res.json({ booking: result.rows[0] });
    } catch (error) {
      console.error('Update booking status error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

export default router;




