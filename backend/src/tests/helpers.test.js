/**
 * Unit tests for helper modules: JWT, Pagination, Distance, Password.
 */

// ─── JWT Helper Tests ────────────────────────────────────────
const jwt = require('jsonwebtoken');
const { generateAccessToken, generateRefreshToken, verifyToken, generateTokenPair } = require('../helpers/jwt');

describe('JWT Helper', () => {
  const mockUser = { id: 'user-123', role: 'farmer', phone: '+919876543210' };

  describe('generateAccessToken', () => {
    it('should generate a valid JWT access token', () => {
      const token = generateAccessToken({ id: mockUser.id, role: mockUser.role, phone: mockUser.phone });
      expect(token).toBeDefined();
      expect(typeof token).toBe('string');

      const decoded = jwt.decode(token);
      expect(decoded.id).toBe('user-123');
      expect(decoded.role).toBe('farmer');
      expect(decoded.phone).toBe('+919876543210');
    });

    it('should include an expiry time', () => {
      const token = generateAccessToken({ id: mockUser.id });
      const decoded = jwt.decode(token);
      expect(decoded.exp).toBeDefined();
    });
  });

  describe('generateRefreshToken', () => {
    it('should generate a valid JWT refresh token', () => {
      const token = generateRefreshToken({ id: mockUser.id });
      expect(token).toBeDefined();
      const decoded = jwt.decode(token);
      expect(decoded.id).toBe('user-123');
    });
  });

  describe('verifyToken', () => {
    it('should verify a valid token and return payload', () => {
      const token = generateAccessToken({ id: mockUser.id, role: 'farmer', phone: '+919876543210' });
      const decoded = verifyToken(token);
      expect(decoded.id).toBe('user-123');
      expect(decoded.role).toBe('farmer');
    });

    it('should throw on an invalid token', () => {
      expect(() => verifyToken('invalid-token-string')).toThrow();
    });

    it('should throw on a tampered token', () => {
      const token = generateAccessToken({ id: mockUser.id });
      const tampered = token.slice(0, -5) + 'XXXXX';
      expect(() => verifyToken(tampered)).toThrow();
    });
  });

  describe('generateTokenPair', () => {
    it('should return both accessToken and refreshToken', () => {
      const pair = generateTokenPair(mockUser);
      expect(pair.accessToken).toBeDefined();
      expect(pair.refreshToken).toBeDefined();
      expect(typeof pair.accessToken).toBe('string');
      expect(typeof pair.refreshToken).toBe('string');
    });

    it('access and refresh tokens should be different', () => {
      const pair = generateTokenPair(mockUser);
      expect(pair.accessToken).not.toBe(pair.refreshToken);
    });
  });
});

// ─── Pagination Helper Tests ─────────────────────────────────
const { parsePagination, buildPaginationMeta } = require('../helpers/pagination');

describe('Pagination Helper', () => {
  describe('parsePagination', () => {
    it('should return defaults for empty query', () => {
      const result = parsePagination({});
      expect(result.page).toBe(1);
      expect(result.limit).toBeGreaterThan(0);
      expect(result.skip).toBe(0);
    });

    it('should parse valid page and limit', () => {
      const result = parsePagination({ page: '3', limit: '20' });
      expect(result.page).toBe(3);
      expect(result.limit).toBe(20);
      expect(result.skip).toBe(40); // (3-1) * 20
    });

    it('should clamp page to 1 if negative', () => {
      const result = parsePagination({ page: '-5', limit: '10' });
      expect(result.page).toBe(1);
    });

    it('should clamp limit to MAX_PAGE_SIZE', () => {
      const result = parsePagination({ page: '1', limit: '9999' });
      expect(result.limit).toBeLessThanOrEqual(100); // MAX_PAGE_SIZE
    });

    it('should handle non-numeric strings gracefully', () => {
      const result = parsePagination({ page: 'abc', limit: 'xyz' });
      expect(result.page).toBe(1);
      expect(result.limit).toBeGreaterThan(0);
    });
  });

  describe('buildPaginationMeta', () => {
    it('should build correct metadata', () => {
      const meta = buildPaginationMeta(100, 1, 10);
      expect(meta.total).toBe(100);
      expect(meta.totalPages).toBe(10);
      expect(meta.hasNext).toBe(true);
      expect(meta.hasPrev).toBe(false);
    });

    it('should report no next on last page', () => {
      const meta = buildPaginationMeta(25, 3, 10);
      expect(meta.totalPages).toBe(3);
      expect(meta.hasNext).toBe(false);
      expect(meta.hasPrev).toBe(true);
    });

    it('should handle zero total records', () => {
      const meta = buildPaginationMeta(0, 1, 10);
      expect(meta.totalPages).toBe(0);
      expect(meta.hasNext).toBe(false);
      expect(meta.hasPrev).toBe(false);
    });

    it('should handle single page result', () => {
      const meta = buildPaginationMeta(5, 1, 10);
      expect(meta.totalPages).toBe(1);
      expect(meta.hasNext).toBe(false);
      expect(meta.hasPrev).toBe(false);
    });
  });
});

