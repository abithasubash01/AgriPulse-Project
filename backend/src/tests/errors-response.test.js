/**
 * Unit tests for custom error classes and response utilities.
 */

const {
  AppError,
  BadRequestError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  ValidationError,
  TooManyRequestsError,
  NotImplementedError,
} = require('../utils/errors');

describe('Custom Error Classes', () => {
  describe('AppError', () => {
    it('should create an error with default status 500', () => {
      const err = new AppError('Something broke');
      expect(err.message).toBe('Something broke');
      expect(err.statusCode).toBe(500);
      expect(err.isOperational).toBe(true);
      expect(err.name).toBe('AppError');
      expect(err instanceof Error).toBe(true);
    });

    it('should accept custom status code', () => {
      const err = new AppError('Custom error', 418);
      expect(err.statusCode).toBe(418);
    });
  });

  describe('BadRequestError', () => {
    it('should have status 400', () => {
      const err = new BadRequestError('Invalid input');
      expect(err.statusCode).toBe(400);
      expect(err.message).toBe('Invalid input');
      expect(err.name).toBe('BadRequestError');
    });

    it('should have default message', () => {
      const err = new BadRequestError();
      expect(err.message).toBe('Bad request');
    });
  });

  describe('UnauthorizedError', () => {
    it('should have status 401', () => {
      const err = new UnauthorizedError();
      expect(err.statusCode).toBe(401);
      expect(err.message).toBe('Unauthorized');
    });
  });

  describe('ForbiddenError', () => {
    it('should have status 403', () => {
      const err = new ForbiddenError('No access');
      expect(err.statusCode).toBe(403);
    });
  });

  describe('NotFoundError', () => {
    it('should have status 404', () => {
      const err = new NotFoundError('User not found');
      expect(err.statusCode).toBe(404);
      expect(err.message).toBe('User not found');
    });
  });

  describe('ConflictError', () => {
    it('should have status 409', () => {
      const err = new ConflictError('Already exists');
      expect(err.statusCode).toBe(409);
    });
  });

  describe('ValidationError', () => {
    it('should have status 422 with errors array', () => {
      const errors = [{ field: 'name', message: 'is required' }];
      const err = new ValidationError('Validation failed', errors);
      expect(err.statusCode).toBe(422);
      expect(err.errors).toEqual(errors);
    });

    it('should default to empty errors array', () => {
      const err = new ValidationError();
      expect(err.errors).toEqual([]);
    });
  });

  describe('TooManyRequestsError', () => {
    it('should have status 429', () => {
      const err = new TooManyRequestsError();
      expect(err.statusCode).toBe(429);
    });
  });

  describe('NotImplementedError', () => {
    it('should have status 501', () => {
      const err = new NotImplementedError();
      expect(err.statusCode).toBe(501);
    });
  });

  describe('Error inheritance', () => {
    it('all custom errors should be instances of AppError and Error', () => {
      const errors = [
        new BadRequestError(),
        new UnauthorizedError(),
        new ForbiddenError(),
        new NotFoundError(),
        new ConflictError(),
        new ValidationError(),
        new TooManyRequestsError(),
        new NotImplementedError(),
      ];

      errors.forEach((err) => {
        expect(err instanceof AppError).toBe(true);
        expect(err instanceof Error).toBe(true);
        expect(err.isOperational).toBe(true);
      });
    });
  });
});

// ─── Response Utility Tests ──────────────────────────────────
const { successResponse, errorResponse } = require('../utils/response');

describe('Response Utilities', () => {
  let mockRes;

  beforeEach(() => {
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    };
  });

  describe('successResponse', () => {
    it('should send 200 with success body by default', () => {
      successResponse(mockRes, { message: 'All good', data: { id: 1 } });

      expect(mockRes.status).toHaveBeenCalledWith(200);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          message: 'All good',
          data: { id: 1 },
        })
      );
    });

    it('should use custom status code', () => {
      successResponse(mockRes, { message: 'Created', statusCode: 201 });
      expect(mockRes.status).toHaveBeenCalledWith(201);
    });

    it('should include pagination when provided', () => {
      const pagination = { page: 1, limit: 10, total: 50, totalPages: 5 };
      successResponse(mockRes, { message: 'OK', pagination });

      const body = mockRes.json.mock.calls[0][0];
      expect(body.pagination).toEqual(pagination);
    });

    it('should not include pagination key when not provided', () => {
      successResponse(mockRes, { message: 'OK', data: [] });
      const body = mockRes.json.mock.calls[0][0];
      expect(body.pagination).toBeUndefined();
    });
  });

  describe('errorResponse', () => {
    it('should send 500 with error body by default', () => {
      errorResponse(mockRes, { message: 'Something went wrong' });

      expect(mockRes.status).toHaveBeenCalledWith(500);
      expect(mockRes.json).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          message: 'Something went wrong',
        })
      );
    });

    it('should use custom status code', () => {
      errorResponse(mockRes, { message: 'Not found', statusCode: 404 });
      expect(mockRes.status).toHaveBeenCalledWith(404);
    });
  });
});
