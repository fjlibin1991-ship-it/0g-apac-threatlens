/**
 * 0G Storage Integration Library
 * Handles IOC Registry (KV) and Audit Trail (Log) on 0G Storage
 */

import { ethers } from 'ethers';

// 0G Storage Configuration
const OG_KV_RPC = process.env.OG_KV_RPC || 'https://rpc.0g.ai';
const OG_LOG_RPC = process.env.OG_LOG_RPC || 'https://rpc.0g.ai';
const OG_STORAGE_CONTRACT = process.env.OG_STORAGE_CONTRACT || '0x0000000000000000000000000000000000000000';

// IOC Registry types
export interface IOCRecord {
  id: string;
  iocType: IOCType;
  value: string;
  confidenceScore: number;
  status: IOCStatus;
  submitter: string;
  timestamp: number;
  flags: number;
  metadataHash: string;
}

export enum IOCType {
  IP = 0,
  DOMAIN = 1,
  HASH = 2,
  URL = 3,
  EMAIL = 4
}

export enum IOCStatus {
  PENDING = 0,
  VALIDATED = 1,
  FLAGGED = 2,
  DISPUTED = 3,
  INVALID = 4
}

// Audit Trail types
export interface AuditEntry {
  id: string;
  action: AuditAction;
  actor: string;
  targetId: string;
  timestamp: number;
  data: string;
  signature: string;
}

export enum AuditAction {
  IOC_SUBMITTED = 'IOC_SUBMITTED',
  IOC_UPDATED = 'IOC_UPDATED',
  IOC_FLAGGED = 'IOC_FLAGGED',
  IOC_VALIDATED = 'IOC_VALIDATED',
  IOC_DISPUTED = 'IOC_DISPUTED',
  REPUTATION_UPDATED = 'REPUTATION_UPDATED',
  DISPUTE_RAISED = 'DISPUTE_RAISED',
  DISPUTE_VOTED = 'DISPUTE_VOTED',
  DISPUTE_RESOLVED = 'DISPUTE_RESOLVED'
}

// 0G Storage KV Client (for IOC Registry)
export class OGKVClient {
  private provider: ethers.JsonRpcProvider;
  private contract: ethers.Contract | null = null;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(OG_KV_RPC);
  }

  /**
   * Initialize with contract address
   */
  async initialize(contractAddress: string): Promise<void> {
    // ABI for KV store - simplified version
    const abi = [
      'function get(bytes32 key) external view returns (bytes memory)',
      'function set(bytes32 key, bytes memory value) external',
      'function remove(bytes32 key) external',
      'function contains(bytes32 key) external view returns (bool)'
    ];
    this.contract = new ethers.Contract(contractAddress, abi, this.provider);
  }

  /**
   * Store IOC record in KV
   */
  async setIOC(id: string, record: IOCRecord): Promise<void> {
    if (!this.contract) throw new Error('Contract not initialized');
    
    const key = ethers.keccak256(ethers.toUtf8Bytes(id));
    const value = ethers.toUtf8Bytes(JSON.stringify(record));
    
    const tx = await (this.contract as any).set(key, value);
    await tx.wait();
  }

  /**
   * Retrieve IOC record from KV
   */
  async getIOC(id: string): Promise<IOCRecord | null> {
    if (!this.contract) throw new Error('Contract not initialized');
    
    const key = ethers.keccak256(ethers.toUtf8Bytes(id));
    
    try {
      const value = await (this.contract as any).get(key);
      if (!value || value === '0x') return null;
      return JSON.parse(ethers.toUtf8String(value));
    } catch {
      return null;
    }
  }

  /**
   * Check if IOC exists
   */
  async hasIOC(id: string): Promise<boolean> {
    if (!this.contract) throw new Error('Contract not initialized');
    
    const key = ethers.keccak256(ethers.toUtf8Bytes(id));
    return await (this.contract as any).contains(key);
  }

  /**
   * Delete IOC record
   */
  async deleteIOC(id: string): Promise<void> {
    if (!this.contract) throw new Error('Contract not initialized');
    
    const key = ethers.keccak256(ethers.toUtf8Bytes(id));
    const tx = await (this.contract as any).remove(key);
    await tx.wait();
  }

  /**
   * Query IOCs by type
   */
  async queryByType(iocType: IOCType): Promise<string[]> {
    // In production, maintain an index by type
    // For now, return empty - would need secondary indexing
    return [];
  }

  /**
   * Query IOCs by status
   */
  async queryByStatus(status: IOCStatus): Promise<string[]> {
    // In production, maintain an index by status
    return [];
  }
}

