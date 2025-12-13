import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

interface Challenge {
  id: number;
  name: string;
  description: string;
  initial_balance: string;
  target_profit: string;
  max_drawdown: string;
  duration_days: number;
  status: string;
  created_by_name: string;
}

const ChallengeDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchChallenge();
  }, [id]);

  const fetchChallenge = async () => {
    try {
      const response = await api.get(`/challenges/${id}`);
      setChallenge(response.data.challenge);
    } catch (error) {
      console.error('Error fetching challenge:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async () => {
    try {
      await api.post(`/challenges/${id}/join`);
      alert('Successfully joined challenge!');
      navigate('/dashboard');
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to join challenge');
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  if (!challenge) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <p className="text-red-600">Challenge not found</p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link to="/challenges" className="text-primary-600 hover:text-primary-700 mb-4 inline-block">
        ← Back to Challenges
      </Link>

      <div className="bg-white rounded-lg shadow-md p-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-4">{challenge.name}</h1>
        <p className="text-gray-600 mb-6">{challenge.description || 'No description provided'}</p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Initial Balance</div>
            <div className="text-2xl font-bold text-gray-900">
              ${parseFloat(challenge.initial_balance).toLocaleString()}
            </div>
          </div>
          <div className="bg-green-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Target Profit</div>
            <div className="text-2xl font-bold text-green-600">+{challenge.target_profit}%</div>
          </div>
          <div className="bg-red-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Max Drawdown</div>
            <div className="text-2xl font-bold text-red-600">{challenge.max_drawdown}%</div>
          </div>
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="text-sm text-gray-600">Duration</div>
            <div className="text-2xl font-bold text-blue-600">{challenge.duration_days} days</div>
          </div>
        </div>

        <div className="border-t pt-6">
          <h2 className="text-xl font-semibold mb-4">Challenge Rules</h2>
          <ul className="list-disc list-inside space-y-2 text-gray-700">
            <li>Start with ${parseFloat(challenge.initial_balance).toLocaleString()} in your account</li>
            <li>Reach a profit target of {challenge.target_profit}% to pass</li>
            <li>Do not exceed a maximum drawdown of {challenge.max_drawdown}%</li>
            <li>Complete the challenge within {challenge.duration_days} days</li>
            <li>If you pass, you may qualify for a funded account</li>
          </ul>
        </div>

        <div className="mt-8">
          <button
            onClick={handleJoin}
            className="w-full bg-primary-600 hover:bg-primary-700 text-white px-6 py-3 rounded-md text-lg font-medium"
          >
            Join Challenge
          </button>
        </div>
      </div>
    </div>
  );
};

export default ChallengeDetail;
