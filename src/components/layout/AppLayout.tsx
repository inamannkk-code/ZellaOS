'use intelligence';

import React, { useState } from 'react';
import { 
  LayoutDashboard, 
  Landmark, 
  Briefcase, 
  BookOpen, 
  BarChart3, 
  Target, 
  FolderOpen, 
  Award, 
  BrainCircuit, 
  Settings, 
  Search, 
  Bell, 
  User, 
  ChevronRight, 
  Menu, 
  X, 
  Command, 
  Sparkles,
  ArrowUpRight,
  TrendingUp,
  ArrowLeftRight,
  Plus,
  FileSpreadsheet,
  History
} from 'lucide-react';
import { useStore } from '@/lib/store';

interface AppLayoutProps {
  children: React.ReactNode;
  activeTab: string;
  onTabChange: (tab: string) => void;
  openActionModal: (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal' | 'import') => void;
}

export default function AppLayout({ children, activeTab, onTabChange, openActionModal }: AppLayoutProps) {
  const { 
    setCommandCenterOpen, 
    logout, 
    brokers, 
    selectedBrokerId, 
    setSelectedBrokerId,
    dateRangeMode,
    setDateRangeFilter
  } = useStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const navigationItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'treasury', label: 'Treasury', icon: Landmark },
    { id: 'brokers', label: 'Brokers', icon: Briefcase },
    { id: 'journal', label: 'Journal', icon: BookOpen },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'goals', label: 'Goals', icon: Target },
    { id: 'vault', label: 'Vault', icon: FolderOpen },
    { id: 'playbooks', label: 'Playbooks', icon: Award },
    { id: 'ai-coach', label: 'AI Coach', icon: BrainCircuit },
    { id: 'import-history', label: 'Import History', icon: History },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const dummyNotifications = [
    { id: 1, title: 'Trade Statement Imported', time: '10m ago', text: '16 trades imported successfully from Zerodha.' },
    { id: 2, title: 'Goal Milestone Achieved!', time: '2h ago', text: 'You achieved your Consistency target (85% disciplined trades).' },
    { id: 3, title: 'AI Coach Warning', time: '1d ago', text: 'Late afternoon overtrading pattern detected on Nifty Bank.' }
  ];

  return (
    <div className="flex min-h-screen bg-white">
      {/* ================== DESKTOP SIDEBAR ================== */}
      <aside className="hidden md:flex flex-col w-64 border-r border-gray-200/80 bg-gray-50/50 sticky top-0 h-screen select-none z-30">
        <div className="h-16 px-6 flex items-center border-b border-gray-200/80">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
              Z
            </div>
            <div>
              <span className="font-bold text-gray-800 tracking-tight">ZellaOS™</span>
              <span className="block text-[8px] font-semibold text-gray-400 tracking-widest uppercase">By Craact Tech</span>
            </div>
          </div>
        </div>

        {/* Sidebar Nav Links */}
        <nav className="flex-1 px-4 py-6 space-y-1">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => onTabChange(item.id)}
                className={`w-full flex items-center px-3 py-2.5 rounded-lg text-sm transition-all duration-150 group text-left ${
                  isActive 
                    ? 'bg-emerald-50 text-emerald-800 font-semibold border-l-2 border-emerald-500 pl-2.5 shadow-sm' 
                    : 'text-gray-600 hover:bg-gray-100/50 hover:text-gray-900'
                }`}
              >
                <Icon className={`w-4 h-4 mr-3 transition-colors ${
                  isActive ? 'text-emerald-600' : 'text-gray-400 group-hover:text-gray-600'
                }`} />
                <span className="flex-1">{item.label}</span>
                {item.id === 'ai-coach' && (
                  <span className="text-[9px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded-md font-semibold uppercase animate-pulse">
                    Live
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Account / Footer */}
        <div className="p-4 border-t border-gray-200/80 bg-white">
          <button 
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 text-left border border-transparent hover:border-gray-200/60 transition-all duration-150"
          >
            <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold shadow-inner">
              IM
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-gray-800 truncate">Inamul M.</p>
              <p className="text-[10px] text-gray-500 truncate">Pro Account</p>
            </div>
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      </aside>

      {/* ================== MAIN CONTENT CONTAINER ================== */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* ================== TOP HEADER BAR ================== */}
        <header className="h-16 border-b border-gray-200/80 bg-white/80 backdrop-blur-md sticky top-0 z-20 px-4 md:px-8 flex items-center justify-between select-none">
          <div className="flex items-center gap-3 md:gap-0">
            {/* Mobile Hamburger menu */}
            <button 
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 text-gray-500 hover:bg-gray-100 rounded-lg"
            >
              <Menu className="w-5 h-5" />
            </button>
            
            <div className="md:hidden flex items-center gap-1.5">
              <div className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-white font-bold text-xs">
                Z
              </div>
              <span className="font-bold text-gray-800 tracking-tight text-sm">ZellaOS</span>
            </div>

            {/* Desktop Quick Command bar trigger */}
            <button 
              onClick={() => setCommandCenterOpen(true)}
              className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100/50 hover:border-gray-300 text-xs text-gray-400 transition-all font-medium select-none"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search or type command...</span>
              <kbd className="bg-white border border-gray-300 px-1 rounded shadow-sm text-[9px] font-semibold text-gray-500 font-mono ml-2">
                Ctrl + K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-3">
            {/* Live Command trigger */}
            <button
              onClick={() => setCommandCenterOpen(true)}
              className="p-2 text-gray-400 hover:text-gray-700 hover:bg-gray-50 rounded-lg md:hidden"
            >
              <Command className="w-4 h-4" />
            </button>

            {/* Global Demat Selector */}
            <div className="flex items-center gap-1.5">
              <select
                value={selectedBrokerId}
                onChange={(e) => setSelectedBrokerId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 outline-none cursor-pointer focus:border-emerald-500 transition-all"
              >
                <option value="all">All Demat Accounts</option>
                {brokers.map((b) => (
                  <option key={b.id} value={b.id}>{b.name} Account</option>
                ))}
              </select>
            </div>

            {/* Global Date Range Selector */}
            <div className="flex items-center gap-1.5">
              <select
                value={dateRangeMode}
                onChange={(e) => {
                  const mode = e.target.value;
                  if (mode === 'custom') {
                    const start = prompt('Enter start date (YYYY-MM-DD):', '2026-06-01');
                    const end = prompt('Enter end date (YYYY-MM-DD):', '2026-06-20');
                    if (start && end) {
                      setDateRangeFilter('custom', start, end);
                    }
                  } else {
                    setDateRangeFilter(mode, null, null);
                  }
                }}
                className="px-2.5 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-bold text-gray-700 outline-none cursor-pointer focus:border-emerald-500 transition-all"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="yesterday">Yesterday</option>
                <option value="week">This Week</option>
                <option value="last_week">Last Week</option>
                <option value="month">This Month</option>
                <option value="last_month">Last Month</option>
                <option value="quarter">This Quarter</option>
                <option value="year">This Year</option>
                <option value="custom">Custom Range...</option>
              </select>
            </div>

            {/* Bulk Statement Import shortcut */}
            <button 
              onClick={() => openActionModal('import')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-xs shadow-sm transition-all"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-600" />
              <span>Bulk Import</span>
            </button>

            {/* Transfer capital shortcut */}
            <button 
              onClick={() => openActionModal('transfer')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs shadow-sm transition-all"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Transfer</span>
            </button>

            {/* Add trade shortcut */}
            <button 
              onClick={() => openActionModal('trade')}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 font-medium text-xs shadow-sm transition-all"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Trade</span>
            </button>

            {/* Notifications */}
            <div className="relative">
              <button 
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-50 rounded-lg relative"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-emerald-600"></span>
              </button>
              
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-gray-200 rounded-xl shadow-2xl p-4 z-40 space-y-3 glass-panel">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="font-semibold text-xs text-gray-700">Notifications</span>
                    <button className="text-[10px] text-emerald-600 hover:underline">Mark all read</button>
                  </div>
                  <div className="space-y-3">
                    {dummyNotifications.map(n => (
                      <div key={n.id} className="text-xs border-b border-gray-50 pb-2 last:border-0 last:pb-0">
                        <div className="flex justify-between font-semibold text-gray-800">
                          <span>{n.title}</span>
                          <span className="text-[10px] text-gray-400 font-normal">{n.time}</span>
                        </div>
                        <p className="text-[11px] text-gray-500 mt-0.5">{n.text}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Dropdown */}
            <div className="relative">
              <button 
                onClick={() => setProfileOpen(!profileOpen)}
                className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-bold text-xs shadow-sm border border-emerald-200/50"
              >
                IM
              </button>
              
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 bg-white border border-gray-200 rounded-xl shadow-2xl p-2 z-40 space-y-1 glass-panel">
                  <div className="px-3 py-2 border-b border-gray-100">
                    <p className="text-xs font-semibold text-gray-800">Inamul M.</p>
                    <p className="text-[10px] text-gray-500">inamul@craact.com</p>
                  </div>
                  <button onClick={() => { onTabChange('settings'); setProfileOpen(false); }} className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 rounded-lg flex items-center gap-2">
                    <Settings className="w-3.5 h-3.5 text-gray-400" />
                    <span>Workspace Settings</span>
                  </button>
                  <button onClick={() => setCommandCenterOpen(true)} className="w-full text-left px-3 py-2 text-xs text-gray-700 hover:bg-gray-50 rounded-lg flex items-center gap-2">
                    <Command className="w-3.5 h-3.5 text-gray-400" />
                    <span>Command Center</span>
                  </button>
                  <div className="border-t border-gray-100 my-1"></div>
                  <button 
                    onClick={() => { logout(); setProfileOpen(false); }}
                    className="w-full text-left px-3 py-2 text-xs text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 cursor-pointer"
                  >
                    <span>Log Out</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* ================== MAIN VIEWPORT ================== */}
        <main className="flex-1 p-4 md:p-8 overflow-y-auto max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* ================== MOBILE DRAWER SIDEBAR ================== */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          {/* Overlay background */}
          <div 
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-200"
          />
          
          {/* Drawer contents */}
          <aside className="relative flex flex-col w-64 bg-white border-r border-gray-200/80 h-full p-4 z-10 shadow-2xl flex-shrink-0 animate-in slide-in-from-left duration-200">
            <div className="flex items-center justify-between pb-4 border-b border-gray-200/80">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold text-sm">
                  Z
                </div>
                <span className="font-bold text-gray-800 tracking-tight text-sm">ZellaOS™</span>
              </div>
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="p-1 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1 overflow-y-auto">
              {navigationItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      onTabChange(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center px-3 py-2 rounded-lg text-sm transition-all duration-150 text-left ${
                      isActive 
                        ? 'bg-emerald-50 text-emerald-800 font-semibold' 
                        : 'text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mr-3 ${isActive ? 'text-emerald-600' : 'text-gray-400'}`} />
                    <span className="flex-1">{item.label}</span>
                  </button>
                );
              })}
            </nav>

            <div className="pt-4 border-t border-gray-200/80">
              <div className="flex items-center gap-3 p-2">
                <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-700 font-semibold">
                  IM
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-gray-800 truncate">Inamul M.</p>
                  <p className="text-[10px] text-gray-500 truncate">inamul@craact.com</p>
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
