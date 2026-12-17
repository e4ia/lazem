// المسارات (Routes) — كل شاشة في التطبيق ليها لينك.

import { Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { useState, type ReactNode } from 'react'
import { Sidebar } from './components/Sidebar'
import { Shortcuts } from './components/Shortcuts'
import { ContextMenu } from './components/ContextMenu'
import { DeviceNotifier } from './components/DeviceNotifier'
import { NotificationsScreen } from './screens/Notifications'
import { SearchScreen } from './screens/SearchScreen'
import { MinistriesScreen } from './screens/Ministries'
import { AgenciesDirectory, AgencyDashboard } from './screens/Agencies'
import { LegalScreen } from './screens/Legal'
import { useApp } from './store'
import { Splash } from './screens/Splash'
import { Auth } from './screens/Auth'
import { HomeScreen } from './screens/Home'
import { ReportScreen } from './screens/Report'
import { AccountRestrictionScreen, ReportQualityScreen } from './screens/ReportQuality'
import { ReportsScreen } from './screens/Reports'
import { WalletScreen } from './screens/Wallet'
import { MenuScreen } from './screens/Menu'
import { ComingSoon } from './screens/ComingSoon'
import { SchoolCodeScreen } from './screens/SchoolCode'
import { StaffAccountScreen } from './screens/StaffAccount'
import { DashboardScreen } from './screens/Dashboard'
import { StaffScreen } from './screens/Staff'
import { ProfileScreen } from './screens/Profile'
import { FamilyScreen } from './screens/Family'
import { SettingsScreen } from './screens/Settings'
import { VerifyScreen } from './screens/Verify'
import { DeveloperScreen } from './screens/Developer'
import { CommitteeScreen } from './screens/Committee'
import { SupportScreen } from './screens/Support'
import { SupportDeskScreen } from './screens/SupportDesk'
import { AccountSecurityScreen } from './screens/AccountSecurity'
import { UpdatesScreen } from './screens/Updates'
import { DevicesScreen } from './screens/Devices'
import { TouristScreen } from './screens/Tourist'
import { LandmarkScreen } from './screens/Landmark'
import { TouristPhotoScreen } from './screens/TouristPhoto'
import { RationScreen } from './screens/Ration'
import { BillsScreen } from './screens/Bills'
import { SuggestionsScreen } from './screens/Suggestions'
import { InitiativesScreen } from './screens/Initiatives'
import { Lotus } from './components/Logo'

// الشاشات الداخلية محتاجة تسجيل دخول، لو مفيش مستخدم نروح للـ login
function RequireUser({ children }: { children: ReactNode }) {
  const { user } = useApp()
  return user ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  const { booting, restriction, dismissRestriction } = useApp()
  const navigate = useNavigate()
  // نافذة الاختصارات — بتتفتح من ? أو من الشريط الجانبي
  const [showShortcuts, setShowShortcuts] = useState(false)

  // أول ما التطبيق يفتح بنتأكد من الجلسة المحفوظة
  if (booting) {
    return (
      <div className="app-shell">
        <div className="splash splash--static">
          <Lotus size={92} />
        </div>
      </div>
    )
  }

  if (restriction) return <div className="app-shell"><div className="app-main"><AccountRestrictionScreen restriction={restriction} onBack={() => { dismissRestriction(); navigate('/login', { replace: true }) }} /></div></div>

  return (
    <div className="app-shell">
      {/* الشريط الجانبي للتابلت والديسكتوب — على الموبايل بيختفي */}
      <Sidebar onShowShortcuts={() => setShowShortcuts(true)} />

      <div className="app-main">
      <Routes>
        <Route path="/" element={<Splash />} />
        <Route path="/login" element={<Auth />} />
        <Route path="/home" element={<RequireUser><HomeScreen /></RequireUser>} />
        <Route path="/report" element={<RequireUser><ReportScreen /></RequireUser>} />
        <Route path="/reports/quality/:reportId" element={<RequireUser><ReportQualityScreen /></RequireUser>} />
        <Route path="/reports" element={<RequireUser><ReportsScreen /></RequireUser>} />
        <Route path="/wallet" element={<RequireUser><WalletScreen /></RequireUser>} />
        <Route path="/menu" element={<RequireUser><MenuScreen /></RequireUser>} />
        <Route path="/profile" element={<RequireUser><ProfileScreen /></RequireUser>} />
        <Route path="/family" element={<RequireUser><FamilyScreen /></RequireUser>} />
        <Route path="/settings" element={<RequireUser><SettingsScreen /></RequireUser>} />
        <Route path="/settings/devices" element={<RequireUser><DevicesScreen /></RequireUser>} />
        <Route path="/verify" element={<RequireUser><VerifyScreen /></RequireUser>} />
        <Route path="/support" element={<RequireUser><SupportScreen /></RequireUser>} />
        <Route path="/updates" element={<RequireUser><UpdatesScreen /></RequireUser>} />
        <Route path="/notifications" element={<RequireUser><NotificationsScreen /></RequireUser>} />
        <Route path="/search" element={<RequireUser><SearchScreen /></RequireUser>} />
        <Route path="/agencies" element={<RequireUser><AgenciesDirectory /></RequireUser>} />
        <Route path="/agencies/:agencyId" element={<RequireUser><AgencyDashboard /></RequireUser>} />
        <Route path="/ministries" element={<RequireUser><MinistriesScreen /></RequireUser>} />
        <Route path="/privacy" element={<RequireUser><LegalScreen kind="privacy" /></RequireUser>} />
        <Route path="/terms" element={<RequireUser><LegalScreen kind="terms" /></RequireUser>} />
        <Route path="/account/security" element={<RequireUser><AccountSecurityScreen /></RequireUser>} />
        <Route path="/dashboard/dev" element={<RequireUser><DeveloperScreen /></RequireUser>} />
        <Route path="/dashboard/committee" element={<RequireUser><CommitteeScreen /></RequireUser>} />
        <Route path="/dashboard/support" element={<RequireUser><SupportDeskScreen /></RequireUser>} />
        <Route path="/ration" element={<RequireUser><RationScreen /></RequireUser>} />
        <Route path="/bills" element={<RequireUser><BillsScreen /></RequireUser>} />
        <Route path="/suggestions" element={<RequireUser><SuggestionsScreen /></RequireUser>} />
        <Route path="/initiatives" element={<RequireUser><InitiativesScreen /></RequireUser>} />
        <Route path="/tourist" element={<RequireUser><TouristScreen /></RequireUser>} />
        <Route path="/tourist/photo" element={<RequireUser><TouristPhotoScreen /></RequireUser>} />
        <Route path="/tourist/landmark/:id" element={<RequireUser><LandmarkScreen /></RequireUser>} />
        <Route path="/school-code" element={<RequireUser><SchoolCodeScreen /></RequireUser>} />
        <Route path="/staff-account" element={<RequireUser><StaffAccountScreen /></RequireUser>} />
        <Route path="/staff" element={<RequireUser><StaffScreen /></RequireUser>} />
        <Route path="/dashboard/staff" element={<RequireUser><StaffScreen /></RequireUser>} />
        <Route path="/dashboard/staff/:staffId" element={<RequireUser><StaffScreen /></RequireUser>} />
        <Route path="/dashboard/:role" element={<RequireUser><DashboardScreen /></RequireUser>} />
        <Route path="/dashboard/:role/:staffId" element={<RequireUser><DashboardScreen /></RequireUser>} />
        <Route path="/soon/:id" element={<RequireUser><ComingSoon /></RequireUser>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </div>

      <DeviceNotifier />
      <ContextMenu onShowShortcuts={() => setShowShortcuts(true)} />

      <Shortcuts
        open={showShortcuts}
        onOpen={() => setShowShortcuts(true)}
        onClose={() => setShowShortcuts(false)}
      />
    </div>
  )
}
