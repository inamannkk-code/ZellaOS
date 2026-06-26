'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { 
  Users, 
  TrendingUp, 
  Sparkles,
  ArrowLeft,
  Activity, 
  ShieldAlert, 
  DollarSign, 
  Layers, 
  Settings, 
  Terminal, 
  Search, 
  Bell, 
  Moon, 
  Sun, 
  Play, 
  Pause, 
  HelpCircle, 
  Send, 
  Cpu, 
  History, 
  UserCheck, 
  AlertCircle, 
  Save, 
  RefreshCw, 
  Sliders, 
  Plus, 
  Trash, 
  Filter, 
  Database, 
  Key, 
  LogOut, 
  Lock, 
  FileText, 
  Layout, 
  MessageSquare, 
  Calendar, 
  Wifi, 
  MapPin, 
  Mail, 
  FileSpreadsheet, 
  Undo, 
  Zap, 
  Check, 
  Menu, 
  Bookmark, 
  Columns, 
  Download, 
  Upload,
  UserX,
  X,
  ShieldCheck,
  ChevronRight,
  TrendingDown,
  Eye,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, BarChart, Bar, LineChart, Line } from 'recharts';

// ==========================================
// HIGH-FIDELITY MOCK DATABASE FOR ADMINS
// ==========================================
const mockAdminUsers = [
  { id: 'u_101', name: 'Inamul Laskar', email: 'inamul@zella.os', status: 'ACTIVE', role: 'Premium Trader', mrr: 29, kyc: 'APPROVED', broker: 'Zerodha Kite', risk: 12, fraud: 5, signupDate: '2026-01-15', location: 'Mumbai, IN', ip: '49.36.81.120', browser: 'Chrome on macOS', device: 'MacBook Pro' },
  { id: 'u_102', name: 'Abhishek Sharma', email: 'abhishek@gmail.com', status: 'ACTIVE', role: 'Basic User', mrr: 0, kyc: 'PENDING', broker: 'Upstox', risk: 45, fraud: 18, signupDate: '2026-03-22', location: 'Delhi, IN', ip: '103.45.22.8', browser: 'Safari on iPhone', device: 'iPhone 15' },
  { id: 'u_103', name: 'Samantha Reed', email: 'samantha.reed@yahoo.com', status: 'SUSPENDED', role: 'Pro Trader', mrr: 19, kyc: 'REJECTED', broker: 'Angel One', risk: 88, fraud: 72, signupDate: '2025-11-05', location: 'New York, US', ip: '184.22.105.42', browser: 'Firefox on Windows', device: 'Dell XPS' },
  { id: 'u_104', name: 'Vikram Malhotra', email: 'vikram.m@wealthhub.in', status: 'ACTIVE', role: 'Institutional', mrr: 149, kyc: 'APPROVED', broker: 'Groww', risk: 28, fraud: 3, signupDate: '2026-05-10', location: 'Bangalore, IN', ip: '157.34.8.99', browser: 'Edge on Windows', device: 'Lenovo ThinkPad' },
  { id: 'u_105', name: 'Rajesh Patel', email: 'rajesh@patelfinance.com', status: 'BANNED', role: 'Basic User', mrr: 0, kyc: 'REJECTED', broker: 'Zerodha Kite', risk: 95, fraud: 91, signupDate: '2026-02-18', location: 'Ahmedabad, IN', ip: '27.56.110.15', browser: 'Chrome on Android', device: 'OnePlus 11' }
];

const mockTickets = [
  { id: 't_5801', user: 'Abhishek Sharma', subject: 'Broker Auth Token Expired repeatedly', priority: 'HIGH', status: 'OPEN', category: 'Broker Connection', date: '2026-06-26 14:22', sla: '1h 15m remaining' },
  { id: 't_5798', user: 'Samantha Reed', subject: 'KYC upload failing with HEIC images', priority: 'MEDIUM', status: 'PENDING', category: 'Compliance', date: '2026-06-26 11:05', sla: '4h 30m remaining' },
  { id: 't_5782', user: 'Inamul Laskar', subject: 'Custom tags not sorting correctly in calendar', priority: 'LOW', status: 'CLOSED', category: 'UI Analytics', date: '2026-06-25 18:40', sla: 'Resolved' }
];

const mockAuditLogs = [
  { id: 'a_9201', admin: 'finance.lead@zella.os', action: 'Approved Refund', target: 'Invoice #INV-2940', date: '2026-06-26 17:35', ip: '14.139.112.5', details: 'Manual refund triggered for failed dunning retry', before: 'Status: FailedPayment', after: 'Status: Refunded' },
  { id: 'a_9188', admin: 'admin.support@zella.os', action: 'Suspended Account', target: 'User Samantha Reed (u_103)', date: '2026-06-26 15:10', ip: '49.36.22.41', details: 'Suspended for potential KYC doc forging warning', before: 'Status: Active', after: 'Status: Suspended' },
  { id: 'a_9172', admin: 'devops.sec@zella.os', action: 'Purged Cache', target: 'Redis Port 6379', date: '2026-06-26 12:00', ip: '10.5.0.12', details: 'Purged user settings schema caches following deployment', before: 'Cache size: 452MB', after: 'Cache size: 12MB' }
];

const mockReconciliations = [
  { id: 'r_402', symbol: 'RELIANCE', user: 'Inamul Laskar', brokerPnL: 27000, zellaPnL: 27000, status: 'MATCHED', difference: 0, reason: 'Perfect FIFO Lot match' },
  { id: 'r_401', symbol: 'SBIN', user: 'Abhishek Sharma', brokerPnL: 14500, zellaPnL: 42000, status: 'MISMATCH', difference: 27500, reason: 'Split adjustment missing in broker execution book' },
  { id: 'r_400', symbol: 'TATASTEEL', user: 'Samantha Reed', brokerPnL: -8900, zellaPnL: -8900, status: 'MATCHED', difference: 0, reason: 'Perfect match' }
];

const mockWorkflows = [
  { id: 'w_1', name: 'High-Value User Welcome', trigger: 'User Signup', condition: 'MRR Contribution > $50', action: 'Send WhatsApp VIP Invite & alert account manager', active: true },
  { id: 'w_2', name: 'Suspicious Trade Volume Warning', trigger: 'Broker Sync', condition: 'Single Day Trades > 200', action: 'Add Flag "Overtrading" and assign support ticket', active: true }
];

