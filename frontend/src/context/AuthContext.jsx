import { createContext, useState, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/api'; 

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const navigate = useNavigate();

    const decodeJWT = (token) => {
        try {
            const base64Url = token.split('.')[1];
            const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
            const jsonPayload = decodeURIComponent(window.atob(base64).split('').map(function(c) {
                return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
            }).join(''));
            return JSON.parse(jsonPayload);
        } catch (error) {
            return null;
        }
    };

    useEffect(() => {
        const token = localStorage.getItem('jwt_token');
        if (token) {
            const decoded = decodeJWT(token);
            if (decoded && decoded.exp * 1000 > Date.now()) {
                setUser({
                    id: decoded.sub || decoded.nameid,
                    email: decoded.email,
                    role: decoded.role || decoded.Role,
                    tenantId: decoded.tenantId || decoded.TenantId
                });
            } else {
                localStorage.removeItem('jwt_token');
            }
        }
        setLoading(false);

        const handleUnauthorized = () => {
            logout();
            toast.error('Session expired. Please sign in again.');
        };
        window.addEventListener('unauthorized', handleUnauthorized);
        return () => window.removeEventListener('unauthorized', handleUnauthorized);
    }, []);

    // GỌI THẲNG API BACKEND, KHÔNG CHỨA BẤT KỲ ĐOẠN IF (EMAIL === ...) NÀO Ở ĐÂY
    const login = async (email, password) => {
        try {
            const response = await api.post('/auth/login', { email, password });
            
            // Xử lý cả 2 trường hợp JSON trả về từ .NET (token hoặc Token)
            const token = response.data?.token || response.data?.Token; 

            if (!token) {
                throw new Error("No token received from server.");
            }

            localStorage.setItem('jwt_token', token);
            
            const decoded = decodeJWT(token);
            setUser({
                id: decoded.sub || decoded.nameid,
                email: decoded.email,
                role: decoded.role || decoded.Role,
                tenantId: decoded.tenantId || decoded.TenantId
            });
            
            return true; 
        } catch (error) {
            throw error; 
        }
    };

    const logout = () => {
        localStorage.removeItem('jwt_token');
        setUser(null);
        navigate('/login');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = () => useContext(AuthContext);