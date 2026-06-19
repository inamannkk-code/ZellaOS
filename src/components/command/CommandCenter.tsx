'use intelligence';

import React, { useState, useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Search, PlusCircle, ArrowLeftRight, Landmark, Briefcase, Target, FileUp, Sparkles, Navigation, X } from 'lucide-react';
import { useStore } from '@/lib/store';

interface CommandCenterProps {
  onNavigate: (tab: string) => void;
  openActionModal: (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal') => void;
}

export default function CommandCenter({ onNavigate, openActionModal }: CommandCenterProps) {
  const { commandCenterOpen: isOpen, setCommandCenterOpen: setIsOpen } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  // Toggle command center on Ctrl+K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        setIsOpen(!isOpen);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, setIsOpen]);

  const items = [
    // Quick Actions
    { icon: PlusCircle, label: 'Add Trade', category: 'Actions', action: () => { openActionModal('trade'); setIsOpen(false); } },
    { icon: ArrowLeftRight, label: 'Transfer Funds', category: 'Actions', action: () => { openActionModal('transfer'); setIsOpen(false); } },
    { icon: Landmark, label: 'Add Bank Account', category: 'Actions', action: () => { openActionModal('bank'); setIsOpen(false); } },
    { icon: Briefcase, label: 'Add Broker', category: 'Actions', action: () => { openActionModal('broker'); setIsOpen(false); } },
    { icon: Target, label: 'Create Goal', category: 'Actions', action: () => { openActionModal('goal'); setIsOpen(false); } },
    // Navigation
    { icon: Navigation, label: 'Go to Dashboard', category: 'Navigation', action: () => { onNavigate('dashboard'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Treasury', category: 'Navigation', action: () => { onNavigate('treasury'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Brokers', category: 'Navigation', action: () => { onNavigate('brokers'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Journal', category: 'Navigation', action: () => { onNavigate('journal'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Analytics', category: 'Navigation', action: () => { onNavigate('analytics'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Goals', category: 'Navigation', action: () => { onNavigate('goals'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to File Vault', category: 'Navigation', action: () => { onNavigate('vault'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Playbooks', category: 'Navigation', action: () => { onNavigate('playbooks'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to AI Coach', category: 'Navigation', action: () => { onNavigate('ai-coach'); setIsOpen(false); } },
    { icon: Navigation, label: 'Go to Settings', category: 'Navigation', action: () => { onNavigate('settings'); setIsOpen(false); } },
  ];

  const filteredItems = items.filter(item =>
    item.label.toLowerCase().includes(searchQuery.toLowerCase()) ||
    item.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Key navigation in Raycast list
  useEffect(() => {
    const handleListKeys = (e: KeyboardEvent) => {
      if (!isOpen) return;
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredItems[selectedIndex]) {
          filteredItems[selectedIndex].action();
        }
      } else if (e.key === 'Escape') {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleListKeys);
    return () => window.removeEventListener('keydown', handleListKeys);
  }, [isOpen, filteredItems, selectedIndex, setIsOpen]);

  // Group items by category for rendering
  const categories = Array.from(new Set(filteredItems.map(i => i.category)));

  return (
    <Dialog.Root open={isOpen} onOpenChange={setIsOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 transition-all duration-200" />
        <Dialog.Content className="fixed top-[20%] left-1/2 -translate-x-1/2 w-full max-w-xl glass-modal rounded-xl overflow-hidden z-50 outline-none flex flex-col max-h-[500px]">
          {/* Header Search input */}
          <div className="flex items-center px-4 py-3.5 border-b border-gray-200/80">
            <Search className="w-5 h-5 text-gray-400 mr-3 flex-shrink-0" />
            <input
              type="text"
              placeholder="Search actions, files, routes... (Use Arrow keys + Enter)"
              className="w-full bg-transparent border-0 outline-none text-gray-800 placeholder-gray-400 text-[15px] focus:ring-0 focus:outline-none"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setSelectedIndex(0);
              }}
              autoFocus
            />
            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600 p-0.5 rounded-md hover:bg-gray-100/50">
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* List contents */}
          <div ref={listRef} className="overflow-y-auto flex-1 p-2 space-y-3">
            {filteredItems.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-gray-400 text-sm">
                <Sparkles className="w-8 h-8 text-gray-300 mb-2 animate-pulse" />
                No results found for &ldquo;{searchQuery}&rdquo;
              </div>
            ) : (
              categories.map(category => {
                const categoryItems = filteredItems.filter(i => i.category === category);
                return (
                  <div key={category} className="space-y-1">
                    <div className="text-[11px] font-semibold text-gray-400 px-3 py-1 uppercase tracking-wider">
                      {category}
                    </div>
                    {categoryItems.map((item) => {
                      const absoluteIndex = filteredItems.indexOf(item);
                      const isSelected = absoluteIndex === selectedIndex;
                      const Icon = item.icon;
                      
                      return (
                        <button
                          key={item.label}
                          onClick={item.action}
                          className={`w-full flex items-center px-3 py-2.5 rounded-lg text-left text-sm transition-all duration-150 ${
                            isSelected
                              ? 'bg-emerald-50 text-emerald-800 font-medium border-l-2 border-emerald-500 pl-2.5 shadow-sm'
                              : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                          }`}
                        >
                          <Icon className={`w-4 h-4 mr-3 ${isSelected ? 'text-emerald-600' : 'text-gray-400'}`} />
                          <span className="flex-1">{item.label}</span>
                          {isSelected && (
                            <span className="text-[10px] bg-emerald-100 text-emerald-700 px-1.5 py-0.5 rounded uppercase font-semibold">
                              Enter
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
          
          {/* Footer keyboard info */}
          <div className="px-4 py-2 bg-gray-50/50 border-t border-gray-200/80 flex items-center justify-between text-[11px] text-gray-400">
            <div className="flex items-center gap-1.5">
              <span>Use</span>
              <span className="border border-gray-200 bg-white px-1 rounded shadow-sm font-mono">↑↓</span>
              <span>to navigate,</span>
              <span className="border border-gray-200 bg-white px-1 rounded shadow-sm font-mono">Enter</span>
              <span>to select</span>
            </div>
            <div>
              <span className="border border-gray-200 bg-white px-1 rounded shadow-sm font-mono">Esc</span>
              <span> to close</span>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
