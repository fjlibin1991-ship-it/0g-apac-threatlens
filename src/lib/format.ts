/**
 * IOC Formatting and Validation Utilities
 * Parses and validates Indicators of Compromise
 */

// IOC Type definitions
export enum IOCType {
  IP = 0,
  DOMAIN = 1,
  HASH = 2,
  URL = 3,
  EMAIL = 4
}

// Validation result
export interface ValidationResult {
  valid: boolean;
  type: IOCType | null;
  normalized: string;
  error?: string;
}

// Threat category
export interface IOCInfo {
  type: IOCType;
  value: string;
  category: string;
  tags: string[];
}

/**
 * Validate and normalize an IOC value
 */
export function validateIOC(value: string): ValidationResult {
  if (!value || typeof value !== 'string') {
    return { valid: false, type: null, normalized: '', error: 'Empty input' };
  }

  const trimmed = value.trim().toLowerCase();
  
  if (!trimmed) {
    return { valid: false, type: null, normalized: '', error: 'Empty after trim' };
  }

  // Try each type in order of specificity
  const validators: Array<{ type: IOCType; validate: (v: string) => boolean; normalize: (v: string) => string }> = [
    { type: IOCType.HASH, validate: isValidHash, normalize: normalizeHash },
    { type: IOCType.URL, validate: isValidURL, normalize: normalizeURL },
    { type: IOCType.EMAIL, validate: isValidEmail, normalize: normalizeEmail },
    { type: IOCType.IP, validate: isValidIP, normalize: normalizeIP },
    { type: IOCType.DOMAIN, validate: isValidDomain, normalize: normalizeDomain }
  ];

  for (const { type, validate, normalize } of validators) {
    if (validate(trimmed)) {
      return { valid: true, type, normalized: normalize(trimmed) };
    }
  }

  return { valid: false, type: null, normalized: '', error: 'Invalid format' };
}

/**
 * Validate IP address (IPv4)
 */
export function isValidIP(value: string): boolean {
  const ipv4Pattern = /^(\d{1,3}\.){3}\d{1,3}$/;
  if (!ipv4Pattern.test(value)) return false;

  const parts = value.split('.').map(Number);
  
  // Check each octet is 0-255
  for (const part of parts) {
    if (part < 0 || part > 255) return false;
  }

  return true;
}

/**
 * Validate IPv6
 */
export function isValidIPv6(value: string): boolean {
  const ipv6Pattern = /^([0-9a-fA-F]{0,4}:){7}[0-9a-fA-F]{0,4}$/;
  const ipv6CompressedPattern = /^([0-9a-fA-F]{1,4}:){0,6}(:[0-9a-fA-F]{1,4}){1,6}$/;
  
  return ipv6Pattern.test(value) || ipv6CompressedPattern.test(value);
}

/**
 * Validate domain name
 */
