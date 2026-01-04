import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Shield, Key, Settings, LogOut, Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuthStore } from '../stores/authStore';

export default function Layout() {
    const navigate = useNavigate();
    const { logout, user } = useAuthStore();
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const handleLogout = async () => {
        await logout();
        navigate('/login');
    };

    const navItems = [
        { to: '/vault', icon: Key, label: 'Vault' },
        { to: '/settings', icon: Settings, label: 'Settings' }
    ];

    return (
        <div className="min-h-screen bg-dark-950">
            {/* Mobile header */}
            <header className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-dark-900/80 backdrop-blur-xl border-b border-dark-800">
                <div className="flex items-center justify-between px-4 h-16">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center">
                            <Shield className="w-4 h-4 text-white" />
                        </div>
                        <span className="font-bold text-white">SecureVault</span>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        className="p-2 hover:bg-dark-800 rounded-lg"
                    >
                        {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </button>
                </div>
            </header>

            {/* Sidebar */}
            <aside className={`
                fixed top-0 left-0 z-40 h-screen w-72 
                glass-panel 
                transform transition-transform duration-300 ease-in-out
                lg:translate-x-0
                ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
            `}>
                <div className="flex flex-col h-full">
                    {/* Logo */}
                    <div className="hidden lg:flex items-center gap-4 px-6 h-20 border-b border-white/5 bg-white/5 backdrop-blur-sm">
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-accent-600 flex items-center justify-center shadow-glow">
                            <Shield className="w-6 h-6 text-white" />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold tracking-tight text-white">SecureVault</h1>
                            <span className="text-xs text-primary-400 font-medium tracking-wider">PREMIUM</span>
                        </div>
                    </div>

                    {/* Navigation */}
                    <nav className="flex-1 px-4 py-8 space-y-8 overflow-y-auto mt-16 lg:mt-0">
                        {/* Main Menu */}
                        <div className="space-y-1">
                            <h3 className="px-4 text-xs font-semibold text-dark-500 uppercase tracking-wider mb-2">Menu</h3>
                            {navItems.map(({ to, icon: Icon, label }) => (
                                <NavLink
                                    key={to}
                                    to={to}
                                    onClick={() => setSidebarOpen(false)}
                                    className={({ isActive }) => `
                                        flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group
                                        ${isActive
                                            ? 'bg-primary-500/10 text-primary-300 border border-primary-500/20 shadow-glow'
                                            : 'text-dark-300 hover:bg-white/5 hover:text-white'
                                        }
                                    `}
                                >
                                    <Icon className={({ isActive }) => `w-5 h-5 ${isActive ? 'text-primary-400' : 'group-hover:text-primary-400'}`} />
                                    <span className="font-medium">{label}</span>
                                    {label === 'Vault' && (
                                        <span className="ml-auto text-xs bg-dark-800 text-dark-400 px-2 py-0.5 rounded-full border border-white/5">
                                            12
                                        </span>
                                    )}
                                </NavLink>
                            ))}
                        </div>

                        {/* Categories (Mock) */}
                        <div className="space-y-1">
                            <h3 className="px-4 text-xs font-semibold text-dark-500 uppercase tracking-wider mb-2">Categories (Demo)</h3>
                            {['Work', 'Personal', 'Finance', 'Streaming'].map((cat) => (
                                <button key={cat} className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-dark-400 hover:text-white hover:bg-white/5 transition-colors group">
                                    <div className="w-2 h-2 rounded-full bg-dark-600 group-hover:bg-primary-500 transition-colors" />
                                    <span className="text-sm">{cat}</span>
                                </button>
                            ))}
                        </div>
                    </nav>

                    {/* User section */}
                    <div className="p-4 border-t border-white/5 bg-black/20 backdrop-blur-md">
                        <div className="flex items-center gap-3 px-3 py-2 mb-3 rounded-xl bg-white/5 border border-white/5">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-dark-700 to-dark-600 flex items-center justify-center border border-white/10">
                                <span className="text-sm font-bold text-white">
                                    {user?.email?.[0]?.toUpperCase() || 'U'}
                                </span>
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium text-white truncate">
                                    {user?.email || 'user@example.com'}
                                </p>
                                <p className="text-xs text-primary-400">Pro Account</p>
                            </div>
                        </div>

                        <button
                            onClick={handleLogout}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-dark-400 hover:bg-red-500/10 hover:text-red-400 hover:border hover:border-red-500/20 transition-all"
                        >
                            <LogOut className="w-4 h-4" />
                            <span>Sign Out</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Overlay for mobile */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-30 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Main content */}
            <main className="lg:ml-64 min-h-screen pt-16 lg:pt-0">
                <div className="p-6 lg:p-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
}
