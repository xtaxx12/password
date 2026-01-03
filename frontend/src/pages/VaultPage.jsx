import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
    Plus, Search, Key, Globe, Copy, Trash2, Edit2,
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
                <div className="glass-card p-12 text-center">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-dark-800 mb-4">
                        <Key className="w-8 h-8 text-dark-400" />
                    </div>
                    <h3 className="text-xl font-semibold text-white mb-2">No entries yet</h3>
                    <p className="text-dark-400 mb-6">Start by adding your first password</p>
                    <button
                        onClick={() => setIsModalOpen(true)}
                        className="btn-primary"
                    >
                        <Plus className="w-4 h-4 mr-2" />
                        Add Entry
                    </button>
                </div>
            )}

            {/* Entries grid */}
            {!isLoading && !error && filteredEntries.length > 0 && (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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

    return (
        <div className="vault-card group">
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center">
                        <Key className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                        <h3 className="font-semibold text-white">{entry.name}</h3>
                        {entry.url && (
                            <p className="text-sm text-dark-400 truncate max-w-[150px]">{entry.url}</p>
                        )}
                    </div>
                </div>
                <span className="badge badge-primary">{entry.category}</span>
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2 mt-4 pt-4 border-t border-dark-700/50">
                <button
                    onClick={() => onCopy(entry.name, `name-${entry.id}`)}
                    className="p-2 rounded-lg hover:bg-dark-700/50 transition-colors"
                    title="Copy username"
                >
                    {copiedId === `name-${entry.id}` ? (
                        <Check className="w-4 h-4 text-green-400" />
                    ) : (
                        <Copy className="w-4 h-4 text-dark-400" />
                    )}
                </button>

                <button
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-2 rounded-lg hover:bg-dark-700/50 transition-colors"
                    title="Toggle password"
                >
                    {showPassword ? (
                        <EyeOff className="w-4 h-4 text-dark-400" />
                    ) : (
                        <Eye className="w-4 h-4 text-dark-400" />
                    )}
                </button>

                <div className="flex-1" />

                <button
                    onClick={() => onEdit(entry)}
                    className="p-2 rounded-lg hover:bg-dark-700/50 transition-colors"
                    title="Edit"
                >
                    <Edit2 className="w-4 h-4 text-dark-400" />
                </button>

                <button
                    onClick={() => onDelete(entry.id)}
                    className="p-2 rounded-lg hover:bg-red-500/20 transition-colors"
                    title="Delete"
                >
                    <Trash2 className="w-4 h-4 text-red-400" />
                </button>
            </div>
        </div>
    );
}
