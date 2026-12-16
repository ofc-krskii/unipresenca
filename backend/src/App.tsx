import React, { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { Sidebar } from './components/common/Sidebar';
import { ProtectedRoute } from './components/common/ProtectedRoute';
import { AppShellSkeleton } from './components/common/Skeleton';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { AccountSheet } from './components/common/AccountSheet';
import { AcademicHubSheet } from './components/common/AcademicHubSheet';
import { ActivitySheet } from './components/common/ActivitySheet';
import { QrScannerModal } from './components/attendance/QrScannerModal';
import { CreateListModal } from './components/attendance/CreateListModal';
import { MobileNavAction } from './config/mobileNav';
import { api } from './services/api';
import { Role } from './types';

// Auth
import { LoginPage } from './pages/auth/LoginPage';
import { RegisterPage } from './pages/auth/RegisterPage';
import { ForgotPasswordPage } from './pages/auth/ForgotPasswordPage';
import { FirstLoginSetupPage } from './pages/auth/FirstLoginSetupPage';

// Coordinator Pages
import { CoordinatorDashboard } from './pages/coordinator/CoordinatorDashboard';
import { CoordinatorClassesPage } from './pages/coordinator/CoordinatorClassesPage';
import { CoordinatorSubjectsPage } from './pages/coordinator/CoordinatorSubjectsPage';
import { CoordinatorProfessorsPage } from './pages/coordinator/CoordinatorProfessorsPage';
import { CoordinatorStudentsPage } from './pages/coordinator/CoordinatorStudentsPage';
import { CoordinatorReportsPage } from './pages/coordinator/CoordinatorReportsPage';
import { CoordinatorSettingsPage } from './pages/coordinator/CoordinatorSettingsPage';

// Professor Pages
import { ProfessorDashboard } from './pages/professor/ProfessorDashboard';
import { ProfessorClassesPage } from './pages/professor/ProfessorClassesPage';
import { ProfessorAttendancePage } from './pages/professor/ProfessorAttendancePage';
import { ProfessorDelegatesPage } from './pages/professor/ProfessorDelegatesPage';
import { ProfessorReportsPage } from './pages/professor/ProfessorReportsPage';

// Delegate Pages
import { DelegateDashboard } from './pages/delegate/DelegateDashboard';
import { DelegateListsPage } from './pages/delegate/DelegateListsPage';
import { DelegateReportsPage } from './pages/delegate/DelegateReportsPage';

// Student Pages
import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentAttendancePage } from './pages/student/StudentAttendancePage';
import { StudentSubjectsPage } from './pages/student/StudentSubjectsPage';
import { StudentSchedulePage } from './pages/student/StudentSchedulePage';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentQrCheckinPage } from './pages/student/StudentQrCheckinPage';

