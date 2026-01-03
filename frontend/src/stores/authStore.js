/**
 * Auth Store - Zustand
 * Manages authentication state securely
 * 
 * SECURITY: Access token stored in memory only (not localStorage)
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import api from '../services/api';

export const useAuthStore = create(
    persist(
        (set, get) => ({
            // State
            user: null,
            accessToken: null, // In-memory only (not persisted)
            isAuthenticated: false,
            isLoading: false,
            error: null,

            // Actions
            setAccessToken: (token) => {
                set({ accessToken: token, isAuthenticated: !!token });
            },

            login: async (email, password) => {
                set({ isLoading: true, error: null });

                try {
                    const response = await api.post('/auth/login', { email, password });
                    const { accessToken, user } = response.data;

                    set({
                        user,
                        accessToken,
                        isAuthenticated: true,
                        isLoading: false
                    });

                    return { success: true };
                } catch (error) {
                    const message = error.response?.data?.message || 'Login failed';
                    set({ error: message, isLoading: false });
                    return { success: false, error: message };
                }
            },

            register: async (email, password, confirmPassword) => {
                set({ isLoading: true, error: null });

                try {
                    await api.post('/auth/register', { email, password, confirmPassword });
                    set({ isLoading: false });
                    return { success: true };
                } catch (error) {
                    const message = error.response?.data?.message || 'Registration failed';
                    set({ error: message, isLoading: false });
                    return { success: false, error: message };
                }
            },

            logout: async () => {
                try {
                    await api.post('/auth/logout');
                } catch (error) {
                    // Continue with logout even if API call fails
                    console.error('Logout API error:', error);
                }

                // Clear encryption key from memory
                window.encryptionKey = null;

                set({
                    user: null,
                    accessToken: null,
                    isAuthenticated: false,
                    error: null
                });
            },

            refresh: async () => {
                try {
                    const response = await api.post('/auth/refresh');
                    const { accessToken } = response.data;

                    set({ accessToken, isAuthenticated: true });
                    return true;
                } catch (error) {
                    // Refresh failed, clear auth state
                    set({
                        user: null,
                        accessToken: null,
                        isAuthenticated: false
                    });
                    return false;
                }
            },

            clearError: () => set({ error: null })
        }),
        {
            name: 'auth-storage',
            storage: createJSONStorage(() => sessionStorage),
            // Only persist user info, NOT the access token
            partialize: (state) => ({ user: state.user })
        }
    )
);

export default useAuthStore;
