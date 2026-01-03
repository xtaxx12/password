import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../stores/authStore';

export default function ProtectedRoute() {
    const { isAuthenticated, accessToken } = useAuthStore();

    if (!isAuthenticated && !accessToken) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}
