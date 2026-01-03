import { useState } from 'react';
import { X, Copy, Check, RefreshCw } from 'lucide-react';
import { generatePassword, calculatePasswordStrength } from '../crypto/cryptoService';

export default function PasswordGenerator({ onClose }) {
    const [password, setPassword] = useState('');
    const [copied, setCopied] = useState(false);

    const [options, setOptions] = useState({
        length: 16,
        includeUppercase: true,
        includeLowercase: true,
        includeNumbers: true,
        includeSpecial: true
    });

    const strength = calculatePasswordStrength(password);

    const handleGenerate = () => {
        const newPassword = generatePassword(options.length, {
            includeUppercase: options.includeUppercase,
            includeLowercase: options.includeLowercase,
            includeNumbers: options.includeNumbers,
            includeSpecial: options.includeSpecial
        });
        setPassword(newPassword);
        setCopied(false);
    };

    const handleCopy = async () => {
        await navigator.clipboard.writeText(password);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    const getStrengthColor = (score) => {
        const colors = ['bg-dark-600', 'bg-red-500', 'bg-orange-500', 'bg-yellow-500', 'bg-lime-500', 'bg-green-500'];
        return colors[score];
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
                className="absolute inset-0 bg-black/70 backdrop-blur-sm"
                onClick={onClose}
            />

            <div className="relative w-full max-w-md glass-card p-6 animate-slide-up">
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-xl font-bold text-white">Password Generator</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-dark-700 rounded-lg transition-colors"
                    >
                        <X className="w-5 h-5 text-dark-400" />
                    </button>
                </div>

                {/* Generated Password */}
                <div className="mb-6">
                    <div className="relative">
                        <input
                            type="text"
                            value={password}
                            readOnly
                            className="input-field font-mono text-lg pr-24"
                            placeholder="Click generate..."
                        />
                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex gap-1">
                            <button
                                onClick={handleGenerate}
                                className="p-2 hover:bg-dark-600 rounded-lg transition-colors"
                                title="Generate"
                            >
                                <RefreshCw className="w-4 h-4 text-primary-400" />
                            </button>
                            <button
                                onClick={handleCopy}
                                disabled={!password}
                                className="p-2 hover:bg-dark-600 rounded-lg transition-colors disabled:opacity-50"
                                title="Copy"
                            >
                                {copied ? (
                                    <Check className="w-4 h-4 text-green-400" />
                                ) : (
                                    <Copy className="w-4 h-4 text-dark-400" />
                                )}
                            </button>
                        </div>
                    </div>

                    {/* Strength indicator */}
                    {password && (
                        <div className="mt-3">
                            <div className="h-2 bg-dark-700 rounded-full overflow-hidden">
                                <div
                                    className={`h-full transition-all ${getStrengthColor(strength.score)}`}
                                    style={{ width: `${(strength.score / 5) * 100}%` }}
                                />
                            </div>
                            <p className="text-sm text-dark-400 mt-1 text-center">
                                {strength.label}
                            </p>
                        </div>
                    )}
                </div>

                {/* Options */}
                <div className="space-y-4">
                    {/* Length slider */}
                    <div>
                        <div className="flex items-center justify-between mb-2">
                            <label className="text-sm text-dark-300">Length</label>
                            <span className="text-sm font-mono text-primary-400">{options.length}</span>
                        </div>
                        <input
                            type="range"
                            min="8"
                            max="64"
                            value={options.length}
                            onChange={(e) => setOptions({ ...options, length: parseInt(e.target.value) })}
                            className="w-full h-2 bg-dark-700 rounded-lg appearance-none cursor-pointer accent-primary-500"
                        />
                    </div>

                    {/* Character options */}
                    <div className="grid grid-cols-2 gap-3">
                        {[
                            { key: 'includeUppercase', label: 'Uppercase (A-Z)' },
                            { key: 'includeLowercase', label: 'Lowercase (a-z)' },
                            { key: 'includeNumbers', label: 'Numbers (0-9)' },
                            { key: 'includeSpecial', label: 'Symbols (!@#$)' }
                        ].map(({ key, label }) => (
                            <label key={key} className="flex items-center gap-3 cursor-pointer">
                                <input
                                    type="checkbox"
                                    checked={options[key]}
                                    onChange={(e) => setOptions({ ...options, [key]: e.target.checked })}
                                    className="w-4 h-4 rounded border-dark-600 bg-dark-700 text-primary-500 focus:ring-primary-500"
                                />
                                <span className="text-sm text-dark-300">{label}</span>
                            </label>
                        ))}
                    </div>
                </div>

                {/* Generate button */}
                <button
                    onClick={handleGenerate}
                    className="btn-primary w-full mt-6 flex items-center justify-center gap-2"
                >
                    <RefreshCw className="w-4 h-4" />
                    Generate Password
                </button>
            </div>
        </div>
    );
}
