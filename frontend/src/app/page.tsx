'use client';

import { useState, useEffect } from 'react';

// Mock data for stats
const mockStats = {
  totalIOCs: 12847,
  validatedIOCs: 8234,
  activeContributors: 342,
  threatsBlocked: 1562,
};

// Mock recent submissions
const mockRecentSubmissions = [
  { id: '0x7f8a...', type: 'IP', value: '185.220.101.47', confidence: 94, status: 'validated', time: '2m ago' },
  { id: '0x3b2c...', type: 'Domain', value: 'malware-payload.xyz', confidence: 87, status: 'flagged', time: '5m ago' },
  { id: '0x9d4e...', type: 'Hash', value: 'a1b2c3d4e5f6...', confidence: 99, status: 'validated', time: '12m ago' },
  { id: '0x2f1a...', type: 'URL', value: 'http://evil.com/payload.exe', confidence: 91, status: 'pending', time: '18m ago' },
  { id: '0x8c5d...', type: 'Domain', value: 'phishing-login.tk', confidence: 76, status: 'validated', time: '23m ago' },
];

export default function HomePage() {
  const [stats, setStats] = useState(mockStats);
  const [recentSubmissions, setRecentSubmissions] = useState(mockRecentSubmissions);
  const [isConnected, setIsConnected] = useState(false);

  const getConfidenceColor = (score: number) => {
    if (score >= 80) return 'bg-green-500';
    if (score >= 60) return 'bg-yellow-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-red-500';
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
      {/* Hero Section */}
      <section className="text-center py-16">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-cyan-900/30 border border-cyan-700 rounded-full text-cyan-400 text-sm mb-8">
          <span className="w-2 h-2 bg-cyan-400 rounded-full animate-pulse"></span>
          Live Network - 0G Storage Integration Active
        </div>
        
        <h1 className="text-5xl md:text-6xl font-bold mb-6">
          <span className="bg-gradient-to-r from-cyan-400 to-blue-500 bg-clip-text text-transparent">
            Decentralized AI
          </span>
          <br />
          <span className="text-white">Threat Intelligence</span>
        </h1>
        
        <p className="text-xl text-gray-400 max-w-2xl mx-auto mb-10">
          Submit, validate, and query Indicators of Compromise (IOCs) with 
          AI-powered threat analysis on the 0G Network. Trustless. Transparent. Fast.
        </p>
        
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
          <a href="/submit" className="btn-primary flex items-center gap-2">
            <span>🚀</span> Submit IOC
          </a>
          <a href="/lookup" className="btn-secondary flex items-center gap-2">
            <span>🔍</span> Lookup Threat
          </a>
        </div>
      </section>

      {/* Stats Grid */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-12">
        <div className="card text-center">
          <div className="text-4xl font-bold text-cyan-400 mb-2">
            {stats.totalIOCs.toLocaleString()}
          </div>
          <div className="text-gray-400 text-sm">Total IOCs</div>
        </div>
        <div className="card text-center">
          <div className="text-4xl font-bold text-green-400 mb-2">
            {stats.validatedIOCs.toLocaleString()}
          </div>
          <div className="text-gray-400 text-sm">Validated</div>
        </div>
        <div className="card text-center">
          <div className="text-4xl font-bold text-purple-400 mb-2">
            {stats.activeContributors}
          </div>
          <div className="text-gray-400 text-sm">Contributors</div>
        </div>
        <div className="card text-center">
          <div className="text-4xl font-bold text-red-400 mb-2">
            {stats.threatsBlocked.toLocaleString()}
          </div>
          <div className="text-gray-400 text-sm">Threats Blocked</div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mb-16">
        <h2 className="text-2xl font-bold text-center mb-8">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-6">
          <div className="card">
            <div className="w-12 h-12 rounded-lg bg-cyan-900/50 flex items-center justify-center mb-4">
              <span className="text-2xl">📝</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">1. Submit IOC</h3>
            <p className="text-gray-400 text-sm">
              Security researchers submit IPs, domains, file hashes, URLs, or emails 
              as Indicators of Compromise with supporting metadata.
            </p>
          </div>
          <div className="card">
            <div className="w-12 h-12 rounded-lg bg-purple-900/50 flex items-center justify-center mb-4">
              <span className="text-2xl">🤖</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">2. AI Validation</h3>
            <p className="text-gray-400 text-sm">
              Our AI agent on 0G Compute Network analyzes the IOC against multiple 
              threat intelligence sources and assigns a confidence score (0-100).
            </p>
          </div>
          <div className="card">
            <div className="w-12 h-12 rounded-lg bg-green-900/50 flex items-center justify-center mb-4">
              <span className="text-2xl">🔗</span>
            </div>
            <h3 className="text-lg font-semibold mb-2">3. Immutable Registry</h3>
            <p className="text-gray-400 text-sm">
              Validated IOCs are stored on 0G Storage KV for fast queries and 
              logged on 0G Storage Log for complete auditability.
            </p>
          </div>
        </div>
      </section>

      {/* Recent Submissions */}
      <section className="mb-16">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold">Recent Submissions</h2>
          <a href="/lookup" className="text-cyan-400 hover:text-cyan-300 text-sm">
            View All →
          </a>
        </div>
        
        <div className="card overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-800 text-left text-sm text-gray-400">
                <th className="pb-3 pl-4">ID</th>
                <th className="pb-3">Type</th>
                <th className="pb-3">Value</th>
                <th className="pb-3">Confidence</th>
                <th className="pb-3">Status</th>
                <th className="pb-3 pr-4">Time</th>
              </tr>
            </thead>
            <tbody>
              {recentSubmissions.map((ioc) => (
                <tr key={ioc.id} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                  <td className="py-3 pl-4 font-mono text-sm text-gray-400">{ioc.id}</td>
                  <td className="py-3">
                    <span className="px-2 py-1 bg-gray-800 rounded text-xs">
                      {ioc.type}
                    </span>
                  </td>
                  <td className="py-3 font-mono text-sm max-w-xs truncate">{ioc.value}</td>
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <div className="w-16 confidence-bar">
                        <div 
                          className={`confidence-fill ${getConfidenceColor(ioc.confidence)}`}
                          style={{ width: `${ioc.confidence}%` }}
                        ></div>
                      </div>
                      <span className="text-sm text-gray-400">{ioc.confidence}%</span>
                    </div>
                  </td>
                  <td className="py-3">
                    <span className={`badge ${getStatusBadge(ioc.status)}`}>
                      {ioc.status}
                    </span>
                  </td>
                  <td className="py-3 pr-4 text-sm text-gray-500">{ioc.time}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Quick Lookup */}
      <section className="mb-16">
        <div className="card bg-gradient-to-r from-cyan-900/20 to-blue-900/20 border-cyan-800/50">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="flex-1">
              <h2 className="text-2xl font-bold mb-2">Quick Threat Lookup</h2>
              <p className="text-gray-400">
                Enter any IP, domain, hash, URL, or email to check its reputation and threat history.
              </p>
            </div>
            <div className="flex-1 w-full">
              <form action="/lookup" method="get" className="flex gap-2">
                <input
                  type="text"
                  name="q"
                  placeholder="Enter IOC (e.g., 185.220.101.47)"
                  className="flex-1 bg-gray-900/50 border-gray-700"
                />
                <button type="submit" className="btn-primary whitespace-nowrap">
                  Lookup
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>

      {/* Network Stats */}
      <section>
        <h2 className="text-2xl font-bold text-center mb-8">Network Statistics</h2>
        <div className="grid md:grid-cols-2 gap-6">
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">IOC Distribution by Type</h3>
            <div className="space-y-3">
              {[
                { type: 'IP Addresses', count: 4832, percent: 38 },
                { type: 'Domains', count: 3654, percent: 28 },
                { type: 'File Hashes', count: 2891, percent: 22 },
                { type: 'URLs', count: 1024, percent: 8 },
                { type: 'Emails', count: 446, percent: 4 },
              ].map((item) => (
                <div key={item.type}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-400">{item.type}</span>
                    <span>{item.percent}%</span>
                  </div>
                  <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-cyan-500 rounded-full"
                      style={{ width: `${item.percent}%` }}
                    ></div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Validation Status</h3>
            <div className="space-y-3">
              {[
                { status: 'Validated', count: 8234, color: 'bg-green-500' },
                { status: 'Pending', count: 2156, color: 'bg-yellow-500' },
                { status: 'Flagged', count: 1892, color: 'bg-red-500' },
                { status: 'Disputed', count: 565, color: 'bg-purple-500' },
              ].map((item) => (
                <div key={item.status} className="flex items-center gap-3">
                  <div className={`w-3 h-3 rounded-full ${item.color}`}></div>
                  <span className="flex-1 text-gray-400">{item.status}</span>
                  <span className="font-mono">{item.count.toLocaleString()}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
