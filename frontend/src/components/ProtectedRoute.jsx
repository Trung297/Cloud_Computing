import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ allowedRoles }) => {
    const { user, loading } = useAuth();

    if (loading) {
        return <div className="vh-100 d-flex justify-content-center align-items-center">Loading...</div>;
    }

    if (!user) {
        return <Navigate to="/login" replace />;
    }

    if (allowedRoles) {
        // Đảm bảo userRoles luôn là một mảng để xử lý logic API .NET linh hoạt
        const userRoles = Array.isArray(user.role) ? user.role : [user.role];
        
        // Kiểm tra xem user có ít nhất 1 role nằm trong allowedRoles không
        const hasRequiredRole = userRoles.some(role => allowedRoles.includes(role));
        
        if (!hasRequiredRole) {
            return <Navigate to="/" replace />; // Đưa về trang chủ nếu không có quyền
        }
    }

    return <Outlet />;
};

export default ProtectedRoute;