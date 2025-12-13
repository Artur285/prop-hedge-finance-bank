import express from 'express';
import { body, validationResult } from 'express-validator';
import { pool } from '../config/database';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

// Get user trades
router.get('/', authenticate, async (req: AuthRequest, res) => {
  try {
    const { challenge_id, status } = req.query;
    let query = 'SELECT * FROM trades WHERE user_id = $1';
    const params: any[] = [req.userId!];
    let paramCount = 2;

    if (challenge_id) {
      query += ` AND challenge_id = $${paramCount++}`;
      params.push(challenge_id);
    }

    if (status) {
      query += ` AND status = $${paramCount++}`;
      params.push(status);
    }

    query += ' ORDER BY entry_time DESC';

    const result = await pool.query(query, params);
    res.json({ trades: result.rows });
  } catch (error) {
    console.error('Get trades error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create new trade
router.post(
  '/',
  authenticate,
  [
    body('challenge_id').isInt(),
    body('symbol').trim().notEmpty(),
    body('type').isIn(['buy', 'sell']),
    body('quantity').isFloat({ min: 0 }),
    body('entry_price').isFloat({ min: 0 }),
  ],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { challenge_id, symbol, type, quantity, entry_price } = req.body;
      const userId = req.userId!;

      // Verify user is in the challenge
      const userChallenge = await pool.query(
        'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2 AND status = $3',
        [userId, challenge_id, 'active']
      );

      if (userChallenge.rows.length === 0) {
        return res.status(403).json({ error: 'Not enrolled in this challenge' });
      }

      const uc = userChallenge.rows[0];

      // Calculate required capital
      const requiredCapital = quantity * entry_price;

      // Check if user has enough balance
      if (uc.current_balance < requiredCapital) {
        return res.status(400).json({ error: 'Insufficient balance' });
      }

      // Create trade
      const result = await pool.query(
        `INSERT INTO trades (user_id, challenge_id, symbol, type, quantity, entry_price, status)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING *`,
        [userId, challenge_id, symbol, type, quantity, entry_price, 'open']
      );

      // Reserve capital (deduct from balance)
      await pool.query(
        'UPDATE user_challenges SET current_balance = current_balance - $1 WHERE id = $2',
        [requiredCapital, uc.id]
      );

      res.status(201).json({ trade: result.rows[0] });
    } catch (error) {
      console.error('Create trade error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Close trade
router.put(
  '/:id/close',
  authenticate,
  [body('exit_price').isFloat({ min: 0 })],
  async (req: AuthRequest, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { id } = req.params;
      const { exit_price } = req.body;

      // Get trade
      const tradeResult = await pool.query(
        'SELECT * FROM trades WHERE id = $1 AND user_id = $2 AND status = $3',
        [id, req.userId!, 'open']
      );

      if (tradeResult.rows.length === 0) {
        return res.status(404).json({ error: 'Trade not found or already closed' });
      }

      const trade = tradeResult.rows[0];

      // Calculate PnL
      let pnl = 0;
      if (trade.type === 'buy') {
        pnl = (exit_price - trade.entry_price) * trade.quantity;
      } else {
        pnl = (trade.entry_price - exit_price) * trade.quantity;
      }

      // Update trade
      const result = await pool.query(
        `UPDATE trades 
         SET exit_price = $1, pnl = $2, status = $3, exit_time = CURRENT_TIMESTAMP
         WHERE id = $4
         RETURNING *`,
        [exit_price, pnl, 'closed', id]
      );

      // Update user challenge balance
      const userChallenge = await pool.query(
        'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2',
        [req.userId!, trade.challenge_id]
      );

      if (userChallenge.rows.length > 0) {
        const uc = userChallenge.rows[0];
        const capitalReturned = trade.quantity * trade.entry_price;
        const newBalance = uc.current_balance + capitalReturned + pnl;

        await pool.query(
          'UPDATE user_challenges SET current_balance = $1 WHERE id = $2',
          [newBalance, uc.id]
        );

        // Check challenge rules
        await checkChallengeRules(trade.challenge_id, req.userId!);
      }

      res.json({ trade: result.rows[0] });
    } catch (error) {
      console.error('Close trade error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get portfolio stats
router.get('/portfolio/:challenge_id', authenticate, async (req: AuthRequest, res) => {
  try {
    const { challenge_id } = req.params;
    const userId = req.userId!;

    // Get user challenge
    const ucResult = await pool.query(
      'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2',
      [userId, challenge_id]
    );

    if (ucResult.rows.length === 0) {
      return res.status(404).json({ error: 'Challenge not found' });
    }

    const uc = ucResult.rows[0];

    // Get challenge details
    const challengeResult = await pool.query(
      'SELECT * FROM challenges WHERE id = $1',
      [challenge_id]
    );

    const challenge = challengeResult.rows[0];

    // Get all trades
    const tradesResult = await pool.query(
      'SELECT * FROM trades WHERE user_id = $1 AND challenge_id = $2',
      [userId, challenge_id]
    );

    const trades = tradesResult.rows;
    const closedTrades = trades.filter(t => t.status === 'closed');
    const openTrades = trades.filter(t => t.status === 'open');

    // Calculate stats
    const totalPnL = closedTrades.reduce((sum, t) => sum + parseFloat(t.pnl || 0), 0);
    const winRate = closedTrades.length > 0
      ? (closedTrades.filter(t => parseFloat(t.pnl || 0) > 0).length / closedTrades.length) * 100
      : 0;

    const profitPercentage = ((uc.current_balance - challenge.initial_balance) / challenge.initial_balance) * 100;
    const drawdown = calculateDrawdown(trades, challenge.initial_balance);

    res.json({
      currentBalance: parseFloat(uc.current_balance),
      initialBalance: parseFloat(challenge.initial_balance),
      totalPnL,
      profitPercentage,
      winRate,
      drawdown,
      totalTrades: trades.length,
      openTrades: openTrades.length,
      closedTrades: closedTrades.length,
      targetProfit: parseFloat(challenge.target_profit),
      maxDrawdown: parseFloat(challenge.max_drawdown),
      status: uc.status,
    });
  } catch (error) {
    console.error('Get portfolio error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Helper function to check challenge rules
async function checkChallengeRules(challengeId: number, userId: number) {
  const ucResult = await pool.query(
    'SELECT * FROM user_challenges WHERE user_id = $1 AND challenge_id = $2',
    [userId, challengeId]
  );

  if (ucResult.rows.length === 0) return;

  const uc = ucResult.rows[0];
  const challengeResult = await pool.query(
    'SELECT * FROM challenges WHERE id = $1',
    [challengeId]
  );

  if (challengeResult.rows.length === 0) return;

  const challenge = challengeResult.rows[0];
  const tradesResult = await pool.query(
    'SELECT * FROM trades WHERE user_id = $1 AND challenge_id = $2',
    [userId, challengeId]
  );

  const trades = tradesResult.rows;
  const profitPercentage = ((parseFloat(uc.current_balance) - parseFloat(challenge.initial_balance)) / parseFloat(challenge.initial_balance)) * 100;
  const drawdown = calculateDrawdown(trades, parseFloat(challenge.initial_balance));

  // Check if challenge failed (max drawdown exceeded)
  if (drawdown > parseFloat(challenge.max_drawdown)) {
    await pool.query(
      'UPDATE user_challenges SET status = $1 WHERE id = $2',
      ['failed', uc.id]
    );
    return;
  }

  // Check if challenge passed (target profit reached)
  if (profitPercentage >= parseFloat(challenge.target_profit)) {
    await pool.query(
      'UPDATE user_challenges SET status = $1 WHERE id = $2',
      ['passed', uc.id]
    );
    return;
  }

  // Check if challenge expired
  if (new Date() > new Date(uc.end_date)) {
    await pool.query(
      'UPDATE user_challenges SET status = $1 WHERE id = $2',
      ['expired', uc.id]
    );
  }
}

// Helper function to calculate drawdown
function calculateDrawdown(trades: any[], initialBalance: number): number {
  if (trades.length === 0) return 0;

  let balance = initialBalance;
  let peak = initialBalance;
  let maxDrawdown = 0;

  for (const trade of trades.sort((a, b) => 
    new Date(a.entry_time).getTime() - new Date(b.entry_time).getTime()
  )) {
    if (trade.status === 'closed') {
      balance += parseFloat(trade.pnl || 0);
      if (balance > peak) {
        peak = balance;
      }
      const drawdown = ((peak - balance) / peak) * 100;
      if (drawdown > maxDrawdown) {
        maxDrawdown = drawdown;
      }
    }
  }

  return maxDrawdown;
}

export default router;
