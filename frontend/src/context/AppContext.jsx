import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { AppContext } from './useApp';
import {
  COLOR_PALETTES,
  DECOR_PREFERENCES,
  FLOOR_PREFERENCES,
  FURNITURE_PREFERENCES,
  INITIAL_SAMPLE_PROJECTS,
  LIGHTING_ATMOSPHERES,
  SAMPLE_ROOMS,
  WALL_FINISHES,
  generateContextualAssistantReply,
} from '../data/dreamspaceData';
import {
  clearStoredAuthToken,
  createConversationRequest,
  deleteConversationRequest,
  deleteProjectRequest,
  fetchConversations,
  fetchCurrentUser,
  fetchProjects,
  fetchSystemHealth,
  getStoredAuthToken,
  loginAccount,
  registerAccount,
  renameProjectRequest,
  sendAssistantMessageRequest,
  setStoredAuthToken,
  toggleFavoriteRequest,
  updateProfileRequest,
} from '../services/api';

const STORAGE_KEY = 'dreamspace_phase5_guest_v1';

const GUEST_USER = {
  id: 'guest-preview',
  name: 'Guest Explorer',
  email: 'guest@dreamspace.studio',
  location: 'Dhaka, Bangladesh',
  defaultStyle: 'Japandi',
  defaultBudget: '৳75,000 – ৳2,00,000',
  isPreviewSession: true,
};

const DEFAULT_STUDIO = {
  imageUrl: SAMPLE_ROOMS[0].url,
  imageName: SAMPLE_ROOMS[0].label,
  imageSizeLabel: 'Sample Room · 12 ft × 14 ft',
  imagePublicId: '',
  imageStorageProvider: 'sample',
  isUploadedFile: false,
  roomType: 'Bedroom',
  selectedStyle: 'Japandi',
  wallFinish: WALL_FINISHES[0].label,
  floorPreference: FLOOR_PREFERENCES[0],
  furniturePreference: FURNITURE_PREFERENCES[0],
  lightingAtmosphere: LIGHTING_ATMOSPHERES[0],
  decorationPreference: DECOR_PREFERENCES[0],
  colorPalette: COLOR_PALETTES[0].name,
  budget: '৳75,000 – ৳2,00,000',
  customBudgetBdt: '',
  noBudgetLimit: false,
  additionalInstructions:
    'Make this bedroom look modern and cozy. Add warm lighting, wooden furniture, neutral wall colors, and minimalist decoration.',
};

const DEFAULT_GUEST_CONVERSATIONS = [
  {
    id: 'guest-conv-1',
    title: 'Warm Wood & Compact Bedroom Layout',
    updatedAt: 'Guest Preview',
    messages: [
      {
        id: 'msg-1',
        role: 'assistant',
        content:
          'Welcome to DreamSpace AI Design Assistant. Sign in to chat with Gemini and persist your conversations in PostgreSQL, or ask a question below in Guest Preview mode.',
        createdAt: '10:00 AM',
      },
    ],
  },
];

const DEFAULT_ACTIVITY = [
  {
    id: 'act-1',
    label: 'Loaded 6 curated sample room transformations',
    time: 'Sample Showcase',
    type: 'sample',
  },
];

function mapApiUser(apiUser) {
  return {
    id: apiUser.id,
    name: apiUser.name,
    email: apiUser.email,
    location: apiUser.location || '',
    defaultStyle: apiUser.default_style || 'Japandi',
    defaultBudget: apiUser.default_budget || '৳75,000 – ৳2,00,000',
    createdAt: apiUser.created_at,
    isPreviewSession: false,
  };
}

