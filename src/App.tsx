import React from 'react';
import { AccountGatePage } from './components/AccountGatePage';
import { ActivitiesView } from './components/ActivitiesView';
import { CashLedgerView } from './components/CashLedgerView';
import { DashboardView } from './components/DashboardView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FundRequestsView } from './components/FundRequestsView';
import { Layout } from './components/Layout';
import { LoginPage } from './components/LoginPage';
import { OrganizationView } from './components/OrganizationView';
import { ReportsView } from './components/ReportsView';
import { ToastContainer } from './components/SharedUI';
import { AppProvider, useApp } from './context/AppContext';
import { ThemeProvider } from './context/ThemeContext';

function MainRouter() {
  const { currentUser, isDemoMode, isSuperAdmin, activeTab, authLoading, dataLoading } = useApp();

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-[#F4F8FD] dark:bg-[#0B1120] flex flex-col items-center justify-center p-6 gap-4 transition-colors">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold font-display shadow-lg shadow-blue-600/20 animate-pulse">
          SI
        </div>
        <div className="text-sm font-semibold text-slate-700 dark:text-slate-200">
          Menghubungkan ke database HMPS SI...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  if (!isDemoMode && currentUser.status !== 'Aktif' && !isSuperAdmin) {
    return <AccountGatePage />;
  }

  const renderView = () => {
    if (
      currentUser.role === 'anggota' &&
      (activeTab === 'pengajuan' || activeTab === 'kas')
    ) {
      return <DashboardView />;
    }

    switch (activeTab) {
      case 'dashboard':
        return <DashboardView />;
      case 'kegiatan':
        return <ActivitiesView />;
      case 'pengajuan':
        return <FundRequestsView />;
      case 'kas':
        return <CashLedgerView />;
      case 'organisasi':
        return <OrganizationView />;
      case 'laporan':
        return <ReportsView />;
      default:
        return <DashboardView />;
    }
  };

  return <Layout>{renderView()}</Layout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AppProvider>
          <MainRouter />
          <ToastContainer />
        </AppProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
