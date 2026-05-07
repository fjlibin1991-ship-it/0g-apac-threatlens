'use client';

import { useState, useEffect } from 'react';

interface ContributorStats {
  address: string;
  reputationScore: number;
  rank: string;
  totalSubmissions: number;
  successfulSubmissions: number;
  totalFlags: number;
  successfulFlags: number;
  totalStaked: number;
  pendingRewards: number;
}

interface RecentActivity {
  id: string;
  type: 'submission' | 'flag' | 'vote' | 'reward';
  description: string;
  impact: string;
  timestamp: number;
}

// Mock data
const mockContributor: ContributorStats = {
  address: '0x742d35Cc6634C0532925a3b844Bc9e7595f8fB12',
  reputationScore: 7250,
  rank: 'Gold',
  totalSubmissions: 156,
  successfulSubmissions: 142,
  totalFlags: 89,
  successfulFlags: 76,
  totalStaked: 2500,
  pendingRewards: 450
};

const mockActivities: RecentActivity[] = [
  { id: '1', type: 'submission', description: 'Submitted IOC 0x7f8a...3b2c', impact: '+25 XP', timestamp: Date.now() - 1800000 },
  { id: '2', type: 'reward', description: 'IOC validated with 89% confidence', impact: '+50 ZUSD', timestamp: Date.now() - 3600000 },
  { id: '3', type: 'flag', description: 'Flagged suspicious domain', impact: '+15 XP', timestamp: Date.now() - 7200000 },
  { id: '4', type: 'submission', description: 'Submitted IOC 0x3b2c...9d4e', impact: '+30 XP', timestamp: Date.now() - 10800000 },
  { id: '5', type: 'vote', description: 'Participated in dispute resolution', impact: '+20 XP', timestamp: Date.now() - 14400000 },
];

