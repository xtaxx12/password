/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,jsx}",
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                primary: {
                    50: '#ecfeff',
                    100: '#cffafe',
                    200: '#a5f3fc',
                    300: '#67e8f9',
                    400: '#22d3ee',
                    500: '#06b6d4', // Electric Cyan
                    600: '#0891b2',
                    700: '#0e7490',
                    800: '#155e75',
                    900: '#164e63',
                    950: '#083344'
                },
                accent: {
                    50: '#f5f3ff', // Violet vibe for secondary actions
                    100: '#ede9fe',
                    200: '#ddd6fe',
                    300: '#c4b5fd',
                    400: '#a78bfa',
                    500: '#8b5cf6',
                    600: '#7c3aed',
                    700: '#6d28d9',
                    800: '#9400d3', // Neon Purple
                    900: '#4c1d95',
                    950: '#2e1065'
                },
                dark: {
                    50: '#f9fafb',
                    100: '#f3f4f6',
                    200: '#e2e8f0',
                    300: '#d1d5db',
                    400: '#94a3b8',
                    500: '#64748b',
                    600: '#475569',
                    700: '#374151',
                    800: '#1f2937',
                    900: '#111827',
                    950: '#030712' // Almost pure black
                }
            },
            fontFamily: {
                sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
                mono: ['JetBrains Mono', 'monospace']
            },
            animation: {
                'fade-in': 'fadeIn 0.5s ease-out',
                'slide-up': 'slideUp 0.3s ease-out',
                'slide-down': 'slideDown 0.3s ease-out',
                'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
                'shimmer': 'shimmer 2s linear infinite',
                'glow': 'glow 2s ease-in-out infinite alternate'
            },
            keyframes: {
                fadeIn: {
                    '0%': { opacity: '0' },
                    '100%': { opacity: '1' }
                },
                slideUp: {
                    '0%': { opacity: '0', transform: 'translateY(10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' }
                },
                slideDown: {
                    '0%': { opacity: '0', transform: 'translateY(-10px)' },
                    '100%': { opacity: '1', transform: 'translateY(0)' }
                },
                shimmer: {
                    '0%': { backgroundPosition: '-200% 0' },
                    '100%': { backgroundPosition: '200% 0' }
                },
                glow: {
                    '0%': { boxShadow: '0 0 5px #06b6d4, 0 0 10px #06b6d4' },
                    '100%': { boxShadow: '0 0 20px #06b6d4, 0 0 30px #06b6d4' }
                }
            },
            backdropBlur: {
                xs: '2px',
                xl: '20px'
            },
            boxShadow: {
                'glow': '0 0 15px rgba(6, 182, 212, 0.3)', // Cyan glow
                'glow-lg': '0 0 30px rgba(6, 182, 212, 0.4)',
                'glow-purple': '0 0 15px rgba(139, 92, 246, 0.3)', // Purple glow
                'glass': '0 8px 32px 0 rgba(0, 0, 0, 0.37)'
            },
            backgroundImage: {
                'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
                'glass-gradient': 'linear-gradient(145deg, rgba(255, 255, 255, 0.05) 0%, rgba(255, 255, 255, 0.01) 100%)'
            }
        },
    },
    plugins: [],
}
