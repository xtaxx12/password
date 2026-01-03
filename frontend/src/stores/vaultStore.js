/**
 * Vault Store - Zustand
 * Manages vault entries state
 */

import { create } from 'zustand';

export const useVaultStore = create((set, get) => ({
    // State
    entries: [],
    selectedEntry: null,
    isLoading: false,
    filter: {
        category: null,
        search: ''
    },

    // Actions
    setEntries: (entries) => set({ entries }),

    addEntry: (entry) => set((state) => ({
        entries: [entry, ...state.entries]
    })),

    updateEntry: (id, updates) => set((state) => ({
        entries: state.entries.map(entry =>
            entry.id === id ? { ...entry, ...updates } : entry
        )
    })),

    removeEntry: (id) => set((state) => ({
        entries: state.entries.filter(entry => entry.id !== id),
        selectedEntry: state.selectedEntry?.id === id ? null : state.selectedEntry
    })),

    selectEntry: (entry) => set({ selectedEntry: entry }),

    setFilter: (filter) => set((state) => ({
        filter: { ...state.filter, ...filter }
    })),

    clearFilter: () => set({
        filter: { category: null, search: '' }
    }),

    setLoading: (isLoading) => set({ isLoading }),

    // Computed
    getFilteredEntries: () => {
        const { entries, filter } = get();

        return entries.filter(entry => {
            if (filter.category && entry.category !== filter.category) {
                return false;
            }

            if (filter.search) {
                const search = filter.search.toLowerCase();
                return (
                    entry.name?.toLowerCase().includes(search) ||
                    entry.url?.toLowerCase().includes(search)
                );
            }

            return true;
        });
    }
}));

export default useVaultStore;
