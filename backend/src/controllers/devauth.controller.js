/**
 * Dev-only auth controller – bypasses Firebase OTP and DB for local testing.
 * Only active when NODE_ENV=development.
 *
 * POST /api/auth/dev-login
 *   Body: { phone, name, role }
 *   Returns: { accessToken, user }
 */

const { generateTokenPair } = require('../helpers/jwt');
const env = require('../config/env');
const { prisma } = require('../config/database');
const logger = require('../utils/logger');

// In-memory demo users – mirrors the seed data in prisma/seed.js
const DEMO_USERS = [
  {
    id: 'demo-farmer-1',
    phone: '+919876543210',
    name: 'Ramesh Patel',
    role: 'farmer',
    district: 'Ahmedabad',
    state: 'Gujarat',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-farmer-2',
    phone: '+919876543211',
    name: 'Suresh Kumar',
    role: 'farmer',
    district: 'Nashik',
    state: 'Maharashtra',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-farmer-3',
    phone: '+919876543212',
    name: 'Gurpreet Singh',
    role: 'farmer',
    district: 'Ludhiana',
    state: 'Punjab',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-buyer-1',
    phone: '+919123456780',
    name: 'Priya Sharma',
    role: 'buyer',
    district: 'Mumbai',
    state: 'Maharashtra',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
  {
    id: 'demo-buyer-2',
    phone: '+919123456781',
    name: 'Apex Agro Food Processors',
    role: 'buyer',
    district: 'Ahmedabad',
    state: 'Gujarat',
    isActive: true,
    createdAt: new Date().toISOString(),
  },
];

// Registry of dynamically registered users during this server session
const sessionUsers = [];

class DevAuthController {
  /**
   * POST /api/auth/dev-login
   * Accepts { phone, name, role } — no OTP needed.
   * If the phone matches a demo user, logs them in.
   * If it's a new phone, registers them on-the-fly (session-only).
   */
  async devLogin(req, res) {
    if (env.NODE_ENV !== 'development') {
      return res.status(403).json({
        success: false,
        message: 'Dev login is only available in development mode.',
      });
    }

    const { phone, name, role = 'farmer' } = req.body;

    if (!phone || !/^[0-9]{10}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 10-digit phone number.',
      });
    }

    const normalizedPhone = `+91${phone}`;

    // 1. First, check if user exists in real database
    let dbUser = null;
    try {
      if (prisma && typeof prisma.user?.findFirst === 'function') {
        dbUser = await prisma.user.findFirst({
          where: {
            OR: [
              { phone: normalizedPhone },
              { phone: phone },
            ],
          },
        });
      }
    } catch (dbErr) {
      logger.debug(`Prisma dev-login user lookup skipped: ${dbErr.message}`);
    }

    let user;

    if (dbUser) {
      user = {
        id: dbUser.id,
        phone: dbUser.phone,
        name: dbUser.name || name || 'Demo User',
        role: dbUser.role || role,
        district: dbUser.district || null,
        state: dbUser.state || null,
        isActive: dbUser.isActive,
        createdAt: dbUser.createdAt,
      };
    } else {
      // Look for an existing demo or session user
      user =
        DEMO_USERS.find((u) => u.phone === normalizedPhone) ||
        sessionUsers.find((u) => u.phone === normalizedPhone);

      // If not found, create a new session-level user
      if (!user) {
        if (!name || !name.trim()) {
          return res.status(400).json({
            success: false,
            message: 'New user: please provide a name.',
          });
        }

        user = {
          id: `session-${Date.now()}`,
          phone: normalizedPhone,
          name: name.trim(),
          role: ['farmer', 'buyer', 'admin'].includes(role) ? role : 'farmer',
          district: null,
          state: null,
          isActive: true,
          createdAt: new Date().toISOString(),
        };

        sessionUsers.push(user);
      }

      // Try to create in DB so foreign keys work if DB is connected
      try {
        if (prisma && typeof prisma.user?.create === 'function') {
          const created = await prisma.user.create({
            data: {
              phone: normalizedPhone,
              name: user.name,
              role: user.role,
              district: user.district,
              state: user.state,
            },
          });
          user.id = created.id;
        }
      } catch (createErr) {
        // If already exists or DB offline, continue with in-memory user
      }
    }

    const tokens = generateTokenPair(user);

    return res.status(200).json({
      success: true,
      message: `[DEV] Logged in as ${user.name} (${user.role})`,
      data: {
        user,
        accessToken: tokens.accessToken,
      },
    });
  }

  /**
   * GET /api/auth/dev-users
   * Lists all available demo accounts for easy reference.
   */
  listDevUsers(req, res) {
    if (env.NODE_ENV !== 'development') {
      return res.status(403).json({ success: false, message: 'Dev only.' });
    }

    return res.status(200).json({
      success: true,
      data: {
        demoUsers: DEMO_USERS.map(({ id, phone, name, role, district, state }) => ({
          id,
          phone: phone.replace('+91', ''),
          name,
          role,
          district,
          state,
        })),
        sessionUsers: sessionUsers.map(({ id, phone, name, role }) => ({
          id,
          phone: phone.replace('+91', ''),
          name,
          role,
        })),
      },
    });
  }
}

module.exports = new DevAuthController();
