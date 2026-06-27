import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  HelpCircle, 
  PlusCircle, 
  MessageSquare, 
  Bot, 
  User, 
  Send, 
  Activity, 
  UserCheck, 
  FileText,
  Loader2
} from 'lucide-react';
import { useStore } from '@/lib/store';
import { io, Socket } from 'socket.io-client';

interface FAQItem {
  id: string;
  category: string;
  question: string;
  answer: string;
}

interface SupportTicket {
  id: string;
  ticketId: string;
  subject: string;
  category: string;
  priority: string;
  description: string;
  status: string;
  assignedAgent?: string;
  createdTime: string;
}

interface SupportMessage {
  id: string;
  ticketId: string;
  senderId: string;
  senderType: 'USER' | 'AGENT' | 'AI';
  senderName: string;
  messageText: string;
  timestamp: string;
}

export default function SupportView() {
  const { currentUser } = useStore();
  const [supportTab, setSupportTab] = useState<'faq' | 'tickets' | 'chat' | 'bot'>('faq');

  // FAQ states
  const [faqs, setFaqs] = useState<FAQItem[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [faqLoading, setFaqLoading] = useState(false);

  // Tickets states
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [ticketsLoading, setTicketsLoading] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  // Create Ticket Form fields
  const [subject, setSubject] = useState('');
  const [category, setCategory] = useState('GENERAL');
  const [priority, setPriority] = useState('LOW');
  const [description, setDescription] = useState('');
  const [createMessage, setCreateMessage] = useState('');

  const getAutoPriority = (cat: string) => {
    switch (cat) {
      case 'GENERAL': return 'LOW';
      case 'BROKER_SYNC': return 'MEDIUM';
      case 'BILLING': return 'HIGH';
      case 'BUG': return 'CRITICAL';
      default: return 'LOW';
    }
  };
  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
    setPriority(getAutoPriority(cat));
  };

  // Live Chat States
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);
  const [chatMessages, setChatMessages] = useState<SupportMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [agentTyping, setAgentTyping] = useState(false);
  
  // AI Bot Assistant States
  const [botMessages, setBotMessages] = useState<any[]>([
    { sender: 'AI', text: 'Hello! I am your Zella OS assistant. How can I help you with broker connectivity, billing, or trade logs today?', time: new Date().toLocaleTimeString() }
  ]);
  const [botInput, setBotInput] = useState('');
  const [botLoading, setBotLoading] = useState(false);
  const [canEscalate, setCanEscalate] = useState(false);

  // Socket reference
  const socketRef = useRef<Socket | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Load FAQ on mount
  useEffect(() => {
    setFaqLoading(true);
    fetch('/api/support/faq')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setFaqs(data.faq);
        }
      })
      .catch(err => console.error('Failed to load FAQs:', err))
      .finally(() => setFaqLoading(false));
  }, []);

  // Load User Tickets
  const fetchTickets = () => {
    setTicketsLoading(true);
    fetch('/api/support/tickets')
      .then(res => res.json())
      .then(data => {
        if (data.success) {
          setTickets(data.tickets);
        }
      })
      .catch(err => console.error('Failed to fetch support tickets:', err))
      .finally(() => setTicketsLoading(false));
  };

  useEffect(() => {
    if (supportTab === 'tickets' || supportTab === 'chat') {
      fetchTickets();
    }
  }, [supportTab]);

  // Connect socket when chat ticket is opened
  useEffect(() => {
    if (!selectedTicket) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      return;
    }

    // Connect to WebSocket gateway
    const socket = io('http://localhost:3001');
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log(`Connected to WebSocket for support chat. Joining room ticket_${selectedTicket.id}`);
      socket.emit('join_room', selectedTicket.id);
    });

    // Receive message
    socket.on('chat_message', (msg: SupportMessage) => {
      setChatMessages(prev => {
        if (prev.some(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      setAgentTyping(false);
    });

    // Receive typing state
    socket.on('typing_state', (data: { senderName: string; isTyping: boolean }) => {
      if (data.senderName !== currentUser?.username) {
        setAgentTyping(data.isTyping);
      }
    });

    // Receive agent assignment transfer
    socket.on('agent_assigned', (data: { agentName: string }) => {
      // Refresh ticket details
      setSelectedTicket(prev => prev ? { ...prev, assignedAgent: data.agentName } : null);
    });

    // Fetch message history from DB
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
  }, [selectedTicket, currentUser]);

  // Auto-scroll chat message log
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, botMessages, agentTyping]);

  // Submit support ticket
  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateMessage('');
    if (!subject.trim() || !description.trim()) return;

    // Attach system/browser diagnostics
    const diagnostics = {
      userAgent: navigator.userAgent,
      screenWidth: window.screen.width,
      screenHeight: window.screen.height,
      localTime: new Date().toString(),
      osVersion: 'Windows'
    };

    try {
      const res = await fetch('/api/support/tickets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subject,
          category,
          priority,
          description,
          browserDetails: JSON.stringify(diagnostics)
        })
      });
      const data = await res.json();
      if (data.success) {
        setSubject('');
        setDescription('');
        setShowCreateForm(false);
        setCreateMessage('Ticket logged successfully! Our agents will contact you shortly.');
        fetchTickets();
        
        // Open the newly created ticket directly
        setSelectedTicket(data.ticket);
        setSupportTab('chat');
      } else {
        setCreateMessage(`Error: ${data.error}`);
      }
    } catch (err) {
      setCreateMessage('Failed to connect to ticketing system.');
    }
  };

  // Send message in Live Chat
  const handleSendChatMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !selectedTicket) return;

    const messageText = chatInput;
    setChatInput('');

    // Emit stop typing
    socketRef.current?.emit('typing_state', { ticketId: selectedTicket.id, senderName: currentUser?.username, isTyping: false });
    setIsTyping(false);

    try {
      const res = await fetch('/api/support/chat/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticketId: selectedTicket.id,
          messageText,
          senderType: 'USER',
          senderName: currentUser?.username || currentUser?.email
        })
      });
      const data = await res.json();
      if (data.success) {
        // Optimistic update handled by socket broadcast, but update locally if socket failed
        setChatMessages(prev => {
          if (prev.some(m => m.id === data.message.id)) return prev;
          return [...prev, data.message];
        });
      }
    } catch (err) {
      console.error('Failed to post support chat message:', err);
    }
  };

  const handleChatInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setChatInput(e.target.value);
    if (!selectedTicket) return;

    if (!isTyping) {
      setIsTyping(true);
      socketRef.current?.emit('typing_state', { ticketId: selectedTicket.id, senderName: currentUser?.username, isTyping: true });
    }

    // Debounce stop typing
    const timeoutId = setTimeout(() => {
      socketRef.current?.emit('typing_state', { ticketId: selectedTicket.id, senderName: currentUser?.username, isTyping: false });
      setIsTyping(false);
    }, 2000);

    return () => clearTimeout(timeoutId);
  };

  // Chat with AI assistant
  const handleSendBotMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!botInput.trim()) return;

    const userText = botInput;
    setBotInput('');
    setBotMessages(prev => [...prev, { sender: 'USER', text: userText, time: new Date().toLocaleTimeString() }]);
    setBotLoading(true);

    try {
      const res = await fetch('/api/support/ai-assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messageText: userText })
      });
      const data = await res.json();
      if (data.success) {
        setBotMessages(prev => [...prev, { sender: 'AI', text: data.answer, time: new Date().toLocaleTimeString() }]);
        if (data.escalate) {
          setCanEscalate(true);
        }
      }
    } catch (err) {
      setBotMessages(prev => [...prev, { sender: 'AI', text: 'Connection failed. Please retry your request.', time: new Date().toLocaleTimeString() }]);
    } finally {
      setBotLoading(false);
    }
  };

  // Filter FAQs
  const filteredFaqs = faqs.filter(faq => 
    faq.question.toLowerCase().includes(searchQuery.toLowerCase()) || 
    faq.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
    faq.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="bg-white border border-gray-200/80 rounded-2xl p-6 min-h-[500px] shadow-sm select-none">
      
      {/* Top Tabs */}
      <div className="flex flex-wrap gap-2 mb-6 border-b border-gray-100 pb-3">
        <button
          onClick={() => setSupportTab('faq')}
          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
            supportTab === 'faq' ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <HelpCircle className="w-4 h-4" /> Help Center FAQs
        </button>
        <button
          onClick={() => setSupportTab('tickets')}
          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
            supportTab === 'tickets' ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <FileText className="w-4 h-4" /> My Support Tickets
        </button>
        <button
          onClick={() => setSupportTab('bot')}
          className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
            supportTab === 'bot' ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500' : 'text-gray-500 hover:text-gray-700'
          }`}
        >
          <Bot className="w-4 h-4" /> Zella AI Bot
        </button>
        {selectedTicket && (
          <button
            onClick={() => setSupportTab('chat')}
            className={`px-4 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all flex items-center gap-1.5 ${
              supportTab === 'chat' ? 'bg-emerald-50 text-emerald-800 border-l-2 border-emerald-500' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <MessageSquare className="w-4 h-4 animate-pulse" /> Active Ticket Chat ({selectedTicket.ticketId})
          </button>
        )}
      </div>

      {/* --------------------- TAB 1: FAQ KNOWLEDGE BASE --------------------- */}
      {supportTab === 'faq' && (
        <div className="space-y-6 text-left">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search Knowledge Base articles by topic..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-emerald-600 text-xs font-medium outline-none transition-all"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {faqLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredFaqs.length > 0 ? (
                filteredFaqs.map((faq) => (
                  <div key={faq.id} className="p-4 border border-gray-200/80 rounded-xl bg-gray-50/50 hover:bg-white hover:shadow-md transition-all duration-300 space-y-2">
                    <span className="text-[9px] bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded font-bold uppercase tracking-wider">{faq.category}</span>
                    <h4 className="text-xs font-bold text-gray-800">{faq.question}</h4>
                    <p className="text-[11px] text-gray-500 leading-relaxed font-medium">{faq.answer}</p>
                  </div>
                ))
              ) : (
                <p className="text-xs text-gray-400 col-span-2 text-center py-8">No help articles found matching your query.</p>
              )}
            </div>
          )}

          <div className="p-5 border border-emerald-100 bg-emerald-50/30 rounded-2xl flex flex-col sm:flex-row justify-between items-center gap-4 mt-8">
            <div className="space-y-0.5">
              <h4 className="text-xs font-bold text-gray-800">Still need help with your ZellaOS Workspace?</h4>
              <p className="text-[10px] text-gray-500 font-medium">Log a secure diagnostics-attaching ticket or connect with Zella AI.</p>
            </div>
            <button
              onClick={() => setSupportTab('tickets')}
              className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow-sm transition-all cursor-pointer flex items-center gap-1"
            >
              <PlusCircle className="w-3.5 h-3.5" /> Submit Support Ticket
            </button>
          </div>
        </div>
      )}

      {/* --------------------- TAB 2: SECURE TICKETS LIST --------------------- */}
      {supportTab === 'tickets' && (
        <div className="space-y-6 text-left">
          
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-black text-gray-800 uppercase tracking-wider">Workspace Tickets Log</h3>
            <button
              onClick={() => setShowCreateForm(!showCreateForm)}
              className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg cursor-pointer transition-all shadow-sm"
            >
              {showCreateForm ? 'Cancel Ticket' : 'Create Support Ticket'}
            </button>
          </div>

          {createMessage && (
            <div className="p-3 bg-emerald-550/10 border border-emerald-250 text-emerald-800 rounded-xl text-xs font-medium">
              {createMessage}
            </div>
          )}

          {/* Create Ticket Form */}
          {showCreateForm && (
            <form onSubmit={handleCreateTicket} className="p-5 border border-gray-200 rounded-xl bg-gray-50 space-y-4 max-w-xl">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-gray-400 uppercase">Category</label>
                  <select
                    className="w-full bg-white border border-gray-200 rounded-lg p-2 text-xs font-semibold outline-none focus:border-emerald-600 text-slate-800"
                    value={category}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                  >
                    <option value="GENERAL">General Support</option>
                    <option value="BROKER_SYNC">Broker Integration</option>
                    <option value="BILLING">Billing & Upgrade</option>
                    <option value="BUG">System Bug Report</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-[9px] font-bold text-gray-400 uppercase">Severity Priority</label>
                  <input
                    type="text"
                    disabled
                    className="w-full bg-gray-100 border border-gray-200 rounded-lg p-2 text-xs font-bold text-slate-500 outline-none select-none"
                    value={priority === 'CRITICAL' ? 'Critical - System Crash' :
                           priority === 'HIGH' ? 'High - Trade Blocking' :
                           priority === 'MEDIUM' ? 'Medium - Priority Query' :
                           'Low - Normal Request'}
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-gray-400 uppercase">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="Summarize the issue briefly..."
                  className="w-full bg-white border border-gray-200 focus:border-emerald-600 rounded-lg p-2 text-xs font-medium outline-none text-slate-800"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9px] font-bold text-gray-400 uppercase">Description & Reproduction Steps</label>
                <textarea
                  required
                  rows={4}
                  placeholder="Provide details about the issue. Screen size, browser, broker credentials details..."
                  className="w-full bg-white border border-gray-200 focus:border-emerald-600 rounded-lg p-2 text-xs font-medium outline-none text-slate-800"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                />
              </div>

              <div className="p-3 bg-gray-100 border border-gray-200 text-[10px] text-gray-500 rounded-lg flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                <span>By submitting, ZellaOS automatically gathers your screen resolution and browser details to help engineers resolve tickets.</span>
              </div>

              <button
                type="submit"
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-lg shadow-md cursor-pointer transition-all"
              >
                Log Ticket to Support Desk
              </button>
            </form>
          )}

          {/* Tickets list */}
          {ticketsLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
            </div>
          ) : (
            <div className="border border-gray-200 rounded-xl overflow-hidden">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-400 font-bold uppercase border-b border-gray-200">
                  <tr>
                    <th className="p-3">ID</th>
                    <th className="p-3">Subject</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Severity</th>
                    <th className="p-3">Agent</th>
                    <th className="p-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-medium">
                  {tickets.length > 0 ? (
                    tickets.map((t) => (
                      <tr 
                        key={t.id} 
                        onClick={() => {
                          setSelectedTicket(t);
                          setSupportTab('chat');
                        }}
                        className="hover:bg-gray-50 cursor-pointer transition-all"
                      >
                        <td className="p-3 font-bold text-gray-800 font-mono">{t.ticketId}</td>
                        <td className="p-3 max-w-[200px] truncate">{t.subject}</td>
                        <td className="p-3 text-gray-500">{t.category}</td>
                        <td className="p-3">
                          <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                            t.priority === 'CRITICAL' ? 'bg-red-100 text-red-700' :
                            t.priority === 'HIGH' ? 'bg-amber-100 text-amber-700' :
                            t.priority === 'MEDIUM' ? 'bg-blue-100 text-blue-700' :
                            'bg-gray-100 text-gray-700'
                          }`}>
                            {t.priority}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500 flex items-center gap-1">
                          <UserCheck className="w-3.5 h-3.5 text-emerald-600" /> {t.assignedAgent || 'Unassigned'}
                        </td>
                        <td className="p-3 text-right">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            t.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' :
                            t.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                            'bg-indigo-100 text-indigo-800'
                          }`}>
                            {t.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="p-6 text-center text-gray-400">You haven't submitted any tickets yet.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* --------------------- TAB 3: LIVE ACTIVE CHAT ROOM --------------------- */}
      {supportTab === 'chat' && selectedTicket && (
        <div className="grid grid-cols-1 md:grid-cols-4 border border-gray-200 rounded-2xl overflow-hidden min-h-[450px]">
          
          {/* Chat Metadata sidebar */}
          <div className="md:col-span-1 border-r border-gray-200 p-4 bg-gray-50 text-left space-y-4">
            <div>
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest block">Support Desk</span>
              <h3 className="text-sm font-black text-gray-800 font-mono mt-1">{selectedTicket.ticketId}</h3>
            </div>
            
            <div className="space-y-1">
              <span className="text-[9px] font-bold text-gray-400 uppercase block">Ticket Subject</span>
              <p className="text-xs font-semibold text-gray-700 leading-tight">{selectedTicket.subject}</p>
            </div>

            <div className="space-y-1">
              <span className="text-[9px] font-bold text-gray-400 uppercase block">Assigned Engineer</span>
              <p className="text-xs font-bold text-emerald-700 flex items-center gap-1.5 mt-0.5">
                <UserCheck className="w-4 h-4" /> {selectedTicket.assignedAgent || 'Queue allocation...'}
              </p>
            </div>

            <button 
              onClick={() => {
                setSelectedTicket(null);
                setSupportTab('tickets');
              }}
              className="w-full py-1.5 bg-white border border-gray-200 text-center text-xs font-bold rounded-lg text-gray-600 hover:bg-gray-100 cursor-pointer transition-all"
            >
              Back to Ticket Log
            </button>
          </div>

          {/* Active Chat dialog pane */}
          <div className="md:col-span-3 flex flex-col justify-between h-[450px]">
            
            {/* Messages Area */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-white text-left">
              {chatMessages.map((msg) => {
                const isMe = msg.senderType === 'USER';
                return (
                  <div key={msg.id} className={`flex gap-3.5 max-w-[85%] ${isMe ? 'ml-auto flex-row-reverse text-right' : 'mr-auto text-left'}`}>
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                      isMe ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {isMe ? 'U' : (msg.senderType === 'AI' ? 'AI' : 'AG')}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-gray-500">{msg.senderName}</span>
                        <span className="text-[9px] text-gray-400 font-normal">{new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                      <div className={`mt-1 p-2.5 rounded-2xl text-xs font-medium leading-relaxed ${
                        isMe ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-gray-150 text-gray-800 rounded-tl-none'
                      }`}>
                        {msg.messageText}
                      </div>
                    </div>
                  </div>
                );
              })}
              {agentTyping && (
                <div className="flex gap-2 text-[10px] text-gray-400 font-semibold animate-pulse italic pl-12">
                  Agent is typing a response...
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Chat message input bar */}
            <form onSubmit={handleSendChatMessage} className="p-3 border-t border-gray-100 bg-gray-50/50 flex gap-2">
              <input
                type="text"
                placeholder="Type your reply to the help desk..."
                className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-medium outline-none focus:border-emerald-600 text-slate-800"
                value={chatInput}
                onChange={handleChatInputChange}
              />
              <button
                type="submit"
                className="p-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white shadow-md cursor-pointer transition-all"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* --------------------- TAB 4: CHAT WITH AI BOT --------------------- */}
      {supportTab === 'bot' && (
        <div className="flex flex-col justify-between h-[450px] border border-gray-200 rounded-2xl overflow-hidden">
          
          {/* Chat Header */}
          <div className="h-12 border-b border-gray-200/80 bg-gray-50 flex items-center justify-between px-4 text-left">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-600 animate-pulse" />
              <div>
                <span className="text-xs font-black text-gray-800 uppercase tracking-wider block">Zella OS Assistant</span>
                <span className="text-[9px] text-gray-400 font-bold block leading-none">Automated Risk & Account Advisor</span>
              </div>
            </div>
            {canEscalate && (
              <button
                onClick={() => {
                  setSupportTab('tickets');
                  setShowCreateForm(true);
                  setSubject('Escalated Chat: AI assistant query help');
                  setDescription('Please describe the issue that Zella AI was unable to solve...');
                }}
                className="px-2.5 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold tracking-wider uppercase transition-all"
              >
                Escalate to Agent
              </button>
            )}
          </div>

          {/* Messages Area */}
          <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-white text-left">
            {botMessages.map((msg, index) => {
              const isMe = msg.sender === 'USER';
              return (
                <div key={index} className={`flex gap-3 max-w-[80%] ${isMe ? 'ml-auto flex-row-reverse text-right' : 'mr-auto text-left'}`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                    isMe ? 'bg-emerald-100 text-emerald-700' : 'bg-indigo-100 text-indigo-700'
                  }`}>
                    {isMe ? 'U' : 'AI'}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-gray-500">{isMe ? 'You' : 'Zella OS AI'}</span>
                      <span className="text-[9px] text-gray-400 font-normal">{msg.time}</span>
                    </div>
                    <div className={`mt-1 p-2.5 rounded-2xl text-xs font-medium leading-relaxed ${
                      isMe ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-[#eef2f6] text-gray-800 rounded-tl-none border border-gray-200/40'
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                </div>
              );
            })}
            {botLoading && (
              <div className="flex gap-2 text-[10px] text-gray-400 font-semibold animate-pulse italic pl-12">
                Zella Bot is thinking...
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Message input */}
          <form onSubmit={handleSendBotMessage} className="p-3 border-t border-gray-100 bg-gray-50/50 flex gap-2">
            <input
              type="text"
              placeholder="Ask me how to link Kite, calculate win rates, or billing cycles..."
              className="flex-1 bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-medium outline-none focus:border-emerald-600 text-slate-800"
              value={botInput}
              onChange={(e) => setBotInput(e.target.value)}
            />
            <button
              type="submit"
              className="p-2.5 bg-emerald-600 hover:bg-emerald-700 rounded-xl text-white shadow-md cursor-pointer transition-all"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

    </div>
  );
}
