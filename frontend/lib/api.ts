// In production on Render, NEXT_PUBLIC_API_URL should point to the public backend web service URL (e.g. https://career-ai-backend.onrender.com/api)
const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';
const API_BASE_URL = rawApiUrl.endsWith('/') ? rawApiUrl.slice(0, -1) : rawApiUrl;

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(message: string, status: number, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

export function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ai_career_token');
}

export function setAuthToken(token: string) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('ai_career_token', token);
    window.dispatchEvent(new CustomEvent('ai_career_auth_change'));
  }
}

export function removeAuthToken() {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('ai_career_token');
    localStorage.removeItem('ai_career_user');
    window.dispatchEvent(new CustomEvent('ai_career_auth_change'));
  }
}

export function getStoredUser(): any {
  if (typeof window === 'undefined') return null;
  const user = localStorage.getItem('ai_career_user');
  try {
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

export function setStoredUser(user: any) {
  if (typeof window !== 'undefined') {
    localStorage.setItem('ai_career_user', JSON.stringify(user));
    window.dispatchEvent(new CustomEvent('ai_career_auth_change'));
  }
}

export function hasAuthToken(): boolean {
  const token = getAuthToken();
  return Boolean(token && token !== 'undefined' && token !== 'null' && token.trim().length > 0);
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  };

  // Only attach valid non-empty tokens
  if (token && token !== 'undefined' && token !== 'null' && !headers['Authorization']) {
    headers['Authorization'] = `Bearer ${token.trim()}`;
  }

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers,
    });
  } catch (netErr: any) {
    throw new ApiError(
      netErr.message || 'Unable to connect to the Career.AI backend server. Please ensure the backend is running.',
      0
    );
  }

  let data: any;
  try {
    data = await response.json();
  } catch {
    data = { error: response.statusText || 'Unexpected server response format' };
  }

  if (!response.ok) {
    if (response.status === 401) {
      // Clear expired / invalid tokens
      if (typeof window !== 'undefined') {
        localStorage.removeItem('ai_career_token');
        localStorage.removeItem('ai_career_user');
        window.dispatchEvent(new CustomEvent('ai_career_auth_expired', {
          detail: { message: data.error || 'Invalid or expired token' }
        }));
      }
      throw new ApiError(
        data.error || 'Authentication required or session expired. Please sign in.',
        401,
        data
      );
    }

    if (response.status === 403) {
      throw new ApiError(data.error || 'You do not have permission to perform this action.', 403, data);
    }

    if (response.status === 404) {
      throw new ApiError(data.error || 'Requested data could not be found.', 404, data);
    }

    throw new ApiError(
      data.error || data.message || `Request failed with status ${response.status}`,
      response.status,
      data
    );
  }

  return data as T;
}

// ==================== AUTH APIs ====================
export const authApi = {
  login: async (email: string, password: string) => {
    const res: any = await request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (res.token) setAuthToken(res.token);
    if (res.user) setStoredUser(res.user);
    return res;
  },

  demoLogin: async () => {
    const res: any = await request('/auth/demo-login', {
      method: 'POST',
    });
    if (res.token) setAuthToken(res.token);
    if (res.user) setStoredUser(res.user);
    return res;
  },

  register: async (name: string, email: string, password: string) => {
    const res: any = await request('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ name, email, password }),
    });
    if (res.token) setAuthToken(res.token);
    if (res.user) setStoredUser(res.user);
    return res;
  },

  getProfile: async () => {
    return request<any>('/auth/profile');
  },

  updateEducation: async (data: {
    institution: string;
    degree?: string;
    field?: string;
    startYear?: number;
    endYear?: number;
    grade?: string;
  }) => {
    return request<{ message: string; education: any[] }>('/auth/education', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },

  logout: () => {
    removeAuthToken();
  },
};

// ==================== RESUME APIs ====================
export const resumeApi = {
  uploadResume: async (formData: FormData) => {
    return request<any>('/resume/upload', {
      method: 'POST',
      body: formData,
    });
  },

  pasteResumeText: async (text: string) => {
    return request<any>('/resume/upload', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
  },

  getLatestResume: async () => {
    return request<any>('/resume/latest');
  },
};

// ==================== JOB APIs ====================
export const jobApi = {
  analyzeJobDescription: async (title: string, description: string, company?: string) => {
    return request<any>('/jobs/analyze', {
      method: 'POST',
      body: JSON.stringify({ title, description, company }),
    });
  },

  getAllJobs: async () => {
    return request<{ jobs: any[] }>('/jobs');
  },

  getJobById: async (id: string) => {
    return request<any>(`/jobs/${id}`);
  },
};

// ==================== SKILLS APIs ====================
export const skillsApi = {
  getAllSkills: async () => {
    return request<{ skills: any[] }>('/skills');
  },

  getSkillGraph: async () => {
    return request<{ nodes: any[]; edges: any[] }>('/skills/graph');
  },

  getUserSkills: async () => {
    return request<{ skills: any[] }>('/skills/user');
  },

  addUserSkill: async (skillName: string, proficiency: number = 3, confidence: number = 0.85) => {
    return request<any>('/skills/user', {
      method: 'POST',
      body: JSON.stringify({ skillName, proficiency, confidence }),
    });
  },

  removeUserSkill: async (skillId: string) => {
    return request<any>(`/skills/user/${skillId}`, {
      method: 'DELETE',
    });
  },
};

// ==================== CAREERS APIs ====================
export const careerApi = {
  getRecommendations: async () => {
    return request<{ recommendations: any[] }>('/careers/recommendations');
  },

  getAllCareers: async () => {
    return request<{ careers: any[] }>('/careers');
  },
};

// ==================== ROADMAP APIs ====================
export const roadmapApi = {
  generateRoadmap: async (careerId?: string) => {
    return request<{ roadmap: any }>('/roadmap/generate', {
      method: 'POST',
      body: JSON.stringify({ careerId }),
    });
  },

  getActiveRoadmap: async (careerId?: string) => {
    const query = careerId ? `?careerId=${careerId}` : '';
    return request<{ roadmap: any }>(`/roadmap${query}`);
  },

  updateItemStatus: async (itemId: string, status: 'pending' | 'in_progress' | 'completed') => {
    return request<any>(`/roadmap/items/${itemId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

// ==================== WHAT-IF SIMULATOR APIs ====================
export const simulatorApi = {
  runSimulation: async (simulatedSkillNames: string[], targetCareerId?: string, targetJobId?: string) => {
    return request<any>('/simulator/analyze', {
      method: 'POST',
      body: JSON.stringify({ simulatedSkillNames, targetCareerId, targetJobId }),
    });
  },

  getHistory: async () => {
    return request<{ simulations: any[] }>('/simulator/history');
  },
};

// ==================== GITHUB APIs ====================
export const githubApi = {
  analyzeProfile: async (username: string, forceRefresh: boolean = false) => {
    return request<any>('/github/analyze', {
      method: 'POST',
      body: JSON.stringify({ username, forceRefresh }),
    });
  },

  getStoredProfile: async () => {
    return request<any>('/github');
  },

  getRateLimit: async () => {
    return request<any>('/github/rate-limit');
  },
};
