import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import AdminDashboard from './pages/AdminDashboard'
import AuthPage from './pages/AuthPage'
import CandidateChatPage from './pages/CandidateChatPage'
import ResponsableDashboard from './pages/ResponsableDashboard'
import VisitorChatPage from './pages/VisitorChatPage'
import { useAuth } from './context/AuthContext'

function HomeByRole() {
  const { user } = useAuth()
  if (user?.role === 'ADMIN') return <Navigate to="/admin" replace />
  if (user?.role === 'RESPONSABLE') return <Navigate to="/responsable" replace />
  if (user?.role === 'CANDIDAT') return <Navigate to="/chat" replace />
  return <VisitorChatPage />
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeByRole />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/chat" element={<CandidateChatPage />} />
        <Route path="/chat/:id" element={<CandidateChatPage />} />
        <Route path="/candidat/*" element={<Navigate to="/chat" replace />} />
        <Route path="/responsable/*" element={<ResponsableDashboard />} />
        <Route path="/admin/*" element={<AdminDashboard />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
