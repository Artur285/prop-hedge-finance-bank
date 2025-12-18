import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface Pricing {
  id: number;
  service_type: string;
  from_currency: string;
  to_currency: string;
  method: string;
  fee_type: string;
  fee_value: number;
  exchange_rate: number;
  min_amount: number;
  max_amount: number;
}

interface Remittance {
  id: number;
  from_currency: string;
  to_currency: string;
  amount: number;
  exchange_rate: number;
  fee: number;
  total_amount: number;
  recipient_amount: number;
  method: string;
  recipient_name?: string;
  recipient_account?: string;
  recipient_country?: string;
  status: string;
  created_at: string;
  processed_at?: string;
  completed_at?: string;
}

interface Calculation {
  from_currency: string;
  to_currency: string;
  amount: number;
  exchange_rate: number;
  fee: number;
  total_amount: number;
  recipient_amount: number;
  method: string;
  pricing_structure_id: number;
}

const Remittances: React.FC = () => {
  const [remittances, setRemittances] = useState<Remittance[]>([]);
  const [pricing, setPricing] = useState<Pricing[]>([]);
  const [calculation, setCalculation] = useState<Calculation | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [fromCurrency, setFromCurrency] = useState('USD');
  const [toCurrency, setToCurrency] = useState('EUR');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState('bank_transfer');
  const [recipientName, setRecipientName] = useState('');
  const [recipientAccount, setRecipientAccount] = useState('');
  const [recipientCountry, setRecipientCountry] = useState('');
  const [selectedCardId, setSelectedCardId] = useState<number | null>(null);
  const [useCloudGateway, setUseCloudGateway] = useState(false);
  const [cards, setCards] = useState<any[]>([]);

  const currencies = ['USD', 'EUR', 'GBP', 'RUB', 'CNY', 'JPY'];
  const methods = ['bank_transfer', 'wire_transfer', 'swift', 'crypto', 'mobile_money', 'card'];

  useEffect(() => {
    fetchData();
    fetchCards();
  }, []);

  const fetchCards = async () => {
    try {
      const res = await api.get('/cards');
      setCards(res.data.cards || []);
    } catch (err) {
      console.error('Failed to load cards');
    }
  };

  const fetchData = async () => {
    try {
      const [remittancesRes, pricingRes] = await Promise.all([
        api.get('/remittances'),
        api.get('/remittances/pricing'),
      ]);
      setRemittances(remittancesRes.data.remittances || []);
      setPricing(pricingRes.data.pricing || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleCalculate = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    try {
      const res = await api.post('/remittances/calculate', {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        amount: parseFloat(amount),
        method,
      });
      setCalculation(res.data);
      setError('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to calculate');
      setCalculation(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!calculation) {
      setError('Please calculate the remittance first');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await api.post('/remittances', {
        from_currency: fromCurrency,
        to_currency: toCurrency,
        amount: parseFloat(amount),
        method,
        recipient_name: recipientName || undefined,
        recipient_account: recipientAccount || undefined,
        recipient_country: recipientCountry || undefined,
        card_id: selectedCardId || undefined,
        use_cloud_gateway: useCloudGateway,
      });
      setRemittances([res.data.remittance, ...remittances]);
      setAmount('');
      setRecipientName('');
      setRecipientAccount('');
      setRecipientCountry('');
      setCalculation(null);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create remittance');
    } finally {
      setSaving(false);
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'failed':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading remittances...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Remittances / Переводы</h1>
      <p className="text-gray-600 mb-6">Send money internationally with competitive rates and low fees.</p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <form className="space-y-4 bg-white p-6 rounded-lg shadow" onSubmit={handleSubmit}>
          <h2 className="text-xl font-semibold mb-4">Create Remittance</h2>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">From Currency</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={fromCurrency}
                onChange={(e) => setFromCurrency(e.target.value)}
              >
                {currencies.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">To Currency</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={toCurrency}
                onChange={(e) => setToCurrency(e.target.value)}
              >
                {currencies.map((curr) => (
                  <option key={curr} value={curr}>
                    {curr}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Amount</label>
            <input
              type="number"
              step="0.01"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="Enter amount"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Transfer Method</label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {methods.map((m) => (
                <option key={m} value={m}>
                  {m.replace('_', ' ').replace(/\b\w/g, (l) => l.toUpperCase())}
                </option>
              ))}
            </select>
          </div>

          {method === 'card' && cards.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Card</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={selectedCardId || ''}
                onChange={(e) => setSelectedCardId(e.target.value ? parseInt(e.target.value) : null)}
              >
                <option value="">Choose a card...</option>
                {cards
                  .filter((c) => c.status === 'active')
                  .map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.card_type.toUpperCase()} •••• {card.last_four} - {card.currency}
                    </option>
                  ))}
              </select>
            </div>
          )}

          {method === 'card' && (
            <div className="flex items-center">
              <input
                type="checkbox"
                id="useCloudGateway"
                checked={useCloudGateway}
                onChange={(e) => setUseCloudGateway(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="useCloudGateway" className="text-sm text-gray-700">
                Use Cloud Payment Gateway
              </label>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Name (Optional)</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={recipientName}
              onChange={(e) => setRecipientName(e.target.value)}
              placeholder="Recipient full name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Account (Optional)</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={recipientAccount}
              onChange={(e) => setRecipientAccount(e.target.value)}
              placeholder="Account number or wallet address"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Recipient Country (Optional)</label>
            <input
              type="text"
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={recipientCountry}
              onChange={(e) => setRecipientCountry(e.target.value)}
              placeholder="Country code or name"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleCalculate}
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white px-6 py-2 rounded-md"
            >
              Calculate
            </button>
            <button
              type="submit"
              className="flex-1 bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
              disabled={saving || !calculation}
            >
              {saving ? 'Processing...' : 'Send Remittance'}
            </button>
          </div>
        </form>

        {calculation && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="text-xl font-semibold mb-4">Calculation Summary</h2>
            <div className="space-y-3">
              <div className="flex justify-between">
                <span className="text-gray-600">Amount:</span>
                <span className="font-semibold">
                  {calculation.amount.toFixed(2)} {calculation.from_currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Exchange Rate:</span>
                <span className="font-semibold">{calculation.exchange_rate.toFixed(6)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Fee:</span>
                <span className="font-semibold text-red-600">
                  {calculation.fee.toFixed(2)} {calculation.from_currency}
                </span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-gray-600">Total to Pay:</span>
                <span className="font-semibold text-lg">
                  {calculation.total_amount.toFixed(2)} {calculation.from_currency}
                </span>
              </div>
              <div className="flex justify-between border-t pt-2">
                <span className="text-gray-600">Recipient Receives:</span>
                <span className="font-semibold text-lg text-green-600">
                  {calculation.recipient_amount.toFixed(2)} {calculation.to_currency}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">Remittance History</h2>
        {remittances.length === 0 ? (
          <p className="text-gray-600">No remittances yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">From → To</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Fee</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Recipient Amount</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Method</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {remittances.map((remittance) => (
                  <tr key={remittance.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(remittance.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                      {remittance.from_currency} → {remittance.to_currency}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      {remittance.amount.toFixed(2)} {remittance.from_currency}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-red-600">
                      {remittance.fee.toFixed(2)} {remittance.from_currency}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-green-600 font-semibold">
                      {remittance.recipient_amount.toFixed(2)} {remittance.to_currency}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {remittance.method.replace('_', ' ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                          remittance.status
                        )}`}
                      >
                        {remittance.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default Remittances;

