'use client';

import React, { useState } from 'react';
import { 
  Sparkles, 
  ArrowRight, 
  BookOpen, 
  Landmark, 
  BrainCircuit, 
  ShieldCheck, 
  Zap, 
  Check, 
  ChevronsUpDown, 
  TrendingUp, 
  ArrowUpRight,
  PieChart,
  X,
  Lock
} from 'lucide-react';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { useRouter } from 'next/navigation';
import { useStore } from '@/lib/store';

export default function LandingPage() {
  const [activeFeature, setActiveFeature] = useState('treasury');
  const [faqOpen, setFaqOpen] = useState<number | null>(null);
  
  // Auth state
  const [showLogin, setShowLogin] = useState(false);
  const [username, setUsername] = useState('inamannkk@gmail.com');
  const [password, setPassword] = useState('zella2026');
  const [loginError, setLoginError] = useState('');

  const router = useRouter();
  const { login } = useStore();

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const success = login(username, password);
    if (success) {
      setShowLogin(false);
      router.push('/dashboard');
    } else {
      setLoginError('Invalid Username/Email or Password. Please review default details.');
    }
  };

  const toggleFaq = (index: number) => {
    setFaqOpen(faqOpen === index ? null : index);
  };

  const faqs = [
    {
      q: "Is ZellaOS another trading journal?",
      a: "No. Traditional journals just log past data. ZellaOS is a complete Trading Operating System. It connects your bank accounts (Treasury Ledger), tracks your multi-broker capital allocations, assesses your psychology with an AI Coach, and measures your wealth intelligence, all in one premium ecosystem."
    },
    {
      q: "Does it support Indian brokers out of the box?",
      a: "Yes. ZellaOS is built primarily for active traders using Indian demat services. Our import engine automatically detects statements from Zerodha, Dhan, Groww, Upstox, and Angel One. You simply drag and drop your CSV/Excel ledger statements."
    },
    {
      q: "How does the Treasury Ledger work?",
      a: "You can link bank accounts and wallets, track capital inflows/outflows, and execute manual allocations to brokers. It maintains a permanent double-entry banking ledger, giving you a crystal clear visualization of unallocated cash versus deployed trading capital."
    },
    {
      q: "Is my financial data secure?",
      a: "Absolutely. ZellaOS is designed with a SOC2-ready architecture, employing bank-grade encryption at rest and in transit, and strictly isolated workspaces with Row Level Security (RLS). We never sell or share your trading records."
    }
  ];

  return (
    <div className="bg-white min-h-screen flex flex-col font-sans select-none antialiased">
      {/* ================== GRID BACKGROUND AND GLOW ================== */}
      <div className="absolute inset-0 grid-background opacity-40 pointer-events-none -z-10 h-[1000px]" />
      
      {/* ================== HEADER ================== */}
      <header className="h-20 px-6 md:px-12 flex items-center justify-between border-b border-gray-100 max-w-7xl w-full mx-auto bg-white/70 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white font-bold shadow-md shadow-emerald-500/20">
            Z
          </div>
          <div>
            <span className="font-bold text-lg text-gray-800 tracking-tight">ZellaOS™</span>
            <span className="block text-[7px] font-bold text-gray-400 tracking-widest uppercase">Craact Technologies</span>
          </div>
        </div>
        
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
          <a href="#features" className="hover:text-emerald-600 transition-colors">Features</a>
          <a href="#demo" className="hover:text-emerald-600 transition-colors">Product Demo</a>
          <a href="#pricing" className="hover:text-emerald-600 transition-colors">Pricing</a>
          <a href="#faq" className="hover:text-emerald-600 transition-colors">FAQ</a>
        </nav>

        <div className="flex items-center gap-4">
          <button 
            onClick={() => setShowLogin(true)}
            className="px-4.5 py-2 text-sm font-semibold border border-gray-200 hover:border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-all shadow-sm cursor-pointer"
          >
            Launch App
          </button>
        </div>
      </header>

      {/* ================== HERO SECTION ================== */}
      <section className="px-6 py-20 md:py-32 max-w-5xl mx-auto text-center flex flex-col items-center">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-emerald-200 bg-emerald-50/50 text-emerald-800 text-xs font-semibold mb-6 animate-fade-in">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          <span>Next-Gen Trading Operating System</span>
        </div>
        
        <h1 className="text-4xl md:text-7xl font-extrabold text-gray-900 tracking-tight leading-none mb-6">
          The Operating System for <span className="text-emerald-600">Serious Traders</span>
        </h1>
        
        <p className="text-lg md:text-xl text-gray-500 max-w-2xl font-medium leading-relaxed mb-8">
          Journal trades, automate broker accounts, audit banking ledger transfers, and receive AI-guided risk coaching. All inside one luxurious, lightning-fast dashboard.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 mb-16">
          <button 
            onClick={() => setShowLogin(true)}
            className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-600/10 hover:shadow-emerald-600/20 hover:-translate-y-0.5 transition-all text-sm group cursor-pointer"
          >
            <span>Start Trading Smarter</span>
            <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
          </button>
          <a
            href="#demo"
            className="inline-flex items-center justify-center px-6 py-3.5 border border-gray-200 hover:border-gray-300 rounded-xl text-gray-700 hover:bg-gray-50 font-bold transition-all text-sm shadow-sm"
          >
            Watch Interactive Demo
          </a>
        </div>

        {/* Hero Product Mockup */}
        <div className="w-full relative rounded-2xl border border-gray-200/80 bg-gray-50 p-2 shadow-2xl overflow-hidden group">
          <div className="absolute inset-0 bg-gradient-to-tr from-emerald-50/20 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
          <div className="rounded-xl border border-gray-200 bg-white shadow-inner overflow-hidden aspect-[16/10] flex flex-col">
            {/* Window bar */}
            <div className="h-10 px-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
              <div className="flex gap-1.5">
                <div className="w-3 h-3 rounded-full bg-red-400" />
                <div className="w-3 h-3 rounded-full bg-yellow-400" />
                <div className="w-3 h-3 rounded-full bg-green-400" />
              </div>
              <div className="text-[10px] text-gray-400 font-mono tracking-wider bg-white border border-gray-200/80 px-4 py-0.5 rounded-md">
                app.zellaos.com
              </div>
              <div className="w-10"></div>
            </div>
            
            {/* Simulated app preview */}
            <div className="flex-1 flex bg-white text-left overflow-hidden">
              {/* Sidebar */}
              <div className="w-40 border-r border-gray-100 bg-gray-50/50 p-3 space-y-1">
                <div className="w-16 h-4 bg-emerald-100 rounded mb-4"></div>
                {[...Array(6)].map((_, i) => (
                  <div key={i} className="flex items-center gap-2 p-1">
                    <div className="w-3.5 h-3.5 bg-gray-200 rounded-md" />
                    <div className="w-16 h-2.5 bg-gray-200 rounded" />
                  </div>
                ))}
              </div>
              {/* Main panel */}
              <div className="flex-1 p-5 space-y-4">
                <div className="flex justify-between items-center">
                  <div>
                    <div className="w-24 h-3 bg-gray-200 rounded mb-1"></div>
                    <div className="w-36 h-6 bg-gray-900 rounded font-bold"></div>
                  </div>
                  <div className="flex gap-2">
                    <div className="w-20 h-7 bg-emerald-600 rounded-lg"></div>
                    <div className="w-20 h-7 bg-gray-100 rounded-lg"></div>
                  </div>
                </div>
                {/* Bento grid mockup */}
                <div className="grid grid-cols-3 gap-3">
                  <div className="col-span-2 border border-gray-200/80 rounded-xl p-3 h-36 bg-gray-50 flex flex-col justify-between">
                    <div className="w-20 h-3 bg-gray-200 rounded"></div>
                    <div className="flex-1 flex items-end gap-1 mt-4">
                      {[15, 30, 20, 45, 55, 35, 60, 40, 80, 95].map((val, idx) => (
                        <div key={idx} style={{ height: `${val}%` }} className="flex-1 bg-emerald-500/80 rounded-sm" />
                      ))}
                    </div>
                  </div>
                  <div className="border border-gray-200/80 rounded-xl p-3 h-36 bg-gray-50 flex flex-col justify-between">
                    <div className="w-16 h-3 bg-gray-200 rounded"></div>
                    <div className="text-xl font-bold text-gray-800">₹24,50,000</div>
                    <div className="w-24 h-2 bg-emerald-200 rounded"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================== VALUE PROPOSITION BENTO GRID ================== */}
      <section id="features" className="py-20 bg-gray-50 border-y border-gray-100 px-6 md:px-12">
        <div className="max-w-7xl mx-auto">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight mb-4">
              Designed from Scratch for the Professional Edge
            </h2>
            <p className="text-gray-500 font-medium">
              We replaced legacy excel spreadsheets and ugly table grids with high-fidelity analytics and double-entry treasury tracking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Card 1 */}
            <div className="bg-white border border-gray-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-72">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <Landmark className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Treasury & Bank Ledgers</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Manage HDFC, ICICI, SBI, and Trading Wallets. Perform allocations, track capital inflows/outflows, and view beautiful flow visuals.
                </p>
              </div>
            </div>

            {/* Card 2 */}
            <div className="bg-white border border-gray-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-72">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <BookOpen className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Instant Broker Switcher</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Switch instantly between Zerodha, Groww, Dhan, and Upstox to dynamically filter your performance metrics and capital distribution.
                </p>
              </div>
            </div>

            {/* Card 3 */}
            <div className="bg-white border border-gray-200/80 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300 flex flex-col justify-between h-72">
              <div className="w-12 h-12 bg-emerald-50 rounded-xl flex items-center justify-center text-emerald-600">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Behavioral AI Coaching</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Automatically flags overtrading, late afternoon FOMO, revenge spikes, and poor risk-reward executions with daily insights.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ================== INTERACTIVE SHOWCASE ================== */}
      <section id="demo" className="py-20 px-6 max-w-6xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Explore the Operating System</h2>
          <p className="text-gray-500 text-sm font-medium">Click on a module below to inspect the interface details</p>
        </div>

        <div className="flex justify-center gap-2 border-b border-gray-100 pb-3 mb-8">
          {['treasury', 'journal', 'coach'].map((feature) => (
            <button
              key={feature}
              onClick={() => setActiveFeature(feature)}
              className={`px-4 py-2 text-xs font-semibold uppercase tracking-wider rounded-lg transition-all ${
                activeFeature === feature 
                  ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500' 
                  : 'text-gray-500 hover:text-gray-800'
              }`}
            >
              {feature} module
            </button>
          ))}
        </div>

        {/* Dynamic Display Panel */}
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6 min-h-[300px] flex flex-col md:flex-row items-center gap-8">
          <div className="flex-1 space-y-4 text-left">
            {activeFeature === 'treasury' && (
              <>
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">
                  <Landmark className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">Double-Entry Treasury Ledger</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  No more wondering where your funds are sitting. Keep a crystal clear record of bank deposit flows, broker capital withdrawals, and unallocated reserve yields.
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-emerald-700">
                  <span>Sankey Flows</span>
                  <span>•</span>
                  <span>Ledger Trails</span>
                  <span>•</span>
                  <span>Capital Allocation</span>
                </div>
              </>
            )}
            
            {activeFeature === 'journal' && (
              <>
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">
                  <BookOpen className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">Luxurious Trade Journaling</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Log entries, exit targets, risk levels, screenshots, predominant emotions, and trade mistakes in a fully searchable database with lightning filters.
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-emerald-700">
                  <span>Ctrl+K Importer</span>
                  <span>•</span>
                  <span>Fuzzy Filters</span>
                  <span>•</span>
                  <span>Emotion Auditing</span>
                </div>
              </>
            )}

            {activeFeature === 'coach' && (
              <>
                <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center text-emerald-700">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-bold text-gray-800">AI Risk Coach & Reviewer</h3>
                <p className="text-sm text-gray-500 leading-relaxed">
                  Get daily, weekly, and monthly reports identifying psychological traps. The AI Coach acts as your trading partner, helping you audit rules and eliminate habits.
                </p>
                <div className="flex items-center gap-4 text-xs font-semibold text-emerald-700">
                  <span>Revenge Flags</span>
                  <span>•</span>
                  <span>Discipline Index</span>
                  <span>•</span>
                  <span>Rule Checklists</span>
                </div>
              </>
            )}
          </div>
          
          <div className="w-full md:w-1/2 border border-gray-200/80 rounded-xl bg-white p-5 shadow-lg space-y-4">
            {activeFeature === 'treasury' && (
              <div className="space-y-3 text-left">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Treasury Balances</span>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs font-medium text-gray-700">HDFC Primary Savings</span>
                  <span className="text-xs font-bold text-gray-900">₹35,00,000</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100">
                  <span className="text-xs font-medium text-gray-700">Central Trading Reserve</span>
                  <span className="text-xs font-bold text-gray-900">₹5,00,000</span>
                </div>
                <div className="flex justify-between items-center py-2 border-b border-gray-100 text-emerald-700">
                  <span className="text-xs font-medium">Zerodha Kite Demat</span>
                  <span className="text-xs font-bold">₹12,50,000</span>
                </div>
                <div className="p-3 bg-gray-50 rounded-lg border border-gray-200/60 mt-4 flex items-center justify-between text-xs text-gray-500">
                  <span>Total Capital Assets</span>
                  <span className="font-bold text-gray-800">₹62,35,000</span>
                </div>
              </div>
            )}

            {activeFeature === 'journal' && (
              <div className="space-y-3 text-left">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Recent Journal Entries</span>
                <div className="space-y-2">
                  <div className="p-2 border border-gray-200/60 rounded-lg flex items-center justify-between hover:border-emerald-500/30 transition-all">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-800">RELIANCE</span>
                        <span className="text-[9px] bg-emerald-50 text-emerald-700 px-1 rounded font-bold">BUY</span>
                      </div>
                      <span className="text-[10px] text-gray-400">Momentum Breakout</span>
                    </div>
                    <span className="text-xs font-bold text-emerald-600">+₹3,500</span>
                  </div>
                  <div className="p-2 border border-gray-200/60 rounded-lg flex items-center justify-between hover:border-emerald-500/30 transition-all">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-bold text-gray-800">TCS</span>
                        <span className="text-[9px] bg-red-50 text-red-600 px-1 rounded font-bold">SELL</span>
                      </div>
                      <span className="text-[10px] text-gray-400">Mean Reversion</span>
                    </div>
                    <span className="text-xs font-bold text-red-600">-₹1,500</span>
                  </div>
                </div>
              </div>
            )}

            {activeFeature === 'coach' && (
              <div className="space-y-3 text-left">
                <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Active Coach Warnings</span>
                <div className="p-3 bg-red-50/50 border border-red-200/60 rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold text-red-700">
                    <span>Revenge Trading Alert</span>
                    <span className="text-[9px] font-normal uppercase text-gray-400">June 16</span>
                  </div>
                  <p className="text-[11px] text-gray-600 leading-relaxed">
                    You immediately flipped side on BANKNIFTY after a stop-loss. Avoid immediate entries post stop-outs.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ================== PRICING ================== */}
      <section id="pricing" className="py-20 bg-gray-50 border-t border-gray-100 px-6 md:px-12 text-center">
        <div className="max-w-6xl mx-auto">
          <div className="max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-extrabold text-gray-900 mb-3">Premium Plans Built for Growth</h2>
            <p className="text-gray-500 font-medium">Unlock capital intelligence, automated statement imports, and unlimited AI logs.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 max-w-3xl mx-auto gap-8">
            {/* Free Plan */}
            <div className="bg-white border border-gray-200/80 p-8 rounded-2xl text-left flex flex-col justify-between h-[420px] shadow-sm">
              <div>
                <span className="text-[10px] bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Standard</span>
                <h3 className="text-xl font-bold text-gray-800 mt-3">Free Ledger</h3>
                <p className="text-xs text-gray-400 mt-1">Perfect for getting started with capital logging.</p>
                <div className="text-3xl font-extrabold text-gray-900 mt-5">₹0 <span className="text-xs font-normal text-gray-400">/ forever</span></div>
                
                <ul className="space-y-2 mt-6 text-xs text-gray-500 font-medium">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Link up to 2 Broker accounts</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Track up to 3 Bank accounts</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Manual Trade Journaling</li>
                </ul>
              </div>
              <button 
                onClick={() => setShowLogin(true)} 
                className="w-full py-2.5 bg-gray-100 hover:bg-gray-200/60 rounded-xl text-center text-xs font-semibold text-gray-700 transition-all cursor-pointer"
              >
                Launch Workspace
              </button>
            </div>

            {/* Pro Plan */}
            <div className="bg-white border-2 border-emerald-600 p-8 rounded-2xl text-left flex flex-col justify-between h-[420px] shadow-xl relative">
              <div className="absolute -top-3 right-6 bg-emerald-600 text-white text-[9px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shadow-sm">
                Recommended
              </div>
              <div>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">Trading OS</span>
                <h3 className="text-xl font-bold text-gray-800 mt-3">Active Trader Pro</h3>
                <p className="text-xs text-gray-400 mt-1">For serious traders seeking algorithmic behavioral analysis.</p>
                <div className="text-3xl font-extrabold text-gray-900 mt-5">₹1,999 <span className="text-xs font-normal text-gray-400">/ month</span></div>
                
                <ul className="space-y-2 mt-6 text-xs text-gray-500 font-medium">
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Unlimited Broker & Bank accounts</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Automated Indian statement import mapping</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Full AI Coach & psychological logs</li>
                  <li className="flex items-center gap-2"><Check className="w-4 h-4 text-emerald-600" /> Unlimited file storage screenshots</li>
                </ul>
              </div>
              <button 
                onClick={() => setShowLogin(true)} 
                className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-center text-xs font-semibold text-white shadow-md shadow-emerald-500/10 transition-all cursor-pointer"
              >
                Upgrade Workspace
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* ================== FAQ SECTION ================== */}
      <section id="faq" className="py-20 max-w-4xl mx-auto px-6">
        <h2 className="text-3xl font-extrabold text-gray-900 text-center mb-12">Frequently Asked Questions</h2>
        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = faqOpen === index;
            return (
              <div key={index} className="border border-gray-200/80 rounded-xl overflow-hidden bg-white">
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full flex justify-between items-center p-4 text-left font-bold text-sm text-gray-800 hover:bg-gray-50/50 transition-all"
                >
                  <span>{faq.q}</span>
                  <ChevronsUpDown className="w-4 h-4 text-gray-400 flex-shrink-0 ml-4" />
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs leading-relaxed text-gray-500 border-t border-gray-100 pt-2">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ================== FOOTER ================== */}
      <footer className="mt-auto border-t border-gray-100 bg-white py-12 px-6 md:px-12 text-center text-xs text-gray-400 max-w-7xl w-full mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-md bg-emerald-600 flex items-center justify-center text-white font-bold text-xs">
              Z
            </div>
            <span className="font-bold text-gray-700 text-sm">ZellaOS™</span>
          </div>
          
          <div className="flex gap-8 text-[11px]">
            <a href="#features" className="hover:text-emerald-600 transition-colors">Features</a>
            <a href="#demo" className="hover:text-emerald-600 transition-colors">Demo</a>
            <a href="#pricing" className="hover:text-emerald-600 transition-colors">Pricing</a>
            <a href="#" className="hover:text-emerald-600 transition-colors">Terms of Service</a>
          </div>
        </div>
        
        <div className="border-t border-gray-100 my-6"></div>
        
        <p className="text-[10px]">
          © {new Date().getFullYear()} ZellaOS. All rights reserved. ZellaOS™ is a product of **Craact Technologies (OPC) Private Limited**. 
          Trading financial markets involves high risk. Past performance does not guarantee future results.
        </p>
      </footer>

      {/* ================== LOGIN POPUP DIALOG ================== */}
      <Dialog.Root open={showLogin} onOpenChange={setShowLogin}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-all duration-200" />
          <Dialog.Content className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-sm glass-modal p-6 rounded-2xl z-50 shadow-2xl outline-none text-left">
            <div className="flex justify-between items-center mb-5 pb-2 border-b border-gray-100">
              <Dialog.Title className="text-sm font-black text-gray-800 uppercase tracking-wider flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-emerald-600" /> Access Workspace
              </Dialog.Title>
              <Dialog.Close className="text-gray-400 hover:text-gray-600 p-1 hover:bg-gray-100/50 rounded-lg">
                <X className="w-4.5 h-4.5" />
              </Dialog.Close>
            </div>

            {loginError && (
              <div className="mb-4 p-2.5 bg-red-50 text-red-700 rounded-lg text-xs font-semibold">
                {loginError}
              </div>
            )}

            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Username or Email</label>
                <input
                  type="text"
                  required
                  placeholder="inamul or inamannkk@gmail.com"
                  className="w-full px-3 py-2 text-xs rounded-lg glass-input bg-white font-medium"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold text-gray-400 uppercase mb-1">Password</label>
                <input
                  type="password"
                  required
                  placeholder="Enter password"
                  className="w-full px-3 py-2 text-xs rounded-lg glass-input bg-white font-medium"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              {/* Helper credentials */}
              <div className="p-3 bg-emerald-50/50 border border-emerald-200/50 rounded-xl text-[10px] text-emerald-800 space-y-1 font-medium">
                <div className="font-bold uppercase tracking-wider text-[9px] text-emerald-900">Default Credentials</div>
                <div>Username: <code className="bg-emerald-100 px-1 rounded">inamul</code></div>
                <div>Email: <code className="bg-emerald-100 px-1 rounded">inamannkk@gmail.com</code></div>
                <div>Password: <code className="bg-emerald-100 px-1 rounded">zella2026</code></div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow-sm transition-all cursor-pointer text-center"
              >
                Sign In to ZellaOS™
              </button>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  );
}
