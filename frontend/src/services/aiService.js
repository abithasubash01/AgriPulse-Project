// ============================================================
// AI API SERVICE
// Handles AI vision disease detection, price forecasting & assistant
// ============================================================

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const getToken = () => {
  try {
    const user = JSON.parse(localStorage.getItem('agripulse_user'));
    return user?.accessToken || null;
  } catch {
    return null;
  }
};

const authHeadersMultipart = () => {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

/**
 * Send crop/leaf image to Gemini Vision disease detection API.
 * @param {File} imageFile - The image File object from input
 * @param {string} [cropHint] - Optional crop name hint
 * @returns {Promise<object>} - Structured diagnosis result
 */
export const detectCropDisease = async (imageFile, cropHint = '') => {
  const formData = new FormData();
  formData.append('image', imageFile);
  if (cropHint) {
    formData.append('crop', cropHint);
  }

  const res = await fetch(`${API_URL}/ai/disease-detect`, {
    method: 'POST',
    headers: authHeadersMultipart(),
    body: formData,
    signal: AbortSignal.timeout(35000), // 35s timeout for vision processing
  });

  const json = await res.json().catch(() => ({}));

  if (!res.ok) {
    throw new Error(
      json.message || `Disease detection failed with status ${res.status}`
    );
  }

  if (!json.data) {
    throw new Error('Unexpected response format from AI service.');
  }

  return json.data;
};
