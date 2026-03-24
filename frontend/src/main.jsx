import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'

// Nạp JavaScript của Bootstrap (Bao gồm Popper.js để xử lý Dropdown, Modal, Tooltip)
import 'bootstrap/dist/js/bootstrap.bundle.min.js' 

import './index.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)