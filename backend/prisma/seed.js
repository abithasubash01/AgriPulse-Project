/**
 * Database Seed Script for AgriPulse
 * Seeds initial users (farmers, buyers, admin), crop listings, mandi prices, and requirements.
 */

const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting AgriPulse database seeding...');

  // Hash a standard password for demo users
  const passwordHash = await bcrypt.hash('AgriPulse@2026', 10);

  // ─── 1. Create Demo Users ──────────────────────────────────────────
  const farmer1 = await prisma.user.upsert({
    where: { phone: '9876543210' },
    update: {},
    create: {
      phone: '9876543210',
      name: 'Ramesh Patel',
      email: 'ramesh.farmer@agripulse.in',
      role: 'farmer',
      passwordHash,
      district: 'Ahmedabad',
      state: 'Gujarat',
    },
  });

  const farmer2 = await prisma.user.upsert({
    where: { phone: '9876543211' },
    update: {},
    create: {
      phone: '9876543211',
      name: 'Suresh Kumar',
      email: 'suresh.farmer@agripulse.in',
      role: 'farmer',
      passwordHash,
      district: 'Nashik',
      state: 'Maharashtra',
    },
  });

  const farmer3 = await prisma.user.upsert({
    where: { phone: '9876543212' },
    update: {},
    create: {
      phone: '9876543212',
      name: 'Gurpreet Singh',
      email: 'gurpreet.farmer@agripulse.in',
      role: 'farmer',
      passwordHash,
      district: 'Ludhiana',
      state: 'Punjab',
    },
  });

  const buyer1 = await prisma.user.upsert({
    where: { phone: '9123456780' },
    update: {},
    create: {
      phone: '9123456780',
      name: 'Priya Sharma (GreenGrocers Ltd)',
      email: 'priya.buyer@agripulse.in',
      role: 'buyer',
      passwordHash,
      district: 'Mumbai',
      state: 'Maharashtra',
    },
  });

  const buyer2 = await prisma.user.upsert({
    where: { phone: '9123456781' },
    update: {},
    create: {
      phone: '9123456781',
      name: 'Apex Agro Food Processors',
      email: 'procurement@apexagro.com',
      role: 'buyer',
      passwordHash,
      district: 'Ahmedabad',
      state: 'Gujarat',
    },
  });

  const admin = await prisma.user.upsert({
    where: { phone: '9000000000' },
    update: {},
    create: {
      phone: '9000000000',
      name: 'AgriPulse Admin',
      email: 'admin@agripulse.in',
      role: 'admin',
      passwordHash,
      district: 'Delhi',
      state: 'Delhi',
    },
  });

  console.log(`✓ Seeded users: ${farmer1.name}, ${farmer2.name}, ${farmer3.name}, ${buyer1.name}, ${buyer2.name}`);

  // ─── 2. Create Crop Listings ───────────────────────────────────────
  const listingsData = [
    {
      farmerId: farmer1.id,
      cropName: 'Cotton',
      commodity: 'Cotton',
      variety: 'Shankar-6',
      quantity: 50, // quintals (5000 kg)
      unit: 'quintal',
      qualityGrade: 'A Grade',
      expectedPrice: 7200, // per quintal (₹72/kg)
      description: 'Organic Shankar-6 cotton, freshly harvested, clean and graded with low moisture content.',
      district: 'Ahmedabad',
      state: 'Gujarat',
      farmLatitude: 23.0225,
      farmLongitude: 72.5714,
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer1.id,
      cropName: 'Wheat',
      commodity: 'Wheat',
      variety: 'Lokwan',
      quantity: 80, // quintals (8000 kg)
      unit: 'quintal',
      qualityGrade: 'A Grade',
      expectedPrice: 2450, // per quintal (₹24.5/kg)
      description: 'Golden Lokwan premium wheat, moisture < 11%, sorted and bagged.',
      district: 'Ahmedabad',
      state: 'Gujarat',
      farmLatitude: 23.0225,
      farmLongitude: 72.5714,
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer2.id,
      cropName: 'Onion',
      commodity: 'Onion',
      variety: 'Red Nasik',
      quantity: 120, // quintals (12000 kg)
      unit: 'quintal',
      qualityGrade: 'A Grade',
      expectedPrice: 2800, // per quintal (₹28/kg)
      description: 'Medium to large size red onions, excellent shelf life, cured and packed in mesh bags.',
      district: 'Nashik',
      state: 'Maharashtra',
      farmLatitude: 19.9975,
      farmLongitude: 73.7898,
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer2.id,
      cropName: 'Tomato',
      commodity: 'Tomato',
      variety: 'Hybrid Vaishali',
      quantity: 40, // quintals (4000 kg)
      unit: 'quintal',
      qualityGrade: 'Export Grade',
      expectedPrice: 2200, // per quintal (₹22/kg)
      description: 'Firm, glossy hybrid tomatoes, uniform size and red ripeness. Suitable for long transit.',
      district: 'Nashik',
      state: 'Maharashtra',
      farmLatitude: 19.9975,
      farmLongitude: 73.7898,
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer3.id,
      cropName: 'Basmati Rice',
      commodity: 'Paddy(Dhan)',
      variety: '1121 Pusa Basmati',
      quantity: 150, // quintals (15000 kg)
      unit: 'quintal',
      qualityGrade: 'Premium',
      expectedPrice: 4200, // per quintal (₹42/kg)
      description: 'Extra long grain 1121 Basmati paddy, aged grain with excellent aroma.',
      district: 'Ludhiana',
      state: 'Punjab',
      farmLatitude: 30.9010,
      farmLongitude: 75.8573,
      availabilityStatus: 'available',
    },
    {
      farmerId: farmer3.id,
      cropName: 'Mustard Seed',
      commodity: 'Mustard',
      variety: 'Pusa Bold',
      quantity: 60,
      unit: 'quintal',
      qualityGrade: 'A Grade',
      expectedPrice: 5600,
      description: 'High oil content (42%) mustard seeds, cleaned and machine filtered.',
      district: 'Ludhiana',
      state: 'Punjab',
      farmLatitude: 30.9010,
      farmLongitude: 75.8573,
      availabilityStatus: 'available',
    },
  ];

  for (const listing of listingsData) {
    const existing = await prisma.cropListing.findFirst({
      where: { farmerId: listing.farmerId, cropName: listing.cropName },
    });
    if (!existing) {
      await prisma.cropListing.create({ data: listing });
    }
  }

  console.log(`✓ Seeded ${listingsData.length} crop listings`);

  // ─── 3. Seed Mandi Prices ──────────────────────────────────────────
  const mandiData = [
    { state: 'Gujarat', district: 'Ahmedabad', market: 'Ahmedabad APMC', commodity: 'Wheat', variety: 'Lokwan', arrivalDate: '07/09/2026', minPrice: 2300, maxPrice: 2550, modalPrice: 2450 },
    { state: 'Gujarat', district: 'Ahmedabad', market: 'Ahmedabad APMC', commodity: 'Cotton', variety: 'Shankar-6', arrivalDate: '07/09/2026', minPrice: 6800, maxPrice: 7400, modalPrice: 7200 },
    { state: 'Maharashtra', district: 'Nashik', market: 'Lasalgaon APMC', commodity: 'Onion', variety: 'Red Nasik', arrivalDate: '07/09/2026', minPrice: 2500, maxPrice: 3100, modalPrice: 2800 },
    { state: 'Maharashtra', district: 'Nashik', market: 'Pimpalgaon APMC', commodity: 'Tomato', variety: 'Hybrid', arrivalDate: '07/09/2026', minPrice: 1900, maxPrice: 2400, modalPrice: 2200 },
    { state: 'Punjab', district: 'Ludhiana', market: 'Khanna APMC', commodity: 'Paddy(Dhan)', variety: 'Basmati 1121', arrivalDate: '07/09/2026', minPrice: 3900, maxPrice: 4400, modalPrice: 4200 },
    { state: 'Punjab', district: 'Ludhiana', market: 'Ludhiana APMC', commodity: 'Mustard', variety: 'Pusa Bold', arrivalDate: '07/09/2026', minPrice: 5300, maxPrice: 5800, modalPrice: 5600 },
  ];

  for (const m of mandiData) {
    const existing = await prisma.mandiPrice.findFirst({
      where: { market: m.market, commodity: m.commodity },
    });
    if (!existing) {
      await prisma.mandiPrice.create({ data: m });
    }
  }

  console.log(`✓ Seeded ${mandiData.length} mandi price records`);

  // ─── 4. Seed Buyer Requirements & Purchase Requests ────────────────
  const req1 = await prisma.buyerRequirement.create({
    data: {
      buyerId: buyer1.id,
      crop: 'Onion',
      variety: 'Red Nasik',
      quantityKg: 10000,
      maxPricePerKg: 30,
      location: 'Nashik, Maharashtra',
      district: 'Nashik',
      state: 'Maharashtra',
      maxDistanceKm: 60,
      notes: 'Need export quality dry onions delivered within 10 days.',
      status: 'Active',
      matchedQtyKg: 4000,
      farmerCount: 1,
    },
  });

  const req2 = await prisma.buyerRequirement.create({
    data: {
      buyerId: buyer2.id,
      crop: 'Wheat',
      variety: 'Lokwan',
      quantityKg: 5000,
      maxPricePerKg: 26,
      location: 'Ahmedabad, Gujarat',
      district: 'Ahmedabad',
      state: 'Gujarat',
      maxDistanceKm: 50,
      notes: 'Looking for Lokwan grade wheat for flour milling.',
      status: 'Active',
      matchedQtyKg: 5000,
      farmerCount: 1,
    },
  });

  console.log(`✓ Seeded buyer requirements: ${req1.id}, ${req2.id}`);

  console.log('✅ AgriPulse Database Seeding Complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seeding failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
