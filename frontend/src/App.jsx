import { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import MainLayout from './layouts/MainLayout';

// KỸ THUẬT LAZY LOADING: Chia nhỏ Bundle JS giúp Load trang cực nhanh
const Login = lazy(() => import('./pages/Login'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const CustomerManagement = lazy(() => import('./pages/CustomerManagement'));
const MessageTemplates = lazy(() => import('./pages/MessageTemplates'));
const CommunicationProviders = lazy(() => import('./pages/CommunicationProviders'));
const CommunicationLogs = lazy(() => import('./pages/CommunicationLogs'));

// Giao diện chờ (Fallback) cực mượt trong lúc tải file JS
const PageLoader = () => (
    <div className="d-flex justify-content-center align-items-center min-vh-100" style={{ backgroundColor: '#FDFBFA' }}>
        <div className="spinner-border" style={{ color: '#8A7650' }} role="status">
            <span className="visually-hidden">Loading...</span>
        </div>
    </div>
);

function App() {
    return (
        <Router>
            <AuthProvider>
                <Toaster position="top-right" />
                <Suspense fallback={<PageLoader />}>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        
                        {/* 🚀 ĐÃ FIX: Tách ProtectedRoute ra làm Layout Route bọc bên ngoài */}
                        <Route element={<ProtectedRoute />}>
                            <Route path="/" element={<MainLayout />}>
                                <Route index element={<Dashboard />} />
                                <Route path="customers" element={<CustomerManagement />} />
                                <Route path="templates" element={<MessageTemplates />} />
                                <Route path="providers" element={<CommunicationProviders />} />
                                <Route path="logs" element={<CommunicationLogs />} />
                            </Route>
                        </Route>

                        {/* Bắt mọi link gõ sai đẩy về trang chủ */}
                        <Route path="*" element={<Navigate to="/" replace />} />
                    </Routes>
                </Suspense>
            </AuthProvider>
        </Router>
    );
}

export default App;