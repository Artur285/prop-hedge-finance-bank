import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface Payout {
  id: number;
  amount: number;
  currency: string;
  method: string;
  destination_details: any;
  status: string;
  requested_at: string;
  processed_at?: string | null;
}

const Payouts: React.FC = () => {
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [method, setMethod] = useState('bank_transfer');
  const [destinationDetails, setDestinationDetails] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchPayouts();
  }, []);

  const fetchPayouts = async () => {
    try {
      const res = await api.get('/payouts');
      setPayouts(res.data.payouts || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load payouts');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/payouts/request', {
        amount: parseFloat(amount),
        currency,
        method,
        destination_details: destinationDetails ? { note: destinationDetails } : null,
      });
      setPayouts([res.data.payout, ...payouts]);
      setAmount('');
      setDestinationDetails('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to request payout');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading payouts...</div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Payouts</h1>
      <p className="text-gray-600 mb-6">Request payouts after passing challenges.</p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <form className="space-y-4 bg-white p-4 rounded-lg shadow" onSubmit={handleSubmit}>
          <h2 className="text-xl font-semibold">Request payout</h2>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
            <input
              type="number"
              step="0.01"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              <option value="bank_transfer">Bank Transfer</option>
              <option value="paypal">PayPal</option>
              <option value="crypto">Crypto</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Destination details</label>
            <textarea
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              rows={3}
              value={destinationDetails}
              onChange={(e) => setDestinationDetails(e.target.value)}
              placeholder="Account number, wallet address, or notes"
            />
          </div>
          <button
            type="submit"
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
            disabled={saving}
          >
            {saving ? 'Requesting...' : 'Request payout'}
          </button>
        </form>

        <div className="bg-white p-4 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-3">History</h2>
          {payouts.length === 0 ? (
            <p className="text-gray-600">No payout requests yet.</p>
          ) : (
            <div className="space-y-3">
              {payouts.map((payout) => (
                <div key={payout.id} className="border border-gray-200 rounded-md p-3">
                  <div className="flex justify-between text-sm">
                    <span className="font-semibold">${payout.amount.toFixed(2)} {payout.currency}</span>
                    <span className="text-gray-600 capitalize">{payout.status}</span>
                  </div>
                  <div className="text-xs text-gray-500">
                    Requested: {new Date(payout.requested_at).toLocaleString()}
                    {payout.processed_at && ` · Processed: ${new Date(payout.processed_at).toLocaleString()}`}
                  </div>
                  <div className="text-xs text-gray-600">Method: {payout.method}</div>
                  {payout.destination_details && (
                    <div className="text-xs text-gray-600">Details: {JSON.stringify(payout.destination_details)}</div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Payouts;
