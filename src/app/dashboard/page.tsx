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

export default function WorkspacePage() {
  const { isLoggedIn, isHydrated, hydrateStore, setSelectedTradeId } = useStore();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [previousTab, setPreviousTab] = useState('dashboard');
  const [activeModal, setActiveModal] = useState<'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import' | null>(null);

  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/');
    } else if (!isHydrated) {
      hydrateStore();
    }
  }, [isLoggedIn, isHydrated, hydrateStore, router]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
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

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white text-gray-800 text-xs font-semibold p-4 select-none">
        <div className="max-w-xs text-center space-y-4">
          <div className="w-10 h-10 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold mx-auto shadow-md">
            Z
          </div>
          <p className="animate-pulse">Redirecting to ZellaOS™ Landing Page...</p>
        </div>
      </div>
    );
  }

  return (
    <AppLayout 
      activeTab={activeTab} 
      onTabChange={setActiveTab}
      openActionModal={openActionModal}
    >
      {/* Dynamic view rendering */}
      {activeTab === 'dashboard' && <DashboardView onViewTradeDetail={onViewTradeDetail} />}
      {activeTab === 'treasury' && <TreasuryView openActionModal={openActionModal} />}
      {activeTab === 'brokers' && <BrokersView openActionModal={openActionModal} />}
      {activeTab === 'journal' && <JournalView onViewTradeDetail={onViewTradeDetail} />}
      {activeTab === 'analytics' && <AnalyticsView />}
      {activeTab === 'goals' && <GoalsView openActionModal={openActionModal} />}
      {activeTab === 'vault' && <VaultView />}
      {activeTab === 'playbooks' && <PlaybookView />}
      {activeTab === 'ai-coach' && <AICoachView />}
      {activeTab === 'import-history' && <ImportHistoryView />}
      {activeTab === 'settings' && <SettingsView />}
      {activeTab === 'trade-detail' && (
        <TradeDetailView 
          onBack={() => {
            setSelectedTradeId(null);
            setActiveTab(previousTab);
          }} 
        />
      )}

      {/* Global Raycast Ctrl+K CommandCenter overlay */}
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
