import { Routes, Route } from 'react-router-dom'
import Home from './pages/Home.jsx'
import QuickHire from './pages/QuickHire.jsx'
import Dashboard from './pages/Dashboard.jsx'
import JobPage from './pages/JobPage.jsx'
import FindWork from './pages/FindWork.jsx'
import Workers from './pages/Workers.jsx'
import WorkerProfile from './pages/WorkerProfile.jsx'
import Profile from './pages/Profile.jsx'
import Admin from './pages/Admin.jsx'
import AdminLogin from './pages/AdminLogin.jsx'
import Support from './pages/Support.jsx'
import ResetPassword from './pages/ResetPassword.jsx'
import NotFound from './pages/NotFound.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/quick-hire" element={<QuickHire />} />
      <Route path="/dashboard" element={<Dashboard />} />
      <Route path="/find-work" element={<FindWork />} />
      <Route path="/jobs/:id" element={<JobPage />} />
      <Route path="/workers" element={<Workers />} />
      <Route path="/workers/:id" element={<WorkerProfile />} />
      <Route path="/profile" element={<Profile />} />
      <Route path="/support" element={<Support />} />
      {/* the link in the password-reset email */}
      <Route path="/reset-password" element={<ResetPassword />} />
      <Route path="/admin" element={<Admin />} />
      {/* the console's own door: same login endpoint, admin-only outcome */}
      <Route path="/admin/login" element={<AdminLogin />} />
      {/* Any unknown address is a real 404 page, not a silent jump home. */}
      <Route path="*" element={<NotFound />} />
    </Routes>
  )
}
