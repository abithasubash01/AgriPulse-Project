/**
 * Unit and integration tests for AI controller and disease detection endpoints.
 */

const request = require('supertest');
const app = require('../app');
const aiService = require('../services/ai.service');

// Mock aiService for deterministic testing
jest.mock('../services/ai.service');

describe('AI Disease Scanner & Agronomy Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/ai/disease-detect', () => {
    it('should return 400 if no image file or imageUrl is provided', async () => {
      const res = await request(app)
        .post('/api/ai/disease-detect')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toMatch(/upload an image file/i);
    });

    it('should successfully detect disease when a valid image file is uploaded', async () => {
      const mockDiagnosis = {
        diagnosisId: 'diag-12345678',
        isPlantOrCrop: true,
        crop: 'Tomato',
        isHealthy: false,
        diseaseName: 'Early Blight (Alternaria solani)',
        severity: 'Moderate',
        confidenceScore: '94%',
        confidencePercent: 94,
        explanation: 'Concentric brown rings with yellow halo observed on leaf.',
        visibleSymptoms: ['Concentric dark spots on leaf', 'Yellowing around spot margins'],
        remedies: {
          organic: 'Spray Neem Seed Kernel Extract (NSKE 5%).',
          chemical: 'Apply Mancozeb 75% WP @ 2.5g/L.',
        },
        preventiveMeasures: ['Avoid overhead watering', 'Rotate crops'],
        scannedImageUrl: 'https://res.cloudinary.com/agripulse/image/upload/sample.jpg',
        scannedAt: new Date().toISOString(),
        expertHelpline: '1800-180-1551 (Kisan Call Center)',
        disclaimer: 'AI-assisted diagnosis.',
      };

      aiService.detectCropDisease.mockResolvedValue(mockDiagnosis);

      // Create a dummy 1x1 png image buffer for multipart upload
      const testBuffer = Buffer.from(
        'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        'base64'
      );

      const res = await request(app)
        .post('/api/ai/disease-detect')
        .attach('image', testBuffer, 'leaf.png')
        .field('crop', 'Tomato');

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.diseaseName).toBe('Early Blight (Alternaria solani)');
      expect(res.body.data.confidenceScore).toBe('94%');
      expect(res.body.data.remedies.organic).toBeDefined();
      expect(res.body.data.remedies.chemical).toBeDefined();
    });

    it('should handle non-plant image gracefully', async () => {
      const nonPlantResult = {
        diagnosisId: 'diag-nonplant',
        isPlantOrCrop: false,
        crop: 'Unknown Object',
        diseaseName: 'No Plant/Leaf Detected',
        severity: 'N/A',
        confidenceScore: '0%',
        explanation: 'The uploaded image does not appear to contain a crop leaf.',
        visibleSymptoms: ['No plant foliage detected'],
        remedies: { organic: 'Upload clear photo', chemical: 'None' },
        preventiveMeasures: ['Ensure clear focus'],
      };

      aiService.detectCropDisease.mockResolvedValue(nonPlantResult);

      const testBuffer = Buffer.from('dummy-image');
      const res = await request(app)
        .post('/api/ai/disease-detect')
        .attach('image', testBuffer, 'random.jpg');

      expect(res.statusCode).toBe(200);
      expect(res.body.data.isPlantOrCrop).toBe(false);
      expect(res.body.data.diseaseName).toBe('No Plant/Leaf Detected');
    });
  });

  describe('GET /api/ai/price-predict', () => {
    it('should return price forecast for given commodity', async () => {
      const res = await request(app)
        .get('/api/ai/price-predict')
        .query({ commodity: 'Tomato', district: 'Nashik' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.forecast).toBeDefined();
      expect(Array.isArray(res.body.data.forecast)).toBe(true);
    });
  });

  describe('POST /api/ai/chatbot', () => {
    it('should return chatbot agronomy response', async () => {
      const res = await request(app)
        .post('/api/ai/chatbot')
        .send({ message: 'What fertilizer should I use for wheat?', crop: 'Wheat' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.reply).toBeDefined();
    });
  });
});
