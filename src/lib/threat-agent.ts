/**
 * ThreatLens AI Validation Agent
 * Interfaces with 0G Compute Network to validate IOCs
 */

import { ethers } from 'ethers';

// Configuration
const 0G_COMPUTE_ENDPOINT = process.env.0G_COMPUTE_ENDPOINT || 'https://compute.0g.ai';
const 0G_AGENT_ID = process.env.0G_AGENT_ID || '';

// IOC Types
export enum IOCType {
  IP = 0,
  DOMAIN = 1,
  HASH = 2,
  URL = 3,
  EMAIL = 4
}

// Validation Result
export interface ValidationResult {
  iocValue: string;
  iocType: IOCType;
  confidenceScore: number;    // 0-100
  threatCategory: string;     // e.g., "malware", "phishing", "botnet"
  threatFamily: string;       // e.g., "emotet", "locky"
  firstSeen: number;         // Unix timestamp
  lastSeen: number;          // Unix timestamp
  tags: string[];            // Additional tags
  analysisMetadata: {
    sourcesCrossed: number;
    consensusScore: number;  // 0-100, how many sources agree
    falsePositiveRate: number; // Estimated FP rate
  };
  validatedAt: number;       // Unix timestamp
  validatorAgentId: string; // 0G Agent ID of validator
}

// AI Agent Types
interface AIRequest {
  id: string;
  method: string;
  params: {
    ioc_value: string;
    ioc_type: IOCType;
    check_threat_intel: boolean;
    check_geolocation: boolean;
    check_whois: boolean;
    analyze_relationships: boolean;
  };
}

interface AIResponse {
  id: string;
  result: {
    confidence: number;
    threat_category: string;
    threat_family: string;
    first_seen: number;
    last_seen: number;
    tags: string[];
    analysis: {
      sources_crossed: number;
      consensus_score: number;
      false_positive_rate: number;
    };
  };
  error?: string;
}

// 0G Compute Network Client
export class ThreatAgent {
  private endpoint: string;
  private agentId: string;
  private apiKey: string;

  constructor() {
    this.endpoint = 0G_COMPUTE_ENDPOINT;
    this.agentId = 0G_AGENT_ID;
    this.apiKey = process.env.0G_COMPUTE_API_KEY || '';
  }

  /**
   * Set custom endpoint
   */
  setEndpoint(endpoint: string): void {
    this.endpoint = endpoint;
  }

  /**
   * Set agent ID
   */
  setAgentId(agentId: string): void {
    this.agentId = agentId;
  }

  /**
   * Validate an IOC using 0G Compute AI
   */
  async validateIOC(
    iocValue: string,
    iocType: IOCType,
    options?: {
      checkThreatIntel?: boolean;
      checkGeolocation?: boolean;
      checkWhois?: boolean;
      analyzeRelationships?: boolean;
    }
  ): Promise<ValidationResult> {
    const requestId = ethers.keccak256(
      ethers.toUtf8Bytes(`${iocValue}-${Date.now()}-${Math.random()}`)
    );

    const request: AIRequest = {
      id: requestId,
      method: 'threat_intel.validate',
      params: {
        ioc_value: iocValue,
        ioc_type: iocType,
        check_threat_intel: options?.checkThreatIntel ?? true,
        check_geolocation: options?.checkGeolocation ?? true,
        check_whois: options?.checkWhois ?? true,
        analyze_relationships: options?.analyzeRelationships ?? false
      }
    };

    try {
      const response = await this.callComputeNetwork(request);
      
      if (response.error) {
        // Fall back to local validation
        return this.localFallbackValidation(iocValue, iocType);
      }

      return {
        iocValue,
        iocType,
        confidenceScore: response.result.confidence,
        threatCategory: response.result.threat_category,
        threatFamily: response.result.threat_family,
        firstSeen: response.result.first_seen,
        lastSeen: response.result.last_seen,
        tags: response.result.tags,
        analysisMetadata: {
          sourcesCrossed: response.result.analysis.sources_crossed,
          consensusScore: response.result.analysis.consensus_score,
          falsePositiveRate: response.result.analysis.false_positive_rate
        },
        validatedAt: Date.now(),
        validatorAgentId: this.agentId
      };
    } catch (error) {
      console.error('Compute network error, using local fallback:', error);
      return this.localFallbackValidation(iocValue, iocType);
    }
  }

  /**
   * Batch validate multiple IOCs
   */
  async batchValidate(
    iocs: Array<{ value: string; type: IOCType }>
  ): Promise<ValidationResult[]> {
    const results: ValidationResult[] = [];
    
    // Process in batches of 10
    const batchSize = 10;
    for (let i = 0; i < iocs.length; i += batchSize) {
      const batch = iocs.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map(ioc => this.validateIOC(ioc.value, ioc.type))
      );
      results.push(...batchResults);
    }

