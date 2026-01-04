import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, Search, Key, Globe, Copy, Trash2, Edit2, Shield,
    Check, Eye, EyeOff, RefreshCw, FolderOpen
} from 'lucide-react';
import api from '../services/api';
import { useVaultStore } from '../stores/vaultStore';
import VaultEntryModal from '../components/VaultEntryModal';
import PasswordGenerator from '../components/PasswordGenerator';

const CATEGORIES = [
    { value: 'all', label: 'All', icon: FolderOpen },
    { value: 'general', label: 'General', icon: Key },
    { value: 'work', label: 'Work', icon: Globe },
    { value: 'finance', label: 'Finance', icon: Key },
    { value: 'social', label: 'Social', icon: Globe }
];

export default function VaultPage() {
    const queryClient = useQueryClient();
    const { filter, setFilter, getFilteredEntries, setEntries } = useVaultStore();

    const [isModalOpen, setIsModalOpen] = useState(false);
    const [editingEntry, setEditingEntry] = useState(null);
    const [copiedId, setCopiedId] = useState(null);
    const [showGeneratorModal, setShowGeneratorModal] = useState(false);

    // Fetch vault entries
    const { data, isLoading, error } = useQuery({
        queryKey: ['vault', filter.category],
        queryFn: async () => {
            const params = new URLSearchParams();
            if (filter.category && filter.category !== 'all') {
                params.append('category', filter.category);
            }
            const response = await api.get(`/vault?${params}`);
            return response.data.entries;
        }
    });

    useEffect(() => {
        if (data) {
            setEntries(data);
        }
    }, [data, setEntries]);

    // Delete mutation
    const deleteMutation = useMutation({
        mutationFn: (id) => api.delete(`/vault/${id}`),
        onSuccess: () => {
            queryClient.invalidateQueries(['vault']);
        }
    });

    const handleCopy = async (text, id) => {
        await navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleEdit = (entry) => {
        setEditingEntry(entry);
        setIsModalOpen(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Are you sure you want to delete this entry?')) {
            deleteMutation.mutate(id);
        }
    };

    const filteredEntries = getFilteredEntries();

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-bold text-white">My Vault</h1>
                    <p className="text-dark-400 mt-1">
                        {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
                    </p>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={() => setShowGeneratorModal(true)}
                        className="btn-secondary flex items-center gap-2"
                    >
                        <RefreshCw className="w-4 h-4" />
                        <span className="hidden sm:inline">Generate</span>
                    </button>
                    <button
                        onClick={() => { setEditingEntry(null); setIsModalOpen(true); }}
                        className="btn-primary flex items-center gap-2"
                    >
                        <Plus className="w-4 h-4" />
                        <span>Add Entry</span>
                    </button>
                </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
                {/* Search */}
                <div className="relative flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                    <input
                        type="text"
                        placeholder="Search vault..."
                        value={filter.search}
                        onChange={(e) => setFilter({ search: e.target.value })}
                        className="input-field pl-12"
                    />
                </div>

                {/* Category tabs */}
                <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0">
                    {CATEGORIES.map(({ value, label }) => (
                        <button
                            key={value}
                            onClick={() => setFilter({ category: value === 'all' ? null : value })}
                            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${(filter.category === value) || (value === 'all' && !filter.category)
                                ? 'bg-primary-500/20 text-primary-300 border border-primary-500/30'
                                : 'bg-dark-800 text-dark-400 border border-dark-700 hover:border-dark-600'
                                }`}
                        >
                            {label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Loading state */}
            {isLoading && (
                <div className="flex justify-center py-12">
                    <div className="spinner w-8 h-8" />
                </div>
            )}

            {/* Error state */}
            {error && (
                <div className="glass-card p-6 text-center">
                    <p className="text-red-400">Failed to load vault entries</p>
                    <button
                        onClick={() => queryClient.invalidateQueries(['vault'])}
                        className="btn-secondary mt-4"
                    >
                        Try Again
                    </button>
                </div>
            )}

            {/* Empty state */}
            {!isLoading && !error && filteredEntries.length === 0 && (
                <div className="flex flex-col items-center justify-center py-20 animate-fade-in relative overflow-hidden">
                    {/* Background Glow */}
                    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-primary-500/10 blur-[100px] rounded-full pointer-events-none" />

                    <div className="group relative mb-8">
                        <div className="relative w-32 h-32 glass-card flex items-center justify-center border-primary-500/30 shadow-glow group-hover:scale-105 transition-transform duration-500">
                            <Shield className="w-16 h-16 text-primary-400 drop-shadow-[0_0_15px_rgba(6,182,212,0.5)]" />
                        </div>
                        {/* Decorative floating icons */}
                        <div className="absolute -right-6 -top-4 glass-card p-2 rounded-xl animate-pulse-slow">
                            <Key className="w-6 h-6 text-accent-400" />
                        </div>
                        <div className="absolute -left-6 -bottom-4 glass-card p-2 rounded-xl animate-pulse-slow delay-700">
                            <Globe className="w-6 h-6 text-primary-400" />
                        </div>
                    </div>

                    <h3 className="text-3xl font-bold text-white mb-3 tracking-tight">Your Vault is Empty</h3>
                    <p className="text-dark-300 mb-8 max-w-md text-center text-lg leading-relaxed">
                        Securely store your passwords, credit cards, and notes with
                        <span className="text-primary-400 font-medium"> military-grade encryption</span>.
                    </p>

                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="btn-primary group relative px-8 py-4 text-lg"
                    >
                        <span className="relative z-10 flex items-center gap-2">
                            <Plus className="w-6 h-6 group-hover:rotate-90 transition-transform duration-300" />
                            Create First Entry
                        </span>
                    </button>
                </div>
            )}

            {/* Entries grid */}
            {!isLoading && !error && filteredEntries.length > 0 && (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {filteredEntries.map((entry) => (
                        <VaultCard
                            key={entry.id}
                            entry={entry}
                            onEdit={handleEdit}
                            onDelete={handleDelete}
                            onCopy={handleCopy}
                            copiedId={copiedId}
                        />
                    ))}
                </div>
            )}

            {/* Modals */}
            {isModalOpen && (
                <VaultEntryModal
                    entry={editingEntry}
                    onClose={() => { setIsModalOpen(false); setEditingEntry(null); }}
                />
            )}

            {showGeneratorModal && (
                <PasswordGenerator onClose={() => setShowGeneratorModal(false)} />
            )}
        </div>
    );
}

function VaultCard({ entry, onEdit, onDelete, onCopy, copiedId }) {
    const [showPassword, setShowPassword] = useState(false);
    const CategoryIcon = CATEGORIES.find(c => c.value === entry.category)?.icon || Key;

    return (
        <div className="glass-card p-4 hover:border-primary-500/50 transition-colors cursor-pointer group" onClick={() => onEdit(entry)}>
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-dark-800 rounded-lg">
                        <Key className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                        <h3 className="font-bold text-white">{entry.name}</h3>
                        <p className="text-xs text-dark-400">{entry.category}</p>
                    </div>
                </div>
            </div>

            <div className="flex gap-2 mt-4">
                <button
                    onClick={(e) => { e.stopPropagation(); onCopy(entry.password, `pass-${entry.id}`); }}
                    className="p-2 hover:bg-white/10 rounded text-dark-300"
                >
                    <Copy className="w-4 h-4" />
                </button>
                <button
                    onClick={(e) => { e.stopPropagation(); onDelete(entry.id); }}
                    className="p-2 hover:bg-red-500/20 rounded text-red-400 ml-auto"
                >
                    <Trash2 className="w-4 h-4" />
                </button>
            </div>
        </div>
    );
}
