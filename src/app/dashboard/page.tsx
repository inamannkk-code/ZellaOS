'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';
import AppLayout from '@/components/layout/AppLayout';
import CommandCenter from '@/components/command/CommandCenter';
import ActionModals from '@/components/ui/ActionModals';

// Sub views
import DashboardView from '@/components/dashboard/DashboardView';
import TreasuryView from '@/components/dashboard/TreasuryView';
import BrokersView from '@/components/dashboard/BrokersView';
import JournalView from '@/components/journal/JournalView';
import AnalyticsView from '@/components/dashboard/AnalyticsView';
import GoalsView from '@/components/dashboard/GoalsView';
import VaultView from '@/components/dashboard/VaultView';
import PlaybookView from '@/components/dashboard/PlaybookView';
import AICoachView from '@/components/dashboard/AICoachView';
import SettingsView from '@/components/dashboard/SettingsView';
import TradeDetailView from '@/components/dashboard/TradeDetailView';
import ImportHistoryView from '@/components/dashboard/ImportHistoryView';
import TradeJournalDashboardView from '@/components/dashboard/TradeJournalDashboardView';
import Journal1View from '@/components/dashboard/Journal1View';

// Enterprise Components
import PremiumLock from '@/components/dashboard/PremiumLock';
import SupportView from '@/components/dashboard/SupportView';

export default function WorkspacePage() {
  const { isLoggedIn, isHydrated, hydrateStore, setSelectedTradeId, subscription } = useStore();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [previousTab, setPreviousTab] = useState('dashboard');
  const [activeModal, setActiveModal] = useState<'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import' | null>(null);
  
  // Guard checks
  const [isCheckingSession, setIsCheckingSession] = useState(true);

  useEffect(() => {
    const initSession = async () => {
      await hydrateStore();
      setIsCheckingSession(false);
    };
    initSession();
  }, [hydrateStore]);

  useEffect(() => {
    if (!isCheckingSession && !isLoggedIn) {
      router.push('/');
    }
  }, [isLoggedIn, isCheckingSession, router]);

  useEffect(() => {
    if (typeof window === 'undefined' || !isLoggedIn) return;
    const params = new URLSearchParams(window.location.search);
    const requestToken = params.get('request_token');
    if (requestToken) {
      const connectBroker = async () => {
        try {
          const res = await fetch('/api/broker/connect', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ requestToken, brokerName: 'ZERODHA' })
          });
          const json = await res.json();
          if (json.success) {
            alert('Broker connected successfully! Triggering background sync...');
            window.location.href = '/dashboard';
          } else {
            alert(`Failed to connect broker: ${json.error}`);
          }
        } catch (err) {
          console.error('Error connecting broker:', err);
        }
      };
      connectBroker();
    }
  }, [isLoggedIn]);

  const openActionModal = (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import') => {
    setActiveModal(type);
  };

  const closeActionModal = () => {
    setActiveModal(null);
  };

  const onViewTradeDetail = (tradeId: string) => {
    setSelectedTradeId(tradeId);
    setPreviousTab(activeTab);
    setActiveTab('trade-detail');
  };

  // Determine active tier lock state
  const isFreePlan = !subscription || subscription.planId === 'free' || subscription.plan?.id === 'free';

  if (isCheckingSession) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#07090c] text-gray-100 text-xs font-semibold p-4 select-none">
        <div className="max-w-xs text-center space-y-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold mx-auto shadow-lg shadow-emerald-600/25 animate-pulse">
            Z
          </div>
          <p className="text-gray-400">Verifying secure ZellaOS session...</p>
        </div>
      </div>
    );
  }

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-gray-800 text-xs font-semibold p-4 select-none">
        <div className="max-w-xs text-center space-y-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold mx-auto shadow-md">
            Z
          </div>
          <p className="animate-pulse">Session expired. Redirecting to ZellaOS™ Landing Page...</p>
        </div>
      </div>
    );
  }

  // Active view renderer
  const renderViewContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <DashboardView onViewTradeDetail={onViewTradeDetail} />;
      case 'journal-dashboard':
        return <TradeJournalDashboardView />;
      case 'journal-1':
        return <Journal1View onViewTradeDetail={onViewTradeDetail} />;
      case 'treasury':
        return <TreasuryView openActionModal={openActionModal} />;
      case 'brokers':
        return <BrokersView openActionModal={openActionModal} />;
      case 'journal':
        return <JournalView onViewTradeDetail={onViewTradeDetail} />;
      case 'analytics':
        return isFreePlan ? (
          <PremiumLock 
            featureName="Advanced Analytics Ledger"
            featureDesc="Access setup win rates, equity distribution charts, risk performance tracking, and detailed period summaries."
            onUpgradeSuccess={() => setActiveTab('analytics')}
          />
        ) : (
          <AnalyticsView />
        );
      case 'goals':
        return <GoalsView openActionModal={openActionModal} />;
      case 'vault':
        return isFreePlan ? (
          <PremiumLock 
            featureName="Secure Document Vault"
            featureDesc="Safely backup statement files, broker audit certifications, and tax ledgers in our AES-255 encrypted cloud storage."
            onUpgradeSuccess={() => setActiveTab('vault')}
          />
        ) : (
          <VaultView />
        );
      case 'playbooks':
        return <PlaybookView />;
      case 'ai-coach':
        return isFreePlan ? (
          <PremiumLock 
            featureName="AI Risk & Psychology Coach"
            featureDesc="Receive automated alerts on revenge trading habits, late afternoon overtrading spikes, and rule violation metrics."
            onUpgradeSuccess={() => setActiveTab('ai-coach')}
          />
        ) : (
          <AICoachView />
        );
      case 'support':
        return <SupportView />;
      case 'import-history':
        return <ImportHistoryView />;
      case 'settings':
        return <SettingsView />;
      case 'trade-detail':
        return (
          <TradeDetailView 
            onBack={() => {
              setSelectedTradeId(null);
              setActiveTab(previousTab);
            }} 
          />
        );
      default:
        return <DashboardView onViewTradeDetail={onViewTradeDetail} />;
    }
  };

  return (
    <AppLayout 
      activeTab={activeTab} 
      onTabChange={setActiveTab}
      openActionModal={openActionModal}
    >
      {renderViewContent()}

      {/* Global Command Center Ctrl+K overlay */}
      <CommandCenter 
        onNavigate={setActiveTab} 
        openActionModal={openActionModal} 
      />

      {/* Action Forms Modals sheet */}
      <ActionModals 
        activeModal={activeModal} 
        onClose={closeActionModal} 
      />
    </AppLayout>
  );
}
