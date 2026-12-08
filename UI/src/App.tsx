import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthLoginRedirectBridge } from './shared/auth/components/AuthLoginRedirectBridge'
import { ProtectedRoute } from './shared/auth/components/ProtectedRoute'
import { HomePage } from './pages/home/HomePage'
import { LoginPage } from './pages/login/LoginPage'
import { ChatPage } from './pages/chat/ChatPage'
import { ChartPage } from './pages/dashboard/chart/ChartPage'
import { BatchPage } from './pages/dashboard/batch/BatchPage'
import { AppNav } from './shared/layout/AppNav'

export default function App() {
  return (
    <>
      <AuthLoginRedirectBridge />
      <AppNav />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/home" element={<Navigate to="/" replace />} />
        <Route path="/login" element={<LoginPage />} />
        <Route
          path="/chat"
          element={
            <ProtectedRoute>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <ChartPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dashboard/batch"
          element={
            <ProtectedRoute>
              <BatchPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
