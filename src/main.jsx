import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import AdminPage from './AdminPage.jsx';
import './styles.css';

const isAdminPath = window.location.pathname.startsWith('/admin');

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {isAdminPath ? <AdminPage /> : <App />}
  </React.StrictMode>,
);
