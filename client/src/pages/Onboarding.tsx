import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface OnboardingProfile {
  full_name: string;
  country: string;
  phone: string;
  experience_level: string;
  objectives: string;
  risk_acceptance: boolean;
  status: string;
}

const Onboarding: React.FC = () => {
  const [profile, setProfile] = useState<OnboardingProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/onboarding');
      setProfile(res.data.profile);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load onboarding');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/onboarding', profile);
      setProfile(res.data.profile);
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to save onboarding');
    } finally {
      setSaving(false);
    }
  };

  if (loading || !profile) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading onboarding...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">Onboarding</h1>
      <p className="text-gray-600 mb-6">Tell us about yourself to tailor your experience.</p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <form className="space-y-4" onSubmit={handleSubmit}>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
          <input
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            value={profile.full_name}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            required
          />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={profile.country}
              onChange={(e) => setProfile({ ...profile, country: e.target.value })}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Phone</label>
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Experience level</label>
          <select
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            value={profile.experience_level}
            onChange={(e) => setProfile({ ...profile, experience_level: e.target.value })}
            required
          >
            <option value="">Select</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Objectives</label>
          <textarea
            className="w-full border border-gray-300 rounded-md px-3 py-2"
            rows={3}
            value={profile.objectives}
            onChange={(e) => setProfile({ ...profile, objectives: e.target.value })}
            required
          />
        </div>
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={profile.risk_acceptance}
            onChange={(e) => setProfile({ ...profile, risk_acceptance: e.target.checked })}
          />
          <span className="text-sm text-gray-700">I understand and accept trading risks.</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            type="submit"
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
            disabled={saving}
          >
            {saving ? 'Saving...' : 'Save onboarding'}
          </button>
          <span className="text-sm text-gray-600">Status: {profile.status}</span>
        </div>
      </form>
    </div>
  );
};

export default Onboarding;
