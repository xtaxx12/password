import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Lock, Mail, Shield, AlertCircle, Check } from 'lucide-react';
import { useAuthStore } from '../stores/authStore';
import { calculatePasswordStrength } from '../crypto/cryptoService';

export default function RegisterPage() {
    const navigate = useNavigate();
    const { register, isLoading, error, clearError } = useAuthStore();

    const [formData, setFormData] = useState({
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [success, setSuccess] = useState(false);

    const passwordStrength = calculatePasswordStrength(formData.password);

    const requirements = [
        { met: formData.password.length >= 12, text: 'At least 12 characters' },
        { met: /[A-Z]/.test(formData.password), text: 'One uppercase letter' },
        { met: /[a-z]/.test(formData.password), text: 'One lowercase letter' },
        { met: /[0-9]/.test(formData.password), text: 'One number' },
        { met: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(formData.password), text: 'One special character' }
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();
        clearError();

        const result = await register(formData.email, formData.password, formData.confirmPassword);

        if (result.success) {
            setSuccess(true);
            setTimeout(() => navigate('/login'), 2000);
        }
    };

    const getStrengthColor = (score) => {
        const colors = ['bg-dark-600', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
        return colors[score];
    };

    if (success) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-dark-950 p-4">
                <div className="glass-card p-8 text-center animate-fade-in">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-green-500/20 mb-4">
                        <Check className="w-8 h-8 text-green-400" />
                    </div>
                    <h2 className="text-2xl font-bold text-white mb-2">Account Created!</h2>
                    <p className="text-dark-400">Redirecting to login...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-dark-950 p-4">
            {/* Background effects */}
            <div className="absolute inset-0 overflow-hidden">
                <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-primary-500/10 rounded-full blur-3xl" />
                <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-accent-500/10 rounded-full blur-3xl" />
            </div>

            <div className="w-full max-w-md relative z-10 animate-fade-in">
                {/* Logo */}
                <div className="text-center mb-8">
                    <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-accent-500 mb-4 shadow-glow">
                        <Shield className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="text-3xl font-bold gradient-text">SecureVault</h1>
                    <p className="text-dark-400 mt-2">Create your secure vault</p>
                </div>

                {/* Form Card */}
                <div className="glass-card p-8">
                    {error && (
                        <div className="mb-6 p-4 bg-red-500/10 border border-red-500/30 rounded-xl flex items-start gap-3">
                            <AlertCircle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
                            <p className="text-red-300 text-sm">{error}</p>
                        </div>
                    )}

                    <form onSubmit={handleSubmit} className="space-y-5">
                        {/* Email */}
                        <div>
                            <label className="input-label">Email</label>
                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                <input
                                    type="email"
                                    value={formData.email}
                                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    className="input-field pl-12"
                                    placeholder="you@example.com"
                                    required
                                    autoComplete="email"
                                />
                            </div>
                        </div>

                        {/* Password */}
                        <div>
                            <label className="input-label">Master Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.password}
                                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                                    className="input-field pl-12 pr-12"
                                    placeholder="••••••••••••"
                                    required
                                    autoComplete="new-password"
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-dark-300"
                                >
                                    {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                </button>
                            </div>

                            {/* Strength indicator */}
                            {formData.password && (
                                <div className="mt-3 space-y-2">
                                    <div className="h-1 bg-dark-700 rounded-full overflow-hidden">
                                        <div
                                            className={`strength-bar ${getStrengthColor(passwordStrength.score)}`}
                                            style={{ width: `${(passwordStrength.score / 5) * 100}%` }}
                                        />
                                    </div>
                                    <p className="text-xs text-dark-400">
                                        Strength: <span className="font-medium">{passwordStrength.label}</span>
                                    </p>
                                </div>
                            )}

                            {/* Requirements */}
                            <div className="mt-3 space-y-1">
                                {requirements.map((req, i) => (
                                    <div key={i} className="flex items-center gap-2 text-xs">
                                        <Check className={`w-3.5 h-3.5 ${req.met ? 'text-green-400' : 'text-dark-500'}`} />
                                        <span className={req.met ? 'text-dark-300' : 'text-dark-500'}>{req.text}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Confirm Password */}
                        <div>
                            <label className="input-label">Confirm Password</label>
                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                <input
                                    type={showPassword ? 'text' : 'password'}
                                    value={formData.confirmPassword}
                                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                                    className={`input-field pl-12 ${formData.confirmPassword && formData.password !== formData.confirmPassword
                                            ? 'input-field-error'
                                            : ''
                                        }`}
                                    placeholder="••••••••••••"
                                    required
                                    autoComplete="new-password"
                                />
                            </div>
                            {formData.confirmPassword && formData.password !== formData.confirmPassword && (
                                <p className="text-red-400 text-xs mt-1">Passwords do not match</p>
                            )}
                        </div>

                        {/* Submit */}
                        <button
                            type="submit"
                            disabled={isLoading || passwordStrength.score < 3 || formData.password !== formData.confirmPassword}
                            className="btn-primary w-full flex items-center justify-center gap-2"
                        >
                            {isLoading ? (
                                <>
                                    <div className="spinner" />
                                    <span>Creating account...</span>
                                </>
                            ) : (
                                <>
                                    <Shield className="w-5 h-5" />
                                    <span>Create Secure Vault</span>
                                </>
                            )}
                        </button>
                    </form>

                    {/* Login link */}
                    <p className="text-center text-dark-400 mt-6">
                        Already have an account?{' '}
                        <Link to="/login" className="text-primary-400 hover:text-primary-300 font-medium">
                            Sign in
                        </Link>
                    </p>
                </div>

                {/* Security note */}
                <div className="text-center text-dark-500 text-sm mt-6 space-y-1">
                    <p>🔒 Your master password is never sent to our servers</p>
                    <p>All encryption happens locally in your browser</p>
                </div>
            </div>
        </div>
    );
}