// ─── Distance / Haversine Helper Tests ──────────────────────
const { haversineDistance, estimateTransportCost, calculateNetProfit } = require('../helpers/distance');

describe('Distance Helper', () => {
  describe('haversineDistance', () => {
    it('should return 0 for identical coordinates', () => {
      const dist = haversineDistance(19.9975, 73.7898, 19.9975, 73.7898);
      expect(dist).toBeCloseTo(0, 1);
    });

    it('should calculate correct distance between Nashik and Pune (~210 km)', () => {
      // Nashik: 19.9975, 73.7898 | Pune: 18.5204, 73.8567
      const dist = haversineDistance(19.9975, 73.7898, 18.5204, 73.8567);
      expect(dist).toBeGreaterThan(150);
      expect(dist).toBeLessThan(250);
    });

    it('should calculate correct distance between Mumbai and Delhi (~1150 km)', () => {
      const dist = haversineDistance(19.0760, 72.8777, 28.6139, 77.2090);
      expect(dist).toBeGreaterThan(1000);
      expect(dist).toBeLessThan(1300);
    });

    it('should be commutative (A→B = B→A)', () => {
      const d1 = haversineDistance(19.9975, 73.7898, 18.5204, 73.8567);
      const d2 = haversineDistance(18.5204, 73.8567, 19.9975, 73.7898);
      expect(d1).toBeCloseTo(d2, 5);
    });
  });

  describe('estimateTransportCost', () => {
    it('should return a positive cost for positive inputs', () => {
      const cost = estimateTransportCost(100, 5);
      expect(cost).toBeGreaterThan(0);
    });

    it('should return 0 for 0 distance', () => {
      const cost = estimateTransportCost(0, 10);
      expect(cost).toBe(0);
    });

    it('should scale linearly with distance', () => {
      const cost1 = estimateTransportCost(100, 1);
      const cost2 = estimateTransportCost(200, 1);
      expect(cost2).toBe(cost1 * 2);
    });
  });

  describe('calculateNetProfit', () => {
    it('should calculate profit correctly', () => {
      // price 3000/quintal, 10 quintals, transport cost 5000
      const profit = calculateNetProfit(3000, 10, 5000);
      expect(profit).toBe(25000); // 30000 - 5000
    });

    it('should handle negative profit (loss)', () => {
      const profit = calculateNetProfit(100, 1, 500);
      expect(profit).toBe(-400);
    });
  });
});

// ─── Password Helper Tests ──────────────────────────────────
const { hashPassword, comparePassword } = require('../helpers/password');

describe('Password Helper', () => {
  it('should hash a password to a bcrypt string', async () => {
    const hash = await hashPassword('testpass123');
    expect(hash).toBeDefined();
    expect(hash).not.toBe('testpass123');
    expect(hash.startsWith('$2')).toBe(true); // bcrypt prefix
  });

  it('should verify a correct password', async () => {
    const hash = await hashPassword('mySecretPassword');
    const isMatch = await comparePassword('mySecretPassword', hash);
    expect(isMatch).toBe(true);
  });

  it('should reject an incorrect password', async () => {
    const hash = await hashPassword('correctPassword');
    const isMatch = await comparePassword('wrongPassword', hash);
    expect(isMatch).toBe(false);
  });

  it('should generate different hashes for the same password (salt)', async () => {
    const hash1 = await hashPassword('samepass');
    const hash2 = await hashPassword('samepass');
    expect(hash1).not.toBe(hash2);
  });
});
