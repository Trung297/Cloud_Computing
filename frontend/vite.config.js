import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
  },
  build: {
    rollupOptions: {
      output: {
        // 🔥 ĐÃ FIX: Chuyển manualChunks từ dạng Object sang dạng Function
        manualChunks(id) {
          if (id.includes('node_modules')) {
            // Nhóm lõi React
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor';
            }
            // Nhóm Icon
            if (id.includes('lucide-react')) {
              return 'ui_icons';
            }
            // Nhóm tiện ích
            if (id.includes('axios') || id.includes('react-hot-toast')) {
              return 'utils';
            }
            // Các thư viện còn lại (như bootstrap) nhét chung vào thư mục modules
            return 'modules';
          }
        }
      }
    },
    chunkSizeWarningLimit: 1000 
  }
});