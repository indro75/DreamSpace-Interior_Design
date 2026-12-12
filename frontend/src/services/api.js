/**
 * DreamSpace API & AI Service Layer (Phase 2: Live JWT + PostgreSQL Auth & Profile).
 *
 * All sensitive credentials and AI provider keys remain strictly on the FastAPI backend.
 */

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');
const TOKEN_STORAGE_KEY = 'dreamspace_access_token';

export function getStoredAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors in restricted environments.
  }
}

export function clearStoredAuthToken() {
  setStoredAuthToken('');
}

async function apiRequest(path, { method = 'GET', body, auth = true } = {}) {
  const headers = {};
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (auth) {
    const token = getStoredAuthToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    const netErr = new Error(
      'Cannot reach the DreamSpace backend API. Ensure FastAPI is running on port 8000.'
    );
    netErr.isNetworkError = true;
    throw netErr;
  }

  let data = null;
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => null);
  } else if (response.ok) {
    const nonJsonErr = new Error(
      'Backend API endpoint returned non-JSON content. Ensure the FastAPI service is connected.'
    );
    nonJsonErr.isNetworkError = true;
    throw nonJsonErr;
  }

  if (!response.ok) {
    const message =
      (data && (data.detail || data.message)) ||
      `Request failed with status ${response.status}.`;
    const err = new Error(message);
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

export async function registerAccount({ name, email, password }) {
  return apiRequest('/api/auth/register', {
    method: 'POST',
    body: { name, email, password },
    auth: false,
  });
}

export async function loginAccount({ email, password }) {
  return apiRequest('/api/auth/login', {
    method: 'POST',
    body: { email, password },
    auth: false,
  });
}

export async function fetchCurrentUser() {
  return apiRequest('/api/auth/me', {
    method: 'GET',
    auth: true,
  });
}

export async function forgotPasswordRequest(email) {
  return apiRequest('/api/auth/forgot-password', {
    method: 'POST',
    body: { email },
    auth: false,
  });
}

export async function resetPasswordRequest({ token, newPassword }) {
  return apiRequest('/api/auth/reset-password', {
    method: 'POST',
    body: { token, new_password: newPassword },
    auth: false,
  });
}

export async function changePasswordRequest({ currentPassword, newPassword }) {
  return apiRequest('/api/auth/change-password', {
    method: 'POST',
    body: {
      current_password: currentPassword,
      new_password: newPassword,
    },
    auth: true,
  });
}

export async function updateProfileRequest(updates) {
  return apiRequest('/api/users/me', {
    method: 'PATCH',
    body: {
      name: updates.name,
      email: updates.email,
      location: updates.location,
      default_style: updates.defaultStyle,
      default_budget: updates.defaultBudget,
    },
    auth: true,
  });
}

export async function fetchSystemHealth() {
  return apiRequest('/api/health', { method: 'GET', auth: false });
}

export function resolveBackendUrl(url) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  return `${API_BASE_URL}${url}`;
}

/**
 * Upload a room photograph to FastAPI -> Pillow optimizer -> Cloudinary / storage.
 * Reports real upload progress via XMLHttpRequest.
 */
