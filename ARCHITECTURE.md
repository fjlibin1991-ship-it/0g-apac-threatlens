# ThreatLens Architecture

## Overview
ThreatLens is a Decentralized AI Threat Intelligence Network built on 0G Storage, 0G Compute, and 0G Agent ID. It enables security researchers to submit, validate, and query Indicators of Compromise (IOCs) with cryptographic integrity and reputation-based trust.

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│                         Frontend (Next.js)                         │
│   Submit IOC  │  Lookup IOC  │  Dashboard  │  Landing Page        │
└────────────────────────────┬────────────────────────────────────────┘
                             │
                             ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    0G Storage Layer                                 │
├─────────────────────────┬───────────────────────────────────────────┤
│   0G KV (IOC Registry)  │   0G Log (Audit Trail)                    │
│   - Fast IOC queries     │   - Immutable submission records         │
│   - Type: IP/Domain/Hash │   - Timestamped events                   │
│   - Confidence scores   │   - Reputation updates                   │
└─────────────────────────┬───────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    Smart Contracts (Solidity)                       │
├─────────────────┬──────────────────┬────────────────────────────────┤
│ ThreatRegistry  │   Reputation     │    DisputeResolver              │
│ - submitIOC()   │ - updateScore()  │ - raiseDispute()                │
│ - updateIOC()   │ - getReputation()│ - vote()                        │
│ - flagIOC()     │ - stakeBonus()   │ - resolve()                     │
└─────────────────┴──────────────────┴────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    0G Compute Network                                │
│              AI Validation Agent (threat-agent.ts)                  │
│   - Receives IOC for validation                                     │
│   - Analyzes threat patterns                                        │
│   - Returns confidence score (0-100)                                │
└─────────────────────────────────────────────────────────────────────┘
                          │
                          ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    0G Agent ID                                      │
│              Contributor Identity & Reputation                      │
│   - Unique agent identifiers                                        │
│   - Reputation scores                                               │
│   - Stake-based dispute participation                               │
└─────────────────────────────────────────────────────────────────────┘
```

## Data Flow

### IOC Submission Flow
1. User submits IOC via frontend form
2. Frontend validates IOC format (IP/Domain/Hash)
3. Smart contract records submission on-chain
4. 0G Log stores immutable audit trail
5. 0G KV stores IOC for fast querying
6. AI agent validates IOC and returns confidence score
7. Reputation score updated for contributor

### IOC Lookup Flow
1. User queries IOC via frontend
2. 0G KV provides fast lookup
3. Audit trail verified via 0G Log
4. Results displayed with confidence score

### Dispute Resolution Flow
1. User raises dispute with stake
2. Voters stake tokens to participate
3. Voting period concludes
4. Majority decision executed
5. Reputation scores adjusted

## Technology Stack

### Smart Contracts
- **Solidity** ^0.8.20
- **OpenZeppelin** Contracts (Ownable, ReentrancyGuard, ERC20)
- **Chainlink** VRF (if random selection needed)

### Frontend
- **Next.js** 14+ (App Router)
- **TypeScript** 5+
- **Tailwind CSS** 3+
- **ethers.js** v6 (contract interaction)

### 0G Integration
- **0G Storage KV** - IOC Registry (fast reads)
- **0G Storage Log** - Audit Trail (immutable history)
- **0G Compute** - AI Validation Agent
- **0G Agent ID** - Identity & Reputation

## Security Considerations

1. **Reentrancy Protection** - All state-changing functions use ReentrancyGuard
2. **Input Validation** - IOC format validation on both frontend and contract
3. **Access Control** - Ownable pattern for admin functions
4. **Stake Slashing** - Malicious voters lose stake
5. **Oracle Security** - AI validation scored by distributed agents

## Contract Addresses (Testnet)

| Contract | Address |
|----------|---------|
| ThreatRegistry | TBD (deploy) |
| Reputation | TBD (deploy) |
| DisputeResolver | TBD (deploy) |
| ZUSD (mock) | TBD (deploy) |
