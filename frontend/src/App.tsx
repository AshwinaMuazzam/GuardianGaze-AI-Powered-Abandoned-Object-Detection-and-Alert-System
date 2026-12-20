import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { MarketingLayout } from './components/layout/MarketingLayout'
import { DashboardLayout } from './components/layout/DashboardLayout'
import { RequireAuth } from './components/RequireAuth'
import { RequireRole } from './components/RequireRole'
import { HomePage } from './pages/HomePage'
import { AboutPage } from './pages/AboutPage'
import { PricingPage } from './pages/PricingPage'
import { ContactPage } from './pages/ContactPage'
import { LoginPage } from './pages/LoginPage'
import { DashboardWelcomePage } from './pages/DashboardWelcomePage'
import { AlertNotifier } from './components/alerts/AlertNotifier'
import { DashboardOverviewPage } from './pages/dashboard/DashboardPages'
import { ReportsPage } from './pages/dashboard/ReportsPage'
import { AlertsPage } from './pages/dashboard/AlertsPage'
import { CameraLivePage } from './pages/dashboard/CameraLivePage'
import { CamerasPage } from './pages/dashboard/CamerasPage'
import { LiveMonitoringPage } from './pages/dashboard/LiveMonitoringPage'
import { SettingsPage } from './pages/dashboard/SettingsPage'
import { UsersPage } from './pages/dashboard/UsersPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <AlertNotifier />
        <Routes>
          <Route element={<MarketingLayout />}>
            <Route index element={<HomePage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="pricing" element={<PricingPage />} />
            <Route path="contact" element={<ContactPage />} />
            <Route path="login" element={<LoginPage />} />
          </Route>

          <Route path=":username/welcome" element={<DashboardWelcomePage />} />

          <Route path=":username" element={<RequireAuth />}>
            <Route path="dashboard" element={<DashboardLayout />}>
              <Route index element={<DashboardOverviewPage />} />
              <Route path="live-monitoring" element={<LiveMonitoringPage />} />
              <Route path="alerts" element={<AlertsPage />} />
              <Route path="reports" element={<ReportsPage />} />
              {/* Admin only: officers are sent back to the dashboard. */}
              <Route element={<RequireRole roles={['admin']} />}>
                <Route path="cameras" element={<CamerasPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="settings" element={<SettingsPage />} />
              </Route>
            </Route>
            {/* Full-page live view, e.g. /admin/dashboard/camera01 (static routes above win). */}
            <Route path="dashboard/:cameraId" element={<CameraLivePage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