export function uploadRoomImage(file, onProgress) {
  return new Promise((resolve, reject) => {
    const token = getStoredAuthToken();
    if (!token) {
      const err = new Error('Please sign in to upload images to DreamSpace storage.');
      err.status = 401;
      reject(err);
      return;
    }

    const xhr = new XMLHttpRequest();
    xhr.open('POST', `${API_BASE_URL}/api/uploads/image`);
    xhr.setRequestHeader('Authorization', `Bearer ${token}`);

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        const pct = Math.min(95, Math.round((event.loaded / event.total) * 95));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      let parsed = null;
      try {
        parsed = JSON.parse(xhr.responseText || 'null');
      } catch {
        parsed = null;
      }

      if (xhr.status >= 200 && xhr.status < 300 && parsed) {
        onProgress?.(100);
        resolve({
          ...parsed,
          image_url: resolveBackendUrl(parsed.image_url),
        });
      } else {
        const message =
          (parsed && (parsed.detail || parsed.message)) ||
          `Image upload failed with status ${xhr.status}.`;
        const err = new Error(message);
        err.status = xhr.status;
        reject(err);
      }
    };

    xhr.onerror = () => {
      const err = new Error(
        'Cannot reach the DreamSpace backend API to upload image.'
      );
      err.isNetworkError = true;
      reject(err);
    };

    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

export async function deleteRoomImage({ publicId, storageProvider }) {
  if (!publicId || !getStoredAuthToken()) return null;
  return apiRequest('/api/uploads/image', {
    method: 'DELETE',
    body: {
      public_id: publicId,
      storage_provider: storageProvider || null,
    },
    auth: true,
  });
}

/**
 * Compile a structured interior design prompt from user selections while
 * enforcing architectural and perspective preservation constraints.
 */
export function buildEnhancedPrompt(preferences = {}) {
  const {
    roomType = 'Bedroom',
    selectedStyle = 'Japandi',
    colorPalette = 'Warm Ivory & Clay',
    wallFinish = 'Warm Ivory Plaster',
    floorPreference = 'Natural Oak Plank',
    furniturePreference = 'Low-Profile Solid Timber',
    lightingAtmosphere = 'Warm Layered Ambient (2700K)',
    decorationPreference = 'Minimalist Ceramics & Vessels',
    budget = '৳75,000 – ৳2,00,000',
    noBudgetLimit = false,
    additionalInstructions = '',
  } = preferences;

  const budgetClause = noBudgetLimit
    ? 'Explore design details without a fixed budget constraint.'
    : `Align material and furniture selections with an estimated ${budget} (BDT) budget tier.`;

  const userDetails = additionalInstructions.trim()
    ? ` User instructions: ${additionalInstructions.trim()}`
    : '';

  return (
    `Redesign this ${roomType} in a refined ${selectedStyle} interior aesthetic. ` +
    `Preserve the original room architecture, camera perspective, window and door placements, ceiling geometry, and overall room proportions. ` +
    `Apply ${wallFinish} wall surfaces, ${floorPreference} flooring, ${furniturePreference} furnishings, ` +
    `${lightingAtmosphere} lighting, and ${decorationPreference} styling within a ${colorPalette} palette. ` +
    `${budgetClause}${userDetails}`
  );
}

/**
 * Check backend AI provider availability.
 * Returns connected: false until Phase 4 connects a real image-to-image provider.
 */
export async function checkAiProviderStatus() {
  try {
    const data = await apiRequest('/api/health/ai', { method: 'GET', auth: false });
    if (data && typeof data.connected === 'boolean') {
      return data;
    }
  } catch {
    // Fall through to honest disconnected status.
  }
  return {
    connected: false,
    provider: null,
    reason:
      'Backend AI provider is not connected yet. Start FastAPI and configure an AI image provider in backend/.env.',
  };
}

function buildDesignRequestBody(preferences = {}) {
  return {
    title: preferences.title || null,
    room_type: preferences.roomType || 'Bedroom',
    selected_style: preferences.selectedStyle || 'Japandi',
    color_palette: preferences.colorPalette || 'Warm Ivory & Clay',
    wall_finish: preferences.wallFinish || 'Warm Ivory Plaster',
    floor_preference: preferences.floorPreference || 'Natural Oak Plank',
    furniture_preference: preferences.furniturePreference || 'Low-Profile Solid Timber',
    lighting_atmosphere: preferences.lightingAtmosphere || 'Warm Layered Ambient (2700K)',
    decoration_preference: preferences.decorationPreference || 'Minimalist Ceramics & Vessels',
    budget: preferences.customBudgetBdt
      ? `৳${Number(preferences.customBudgetBdt).toLocaleString()}`
      : preferences.budget || '৳75,000 – ৳2,00,000',
    no_budget_limit: Boolean(preferences.noBudgetLimit),
    additional_instructions: preferences.additionalInstructions || '',
  };
}

export async function enhanceDesignPrompt(preferences = {}) {
  return apiRequest('/api/designs/enhance-prompt', {
    method: 'POST',
    body: {
      ...buildDesignRequestBody(preferences),
      image_url: preferences.imageUrl || null,
    },
    auth: true,
  });
}

export async function startDesignGeneration(preferences = {}) {
  return apiRequest('/api/designs/generate', {
    method: 'POST',
    body: {
      ...buildDesignRequestBody(preferences),
      original_image_url: preferences.imageUrl,
    },
    auth: true,
  });
}

export async function getDesignStatus(designId) {
  const res = await apiRequest(`/api/designs/${designId}/status`, {
    method: 'GET',
    auth: true,
  });
  return {
    ...res,
    original_image_url: resolveBackendUrl(res.original_image_url),
    generated_image_url: resolveBackendUrl(res.generated_image_url),
  };
}

export async function pollDesignCompletion(
  designId,
  { onStatus, intervalMs = 1500, timeoutMs = 120000 } = {}
) {
  const startedAt = Date.now();
  while (Date.now() - startedAt < timeoutMs) {
    const statusRes = await getDesignStatus(designId);
    onStatus?.(statusRes.generation_status, statusRes);

    if (statusRes.generation_status === 'completed') {
      return statusRes;
    }
    if (statusRes.generation_status === 'failed') {
      throw new Error(
        statusRes.error_message || 'AI image generation failed. Please try again.'
      );
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  throw new Error('AI design generation timed out. Check My Projects shortly.');
}

export async function createDesignVariation(
  projectId,
  { additionalInstructions = '', selectedStyle = null } = {}
) {
  return apiRequest(`/api/designs/${projectId}/variations`, {
    method: 'POST',
    body: {
      additional_instructions: additionalInstructions,
      selected_style: selectedStyle,
    },
    auth: true,
  });
}

export function normalizeApiProject(proj) {
  const variations = Array.isArray(proj.variations)
    ? proj.variations.map((v) => ({
        ...v,
        generated_image_url: resolveBackendUrl(v.generated_image_url),
      }))
    : [];

  return {
    id: proj.id,
    designId: proj.design_id || (variations[0] && variations[0].id) || null,
    title: proj.title,
    roomType: proj.room_type,
    selectedStyle: proj.selected_style,
    colorPalette: proj.color_palette || 'Warm Ivory & Clay',
    budget: proj.budget || '৳75,000 – ৳2,00,000',
    originalImageUrl: resolveBackendUrl(proj.original_image_url),
    generatedImageUrl: resolveBackendUrl(
      proj.generated_image_url || proj.original_image_url
    ),
    prompt: proj.prompt || '',
    generationStatus: proj.generation_status || 'completed',
    favorite: Boolean(proj.favorite),
    isSample: false,
    sourceLabel: 'Saved Project',
    variations,
    createdAt: proj.created_at,
  };
}

export async function fetchProjects({
  search = '',
  roomType = 'All',
  style = 'All',
  favoritesOnly = false,
  sort = 'newest',
} = {}) {
  const params = new URLSearchParams();
  if (search) params.set('search', search);
  if (roomType && roomType !== 'All') params.set('room_type', roomType);
  if (style && style !== 'All') params.set('style', style);
  if (favoritesOnly) params.set('favorites_only', 'true');
  if (sort) params.set('sort', sort);
  const qs = params.toString();
  const data = await apiRequest(`/api/projects${qs ? `?${qs}` : ''}`, {
    method: 'GET',
    auth: true,
  });
  return {
    ...data,
    items: (data.items || []).map(normalizeApiProject),
  };
}

export async function fetchProjectDetail(projectId) {
  const proj = await apiRequest(`/api/projects/${projectId}`, {
    method: 'GET',
    auth: true,
  });
  return normalizeApiProject(proj);
}

export async function renameProjectRequest(projectId, title) {
  const proj = await apiRequest(`/api/projects/${projectId}`, {
    method: 'PATCH',
    body: { title },
    auth: true,
  });
  return normalizeApiProject(proj);
}

export async function deleteProjectRequest(projectId) {
  return apiRequest(`/api/projects/${projectId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function toggleFavoriteRequest(projectId) {
  return apiRequest(`/api/projects/${projectId}/favorite`, {
    method: 'POST',
    auth: true,
  });
}

export function normalizeApiConversation(conv) {
  return {
    id: conv.id,
    title: conv.title,
    updatedAt: conv.created_at
      ? new Date(conv.created_at).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        })
      : 'Recent',
    createdAt: conv.created_at,
    messages: (conv.messages || []).map((m) => ({
      id: m.id,
      role: m.role,
      content: m.content,
      createdAt: m.created_at
        ? new Date(m.created_at).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })
        : '',
    })),
  };
}

export async function fetchConversations() {
  const data = await apiRequest('/api/assistant/conversations', {
    method: 'GET',
    auth: true,
  });
  return {
    ...data,
    items: (data.items || []).map(normalizeApiConversation),
  };
}

export async function createConversationRequest({ title = null, studioContext = null } = {}) {
  const conv = await apiRequest('/api/assistant/conversations', {
    method: 'POST',
    body: {
      title,
      studio_context: studioContext,
    },
    auth: true,
  });
  return normalizeApiConversation(conv);
}

export async function deleteConversationRequest(conversationId) {
  return apiRequest(`/api/assistant/conversations/${conversationId}`, {
    method: 'DELETE',
    auth: true,
  });
}

export async function sendAssistantMessageRequest(
  conversationId,
  { content, studioContext = null }
) {
  return apiRequest(`/api/assistant/conversations/${conversationId}/messages`, {
    method: 'POST',
    body: {
      content,
      studio_context: studioContext,
    },
    auth: true,
  });
}

/**
 * Request image-to-image design generation from backend.
 * Throws a structured error when no provider is connected rather than simulating success.
 */
export async function requestDesignGeneration(payload, onStatus) {
  const prompt = buildEnhancedPrompt(payload);
  const status = await checkAiProviderStatus();

  if (!status.connected) {
    const error = new Error(
      'AI image generation provider is not connected yet. Configure AI_PROVIDER=pollinations and AI_API_KEY in backend/.env.'
    );
    error.code = 'AI_PROVIDER_NOT_CONNECTED';
    error.compiledPrompt = prompt;
    error.details = status.reason;
    throw error;
  }

  onStatus?.('pending');
  const job = await startDesignGeneration(payload);
  onStatus?.(job.generation_status);
  return pollDesignCompletion(job.design_id, { onStatus });
}
