import React from 'react'
import ReactDOM from 'react-dom/client'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import App from './App.tsx'
import './index.css'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import { AdminRoute } from './components/AdminRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import AddDistribution from './pages/AddDistribution'
import Inventory from './pages/Inventory'
import History from './pages/History'
import AdminDashboard from './pages/AdminDashboard'
import AdminStock from './pages/AdminStock'

// Placeholder pages
const HomePage = () => (
  <div>
    <h1 className="text-3xl font-bold">Home Page</h1>
    <p className="mt-4 text-muted-foreground">
      Replace this with your home page content
    </p>
  </div>
)

const SettingsPage = () => (
  <div>
    <h1 className="text-3xl font-bold">Settings</h1>
    <p className="mt-4 text-muted-foreground">
      Replace this with your settings content
    </p>
  </div>
)

// Router configuration
const router = createBrowserRouter([
  {
    path: '/login',
    element: <Login />,
  },
  {
    path: '/',
    element: (
      <AuthProvider>
        <App />
      </AuthProvider>
    ),
    children: [
      {
        index: true,
        element: <HomePage />,
      },
      {
        path: 'dashboard',
        element: (
          <ProtectedRoute>
            <Dashboard />
          </ProtectedRoute>
        ),
      },
      {
        path: 'add-distribution',
        element: (
          <ProtectedRoute>
            <AddDistribution />
          </ProtectedRoute>
        ),
      },
      {
        path: 'inventory',
        element: (
          <ProtectedRoute>
            <Inventory />
          </ProtectedRoute>
        ),
      },
      {
        path: 'history',
        element: (
          <ProtectedRoute>
            <History />
          </ProtectedRoute>
        ),
      },
      {
        path: 'settings',
        element: (
          <ProtectedRoute>
            <SettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: 'admin/dashboard',
        element: (
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        ),
      },
      {
        path: 'admin/stock',
        element: (
          <AdminRoute>
            <AdminStock />
          </AdminRoute>
        ),
      },
    ],
  },
])

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <RouterProvider router={router} />
  </React.StrictMode>
)