// Shared
import { SettingsPage } from './pages/academic/SettingsPage';

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('unipresenca_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [activeSheet, setActiveSheet] = useState<MobileNavAction | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [qrScannerOpen, setQrScannerOpen] = useState(false);
  const [createListOpen, setCreateListOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);

  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const refreshUnreadNotifications = async () => {
    try {
      const notifs = await api.getNotifications();
      setUnreadCount((notifs || []).filter((n: any) => !n.isRead).length);
    } catch {
      // ignore background error
    }
  };

  useEffect(() => {
    if (!isAuthenticated || user?.mustChangePassword) return;
    void refreshUnreadNotifications();
  }, [isAuthenticated, user?.id, user?.mustChangePassword, location.pathname]);

  const handleToggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('unipresenca_sidebar_collapsed', String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleMobileNavAction = (action: MobileNavAction) => {
    switch (action) {
      case 'student-checkin':
        setActiveSheet(null);
        setQrScannerOpen(true);
        break;
      case 'professor-register':
      case 'delegate-open':
        setActiveSheet(null);
        setCreateListOpen(true);
        break;
      case 'coordinator-activity':
        setActiveSheet(null);
        setNotificationsOpen(true);
        break;
      case 'coordinator-academic':
      case 'account':
        setActiveSheet((prev) => (prev === action ? null : action));
        break;
    }
  };

  const isPublicAuthRoute =
    location.pathname === '/login' ||
    location.pathname === '/signup' ||
    location.pathname === '/register' ||
    location.pathname === '/forgot-password';

  if (isPublicAuthRoute) {
    return <>{children}</>;
  }

  if (isLoading) {
    return <AppShellSkeleton />;
  }

  if (!isAuthenticated) {
    return <>{children}</>;
  }

  if (user?.mustChangePassword) {
    return <FirstLoginSetupPage />;
  }

  const role = (user?.role || 'STUDENT') as Role;

  return (
    <div className="h-[100dvh] flex flex-col overflow-hidden bg-[#F8F8FC] font-['Inter'] text-[#24243A]">
      <div className="flex flex-1 min-h-0 overflow-hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={handleToggleSidebarCollapse}
        />
        <div className="flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden">
          <Navbar
            unreadCount={unreadCount}
            onOpenNotifications={() => setNotificationsOpen(true)}
            onOpenAccount={() => setActiveSheet('account')}
          />
          <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8">
            {children}
          </main>
        </div>
      </div>

      {/* Contextual Mobile Bottom Navbar */}
      <MobileBottomNav
        role={role}
        activeSheet={notificationsOpen ? 'coordinator-activity' : activeSheet}
        onAction={handleMobileNavAction}
      />

      {/* Shared Contextual Drawers & Primary Actions */}
      <AccountSheet
        isOpen={activeSheet === 'account'}
        onClose={() => setActiveSheet(null)}
        onOpenStudentQr={() => setQrScannerOpen(true)}
      />

      {role === 'COORDINATOR' && (
        <AcademicHubSheet
          isOpen={activeSheet === 'coordinator-academic'}
          onClose={() => setActiveSheet(null)}
        />
      )}

      <ActivitySheet
        isOpen={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        includeAuditLogs={role === 'COORDINATOR'}
        onNotificationsChanged={() => void refreshUnreadNotifications()}
      />

      <QrScannerModal
        isOpen={qrScannerOpen}
        onClose={() => setQrScannerOpen(false)}
        onSuccess={() => navigate('/student/attendance')}
      />

      <CreateListModal
        isOpen={createListOpen}
        onClose={() => setCreateListOpen(false)}
        onCreated={() => {
          navigate(role === 'DELEGATE' ? '/delegate/lists' : '/professor/attendance');
        }}
      />
    </div>
  );
};

const RoleRedirect: React.FC = () => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) return null;
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;

  switch (user.role) {
    case 'COORDINATOR':
      return <Navigate to="/coordinator/dashboard" replace />;
    case 'PROFESSOR':
      return <Navigate to="/professor/dashboard" replace />;
    case 'DELEGATE':
      return <Navigate to="/delegate/dashboard" replace />;
    case 'STUDENT':
    default:
      return <Navigate to="/student/dashboard" replace />;
  }
};

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppLayout>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/signup" element={<RegisterPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/" element={<RoleRedirect />} />

            {/* ================= COORDINATOR PROFILE ================= */}
            <Route
              path="/coordinator/dashboard"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/classes"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/subjects"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorSubjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/professors"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorProfessorsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/students"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorStudentsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/reports"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/coordinator/settings"
              element={
                <ProtectedRoute allowedRoles={['COORDINATOR']}>
                  <CoordinatorSettingsPage />
                </ProtectedRoute>
              }
            />

            {/* ================= PROFESSOR PROFILE ================= */}
            <Route
              path="/professor/dashboard"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <ProfessorDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor/classes"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <ProfessorClassesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor/attendance"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <ProfessorAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor/delegates"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <ProfessorDelegatesPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor/reports"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <ProfessorReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/professor/settings"
              element={
                <ProtectedRoute allowedRoles={['PROFESSOR']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* ================= DELEGATE PROFILE ================= */}
            <Route
              path="/delegate/dashboard"
              element={
                <ProtectedRoute allowedRoles={['DELEGATE']}>
                  <DelegateDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/delegate/lists"
              element={
                <ProtectedRoute allowedRoles={['DELEGATE']}>
                  <DelegateListsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/delegate/reports"
              element={
                <ProtectedRoute allowedRoles={['DELEGATE']}>
                  <DelegateReportsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/delegate/settings"
              element={
                <ProtectedRoute allowedRoles={['DELEGATE']}>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />

            {/* ================= STUDENT PROFILE ================= */}
            <Route
              path="/student/dashboard"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/attendance"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentAttendancePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/subjects"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentSubjectsPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/schedule"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentSchedulePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/profile"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/settings"
              element={
                <ProtectedRoute allowedRoles={['STUDENT']}>
                  <StudentProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/student/qr-checkin"
              element={
                <ProtectedRoute allowedRoles={['STUDENT', 'DELEGATE']}>
                  <StudentQrCheckinPage />
                </ProtectedRoute>
              }
            />

            {/* Catch-all */}
            <Route path="*" element={<RoleRedirect />} />
          </Routes>
        </AppLayout>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
