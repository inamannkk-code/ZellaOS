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
  const [activeSection, setActiveSection] = useState<'dashboard' | 'subscribers' | 'users_directory' | 'crm' | 'coupons' | 'security' | 'audit' | 'settings'>('dashboard');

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
  const [agentTyping, setAgentTyping] = useState(false);
  const socketRef = useRef<Socket | null>(null);

  // Subscribers states
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [subscribersLoading, setSubscribersLoading] = useState(false);
  const [editingSub, setEditingSub] = useState<any | null>(null);
  const [editPlanId, setEditPlanId] = useState('pro');
  const [editStatus, setEditStatus] = useState('ACTIVE');
  const [subSearchText, setSubSearchText] = useState('');

  const filteredSubscriptions = useMemo(() => {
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

    if (activeSection === 'crm') {
      loadTickets();
    } else if (activeSection === 'subscribers') {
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

    const socket = io('http://localhost:3001');
    socketRef.current = socket;

    socket.on('connect', () => {
      socket.emit('join_room', selectedTicket.id);
      // Notify user of agent joining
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

  // CRM: Send Support Reply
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

  // Coupons: Delete Coupon
  const handleDeleteCoupon = async (id: string) => {
    if (!confirm('Are you sure you want to delete this coupon?')) return;
    try {
      const res = await fetch(`/api/admin/coupons?id=${id}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (data.success) {
        loadCoupons();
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

  // Force Change Password flows
  const handleRequestChangeOTP = async () => {
    setAuthError('');
    setAuthSuccess('');
    try {
      const res = await fetch('/api/auth/forgot-password-request', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: currentUserEmail })
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        setAuthSuccess('Verification code sent to your admin email address.');
      } else {
        setAuthError(data.error || 'Failed to dispatch verification OTP.');
      }
    } catch (e) {
      setAuthError('Connection failed.');
    }
  };

  const handleVerifyPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setAuthSuccess('');
    if (!newPass || !otpCode) return;

    try {
      const res = await fetch('/api/auth/forgot-password-verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: currentUserEmail,
          code: otpCode,
          newPassword: newPass
        })
      });
      const data = await res.json();
      if (data.success) {
        setAuthSuccess('Credentials updated successfully. Initializing admin panel...');
        setTimeout(() => {
          setForceChangePassword(false);
          verifySession();
        }, 1500);
      } else {
        setAuthError(data.error || 'Password update verification failed.');
      }
    } catch (e) {
      setAuthError('Network error updating credentials.');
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

          <form onSubmit={handleAdminAuthSubmit} className="space-y-4">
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
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
            >
              {isSubmittingAdminAuth ? 'Authenticating...' : 'Authenticate Operator'}
            </button>
          </form>

          <div className="p-3 bg-blue-50 border border-blue-100 rounded-xl text-[10px] text-blue-800 space-y-1 font-mono leading-relaxed">
            <div className="font-bold text-blue-700 uppercase tracking-widest text-[9px]">Developer Static Credentials</div>
            <div>Admin ID: <span className="text-slate-900 font-semibold">zella_admin</span></div>
            <div>Password: <span className="text-slate-900 font-semibold">ZellaOS@Admin#2026</span></div>
          </div>

          <div className="text-center pt-2">
            <button
              type="button"
              onClick={() => router.push('/')}
              className="text-xs font-bold text-slate-400 hover:text-slate-600 cursor-pointer transition-colors"
            >
              ← Back to Landing Page
            </button>
          </div>

        </div>
      </div>
    );
  }

  // Force Password change overlay
  if (forceChangePassword) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#07090c] text-slate-100 p-4 select-none">
        <div className="w-full max-w-md bg-[#0d1017] border border-slate-800 rounded-2xl p-6 shadow-2xl space-y-6 text-left">
          <div className="flex items-center gap-2 text-rose-500 border-b border-slate-800 pb-3 font-black uppercase text-xs tracking-wider">
            <Lock className="w-5 h-5 animate-pulse" /> Security Update Required
          </div>

          <p className="text-xs text-slate-400 leading-relaxed font-semibold">
            You are logging in with the system seeded default credentials (<strong className="text-slate-200">admin@zellaos.local</strong>). You must update your password before proceeding to the admin operating dashboard.
          </p>

          {authError && <div className="p-3 bg-red-950/80 border border-red-800 text-red-200 rounded-xl text-xs font-semibold">{authError}</div>}
          {authSuccess && <div className="p-3 bg-emerald-950/80 border border-emerald-800 text-emerald-200 rounded-xl text-xs font-semibold">{authSuccess}</div>}

          {!otpSent ? (
            <button
              onClick={handleRequestChangeOTP}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black uppercase shadow-md transition-all cursor-pointer"
            >
              Dispatch Security OTP to Email
            </button>
          ) : (
            <form onSubmit={handleVerifyPasswordUpdate} className="space-y-4">
              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Verification OTP Code</label>
                <input
                  type="text"
                  required
                  placeholder="Enter 6-digit email OTP"
                  className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] font-bold text-slate-400 uppercase">Create New Secure Password</label>
                <input
                  type="password"
                  required
                  placeholder="Create a strong custom password"
                  className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-black uppercase shadow-md cursor-pointer"
              >
                Confirm Credentials Update
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen font-sans transition-colors duration-250 select-none ${
      darkMode ? 'bg-[#0f172a] text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      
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
                { id: 'dashboard', label: 'Company Console', icon: Layout },
                { id: 'subscribers', label: 'Subscribers Directory', icon: Users },
                { id: 'users_directory', label: 'User Directory & KYC', icon: UserCheck },
                { id: 'crm', label: 'Support Live Chat', icon: MessageSquare },
                { id: 'coupons', label: 'Promo Coupons', icon: DollarSign },
                { id: 'audit', label: 'Security Audit Logs', icon: History },
                { id: 'user_dashboard', label: 'User Dashboard', icon: ArrowLeft }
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
              className="w-full py-2 bg-rose-950/20 hover:bg-rose-900/30 text-rose-500 rounded-xl text-center text-xs font-black uppercase border border-rose-500/20 cursor-pointer"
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
            <div className="flex items-center gap-3 text-xs font-black uppercase tracking-wider text-slate-400">
              <span>Admin Console</span>
              <ChevronRight className="w-3.5 h-3.5" />
              <span className="text-slate-800 dark:text-slate-200">{activeSection}</span>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-emerald-500 text-[10px] font-black uppercase tracking-wider bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">
                System Active
              </span>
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
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-left">
                  {[
                    { label: 'Platform Rev Target', val: 'Pro upgrade checkout validated', sub: 'Inclusive of 18% GST', color: 'text-[#2962ff]', icon: DollarSign },
                    { label: 'OTP Dispatch Security', val: 'Hostinger Branded SMTP Active', sub: 'services@itcraact.com', color: 'text-emerald-600', icon: Mail },
                    { label: 'API Gateway Health', val: 'Standalone server (Port 3001)', sub: 'WebSocket active listeners', color: 'text-emerald-600', icon: Wifi }
                  ].map((stat, idx) => {
                    const Icon = stat.icon;
                    return (
                      <div key={idx} className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                        <div className="flex justify-between items-start">
                          <span className="text-[9px] font-black text-slate-400 uppercase tracking-wider block">{stat.label}</span>
                          <Icon className="w-4 h-4 text-slate-400" />
                        </div>
                        <h3 className={`text-base font-black mt-2 leading-tight ${stat.color}`}>{stat.val}</h3>
                        <span className="text-[9px] text-slate-400 font-bold block mt-1">{stat.sub}</span>
                      </div>
                    );
                  })}
                </div>

                {/* Company Console overview info */}
                <div className="premium-card rounded-xl p-6 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h2 className="text-sm font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">Enterprise Console Information</h2>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">Summary of dynamic connections and multi-user configurations</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs font-semibold text-slate-500 leading-relaxed">
                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                      <span className="text-[9px] font-bold text-blue-600 uppercase block tracking-wider">User Isolation Details</span>
                      <p className="text-[11px]">Each user in ZellaOS operates inside their own sandbox namespace in the database fallback. State modifications are restricted to `user_data[userId]` so no developer can manually wipe out database tables during sync actions.</p>
                    </div>

                    <div className="p-4 bg-slate-50 dark:bg-slate-800/40 rounded-xl space-y-2">
                      <span className="text-[9px] font-bold text-blue-600 uppercase block tracking-wider">WebSocket Broadcast Tunnel</span>
                      <p className="text-[11px]">Real-time message routing runs through standalone Socket.IO gateway listeners. Chat messages and SLA priority alerts trigger immediate pushes to the support ticketing screens.</p>
                    </div>
                  </div>
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: SUBSCRIBERS DIRECTORY
                ==================================================== */}
            {activeSection === 'subscribers' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                        {filteredSubscriptions.map((sub) => (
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
                            <td>{new Date(sub.periodStart).toLocaleDateString()}</td>
                            <td>{new Date(sub.periodEnd).toLocaleDateString()}</td>
                            <td className="text-right">
                              <button
                                onClick={() => {
                                  setEditingSub(sub);
                                  setEditPlanId(sub.planId);
                                  setEditStatus(sub.status);
                                }}
                                className="text-[10px] font-black uppercase px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300 hover:bg-slate-100"
                              >
                                Manage Tier
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Edit modal sheet */}
                {editingSub && (
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50">
                    <form onSubmit={handleSaveSubscription} className="bg-[#0d0f12] text-gray-100 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-500">Edit Member Subscription</span>
                        <button type="button" onClick={() => setEditingSub(null)} className="text-gray-400 hover:text-white"><X className="w-4.5 h-4.5" /></button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Change Active Plan</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600"
                          value={editPlanId}
                          onChange={(e) => setEditPlanId(e.target.value)}
                        >
                          <option value="free">Free Tier</option>
                          <option value="pro">Pro Tier (₹999/mo)</option>
                          <option value="enterprise">Enterprise Tier (₹4,999/mo)</option>
                        </select>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">Billing Status</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600"
                          value={editStatus}
                          onChange={(e) => setEditStatus(e.target.value)}
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="EXPIRED">EXPIRED</option>
                          <option value="CANCELLED">CANCELLED</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer text-center"
                      >
                        Apply Changes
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
                
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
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
                  <div className="fixed inset-0 bg-[#07090c]/70 backdrop-blur-xs flex items-center justify-center z-50">
                    <form onSubmit={handleSaveUser} className="bg-[#0d0f12] text-gray-100 border border-slate-800 p-6 rounded-2xl w-full max-w-sm space-y-4 text-left">
                      <div className="flex justify-between items-center border-b border-slate-800 pb-2">
                        <span className="text-xs font-black uppercase text-blue-500">Manage User Access & KYC</span>
                        <button type="button" onClick={() => setEditingUser(null)} className="text-gray-400 hover:text-white"><X className="w-4.5 h-4.5" /></button>
                      </div>

                      <div className="space-y-1">
                        <label className="block text-[9px] font-bold text-gray-400 uppercase">System Role</label>
                        <select
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600"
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
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600"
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
                          className="w-full bg-[#161a22] border border-slate-800 rounded-lg p-2.5 text-xs font-semibold outline-none focus:border-blue-600"
                          value={editUserStatus}
                          onChange={(e) => setEditUserStatus(e.target.value)}
                        >
                          <option value="ACTIVE">ACTIVE (Normal)</option>
                          <option value="SUSPENDED">SUSPENDED</option>
                          <option value="BANNED">BANNED</option>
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
                VIEW: CRM & LIVE SUPPORT CHAT OPERATOR
                ==================================================== */}
            {activeSection === 'crm' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 text-left">
                
                {/* Tickets list */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                      Active SLA Ticket Queue
                    </span>
                    <span className="text-[9px] font-black uppercase text-rose-600 bg-rose-500/10 border border-rose-500/25 px-2 py-0.5 rounded animate-pulse">
                      Live Queue
                    </span>
                  </div>

                  {ticketsLoading ? (
                    <div className="flex justify-center py-8">
                      <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
                    </div>
                  ) : (
                    <div className="space-y-2.5 max-h-[380px] overflow-y-auto pr-1">
                      {tickets.map((ticket) => (
                        <div 
                          key={ticket.id}
                          onClick={() => setSelectedTicket(ticket)}
                          className={`p-3 border rounded-xl cursor-pointer transition-all ${
                            selectedTicket?.id === ticket.id 
                              ? 'bg-blue-500/10 border-blue-500/30' 
                              : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 hover:bg-slate-100'
                          }`}
                        >
                          <div className="flex justify-between items-center text-[10px] font-black text-slate-400">
                            <span>#{ticket.ticketId}</span>
                            <span className={ticket.priority === 'CRITICAL' || ticket.priority === 'HIGH' ? 'text-rose-500 font-bold' : 'text-slate-500'}>{ticket.priority}</span>
                          </div>
                          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 mt-1 text-xs">{ticket.subject}</h4>
                          <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2 font-bold uppercase">
                            <span className="truncate max-w-[150px]">{ticket.userEmail}</span>
                            <span className="bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-[8px]">{ticket.status}</span>
                          </div>
                          <div className="text-[8px] text-slate-400 font-mono mt-1 lowercase font-bold">ID: {ticket.userId}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Chat Panel console */}
                {selectedTicket ? (
                  <div className="lg:col-span-2 premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex flex-col justify-between h-[450px]">
                    
                    {/* Chat header */}
                    <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                      <div>
                        <h4 className="font-extrabold text-slate-800 dark:text-white text-xs">{selectedTicket.subject}</h4>
                        <div className="flex flex-col gap-0.5 mt-0.5 text-[9px] text-slate-400 font-bold uppercase">
                          <span>Subscriber: {selectedTicket.userEmail}</span>
                          <span className="font-mono text-slate-500 lowercase">User ID: {selectedTicket.userId}</span>
                        </div>
                      </div>

                      <div className="flex gap-1.5">
                        <button 
                          onClick={() => {
                            setChatInput("Dear customer, I have audited your broker connection logs and resolved the concurrent active session limits. Please re-authenticate Kite now.");
                          }}
                          className="text-[9px] font-black uppercase px-2 py-1.5 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded transition-colors"
                        >
                          Kite Reset Macro
                        </button>
                      </div>
                    </div>

                    {/* Messages body */}
                    <div className="flex-1 overflow-y-auto py-4 space-y-3.5 pr-2 max-h-[280px]">
                      {chatMessages.map((m, idx) => {
                        const isAdmin = m.senderType === 'AGENT';
                        return (
                          <div key={idx} className={`flex ${isAdmin ? 'justify-end' : 'justify-start'}`}>
                            <div className={`p-3.5 rounded-xl max-w-sm text-xs font-semibold leading-relaxed ${
                              isAdmin 
                                ? 'bg-[#2962ff] text-white rounded-br-none shadow-sm' 
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-100 rounded-bl-none border border-slate-200 dark:border-slate-800'
                            }`}>
                              <div className="text-[9px] text-slate-400 mb-0.5 font-bold">{m.senderName}</div>
                              <p>{m.messageText}</p>
                            </div>
                          </div>
                        );
                      })}
                      {agentTyping && (
                        <div className="flex gap-2 text-[9px] text-gray-400 font-semibold animate-pulse italic">
                          Subscriber is typing...
                        </div>
                      )}
                    </div>

                    {/* Chat input */}
                    <div className="border-t border-slate-100 dark:border-slate-800 pt-3 flex gap-2">
                      <input 
                        type="text" 
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendSupportMessage()}
                        placeholder="Type reply message, send details or files..." 
                        className="flex-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-200 outline-none focus:border-blue-600"
                      />
                      <button 
                        onClick={handleSendSupportMessage}
                        className="px-3.5 py-2 bg-[#2962ff] hover:bg-blue-700 text-white rounded-lg cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="lg:col-span-2 flex items-center justify-center bg-gray-50 dark:bg-slate-900/50 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl h-[450px]">
                    <p className="text-xs text-slate-400">Select a ticket from the queue to open live chat console.</p>
                  </div>
                )}
              </div>
            )}

            {/* ====================================================
                VIEW: PROMO COUPONS CRUD
                ==================================================== */}
            {activeSection === 'coupons' && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-left">
                
                {/* Coupon Creator Form */}
                <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                    <h3 className="text-xs font-black text-slate-800 dark:text-slate-200 uppercase tracking-widest">
                      Create Discount Coupon
                    </h3>
                  </div>

                  <form onSubmit={handleCreateCoupon} className="space-y-4">
                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase">Coupon Code</label>
                      <input
                        type="text"
                        required
                        placeholder="e.g. ZELLA30"
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none font-bold uppercase tracking-wider"
                        value={newCouponCode}
                        onChange={(e) => setNewCouponCode(e.target.value)}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase">Percentage Off</label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        required
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        value={newCouponPercentage}
                        onChange={(e) => {
                          setNewCouponPercentage(parseInt(e.target.value) || 0);
                          setNewCouponFlat(0);
                        }}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase">Flat Amount Off (₹)</label>
                      <input
                        type="number"
                        min={0}
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        value={newCouponFlat}
                        onChange={(e) => {
                          setNewCouponFlat(parseInt(e.target.value) || 0);
                          setNewCouponPercentage(0);
                        }}
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-slate-400 uppercase">Usage Count Limit</label>
                      <input
                        type="number"
                        min={1}
                        required
                        className="w-full bg-[#161a22] border border-slate-800 focus:border-blue-600 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                        value={newCouponLimit}
                        onChange={(e) => setNewCouponLimit(parseInt(e.target.value) || 100)}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer"
                    >
                      Publish Coupon Code
                    </button>
                  </form>
                </div>

                {/* Coupons database list */}
                <div className="md:col-span-2 premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                    <span className="text-xs font-black text-slate-400 uppercase tracking-widest">
                      Active Promotional Coupons
                    </span>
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
                            <th>Used count</th>
                            <th>Usage Limit</th>
                            <th>Status</th>
                            <th className="text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-bold text-slate-800 dark:text-slate-200">
                          {coupons.map((c) => (
                            <tr key={c.id}>
                              <td className="py-3 font-mono font-bold text-[#2962ff] uppercase tracking-wider">{c.code}</td>
                              <td>{c.percentage > 0 ? `${c.percentage}% Off` : `₹${c.flat} Off`}</td>
                              <td>{c.timesUsed} used</td>
                              <td>{c.usageLimit}</td>
                              <td>
                                <span className="px-1.5 py-0.5 rounded text-[8px] bg-emerald-500/10 text-emerald-500 border border-emerald-500/20 font-black">
                                  {c.status}
                                </span>
                              </td>
                              <td className="text-right">
                                <button
                                  onClick={() => handleDeleteCoupon(c.id)}
                                  className="p-1 hover:bg-rose-950/20 rounded text-rose-500 cursor-pointer"
                                >
                                  <Trash className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

              </div>
            )}

            {/* ====================================================
                VIEW: SECURITY AUDIT LOGS
                ==================================================== */}
            {activeSection === 'audit' && (
              <div className="premium-card rounded-xl p-5 shadow-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-left space-y-4">
                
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
