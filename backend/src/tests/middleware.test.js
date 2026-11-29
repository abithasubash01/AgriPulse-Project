/**
 * Unit tests for Middleware: Auth, Role, Error Handler, Rate Limiter.
 */

const { authenticate, optionalAuth } = require('../middlewares/auth');
const { authorize } = require('../middlewares/role');
const { errorHandler, notFoundHandler } = require('../middlewares/errorHandler');
const { generateAccessToken } = require('../helpers/jwt');
const { AppError, ForbiddenError } = require('../utils/errors');

describe('Auth Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { headers: {} };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    next = jest.fn();
  });

  describe('authenticate', () => {
    it('should call next() with valid Bearer token', () => {
      const token = generateAccessToken({ id: 'user-1', role: 'farmer', phone: '+919000000000' });
      req.headers.authorization = `Bearer ${token}`;

      authenticate(req, res, next);

      expect(next).toHaveBeenCalledWith();
      expect(req.user).toBeDefined();
      expect(req.user.id).toBe('user-1');
      expect(req.user.role).toBe('farmer');
    });

    it('should call next(error) when no Authorization header', () => {
      authenticate(req, res, next);

      expect(next).toHaveBeenCalled();
      const errorArg = next.mock.calls[0][0];
      expect(errorArg).toBeDefined();
      expect(errorArg.statusCode).toBe(401);
    });

    it('should call next(error) when Authorization header has no Bearer prefix', () => {
      req.headers.authorization = 'Token some-random-token';

      authenticate(req, res, next);

      const errorArg = next.mock.calls[0][0];
      expect(errorArg.statusCode).toBe(401);
    });

    it('should call next(error) for an invalid token', () => {
      req.headers.authorization = 'Bearer invalid-jwt-token';

      authenticate(req, res, next);

      const errorArg = next.mock.calls[0][0];
      expect(errorArg).toBeDefined();
    });
  });

  describe('optionalAuth', () => {
    it('should set req.user if valid token is present', () => {
      const token = generateAccessToken({ id: 'user-2', role: 'buyer', phone: '+919000000001' });
      req.headers.authorization = `Bearer ${token}`;

      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(req.user).toBeDefined();
      expect(req.user.id).toBe('user-2');
    });

    it('should proceed without error if no token present', () => {
      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(req.user).toBeUndefined();
    });

    it('should proceed without error if token is invalid', () => {
      req.headers.authorization = 'Bearer bad-token';

      optionalAuth(req, res, next);

      expect(next).toHaveBeenCalled();
      expect(req.user).toBeUndefined();
    });
  });
});

describe('Role Middleware (authorize)', () => {
  let req, res, next;

  beforeEach(() => {
    req = { user: {} };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    next = jest.fn();
  });

  it('should call next() when user has the required role', () => {
    req.user.role = 'farmer';
    const middleware = authorize('farmer', 'admin');

    middleware(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });

  it('should call next(error) when user lacks the required role', () => {
    req.user.role = 'buyer';
    const middleware = authorize('farmer', 'admin');

    middleware(req, res, next);

    const errorArg = next.mock.calls[0][0];
    expect(errorArg).toBeDefined();
    expect(errorArg.statusCode).toBe(403);
  });
});

describe('Error Handler Middleware', () => {
  let req, res, next;

  beforeEach(() => {
    req = { method: 'GET', originalUrl: '/test', ip: '127.0.0.1' };
    res = { status: jest.fn().mockReturnThis(), json: jest.fn() };
    next = jest.fn();
  });

  it('should handle operational AppError with correct status', () => {
    const err = new AppError('Bad input', 400);
    err.isOperational = true;

    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: 'Bad input',
      })
    );
  });

  it('should mask non-operational error messages', () => {
    const err = new Error('Internal crash');
    // non-operational errors should show generic message
    errorHandler(err, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    const body = res.json.mock.calls[0][0];
    expect(body.success).toBe(false);
    expect(body.message).toBe('Internal server error');
  });

  it('should include validation errors if present', () => {
    const err = new AppError('Validation failed', 422);
    err.isOperational = true;
    err.errors = [{ field: 'name', message: 'required' }];

    errorHandler(err, req, res, next);

    const body = res.json.mock.calls[0][0];
    expect(body.errors).toBeDefined();
    expect(body.errors[0].field).toBe('name');
  });
});

describe('Not Found Handler', () => {
  it('should return 404 for unmatched routes', () => {
    const req = { method: 'GET', originalUrl: '/api/nonexistent' };
    const res = { status: jest.fn().mockReturnThis(), json: jest.fn() };

    notFoundHandler(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        success: false,
        message: expect.stringContaining('/api/nonexistent'),
      })
    );
  });
});
