import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface Card {
  id: number;
  card_type: string;
  last_four: string;
  expiry_month: number;
  expiry_year: number;
  cardholder_name: string;
  currency: string;
  balance: number;
  limit_amount: number;
  status: string;
  is_default: boolean;
  banking_system_name?: string;
  banking_system_code?: string;
}

interface BankingSystem {
  id: number;
  name: string;
  code: string;
  country: string;
  currency: string;
  is_active: boolean;
}

const Cards: React.FC = () => {
  const [cards, setCards] = useState<Card[]>([]);
  const [bankingSystems, setBankingSystems] = useState<BankingSystem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);

  // Form state
  const [cardType, setCardType] = useState('debit');
  const [cardNumber, setCardNumber] = useState('');
  const [expiryMonth, setExpiryMonth] = useState('');
  const [expiryYear, setExpiryYear] = useState('');
  const [cardholderName, setCardholderName] = useState('');
  const [cvv, setCvv] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [bankingSystemId, setBankingSystemId] = useState<number | null>(null);
  const [isDefault, setIsDefault] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [cardsRes, systemsRes] = await Promise.all([
        api.get('/cards'),
        api.get('/banking/systems'),
      ]);
      setCards(cardsRes.data.cards || []);
      setBankingSystems(systemsRes.data.systems || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      const res = await api.post('/cards', {
        card_type: cardType,
        card_number: cardNumber.replace(/\s/g, ''),
        expiry_month: parseInt(expiryMonth),
        expiry_year: parseInt(expiryYear),
        cardholder_name: cardholderName,
        cvv,
        currency,
        banking_system_id: bankingSystemId,
        is_default: isDefault,
      });

      setCards([res.data.card, ...cards]);
      setCardNumber('');
      setExpiryMonth('');
      setExpiryYear('');
      setCardholderName('');
      setCvv('');
      setShowAddForm(false);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to add card');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this card?')) {
      return;
    }

    try {
      await api.delete(`/cards/${id}`);
      setCards(cards.filter((c) => c.id !== id));
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to delete card');
    }
  };

  const handleSetDefault = async (id: number) => {
    try {
      await api.put(`/cards/${id}`, { is_default: true });
      setCards(
        cards.map((c) => ({
          ...c,
          is_default: c.id === id,
        }))
      );
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to set default card');
    }
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];
    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const getCardTypeIcon = (type: string) => {
    switch (type) {
      case 'credit':
        return '💳';
      case 'debit':
        return '💵';
      case 'virtual':
        return '🌐';
      case 'prepaid':
        return '💰';
      default:
        return '💳';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-green-100 text-green-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      case 'blocked':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading cards...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Cards / Карты</h1>
          <p className="text-gray-600 mt-1">Manage your payment cards and banking systems</p>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
        >
          {showAddForm ? 'Cancel' : '+ Add Card'}
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {showAddForm && (
        <div className="bg-white p-6 rounded-lg shadow mb-6">
          <h2 className="text-xl font-semibold mb-4">Add New Card</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Card Type</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={cardType}
                  onChange={(e) => setCardType(e.target.value)}
                  required
                >
                  <option value="debit">Debit Card</option>
                  <option value="credit">Credit Card</option>
                  <option value="virtual">Virtual Card</option>
                  <option value="prepaid">Prepaid Card</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  required
                >
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                  <option value="GBP">GBP</option>
                  <option value="RUB">RUB</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Card Number</label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="1234 5678 9012 3456"
                  maxLength={19}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cardholder Name</label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={cardholderName}
                  onChange={(e) => setCardholderName(e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Month</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={expiryMonth}
                  onChange={(e) => setExpiryMonth(e.target.value)}
                  required
                >
                  <option value="">Select Month</option>
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                    <option key={month} value={month}>
                      {String(month).padStart(2, '0')}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Year</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={expiryYear}
                  onChange={(e) => setExpiryYear(e.target.value)}
                  required
                >
                  <option value="">Select Year</option>
                  {Array.from({ length: 20 }, (_, i) => new Date().getFullYear() + i).map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">CVV (Optional)</label>
                <input
                  type="text"
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={cvv}
                  onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="123"
                  maxLength={4}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Banking System (Optional)</label>
                <select
                  className="w-full border border-gray-300 rounded-md px-3 py-2"
                  value={bankingSystemId || ''}
                  onChange={(e) => setBankingSystemId(e.target.value ? parseInt(e.target.value) : null)}
                >
                  <option value="">None</option>
                  {bankingSystems
                    .filter((s) => s.is_active)
                    .map((system) => (
                      <option key={system.id} value={system.id}>
                        {system.name} ({system.code})
                      </option>
                    ))}
                </select>
              </div>
            </div>

            <div className="flex items-center">
              <input
                type="checkbox"
                id="isDefault"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="mr-2"
              />
              <label htmlFor="isDefault" className="text-sm text-gray-700">
                Set as default card
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
                disabled={saving}
              >
                {saving ? 'Adding...' : 'Add Card'}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-700 px-6 py-2 rounded-md"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {cards.map((card) => (
          <div
            key={card.id}
            className={`bg-white p-6 rounded-lg shadow ${
              card.is_default ? 'ring-2 ring-primary-500' : ''
            }`}
          >
            <div className="flex justify-between items-start mb-4">
              <div className="text-3xl">{getCardTypeIcon(card.card_type)}</div>
              {card.is_default && (
                <span className="bg-primary-100 text-primary-800 text-xs px-2 py-1 rounded">
                  Default
                </span>
              )}
            </div>

            <div className="mb-4">
              <div className="text-2xl font-mono font-semibold mb-2">
                •••• •••• •••• {card.last_four}
              </div>
              <div className="text-sm text-gray-600">
                {card.cardholder_name}
              </div>
              <div className="text-sm text-gray-500">
                Expires: {String(card.expiry_month).padStart(2, '0')}/{card.expiry_year}
              </div>
            </div>

            <div className="space-y-2 mb-4">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Type:</span>
                <span className="font-semibold capitalize">{card.card_type}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Currency:</span>
                <span className="font-semibold">{card.currency}</span>
              </div>
              {card.balance !== null && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Balance:</span>
                  <span className="font-semibold">
                    {card.balance.toFixed(2)} {card.currency}
                  </span>
                </div>
              )}
              {card.limit_amount && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Limit:</span>
                  <span className="font-semibold">
                    {card.limit_amount.toFixed(2)} {card.currency}
                  </span>
                </div>
              )}
              {card.banking_system_name && (
                <div className="flex justify-between text-sm">
                  <span className="text-gray-600">Bank:</span>
                  <span className="font-semibold">{card.banking_system_name}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">Status:</span>
                <span
                  className={`px-2 py-1 rounded text-xs ${getStatusColor(card.status)}`}
                >
                  {card.status}
                </span>
              </div>
            </div>

            <div className="flex gap-2">
              {!card.is_default && (
                <button
                  onClick={() => handleSetDefault(card.id)}
                  className="flex-1 bg-blue-100 hover:bg-blue-200 text-blue-700 px-3 py-2 rounded text-sm"
                >
                  Set Default
                </button>
              )}
              <button
                onClick={() => handleDelete(card.id)}
                className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 px-3 py-2 rounded text-sm"
              >
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {cards.length === 0 && !showAddForm && (
        <div className="bg-white p-12 rounded-lg shadow text-center">
          <div className="text-6xl mb-4">💳</div>
          <h3 className="text-xl font-semibold mb-2">No cards added yet</h3>
          <p className="text-gray-600 mb-4">Add your first card to start making payments</p>
          <button
            onClick={() => setShowAddForm(true)}
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
          >
            Add Your First Card
          </button>
        </div>
      )}
    </div>
  );
};

export default Cards;




