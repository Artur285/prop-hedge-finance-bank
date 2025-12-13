import React, { useEffect, useState } from 'react';
import api from '../services/api';

interface KycSubmission {
  id: number;
  document_type: string;
  document_number: string;
  country: string;
  status: string;
  rejection_reason?: string | null;
  submitted_at: string;
  reviewed_at?: string | null;
}

const Kyc: React.FC = () => {
  const [submission, setSubmission] = useState<KycSubmission | null>(null);
  const [documentType, setDocumentType] = useState('passport');
  const [documentNumber, setDocumentNumber] = useState('');
  const [country, setCountry] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchSubmission();
  }, []);

  const fetchSubmission = async () => {
    try {
      const res = await api.get('/kyc');
      setSubmission(res.data.submission);
      if (res.data.submission) {
        setCountry(res.data.submission.country || '');
      }
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to load KYC');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await api.post('/kyc/submit', {
        document_type: documentType,
        document_number: documentNumber,
        country,
      });
      setSubmission(res.data.submission);
      setDocumentNumber('');
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to submit KYC');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="animate-pulse">Loading KYC...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-6">KYC</h1>
      <p className="text-gray-600 mb-6">Submit your identity details for verification.</p>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <form className="space-y-4" onSubmit={handleSubmit}>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Document type</label>
            <select
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={documentType}
              onChange={(e) => setDocumentType(e.target.value)}
            >
              <option value="passport">Passport</option>
              <option value="id_card">ID Card</option>
              <option value="driver_license">Driver License</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Document number</label>
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={documentNumber}
              onChange={(e) => setDocumentNumber(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Country</label>
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              required
            />
          </div>
          <button
            type="submit"
            className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-md"
            disabled={saving}
          >
            {saving ? 'Submitting...' : 'Submit KYC'}
          </button>
        </form>

        <div className="bg-white shadow rounded-lg p-4">
          <h2 className="text-xl font-semibold mb-3">Current status</h2>
          {submission ? (
            <div className="space-y-2 text-sm text-gray-700">
              <div><strong>Status:</strong> {submission.status}</div>
              <div><strong>Document:</strong> {submission.document_type}</div>
              <div><strong>Country:</strong> {submission.country}</div>
              <div><strong>Submitted:</strong> {new Date(submission.submitted_at).toLocaleString()}</div>
              {submission.reviewed_at && (
                <div><strong>Reviewed:</strong> {new Date(submission.reviewed_at).toLocaleString()}</div>
              )}
              {submission.rejection_reason && (
                <div className="text-red-600"><strong>Reason:</strong> {submission.rejection_reason}</div>
              )}
            </div>
          ) : (
            <p className="text-gray-600">No submissions yet.</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default Kyc;