function loadSavedGuestState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function AppProvider({ children }) {
  const saved = loadSavedGuestState();

  const [user, setUser] = useState(GUEST_USER);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authBootstrapping, setAuthBootstrapping] = useState(() => Boolean(getStoredAuthToken()));
  const [backendHealth, setBackendHealth] = useState(null);

  const [sampleProjects, setSampleProjects] = useState(
    saved?.sampleProjects ?? INITIAL_SAMPLE_PROJECTS
  );
  const [userProjects, setUserProjects] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(false);

  const [activeResultId, setActiveResultId] = useState(
    saved?.activeResultId ?? INITIAL_SAMPLE_PROJECTS[0].id
  );
  const [studio, setStudio] = useState(DEFAULT_STUDIO);

  const [guestConversations, setGuestConversations] = useState(
    saved?.guestConversations ?? DEFAULT_GUEST_CONVERSATIONS
  );
  const [userConversations, setUserConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(
    saved?.activeConversationId ?? DEFAULT_GUEST_CONVERSATIONS[0].id
  );
  const [assistantSending, setAssistantSending] = useState(false);
  const [lastAssistantSource, setLastAssistantSource] = useState({
    usedGemini: false,
    model: null,
  });

  const [activities, setActivities] = useState(saved?.activities ?? DEFAULT_ACTIVITY);

  const recordActivity = useCallback((label, type = 'info') => {
    setActivities((prev) => [
      {
        id: `act-${Date.now()}`,
        label,
        time: 'Just now',
        type,
      },
      ...prev.slice(0, 9),
    ]);
  }, []);

  const refreshBackendHealth = useCallback(async () => {
    try {
      const health = await fetchSystemHealth();
      setBackendHealth({ ...health, reachable: true });
      return health;
    } catch {
      const offline = {
        reachable: false,
        status: 'offline',
        database: { connected: false, detail: 'Backend API offline' },
        ai: { connected: false },
      };
      setBackendHealth(offline);
      return offline;
    }
  }, []);

  const syncUserWorkspace = useCallback(async () => {
    if (!getStoredAuthToken()) return;
    setLoadingProjects(true);
    try {
      const [projRes, convRes] = await Promise.all([
        fetchProjects(),
        fetchConversations(),
      ]);
      setUserProjects(projRes.items || []);
      const convItems = convRes.items || [];
      setUserConversations(convItems);
      if (convItems.length > 0) {
        setActiveConversationId((prevId) =>
          convItems.some((c) => c.id === prevId) ? prevId : convItems[0].id
        );
      }
      if (projRes.items?.length > 0) {
        setActiveResultId((prevId) => prevId || projRes.items[0].id);
      }
    } catch {
      // Errors handled gracefully by individual screens/health state.
    } finally {
      setLoadingProjects(false);
    }
  }, []);

  // Hydrate authenticated session, projects, and persisted conversations on mount
  useEffect(() => {
    let active = true;

    async function bootstrapSession() {
      await refreshBackendHealth();
      const token = getStoredAuthToken();
      if (!token) {
        if (active) setAuthBootstrapping(false);
        return;
      }

      try {
        const apiUser = await fetchCurrentUser();
        if (!active) return;
        const mapped = mapApiUser(apiUser);
        setUser(mapped);
        setIsAuthenticated(true);
        setStudio((prev) => ({
          ...prev,
          selectedStyle: mapped.defaultStyle || prev.selectedStyle,
          budget: mapped.defaultBudget || prev.budget,
        }));
        await syncUserWorkspace();
      } catch (err) {
        if (!active) return;
        if (err.status === 401) {
          clearStoredAuthToken();
        }
        setUser(GUEST_USER);
        setIsAuthenticated(false);
      } finally {
        if (active) setAuthBootstrapping(false);
      }
    }

    bootstrapSession();
    return () => {
      active = false;
    };
  }, [refreshBackendHealth, syncUserWorkspace]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          sampleProjects,
          activeResultId,
          guestConversations,
          activities: activities.slice(0, 10),
        })
      );
    } catch {
      // Ignore storage quota errors.
    }
  }, [sampleProjects, activeResultId, guestConversations, activities]);

  const loginWithBackend = useCallback(
    async ({ email, password }) => {
      const data = await loginAccount({ email, password });
      setStoredAuthToken(data.access_token);
      const mapped = mapApiUser(data.user);
      setUser(mapped);
      setIsAuthenticated(true);
      setStudio((prev) => ({
        ...prev,
        selectedStyle: mapped.defaultStyle || prev.selectedStyle,
        budget: mapped.defaultBudget || prev.budget,
      }));
      await syncUserWorkspace();
      recordActivity(`Signed in as ${mapped.email}`, 'auth');
      return mapped;
    },
    [recordActivity, syncUserWorkspace]
  );

  const registerWithBackend = useCallback(
    async ({ name, email, password }) => {
      const data = await registerAccount({ name, email, password });
      setStoredAuthToken(data.access_token);
      const mapped = mapApiUser(data.user);
      setUser(mapped);
      setIsAuthenticated(true);
      await syncUserWorkspace();
      recordActivity(`Registered account for ${mapped.email}`, 'auth');
      return mapped;
    },
    [recordActivity, syncUserWorkspace]
  );

  const logoutUser = useCallback(() => {
    clearStoredAuthToken();
    setUser(GUEST_USER);
    setIsAuthenticated(false);
    setUserProjects([]);
    setUserConversations([]);
    setActiveConversationId(DEFAULT_GUEST_CONVERSATIONS[0].id);
    setActiveResultId(INITIAL_SAMPLE_PROJECTS[0].id);
    recordActivity('Signed out of account', 'auth');
  }, [recordActivity]);

  const updateUserProfile = useCallback(
    async (updates) => {
      if (isAuthenticated && getStoredAuthToken()) {
        const updatedApiUser = await updateProfileRequest(updates);
        const mapped = mapApiUser(updatedApiUser);
        setUser(mapped);
        recordActivity('Saved profile preferences to PostgreSQL', 'settings');
        return mapped;
      }
      setUser((prev) => ({ ...prev, ...updates }));
      recordActivity('Updated local guest preferences', 'settings');
      return updates;
    },
    [isAuthenticated, recordActivity]
  );

  const toggleFavorite = useCallback(
    async (projectId) => {
      const isUserProj = userProjects.some((p) => p.id === projectId);
      if (isUserProj && isAuthenticated) {
        const res = await toggleFavoriteRequest(projectId);
        setUserProjects((prev) =>
          prev.map((p) => (p.id === projectId ? { ...p, favorite: res.favorite } : p))
        );
        const target = userProjects.find((p) => p.id === projectId);
        if (target) {
          recordActivity(
            `${res.favorite ? 'Saved to favorites' : 'Removed from favorites'}: ${target.title}`,
            'favorite'
          );
        }
        return res.favorite;
      }

      let nextVal = false;
      setSampleProjects((prev) =>
        prev.map((project) => {
          if (project.id !== projectId) return project;
          nextVal = !project.favorite;
          return { ...project, favorite: nextVal };
        })
      );
      return nextVal;
    },
    [userProjects, isAuthenticated, recordActivity]
  );

  const renameProject = useCallback(
    async (projectId, newTitle) => {
      const clean = newTitle.trim();
      if (!clean) return;
      const isUserProj = userProjects.some((p) => p.id === projectId);
      if (isUserProj && isAuthenticated) {
        const updated = await renameProjectRequest(projectId, clean);
        setUserProjects((prev) =>
          prev.map((p) => (p.id === projectId ? updated : p))
        );
        recordActivity(`Renamed project to "${clean}"`, 'project');
        return;
      }

      setSampleProjects((prev) =>
        prev.map((project) =>
          project.id === projectId ? { ...project, title: clean } : project
        )
      );
    },
    [userProjects, isAuthenticated, recordActivity]
  );

  const deleteProject = useCallback(
    async (projectId) => {
      const isUserProj = userProjects.some((p) => p.id === projectId);
      if (isUserProj && isAuthenticated) {
        const target = userProjects.find((p) => p.id === projectId);
        await deleteProjectRequest(projectId);
        setUserProjects((prev) => prev.filter((p) => p.id !== projectId));
        if (target) recordActivity(`Deleted project "${target.title}"`, 'project');
        return;
      }

      setSampleProjects((prev) => prev.filter((p) => p.id !== projectId));
    },
    [userProjects, isAuthenticated, recordActivity]
  );

  const upsertGeneratedProject = useCallback(
    async (apiDesign, studioMeta = {}) => {
      const projectEntry = {
        id: apiDesign.project_id,
        designId: apiDesign.design_id,
        title: apiDesign.title,
        roomType: apiDesign.room_type,
        selectedStyle: apiDesign.selected_style,
        colorPalette: apiDesign.color_palette || studioMeta.colorPalette || 'Warm Ivory & Clay',
        wallFinish: studioMeta.wallFinish || 'Warm Ivory Plaster',
        floorPreference: studioMeta.floorPreference || 'Natural Oak Plank',
        furniturePreference: studioMeta.furniturePreference || 'Low-Profile Solid Timber',
        lightingAtmosphere: studioMeta.lightingAtmosphere || 'Warm Layered Ambient (2700K)',
        decorationPreference: studioMeta.decorationPreference || 'Minimalist Ceramics & Vessels',
        budget: apiDesign.budget || '৳75,000 – ৳2,00,000',
        originalImageUrl: apiDesign.original_image_url,
        generatedImageUrl: apiDesign.generated_image_url,
        prompt: apiDesign.prompt,
        generationStatus: apiDesign.generation_status,
        createdAt: apiDesign.created_at || new Date().toISOString(),
        favorite: false,
        isSample: false,
        sourceLabel: 'Saved Project',
        variations: [
          {
            id: apiDesign.design_id,
            generated_image_url: apiDesign.generated_image_url,
            prompt: apiDesign.prompt,
            generation_status: apiDesign.generation_status,
            created_at: apiDesign.created_at || new Date().toISOString(),
          },
        ],
      };

      setUserProjects((prev) => [
        projectEntry,
        ...prev.filter((item) => item.id !== projectEntry.id),
      ]);
      setActiveResultId(projectEntry.id);
      recordActivity(`Generated AI design "${projectEntry.title}"`, 'ai');
      if (isAuthenticated) {
        syncUserWorkspace().catch(() => {});
      }
      return projectEntry;
    },
    [isAuthenticated, recordActivity, syncUserWorkspace]
  );

  const saveSampleComparisonToProjects = useCallback(
    (designObj) => {
      const exists =
        userProjects.some((p) => p.id === designObj.id) ||
        sampleProjects.some((p) => p.id === designObj.id);
      if (exists) return false;
      setSampleProjects((prev) => [designObj, ...prev]);
      setActiveResultId(designObj.id);
      return true;
    },
    [userProjects, sampleProjects]
  );

  const updateStudio = useCallback((updates) => {
    setStudio((prev) => ({ ...prev, ...updates }));
  }, []);

  const studioContextPayload = useMemo(
    () => ({
      room_type: studio.roomType,
      selected_style: studio.selectedStyle,
      budget: studio.customBudgetBdt
        ? `৳${Number(studio.customBudgetBdt).toLocaleString()}`
        : studio.budget,
      no_budget_limit: Boolean(studio.noBudgetLimit),
    }),
    [studio.roomType, studio.selectedStyle, studio.customBudgetBdt, studio.budget, studio.noBudgetLimit]
  );

  const sendAssistantMessage = useCallback(
    async (content) => {
      const trimmed = content.trim();
      if (!trimmed) return;

      if (isAuthenticated && getStoredAuthToken()) {
        setAssistantSending(true);
        try {
          let targetConvId = activeConversationId;
          if (!userConversations.some((c) => c.id === targetConvId)) {
            const created = await createConversationRequest({
              studioContext: studioContextPayload,
            });
            setUserConversations((prev) => [created, ...prev]);
            targetConvId = created.id;
            setActiveConversationId(created.id);
          }

          const res = await sendAssistantMessageRequest(targetConvId, {
            content: trimmed,
            studioContext: studioContextPayload,
          });

          setLastAssistantSource({
            usedGemini: Boolean(res.used_gemini),
            model: res.model || null,
          });

          const fmtTime = (iso) =>
            iso
              ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
              : '';

          setUserConversations((prev) =>
            prev.map((conv) => {
              if (conv.id !== targetConvId) return conv;
              return {
                ...conv,
                title: res.title || conv.title,
                updatedAt: 'Just now',
                messages: [
                  ...conv.messages,
                  {
                    id: res.user_message.id,
                    role: 'user',
                    content: res.user_message.content,
                    createdAt: fmtTime(res.user_message.created_at),
                  },
                  {
                    id: res.assistant_message.id,
                    role: 'assistant',
                    content: res.assistant_message.content,
                    createdAt: fmtTime(res.assistant_message.created_at),
                  },
                ],
              };
            })
          );
          recordActivity('Consulted AI Design Assistant', 'assistant');
        } finally {
          setAssistantSending(false);
        }
        return;
      }

      // Guest local advisory preview
      const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const userMsg = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: trimmed,
        createdAt: nowLabel,
      };
      const replyContent = generateContextualAssistantReply(trimmed, studio);
      const assistantMsg = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: replyContent,
        createdAt: nowLabel,
      };
      setLastAssistantSource({ usedGemini: false, model: null });
      setGuestConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== activeConversationId) return conv;
          const nextTitle =
            conv.messages.length <= 1
              ? trimmed.slice(0, 38) + (trimmed.length > 38 ? '...' : '')
              : conv.title;
          return {
            ...conv,
            title: nextTitle,
            updatedAt: 'Just now',
            messages: [...conv.messages, userMsg, assistantMsg],
          };
        })
      );
      recordActivity('Consulted AI Assistant (Guest Preview)', 'assistant');
    },
    [
      isAuthenticated,
      activeConversationId,
      userConversations,
      studio,
      recordActivity,
      studioContextPayload,
    ]
  );

  const createNewConversation = useCallback(async () => {
    if (isAuthenticated && getStoredAuthToken()) {
      const created = await createConversationRequest({
        studioContext: studioContextPayload,
      });
      setUserConversations((prev) => [created, ...prev]);
      setActiveConversationId(created.id);
      return;
    }

    const id = `guest-conv-${Date.now()}`;
    const newConv = {
      id,
      title: 'New Design Consultation',
      updatedAt: 'Just now',
      messages: [
        {
          id: `msg-init-${Date.now()}`,
          role: 'assistant',
          content: `Started a guest preview consultation for your ${studio.selectedStyle} ${studio.roomType}. Ask anything about colors, lighting, proportions, or BDT (৳) estimates.`,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ],
    };
    setGuestConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(id);
  }, [isAuthenticated, studio.selectedStyle, studio.roomType, studioContextPayload]);

  const deleteConversation = useCallback(
    async (conversationId) => {
      if (isAuthenticated && getStoredAuthToken()) {
        await deleteConversationRequest(conversationId);
        setUserConversations((prev) => {
          const remaining = prev.filter((c) => c.id !== conversationId);
          if (activeConversationId === conversationId && remaining.length > 0) {
            setActiveConversationId(remaining[0].id);
          }
          return remaining;
        });
        return;
      }

      setGuestConversations((prev) => {
        const remaining = prev.filter((c) => c.id !== conversationId);
        if (activeConversationId === conversationId && remaining.length > 0) {
          setActiveConversationId(remaining[0].id);
        }
        return remaining;
      });
    },
    [isAuthenticated, activeConversationId]
  );

  const projects = isAuthenticated ? userProjects : sampleProjects;
  const allSearchableProjects = [...userProjects, ...sampleProjects];
  const activeResult =
    allSearchableProjects.find((p) => p.id === activeResultId) ||
    projects[0] ||
    sampleProjects[0];

  const conversations = isAuthenticated ? userConversations : guestConversations;
  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  return (
    <AppContext.Provider
      value={{
        user,
        isAuthenticated,
        authBootstrapping,
        backendHealth,
        refreshBackendHealth,
        syncUserWorkspace,
        loadingProjects,
        projects,
        userProjects,
        sampleProjects,
        activeResult,
        activeResultId,
        setActiveResultId,
        studio,
        updateStudio,
        conversations,
        activeConversation,
        activeConversationId,
        setActiveConversationId,
        assistantSending,
        lastAssistantSource,
        activities,
        loginWithBackend,
        registerWithBackend,
        logoutUser,
        updateUserProfile,
        toggleFavorite,
        renameProject,
        deleteProject,
        saveSampleComparisonToProjects,
        upsertGeneratedProject,
        sendAssistantMessage,
        createNewConversation,
        deleteConversation,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}
