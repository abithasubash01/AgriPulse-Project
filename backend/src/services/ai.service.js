/**
 * AI Service – Handles Gemini Vision plant disease diagnosis and intelligent agronomy services.
 */

const axios = require('axios');
const env = require('../config/env');
const { uploadToCloudinary } = require('../config/cloudinary');
const { BadRequestError } = require('../utils/errors');
const logger = require('../utils/logger');

class AIService {
  /**
   * Analyze plant/crop leaf image for disease diagnosis using Gemini Vision.
   * @param {Buffer} imageBuffer - Image file buffer
   * @param {string} mimeType - Image MIME type (e.g. image/jpeg, image/png)
   * @param {object} metadata - Optional hints like crop name, district
   */
  async detectCropDisease(imageBuffer, mimeType = 'image/jpeg', metadata = {}) {
    if (!imageBuffer || !Buffer.isBuffer(imageBuffer)) {
      throw new BadRequestError('A valid crop/leaf image file is required for diagnosis.');
    }

    const apiKey = env.GEMINI_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;

    if (!apiKey) {
      throw new BadRequestError(
        'Gemini API key is not configured on the server. Please set GEMINI_API_KEY in the backend environment.'
      );
    }

    // Step 1: Upload image to Cloudinary for permanent storage & retrieval URL
    let scannedImageUrl = null;
    try {
      const cloudinaryResult = await uploadToCloudinary(imageBuffer, {
        folder: 'agripulse/diseases',
        publicId: `disease_scan_${Date.now()}`,
      });
      scannedImageUrl = cloudinaryResult.secure_url || cloudinaryResult.url;
    } catch (cloudErr) {
      logger.warn(`Cloudinary upload warning for disease scan: ${cloudErr.message}`);
    }

    // Step 2: Prepare Gemini Vision Request
    const base64Data = imageBuffer.toString('base64');
    const cropHint = metadata.crop ? `The farmer indicated the crop might be "${metadata.crop}".` : '';

    const prompt = `You are an expert plant pathologist and agronomist for AgriPulse (an Indian agricultural intelligence system).
Analyze this uploaded crop/leaf image carefully. ${cropHint}

Determine:
1. Is this actually an image of a plant, crop, leaf, fruit, or farm produce? If it is NOT a plant/crop (e.g., person, car, animal, indoor object), set "isPlantOrCrop": false.
2. If it is a plant/crop:
   - Identify the crop/plant species.
   - Determine if the plant is healthy or infected.
   - If infected, identify the specific disease, pest infestation, or nutrient deficiency (including scientific name).
   - Rate the severity level: "Healthy", "Mild (Monitor)", "Moderate", or "Severe (Immediate Action Required)".
   - Estimate diagnosis confidence percentage (e.g. 92%).
   - Describe visible visual symptoms observed in the image (e.g., lesions, chlorosis, pustules, leaf spot, necrosis).
   - Provide actionable, safe treatment recommendations suitable for Indian agricultural conditions, separating organic/biological remedies from approved chemical treatments.
   - Provide preventive agronomic measures for future crop cycles.
   - Provide a clear, concise summary explanation for the farmer.

Return ONLY a valid JSON object matching this exact structure without markdown backticks or commentary:
{
  "isPlantOrCrop": true,
  "crop": "Crop or Plant Name",
  "isHealthy": false,
  "diseaseName": "Disease Name (Scientific Name) or 'Healthy Plant'",
  "confidenceScore": "94%",
  "confidencePercent": 94,
  "severity": "Moderate",
  "explanation": "Summary of diagnosis and observations.",
  "visibleSymptoms": [
    "Specific symptom 1 observed on leaf",
    "Specific symptom 2"
  ],
  "remedies": {
    "organic": "Specific organic / bio-control treatment instructions (e.g., Neem oil, Trichoderma).",
    "chemical": "Specific approved chemical fungicide / pesticide dosage instructions."
  },
  "preventiveMeasures": [
    "Preventive practice 1",
    "Preventive practice 2"
  ],
  "disclaimer": "This is an AI-assisted diagnostic indication based on visual leaf characteristics. For definitive confirmation, consult your local Krishi Vigyan Kendra (KVK) or agricultural extension officer."
}`;

    // Step 3: Call Gemini Vision Model
    let analysisData = null;
    const modelsToTry = [
      'gemini-3.8-flash',
      'gemini-3.5-flash',
      'gemini-3.5-flash-lite',
      'gemini-flash-latest',
    ];
    let lastError = null;

    for (const model of modelsToTry) {
      try {
        const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
        const response = await axios.post(
          url,
          {
            contents: [
              {
                parts: [
                  { text: prompt },
                  {
                    inline_data: {
                      mime_type: mimeType,
                      data: base64Data,
                    },
                  },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.2,
              response_mime_type: 'application/json',
            },
          },
          {
            headers: { 'Content-Type': 'application/json' },
            timeout: 25000,
          }
        );

        const candidateText = response.data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (candidateText) {
          // Clean possible markdown code fence wrappers
          const cleanedText = candidateText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
          analysisData = JSON.parse(cleanedText);
          break;
        }
      } catch (err) {
        lastError = err;
        logger.warn(`Gemini model ${model} failed: ${err.response?.data?.error?.message || err.message}`);
      }
    }

    if (!analysisData) {
      const errMsg = lastError?.response?.data?.error?.message || lastError?.message || 'AI vision service unavailable';
      logger.error(`Gemini Vision diagnosis failed: ${errMsg}`);
      throw new Error(`Gemini Vision analysis failed: ${errMsg}`);
    }

    if (!analysisData.isPlantOrCrop) {
      return {
        diagnosisId: `diag-${Date.now()}`,
        isPlantOrCrop: false,
        crop: 'Unknown Object',
        diseaseName: 'No Plant/Leaf Detected',
        severity: 'N/A',
        confidenceScore: '0%',
        confidencePercent: 0,
        explanation: 'The uploaded image does not appear to contain a crop leaf, plant, or agricultural produce. Please upload a clear photo focusing on the affected leaf or crop.',
        visibleSymptoms: ['Image does not show clear plant foliage or crop structures.'],
        remedies: {
          organic: 'Please take a clear photo of the infected crop leaf in good daylight.',
          chemical: 'No treatment recommended for non-plant images.',
        },
        preventiveMeasures: ['Ensure the camera is focused on the affected leaf surface.'],
        scannedImageUrl,
        scannedAt: new Date().toISOString(),
        expertHelpline: '1800-180-1551 (Kisan Call Center)',
        disclaimer: 'AI could not detect plant foliage in the provided photo.',
      };
    }

    return {
      diagnosisId: `diag-${Date.now()}`,
      isPlantOrCrop: true,
      crop: analysisData.crop || 'Crop',
      isHealthy: !!analysisData.isHealthy,
      diseaseName: analysisData.diseaseName || 'Undetermined Leaf Condition',
      severity: analysisData.severity || 'Moderate',
      confidenceScore: analysisData.confidenceScore || `${analysisData.confidencePercent || 90}%`,
      confidencePercent: analysisData.confidencePercent || 90,
      explanation: analysisData.explanation || '',
      visibleSymptoms: Array.isArray(analysisData.visibleSymptoms)
        ? analysisData.visibleSymptoms
        : [analysisData.visibleSymptoms || 'Symptoms observed on foliage.'],
      remedies: {
        organic: analysisData.remedies?.organic || 'Consult local Krishi Vigyan Kendra for organic management.',
        chemical: analysisData.remedies?.chemical || 'Consult local agricultural extension for registered fungicides.',
      },
      preventiveMeasures: Array.isArray(analysisData.preventiveMeasures)
        ? analysisData.preventiveMeasures
        : [analysisData.preventiveMeasures || 'Practice crop sanitation.'],
      scannedImageUrl,
      scannedAt: new Date().toISOString(),
      expertHelpline: '1800-180-1551 (Kisan Call Center)',
      disclaimer:
        analysisData.disclaimer ||
        'This is an AI-assisted diagnostic indication. Always verify with your local agricultural officer before major pesticide applications.',
    };
  }
}

module.exports = new AIService();