export default function DashboardPage() {
  const [contributor, setContributor] = useState<ContributorStats>(mockContributor);
  const [activities, setActivities] = useState<RecentActivity[]>(mockActivities);
  const [isConnected, setIsConnected] = useState(false);

  const getRankColor = (rank: string) => {
    switch (rank) {
      case 'Bronze': return 'text-amber-600';
      case 'Silver': return 'text-gray-300';
      case 'Gold': return 'text-yellow-400';
      case 'Platinum': return 'text-cyan-300';
      case 'Diamond': return 'text-purple-400';
      default: return 'text-gray-400';
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'submission': return '📝';
      case 'flag': return '🚩';
      case 'vote': return '🗳️';
      case 'reward': return '💰';
      default: return '•';
    }
  };

  const getActivityColor = (type: string) => {
    switch (type) {
      case 'submission': return 'text-cyan-400';
      case 'flag': return 'text-orange-400';
      case 'vote': return 'text-purple-400';
      case 'reward': return 'text-green-400';
      default: return 'text-gray-400';
    }
  };

  const formatTimeAgo = (timestamp: number) => {
    const seconds = Math.floor((Date.now() - timestamp) / 1000);
    if (seconds < 60) return `${seconds}s ago`;
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return `${Math.floor(hours / 24)}d ago`;
  };

  const successRate = contributor.totalSubmissions > 0
    ? Math.round((contributor.successfulSubmissions / contributor.totalSubmissions) * 100)
    : 0;

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-gray-400">Track your contributions and reputation</p>
          </div>
          <div className="flex items-center gap-3">
            <div className="px-4 py-2 bg-gray-800 rounded-lg">
              <div className="text-xs text-gray-500">Network</div>
              <div className="text-sm text-cyan-400">0G Testnet</div>
            </div>
            <button className="btn-secondary">
              {isConnected ? '0x742d...fB12' : 'Connect Wallet'}
            </button>
          </div>
        </div>

        {/* Profile Card */}
        <div className="card mb-8">
          <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
            {/* Avatar */}
            <div className="w-20 h-20 rounded-full bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center text-3xl">
              🔐
            </div>
            
            {/* Info */}
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                <h2 className="text-xl font-bold">Security Researcher</h2>
                <span className={`badge ${getRankColor(contributor.rank).replace('text-', 'bg-')}/20 border`}>
                  {contributor.rank}
                </span>
              </div>
              <p className="font-mono text-sm text-gray-400 mb-2">
                {contributor.address.slice(0, 6)}...{contributor.address.slice(-4)}
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <span className="text-gray-400">Reputation: <span className={getRankColor(contributor.rank)}>{contributor.reputationScore}</span></span>
                <span className="text-gray-400">Success Rate: <span className="text-green-400">{successRate}%</span></span>
              </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                <div className="text-2xl font-bold text-cyan-400">{contributor.totalSubmissions}</div>
                <div className="text-xs text-gray-500">Submissions</div>
              </div>
              <div className="text-center p-3 bg-gray-800/50 rounded-lg">
                <div className="text-2xl font-bold text-orange-400">{contributor.totalFlags}</div>
                <div className="text-xs text-gray-500">Flags</div>
              </div>
            </div>
          </div>

          {/* Reputation Bar */}
          <div className="mt-6">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Reputation Progress to Platinum</span>
              <span className="text-cyan-400">{Math.round((contributor.reputationScore / 8000) * 100)}%</span>
            </div>
            <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full transition-all"
                style={{ width: `${Math.min(100, (contributor.reputationScore / 8000) * 100)}%` }}
              ></div>
            </div>
            <div className="flex justify-between text-xs text-gray-500 mt-1">
              <span>Bronze (0)</span>
              <span>Silver (4000)</span>
              <span>Gold (6000)</span>
              <span>Platinum (8000)</span>
              <span>Diamond (9500)</span>
            </div>
          </div>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {/* Stats Cards */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Submission Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Total Submitted</span>
                <span className="font-bold">{contributor.totalSubmissions}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Successful</span>
                <span className="font-bold text-green-400">{contributor.successfulSubmissions}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Failed</span>
                <span className="font-bold text-red-400">{contributor.totalSubmissions - contributor.successfulSubmissions}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Success Rate</span>
                <span className="font-bold text-cyan-400">{successRate}%</span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Flag Stats</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Total Flags</span>
                <span className="font-bold">{contributor.totalFlags}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Successful</span>
                <span className="font-bold text-green-400">{contributor.successfulFlags}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Flag Accuracy</span>
                <span className="font-bold text-cyan-400">
                  {contributor.totalFlags > 0 ? Math.round((contributor.successfulFlags / contributor.totalFlags) * 100) : 0}%
                </span>
              </div>
            </div>
          </div>

          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Staking & Rewards</h3>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Total Staked</span>
                <span className="font-bold">{contributor.totalStaked} ZUSD</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Pending Rewards</span>
                <span className="font-bold text-green-400">{contributor.pendingRewards} ZUSD</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-400">Stake Bonus</span>
                <span className="font-bold text-cyan-400">+10%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="card mb-8">
          <h3 className="text-lg font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {activities.map((activity) => (
              <div key={activity.id} className="flex items-center gap-4 p-3 bg-gray-800/30 rounded-lg">
                <div className="text-2xl">{getActivityIcon(activity.type)}</div>
                <div className="flex-1">
                  <p className={`font-medium ${getActivityColor(activity.type)}`}>
                    {activity.description}
                  </p>
                  <p className="text-xs text-gray-500">{formatTimeAgo(activity.timestamp)}</p>
                </div>
                <div className={`text-sm font-medium ${getActivityColor(activity.type)}`}>
                  {activity.impact}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Rank Benefits */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Rank Benefits</h3>
          <div className="grid md:grid-cols-5 gap-4">
            {['Bronze', 'Silver', 'Gold', 'Platinum', 'Diamond'].map((rank) => {
              const isCurrentRank = rank === contributor.rank;
              return (
                <div 
                  key={rank}
                  className={`p-4 rounded-lg text-center ${
                    isCurrentRank 
                      ? 'bg-cyan-900/30 border border-cyan-600' 
                      : 'bg-gray-800/30 border border-gray-700'
                  }`}
                >
                  <div className={`text-lg font-bold mb-2 ${getRankColor(rank)}`}>{rank}</div>
                  <div className="text-xs text-gray-500 space-y-1">
                    {rank === 'Bronze' && (
                      <>
                        <p>5% stake bonus</p>
                        <p>Basic support</p>
                      </>
                    )}
                    {rank === 'Silver' && (
                      <>
                        <p>10% stake bonus</p>
                        <p>Priority support</p>
                      </>
                    )}
                    {rank === 'Gold' && (
                      <>
                        <p>15% stake bonus</p>
                        <p>Early access</p>
                      </>
                    )}
                    {rank === 'Platinum' && (
                      <>
                        <p>20% stake bonus</p>
                        <p>Governance voting</p>
                      </>
                    )}
                    {rank === 'Diamond' && (
                      <>
                        <p>30% stake bonus</p>
                        <p>Full governance</p>
                      </>
                    )}
                  </div>
                  {isCurrentRank && (
                    <div className="mt-2 text-xs text-cyan-400">★ Current</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
