import axios from "axios";
import * as auth from "../services/auth";

export const api = axios.create({
  baseURL: 'http://3.110.173.238:3000/api',
});


// Request interceptor to include the access token in headers
api.interceptors.request.use(async (config) => {
  const session = await auth.getSession();

  if (session?.accessToken) {
    // Ensure headers object exists
    config.headers = config.headers || {};
    
    // Merge Authorization header
    config.headers.Authorization = `Bearer ${session.accessToken}`;
  }

  return config;
}, (error) => {
  return Promise.reject(error);
});


// Response interceptor to handle 401 errors and attempt token refresh
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      try {
        const current = await auth.getSession();
        if (!current) throw new Error('No session');

        const next = await auth.refreshSession(current);

        // attach new token
        originalRequest.headers.Authorization = `Bearer ${next.accessToken}`;

        return api(originalRequest); // retry request
      } catch (err) {
        await auth.clearSession();
        auth.notifySessionExpired();
        return Promise.reject(err);
      }
    }
    return Promise.reject(error);
  }
);