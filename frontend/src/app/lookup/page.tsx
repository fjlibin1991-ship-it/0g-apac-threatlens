'use client';

import { useState, useEffect } from 'react';
import { validateIOC, getTypeName, getTypeIcon, type IOCType } from '@/lib/format';

interface LookupResult {
  id: string;
  type: IOCType;
  value: string;
  confidenceScore: number;
  status: string;
  submitter: string;
  timestamp: number;
  flags: number;
  threatCategory: string;
  tags: string[];
}

// Mock lookup results
const mockResults: Record<string, LookupResult> = {
  '185.220.101.47': {
    id: '0x7f8a3b2c1d4e5f6a7b8c9d0e',
    type: 0,
    value: '185.220.101.47',
    confidenceScore: 94,
    status: 'validated',
    submitter: '0x1234...abcd',
    timestamp: Date.now() - 3600000,
    flags: 2,
    threatCategory: 'C2 Server',
    tags: ['tor-exit-node', 'known-malware']
  },
  'malware-payload.xyz': {
    id: '0x3b2c1d4e5f6a7b8c9d0e1f2a',
    type: 1,
    value: 'malware-payload.xyz',
    confidenceScore: 87,
    status: 'flagged',
    submitter: '0xabcd...1234',
    timestamp: Date.now() - 7200000,
    flags: 15,
    threatCategory: 'Malware Distribution',
    tags: ['phishing', 'new-domain']
  }
};

