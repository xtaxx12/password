import { useAuthStore } from '../stores/authStore';
import { Shield, Key, Clock, AlertTriangle } from 'lucide-react';

export default function SettingsPage() {
    const { user } = useAuthStore();

    return (
        <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
            <h1 className="text-2xl font-bold text-white">Settings</h1>

            {/* Account Info */}
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Shield className="w-5 h-5 text-primary-400" />
                    Account
                </h2>

                <div className="space-y-4">
                    <div>
                        <label className="text-sm text-dark-400">Email</label>
                        <p className="text-white">{user?.email || 'user@example.com'}</p>
                    </div>

                    <div>
                        <label className="text-sm text-dark-400">Account Created</label>
                        <p className="text-white">
                            {user?.createdAt
                                ? new Date(user.createdAt).toLocaleDateString()
                                : 'N/A'
                            }
                        </p>
                    </div>
                </div>
            </div>

            {/* Security Settings */}
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Key className="w-5 h-5 text-primary-400" />
                    Security
                </h2>

                <div className="space-y-4">
                    <button className="btn-secondary w-full text-left flex items-center justify-between">
                        <span>Change Master Password</span>
                        <span className="text-dark-400">→</span>
                    </button>

                    <button className="btn-secondary w-full text-left flex items-center justify-between">
                        <span>Two-Factor Authentication</span>
                        <span className="badge badge-warning">Coming Soon</span>
                    </button>

                    <button className="btn-secondary w-full text-left flex items-center justify-between">
                        <span>Active Sessions</span>
                        <span className="text-dark-400">→</span>
                    </button>
                </div>
            </div>

            {/* Audit Log */}
            <div className="glass-card p-6">
                <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                    <Clock className="w-5 h-5 text-primary-400" />
                    Recent Activity
                </h2>

                <p className="text-dark-400 text-sm">
                    View your recent login and vault access activity.
                </p>

                <button className="btn-secondary mt-4">
                    View Audit Log
                </button>
            </div>

            {/* Danger Zone */}
            <div className="glass-card p-6 border-red-500/30">
                <h2 className="text-lg font-semibold text-red-400 mb-4 flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5" />
                    Danger Zone
                </h2>

                <p className="text-dark-400 text-sm mb-4">
                    These actions are irreversible. Proceed with caution.
                </p>

                <div className="space-y-3">
                    <button className="btn-danger w-full">
                        Export All Data
                    </button>
                    <button className="w-full px-6 py-3 bg-transparent border border-red-500/50 text-red-400 rounded-xl hover:bg-red-500/10 transition-colors">
                        Delete Account
                    </button>
                </div>
            </div>
        </div>
    );
}