    return results;
  }

  /**
   * Call 0G Compute Network
   */
  private async callComputeNetwork(request: AIRequest): Promise<AIResponse> {
    const response = await fetch(`${this.endpoint}/v1/agent/execute`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
        'X-Agent-ID': this.agentId
      },
      body: JSON.stringify(request)
    });

    if (!response.ok) {
      throw new Error(`Compute network error: ${response.statusText}`);
    }

    return response.json();
  }

  /**
   * Local fallback validation when compute network is unavailable
   */
  private localFallbackValidation(
    iocValue: string,
    iocType: IOCType
  ): ValidationResult {
    // Basic local pattern-based validation
    let confidenceScore = 50; // Default medium confidence
    let threatCategory = 'unknown';
    let threatFamily = 'unknown';
    const tags: string[] = [];
    const now = Math.floor(Date.now() / 1000);

    switch (iocType) {
      case IOCType.IP: {
        // Basic IP validation and pattern matching
        const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
        if (ipPattern.test(iocValue)) {
          const parts = iocValue.split('.').map(Number);
          
          // Check for private IP ranges
          if (parts[0] === 10 || parts[0] === 172 || parts[0] === 192) {
            confidenceScore = 20;
            threatCategory = 'internal';
            tags.push('private-ip');
            break;
          }
          
          // Check for known suspicious patterns
          if (parts[0] === 185 || parts[0] === 198 || parts[0] === 45) {
            confidenceScore = 75;
            threatCategory = 'suspicious';
            tags.push('known-bad-asn');
          }
        }
        break;
      }

      case IOCType.DOMAIN: {
        // Basic domain validation
        const domainPattern = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
        if (domainPattern.test(iocValue)) {
          const lower = iocValue.toLowerCase();
          
          // Check for suspicious TLDs
          const suspiciousTlds = ['.tk', '.ml', '.ga', '.cf', '.gq'];
          const tld = '.' + lower.split('.').pop();
          if (suspiciousTlds.includes(tld)) {
            confidenceScore = 65;
            threatCategory = 'suspicious';
            tags.push('free-tld');
          }
          
          // Check for suspicious keywords
          const suspiciousKeywords = ['malware', 'phishing', 'login', 'secure', 'update'];
          if (suspiciousKeywords.some(kw => lower.includes(kw))) {
            confidenceScore += 10;
            tags.push('suspicious-keyword');
          }
        }
        break;
      }

      case IOCType.HASH: {
        // Validate hash format and check known patterns
        const md5Pattern = /^[a-fA-F0-9]{32}$/;
        const sha1Pattern = /^[a-fA-F0-9]{40}$/;
        const sha256Pattern = /^[a-fA-F0-9]{64}$/;

        if (md5Pattern.test(iocValue) || sha1Pattern.test(iocValue) || sha256Pattern.test(iocValue)) {
          confidenceScore = 60;
          threatCategory = 'hash';
          
          // Check for common malware hash prefixes
          if (iocValue.startsWith('a1b2c3') || iocValue.startsWith('deadbeef')) {
            confidenceScore = 80;
            threatCategory = 'known-malware';
            threatFamily = 'common-malware';
            tags.push('known-hash');
          }
        }
        break;
      }

      case IOCType.URL: {
        try {
          const url = new URL(iocValue);
          
          // Check for IP-based URLs (suspicious)
          const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
          if (ipPattern.test(url.hostname)) {
            confidenceScore = 70;
            threatCategory = 'suspicious';
            tags.push('ip-based-url');
          }
          
          // Check for URL shorteners
          const shorteners = ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co'];
          if (shorteners.includes(url.hostname)) {
            confidenceScore = 55;
            threatCategory = 'shortened';
            tags.push('url-shortener');
          }
          
          // Check for suspicious protocols
          if (url.protocol === 'http:' && url.hostname.includes('secure')) {
            confidenceScore = 60;
            tags.push('misleading-protocol');
          }
        } catch {
          confidenceScore = 30;
          threatCategory = 'invalid';
        }
        break;
      }

      case IOCType.EMAIL: {
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (emailPattern.test(iocValue)) {
          const domain = iocValue.split('@')[1];
          
          // Check for disposable email domains
          const disposableDomains = ['tempmail.com', 'guerrillamail.com', 'mailinator.com'];
          if (disposableDomains.includes(domain.toLowerCase())) {
            confidenceScore = 45;
            threatCategory = 'disposable';
            tags.push('disposable-email');
          }
        }
        break;
      }
    }

    return {
      iocValue,
      iocType,
      confidenceScore: Math.min(100, confidenceScore),
      threatCategory,
      threatFamily,
      firstSeen: now - 86400, // Default: seen yesterday
      lastSeen: now,
      tags,
      analysisMetadata: {
        sourcesCrossed: 0,
        consensusScore: confidenceScore,
        falsePositiveRate: 100 - confidenceScore
      },
      validatedAt: now,
      validatorAgentId: this.agentId || 'local-agent'
    };
  }

  /**
   * Get threat intelligence for a value
   */
  async getThreatIntel(iocValue: string): Promise<{
    relatedIOCs: string[];
    associatedActors: string[];
    attackPatterns: string[];
  }> {
    // In production, query threat intel databases via 0G Compute
    return {
      relatedIOCs: [],
      associatedActors: [],
      attackPatterns: []
    };
  }

  /**
   * Analyze relationships between IOCs
   */
  async analyzeRelationships(iocs: string[]): Promise<Map<string, string[]>> {
    const relationships = new Map<string, string[]>();
    
    // In production, use graph analysis via 0G Compute
    for (const ioc of iocs) {
      relationships.set(ioc, []);
    }
    
    return relationships;
  }
}

// Singleton instance
let threatAgentInstance: ThreatAgent | null = null;

export function getThreatAgent(): ThreatAgent {
  if (!threatAgentInstance) {
    threatAgentInstance = new ThreatAgent();
  }
  return threatAgentInstance;
}

// Export types
export type { ValidationResult, AIRequest, AIResponse };
