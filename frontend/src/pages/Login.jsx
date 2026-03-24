import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Mail, Lock, LogIn, Cloud } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const THEME = {
    primary: '#8A7650', secondary: '#5C5248', bgLight: '#FDFBFA'
};

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    
    const { login } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (!email || !password) {
            toast.error('Please enter both email and password.');
            return;
        }

        setIsSubmitting(true);

        try {
            await login(email, password);
            toast.success('Welcome back!');
            navigate('/'); 
        } catch (err) {
            // Đọc chính xác lỗi từ Backend (C# trả về trường 'message')
            // Nếu không kết nối được Backend, sẽ văng ra lỗi Network
            const errorMessage = err.response?.data?.message 
                              || err.response?.data?.title 
                              || err.message 
                              || 'Network Error: Cannot connect to server.';
            toast.error(errorMessage);
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="min-vh-100 d-flex align-items-center justify-content-center" style={{ backgroundColor: THEME.bgLight }}>
            <div className="card border-0 shadow-lg" style={{ width: '100%', maxWidth: '420px', borderRadius: '16px', overflow: 'hidden' }}>
                <div className="card-body p-5">
                    <div className="text-center mb-4">
                        <div className="d-inline-flex justify-content-center align-items-center rounded-circle mb-3" 
                             style={{ width: '64px', height: '64px', backgroundColor: THEME.primary, color: 'white' }}>
                            <Cloud size={32} />
                        </div>
                        <h3 className="fw-bold" style={{ color: '#2C2724' }}>Cloud SaaS</h3>
                        <p className="text-muted small">Sign in to your multi-tenant workspace</p>
                    </div>

                    <form onSubmit={handleSubmit}>
                        <div className="mb-3">
                            <label className="form-label fw-medium text-muted small">Email Address</label>
                            <div className="input-group">
                                <span className="input-group-text bg-light border-end-0 text-muted"><Mail size={18} /></span>
                                <input type="email" className="form-control bg-light border-start-0 ps-0" placeholder="admin@cloudsaas.com" required
                                    value={email} onChange={(e) => setEmail(e.target.value)} disabled={isSubmitting} />
                            </div>
                        </div>

                        <div className="mb-4">
                            <div className="d-flex justify-content-between align-items-center">
                                <label className="form-label fw-medium text-muted small mb-0">Password</label>
                            </div>
                            <div className="input-group mt-2">
                                <span className="input-group-text bg-light border-end-0 text-muted"><Lock size={18} /></span>
                                <input type="password" className="form-control bg-light border-start-0 ps-0" placeholder="••••••••" required
                                    value={password} onChange={(e) => setPassword(e.target.value)} disabled={isSubmitting} />
                            </div>
                        </div>

                        <button type="submit" className="btn w-100 text-white fw-medium py-2 d-flex justify-content-center align-items-center gap-2" 
                            style={{ backgroundColor: THEME.primary, borderRadius: '8px' }} disabled={isSubmitting}>
                            {isSubmitting ? (
                                <><span className="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Authenticating...</>
                            ) : (
                                <><LogIn size={18} /> Sign In</>
                            )}
                        </button>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;