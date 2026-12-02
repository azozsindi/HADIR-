import { useEffect, useState } from 'react';
import { HadirProvider, useHadir } from './context/HadirContext';
import { ManagerLayout } from './components/ManagerLayout';
import { EventSettingsModal } from './components/EventSettingsModal';
import { LoginPage } from './pages/LoginPage';
import { ManagerDashboardPage } from './pages/ManagerDashboardPage';
import { SecurityScannerPage } from './pages/SecurityScannerPage';
import { SecurityMonitorPage } from './pages/SecurityMonitorPage';
import { QrInvitePage } from './pages/QrInvitePage';
import { AttendanceLogPage } from './pages/AttendanceLogPage';

function HadirAppShell() {
  const { currentUser, activeManagerView, setActiveManagerView } = useHadir();
  const [securityViewingMonitor, setSecurityViewingMonitor] = useState(false);

  useEffect(() => {
    setSecurityViewingMonitor(false);
  }, [currentUser?.id]);

  // 1. Unauthenticated -> Login Page
  if (!currentUser) {
    return <LoginPage />;
  }

  // 2. Security Monitor Role -> Independent Monitoring Screen
  if (currentUser.role === 'monitor') {
    return <SecurityMonitorPage />;
  }

  // 3. Security Officer Role -> Simplified Scanner Screen (with optional quick Monitor view)
  if (currentUser.role === 'security') {
    if (securityViewingMonitor) {
      return (
        <SecurityMonitorPage
          onBack={() => setSecurityViewingMonitor(false)}
          backLabel="العودة لشاشة الماسح"
        />
      );
    }
    return <SecurityScannerPage onOpenMonitor={() => setSecurityViewingMonitor(true)} />;
  }

  // 4. Manager Role -> Standalone Monitor when selected, otherwise Manager Sidebar Layout
  if (activeManagerView === 'security-monitor') {
    return (
      <>
        <SecurityMonitorPage
          onBack={() => setActiveManagerView('dashboard')}
          backLabel="العودة للوحة المدير"
        />
        <EventSettingsModal />
      </>
    );
  }

  return (
    <>
      <ManagerLayout>
        {activeManagerView === 'dashboard' && <ManagerDashboardPage />}
        {activeManagerView === 'qr-invite' && <QrInvitePage />}
        {activeManagerView === 'attendance-log' && <AttendanceLogPage />}
        {activeManagerView === 'security-scanner' && <SecurityScannerPage embedded />}
      </ManagerLayout>
      <EventSettingsModal />
    </>
  );
}

export default function App() {
  return (
    <HadirProvider>
      <HadirAppShell />
    </HadirProvider>
  );
}