// ==========================================
// ENTERPRISE ADMIN MAIN PORTAL
// ==========================================
export default function AdminPortal() {
  const [darkMode, setDarkMode] = useState(true);
  const [activeSection, setActiveSection] = useState<'dashboard' | 'users' | 'trades' | 'crm' | 'billing' | 'security' | 'ai-center' | 'audit' | 'workflows' | 'settings'>('dashboard');
  
  // Impersonation state
  const [impersonatingUser, setImpersonatingUser] = useState<any | null>(null);

  // User list states
  const [usersList, setUsersList] = useState<any[]>(mockAdminUsers);
  const [selectedUser, setSelectedUser] = useState<any | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [userFilter, setUserFilter] = useState('ALL');

  // Command center (Ctrl+K)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [commandSearch, setCommandSearch] = useState('');

  // AI assistant states
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiInput, setAiInput] = useState('');
  const [aiHistory, setAiHistory] = useState<any[]>([
    { sender: 'ai', text: 'Welcome to ZellaOS Admin Intelligence. How can I help you operate today? (e.g., Ask about users, summarize tickets, detect anomalies)' }
  ]);

  // Live support chat state
  const [selectedTicket, setSelectedTicket] = useState<any>(mockTickets[0]);
  const [supportMessage, setSupportMessage] = useState('');
  const [ticketLogs, setTicketLogs] = useState<Record<string, any[]>>({
    't_5801': [
      { sender: 'user', text: 'My Zerodha token expires every morning around 9:00 AM. I have to keep re-connecting.' },
      { sender: 'ai', text: 'This is usually caused by active concurrent sessions on Zerodha Kite. Let me check the logs.' }
    ]
  });

  // Reconciliation correction states
  const [reconciliations, setReconciliations] = useState(mockReconciliations);
  const [correctingRec, setCorrectingRec] = useState<any | null>(null);
  const [correctedValue, setCorrectedValue] = useState(0);

  // Workflow builder state
  const [workflows, setWorkflows] = useState(mockWorkflows);
  const [newWorkflow, setNewWorkflow] = useState({ name: '', trigger: 'User Signup', condition: '', action: '', active: true });

  // Pinned/Favorites
  const [pinnedPages, setPinnedPages] = useState<string[]>(['dashboard', 'users', 'trades']);

  // Global search
  const [globalSearchVal, setGlobalSearchVal] = useState('');

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K or Cmd+K
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(prev => !prev);
      }
      // Esc closes modals
      if (e.key === 'Escape') {
        setCommandPaletteOpen(false);
        setAiChatOpen(false);
        setSelectedUser(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Theme Syncing
  useEffect(() => {
    const root = window.document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  // Global Search filter
  const filteredGlobalCommands = useMemo(() => {
    const query = commandSearch.toLowerCase();
    const commands = [
      { category: 'Navigation', label: 'Go to Dashboard', action: () => { setActiveSection('dashboard'); setCommandPaletteOpen(false); } },
      { category: 'Navigation', label: 'Go to Users', action: () => { setActiveSection('users'); setCommandPaletteOpen(false); } },
      { category: 'Navigation', label: 'Go to Trade Reconciliation', action: () => { setActiveSection('trades'); setCommandPaletteOpen(false); } },
      { category: 'Navigation', label: 'Go to Support tickets', action: () => { setActiveSection('crm'); setCommandPaletteOpen(false); } },
      { category: 'Navigation', label: 'Go to Workflows & Automations', action: () => { setActiveSection('workflows'); setCommandPaletteOpen(false); } },
      { category: 'Database Actions', label: 'Flush Redis Caches', action: () => { alert('Purging Redis cache instances...'); setCommandPaletteOpen(false); } },
      { category: 'Database Actions', label: 'Rebuild Global search index', action: () => { alert('Rebuilding Postgres elastic index...'); setCommandPaletteOpen(false); } },
      { category: 'Administrative', label: 'Toggle Light/Dark Theme', action: () => { setDarkMode(d => !d); setCommandPaletteOpen(false); } },
      { category: 'Security', label: 'Audit firewall rules', action: () => { setActiveSection('security'); setCommandPaletteOpen(false); } }
    ];
    return commands.filter(c => c.label.toLowerCase().includes(query) || c.category.toLowerCase().includes(query));
  }, [commandSearch]);

  // Filtered Users list
  const filteredUsers = useMemo(() => {
    return usersList.filter(u => {
      const matchSearch = u.name.toLowerCase().includes(userSearch.toLowerCase()) || u.email.toLowerCase().includes(userSearch.toLowerCase()) || u.id.includes(userSearch);
      const matchFilter = userFilter === 'ALL' || u.status === userFilter;
      return matchSearch && matchFilter;
    });
  }, [usersList, userSearch, userFilter]);

  // AI chat trigger
  const handleSendAIChat = () => {
    if (!aiInput.trim()) return;
    const userMsg = aiInput.trim();
    setAiHistory(prev => [...prev, { sender: 'user', text: userMsg }]);
    setAiInput('');

    setTimeout(() => {
      let reply = "I've searched our databases, but I couldn't find a direct correlation. Let me know if you want me to write a SQL query.";
      if (userMsg.toLowerCase().includes('user') || userMsg.toLowerCase().includes('abhishek')) {
        reply = "User Abhishek Sharma (u_102) has 1 open ticket regarding repeat token expiration. Their risk score is 45, and KYC is currently PENDING. Would you like me to approve their KYC?";
      } else if (userMsg.toLowerCase().includes('anomaly') || userMsg.toLowerCase().includes('fraud')) {
        reply = "Warning: 1 anomaly detected in user Samantha Reed (u_103). Suspended status matches impossible travel rules (logged login events from Mumbai and Berlin within 14 minutes).";
      } else if (userMsg.toLowerCase().includes('reconcile') || userMsg.toLowerCase().includes('mismatch')) {
        reply = "Reconciliation audit completed. User Abhishek Sharma has a ₹27,500 mismatch in SBIN because the stock split transaction was not properly indexed by the broker.";
      }
      setAiHistory(prev => [...prev, { sender: 'ai', text: reply }]);
    }, 1000);
  };

  // Support Reply trigger
  const handleSendSupportMessage = () => {
    if (!supportMessage.trim()) return;
    const msg = supportMessage.trim();
    const tId = selectedTicket.id;
    const prevLogs = ticketLogs[tId] || [];
    setTicketLogs(prev => ({
      ...prev,
      [tId]: [...prevLogs, { sender: 'admin', text: msg }]
    }));
    setSupportMessage('');

    // Trigger mock user response
    setTimeout(() => {
      setTicketLogs(prev => ({
        ...prev,
        [tId]: [...(prev[tId] || []), { sender: 'user', text: 'Thank you for checking. I will test this during trading hours tomorrow.' }]
      }));
    }, 2000);
  };

  // Correcting Reconciliation mismatch
  const handleResolveRec = () => {
    if (!correctingRec) return;
    setReconciliations(prev => prev.map(r => {
      if (r.id === correctingRec.id) {
        return {
          ...r,
          zellaPnL: correctedValue,
          status: 'MATCHED',
          difference: 0,
          reason: 'Manual adjustment corrected (Audited)'
        };
      }
      return r;
    }));
    // Log audit
    const newAudit = {
      id: `a_${Date.now()}`,
      admin: 'super.admin@zella.os',
      action: 'Corrected Mismatch P&L',
      target: `Reconciliation audit ${correctingRec.id} for ${correctingRec.symbol}`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      ip: '192.168.1.102',
      details: `Corrected ZellaOS PnL value from ₹${correctingRec.zellaPnL} to ₹${correctedValue}`,
      before: `PnL: ₹${correctingRec.zellaPnL}`,
      after: `PnL: ₹${correctedValue}`
    };
    mockAuditLogs.unshift(newAudit);
    setCorrectingRec(null);
  };

  // Impersonating workflow
  const triggerImpersonate = (u: any) => {
    setImpersonatingUser(u);
    setSelectedUser(null);
    setActiveSection('dashboard');
    // Log audit
    const impersonateLog = {
      id: `a_${Date.now()}`,
      admin: 'super.admin@zella.os',
      action: 'Initiated User Impersonation',
      target: `User ${u.name} (ID: ${u.id})`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      ip: '192.168.1.102',
      details: 'Admin logged into secure impersonation mode to audit layouts and broker sync streams.',
      before: 'Session: Admin',
      after: `Session: Impersonating ${u.id}`
    };
    mockAuditLogs.unshift(impersonateLog);
  };

  const handleStopImpersonating = () => {
    if (!impersonatingUser) return;
    // Log exit
    const stopLog = {
      id: `a_${Date.now()}`,
      admin: 'super.admin@zella.os',
      action: 'Terminated User Impersonation',
      target: `User ${impersonatingUser.name}`,
      date: new Date().toISOString().replace('T', ' ').substring(0, 16),
      ip: '192.168.1.102',
      details: 'Secure impersonation session terminated cleanly.',
      before: `Session: Impersonating ${impersonatingUser.id}`,
      after: 'Session: Admin'
    };
    mockAuditLogs.unshift(stopLog);
    setImpersonatingUser(null);
  };

  const handleAddWorkflow = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newWorkflow.name || !newWorkflow.condition || !newWorkflow.action) return;
    const created = {
      id: `w_${Date.now()}`,
      ...newWorkflow
    };
    setWorkflows(prev => [...prev, created]);
    setNewWorkflow({ name: '', trigger: 'User Signup', condition: '', action: '', active: true });
  };

  return (
    <div className={`min-h-screen font-sans transition-colors duration-250 select-none ${
      darkMode ? 'bg-[#0f172a] text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>

      {/* ==========================================
          SECURE IMPERSONATION TOP BANNER
          ========================================== */}
      {impersonatingUser && (
        <div className="bg-amber-600 text-white px-4 py-2.5 text-xs font-black flex items-center justify-between shadow-md z-50 sticky top-0">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-white animate-ping" />
            <span>SECURE IMPERSONATION ACTIVE: You are viewing ZellaOS as {impersonatingUser.name} (ID: {impersonatingUser.id}) • Complete read-only audit log active</span>
          </div>
          <button 
            onClick={handleStopImpersonating}
            className="bg-white text-amber-700 px-3 py-1 rounded hover:bg-slate-100 font-extrabold uppercase"
          >
            Exit Impersonation
          </button>
        </div>
      )}

      {/* Main Glassmorphic Wrapper */}
      <div className="flex min-h-screen">

        {/* ==========================================
            1. COLLAPSIBLE LEFT SIDEBAR
            ========================================== */}
        <div className={`w-64 flex-shrink-0 border-r flex flex-col justify-between p-5 relative transition-all ${
          darkMode ? 'bg-slate-900/60 border-slate-800' : 'bg-white border-slate-200'
        }`}>
          <div className="space-y-6">
            
            {/* Header / Brand */}
            <div className="flex items-center justify-between border-b pb-4 border-slate-200/20">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-[#2962ff] flex items-center justify-center text-white font-extrabold text-sm shadow-md">
                  Z
                </div>
                <div>
                  <h1 className="text-sm font-black tracking-tight">ZellaOS Admin</h1>
                  <span className="text-[9px] font-black tracking-widest text-[#2962ff] uppercase block">
                    Enterprise Operating System
                  </span>
                </div>
              </div>
            </div>

            {/* Quick Favorites / Pinned */}
            <div className="space-y-2">
              <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest block">Pinned Pages</span>
              <div className="flex flex-wrap gap-1">
                {pinnedPages.map((page) => (
                  <button 
                    key={page} 
                    onClick={() => setActiveSection(page as any)}
                    className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase border ${
                      activeSection === page 
                        ? 'bg-blue-500/20 text-[#2962ff] border-blue-500/30' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-transparent hover:text-slate-200'
                    }`}
                  >
                    ★ {page}
                  </button>
                ))}
              </div>
            </div>

            {/* Sidebar Menu Items */}
            <nav className="space-y-1">
              {[
                { id: 'dashboard', label: 'Company Console', icon: Layout },
                { id: 'users', label: 'User Directory', icon: Users },
                { id: 'trades', label: 'Reconcile & Sync', icon: TrendingUp },
                { id: 'crm', label: 'Support SLA Queue', icon: MessageSquare },
                { id: 'billing', label: 'Finance & Invoices', icon: DollarSign },
                { id: 'security', label: 'Security Firewall', icon: ShieldAlert },
                { id: 'ai-center', label: 'AI Intelligence Center', icon: Sparkles },
                { id: 'workflows', label: 'Workflow Automation', icon: Zap },
                { id: 'audit', label: 'Audit database', icon: History },
                { id: 'settings', label: 'System Configurations', icon: Settings }
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id as any)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all relative ${
                      isActive 
                        ? 'bg-[#2962ff] text-white shadow-md' 
                        : 'text-slate-400 hover:text-slate-700 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4" />
                      <span>{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="space-y-4 pt-4 border-t border-slate-200/20 text-xs font-semibold">
            {/* System Status Indicators */}
            <div className="space-y-2 text-[10px]">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Database Pool</span>
                <span className="text-emerald-500 font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> 99.99%
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Queue Latency</span>
                <span className="text-slate-800 dark:text-slate-200 font-bold">12ms</span>
              </div>
            </div>

            {/* Profile badge */}
            <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200/10">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-slate-300 flex items-center justify-center text-slate-800 font-extrabold text-[10px]">
                  SA
                </div>
                <div>
                  <div className="font-extrabold text-slate-800 dark:text-slate-200">System Operator</div>
                  <div className="text-[9px] text-slate-400 font-black uppercase">Super Admin</div>
                </div>
              </div>
              <button onClick={() => setDarkMode(!darkMode)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>
          </div>

        </div>

        {/* ==========================================
            2. TOP HEADER & MAIN CONTENT VIEW
            ========================================== */}
        <div className="flex-1 flex flex-col min-h-screen overflow-y-auto">
          
          {/* Header */}
          <header className={`px-6 py-4 border-b flex justify-between items-center sticky top-0 z-40 backdrop-blur-md ${
            darkMode ? 'bg-[#0f172a]/70 border-slate-800' : 'bg-slate-50/70 border-slate-200'
          }`}>
            {/* Left path/breadcrumbs */}
            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-wider text-slate-400">
              <span>Admin</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-slate-800 dark:text-slate-200">{activeSection}</span>
            </div>

            {/* Middle Search & Command palette shortcut */}
            <div className="hidden md:flex items-center gap-2">
              <button 
                onClick={() => setCommandPaletteOpen(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-slate-250 bg-white dark:bg-slate-800 dark:border-slate-750 text-[10px] font-black uppercase text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 shadow-2xs"
              >
                <Search className="w-3.5 h-3.5" />
                <span>Global Command Palette</span>
                <kbd className="bg-slate-100 dark:bg-slate-700 px-1 py-0.5 rounded text-[8px] font-mono text-slate-500">Ctrl+K</kbd>
              </button>
            </div>

            {/* Right widgets */}
            <div className="flex items-center gap-3">
              <button onClick={() => setAiChatOpen(true)} className="flex items-center gap-1 px-3 py-1.5 bg-[#2962ff] hover:bg-blue-700 text-white rounded-lg text-[10px] font-black uppercase shadow-sm">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" /> Ask AI Operator
              </button>
              
              <div className="w-px h-6 bg-slate-200 dark:bg-slate-800" />
              
              {/* Notification bell */}
              <div className="relative">
                <button className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400">
                  <Bell className="w-4 h-4" />
                </button>
                <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-rose-500" />
              </div>
            </div>
          </header>

          {/* Main content body */}
          <main className="p-6 flex-1 space-y-6">

            {/* ====================================================
                VIEW: DASHBOARD (COMPANY CONSOLE)
                ==================================================== */}
            {activeSection === 'dashboard' && (
              <div className="space-y-6">
                
                {/* 1. General Metrics Stats Deck */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {[
                    { label: 'Today\'s Revenue', val: '₹1,42,850', sub: '+12% from yesterday', color: 'text-emerald-600', icon: DollarSign },
                    { label: 'Platform MRR', val: '₹8,92,400', sub: 'Active billing expansion', color: 'text-[#2962ff]', icon: TrendingUp },
                    { label: 'Daily Active Users (DAU)', val: '14,285', sub: '92 active trade sessions', color: 'text-slate-800 dark:text-slate-200', icon: Users },
                    { label: 'API Gateway Health', val: '99.98%', sub: 'Avg latency: 72ms', color: 'text-emerald-600', icon: Wifi }
                  ].map((stat, idx) => {
                    const Icon = stat.icon;
                    return (
                      <div key={idx} className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-2xs">
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">{stat.label}</span>
                          <Icon className="w-4 h-4 text-slate-400" />
                        </div>
                        <h3 className={`text-xl font-black mt-2 ${stat.color}`}>{stat.val}</h3>
                        <span className="text-[9px] text-slate-400 font-bold block mt-1">{stat.sub}</span>
                      </div>
                    );
                  })}
                </div>

                {/* 2. Charts section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Revenue Growth chart */}
                  <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      REVENUE GROWTH FUNNEL
                    </span>
                    <div className="h-64 bg-slate-50/50 dark:bg-slate-900/50 rounded-lg p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { name: 'Mon', rev: 40000 },
                          { name: 'Tue', rev: 65000 },
                          { name: 'Wed', rev: 52000 },
                          { name: 'Thu', rev: 78000 },
                          { name: 'Fri', rev: 89000 },
                          { name: 'Sat', rev: 120000 },
                          { name: 'Sun', rev: 142850 }
                        ]}>
                          <defs>
                            <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#2962ff" stopOpacity={0.25}/>
                              <stop offset="95%" stopColor="#2962ff" stopOpacity={0.0}/>
                            </linearGradient>
                          </defs>
                          <XAxis dataKey="name" stroke="#cbd5e1" fontSize={8} />
                          <YAxis stroke="#cbd5e1" fontSize={8} />
                          <Tooltip contentStyle={{ fontSize: '10px', borderRadius: '8px' }} />
                          <Area type="monotone" dataKey="rev" stroke="#2962ff" strokeWidth={2} fillOpacity={1} fill="url(#colorRev)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* System health monitors */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      SYSTEM MONITOR CORE
                    </span>
                    <div className="space-y-4 font-bold text-xs">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">Database Pool CPU</span>
                          <span className="text-slate-800 dark:text-slate-200">32%</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5">
                          <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '32%' }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">Redis Memory Usage</span>
                          <span className="text-slate-800 dark:text-slate-200">512MB / 1GB</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5">
                          <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: '50%' }} />
                        </div>
                      </div>

                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-500">Kite API Token Latency</span>
                          <span className="text-slate-800 dark:text-slate-200">62ms</span>
                        </div>
                        <div className="w-full bg-slate-200 dark:bg-slate-800 rounded-full h-1.5">
                          <div className="bg-emerald-500 h-1.5 rounded-full" style={{ width: '15%' }} />
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-[10px] text-slate-400 font-semibold space-y-1">
                      <div>Cron worker status: ACTIVE</div>
                      <div>Webhook relay buffer: 0 queued</div>
                    </div>
                  </div>

                </div>

                {/* 3. Recent activity & alerts */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  
                  {/* Real-time audit events */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      RECENT ADMINISTRATIVE EVENTS
                    </span>
                    <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
                      {mockAuditLogs.map((log) => (
                        <div key={log.id} className="flex justify-between text-xs border-b border-slate-100 dark:border-slate-800/50 pb-2">
                          <div className="space-y-0.5">
                            <div className="font-extrabold text-slate-850 dark:text-slate-200">{log.action}</div>
                            <div className="text-[10px] text-slate-400">{log.admin} • {log.target}</div>
                          </div>
                          <span className="text-[9px] text-slate-400 font-mono self-start mt-0.5">{log.date}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* AI Anomalies panel */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      AI ANOMALY FORECAST LOGS
                    </span>
                    
                    <div className="space-y-3 font-semibold text-xs text-slate-650">
                      <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-800 dark:text-rose-400 rounded-xl flex items-start gap-2.5">
                        <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5 text-rose-500" />
                        <div>
                          <p className="font-black text-xs uppercase tracking-wider">KYC Validation Failure warning</p>
                          <p className="text-[10px] font-medium leading-relaxed mt-0.5">
                            User Samantha Reed (u_103) uploaded an ID document containing suspicious metadata patterns mismatching geographic location. Account suspended.
                          </p>
                        </div>
                      </div>

                      <div className="p-3 bg-blue-500/10 border border-blue-500/20 text-blue-800 dark:text-blue-400 rounded-xl flex items-start gap-2.5">
                        <Info className="w-5 h-5 flex-shrink-0 mt-0.5 text-blue-500" />
                        <div>
                          <p className="font-black text-xs uppercase tracking-wider">Broker Sync Expiration predicted</p>
                          <p className="text-[10px] font-medium leading-relaxed mt-0.5">
                            AI predicts 4 users (incl. Abhishek Sharma) will experience token sync expiration in next 24 hours based on concurrent active Kite logins.
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: USER DIRECTORY
                ==================================================== */}
            {activeSection === 'users' && !selectedUser && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                
                {/* Search & Filters Header */}
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-850 dark:text-slate-200 uppercase tracking-widest">
                      User Management Console
                    </h3>
                    <span className="text-[10px] text-slate-400 font-bold block mt-0.5">Edit credentials, suspend access, reset passwords, or trigger impersonation logs</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input 
                        type="text" 
                        value={userSearch}
                        onChange={(e) => setUserSearch(e.target.value)}
                        placeholder="Search users..." 
                        className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold outline-none text-slate-800 dark:text-slate-200 w-44"
                      />
                    </div>

                    <select 
                      value={userFilter}
                      onChange={(e) => setUserFilter(e.target.value)}
                      className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-800 dark:text-slate-200"
                    >
                      <option value="ALL">All Status</option>
                      <option value="ACTIVE">Active</option>
                      <option value="SUSPENDED">Suspended</option>
                      <option value="BANNED">Banned</option>
                    </select>
                  </div>
                </div>

                {/* Users Directory Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs font-semibold">
                    <thead>
                      <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                        <th className="py-2.5">User ID</th>
                        <th>User Name</th>
                        <th>Status</th>
                        <th>MRR Value</th>
                        <th>KYC status</th>
                        <th>Broker Connected</th>
                        <th>Signup Date</th>
                        <th className="text-right">Administrative</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-250">
                      {filteredUsers.map((u) => (
                        <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 font-mono text-[10px] text-slate-400">{u.id}</td>
                          <td>
                            <div>
                              <span className="font-extrabold text-slate-900 dark:text-white block">{u.name}</span>
                              <span className="text-[10px] text-slate-400 font-bold block">{u.email}</span>
                            </div>
                          </td>
                          <td>
                            <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                              u.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                              u.status === 'SUSPENDED' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                              'bg-rose-500/10 text-rose-500 border-rose-500/20'
                            }`}>
                              {u.status}
                            </span>
                          </td>
                          <td>₹{(u.mrr * 83).toLocaleString('en-IN')}/mo</td>
                          <td>
                            <span className={`text-[10px] font-extrabold ${
                              u.kyc === 'APPROVED' ? 'text-emerald-500' :
                              u.kyc === 'PENDING' ? 'text-amber-500' : 'text-rose-500'
                            }`}>{u.kyc}</span>
                          </td>
                          <td>{u.broker}</td>
                          <td>{u.signupDate}</td>
                          <td className="text-right">
                            <div className="flex justify-end gap-1.5">
                              <button 
                                onClick={() => setSelectedUser(u)}
                                className="text-[10px] font-black uppercase px-2 py-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded"
                              >
                                Edit Profile
                              </button>
                              <button 
                                onClick={() => triggerImpersonate(u)}
                                className="text-[10px] font-black uppercase px-2 py-1 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 rounded"
                              >
                                Impersonate
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}

                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={8} className="text-center py-6 text-slate-400">No users match filters.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: USER PROFILE / EDIT MODE
                ==================================================== */}
            {activeSection === 'users' && selectedUser && (
              <div className="space-y-6">
                
                {/* Profile header */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => setSelectedUser(null)}
                      className="p-1 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-slate-400"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>
                    <div>
                      <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                        {selectedUser.name}
                        <span className="text-xs px-2 py-0.5 rounded bg-slate-150 dark:bg-slate-800 text-slate-500 uppercase font-black">{selectedUser.role}</span>
                      </h3>
                      <p className="text-[10px] text-slate-400 font-bold">{selectedUser.email} • ID: {selectedUser.id} • Registered {selectedUser.signupDate}</p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button 
                      onClick={() => triggerImpersonate(selectedUser)}
                      className="px-3 py-1.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-xs font-black uppercase shadow-sm"
                    >
                      View as User (Impersonate)
                    </button>
                    
                    <button 
                      onClick={() => {
                        const nextStatus = selectedUser.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
                        setUsersList((prev: any[]) => prev.map(u => u.id === selectedUser.id ? { ...u, status: nextStatus } : u));
                        setSelectedUser({ ...selectedUser, status: nextStatus });
                        triggerToast(`User status updated to ${nextStatus}`);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase shadow-sm ${
                        selectedUser.status === 'ACTIVE' 
                          ? 'bg-rose-600 hover:bg-rose-700 text-white' 
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                      }`}
                    >
                      {selectedUser.status === 'ACTIVE' ? 'Suspend Access' : 'Activate User'}
                    </button>
                  </div>
                </div>

                {/* User detailed cards */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  
                  {/* Left Column: Properties & Credentials */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      User Credentials & Security
                    </span>

                    <div className="space-y-3 text-xs font-semibold">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">KYC Status</span>
                        <div className="flex gap-2">
                          <select 
                            value={selectedUser.kyc}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setUsersList((prev: any[]) => prev.map(u => u.id === selectedUser.id ? { ...u, kyc: nextVal } : u));
                              setSelectedUser({ ...selectedUser, kyc: nextVal });
                              triggerToast(`KYC status updated to ${nextVal}`);
                            }}
                            className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-1 text-xs font-bold text-slate-800 dark:text-slate-250 outline-none"
                          >
                            <option value="APPROVED">APPROVED</option>
                            <option value="PENDING">PENDING</option>
                            <option value="REJECTED">REJECTED</option>
                          </select>
                        </div>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Risk Profile Score</span>
                        <span className={`text-sm font-extrabold ${
                          selectedUser.risk > 70 ? 'text-rose-500' : 'text-slate-700 dark:text-slate-200'
                        }`}>{selectedUser.risk} / 100 ({selectedUser.risk > 70 ? 'High Volatility' : 'Normal'})</span>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-0.5">Fraud/Collusion Flag Score</span>
                        <span className="text-sm font-extrabold text-slate-700 dark:text-slate-200">{selectedUser.fraud} / 100</span>
                      </div>
                    </div>
                  </div>

                  {/* Middle Column: Session & Device Logs */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      Active Device & Session History
                    </span>

                    <div className="space-y-4 text-xs font-semibold text-slate-650 dark:text-slate-300">
                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Primary Device</span>
                        <p className="text-slate-800 dark:text-white font-extrabold">{selectedUser.device}</p>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">Browser User Agent</span>
                        <p className="text-slate-800 dark:text-white font-extrabold">{selectedUser.browser}</p>
                      </div>

                      <div>
                        <span className="text-[9px] text-slate-400 uppercase block mb-1">IP & GEO Location</span>
                        <p className="text-slate-800 dark:text-white font-extrabold flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-blue-500" />
                          {selectedUser.location} ({selectedUser.ip})
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Right Column: Actions console */}
                  <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                      Safety Actions
                    </span>

                    <div className="space-y-2 font-bold text-xs">
                      <button 
                        onClick={() => {
                          alert('Triggered force session termination across all devices...');
                          triggerToast('Forced user logout initiated');
                        }}
                        className="w-full text-left px-3 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300"
                      >
                        Force Terminate All Sessions
                      </button>

                      <button 
                        onClick={() => {
                          alert('Sent system reset password request token to email address...');
                          triggerToast('Reset password link sent');
                        }}
                        className="w-full text-left px-3 py-2 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700/60 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-600 dark:text-slate-300"
                      >
                        Send Reset Password Link
                      </button>

                      <button 
                        onClick={() => {
                          if (confirm('Permanently delete this user accounts? This cannot be undone.')) {
                            setUsersList(prev => prev.filter(u => u.id !== selectedUser.id));
                            setSelectedUser(null);
                            triggerToast('User permanently deleted');
                          }
                        }}
                        className="w-full text-left px-3 py-2 bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 border border-rose-500/20 rounded-lg"
                      >
                        Permanently Delete Account
                      </button>
                    </div>
                  </div>

                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: RECONCILIATION & SYNC MONITOR
                ==================================================== */}
            {activeSection === 'trades' && (
              <div className="space-y-6">
                
                {/* Header */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm">
                  <h3 className="text-sm font-black text-slate-850 dark:text-slate-200 uppercase tracking-widest">
                    Broker P&L Reconciliation & Data Quality Center
                  </h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Audit discrepancies between Broker P&L consoles (Zerodha, Upstox) and ZellaOS ledger calculations</p>
                </div>

                {/* Audit mismatches lists */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                    Active discrepancies Ledger
                  </span>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-semibold">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-100 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                          <th className="py-2.5">Symbol</th>
                          <th>User</th>
                          <th>Broker P&L</th>
                          <th>ZellaOS P&L</th>
                          <th>Difference</th>
                          <th>Status</th>
                          <th>Explanation</th>
                          <th className="text-right">Audit Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-250">
                        {reconciliations.map((rec) => (
                          <tr key={rec.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                            <td className="py-3 font-extrabold text-slate-900 dark:text-white">{rec.symbol}</td>
                            <td>{rec.user}</td>
                            <td>₹{rec.brokerPnL.toLocaleString('en-IN')}</td>
                            <td>₹{rec.zellaPnL.toLocaleString('en-IN')}</td>
                            <td className={`font-black ${rec.difference > 0 ? 'text-rose-500' : 'text-slate-550'}`}>
                              ₹{rec.difference.toLocaleString('en-IN')}
                            </td>
                            <td>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                                rec.status === 'MATCHED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                              }`}>
                                {rec.status}
                              </span>
                            </td>
                            <td className="text-[10px] text-slate-400 max-w-xs truncate">{rec.reason}</td>
                            <td className="text-right">
                              {rec.status === 'MISMATCH' ? (
                                <button 
                                  onClick={() => {
                                    setCorrectingRec(rec);
                                    setCorrectedValue(rec.brokerPnL); // seed default
                                  }}
                                  className="text-[10px] font-black uppercase px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded shadow-sm"
                                >
                                  Resolve Difference
                                </button>
                              ) : (
                                <span className="text-emerald-500 font-extrabold flex items-center gap-1 justify-end">
                                  <Check className="w-3.5 h-3.5" /> Reconciled
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: CRM & LIVE SUPPORT SLA QUEUE
                ==================================================== */}
            {activeSection === 'crm' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Tickets list */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      SLA Ticket Queue
                    </span>
                    <span className="text-[9px] font-black uppercase text-rose-600 bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded">
                      SLA Active
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    {mockTickets.map((ticket) => (
                      <div 
                        key={ticket.id}
                        onClick={() => setSelectedTicket(ticket)}
                        className={`p-3 border rounded-xl cursor-pointer transition-all ${
                          selectedTicket.id === ticket.id 
                            ? 'bg-blue-500/10 border-blue-500/30' 
                            : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex justify-between items-center text-[10px] font-black text-slate-400">
                          <span>#{ticket.id}</span>
                          <span className={ticket.priority === 'HIGH' ? 'text-rose-500' : 'text-slate-500'}>{ticket.priority}</span>
                        </div>
                        <h4 className="font-extrabold text-slate-800 dark:text-slate-100 mt-1 text-xs">{ticket.subject}</h4>
                        <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2 font-bold uppercase">
                          <span>{ticket.user}</span>
                          <span>{ticket.sla}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Chat Panel console */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm flex flex-col justify-between h-[450px]">
                  
                  {/* Chat header */}
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                    <div>
                      <h4 className="font-extrabold text-slate-800 dark:text-white text-xs">{selectedTicket.subject}</h4>
                      <span className="text-[9px] text-slate-400 font-bold uppercase">Assigned User: {selectedTicket.user}</span>
                    </div>

                    <div className="flex gap-1.5">
                      <button 
                        onClick={() => {
                          setSupportMessage("Dear customer, I have audited your broker login logs and resolved the concurrent Kite sessions conflict. Please re-authenticate now.");
                        }}
                        className="text-[9px] font-black uppercase px-2 py-1 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 rounded"
                      >
                        Use Macro
                      </button>
                      <button 
                        onClick={() => {
                          setUsersList(prev => prev.map(u => {
                            if (u.name === selectedTicket.user) {
                              return { ...u, kyc: 'APPROVED' };
                            }
                            return u;
                          }));
                          triggerToast('KYC verified directly via support workflow');
                        }}
                        className="text-[9px] font-black uppercase px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded"
                      >
                        Approve KYC
                      </button>
                    </div>
                  </div>

                  {/* Messages body */}
                  <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-2">
                    {(ticketLogs[selectedTicket.id] || []).map((m, idx) => {
                      const isAdmin = m.sender === 'admin';
                      return (
                        <div key={idx} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                          <div className={`p-3.5 rounded-xl max-w-sm text-xs font-semibold leading-relaxed ${
                            isAdmin 
                              ? 'bg-[#2962ff] text-white rounded-br-none shadow-sm' 
                              : 'bg-slate-100 dark:bg-slate-850 dark:bg-slate-800 text-slate-750 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-800'
                          }`}>
                            <p>{m.text}</p>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Chat input */}
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex gap-2">
                    <input 
                      type="text" 
                      value={supportMessage}
                      onChange={(e) => setSupportMessage(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleSendSupportMessage()}
                      placeholder="Type reply message, send details or files..." 
                      className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none"
                    />
                    <button 
                      onClick={handleSendSupportMessage}
                      className="px-4 py-2 bg-[#2962ff] hover:bg-blue-700 text-white rounded-lg text-xs font-black uppercase shadow-sm"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>

                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: WORKFLOW AUTOMATION BUILDER
                ==================================================== */}
            {activeSection === 'workflows' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Active automation list */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                    Active Trigger Workflows
                  </span>

                  <div className="space-y-3">
                    {workflows.map((wf) => (
                      <div key={wf.id} className="p-4 bg-slate-50 dark:bg-slate-850 dark:bg-slate-800/40 border border-slate-250 dark:border-slate-800 rounded-xl text-xs space-y-3 font-semibold relative">
                        <div className="flex justify-between items-center text-slate-800 dark:text-slate-200">
                          <span className="font-extrabold text-sm text-[#2962ff]">{wf.name}</span>
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                            wf.active ? 'bg-emerald-500/10 text-emerald-500' : 'bg-slate-200 text-slate-500'
                          }`}>{wf.active ? 'Active' : 'Disabled'}</span>
                        </div>
                        <div className="grid grid-cols-3 gap-4 text-[10px] text-slate-400 font-extrabold uppercase pt-2 border-t border-slate-200/40">
                          <div>
                            <span className="block opacity-60">IF TRIGGER</span>
                            <span className="text-slate-800 dark:text-slate-100 mt-0.5 block">{wf.trigger}</span>
                          </div>
                          <div>
                            <span className="block opacity-60">AND CONDITION</span>
                            <span className="text-slate-800 dark:text-slate-100 mt-0.5 block">{wf.condition}</span>
                          </div>
                          <div>
                            <span className="block opacity-60">THEN ACTION</span>
                            <span className="text-slate-800 dark:text-slate-100 mt-0.5 block">{wf.action}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Create Workflow builder form */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                    Create New Automation Flow
                  </span>

                  <form onSubmit={handleAddWorkflow} className="space-y-4 text-xs font-bold text-slate-700 dark:text-slate-300">
                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider text-slate-400 block">Workflow Name</label>
                      <input 
                        type="text" 
                        value={newWorkflow.name}
                        onChange={(e) => setNewWorkflow(prev => ({ ...prev, name: e.target.value }))}
                        placeholder="e.g. Stop Loss Violation Warn" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 outline-none text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider text-slate-400 block">Trigger Point</label>
                      <select 
                        value={newWorkflow.trigger}
                        onChange={(e) => setNewWorkflow(prev => ({ ...prev, trigger: e.target.value }))}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 outline-none text-slate-800 dark:text-slate-200"
                      >
                        <option value="User Signup">User Signup</option>
                        <option value="Broker Sync">Broker Sync</option>
                        <option value="Manual Edit">Manual Edit</option>
                        <option value="Trade Execution">Trade Execution</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider text-slate-400 block">Conditional Logic Rule</label>
                      <input 
                        type="text" 
                        value={newWorkflow.condition}
                        onChange={(e) => setNewWorkflow(prev => ({ ...prev, condition: e.target.value }))}
                        placeholder="e.g. Risk Score > 90" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 outline-none text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-[9px] uppercase tracking-wider text-slate-400 block">Execute Action</label>
                      <input 
                        type="text" 
                        value={newWorkflow.action}
                        onChange={(e) => setNewWorkflow(prev => ({ ...prev, action: e.target.value }))}
                        placeholder="e.g. Flag user and trigger live chat email" 
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-2 outline-none text-slate-800 dark:text-slate-200"
                      />
                    </div>

                    <button 
                      type="submit"
                      className="w-full py-2.5 bg-[#2962ff] hover:bg-blue-700 text-white rounded-lg text-xs font-black uppercase shadow-sm"
                    >
                      Save & Activate Workflow
                    </button>
                  </form>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: AUDIT LOGS DATABASE
                ==================================================== */}
            {activeSection === 'audit' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                
                {/* Header */}
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-black text-slate-850 dark:text-slate-200 uppercase tracking-widest">
                      Immutable Log & Administrative Audit Trail
                    </h3>
                    <span className="text-[10px] text-slate-400 font-bold block mt-0.5">Immutable record of every single user edit, deletion, suspend action, and login event</span>
                  </div>
                  
                  <span className="text-[10px] font-black text-emerald-600 bg-emerald-500/10 border border-emerald-500/25 px-3 py-1 rounded-xl uppercase flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> Immutable ledger
                  </span>
                </div>

                {/* Audit trail list */}
                <div className="space-y-4 font-semibold text-xs text-slate-650">
                  {mockAuditLogs.map((log) => (
                    <div key={log.id} className="p-4 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 rounded-xl space-y-3 font-semibold text-xs">
                      <div className="flex justify-between items-center text-slate-800 dark:text-slate-200">
                        <span className="font-extrabold text-[#2962ff]">{log.action}</span>
                        <span className="text-slate-400 text-[10px] font-mono">{log.date}</span>
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-slate-600 dark:text-slate-350">
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Operator & Target</span>
                          <p className="font-bold">{log.admin} → {log.target} ({log.ip})</p>
                        </div>
                        <div className="space-y-1">
                          <span className="text-[9px] uppercase tracking-wider text-slate-400 block">Event Detail</span>
                          <p className="font-bold">{log.details}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 pt-2.5 border-t border-slate-250/50 text-[10px] font-mono text-slate-400">
                        <span>BEFORE: {log.before}</span>
                        <span className="text-slate-300">|</span>
                        <span>AFTER: {log.after}</span>
                      </div>
                    </div>
                  ))}
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: SYSTEM CONFIGURATIONS / DEV TOOLS
                ==================================================== */}
            {activeSection === 'settings' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Dev Tools configurations */}
                <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                    Developer Debug Console
                  </span>

                  <div className="space-y-3 font-semibold text-xs">
                    {[
                      { label: 'Flush Database Cache', desc: 'Evict Redis schema cache maps', action: 'Evict All' },
                      { label: 'Search Index Rebuild', desc: 'Sync database records to local elastic node', action: 'Sync Index' },
                      { label: 'Broker API Test sandbox', desc: 'Verify health of Zerodha/Kite webhook endpoints', action: 'Ping Webhooks' },
                      { label: 'Clear Error Log stack', desc: 'Purge server error dump memory tables', action: 'Purge Logs' }
                    ].map((tool, idx) => (
                      <div key={idx} className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800/60 pb-3 text-slate-650 dark:text-slate-300">
                        <div>
                          <span className="text-slate-800 dark:text-slate-100 block font-bold">{tool.label}</span>
                          <span className="text-[9px] text-slate-400 font-medium block">{tool.desc}</span>
                        </div>
                        <button 
                          onClick={() => {
                            alert(`Triggering developer command: ${tool.action}`);
                            triggerToast(`${tool.label} completed`);
                          }}
                          className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[10px] font-black uppercase rounded text-slate-750 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                        >
                          {tool.action}
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* CDN & Webhook details */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block border-b border-slate-100 dark:border-slate-800 pb-2">
                    External Integrations config
                  </span>

                  <div className="space-y-4 text-xs font-semibold">
                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block mb-1">Zerodha API secrets</span>
                      <div className="flex gap-2">
                        <input type="password" value="************************" disabled className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded p-1.5 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none flex-1" />
                        <button className="px-3 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-[10px] font-black uppercase rounded text-slate-700 dark:text-slate-250 border border-slate-250">Edit</button>
                      </div>
                    </div>

                    <div>
                      <span className="text-[9px] text-slate-400 uppercase block mb-1">Dunning Settings</span>
                      <p className="text-slate-650 dark:text-slate-400 text-[10px] leading-relaxed">
                        Automatic billing retry attempts are set to 3 retry steps before triggering subscription suspension.
                      </p>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: AI CENTER
                ==================================================== */}
            {activeSection === 'ai-center' && (
              <div className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-xl p-5 shadow-sm space-y-4 min-h-[400px] flex flex-col justify-between">
                
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                  <div>
                    <h3 className="text-sm font-black text-slate-850 dark:text-slate-200 uppercase tracking-widest">
                      ZellaOS AI Intelligence Center
                    </h3>
                    <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Operate database, query logs, detect fraud, and generate revenue summaries using natural language</p>
                  </div>
                  <span className="text-[10px] font-black text-indigo-650 dark:text-indigo-400 bg-indigo-500/10 border border-indigo-500/25 px-3 py-1 rounded-xl uppercase">
                    AI Operator Engine active
                  </span>
                </div>

                {/* AI Chat History */}
                <div className="flex-1 overflow-y-auto space-y-3.5 my-4 pr-2 max-h-[300px]">
                  {aiHistory.map((m, idx) => {
                    const isAI = m.sender === 'ai';
                    return (
                      <div key={idx} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                        <div className={`p-3.5 rounded-xl max-w-lg text-xs leading-relaxed font-bold ${
                          isAI 
                            ? 'bg-indigo-500/10 dark:bg-indigo-500/5 text-indigo-800 dark:text-indigo-300 border border-indigo-500/20' 
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-750 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                        }`}>
                          <p>{m.text}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* AI Input */}
                <div className="flex gap-2">
                  <input 
                    type="text" 
                    value={aiInput}
                    onChange={(e) => setAiInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSendAIChat()}
                    placeholder="Ask AI operator: e.g. 'Show risk score metrics', 'Detect fraud anomalies', 'Summarize ticket t_5801'" 
                    className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2.5 text-xs font-bold text-slate-800 dark:text-slate-250 outline-none"
                  />
                  <button 
                    onClick={handleSendAIChat}
                    className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-black uppercase shadow-sm"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>

              </div>
            )}

          </main>
        </div>

      </div>

      {/* ==========================================
          3. AUDIT MISMATCH CORRECTION OVERLAY SHEET
          ========================================== */}
      {correctingRec && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in text-slate-800">
          <div className="bg-white border border-slate-200/80 rounded-2xl p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex justify-between items-start border-b pb-3">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block">Manual reconciliation audit</span>
                <h4 className="font-extrabold text-sm mt-0.5">Resolve P&L discrepancy: {correctingRec.symbol}</h4>
              </div>
              <button onClick={() => setCorrectingRec(null)} className="text-slate-400 hover:text-slate-800 p-1 rounded hover:bg-slate-50">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-4 text-xs font-semibold text-slate-650">
              <div className="flex justify-between border-b pb-2">
                <span>Broker P&L Value (Source)</span>
                <span className="text-slate-800 font-extrabold">₹{correctingRec.brokerPnL.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-b pb-2">
                <span>ZellaOS P&L Value (Current)</span>
                <span className="text-slate-800 font-extrabold">₹{correctingRec.zellaPnL.toLocaleString('en-IN')}</span>
              </div>

              <div className="space-y-1">
                <label className="text-[9px] uppercase tracking-wider text-slate-400 block">Enter Corrected P&L Amount</label>
                <input 
                  type="number" 
                  value={correctedValue}
                  onChange={(e) => setCorrectedValue(parseFloat(e.target.value))}
                  className="w-full bg-slate-50 border border-slate-200 rounded p-2 text-xs font-extrabold text-slate-800 outline-none"
                />
              </div>

              <div className="p-3 bg-blue-50 border border-blue-150 rounded-xl text-blue-800 flex gap-2">
                <Info className="w-4 h-4 flex-shrink-0 mt-0.5 text-blue-600" />
                <p className="text-[10px] font-bold leading-relaxed">
                  Resolving this difference will update the user PnL records and recalculate their monthly analytics snapshots. The action will be logged in the immutable audit ledger.
                </p>
              </div>
            </div>

            <button 
              onClick={handleResolveRec}
              className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-black uppercase shadow-sm"
            >
              Resolve Difference & Recalculate P&L
            </button>
          </div>
        </div>
      )}

      {/* ==========================================
          4. GLOBAL SEARCH COMMAND PALETTE (CTRL+K)
          ========================================== */}
      <AnimatePresence>
        {commandPaletteOpen && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-24 z-50 text-slate-800 dark:text-slate-200">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800/80 rounded-2xl w-full max-w-xl shadow-2xl overflow-hidden outline-none"
            >
              {/* Input */}
              <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-150 dark:border-slate-800">
                <Search className="w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  value={commandSearch}
                  onChange={(e) => setCommandSearch(e.target.value)}
                  placeholder="Type a command or search settings, users..." 
                  className="flex-1 bg-transparent text-xs font-bold text-slate-800 dark:text-slate-100 outline-none"
                  autoFocus
                />
                <button 
                  onClick={() => setCommandPaletteOpen(false)}
                  className="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 hover:bg-slate-150 dark:hover:bg-slate-850 rounded"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Suggestions */}
              <div className="p-3 max-h-72 overflow-y-auto space-y-2">
                {filteredGlobalCommands.map((c, idx) => (
                  <div 
                    key={idx}
                    onClick={c.action}
                    className="flex justify-between items-center px-3 py-2 hover:bg-slate-100 dark:hover:bg-slate-800/60 rounded-xl cursor-pointer font-bold text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <Terminal className="w-3.5 h-3.5 text-slate-400" />
                      <span>{c.label}</span>
                    </div>
                    <span className="text-[9px] text-[#2962ff] uppercase tracking-wider font-extrabold bg-blue-500/10 px-2 py-0.5 rounded">
                      {c.category}
                    </span>
                  </div>
                ))}

                {filteredGlobalCommands.length === 0 && (
                  <div className="py-6 text-center text-slate-400 text-xs font-semibold">
                    No matching commands or actions.
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating AI operator triggers in corner */}
      <AnimatePresence>
        {aiChatOpen && (
          <div className="fixed bottom-20 right-6 z-50 text-slate-800 dark:text-slate-100">
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 20 }}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl rounded-2xl w-80 h-96 flex flex-col justify-between overflow-hidden"
            >
              {/* Header */}
              <div className="px-4 py-3 bg-[#2962ff] text-white flex justify-between items-center">
                <span className="text-xs font-black uppercase tracking-wider flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" /> AI Operator Chat
                </span>
                <button onClick={() => setAiChatOpen(false)} className="text-white hover:bg-white/10 p-1 rounded">
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* History */}
              <div className="flex-1 overflow-y-auto p-4 space-y-2 max-h-72">
                {aiHistory.map((m, idx) => {
                  const isAI = m.sender === 'ai';
                  return (
                    <div key={idx} className={`flex ${isAI ? 'justify-start' : 'justify-end'}`}>
                      <div className={`p-2 rounded-lg max-w-[85%] text-[10px] font-bold ${
                        isAI ? 'bg-indigo-500/10 dark:bg-indigo-500/5 text-indigo-700 dark:text-indigo-300 border border-indigo-500/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-850 dark:text-slate-100 border border-slate-200 dark:border-slate-700'
                      }`}>
                        <p>{m.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Chat input */}
              <div className="p-3 border-t border-slate-100 dark:border-slate-800 flex gap-1.5 bg-slate-50 dark:bg-slate-900">
                <input 
                  type="text" 
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendAIChat()}
                  placeholder="Ask AI operator..." 
                  className="flex-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-2.5 py-1.5 text-[10px] font-bold text-slate-800 dark:text-slate-100 outline-none"
                />
                <button 
                  onClick={handleSendAIChat}
                  className="p-1.5 bg-[#2962ff] hover:bg-blue-700 text-white rounded text-[10px] font-black uppercase"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Floating System alerts toast */}
      <div className="fixed bottom-6 right-6 z-50 pointer-events-none">
        <div id="system-admin-toast" className="hidden bg-slate-900 border border-slate-800 text-white text-[10px] font-black uppercase tracking-widest px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2">
          <Terminal className="w-4 h-4 text-blue-400" />
          <span id="system-admin-toast-text">System Action Logged</span>
        </div>
      </div>

    </div>
  );
}

// Global Toast helper
function triggerToast(message: string) {
  const toast = document.getElementById('system-admin-toast');
  const textObj = document.getElementById('system-admin-toast-text');
  if (toast && textObj) {
    textObj.textContent = message;
    toast.classList.remove('hidden');
    setTimeout(() => toast.classList.add('hidden'), 2500);
  }
}
