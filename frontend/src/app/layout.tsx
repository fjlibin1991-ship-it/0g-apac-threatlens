import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'ThreatLens - Decentralized AI Threat Intelligence',
  description: 'Submit, validate, and query Indicators of Compromise (IOCs) with AI-powered threat intelligence on 0G Network',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <div className="min-h-screen bg-gray-950 text-gray-100">
          {/* Header */}
          <header className="border-b border-gray-800">
            <div className="container mx-auto px-4 py-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                    <span className="text-xl">🛡️</span>
                  </div>
                  <div>
                    <h1 className="text-xl font-bold text-white">ThreatLens</h1>
                    <p className="text-xs text-gray-400">0G APAC Hackathon</p>
                  </div>
                </div>
                <nav className="hidden md:flex items-center gap-6">
                  <a href="/" className="text-gray-300 hover:text-white transition">Home</a>
                  <a href="/submit" className="text-gray-300 hover:text-white transition">Submit IOC</a>
                  <a href="/lookup" className="text-gray-300 hover:text-white transition">Lookup</a>
                  <a href="/dashboard" className="text-gray-300 hover:text-white transition">Dashboard</a>
                </nav>
                <button className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-sm font-medium transition">
                  Connect Wallet
                </button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main>{children}</main>

          {/* Footer */}
          <footer className="border-t border-gray-800 mt-16">
            <div className="container mx-auto px-4 py-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-4">
                <p className="text-gray-500 text-sm">
                  ThreatLens © 2026 | Built on 0G Storage, Compute & Agent ID
                </p>
                <div className="flex gap-6">
                  <a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition">Docs</a>
                  <a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition">GitHub</a>
                  <a href="#" className="text-gray-500 hover:text-gray-300 text-sm transition">Discord</a>
                </div>
              </div>
            </div>
          </footer>
        </div>
      </body>
    </html>
  );
}
