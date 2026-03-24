import axios from 'axios';

const api = axios.create({
    // 🔥 FIX 3: Thêm /api vào URL để phòng trường hợp quên file .env
    baseURL: import.meta.env.VITE_API_BASE_URL || 'http://3.107.51.20/api',
    timeout: 15000, 
    withCredentials: false, 
    headers: {
        'Content-Type': 'application/json'
    }
});

api.interceptors.request.use((config) => {
    const token = localStorage.getItem('jwt_token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
}, (error) => Promise.reject(error));

api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response) {
            const status = error.response.status;

            if (status === 401 && !error.config.url.includes('/Auth/login')) {
                window.dispatchEvent(new Event('unauthorized'));
            }

            if (status >= 500) {
                console.error('[Security Shield] Đã chặn rò rỉ Stack Trace từ Server.');
                return Promise.reject(new Error('Hệ thống đang bảo trì hoặc gặp sự cố kết nối. Vui lòng thử lại sau!'));
            }
        } else if (error.request) {
            return Promise.reject(new Error('Không thể kết nối đến máy chủ. Vui lòng kiểm tra đường truyền.'));
        }
        
        return Promise.reject(error);
    }
);

export default api;