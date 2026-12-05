import axios from "axios";

const api = axios.create({
  baseURL: process.env.REACT_APP_API_URL || "http://localhost:8000/api",
  timeout: 60000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("cognix_token");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem("cognix_token");
      window.location.href = "/login";
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => api.post("/register/", data, { headers: { "Content-Type": "multipart/form-data" } }),
  login: (data) => api.post("/login/", data),
  logout: () => api.post("/logout/"),
};

export const profileAPI = {
  getProfile: () => api.get("/profile/"),
  updateProfile: (data) => api.put("/profile/", data),
};

export const interviewAPI = {
  startSession: (data) => api.post("/start-interview/", data),
  getSessionQuestions: (sessionId) => api.get(`/session-questions/${sessionId}/`),
  submitAnswer: (data) => api.post("/submit-answer/", data, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 300000,
  }),
  analyze: (sessionId) => api.post(`/analyze/${sessionId}/`),
  getResults: (sessionId) => api.get(`/results/${sessionId}/`),
  getFinalReport: (sessionId) => api.get(`/final-report/${sessionId}/`),
  checkFrame: (frameB64) => api.post("/check-frame/", { frame: frameB64 }, { timeout: 5000 }),
  getSessions: () => api.get("/sessions/"),
  getProgress: (domain) => api.get("/progress/", { params: domain ? { domain } : {} }),
};

export default api;