// 0G Storage Log Client (for Audit Trail)
export class OGLogClient {
  private provider: ethers.JsonRpcProvider;
  private contract: ethers.Contract | null = null;

  constructor() {
    this.provider = new ethers.JsonRpcProvider(OG_LOG_RPC);
  }

  /**
   * Initialize with contract address
   */
  async initialize(contractAddress: string): Promise<void> {
    const abi = [
      'function append(bytes entry) external returns (uint256 index)',
      'function get(uint256 index) external view returns (bytes)',
      'function getRange(uint256 start, uint256 end) external view returns (bytes[] memory)',
      'function length() external view returns (uint256)'
    ];
    this.contract = new ethers.Contract(contractAddress, abi, this.provider);
  }

  /**
   * Append audit entry
   */
  async append(entry: Omit<AuditEntry, 'id' | 'timestamp' | 'signature'>): Promise<AuditEntry> {
    if (!this.contract) throw new Error('Contract not initialized');

    const id = ethers.keccak256(
      ethers.concat([
        ethers.toUtf8Bytes(entry.action),
        ethers.toUtf8Bytes(entry.actor),
        ethers.toUtf8Bytes(entry.targetId),
        ethers.randomBytes(32)
      ])
    );

    const fullEntry: AuditEntry = {
      ...entry,
      id,
      timestamp: Date.now(),
      signature: '' // Would be signed by 0G Agent ID in production
    };

    const data = ethers.toUtf8Bytes(JSON.stringify(fullEntry));
    const tx = await (this.contract as any).append(data);
    const receipt = await tx.wait();
    
    // Extract log index from receipt
    const index = receipt.logs[0]?.args?.index || receipt.events[0]?.args?.index || 0;
    
    return { ...fullEntry, id: ethers.keccak256(ethers.toUtf8Bytes(`${index}-${id}`)) };
  }

  /**
   * Get audit entry by index
   */
  async getByIndex(index: number): Promise<AuditEntry | null> {
    if (!this.contract) throw new Error('Contract not initialized');

    try {
      const data = await (this.contract as any).get(index);
      if (!data || data === '0x') return null;
      return JSON.parse(ethers.toUtf8String(data));
    } catch {
      return null;
    }
  }

  /**
   * Get audit entries in range
   */
  async getRange(start: number, end: number): Promise<AuditEntry[]> {
    if (!this.contract) throw new Error('Contract not initialized');

    const data = await (this.contract as any).getRange(start, end);
    return data.map((d: string) => JSON.parse(ethers.toUtf8String(d)));
  }

  /**
   * Get total audit log length
   */
  async length(): Promise<number> {
    if (!this.contract) throw new Error('Contract not initialized');
    return await (this.contract as any).length();
  }

  /**
   * Query audit logs by actor
   */
  async queryByActor(actor: string, limit = 100): Promise<AuditEntry[]> {
    const entries: AuditEntry[] = [];
    const len = await this.length();
    const start = Math.max(0, len - limit);

    for (let i = start; i < len && entries.length < limit; i++) {
      const entry = await this.getByIndex(i);
      if (entry && entry.actor.toLowerCase() === actor.toLowerCase()) {
        entries.push(entry);
      }
    }

    return entries;
  }

  /**
   * Query audit logs by action type
   */
  async queryByAction(action: AuditAction, limit = 100): Promise<AuditEntry[]> {
    const entries: AuditEntry[] = [];
    const len = await this.length();
    const start = Math.max(0, len - limit);

    for (let i = start; i < len && entries.length < limit; i++) {
      const entry = await this.getByIndex(i);
      if (entry && entry.action === action) {
        entries.push(entry);
      }
    }

    return entries;
  }

  /**
   * Query audit logs by target (IOC ID)
   */
  async queryByTarget(targetId: string): Promise<AuditEntry[]> {
    const entries: AuditEntry[] = [];
    const len = await this.length();

    for (let i = 0; i < len; i++) {
      const entry = await this.getByIndex(i);
      if (entry && entry.targetId === targetId) {
        entries.push(entry);
      }
    }

    return entries;
  }
}

// Singleton instances
let kvClient: OGKVClient | null = null;
let logClient: OGLogClient | null = null;

export function getKVClient(): OGKVClient {
  if (!kvClient) {
    kvClient = new OGKVClient();
  }
  return kvClient;
}

export function getLogClient(): OGLogClient {
  if (!logClient) {
    logClient = new OGLogClient();
  }
  return logClient;
}

// Export types
export type { IOCRecord, AuditEntry };
