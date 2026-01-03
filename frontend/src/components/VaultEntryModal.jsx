import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, Save, Eye, EyeOff, RefreshCw } from 'lucide-react';
import api from '../services/api';
import { generatePassword, calculatePasswordStrength } from '../crypto/cryptoService';

const CATEGORIES = ['general', 'work', 'finance', 'social', 'other'];

export default function VaultEntryModal({ entry, onClose }) {
    const queryClient = useQueryClient();
    const isEditing = !!entry;

    const [formData, setFormData] = useState({
        name: entry?.name || '',
        username: '',
        password: '',
        url: entry?.url || '',
        notes: '',
        category: entry?.category || 'general'
    });

    const [showPassword, setShowPassword] = useState(false);
    const passwordStrength = calculatePasswordStrength(formData.password);

    // Create/Update mutation
    const mutation = useMutation({
        mutationFn: async (data) => {
            // In production, encrypt locally before sending
            const payload = {
                name: data.name,
                encryptedData: btoa(JSON.stringify({ username: data.username, password: data.password })),
                iv: 'mock-iv',
                tag: 'mock-tag',
                url: data.url || null,
                notes: data.notes || null,
                category: data.category
            };

            if (isEditing) {
                return api.put(`/vault/${entry.id}`, payload);
            }
            return api.post('/vault', payload);
        },
        onSuccess: () => {
            queryClient.invalidateQueries(['vault']);
            onClose();
        }
    });

    const handleSubmit = (e) => {
        e.preventDefault();
        mutation.mutate(formData);
    };

    const handleGeneratePassword = () => {
        const newPassword = generatePassword(20, {
            includeUppercase: true,
            includeLowercase: true,
            includeNumbers: true,
            includeSpecial: true
        });
        setFormData({ ...formData, password: newPassword });
    };

    const getStrengthColor = (score) => {
        const colors = ['bg-dark-600', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
        return colors[score];
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            {/* Overlay */}
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            {/* Modal */}
            <div className="relative w-full max-w-lg glass-card p-6 animate-slide-up">
                {/* Header */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white">
                        {isEditing ? 'Edit Entry' : 'New Entry'}
                    </h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-dark-400" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Name */}
                    <div>
                        <label className="input-label">Name</label>
                        <input
                            type="text"
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            className="input-field"
                            placeholder="e.g., GitHub"
                            required
                        />
                    </div>

                    {/* Username */}
                    <div>
                        <label className="input-label">Username / Email</label>
                        <input
                            type="text"
                            value={formData.username}
                            onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                            className="input-field"
                            placeholder="user@example.com"
                        />
                    </div>

                    {/* Password */}
                    <div>
                        <label className="input-label">Password</label>
                        <div className="relative">
                            <input
                                type={showPassword ? 'text' : 'password'}
                                value={formData.password}
                                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                className="input-field pr-24"
                                placeholder="••••••••••••"
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                                <button
                                    type="button"
                                    onClick={handleGeneratePassword}
                                    className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
                                    title="Generate password"
                                >
                                    <RefreshCw className="w-4 h-4 text-primary-400" />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
                                >
                                    {showPassword ? (
                                        <EyeOff className="w-4 h-4 text-dark-400" />
                                    ) : (
                                        <Eye className="w-4 h-4 text-dark-400" />
                                    )}
                                </button>
                            </div>
                        </div>

                        {/* Strength indicator */}
                        {formData.password && (
                            <div className="mt-2">
                                <div className="h-1 bg-dark-700 rounded-full overflow-hidden">
                                    <div
                                        className={`h-full transition-all ${getStrengthColor(passwordStrength.score)}`}
                                        style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                                    />
                                </div>
                                <p className="text-xs text-dark-400 mt-1">
                                    {passwordStrength.label}
                                </p>
                            </div>
                        )}
                    </div>

                    {/* URL */}
                    <div>
                        <label className="input-label">Website URL</label>
                        <input
                            type="url"
                            value={formData.url}
                            onChange={(e) => setFormData({ ...formData, url: e.target.value })}
                            className="input-field"
                            placeholder="https://example.com"
                        />
                    </div>

                    {/* Category */}
                    <div>
                        <label className="input-label">Category</label>
                        <select
                            value={formData.category}
                            onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                            className="input-field"
                        >
                            {CATEGORIES.map(cat => (
                                <option key={cat} value={cat}>
                                    {cat.charAt(0).toUpperCase() + cat.slice(1)}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Notes */}
                    <div>
                        <label className="input-label">Notes</label>
                        <textarea
                            value={formData.notes}
                            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                            className="input-field resize-none"
                            rows={3}
                            placeholder="Additional notes..."
                        />
                    </div>

                    {/* Error */}
                    {mutation.error && (
                        <p className="text-red-400 text-sm">
                            {mutation.error.response?.data?.message || 'Failed to save entry'}
                        </p>
                    )}

                    {/* Actions */}
                    <div className="flex gap-3 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="btn-secondary flex-1"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={mutation.isPending || !formData.name}
                            className="btn-primary flex-1 flex items-center justify-center gap-2"
                        >
                            {mutation.isPending ? (
                                <div className="spinner" />
                            ) : (
                                <>
                                    <Save className="w-4 h-4" />
                                    <span>{isEditing ? 'Update' : 'Save'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
