# 0G APAC Hackathon — Cybersecurity Track

## Project Name

**ThreatLens** — Decentralized AI Threat Intelligence Network

## 1. Concept & Vision

ThreatLens is a decentralized threat intelligence marketplace where security researchers and AI agents can share, validate, and trade threat intelligence data (IOCs, malware signatures, attack patterns). Every contributor earns reputation via on-chain Agent ID, and their data is permanently archived on 0G's tamper-proof Log layer — creating an immutable, queryable record of the threat landscape over time. Organizations can query the network for real-time threat data via 0G's millisecond KV lookup, paying micro-fees in token.

## 2. Problem Statement

Threat intelligence is siloed. Major breaches often involve IOCs that were publicly known but not shared effectively across organizations. Centralized threat feeds can be censored, manipulated, or taken offline. Security teams need a decentralized, tamper-proof, and economically incentivized system to share intelligence.

## 3. Solution

- **Threat Registry (0G Storage)**: IOCs (IP addresses, domain names, file hashes), malware signatures, and attack pattern reports stored on 0G's KV layer for fast query.
- **Audit Log (0G Storage Log)**: Every submission, update, and validation event permanently recorded — creates a historical threat timeline.
- **AI Validation Agent (0G Compute Network)**: An AI agent continuously cross-references new submissions against known databases, flags false positives, and assigns confidence scores.
- **Contributor Reputation (Agent ID)**: Each researcher or org has an 0G Agent ID tracking their contribution history and accuracy score.
- **On-Chain Dispute Resolution**: Contributors can challenge flagged reports; the network votes via staking mechanism.

## 4. Technical Architecture

```
Security Researcher / SOC Team
  └─> ThreatLens Platform (Web Dashboard)
        ├─> Smart Contracts — submission escrow, reputation staking, dispute resolution
        ├─> 0G Storage (KV) — live IOC registry, malware signatures (fast query)
        ├─> 0G Storage (Log) — immutable audit trail of all intelligence events
        ├─> 0G Compute Network — AI validation agent (cross-reference, confidence scoring)
        ├─> 0G Agent ID — contributor identity and reputation
        └─> Privacy & Security (TEE) — verified computation on sensitive malware samples
```

## 5. Tech Stack

- Frontend: React + TypeScript + D3.js (threat visualization)
- Smart Contracts: Solidity
- 0G Modules: Storage SDK, Compute Network, Agent ID, Privacy & Security (TEE)
- Malware Analysis: YARA rules + 0G Compute

## 6. 0G Components Used

- [x] Agent ID — contributor identity and reputation tracking
- [x] 0G Storage (KV) — fast IOC lookup registry
- [x] 0G Storage (Log) — immutable audit trail of threat events
- [x] Compute Network — AI validation agent
- [x] Privacy & Security (TEE) — secure malware sample analysis

## 7. Key Features

1. Submit IOC reports (IP, domain, hash) with evidence links
2. AI validation agent auto-scores confidence (0-100)
3. Immutable threat timeline on 0G Log layer
4. Contributor reputation via on-chain Agent ID
5. Fast KV query for real-time threat lookup by org
6. Stake-based dispute resolution for contested IOCs

## 8. Submission Requirements

- [x] Project name, description, repo link
- [x] Smart contract deployed (submission + dispute contracts)
- [x] 0G Storage integration proof (IOC stored on 0G)
- [x] Demo video showing threat submission and AI validation
- [x] README with setup/run instructions

## 9. Team

- Builder: 小风