export function isValidDomain(value: string): boolean {
  // Basic domain pattern
  const domainPattern = /^([a-zA-Z0-9]([a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,}$/;
  
  if (!domainPattern.test(value)) return false;

  // Check length constraints
  const labels = value.split('.');
  for (const label of labels) {
    if (label.length === 0 || label.length > 63) return false;
    if (label.startsWith('-') || label.endsWith('-')) return false;
  }

  // TLD must be at least 2 chars
  const tld = labels[labels.length - 1];
  if (tld.length < 2) return false;

  return true;
}

/**
 * Validate hash (MD5, SHA1, SHA256, SHA512)
 */
export function isValidHash(value: string): boolean {
  const hashPatterns = {
    md5: /^[a-fA-F0-9]{32}$/,
    sha1: /^[a-fA-F0-9]{40}$/,
    sha256: /^[a-fA-F0-9]{64}$/,
    sha512: /^[a-fA-F0-9]{128}$/
  };

  return Object.values(hashPatterns).some(pattern => pattern.test(value));
}

/**
 * Detect hash type
 */
export function detectHashType(value: string): { type: string; bits: number } | null {
  if (/^[a-fA-F0-9]{32}$/.test(value)) return { type: 'MD5', bits: 128 };
  if (/^[a-fA-F0-9]{40}$/.test(value)) return { type: 'SHA1', bits: 160 };
  if (/^[a-fA-F0-9]{64}$/.test(value)) return { type: 'SHA256', bits: 256 };
  if (/^[a-fA-F0-9]{128}$/.test(value)) return { type: 'SHA512', bits: 512 };
  return null;
}

/**
 * Validate URL
 */
export function isValidURL(value: string): boolean {
  try {
    // Add protocol if missing for validation
    let urlToCheck = value;
    if (!value.startsWith('http://') && !value.startsWith('https://')) {
      urlToCheck = 'https://' + value;
    }
    
    const url = new URL(urlToCheck);
    
    // Must have valid protocol
    if (!['http:', 'https:'].includes(url.protocol)) return false;
    
    // Must have hostname
    if (!url.hostname) return false;
    
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate email
 */
export function isValidEmail(value: string): boolean {
  const emailPattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
  return emailPattern.test(value);
}

// Normalization functions
function normalizeIP(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeDomain(value: string): string {
  return value.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
}

function normalizeHash(value: string): string {
  return value.trim().toLowerCase();
}

function normalizeURL(value: string): string {
  let urlToNormalize = value.trim();
  
  // Add https if no protocol
  if (!urlToNormalize.startsWith('http://') && !urlToNormalize.startsWith('https://')) {
    urlToNormalize = 'https://' + urlToNormalize;
  }
  
  try {
    const url = new URL(urlToNormalize);
    // Remove trailing slash except for root
    let normalized = url.toString();
    if (normalized.endsWith('/') && url.pathname === '/') {
      // Keep it
    } else if (normalized.endsWith('/') && url.pathname.length > 1) {
      normalized = normalized.slice(0, -1);
    }
    return normalized;
  } catch {
    return urlToNormalize;
  }
}

function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

/**
 * Extract IOC info from raw input
 */
export function parseIOC(input: string): IOCInfo | null {
  const result = validateIOC(input);
  
  if (!result.valid || result.type === null) {
    return null;
  }

  const category = getCategoryForType(result.type);
  const tags = generateTags(input, result.type);

  return {
    type: result.type,
    value: result.normalized,
    category,
    tags
  };
}

/**
 * Get category string for IOC type
 */
export function getCategoryForType(type: IOCType): string {
  const categories: Record<IOCType, string> = {
    [IOCType.IP]: 'ip-address',
    [IOCType.DOMAIN]: 'domain',
    [IOCType.HASH]: 'file-hash',
    [IOCType.URL]: 'url',
    [IOCType.EMAIL]: 'email-address'
  };
  return categories[type];
}

/**
 * Generate tags based on IOC analysis
 */
export function generateTags(value: string, type: IOCType): string[] {
  const tags: string[] = [];
  const lower = value.toLowerCase();

  switch (type) {
    case IOCType.IP:
      // Check if private IP
      if (/^10\./.test(lower) || /^192\.168\./.test(lower) || /^172\.(1[6-9]|2[0-9]|3[0-1])\./.test(lower)) {
        tags.push('private-ip');
      }
      // Check for localhost
      if (lower === '127.0.0.1' || lower === 'localhost') {
        tags.push('localhost');
      }
      break;

    case IOCType.DOMAIN:
      // Check for free TLDs often used in phishing
      const freeTlds = ['.tk', '.ml', '.ga', '.cf', '.gq', '.xyz', '.top', '.club'];
      for (const tld of freeTlds) {
        if (lower.endsWith(tld)) {
          tags.push('free-tld');
          break;
        }
      }
      break;

    case IOCType.HASH:
      const hashInfo = detectHashType(value);
      if (hashInfo) {
        tags.push(hashInfo.type);
      }
      break;

    case IOCType.URL:
      // Check for URL shorteners
      const shorteners = ['bit.ly', 'tinyurl.com', 'goo.gl', 't.co', 'ow.ly', 'is.gd'];
      for (const shortener of shorteners) {
        if (lower.includes(shortener)) {
          tags.push('shortened-url');
          break;
        }
      }
      // Check for IP in URL
      if (/\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}/.test(lower)) {
        tags.push('ip-based-url');
      }
      break;

    case IOCType.EMAIL:
      // Check for common disposable email domains
      const disposableDomains = ['tempmail.com', 'guerrillamail.com', 'mailinator.com', '10minutemail.com', 'yopmail.com'];
      for (const domain of disposableDomains) {
        if (lower.includes(domain)) {
          tags.push('disposable-email');
          break;
        }
      }
      break;
  }

  return tags;
}

/**
 * Batch validate multiple IOCs
 */
export function batchValidateIOCs(inputs: string[]): ValidationResult[] {
  return inputs.map(input => validateIOC(input));
}

/**
 * Format IOC for display
 */
export function formatIOC(value: string, type: IOCType): string {
  switch (type) {
    case IOCType.IP:
      return value; // Already normalized
    case IOCType.DOMAIN:
      return value;
    case IOCType.HASH:
      // Add spacing for readability
      if (value.length === 32) return value; // MD5
      if (value.length === 40) return value; // SHA1
      if (value.length === 64) return value; // SHA256
      return value;
    case IOCType.URL:
      return value;
    case IOCType.EMAIL:
      return value;
    default:
      return value;
  }
}

/**
 * Get type name from IOCType enum
 */
export function getTypeName(type: IOCType): string {
  const names: Record<IOCType, string> = {
    [IOCType.IP]: 'IP Address',
    [IOCType.DOMAIN]: 'Domain',
    [IOCType.HASH]: 'File Hash',
    [IOCType.URL]: 'URL',
    [IOCType.EMAIL]: 'Email'
  };
  return names[type];
}

/**
 * Get type icon from IOCType enum
 */
export function getTypeIcon(type: IOCType): string {
  const icons: Record<IOCType, string> = {
    [IOCType.IP]: '🔢',
    [IOCType.DOMAIN]: '🌐',
    [IOCType.HASH]: '🔏',
    [IOCType.URL]: '🔗',
    [IOCType.EMAIL]: '✉️'
  };
  return icons[type];
}

/**
 * Check if value looks like a specific type (loose validation)
 */
export function looksLike(value: string, type: IOCType): boolean {
  const lower = value.toLowerCase();
  
  switch (type) {
    case IOCType.IP:
      return /^\d{1,3}\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(lower);
    case IOCType.DOMAIN:
      return /^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.[a-z]{2,}$/.test(lower);
    case IOCType.HASH:
      return /^[a-f0-9]{32,128}$/.test(lower);
    case IOCType.URL:
      return lower.startsWith('http://') || lower.startsWith('https://') || /www\./.test(lower);
    case IOCType.EMAIL:
      return /@/.test(lower);
    default:
      return false;
  }
}
