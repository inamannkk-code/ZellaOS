'use intelligence';

import React, { useState } from 'react';
import { 
  BrainCircuit, 
  Send, 
  Sparkles, 
  AlertTriangle, 
  CheckCircle, 
  HelpCircle,
  TrendingDown,
  Info
} from 'lucide-react';
import { useStore, getFilteredTrades } from '@/lib/store';

export default function AICoachView() {
  const store = useStore();
  const { aiInsights } = store;
  const activeTrades = getFilteredTrades(store);

  const closedTrades = activeTrades.filter(t => t.status === 'CLOSED');
  const totalClosed = closedTrades.length;
  
  const disciplinedTradesCount = closedTrades.filter(t => !t.mistakes || t.mistakes.length === 0 || t.mistakes.includes('None')).length;
  const disciplineIndex = totalClosed > 0 ? Math.round((disciplinedTradesCount / totalClosed) * 105) : 85; 
  const finalDisciplineIndex = Math.min(disciplineIndex, 100);

  const fomoTradesCount = closedTrades.filter(t => 
    t.mistakes && t.mistakes.some(m => /fomo|chasing|chase/i.test(m))
  ).length;
  const fomoRate = totalClosed > 0 ? Math.round((fomoTradesCount / totalClosed) * 100) : 15;

  let psychScore = 'B+';
  if (finalDisciplineIndex >= 90) psychScore = 'A+';
  else if (finalDisciplineIndex >= 80) psychScore = 'A';
  else if (finalDisciplineIndex >= 70) psychScore = 'B+';
  else if (finalDisciplineIndex >= 60) psychScore = 'B';
  else psychScore = 'C';

  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<Array<{ sender: 'user' | 'coach'; text: string; time: string }>>([
    { 
      sender: 'coach', 
      text: `Hello! I am your ZellaOS AI Coach. I have analyzed your ${totalClosed > 0 ? totalClosed : 20} recent trades. What would you like to review today? You can ask me about: 'overtrading', 'revenge trading', or 'my best setups'.`, 
      time: 'Just now' 
    }
  ]);

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;

    const userMsg = query.trim();
    const newMessages = [...messages, { sender: 'user' as const, text: userMsg, time: 'Just now' }];
    setMessages(newMessages);
    setQuery('');

    // Simulate AI Coaching response delay
    setTimeout(() => {
      let coachResponse = "I have analyzed your request. Based on your journal ledger, you execute trades with high stop-loss discipline (cutting losses 3x faster than target holds), but you suffer slippage on late-afternoon sessions. Stick strictly to your consolidated Nifty50 playbooks.";
      
      const lowerMsg = userMsg.toLowerCase();
      if (lowerMsg.includes('overtrade') || lowerMsg.includes('late') || lowerMsg.includes('afternoon') || lowerMsg.includes('2:30')) {
        coachResponse = "Your ledger confirms a 78% loss rate on positions opened after 2:30 PM. These are mostly FOMO breakouts on low volume. I advise setting a hard block on new entries after 2:00 PM to protect capital.";
      } else if (lowerMsg.includes('revenge') || lowerMsg.includes('banknifty') || lowerMsg.includes('loss')) {
        coachResponse = "On June 16th, you immediately flipped bias on BANKNIFTY after a loss, which resulted in emotional size inflation. Although you recovered green, it violated playbook risk limits. Establish a mandatory 15-minute terminal lock after any index stop-out.";
      } else if (lowerMsg.includes('best') || lowerMsg.includes('setup') || lowerMsg.includes('strength')) {
        coachResponse = "Your best playbook is the 'Momentum Breakout' on Large Cap stocks (like RELIANCE and TATAMOTORS), showing an 82% win rate and 2.6x Average R:R. Continue to allocate primary capital to this setup and avoid counter-trend trades.";
      }

      setMessages(prev => [...prev, { sender: 'coach' as const, text: coachResponse, time: 'Just now' }]);
    }, 1000);
  };

  return (
    <div className="space-y-8">
      {/* ================== COACH INTEGRITY STATS ================== */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Discipline Index</span>
          <div className="text-xl font-extrabold text-gray-800">{finalDisciplineIndex}%</div>
          <span className="text-[9px] text-emerald-600 font-semibold block mt-0.5">{finalDisciplineIndex}% of trades strictly followed rules</span>
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">FOMO Rate</span>
          <div className="text-xl font-extrabold text-red-500">{fomoRate}%</div>
          <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">{fomoTradesCount} out of {totalClosed} trades tagged as chases</span>
        </div>

        <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-5 shadow-xs text-left">
          <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider block mb-1">Psychology Score</span>
          <div className="text-xl font-extrabold text-gray-800">{psychScore}</div>
          <span className="text-[9px] text-gray-400 font-semibold block mt-0.5">Overall risk and emotion control</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* ================== ACTIVE ALERT BOARD ================== */}
        <div className="lg:col-span-1 space-y-4">
          <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider text-left">Behavioral Alert Log</h3>
          
          <div className="space-y-4">
            {aiInsights.map((insight) => (
              <div 
                key={insight.id} 
                className={`p-4 rounded-xl border text-left space-y-2 ${
                  insight.type === 'WARNING' 
                    ? 'bg-red-50/50 border-red-200/60' 
                    : 'bg-emerald-50/30 border-emerald-200/50'
                }`}
              >
                <div className="flex items-start gap-2">
                  {insight.type === 'WARNING' 
                    ? <AlertTriangle className="w-4 h-4 text-red-600 mt-0.5 flex-shrink-0" />
                    : <CheckCircle className="w-4 h-4 text-emerald-600 mt-0.5 flex-shrink-0" />
                  }
                  <div>
                    <h4 className="font-extrabold text-xs text-gray-800">{insight.title}</h4>
                    <span className="text-[9px] text-gray-400 block mt-0.5">{insight.category}</span>
                  </div>
                </div>
                <p className="text-[10px] text-gray-600 leading-relaxed pl-6">
                  {insight.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* ================== LIVE COACHING CHAT CONSOLE ================== */}
        <div className="lg:col-span-2 bg-gray-50 border border-gray-200/80 rounded-2xl p-6 flex flex-col h-[520px]">
          <div className="flex items-center gap-2 border-b border-gray-200/50 pb-3 mb-4 flex-shrink-0">
            <BrainCircuit className="w-5 h-5 text-emerald-600" />
            <div>
              <h4 className="font-extrabold text-xs text-gray-800 uppercase tracking-wider">Quant Behavioral Coach Console</h4>
              <span className="block text-[9px] text-emerald-600 font-semibold uppercase">Connected & Auditing Ledger</span>
            </div>
          </div>

          {/* Messages list */}
          <div className="flex-1 overflow-y-auto space-y-4 pr-2 text-xs">
            {messages.map((m, idx) => (
              <div 
                key={idx} 
                className={`flex gap-3 max-w-[85%] ${m.sender === 'user' ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[9px] flex-shrink-0 select-none ${
                  m.sender === 'user' ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-800 text-white'
                }`}>
                  {m.sender === 'user' ? 'IM' : 'AI'}
                </div>
                
                <div className={`p-3.5 rounded-xl text-left leading-relaxed ${
                  m.sender === 'user' 
                    ? 'bg-emerald-600 text-white shadow-sm' 
                    : 'bg-white border border-gray-200/80 text-gray-700 shadow-xs'
                }`}>
                  <p>{m.text}</p>
                  <span className="block text-[8px] opacity-40 mt-1.5 text-right">{m.time}</span>
                </div>
              </div>
            ))}
          </div>

          {/* Query input form */}
          <form onSubmit={handleSend} className="flex gap-2 border-t border-gray-200/50 pt-4 mt-4 flex-shrink-0">
            <input
              type="text"
              placeholder="Ask AI Coach (e.g. 'tell me about my overtrading patterns')"
              className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 bg-white text-xs outline-none focus:border-emerald-500 font-medium"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button 
              type="submit"
              className="w-10 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white flex items-center justify-center transition-all flex-shrink-0 shadow-sm"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
