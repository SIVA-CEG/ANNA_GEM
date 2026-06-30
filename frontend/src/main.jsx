import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import './index.css'
import { Toaster } from 'react-hot-toast'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      <Toaster
        position="top-right"
        toastOptions={{
          duration: 4000,
          style: {
            fontFamily: 'Plus Jakarta Sans, sans-serif',
            fontSize: '13.5px',
            fontWeight: 500,
            borderRadius: '10px',
            boxShadow: '0 8px 25px -5px rgba(0,0,0,0.10)',
          },
          success: {
            iconTheme: { primary: '#059669', secondary: '#fff' },
            style: { borderLeft: '3px solid #059669' },
          },
          error: {
            iconTheme: { primary: '#f43f5e', secondary: '#fff' },
            style: { borderLeft: '3px solid #f43f5e' },
          },
        }}
      />
    </BrowserRouter>
  </React.StrictMode>
)