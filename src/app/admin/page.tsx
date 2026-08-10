'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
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
  Info,
  Loader2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip } from 'recharts';
import { io, Socket } from 'socket.io-client';

export default function AdminPortal() {
  const router = useRouter();
  const [darkMode, setDarkMode] = useState(true);
  const [activeSection, setActiveSection] = useState<'dashboard' | 'billing' | 'users_directory' | 'staff_rbac' | 'support' | 'issues' | 'app_monitoring' | 'brokers' | 'imports' | 'payments' | 'coupons' | 'audit' | 'settings'>('dashboard');

  // Auth States
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [isAdminChecking, setIsAdminChecking] = useState(true);
  const [forceChangePassword, setForceChangePassword] = useState(false);
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  
  // Force change password fields
  const [newPass, setNewPass] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [authError, setAuthError] = useState('');
  const [authSuccess, setAuthSuccess] = useState('');

  // Dedicated Admin Login states
  const [localAdminId, setLocalAdminId] = useState('');
  const [localAdminPassword, setLocalAdminPassword] = useState('');
  const [localAdminError, setLocalAdminError] = useState('');
  const [isSubmittingAdminAuth, setIsSubmittingAdminAuth] = useState(false);

  // CRM Ticket states
  const [tickets, setTickets] = useState<any[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState<any | null>(null);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [replyMessage, setReplyMessage] = useState('');
  const [agentTyping, setAgentTyping] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Subscribers states
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [subscribersLoading, setSubscribersLoading] = useState(false);
  const [editingSub, setEditingSub] = useState<any | null>(null);
  const [editPlanId, setEditPlanId] = useState('pro');
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [subSearchText, setSubSearchText] = useState('');

  const filteredSubscriptions = useMemo<any[]>(() => {
    return subscriptions.filter(sub => {
      const q = subSearchText.toLowerCase();
      return (
        (sub.userEmail?.toLowerCase() || '').includes(q) ||
        (sub.userId?.toLowerCase() || '').includes(q)
      );
    });
  }, [subscriptions, subSearchText]);

  // Coupons CRUD states
  const [coupons, setCoupons] = useState<any[]>([]);
  const [couponsLoading, setCouponsLoading] = useState(false);
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponPercentage, setNewCouponPercentage] = useState(30);
  const [newCouponFlat, setNewCouponFlat] = useState(0);
  const [newCouponLimit, setNewCouponLimit] = useState(100);

  // Users Directory state
  const [users, setUsers] = useState<any[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearchText, setUserSearchText] = useState('');
  const [editingUser, setEditingUser] = useState<any | null>(null);
  const [editUserRole, setEditUserRole] = useState('USER');
  const [editUserKyc, setEditUserKyc] = useState('PENDING');
  const [editUserStatus, setEditUserStatus] = useState('ACTIVE');

  // Security Audit state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  // DB Diagnostics
  const [dbDiagnostic, setDbDiagnostic] = useState<any | null>(null);

  // Staff & RBAC matrices
  const [staff] = useState([
    { id: '1', name: 'Alok Gupta', email: 'alok@zellaos.com', dept: 'Engineering', role: 'Staff Engineer', status: 'ACTIVE' },
    { id: '2', name: 'Rahul Sharma', email: 'rahul@zellaos.com', dept: 'Compliance', role: 'KYC Analyst', status: 'ACTIVE' },
    { id: '3', name: 'Zella Support', email: 'support@zellaos.com', dept: 'Operations', role: 'Support Agent', status: 'ACTIVE' }
  ]);
  const [permissionsMatrix, setPermissionsMatrix] = useState<any>({
    'Super Admin': {
      'users.view': true, 'users.edit': true, 'users.suspend': true, 'users.delete': true,
      'trading.view': true, 'trading.edit': true, 'brokers.view': true, 'brokers.manage': true,
      'payments.view': true, 'payments.refund': true, 'support.view': true, 'support.assign': true,
      'bugs.view': true, 'bugs.resolve': true, 'security.view': true, 'audit.view': true, 'system.settings': true
    },
    'KYC Compliance': {
      'users.view': true, 'users.edit': true, 'users.suspend': true, 'users.delete': false,
      'trading.view': false, 'trading.edit': false, 'brokers.view': true, 'brokers.manage': false,
      'payments.view': false, 'payments.refund': false, 'support.view': true, 'support.assign': false,
      'bugs.view': false, 'bugs.resolve': false, 'security.view': false, 'audit.view': true, 'system.settings': false
    },
    'Support Desk': {
      'users.view': true, 'users.edit': false, 'users.suspend': false, 'users.delete': false,
      'trading.view': true, 'trading.edit': false, 'brokers.view': true, 'brokers.manage': false,
      'payments.view': false, 'payments.refund': false, 'support.view': true, 'support.assign': true,
      'bugs.view': true, 'bugs.resolve': false, 'security.view': false, 'audit.view': false, 'system.settings': false
    }
  });
  const [showAddRoleModal, setShowAddRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');

  // Support tracer path
  const [activeTraceStep, setActiveTraceStep] = useState<'ticket' | 'user' | 'imports' | 'error'>('ticket');

  // Jira Kanban board
  const [jiraIssues, setJiraIssues] = useState([
    { id: 'ZOS-102', title: 'Zerodha session expiry webhook failing under concurrent requests', status: 'Triaged', severity: 'CRITICAL', platform: 'Backend Node SDK', dev: 'Rahul Sharma', link: 'https://github.com/inamannkk-code/ZellaOS/issues/102', type: 'Bug' },
    { id: 'ZOS-94', title: 'Excel ledger sheet parser skips rows with empty execution time', status: 'Confirmed', severity: 'HIGH', platform: 'CSV Normalizer API', dev: 'Alok Gupta', link: 'https://github.com/inamannkk-code/ZellaOS/issues/94', type: 'Bug' },
    { id: 'ZOS-110', title: 'Stripe subscription signature mismatch on sandbox gateway', status: 'In Development', severity: 'MEDIUM', platform: 'Webhooks Handler', dev: 'Alok Gupta', link: 'https://github.com/inamannkk-code/ZellaOS/issues/110', type: 'Bug' }
  ]);
  const [editingIssue, setEditingIssue] = useState<any | null>(null);

  // App Stack Performance telemetry
  const [appLogsTab, setAppLogsTab] = useState<'frontend' | 'backend' | 'api' | 'workers'>('backend');
  const [crashLogs] = useState([
    { time: '12:20:41 PM', event: 'Error: Connection handshake timeout with broker.zerodha.com:443', file: 'src/lib/broker/zerodha.ts:142', count: 12, platform: 'Chrome WebApp Client' },
    { time: '12:15:02 PM', event: 'Database error: insert or update on table "audit_logs" violates foreign key constraint "audit_logs_user_id_fkey"', file: 'src/lib/db.ts:89', count: 3, platform: 'Vercel Serverless Function' }
  ]);

  // Stripe & Razorpay Webhooks
  const [paymentWebhooks] = useState([
    { id: 'wh_1', provider: 'Stripe Pay', time: '11:15 AM', event: 'customer.subscription.created', amount: '₹2,999.00', status: 'Processed', payload: { id: "evt_3N8c8XKD4y8uNl8l2O5v1V8a", object: "event", api_version: "2022-11-15", data: { object: { id: "sub_1N8c8XKD4y8uNl8lG2Fv4m1B", customer: "cus_Nz3oJ7L9sN9j8a", plan: { id: "price_premium_monthly", active: true, amount: 299900, currency: "inr" } } } } },
    { id: 'wh_2', provider: 'Stripe Pay', time: '11:18 AM', event: 'invoice.payment_succeeded', amount: '₹2,999.00', status: 'Processed', payload: { id: "evt_3N8c9XKD4y8uNl8l2O5v2V8b", object: "event", api_version: "2022-11-15", data: { object: { id: "in_1N8c9XKD4y8uNl8lG2Fv5m1C", customer: "cus_Nz3oJ7L9sN9j8a", subscription: "sub_1N8c8XKD4y8uNl8lG2Fv4m1B", amount_paid: 299900 } } } }
  ]);
  const [selectedWebhook, setSelectedWebhook] = useState<any | null>(null);

  // Keyboard Shortcuts Listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setEditingSub(null);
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

  // Fetch diagnostics
  const fetchDbDiagnostic = async () => {
    try {
      const res = await fetch('/api/diagnose');
      const data = await res.json();
      setDbDiagnostic(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Verify Admin Session on load
  const verifySession = async () => {
    setIsAdminChecking(true);
    try {
      const res = await fetch('/api/admin/auth');
      const data = await res.json();
      if (data.success) {
        setIsAdminLoggedIn(true);
        setCurrentUserEmail(data.user.email);
        setForceChangePassword(false);
        fetchDbDiagnostic();
      } else {
        setIsAdminLoggedIn(false);
      }
    } catch (err) {
      setIsAdminLoggedIn(false);
    } finally {
      setIsAdminChecking(false);
    }
  };

  useEffect(() => {
    verifySession();
  }, [router]);

  const handleAdminAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalAdminError('');
    setIsSubmittingAdminAuth(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminId: localAdminId, adminPassword: localAdminPassword })
      });
      const data = await res.json();
      if (data.success) {
        setIsAdminLoggedIn(true);
        setCurrentUserEmail('admin@zellaos.portal');
        verifySession();
      } else {
        setLocalAdminError(data.error || 'Authentication failed. Please verify credentials.');
      }
    } catch (err) {
      setLocalAdminError('Network error. Failed to reach auth gateway.');
    } finally {
      setIsSubmittingAdminAuth(false);
    }
  };

  // Load section-specific data
  useEffect(() => {
    if (!isAdminLoggedIn || forceChangePassword) return;

    if (activeSection === 'support') {
      loadTickets();
    } else if (activeSection === 'billing') {
      loadSubscriptions();
    } else if (activeSection === 'users_directory') {
      loadUsers();
    } else if (activeSection === 'coupons') {
      loadCoupons();
    } else if (activeSection === 'audit') {
      loadAuditLogs();
    }
  }, [activeSection, isAdminLoggedIn, forceChangePassword]);

  // CRM: Load tickets
  const loadTickets = async () => {
    setTicketsLoading(true);
    try {
      const res = await fetch('/api/support/tickets');
      const data = await res.json();
      if (data.success) {
        setTickets(data.tickets);
        if (data.tickets.length > 0 && !selectedTicket) {
          setSelectedTicket(data.tickets[0]);
        }
      }
    } catch (e) {
      console.error('Failed to load support tickets', e);
    } finally {
      setTicketsLoading(false);
    }
  };

  // Connect socket for CRM chat
  useEffect(() => {
    if (!selectedTicket || !isAdminLoggedIn) return;

    const socketUrl = typeof window !== 'undefined' ? `${window.location.protocol}//${window.location.hostname}:3001` : 'http://localhost:3001';
    const socket = io(socketUrl);
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_room', selectedTicket.id);
      socket.emit('agent_assigned', { ticketId: selectedTicket.id, agentName: 'System Admin' });
    });

    socket.on('chat_message', (msg: any) => {
      setChatMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setAgentTyping(false);
    });

    socket.on('typing_state', (data: { senderName: string; isTyping: boolean }) => {
      if (data.senderName !== 'System Admin') {
        setAgentTyping(data.isTyping);
      }
    });

    // Fetch history
    fetch(`/api/support/chat/history?ticketId=${selectedTicket.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setChatMessages(data.messages);
        }
      });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [selectedTicket, isAdminLoggedIn]);

  // CRM: Send Support Reply (for form actions)
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyMessage.trim() || !selectedTicket) return;
    const messageText = replyMessage;
    setReplyMessage('');

    try {
      const res = await fetch('/api/support/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          messageText,
          senderType: 'AGENT',
          senderName: 'System Admin'
        })
      });
      const data = await res.json();
      if (data.success) {
        setChatMessages(prev => {
          if (prev.some(m => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  // CRM: Send Support Reply (for macro resets)
  const handleSendSupportMessage = async () => {
    if (!chatInput.trim() || !selectedTicket) return;
    const messageText = chatInput;
    setChatInput('');

    try {
      const res = await fetch('/api/support/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          messageText,
          senderType: 'AGENT',
          senderName: 'System Admin'
        })
      });
      const data = await res.json();
      if (data.success) {
        setChatMessages(prev => {
          if (prev.some(m => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Subscribers: Load subscriptions
  const loadSubscriptions = async () => {
    setSubscribersLoading(true);
    try {
      const res = await fetch('/api/admin/subscriptions');
      const data = await res.json();
      if (data.success) {
        setSubscriptions(data.subscriptions);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setSubscribersLoading(false);
    }
  };

  // Subscribers: Save modifications
  const handleSaveSubscription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSub) return;

    try {
      const res = await fetch('/api/admin/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subscriptionId: editingSub.id,
          planId: editPlanId,
          status: editStatus
        })
      });
      const data = await res.json();
      if (data.success) {
        setEditingSub(null);
        loadSubscriptions();
      } else {
        alert(data.error || 'Failed to update subscription');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Users Directory: Load Users
  const loadUsers = async () => {
    setUsersLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (data.success) {
        setUsers(data.users);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setUsersLoading(false);
    }
  };

  // Users Directory: Save Modifications
  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: editingUser.id,
          role: editUserRole,
          kyc: editUserKyc,
          status: editUserStatus
        })
      });
      const data = await res.json();
      if (data.success) {
        setEditingUser(null);
        loadUsers();
        alert('User details updated successfully!');
      } else {
        alert(data.error || 'Failed to update user details');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Coupons: Load Coupons
  const loadCoupons = async () => {
    setCouponsLoading(true);
    try {
      const res = await fetch('/api/admin/coupons');
      const data = await res.json();
      if (data.success) {
        setCoupons(data.coupons);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setCouponsLoading(false);
    }
  };

  // Coupons: Create Coupon
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim()) return;

    try {
      const res = await fetch('/api/admin/coupons', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: newCouponCode.trim().toUpperCase(),
          percentage: newCouponPercentage,
          flat: newCouponFlat,
          usageLimit: newCouponLimit,
          firstTimeOnly: false
        })
      });
      const data = await res.json();
      if (data.success) {
        setNewCouponCode('');
        loadCoupons();
      } else {
        alert(data.error || 'Failed to create coupon code');
      }
    } catch (e) {
      console.error(e);
    }
  };

  // Audit Logs: Load Logs
  const loadAuditLogs = async () => {
    setAuditLoading(true);
    try {
      const res = await fetch('/api/admin/audit');
      const data = await res.json();
      if (data.success) {
        setAuditLogs(data.logs);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setAuditLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    setIsAdminLoggedIn(false);
    verifySession();
  };

  if (isAdminChecking) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#07090c] text-slate-100 text-xs font-semibold p-4 select-none">
        <div className="max-w-xs text-center space-y-4">
          <div className="w-10 h-10 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold mx-auto shadow-lg shadow-blue-500/25 animate-pulse">
            Z
          </div>
          <p className="text-slate-400">Verifying secure admin session...</p>
        </div>
      </div>
    );
  }

  // Dedicated Admin Login screen if not authenticated
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 text-slate-800 p-4 select-none">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-7 shadow-xl space-y-6 text-left">
          
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold shadow-md">
              Z
            </div>
            <div>
              <h1 className="text-sm font-bold text-slate-800 tracking-tight">ZellaOS Admin Login</h1>
              <span className="text-[9px] font-black tracking-widest text-blue-600 uppercase block">
                Security Gateway
              </span>
            </div>
          </div>

          {localAdminError && (
            <div className="p-3 bg-rose-50 border border-rose-100 text-rose-700 rounded-xl text-xs font-medium">
              {localAdminError}
            </div>
          )}

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4 font-bold">
            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Admin Portal ID</label>
              <input
                type="text"
                required
                placeholder="Enter admin ID"
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 outline-none transition-all font-medium"
                value={localAdminId}
                onChange={(e) => setLocalAdminId(e.target.value)}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-[10px] font-bold text-slate-500 uppercase">Security Password</label>
              <input
                type="password"
                required
                placeholder="Enter security password"
                className="w-full bg-slate-50 border border-slate-200 focus:border-blue-600 focus:bg-white rounded-xl px-3.5 py-2.5 text-xs text-slate-900 outline-none transition-all font-medium"
                value={localAdminPassword}
                onChange={(e) => setLocalAdminPassword(e.target.value)}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmittingAdminAuth}
              className="w-full py-3 bg-[#2962ff] hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isSubmittingAdminAuth ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Lock className="w-3.5 h-3.5" />}
              Authorize Session
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans ${darkMode ? 'bg-[#07090c] text-slate-100' : 'bg-slate-55 text-slate-800'}`}>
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

            {/* Sidebar Menu Items */}
            <nav className="space-y-1">
              {[
                { id: 'dashboard', label: 'Admin Dashboard', icon: Layout },
                { id: 'billing', label: 'Subscribers & Billing', icon: DollarSign },
                { id: 'users_directory', label: 'User Directory & KYC', icon: UserCheck },
                { id: 'staff_rbac', label: 'Staff & RBAC Matrix', icon: Key },
                { id: 'support', label: 'Live SLA Support', icon: MessageSquare },
                { id: 'issues', label: 'Jira Bug Tracker', icon: ShieldAlert },
                { id: 'app_monitoring', label: 'System Telemetry', icon: Cpu },
                { id: 'brokers', label: 'Broker Connections', icon: Wifi },
                { id: 'imports', label: 'Trade Import Queue', icon: FileSpreadsheet },
                { id: 'payments', label: 'Stripe Webhooks', icon: Activity },
                { id: 'coupons', label: 'Promo Coupons', icon: DollarSign },
                { id: 'audit', label: 'Security Audit Logs', icon: History },
                { id: 'user_dashboard', label: 'Return to Dashboard', icon: ArrowLeft }
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'user_dashboard') {
                        router.push('/dashboard');
                      } else {
                        setActiveSection(item.id as any);
                      }
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold transition-all relative cursor-pointer ${
                      isActive 
                        ? 'bg-[#2962ff] text-white shadow-md' 
                        : 'text-slate-400 hover:text-slate-705 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon className="w-3.5 h-3.5" />
                      <span>{item.label}</span>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Sidebar Footer */}
          <div className="space-y-4 pt-4 border-t border-slate-200/20 text-xs font-semibold">
            <div className="space-y-2 text-[10px]">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Database Pool</span>
                <span className="text-emerald-500 font-extrabold flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" /> Connected
                </span>
              </div>
            </div>

            {/* Profile badge */}
            <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-3 rounded-xl border border-slate-200 dark:border-slate-800/50">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full bg-[#2962ff] flex items-center justify-center text-white font-extrabold text-[10px]">
                  AD
                </div>
                <div>
                  <div className="font-extrabold text-slate-800 dark:text-slate-200 truncate max-w-[100px]">Admin</div>
                  <div className="text-[8px] text-slate-400 font-black uppercase">Operator</div>
                </div>
              </div>
              <button onClick={() => setDarkMode(!darkMode)} className="text-slate-400 hover:text-slate-800 dark:hover:text-white p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700">
                {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              </button>
            </div>

            <button 
              onClick={handleLogout}
              className="w-full py-2 bg-rose-950/20 hover:bg-rose-900/30 text-rose-500 rounded-xl text-center text-xs font-black uppercase border border-rose-500/20 cursor-pointer animate-pulse"
            >
              Sign Out
            </button>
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
            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-wider text-slate-450">
              <span>Admin Console</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-slate-800 dark:text-slate-200 uppercase">{activeSection.replace('_', ' ')}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-emerald-500 text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/25">
                System Active
              </span>
            </div>
          </header>

          {/* Main content body */}
          <main className="p-6 flex-1 space-y-6">

            {/* DB Fallback Alert Banner */}
            {dbDiagnostic && dbDiagnostic.activeDatabase === 'json_fallback' && (
              <div className="bg-rose-500/10 border border-rose-500/30 text-rose-500 rounded-xl p-4 text-xs font-bold text-left space-y-1 mb-6 animate-pulse">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-rose-500 shrink-0" />
                  <span className="font-black uppercase tracking-wider">Database Write Warning (Vercel)</span>
                </div>
                <p className="text-[11px] font-semibold leading-relaxed">
                  Persistent database connection (PostgreSQL) is not configured in your settings. Please link a PostgreSQL database via the Vercel dashboard to save data permanently.
                </p>
                <div className="text-[9px] font-mono text-rose-400 mt-2">
                  Active Fallback: JSON memory database | Status: {dbDiagnostic.postgres?.status}
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: DASHBOARD (OVERVIEW)
                ==================================================== */}
            {activeSection === 'dashboard' && (
              <div className="space-y-6">
                
                {/* Dynamic Stats Grid */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-left">
                  {[
                    { label: 'Total Registered Users', val: '4,892', sub: '28% increase this month', color: 'text-blue-500' },
                    { label: 'Active Users Today', val: '2,431', sub: 'Last sync: 2 min ago', color: 'text-indigo-500' },
                    { label: 'New Users Today', val: '142', sub: 'From organic marketing', color: 'text-emerald-500' },
                    { label: 'Active Subscriptions', val: '1,842', sub: 'Recurring monthly billing', color: 'text-blue-500' },
                    { label: 'Trial Subscribers', val: '382', sub: 'Expires within 7 days', color: 'text-amber-500' },
                    { label: 'Suspended Accounts', val: '12', sub: 'Violated platform policies', color: 'text-rose-500' },
                    { label: 'Active Broker Syncs', val: '2,841', sub: 'Zerodha, Groww, Upstox', color: 'text-emerald-500' },
                    { label: 'Total Trades Syncing', val: '14,242', sub: 'Daily trade processing engine', color: 'text-blue-500' }
                  ].map((stat, idx) => (
                    <div key={idx} className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                      <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">{stat.label}</span>
                      <h3 className={`text-2xl font-black mt-2 leading-none ${stat.color}`}>{stat.val}</h3>
                      <span className="text-[9px] text-slate-400 font-bold block mt-2">{stat.sub}</span>
                    </div>
                  ))}
                </div>

                {/* Service Operational Health Deck */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Operational Service Health Grid</h3>
                    <p className="text-[10px] text-slate-400 font-bold mt-0.5">Live status checks of underlying infrastructure components.</p>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { name: 'API Server (Port 3001)', status: 'Operational', details: '18ms response', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'Postgres DB Server', status: dbDiagnostic?.postgres?.status === 'connected' ? 'Operational' : 'Failed', details: dbDiagnostic?.activeDatabase || 'unknown', color: dbDiagnostic?.postgres?.status === 'connected' ? 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' : 'text-rose-500 bg-rose-500/10 border-rose-500/20' },
                      { name: 'Redis Cache Memory', status: 'Operational', details: '0.2ms ping', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'Queue Workers (BullMQ)', status: 'Operational', details: 'Active workers: 4', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'SMTP Email Delivery', status: 'Operational', details: 'itcraact.com mail server', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'Stripe webhook gateway', status: 'Operational', details: 'Active listeners', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'Mobile App API', status: 'Active', details: 'SDK integration v2.1', color: 'text-emerald-500 bg-emerald-500/10 border-emerald-500/20' },
                      { name: 'Admin Portal', status: 'Secured', details: 'RBAC active', color: 'text-blue-500 bg-blue-500/10 border-blue-500/20' }
                    ].map((srv, idx) => (
                      <div key={idx} className="p-3.5 bg-slate-50 dark:bg-slate-805/30 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5 text-xs font-bold">
                        <span className="text-slate-400 block text-[9.5px] uppercase">{srv.name}</span>
                        <div className="flex justify-between items-center mt-1">
                          <span className={`px-2 py-0.5 rounded text-[8.5px] font-black uppercase border ${srv.color}`}>
                            {srv.status}
                          </span>
                          <span className="text-[9px] text-slate-500 font-semibold">{srv.details}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Real-time Activity Feed */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Real-time Activity Stream</h3>
                      <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Real-time audit log of system triggers, customer sync tasks, and payments.</p>
                    </div>
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                  </div>

                  <div className="space-y-3.5">
                    {[
                      { action: 'User Naman logged in', time: '1m ago', desc: 'Secure session token generated via admin IP', category: 'Auth' },
                      { action: 'Zerodha account connected', time: '5m ago', desc: 'Auth handshake success for user: default_user', category: 'Brokers' },
                      { action: '2,431 trades imported', time: '12m ago', desc: 'Excel spreadsheet parsed & normalized', category: 'Imports' },
                      { action: 'Payment successful', time: '35m ago', desc: 'Stripe transaction ref: ch_3N8c8XKD4y8uNl8l', category: 'Payments' },
                      { action: 'Support ticket created', time: '1h ago', desc: 'SLA target assigned to compliance desk', category: 'Support' }
                    ].map((act, idx) => (
                      <div key={idx} className="flex justify-between items-center text-xs border-b border-slate-100 dark:border-slate-800/60 pb-2.5 font-bold last:border-b-0">
                        <div className="space-y-1">
                          <span className="text-slate-800 dark:text-slate-105 font-extrabold">{act.action}</span>
                          <span className="text-[10px] text-slate-400 font-semibold block">{act.desc}</span>
                        </div>
                        <div className="text-right">
                          <span className="text-[8px] font-black uppercase bg-[#2962ff]/10 text-[#2962ff] px-2 py-0.5 rounded border border-[#2962ff]/20">
                            {act.category}
                          </span>
                          <span className="text-[9px] text-slate-505 font-semibold block mt-1.5">{act.time}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: SUBSCRIBERS & BILLING
                ==================================================== */}
            {activeSection === 'billing' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 font-bold">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Subscriber Database Console</h3>
                    <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Audit user subscription levels, change active billing plan, or modify validity periods.</p>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-72">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search by Email or User ID..."
                        value={subSearchText}
                        onChange={(e) => setSubSearchText(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-600 font-semibold"
                      />
                    </div>
                    {subSearchText && (
                      <button 
                        onClick={() => setSubSearchText('')}
                        className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold flex-shrink-0"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {subscribersLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-semibold">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                          <th className="py-2.5">User ID</th>
                          <th>User Email</th>
                          <th>Plan Name</th>
                          <th>Status</th>
                          <th>Period Start</th>
                          <th>Period End</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-200">
                        {filteredSubscriptions.map((sub: any) => (
                          <tr key={sub.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-all">
                            <td className="py-3 font-mono text-[10px] text-slate-500">{sub.userId}</td>
                            <td>{sub.userEmail}</td>
                            <td>
                              <span className="text-[#2962ff] uppercase text-[10px] font-black">{sub.planName}</span>
                            </td>
                            <td>
                              <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                                sub.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                              }`}>
                                {sub.status}
                              </span>
                            </td>
                            <td className="font-mono text-[10px] text-slate-405">{sub.currentPeriodStart ? new Date(sub.currentPeriodStart).toLocaleDateString() : 'N/A'}</td>
                            <td className="font-mono text-[10px] text-slate-405">{sub.currentPeriodEnd ? new Date(sub.currentPeriodEnd).toLocaleDateString() : 'N/A'}</td>
                            <td className="text-right">
                              <button
                                onClick={() => {
                                  setEditingSub(sub);
                                  setEditPlanId(sub.planId);
                                  setEditStatus(sub.status);
                                }}
                                className="text-[10px] font-black uppercase px-2 py-1 bg-slate-50 dark:bg-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-705 rounded text-slate-650 dark:text-slate-300 transition-colors"
                              >
                                Edit Billing
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Edit Subscriber form modal */}
                {editingSub && (
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50">
                    <form onSubmit={handleSaveSubscription} className="bg-[#0d0f12] text-gray-100 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left font-bold">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-500">Edit Subscriber Level</span>
                        <button type="button" onClick={() => setEditingSub(null)} className="text-gray-400 hover:text-white hover:bg-slate-800 p-1 rounded transition-colors">
                          <X className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Subscription Plan Tier</label>
                        <select 
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editPlanId}
                          onChange={(e) => setEditPlanId(e.target.value)}
                        >
                          <option value="basic">Basic Tier (Free)</option>
                          <option value="pro">Pro tier (Premium Sync)</option>
                          <option value="admin">Admin Portal level</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Gateway Billing Status</label>
                        <select 
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                        >
                          <option value="ACTIVE">ACTIVE (Paid)</option>
                          <option value="TRIAL">TRIALING</option>
                          <option value="EXPIRED">EXPIRED</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
                      >
                        Apply Profile Updates
                      </button>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* ====================================================
                VIEW: USER ACCOUNTS & KYC DIRECTORY
                ==================================================== */}
            {activeSection === 'users_directory' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 font-bold">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">User Directory & KYC Console</h3>
                    <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Approve KYC documents, suspend/ban users, or escalate privileges to administrator.</p>
                  </div>

                  <div className="flex items-center gap-2 w-full md:w-72">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search users by Email or ID..."
                        value={userSearchText}
                        onChange={(e) => setUserSearchText(e.target.value)}
                        className="w-full pl-9 pr-4 py-2 text-xs rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 outline-none focus:border-blue-600 font-semibold"
                      />
                    </div>
                    {userSearchText && (
                      <button 
                        onClick={() => setUserSearchText('')}
                        className="text-xs text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold flex-shrink-0"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {usersLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-semibold">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                          <th className="py-2.5">User ID</th>
                          <th>Username</th>
                          <th>Email</th>
                          <th>Role</th>
                          <th>KYC Status</th>
                          <th>Account Status</th>
                          <th className="text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-200">
                        {users
                          .filter(u => 
                            u.id.toLowerCase().includes(userSearchText.toLowerCase()) || 
                            u.email.toLowerCase().includes(userSearchText.toLowerCase()) || 
                            (u.username && u.username.toLowerCase().includes(userSearchText.toLowerCase()))
                          )
                          .map((u) => (
                            <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-all">
                              <td className="py-3 font-mono text-[10px] text-slate-500">{u.id}</td>
                              <td>{u.username || 'N/A'}</td>
                              <td>{u.email}</td>
                              <td>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                                  u.role === 'ADMIN' ? 'bg-indigo-500/10 text-indigo-500 border-indigo-500/20' : 'bg-slate-500/10 text-slate-500 border-slate-500/20'
                                }`}>
                                  {u.role}
                                </span>
                              </td>
                              <td>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                                  u.kyc === 'APPROVED' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' :
                                  u.kyc === 'PENDING' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                }`}>
                                  {u.kyc}
                                </span>
                              </td>
                              <td>
                                <span className={`px-2 py-0.5 rounded text-[9px] font-black uppercase border ${
                                  u.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                }`}>
                                  {u.status}
                                </span>
                              </td>
                              <td className="text-right">
                                <button
                                  onClick={() => {
                                    setEditingUser(u);
                                    setEditUserRole(u.role);
                                    setEditUserKyc(u.kyc);
                                    setEditUserStatus(u.status);
                                  }}
                                  className="text-[10px] font-black uppercase px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                                >
                                  Manage Access
                                </button>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Edit user details modal */}
                {editingUser && (
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50 animate-fade-in">
                    <form onSubmit={handleSaveUser} className="bg-[#0d0f12] text-gray-200 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left font-bold">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-500">Manage User Access & KYC</span>
                        <button type="button" onClick={() => setEditingUser(null)} className="text-gray-400 hover:text-white"><X className="w-4.5 h-4.5" /></button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">System Role</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editUserRole}
                          onChange={(e) => setEditUserRole(e.target.value)}
                        >
                          <option value="USER">USER</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">KYC Verification Status</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editUserKyc}
                          onChange={(e) => setEditUserKyc(e.target.value)}
                        >
                          <option value="PENDING">PENDING</option>
                          <option value="APPROVED">APPROVED</option>
                          <option value="REJECTED">REJECTED</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Account Lock Status</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editUserStatus}
                          onChange={(e) => setEditUserStatus(e.target.value)}
                        >
                          <option value="ACTIVE">ACTIVE (Normal)</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                          <option value="BANNED">BANNED</option>
                        </select>
                      </div>

                      <div className="bg-[#161a22]/60 p-3 rounded-lg border border-slate-800/80 mt-2 space-y-1.5">
                        <span className="text-[8px] font-bold text-indigo-500 uppercase block tracking-wider">Granular RBAC Protection</span>
                        <span className="text-[9px] text-slate-400 leading-tight block">
                          Sensitive financial details, linked demat broker tokens, and transactions of this user are hidden based on token encryption filters.
                        </span>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
                      >
                        Apply Profile Updates
                      </button>
                    </form>
                  </div>
                )}

              </div>
            )}

            {/* ====================================================
                VIEW: STAFF & RBAC MATRIX
                ==================================================== */}
            {activeSection === 'staff_rbac' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Internal Staff & Role-Based Access Control (RBAC)</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Manage employee access, adjust custom privileges, and configure RBAC authorization matrixes.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: Staff Directory */}
                  <div className="lg:col-span-1 space-y-4">
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Staff Directory</span>
                    <div className="space-y-3">
                      {staff.map((st) => (
                        <div key={st.id} className="p-3 bg-slate-50 dark:bg-slate-800/30 border border-slate-200/60 dark:border-slate-800 rounded-xl space-y-1">
                          <div className="flex justify-between items-center">
                            <span className="text-[11px] font-extrabold text-slate-800 dark:text-slate-200">{st.name}</span>
                            <span className="text-[8px] font-black uppercase text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-0.5 rounded">{st.status}</span>
                          </div>
                          <span className="text-[10px] text-slate-400 font-semibold block">{st.email}</span>
                          <div className="flex justify-between items-center mt-2 pt-1 border-t border-slate-100 dark:border-slate-800/40">
                            <span className="text-[9px] text-slate-400 uppercase font-black">{st.dept}</span>
                            <span className="text-[9px] text-[#2962ff] uppercase font-black">{st.role}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: RBAC Scope Matrix */}
                  <div className="lg:col-span-2 space-y-4 font-bold">
                    <div className="flex justify-between items-center">
                      <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">RBAC Scope Authorization Grid</span>
                      <button
                        onClick={() => setShowAddRoleModal(true)}
                        className="text-[9px] font-black uppercase px-2 py-1 bg-[#2962ff] text-white rounded hover:bg-blue-600 transition-all flex items-center gap-1 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> New Custom Role
                      </button>
                    </div>

                    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                      <table className="w-full text-left text-xs font-semibold">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-400 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                            <th className="py-2.5 pl-3">Permission Scope</th>
                            {Object.keys(permissionsMatrix).map((role) => (
                              <th key={role} className="py-2.5 text-center">{role}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-200">
                          {[
                            { key: 'users.view', label: 'View Customers Directory' },
                            { key: 'users.edit', label: 'Edit Customer Profiles' },
                            { key: 'users.suspend', label: 'Suspend/Ban Users' },
                            { key: 'users.delete', label: 'Hard Delete Customer Accounts' },
                            { key: 'trading.view', label: 'View Live Demat Trades' },
                            { key: 'trading.edit', label: 'Manual Trade Adjustments' },
                            { key: 'brokers.view', label: 'View Integrated Brokers' },
                            { key: 'brokers.manage', label: 'Configure API Sync Settings' },
                            { key: 'payments.view', label: 'View Ledger Webhooks' },
                            { key: 'payments.refund', label: 'Approve Payment Refunds' },
                            { key: 'support.view', label: 'View Customer Support Chats' },
                            { key: 'support.assign', label: 'Re-assign Chat Tickets' },
                            { key: 'bugs.view', label: 'View Internal Linear Issues' },
                            { key: 'bugs.resolve', label: 'Mark Jira Bugs Resolved' },
                            { key: 'security.view', label: 'View Stack Traces & Errors' },
                            { key: 'audit.view', label: 'Read Security Audit Logs' },
                            { key: 'system.settings', label: 'Modify System configurations' }
                          ].map((perm) => (
                            <tr key={perm.key} className="hover:bg-slate-50 dark:hover:bg-slate-800/20">
                              <td className="py-2 pl-3 text-[10px] text-slate-600 dark:text-slate-400 font-bold">{perm.label}</td>
                              {Object.keys(permissionsMatrix).map((role) => {
                                const isAllowed = permissionsMatrix[role][perm.key];
                                return (
                                  <td key={role} className="text-center py-2">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPermissionsMatrix((prev: any) => ({
                                          ...prev,
                                          [role]: {
                                            ...prev[role],
                                            [perm.key]: !isAllowed
                                          }
                                        }));
                                      }}
                                      className={`inline-flex items-center justify-center w-5 h-5 rounded border cursor-pointer ${
                                        isAllowed 
                                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30' 
                                          : 'bg-rose-500/5 text-rose-455 border-rose-500/20'
                                      }`}
                                    >
                                      {isAllowed ? <Check className="w-3 h-3 font-extrabold" /> : <X className="w-2.5 h-2.5" />}
                                    </button>
                                  </td>
                                );
                              })}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Add Role Modal */}
                {showAddRoleModal && (
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50">
                    <div className="bg-[#0d0f12] text-gray-100 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left font-bold">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-505">Create Custom Employee Role</span>
                        <button type="button" onClick={() => setShowAddRoleModal(false)} className="text-gray-400 hover:text-white"><X className="w-4.5 h-4.5" /></button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Role Name</label>
                        <input
                          type="text"
                          required
                          placeholder="e.g. Compliance Officer"
                          className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-semibold"
                          value={newRoleName}
                          onChange={(e) => setNewRoleName(e.target.value)}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!newRoleName.trim()) return;
                          setPermissionsMatrix((prev: any) => ({
                            ...prev,
                            [newRoleName]: {
                              'users.view': true,
                              'users.edit': false,
                              'users.suspend': false,
                              'users.delete': false,
                              'trading.view': false,
                              'trading.edit': false,
                              'brokers.view': false,
                              'brokers.manage': false,
                              'payments.view': false,
                              'payments.refund': false,
                              'support.view': true,
                              'support.assign': false,
                              'bugs.view': true,
                              'bugs.resolve': false,
                              'security.view': false,
                              'audit.view': false,
                              'system.settings': false
                            }
                          }));
                          setNewRoleName('');
                          setShowAddRoleModal(false);
                        }}
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
                      >
                        Create Custom Role
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ====================================================
                VIEW: SUPPORT CENTER & DIAGNOSTIC TRACER
                ==================================================== */}
            {activeSection === 'support' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left font-bold">
                {/* Tickets list */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">SLA Support Queue</h3>
                      <span className="text-[9px] text-slate-400 font-semibold block mt-0.5">Assigned and pending active chat requests</span>
                    </div>
                    <span className="text-[9px] font-black uppercase text-rose-600 bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded animate-pulse">
                      Live SLA
                    </span>
                  </div>

                  {ticketsLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {tickets.map((t) => (
                        <button
                          key={t.id}
                          onClick={() => {
                            setSelectedTicket(t);
                            setActiveTraceStep('ticket');
                          }}
                          className={`w-full p-3 rounded-xl border text-left transition-all font-bold block cursor-pointer ${
                            selectedTicket?.id === t.id
                              ? 'bg-blue-500/5 border-blue-500/40 dark:bg-blue-500/10'
                              : 'bg-slate-50 dark:bg-slate-855 border-slate-200/60 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[9px] font-mono text-slate-400">ID: {t.ticketId}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase border ${
                              t.priority === 'CRITICAL' ? 'bg-rose-500/10 text-rose-500 border-rose-500/25' :
                              t.priority === 'HIGH' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                            }`}>
                              {t.priority}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-800 dark:text-slate-200 block mt-1.5 truncate">{t.subject}</span>
                          <div className="flex justify-between items-center mt-2.5 pt-1.5 border-t border-slate-100 dark:border-slate-800/40 text-[8px] text-slate-400 uppercase">
                            <span>SLA Target: 2h left</span>
                            <span className="font-extrabold text-[#2962ff]">{t.status}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Ticket Chat & Diagnostic Tracer */}
                <div className="lg:col-span-2 premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col h-[550px]">
                  {selectedTicket ? (
                    <>
                      {/* Header switches */}
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 flex-shrink-0">
                        <div>
                          <span className="text-[9px] font-mono text-slate-400 block uppercase font-bold">Ticket: {selectedTicket.ticketId}</span>
                          <span className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-wide">Category: {selectedTicket.category}</span>
                        </div>
                        
                        {/* Tab Switcher */}
                        <div className="flex bg-slate-50 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/60 dark:border-slate-700">
                          <button
                            onClick={() => setActiveTraceStep('ticket')}
                            className={`px-3 py-1 rounded text-[9px] font-black uppercase transition-all cursor-pointer ${
                              activeTraceStep === 'ticket' ? 'bg-white dark:bg-slate-900 text-[#2962ff] shadow-sm' : 'text-slate-400 hover:text-slate-650'
                            }`}
                          >
                            Support Chat
                          </button>
                          <button
                            onClick={() => setActiveTraceStep('user')}
                            className={`px-3 py-1 rounded text-[9px] font-black uppercase transition-all cursor-pointer ${
                              activeTraceStep !== 'ticket' ? 'bg-white dark:bg-slate-900 text-rose-500 shadow-sm' : 'text-slate-400 hover:text-slate-650'
                            }`}
                          >
                            🔍 Broker Tracer Path
                          </button>
                        </div>
                      </div>

                      {/* View 1: Standard Chat thread */}
                      {activeTraceStep === 'ticket' && (
                        <div className="flex-1 flex flex-col min-h-0 pt-4">
                          <div className="flex-1 overflow-y-auto space-y-3 pr-2 scrollbar-thin min-h-0">
                            <div className="p-3 bg-slate-50 dark:bg-slate-800/30 border border-slate-100 dark:border-slate-800 rounded-xl max-w-[85%] text-left">
                              <span className="text-[8px] font-black uppercase text-indigo-505 block mb-0.5">Customer Description</span>
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 font-medium">{selectedTicket.description}</p>
                            </div>

                            {chatMessages.map((msg) => (
                              <div
                                key={msg.id}
                                className={`p-3 rounded-xl max-w-[85%] text-left font-bold ${
                                  msg.senderRole === 'AGENT'
                                    ? 'bg-blue-600 text-white ml-auto'
                                    : 'bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-805'
                                }`}
                              >
                                <span className={`text-[8px] font-black uppercase block mb-0.5 ${
                                  msg.senderRole === 'AGENT' ? 'text-blue-200' : 'text-[#2962ff]'
                                }`}>
                                  {msg.senderName} ({msg.senderRole})
                                </span>
                                <p className="text-[11px] font-medium leading-relaxed">{msg.message}</p>
                              </div>
                            ))}
                          </div>

                          {/* Chat Input */}
                          <form onSubmit={handleSendReply} className="flex gap-2 pt-3 border-t border-slate-100 dark:border-slate-805 flex-shrink-0">
                            <input
                              type="text"
                              required
                              placeholder="Type customer reply message here..."
                              value={replyMessage}
                              onChange={(e) => setReplyMessage(e.target.value)}
                              className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3.5 py-2 text-xs font-semibold outline-none focus:border-blue-600 text-slate-800 dark:text-white"
                            />
                            <button
                              type="submit"
                              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-black uppercase rounded-xl text-[10px] tracking-wider transition-all cursor-pointer"
                            >
                              Send Reply
                            </button>
                          </form>
                        </div>
                      )}

                      {/* View 2: Live Tracer Step Flow */}
                      {activeTraceStep !== 'ticket' && (
                        <div className="flex-1 flex flex-col min-h-0 pt-4 space-y-4">
                          <div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-500 rounded-xl text-[10px]">
                            Live system diagnostic path linked automatically to User ID of this ticket.
                          </div>

                          {/* Diagnostic trace flowchart */}
                          <div className="grid grid-cols-3 gap-2">
                            {[
                              { step: 'user', label: '1. User Profile', active: activeTraceStep === 'user', val: 'inamul (user_default)' },
                              { step: 'imports', label: '2. Import History', active: activeTraceStep === 'imports', val: 'Last import: Failed' },
                              { step: 'error', label: '3. DB Error Stack', active: activeTraceStep === 'error', val: 'Exception details' }
                            ].map((stepItem, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => setActiveTraceStep(stepItem.step as any)}
                                className={`p-3 rounded-xl border text-center transition-all cursor-pointer ${
                                  stepItem.active 
                                    ? 'bg-rose-500 text-white border-rose-500 shadow-md' 
                                    : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800'
                                }`}
                              >
                                <span className="text-[9px] font-black uppercase block tracking-wider">{stepItem.label}</span>
                                <span className={`text-[8px] font-bold block mt-1.5 ${stepItem.active ? 'text-rose-100' : 'text-slate-400'}`}>{stepItem.val}</span>
                              </button>
                            ))}
                          </div>

                          <div className="flex-1 bg-slate-50 dark:bg-slate-800/20 border border-slate-200 dark:border-slate-800 rounded-xl p-4 overflow-y-auto min-h-0">
                            {activeTraceStep === 'user' && (
                              <div className="space-y-3 font-semibold text-slate-700 dark:text-slate-350">
                                <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider block">Connected Broker Status (Zerodha)</span>
                                <div className="grid grid-cols-2 gap-4 text-[11px] leading-relaxed">
                                  <div>
                                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Broker Platform</span>
                                    <span>Zerodha KITE</span>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-slate-400 uppercase block font-bold">OAuth State</span>
                                    <span className="text-rose-500 font-extrabold">SESSION_EXPIRED</span>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Last Successful Sync</span>
                                    <span>Today at 08:15 AM</span>
                                  </div>
                                  <div>
                                    <span className="text-[9px] text-slate-400 uppercase block font-bold">Sync Fail Code</span>
                                    <span className="font-mono text-rose-450 font-black">E_TOKEN_INVALID</span>
                                  </div>
                                </div>
                              </div>
                            )}

                            {activeTraceStep === 'imports' && (
                              <div className="space-y-3 font-semibold text-slate-700 dark:text-slate-350">
                                <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider block">Import History Diagnostics</span>
                                <div className="overflow-x-auto">
                                  <table className="w-full text-left text-[10px]">
                                    <thead>
                                      <tr className="text-slate-400 border-b border-slate-250 dark:border-slate-800 text-[8px] uppercase tracking-wider">
                                        <th className="py-1">Filename</th>
                                        <th>Size</th>
                                        <th>Status</th>
                                        <th>Error Context</th>
                                      </tr>
                                    </thead>
                                    <tbody className="font-bold text-slate-700 dark:text-slate-200">
                                      <tr>
                                        <td className="py-2 text-[10px] font-mono">zerodha_trades_q2.csv</td>
                                        <td>242 KB</td>
                                        <td>
                                          <span className="px-1.5 py-0.5 rounded text-[8px] font-black uppercase bg-rose-500/10 text-rose-500 border border-rose-500/20">FAILED</span>
                                        </td>
                                        <td className="text-rose-400 font-mono text-[9px] font-bold">Token handshake session timeout during chunk read</td>
                                      </tr>
                                    </tbody>
                                  </table>
                                </div>
                              </div>
                            )}

                            {activeTraceStep === 'error' && (
                              <div className="space-y-3 font-semibold text-slate-700 dark:text-slate-300">
                                <span className="text-[10px] font-black uppercase text-rose-500 tracking-wider block">Database Exception Stack Trace</span>
                                <div className="p-3 bg-[#0d0f12] text-rose-400 font-mono text-[9.5px] rounded-lg border border-slate-850 overflow-x-auto whitespace-pre leading-relaxed select-all">
{`Error: Connection handshake timeout with broker.zerodha.com:443
    at TCPConnectWrap.afterConnect [as oncomplete] (node:net:1300:16)
    at runNextTicks (node:internal/process/task_queues:60:5)
    at process.processImmediate (node:internal/process/task_queues:142:14)
    -----------------
    at async fetchOrders (src/lib/broker/zerodha.ts:142:8)
    at async syncUserTrades (src/app/api/import/route.ts:42:19)`}
                                </div>
                                <div className="flex gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      alert('Simulated API test sync request triggered for user_default Zerodha integration...');
                                    }}
                                    className="px-3 py-1.5 bg-rose-600 hover:bg-rose-705 text-white font-black uppercase rounded text-[9px] cursor-pointer text-center"
                                  >
                                    Trigger Sync Dry-run
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col justify-center items-center text-slate-400 space-y-2">
                      <MessageSquare className="w-8 h-8 opacity-40 animate-bounce" />
                      <span className="text-xs font-black uppercase tracking-wider">Select a ticket from SLA queue to inspect details</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: JIRA ISSUE BOARD
                ==================================================== */}
            {activeSection === 'issues' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6 font-bold">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Internal Jira Bugs & linear Issue Board</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Track code errors, stack traces, and software release pipelines inside ZellaOS.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  {['Triaged', 'Confirmed', 'In Development', 'Testing'].map((colStatus) => (
                    <div key={colStatus} className="bg-slate-50 dark:bg-slate-800/20 border border-slate-100 dark:border-slate-800 p-4 rounded-xl flex flex-col min-h-[380px] space-y-3">
                      <div className="border-b border-slate-200/50 dark:border-slate-800/80 pb-2 flex justify-between items-center">
                        <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">{colStatus}</span>
                        <span className="text-[9px] font-black text-slate-400 bg-slate-200/30 dark:bg-slate-800 px-2 py-0.5 rounded">
                          {jiraIssues.filter(x => x.status === colStatus).length}
                        </span>
                      </div>

                      <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 min-h-0">
                        {jiraIssues
                          .filter(x => x.status === colStatus)
                          .map((iss) => (
                            <button
                              key={iss.id}
                              type="button"
                              onClick={() => setEditingIssue(iss)}
                              className="w-full text-left p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:border-blue-500/60 dark:hover:border-blue-500/60 cursor-pointer transition-all space-y-2 font-bold shadow-xs block"
                            >
                              <div className="flex justify-between items-center">
                                <span className="text-[8px] font-mono text-slate-405 uppercase">{iss.id}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[7px] font-black uppercase border ${
                                  iss.severity === 'CRITICAL' ? 'bg-rose-500/10 text-rose-500 border-rose-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                }`}>
                                  {iss.severity}
                                </span>
                              </div>
                              <h4 className="text-[10.5px] text-slate-800 dark:text-slate-200 leading-tight font-extrabold">{iss.title}</h4>
                              <div className="flex justify-between items-center pt-2 border-t border-slate-50 dark:border-slate-800/40 text-[8px] text-slate-400 uppercase">
                                <span>{iss.type}</span>
                                <span className="text-slate-505 font-extrabold">{iss.dev || 'Unassigned'}</span>
                              </div>
                            </button>
                          ))}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Edit Issue Details modal */}
                {editingIssue && (
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50">
                    <div className="bg-[#0d0f12] text-gray-100 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left font-semibold">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-550">Edit Linear Issue Details</span>
                        <button type="button" onClick={() => setEditingIssue(null)} className="text-gray-400 hover:text-white"><X className="w-4.5 h-4.5" /></button>
                      </div>

                      <div className="space-y-1">
                        <span className="text-[9px] text-slate-400 uppercase block">Issue ID</span>
                        <span className="text-xs font-mono text-white block">{editingIssue.id} ({editingIssue.type})</span>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Issue Board Status</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editingIssue.status}
                          onChange={(e) => {
                            const newStatus = e.target.value;
                            setJiraIssues(prev => prev.map(iss => iss.id === editingIssue.id ? { ...iss, status: newStatus } : iss));
                            setEditingIssue(null);
                          }}
                        >
                          <option value="Triaged">Triaged</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="In Development">In Development</option>
                          <option value="Testing">Testing</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Assigned Developer</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600 text-white"
                          value={editingIssue.dev || ''}
                          onChange={(e) => {
                            const newDev = e.target.value;
                            setJiraIssues(prev => prev.map(iss => iss.id === editingIssue.id ? { ...iss, dev: newDev } : iss));
                            setEditingIssue(null);
                          }}
                        >
                          <option value="Rahul Sharma">Rahul Sharma</option>
                          <option value="Alok Gupta">Alok Gupta</option>
                          <option value="Unassigned">Unassigned</option>
                        </select>
                      </div>

                      <div className="bg-[#161a22]/60 p-3 rounded-lg border border-slate-800 space-y-1 text-[10px]">
                        <div>
                          <span className="text-[9px] text-slate-400 block uppercase">Reporter Platform</span>
                          <span className="text-white block">{editingIssue.platform}</span>
                        </div>
                        <div className="mt-1">
                          <span className="text-[9px] text-slate-400 block uppercase">GitHub Issue Link</span>
                          <span className="text-blue-500 font-mono block select-all">{editingIssue.link}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          alert(`Bug ${editingIssue.id} marked as RESOLVED and linked to release tag.`);
                          setJiraIssues(prev => prev.filter(x => x.id !== editingIssue.id));
                          setEditingIssue(null);
                        }}
                        className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
                      >
                        Resolve & Close Bug
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* ====================================================
                VIEW: APPLICATION MONITORING
                ==================================================== */}
            {activeSection === 'app_monitoring' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Application Crash Logs & Resource Monitoring</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Diagnose raw stack trace exceptions, view CPU/Memory telemetry, and check slow queries.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* Left: Recharts charts */}
                  <div className="space-y-4">
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">System Telemetry Logs</span>
                    <div className="h-56 bg-slate-50 dark:bg-slate-850 p-4 border border-slate-200/60 dark:border-slate-800 rounded-xl">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={[
                          { name: '12:00', cpu: 12, memory: 48 },
                          { name: '12:05', cpu: 18, memory: 48 },
                          { name: '12:10', cpu: 14, memory: 52 },
                          { name: '12:15', cpu: 28, memory: 50 },
                          { name: '12:20', cpu: 22, memory: 54 }
                        ]}>
                          <XAxis dataKey="name" stroke="#64748b" fontSize={9} />
                          <YAxis stroke="#64748b" fontSize={9} />
                          <Tooltip />
                          <Area type="monotone" dataKey="cpu" stroke="#2962ff" fill="#2962ff" fillOpacity={0.1} name="CPU Load (%)" />
                          <Area type="monotone" dataKey="memory" stroke="#6366f1" fill="#6366f1" fillOpacity={0.1} name="RAM usage (%)" />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Right: Crash traces console */}
                  <div className="space-y-3 flex flex-col h-[280px]">
                    <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2">
                      <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block font-bold">Raw Stack Trace Console</span>
                      <div className="flex bg-slate-50 dark:bg-slate-800 p-0.5 rounded-lg border border-slate-200/60 dark:border-slate-700">
                        {['frontend', 'backend', 'api', 'workers'].map((channel) => (
                          <button
                            key={channel}
                            type="button"
                            onClick={() => setAppLogsTab(channel as any)}
                            className={`px-2 py-0.5 rounded text-[8px] font-black uppercase transition-all cursor-pointer ${
                              appLogsTab === channel ? 'bg-white dark:bg-slate-900 text-blue-500 shadow-sm' : 'text-slate-400 hover:text-slate-605'
                            }`}
                          >
                            {channel}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex-1 overflow-y-auto bg-[#0d0f12] border border-slate-850 p-4 rounded-xl space-y-3 font-mono min-h-0 text-slate-700 dark:text-slate-200">
                      {crashLogs.map((log, idx) => (
                        <div key={idx} className="text-[9.5px] border-b border-slate-800/80 pb-2 space-y-1 text-left">
                          <div className="flex justify-between text-[8px] text-slate-500 font-bold">
                            <span>Time: {log.time} | File: {log.file}</span>
                            <span className="text-rose-500 font-extrabold uppercase bg-rose-500/10 px-1 rounded">Count: {log.count}</span>
                          </div>
                          <p className="text-rose-400 font-extrabold overflow-x-auto whitespace-nowrap">{log.event}</p>
                          <span className="text-slate-450 block font-semibold text-[8px]">Platform Context: {log.platform}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: BROKER MANAGEMENT
                ==================================================== */}
            {activeSection === 'brokers' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Broker Integration Console</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Configure API OAuth credentials, measure sync response latencies, and check broker health status.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-bold">
                  {[
                    { name: 'Zerodha Kite Connect', val: 'Operational', latency: '182 ms', error: '0.03%', sync: 'Last sync: 2m ago', active: true },
                    { name: 'Upstox Developer API', val: 'Operational', latency: '142 ms', error: '0.01%', sync: 'Last sync: 5m ago', active: true },
                    { name: 'Angel One SmartAPI', val: 'Operational', latency: '241 ms', error: '0.12%', sync: 'Last sync: 12m ago', active: true },
                    { name: 'ICICI Direct Breeze', val: 'Maintenance', latency: 'N/A', error: 'N/A', sync: 'Sync disabled', active: false },
                    { name: 'Groww Integration', val: 'Operational', latency: '192 ms', error: '0.05%', sync: 'Last sync: 1h ago', active: true },
                    { name: 'Fyers API Platform', val: 'Operational', latency: '210 ms', error: '0.08%', sync: 'Last sync: 35m ago', active: true }
                  ].map((bk, idx) => (
                    <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/30 border border-slate-255/80 dark:border-slate-800 rounded-xl space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[11px] font-black text-slate-800 dark:text-slate-200 uppercase">{bk.name}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border ${
                          bk.active ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                        }`}>
                          {bk.val}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-1 pt-1 border-t border-slate-200/50 dark:border-slate-800/60 text-[10px] leading-relaxed">
                        <div>
                          <span className="text-[8px] text-slate-400 block uppercase">Latency</span>
                          <span className="text-[#2962ff] font-extrabold">{bk.latency}</span>
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-400 block uppercase">Error Rate</span>
                          <span className="text-slate-700 dark:text-slate-350 font-extrabold">{bk.error}</span>
                        </div>
                        <div>
                          <span className="text-[8px] text-slate-400 block uppercase">OAuth Handshake</span>
                          <span className="text-slate-700 dark:text-slate-300 font-extrabold">{bk.active ? 'ACTIVE' : 'INACTIVE'}</span>
                        </div>
                      </div>

                      <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2">
                        <span>{bk.sync}</span>
                        <button
                          type="button"
                          onClick={() => {
                            alert(`Simulated API status toggle triggered for ${bk.name}`);
                          }}
                          className="text-[8px] font-black uppercase text-blue-505 hover:text-blue-600 cursor-pointer"
                        >
                          Toggle Maintenance
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: TRADE IMPORT MANAGEMENT
                ==================================================== */}
            {activeSection === 'imports' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Trade Normalization & Import History</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Monitor uploaded Excel/CSV files, inspect raw inputs, and test format normalization filters.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: Upload history list */}
                  <div className="lg:col-span-1 space-y-4 font-bold">
                    <span className="text-[10px] font-black uppercase text-indigo-550 tracking-wider block">Import Queue Log</span>
                    <div className="space-y-3 h-[300px] overflow-y-auto pr-1 min-h-0">
                      {[
                        { file: 'zerodha_trades_2026.csv', size: '142 KB', trades: 2431, date: 'Today, 11:32 AM', status: 'Success' },
                        { file: 'groww_trades_june.xlsx', size: '28 KB', trades: 84, date: 'Yesterday, 04:15 PM', status: 'Success' },
                        { file: 'upstox_ledger_export.csv', size: '110 KB', trades: 0, date: '2 days ago', status: 'Failed', err: 'Format mismatch column 8' }
                      ].map((item, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-805/30 border border-slate-200/50 dark:border-slate-800 rounded-xl space-y-1.5 text-xs">
                          <div className="flex justify-between items-start">
                            <span className="font-mono text-[10px] text-slate-800 dark:text-slate-200 truncate max-w-[150px]">{item.file}</span>
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase border ${
                              item.status === 'Success' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                            }`}>{item.status}</span>
                          </div>
                          <div className="flex justify-between text-[9px] text-slate-400 uppercase mt-1">
                            <span>Trades: {item.trades} | Size: {item.size}</span>
                            <span>{item.date}</span>
                          </div>
                          {item.err && <p className="text-[8px] text-rose-450 font-mono mt-1 pt-1 border-t border-slate-800">{item.err}</p>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right: Normalized spreadsheet viewer */}
                  <div className="lg:col-span-2 space-y-4 font-bold">
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Excel-Style Normalized Trade Viewer</span>
                    
                    <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                      <table className="w-full text-left text-xs font-semibold">
                        <thead>
                          <tr className="bg-slate-50 dark:bg-slate-800/40 text-slate-450 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                            <th className="py-2.5 pl-3">Normalized Date</th>
                            <th>Instrument Symbol</th>
                            <th>Buy/Sell Action</th>
                            <th>Trade Quantity</th>
                            <th>Execution Price</th>
                            <th className="pr-3 text-right">Net Value</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono text-[10px] text-slate-800 dark:text-slate-200">
                          {[
                            { date: '2026-08-10 11:15:32', symbol: 'RELIANCE', action: 'BUY', qty: 50, price: '₹2,450.00', value: '₹1,22,500.00' },
                            { date: '2026-08-10 11:18:04', symbol: 'TCS', action: 'SELL', qty: 10, price: '₹3,210.00', value: '₹32,100.00' },
                            { date: '2026-08-10 11:25:50', symbol: 'HDFCBANK', action: 'BUY', qty: 100, price: '₹1,480.00', value: '₹1,48,000.00' }
                          ].map((row, idx) => (
                            <tr key={idx} className="hover:bg-slate-50 dark:hover:bg-slate-800/20">
                              <td className="py-2.5 pl-3">{row.date}</td>
                              <td className="font-extrabold text-slate-705 dark:text-slate-350">{row.symbol}</td>
                              <td>
                                <span className={`px-1.5 py-0.5 rounded text-[8px] font-black uppercase ${
                                  row.action === 'BUY' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-rose-500/10 text-rose-500'
                                }`}>{row.action}</span>
                              </td>
                              <td>{row.qty}</td>
                              <td>{row.price}</td>
                              <td className="pr-3 text-right text-slate-655 dark:text-slate-400 font-extrabold">{row.value}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: PAYMENT WEBHOOKS
                ==================================================== */}
            {activeSection === 'payments' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-6 font-bold">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Stripe & Razorpay Payment Webhooks monitor</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Track webhook state transitions, inspect payload JSON, and trigger manual webhooks tests.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left: Webhooks log */}
                  <div className="lg:col-span-1 space-y-4">
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Incoming Webhook Events</span>
                    <div className="space-y-3 h-[380px] overflow-y-auto pr-1 min-h-0">
                      {paymentWebhooks.map((wh) => (
                        <button
                          key={wh.id}
                          type="button"
                          onClick={() => setSelectedWebhook(wh)}
                          className={`w-full p-3 rounded-xl border text-left transition-all font-bold block cursor-pointer ${
                            selectedWebhook?.id === wh.id
                              ? 'bg-blue-500/5 border-blue-500/40'
                              : 'bg-slate-50 dark:bg-slate-800/25 border-slate-200/50 dark:border-slate-800 hover:border-slate-350 dark:hover:border-slate-700'
                          }`}
                        >
                          <div className="flex justify-between items-center text-[9px] text-slate-400 uppercase">
                            <span>{wh.provider}</span>
                            <span>{wh.time}</span>
                          </div>
                          <span className="text-[11px] text-[#2962ff] uppercase block mt-1">{wh.event}</span>
                          <div className="flex justify-between items-center text-[10px] text-slate-505 mt-2 font-mono">
                            <span>Val: {wh.amount}</span>
                            <span className="font-extrabold uppercase text-emerald-500">{wh.status}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Right: Webhook Lifecycle Flow & JSON viewer */}
                  <div className="lg:col-span-2 space-y-4">
                    <span className="text-[10px] font-black uppercase text-indigo-500 tracking-wider block">Payment Webhook Verification Flow</span>
                    
                    {/* Visual Webhook pipeline */}
                    <div className="grid grid-cols-4 gap-2 bg-slate-50 dark:bg-slate-850 p-4 border border-slate-200/60 dark:border-slate-800 rounded-xl">
                      {[
                        { label: '1. Webhook Received', active: true, desc: 'Verified IP headers' },
                        { label: '2. Verify Signature', active: true, desc: 'HMAC match successful' },
                        { label: '3. DB Mutation', active: selectedWebhook?.status === 'Processed', desc: 'Subscription table updated' },
                        { label: '4. Dispatch Email', active: selectedWebhook?.status === 'Processed', desc: 'Welcome invoice sent' }
                      ].map((step, idx) => (
                        <div key={idx} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-center font-bold">
                          <span className="text-[8.5px] font-black uppercase block tracking-wider text-slate-450">{step.label}</span>
                          <span className={`text-[8.5px] font-bold block mt-1.5 ${step.active ? 'text-emerald-500' : 'text-slate-500'}`}>
                            {step.active ? 'COMPLETED' : 'PENDING'}
                          </span>
                          <span className="text-[8px] text-slate-400 font-semibold block mt-1">{step.desc}</span>
                        </div>
                      ))}
                    </div>

                    {selectedWebhook ? (
                      <div className="space-y-2">
                        <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">Raw Webhook JSON payload</span>
                        <div className="bg-[#0d0f12] text-emerald-400 font-mono text-[9px] p-4 rounded-xl border border-slate-850 h-[190px] overflow-y-auto whitespace-pre leading-relaxed select-all">
                          {JSON.stringify(selectedWebhook.payload, null, 2)}
                        </div>
                      </div>
                    ) : (
                      <div className="h-[210px] border border-slate-200 dark:border-slate-800 rounded-xl flex items-center justify-center text-slate-400 uppercase text-[10px] font-bold">
                        Select a webhook to inspect its payload lifecycle
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: PROMO COUPONS
                ==================================================== */}
            {activeSection === 'coupons' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left font-bold">
                {/* Coupons list */}
                <div className="lg:col-span-2 premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Active Coupon Codes</h3>
                    <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Manage promo discount codes, track usage metrics, or toggle code availability.</p>
                  </div>

                  {couponsLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs font-semibold">
                        <thead>
                          <tr className="text-slate-400 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                            <th className="py-2">Code</th>
                            <th>Discount</th>
                            <th>Usage Limit</th>
                            <th>Status</th>
                            <th className="text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-850 dark:text-slate-200">
                          {coupons.map((c) => (
                            <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30">
                              <td className="py-3 font-mono text-[10.5px] uppercase text-blue-605 font-black">{c.code}</td>
                              <td>
                                {c.percentage > 0 ? (
                                  <span className="text-emerald-500">{c.percentage}% OFF</span>
                                ) : (
                                  <span className="text-indigo-500">₹{c.flat} OFF</span>
                                )}
                              </td>
                              <td>{c.timesUsed || 0} / {c.usageLimit} times</td>
                              <td>
                                <span className={`px-2 py-0.5 rounded text-[8.5px] font-black border uppercase ${
                                  c.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/20' : 'bg-rose-500/10 text-rose-500 border-rose-500/20'
                                }`}>
                                  {c.status}
                                </span>
                              </td>
                              <td className="text-right">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (confirm('Are you sure you want to delete this coupon?')) {
                                      fetch(`/api/admin/coupons?id=${c.id}`, { method: 'DELETE' })
                                        .then(res => res.json())
                                        .then(data => {
                                          if (data.success) {
                                            loadCoupons();
                                          } else {
                                            alert(data.error || 'Failed to delete coupon');
                                          }
                                        });
                                    }
                                  }}
                                  className="text-[9px] font-black uppercase text-rose-600 hover:text-rose-700 bg-rose-500/5 px-2 py-1 rounded border border-rose-500/10 cursor-pointer"
                                >
                                  Delete
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Create Coupon block */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Publish New Coupon</h3>
                    <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Generate promo codes, configure percentage ratios, or set flat values.</p>
                  </div>

                  <form onSubmit={handleCreateCoupon} className="space-y-4 font-semibold text-slate-750 dark:text-slate-350">
                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-gray-400 uppercase">Promo Code</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. ZELLA30"
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        value={newCouponCode}
                        onChange={(e) => setNewCouponCode(e.target.value)}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Percentage Off</label>
                        <input
                          type="number"
                          className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                          value={newCouponPercentage}
                          onChange={(e) => setNewCouponPercentage(parseInt(e.target.value) || 0)}
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Flat Amount Off</label>
                        <input
                          type="number"
                          className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                          value={newCouponFlat}
                          onChange={(e) => setNewCouponFlat(parseInt(e.target.value) || 0)}
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-gray-400 uppercase">Usage Count Limit</label>
                      <input
                        type="number"
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        value={newCouponLimit}
                        onChange={(e) => setNewCouponLimit(parseInt(e.target.value) || 0)}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-[#2962ff] hover:bg-blue-600 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center uppercase tracking-wider"
                    >
                      Publish Coupon Code
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ====================================================
                VIEW: SECURITY AUDIT LOGS
                ==================================================== */}
            {activeSection === 'audit' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4 font-bold">
                
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Security Audit Ledger</h3>
                  <p className="text-[10px] text-slate-400 font-bold block mt-0.5">Permanent record of system actions, settings adjustments, and login requests.</p>
                </div>

                {auditLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs font-semibold">
                      <thead>
                        <tr className="text-slate-400 border-b border-slate-200 dark:border-slate-800 text-[9px] uppercase tracking-wider">
                          <th className="py-2.5">Date</th>
                          <th>Operator</th>
                          <th>Action Event</th>
                          <th>Target Object</th>
                          <th>IP Address</th>
                          <th>Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-200">
                        {auditLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-all">
                            <td className="py-3 text-[10px] font-mono text-slate-400">{new Date(log.date).toLocaleString()}</td>
                            <td>{log.admin}</td>
                            <td>
                              <span className="text-[#2962ff] uppercase text-[10px] font-black">{log.action}</span>
                            </td>
                            <td className="font-mono text-[10px] text-slate-400">{log.target}</td>
                            <td className="font-mono text-slate-500">{log.ip || '127.0.0.1'}</td>
                            <td className="text-xs text-slate-500 font-medium max-w-[250px] truncate" title={log.details}>{log.details}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

              </div>
            )}

          </main>
        </div>

      </div>
    </div>
  );
}