export default function LookupPage() {
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<LookupResult | null>(null);
  const [error, setError] = useState('');
  const [searchHistory, setSearchHistory] = useState<string[]>([]);

  useEffect(() => {
    // Load search history from localStorage
    const history = localStorage.getItem('threatlens_history');
    if (history) {
      setSearchHistory(JSON.parse(history));
    }
  }, []);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    setError('');
    setIsLoading(true);
    setResult(null);

    try {
      // Validate the IOC format
      const validation = validateIOC(query.trim());
      if (!validation.valid) {
        setError('Invalid IOC format. Please enter a valid IP, domain, hash, URL, or email.');
        setIsLoading(false);
        return;
      }

      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1500));

      // Check mock data first
      const mockResult = mockResults[query.trim()];
      if (mockResult) {
        setResult(mockResult);
        updateHistory(query.trim());
        setIsLoading(false);
        return;
      }

      // Generate random result for demo
      const randomResult: LookupResult = {
        id: '0x' + Array.from({ length: 24 }, () => 
          Math.floor(Math.random() * 16).toString(16)
        ).join(''),
        type: validation.type!,
        value: validation.normalized,
        confidenceScore: Math.floor(Math.random() * 40) + 60,
        status: Math.random() > 0.3 ? 'validated' : 'pending',
        submitter: '0x' + Array.from({ length: 8 }, () => 
          Math.floor(Math.random() * 16).toString(16)
        ).join('') + '...' + Array.from({ length: 4 }, () => 
          Math.floor(Math.random() * 16).toString(16)
        ).join(''),
        timestamp: Date.now() - Math.floor(Math.random() * 86400000),
        flags: Math.floor(Math.random() * 10),
        threatCategory: ['C2 Server', 'Malware Distribution', 'Phishing', 'Botnet', 'Spyware'][Math.floor(Math.random() * 5)],
        tags: []
      };

      setResult(randomResult);
      updateHistory(query.trim());
    } catch (err) {
      setError('Lookup failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const updateHistory = (term: string) => {
    const newHistory = [term, ...searchHistory.filter(h => h !== term)].slice(0, 10);
    setSearchHistory(newHistory);
    localStorage.setItem('threatlens_history', JSON.stringify(newHistory));
  };

  const clearHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem('threatlens_history');
  };

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'text-green-400';
    if (score >= 60) return 'text-yellow-400';
    if (score >= 40) return 'text-orange-400';
    return 'text-red-400';
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, string> = {
      validated: 'badge-validated',
      flagged: 'badge-flagged',
      pending: 'badge-pending',
      disputed: 'badge-disputed',
    };
    return badges[status] || 'badge-pending';
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Threat Lookup</h1>
          <p className="text-gray-400">
            Query the 0G Storage KV for fast IOC reputation checks
          </p>
        </div>

        {/* Search Form */}
        <form onSubmit={handleLookup} className="mb-8">
          <div className="flex gap-2">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Enter IP, domain, hash, URL, or email..."
              className="flex-1 text-lg"
              autoFocus
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className={`px-8 py-3 rounded-lg font-medium transition ${
                isLoading || !query.trim()
                  ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                  : 'bg-cyan-600 hover:bg-cyan-500 text-white'
              }`}
            >
              {isLoading ? 'Searching...' : 'Lookup'}
            </button>
          </div>
        </form>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/30 border border-red-700 rounded-lg">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="card text-center py-12">
            <div className="animate-spin text-4xl mb-4">🔍</div>
            <p className="text-gray-400">Querying 0G Storage KV...</p>
          </div>
        )}

        {/* Results */}
        {result && !isLoading && (
          <div className="space-y-6">
            {/* Main Result Card */}
            <div className="card">
              <div className="flex items-start justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="text-3xl">{getTypeIcon(result.type)}</div>
                  <div>
                    <h2 className="text-xl font-mono font-bold">{result.value}</h2>
                    <p className="text-sm text-gray-400">
                      {getTypeName(result.type)} • {result.id.slice(0, 10)}...{result.id.slice(-8)}
                    </p>
                  </div>
                </div>
                <span className={`badge ${getStatusBadge(result.status)}`}>
                  {result.status}
                </span>
              </div>

              {/* Confidence Score */}
              <div className="mb-6">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-gray-400">Confidence Score</span>
                  <span className={`font-bold ${getConfidenceColor(result.confidenceScore)}`}>
                    {result.confidenceScore}%
                  </span>
                </div>
                <div className="h-4 bg-gray-800 rounded-full overflow-hidden">
                  <div 
                    className={`h-full rounded-full transition-all duration-500 ${
                      result.confidenceScore >= 80 ? 'bg-green-500' :
                      result.confidenceScore >= 60 ? 'bg-yellow-500' :
                      result.confidenceScore >= 40 ? 'bg-orange-500' : 'bg-red-500'
                    }`}
                    style={{ width: `${result.confidenceScore}%` }}
                  ></div>
                </div>
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">Threat Category</div>
                  <div className="font-medium">{result.threatCategory}</div>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">Submitter</div>
                  <div className="font-mono text-sm">{result.submitter}</div>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">Submitted</div>
                  <div className="text-sm">{new Date(result.timestamp).toLocaleDateString()}</div>
                </div>
                <div className="p-3 bg-gray-800/50 rounded-lg">
                  <div className="text-xs text-gray-500 mb-1">Flags</div>
                  <div className="text-red-400">{result.flags} warnings</div>
                </div>
              </div>

              {/* Tags */}
              {result.tags.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {result.tags.map((tag, i) => (
                    <span key={i} className="px-3 py-1 bg-gray-800 rounded-full text-sm">
                      {tag}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-4">
              <button className="btn-secondary flex-1">
                View Audit Trail
              </button>
              <button className="btn-primary flex-1">
                Report Issue
              </button>
            </div>
          </div>
        )}

        {/* Search History */}
        {!result && !isLoading && searchHistory.length > 0 && (
          <div className="card">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Recent Searches</h3>
              <button 
                onClick={clearHistory}
                className="text-sm text-gray-500 hover:text-gray-300"
              >
                Clear
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {searchHistory.map((term, i) => (
                <button
                  key={i}
                  onClick={() => setQuery(term)}
                  className="px-3 py-1 bg-gray-800 hover:bg-gray-700 rounded-full text-sm transition"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Quick Stats */}
        {!result && !isLoading && (
          <div className="grid grid-cols-3 gap-4 mt-8">
            <div className="text-center p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-cyan-400">12.8K</div>
              <div className="text-xs text-gray-500">Total IOCs</div>
            </div>
            <div className="text-center p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-green-400">64%</div>
              <div className="text-xs text-gray-500">Validated</div>
            </div>
            <div className="text-center p-4 bg-gray-900/50 rounded-lg">
              <div className="text-2xl font-bold text-purple-400">342</div>
              <div className="text-xs text-gray-500">Contributors</div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
