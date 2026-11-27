import React from 'react';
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

function MainRouter() {
  const { currentUser, activeTab, authLoading, dataLoading } = useApp();

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-[#F4F8FD] flex flex-col items-center justify-center p-6 gap-4">
        <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white flex items-center justify-center font-extrabold font-display shadow-lg shadow-blue-600/20 animate-pulse">
          SI
        </div>
        <div className="text-sm font-semibold text-slate-700">
          Menghubungkan ke database HMPS SI...
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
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
      <AppProvider>
        <MainRouter />
        <ToastContainer />
      </AppProvider>
    </ErrorBoundary>
  );
}
