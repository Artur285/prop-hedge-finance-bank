import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

interface Trade {
  id: number;
  symbol: string;
  type: string;
  quantity: number;
  entry_price: number;
  exit_price: number | null;
  pnl: number;
  status: string;
  entry_time: string;
  exit_time: string | null;
}

interface Portfolio {
  currentBalance: number;
  initialBalance: number;
  totalPnL: number;
  profitPercentage: number;
  winRate: number;
  drawdown: number;
  totalTrades: number;
  openTrades: number;
  closedTrades: number;
  targetProfit: number;
  maxDrawdown: number;
  status: string;
}

const Trading: React.FC = () => {
  const { challengeId } = useParams<{ challengeId: string }>();
  const [portfolio, setPortfolio] = useState<Portfolio | null>(null);
  const [trades, setTrades] = useState<Trade[]>([]);
  const [loading, setLoading] = useState(true);
  const [symbol, setSymbol] = useState('');
  const [type, setType] = useState<'buy' | 'sell'>('buy');
  const [quantity, setQuantity] = useState('');
  const [entryPrice, setEntryPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (challengeId) {
      fetchData();
    }
  }, [challengeId]);

  const fetchData = async () => {
    try {
      const [portfolioRes, tradesRes] = await Promise.all([
        api.get(`/trades/portfolio/${challengeId}`),
        api.get(`/trades?challenge_id=${challengeId}`),
      ]);
      setPortfolio(portfolioRes.data);
      setTrades(tradesRes.data.trades);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenTrade = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      await api.post('/trades', {
        challenge_id: parseInt(challengeId!),
        symbol: symbol.toUpperCase(),
        type,
        quantity: parseFloat(quantity),
        entry_price: parseFloat(entryPrice),
      });
      setSymbol('');
      setQuantity('');
      setEntryPrice('');
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to open trade');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCloseTrade = async (tradeId: number) => {
    const exitPrice = prompt('Enter exit price:');
    if (!exitPrice) return;

    try {
      await api.put(`/trades/${tradeId}/close`, {
        exit_price: parseFloat(exitPrice),
      });
      fetchData();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to close trade');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!portfolio) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-red-600">Portfolio not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/dashboard" className="text-primary-600 hover:text-primary-700 mb-4 inline-block">
        ← Back to Dashboard
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        {/* Portfolio Stats */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-4">Portfolio Overview</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <div className="text-sm text-gray-600">Current Balance</div>
              <div className="text-xl font-bold">${portfolio.currentBalance.toFixed(2)}</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Profit/Loss</div>
              <div className={`text-xl font-bold ${portfolio.totalPnL >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {portfolio.totalPnL >= 0 ? '+' : ''}${portfolio.totalPnL.toFixed(2)}
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Profit %</div>
              <div className={`text-xl font-bold ${portfolio.profitPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                {portfolio.profitPercentage >= 0 ? '+' : ''}{portfolio.profitPercentage.toFixed(2)}%
              </div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Win Rate</div>
              <div className="text-xl font-bold">{portfolio.winRate.toFixed(1)}%</div>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm text-gray-600">Drawdown</div>
              <div className="text-lg font-semibold text-red-600">{portfolio.drawdown.toFixed(2)}%</div>
              <div className="text-xs text-gray-500">Max: {portfolio.maxDrawdown}%</div>
            </div>
            <div>
              <div className="text-sm text-gray-600">Target</div>
              <div className="text-lg font-semibold text-green-600">+{portfolio.targetProfit}%</div>
              <div className="text-xs text-gray-500">Progress: {((portfolio.profitPercentage / portfolio.targetProfit) * 100).toFixed(1)}%</div>
            </div>
          </div>
        </div>

        {/* Open Trade Form */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-2xl font-bold mb-4">Open Trade</h2>
          <form onSubmit={handleOpenTrade} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Symbol</label>
              <input
                type="text"
                value={symbol}
                onChange={(e) => setSymbol(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                placeholder="e.g., AAPL"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'buy' | 'sell')}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="buy">Buy</option>
                <option value="sell">Sell</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Quantity</label>
              <input
                type="number"
                step="0.01"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Entry Price</label>
              <input
                type="number"
                step="0.01"
                value={entryPrice}
                onChange={(e) => setEntryPrice(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
                required
              />
            </div>
            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md disabled:opacity-50"
            >
              {submitting ? 'Opening...' : 'Open Trade'}
            </button>
          </form>
        </div>
      </div>

      {/* Trades List */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4">Trades</h2>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Symbol</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Entry</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Exit</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">PnL</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {trades.map((trade) => (
                <tr key={trade.id}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">{trade.symbol}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded ${trade.type === 'buy' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                      {trade.type.toUpperCase()}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">{trade.quantity}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">${trade.entry_price.toFixed(2)}</td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {trade.exit_price ? `$${trade.exit_price.toFixed(2)}` : '-'}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-semibold ${trade.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {trade.pnl >= 0 ? '+' : ''}${trade.pnl.toFixed(2)}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <span className={`px-2 py-1 rounded ${trade.status === 'open' ? 'bg-blue-100 text-blue-800' : 'bg-gray-100 text-gray-800'}`}>
                      {trade.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {trade.status === 'open' && (
                      <button
                        onClick={() => handleCloseTrade(trade.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Close
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {trades.length === 0 && (
            <div className="text-center py-8 text-gray-500">No trades yet</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Trading;
