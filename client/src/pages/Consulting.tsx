import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface ConsultingService {
  id: number;
  tier: number;
  name: string;
  description: string;
  price: number;
  currency: string;
  duration_hours: number;
  features: any;
}

interface Booking {
  id: number;
  consulting_service_id: number;
  scheduled_at: string;
  status: string;
  notes: string;
  service_name: string;
  tier: number;
  price: number;
  currency: string;
  duration_hours: number;
}

const Consulting: React.FC = () => {
  const [services, setServices] = useState<ConsultingService[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [selectedTier, setSelectedTier] = useState<number | null>(null);

  // Booking form state
  const [selectedService, setSelectedService] = useState<number | null>(null);
  const [scheduledAt, setScheduledAt] = useState('');
  const [notes, setNotes] = useState('');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [servicesRes, bookingsRes] = await Promise.all([
        api.get('/consulting/services'),
        api.get('/consulting/bookings'),
      ]);
      setServices(servicesRes.data.services || []);
      setBookings(bookingsRes.data.bookings || []);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService || !scheduledAt) {
      setError('Please select a service and schedule time');
      return;
    }

    setSaving(true);
    setError('');
    try {
      const res = await api.post('/consulting/book', {
        consulting_service_id: selectedService,
        scheduled_at: scheduledAt,
        notes: notes || undefined,
      });
      setBookings([res.data.booking, ...bookings]);
      setSelectedService(null);
      setScheduledAt('');
      setNotes('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to book consulting');
    } finally {
      setSaving(false);
    }
  };

  const filteredServices = selectedTier
    ? services.filter((s) => s.tier === selectedTier)
    : services;

  const tier9Services = services.filter((s) => s.tier === 9);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading consulting services...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Consulting Services</h1>
      <p className="text-gray-600 mb-6">Professional consulting services for your trading and finance needs.</p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {/* Tier 9 Highlight */}
      {tier9Services.length > 0 && (
        <div className="bg-gradient-to-r from-purple-500 to-indigo-600 text-white p-6 rounded-lg shadow-lg mb-6">
          <h2 className="text-2xl font-bold mb-2">Tier 9 Consulting - Premium</h2>
          <p className="mb-4">Exclusive premium consulting services with expert advisors.</p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tier9Services.map((service) => (
              <div key={service.id} className="bg-white bg-opacity-20 p-4 rounded-lg">
                <h3 className="font-semibold text-lg mb-2">{service.name}</h3>
                <p className="text-sm mb-2">{service.description}</p>
                <div className="flex justify-between items-center">
                  <span className="text-2xl font-bold">
                    {service.price.toFixed(2)} {service.currency}
                  </span>
                  {service.duration_hours && (
                    <span className="text-sm">{service.duration_hours} hours</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter by Tier */}
      <div className="mb-6">
        <label className="block text-sm font-medium text-gray-700 mb-2">Filter by Tier:</label>
        <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedTier(null)}
            className={`px-4 py-2 rounded-md ${
              selectedTier === null
                ? 'bg-primary-600 text-white'
                : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
            }`}
          >
            All Tiers
          </button>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((tier) => (
            <button
              key={tier}
              onClick={() => setSelectedTier(tier)}
              className={`px-4 py-2 rounded-md ${
                selectedTier === tier
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Tier {tier}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Services List */}
        <div className="lg:col-span-2">
          <h2 className="text-xl font-semibold mb-4">Available Services</h2>
          <div className="space-y-4">
            {filteredServices.length === 0 ? (
              <p className="text-gray-600">No services available for this tier.</p>
            ) : (
              filteredServices.map((service) => (
                <div key={service.id} className="bg-white p-6 rounded-lg shadow">
                  <div className="flex justify-between items-start mb-2">
                    <div>
                      <h3 className="text-lg font-semibold">{service.name}</h3>
                      <span className="text-sm text-gray-500">Tier {service.tier}</span>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold text-primary-600">
                        {service.price.toFixed(2)} {service.currency}
                      </div>
                      {service.duration_hours && (
                        <div className="text-sm text-gray-500">{service.duration_hours} hours</div>
                      )}
                    </div>
                  </div>
                  <p className="text-gray-600 mb-4">{service.description}</p>
                  {service.features && (
                    <div className="mb-4">
                      <h4 className="text-sm font-semibold mb-2">Features:</h4>
                      <ul className="list-disc list-inside text-sm text-gray-600">
                        {Array.isArray(service.features) ? (
                          service.features.map((feature: string, idx: number) => (
                            <li key={idx}>{feature}</li>
                          ))
                        ) : (
                          <li>{JSON.stringify(service.features)}</li>
                        )}
                      </ul>
                    </div>
                  )}
                  <button
                    onClick={() => setSelectedService(service.id)}
                    className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md text-sm"
                  >
                    Book This Service
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Booking Form */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Book Consulting</h2>
          <form onSubmit={handleBook} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Select Service</label>
              <select
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={selectedService || ''}
                onChange={(e) => setSelectedService(parseInt(e.target.value))}
                required
              >
                <option value="">Choose a service...</option>
                {services.map((service) => (
                  <option key={service.id} value={service.id}>
                    Tier {service.tier}: {service.name} - {service.price} {service.currency}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Schedule Date & Time</label>
              <input
                type="datetime-local"
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes (Optional)</label>
              <textarea
                className="w-full border border-gray-300 rounded-md px-3 py-2"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Any specific topics or questions..."
              />
            </div>

            <button
              type="submit"
              className="w-full bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
              disabled={saving}
            >
              {saving ? 'Booking...' : 'Book Consultation'}
            </button>
          </form>
        </div>
      </div>

      {/* Bookings History */}
      <div className="bg-white p-6 rounded-lg shadow">
        <h2 className="text-xl font-semibold mb-4">My Bookings</h2>
        {bookings.length === 0 ? (
          <p className="text-gray-600">No bookings yet.</p>
        ) : (
          <div className="space-y-3">
            {bookings.map((booking) => (
              <div key={booking.id} className="border border-gray-200 rounded-md p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="font-semibold">{booking.service_name}</h3>
                    <span className="text-sm text-gray-500">Tier {booking.tier}</span>
                  </div>
                  <span
                    className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(
                      booking.status
                    )}`}
                  >
                    {booking.status}
                  </span>
                </div>
                <div className="text-sm text-gray-600 mb-2">
                  <div>
                    Scheduled: {new Date(booking.scheduled_at).toLocaleString()}
                  </div>
                  <div>
                    Price: {booking.price.toFixed(2)} {booking.currency}
                    {booking.duration_hours && ` · ${booking.duration_hours} hours`}
                  </div>
                  {booking.notes && <div className="mt-2">Notes: {booking.notes}</div>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Consulting;




