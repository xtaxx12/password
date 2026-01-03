/**
 * API Service
 * Axios instance with interceptors for auth
 * 
 * SECURITY: Handles token refresh automatically
 */

import axios from 'axios';
import { useAuthStore } from '../stores/authStore';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json'
    },
    withCredentials: true // Required for refresh token cookies
});

// Request interceptor - add access token
api.interceptors.request.use(
    (config) => {
        const { accessToken } = useAuthStore.getState();

        if (accessToken) {
            config.headers.Authorization = `Bearer ${accessToken}`;
        }

        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
    (response) => response,
    async (error) => {
        const originalRequest = error.config;

        // If 401 and not already retried
        if (error.response?.status === 401 && !originalRequest._retry) {
            originalRequest._retry = true;

            // Don't try to refresh if this was a login/register request
            if (originalRequest.url.includes('/auth/login') ||
                originalRequest.url.includes('/auth/register')) {
                return Promise.reject(error);
            }

            try {
                // Attempt token refresh
                const refreshed = await useAuthStore.getState().refresh();

                if (refreshed) {
                    // Retry original request with new token
                    const { accessToken } = useAuthStore.getState();
                    originalRequest.headers.Authorization = `Bearer ${accessToken}`;
                    return api(originalRequest);
                }
            } catch (refreshError) {
                // Refresh failed, logout
                await useAuthStore.getState().logout();
                window.location.href = '/login';
                return Promise.reject(refreshError);
            }
        }

        return Promise.reject(error);
    }
);

export default api;
