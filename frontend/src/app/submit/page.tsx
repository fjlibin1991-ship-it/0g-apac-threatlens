'use client';

import { useState } from 'react';
import { validateIOC, getTypeName, getTypeIcon, type IOCType } from '@/../../src/lib/format';

export default function SubmitPage() {
  const [iocValue, setIocValue] = useState('');
  const [iocType, setIocType] = useState<IOCType>(0);
  const [metadata, setMetadata] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [txHash, setTxHash] = useState('');
  const [error, setError] = useState('');

  const handleValidate = () => {
    if (!iocValue) return;
    
    const result = validateIOC(iocValue);
    if (result.valid && result.type !== null) {
      setIocType(result.type);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      // Simulate transaction
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock transaction hash
      const mockTxHash = '0x' + Array.from({ length: 64 }, () => 
        Math.floor(Math.random() * 16).toString(16)
      ).join('');
      
      setTxHash(mockTxHash);
      setSubmitted(true);
      
      // Reset form after delay
      setTimeout(() => {
        setIocValue('');
        setMetadata('');
        setSubmitted(false);
      }, 3000);
    } catch (err) {
      setError('Transaction failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const iocTypes = [
    { value: 0, label: 'IP Address', icon: '🔢' },
    { value: 1, label: 'Domain', icon: '🌐' },
    { value: 2, label: 'File Hash', icon: '🔏' },
    { value: 3, label: 'URL', icon: '🔗' },
    { value: 4, label: 'Email', icon: '✉️' },
  ];

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold mb-2">Submit IOC</h1>
          <p className="text-gray-400">
            Contribute to the threat intelligence network by submitting Indicators of Compromise
          </p>
        </div>

        {/* Success Message */}
        {submitted && (
          <div className="mb-6 p-4 bg-green-900/30 border border-green-700 rounded-lg">
            <div className="flex items-center gap-3">
              <span className="text-2xl">✅</span>
              <div>
                <p className="font-semibold text-green-400">IOC Submitted Successfully!</p>
                <p className="text-sm text-gray-400">
                  Transaction: <span className="font-mono text-green-300">{txHash.slice(0, 10)}...{txHash.slice(-8)}</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 bg-red-900/30 border border-red-700 rounded-lg">
            <p className="text-red-400">{error}</p>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="card space-y-6">
          {/* IOC Type Selection */}
          <div>
            <label className="block text-sm font-medium mb-3">IOC Type</label>
            <div className="grid grid-cols-5 gap-2">
              {iocTypes.map((type) => (
                <button
                  key={type.value}
                  type="button"
                  onClick={() => setIocType(type.value as IOCType)}
                  className={`p-3 rounded-lg border text-center transition ${
                    iocType === type.value
                      ? 'bg-cyan-900/30 border-cyan-500 text-cyan-400'
                      : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600'
                  }`}
                >
                  <div className="text-xl mb-1">{type.icon}</div>
                  <div className="text-xs">{type.label}</div>
                </button>
              ))}
            </div>
          </div>

          {/* IOC Value Input */}
          <div>
            <label className="block text-sm font-medium mb-2">
              IOC Value <span className="text-red-400">*</span>
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={iocValue}
                onChange={(e) => setIocValue(e.target.value)}
                onBlur={handleValidate}
                placeholder={
                  iocType === 0 ? '185.220.101.47' :
                  iocType === 1 ? 'malware-payload.xyz' :
                  iocType === 2 ? 'a1b2c3d4e5f6...' :
                  iocType === 3 ? 'https://example.com/malware.exe' :
                  'threat@malware.xyz'
                }
                className="flex-1 font-mono"
                required
              />
              <button
                type="button"
                onClick={handleValidate}
                className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition"
              >
                Validate
              </button>
            </div>
            {iocValue && (
              <p className="mt-2 text-xs text-gray-500">
                {getTypeIcon(iocType)} Detected as {getTypeName(iocType)}
              </p>
            )}
          </div>

          {/* Metadata */}
          <div>
            <label className="block text-sm font-medium mb-2">
              Additional Metadata (optional)
            </label>
            <textarea
              value={metadata}
              onChange={(e) => setMetadata(e.target.value)}
              placeholder='{"source": "internal-analysis", "campaign": "apt29", "tags": ["apt", "espionage"]}'
              className="w-full h-24 font-mono text-sm"
            />
            <p className="mt-1 text-xs text-gray-500">
              JSON format recommended for structured metadata stored on 0G Storage
            </p>
          </div>

          {/* Info Box */}
          <div className="p-4 bg-blue-900/20 border border-blue-800 rounded-lg">
            <div className="flex gap-3">
              <span className="text-xl">ℹ️</span>
              <div className="text-sm">
                <p className="text-blue-400 font-medium mb-1">What happens next?</p>
                <ul className="text-gray-400 space-y-1">
                  <li>1. Your IOC is recorded on-chain via ThreatRegistry contract</li>
                  <li>2. AI agent on 0G Compute validates the IOC</li>
                  <li>3. IOC stored on 0G KV for fast queries</li>
                  <li>4. Audit trail logged on 0G Storage Log</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={isSubmitting || !iocValue}
            className={`w-full py-3 rounded-lg font-medium transition ${
              isSubmitting || !iocValue
                ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                : 'bg-cyan-600 hover:bg-cyan-500 text-white'
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                Submitting...
              </span>
            ) : (
              'Submit IOC'
            )}
          </button>
        </form>

        {/* Guidelines */}
        <div className="mt-8">
          <h3 className="text-lg font-semibold mb-4">Submission Guidelines</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <div className="p-4 bg-gray-900/50 rounded-lg">
              <h4 className="font-medium text-green-400 mb-2">✅ Accepted</h4>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• Confirmed malicious indicators</li>
                <li>• Phishing URLs and domains</li>
                <li>• Command & Control IPs</li>
                <li>• Malware sample hashes</li>
              </ul>
            </div>
            <div className="p-4 bg-gray-900/50 rounded-lg">
              <h4 className="font-medium text-red-400 mb-2">❌ Not Accepted</h4>
              <ul className="text-sm text-gray-400 space-y-1">
                <li>• False positives</li>
                <li>• Unverified claims</li>
                <li>• Personal data</li>
                <li>• Duplicate submissions</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
