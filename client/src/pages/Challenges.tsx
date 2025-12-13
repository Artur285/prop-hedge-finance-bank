import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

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

const Challenges: React.FC = () => {
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    fetchChallenges();
  }, []);

  const fetchChallenges = async () => {
    try {
      const response = await api.get('/challenges');
      setChallenges(response.data.challenges);
    } catch (error) {
      console.error('Error fetching challenges:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (challengeId: number) => {
    try {
      await api.post(`/challenges/${challengeId}/join`);
      alert('Successfully joined challenge!');
      fetchChallenges();
    } catch (error: any) {
      alert(error.response?.data?.error || 'Failed to join challenge');
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading...</div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Available Challenges</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {challenges.map((challenge) => (
          <div
            key={challenge.id}
            className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow"
          >
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{challenge.name}</h3>
            <p className="text-gray-600 mb-4">{challenge.description || 'No description'}</p>

            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Initial Balance:</span>
                <span className="font-semibold">${parseFloat(challenge.initial_balance).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Target Profit:</span>
                <span className="font-semibold text-green-600">+{challenge.target_profit}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Max Drawdown:</span>
                <span className="font-semibold text-red-600">{challenge.max_drawdown}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Duration:</span>
                <span className="font-semibold">{challenge.duration_days} days</span>
              </div>
            </div>

            <div className="flex gap-2">
              <Link
                to={`/challenges/${challenge.id}`}
                className="flex-1 text-center bg-gray-200 hover:bg-gray-300 text-gray-800 px-4 py-2 rounded-md"
              >
                View Details
              </Link>
              <button
                onClick={() => handleJoin(challenge.id)}
                className="flex-1 bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-md"
              >
                Join
              </button>
            </div>
          </div>
        ))}
      </div>

      {challenges.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No challenges available at the moment.</p>
        </div>
      )}
    </div>
  );
};

export default Challenges;
