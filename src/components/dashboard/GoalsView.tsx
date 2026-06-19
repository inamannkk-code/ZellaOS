'use intelligence';

import React from 'react';
import { 
  Target, 
  Plus, 
  CheckCircle, 
  Award, 
  TrendingUp, 
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useStore } from '@/lib/store';

interface GoalsViewProps {
  openActionModal: (type: 'trade' | 'transfer' | 'bank' | 'broker' | 'goal') => void;
}

export default function GoalsView({ openActionModal }: GoalsViewProps) {
  const { goals } = useStore();

  const activeGoals = goals.filter(g => !g.isAchieved);
  const completedGoals = goals.filter(g => g.isAchieved);

  return (
    <div className="space-y-8">
      {/* ================== ACTIVE GOALS SECTION ================== */}
      <div>
        <div className="flex justify-between items-center mb-6">
          <div>
            <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider">Trading Milestones</h3>
            <p className="text-[10px] text-gray-400 font-medium">Keep track of your monthly, weekly, and yearly performance targets</p>
          </div>
          
          <button 
            onClick={() => openActionModal('goal')}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-[11px] font-bold text-gray-600 shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5 text-emerald-600" />
            <span>Create Goal</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {activeGoals.map((goal) => {
            const percent = Math.min(Math.round((goal.currentValue / goal.targetValue) * 100), 100);
            
            // Circular SVG calculations
            const radius = 36;
            const circumference = 2 * Math.PI * radius;
            const strokeDashoffset = circumference - (percent / 100) * circumference;

            return (
              <div key={goal.id} className="p-6 bg-gray-50 border border-gray-200/80 rounded-2xl flex items-center justify-between shadow-xs">
                <div className="space-y-3 flex-1 pr-4">
                  <div className="space-y-1">
                    <span className="text-[9px] bg-emerald-50 text-emerald-800 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                      {goal.timeframe} • {goal.type}
                    </span>
                    <h4 className="font-extrabold text-gray-800 text-sm mt-2">{goal.title}</h4>
                  </div>
                  
                  <div className="text-xs font-medium text-gray-500">
                    Progress: <span className="font-black text-gray-900">₹{goal.currentValue.toLocaleString('en-IN')}</span> / ₹{goal.targetValue.toLocaleString('en-IN')}
                  </div>

                  <div className="text-[10px] text-gray-400 font-medium">
                    Deadline: {goal.endDate}
                  </div>
                </div>

                {/* Circular progress bar */}
                <div className="relative w-24 h-24 flex items-center justify-center flex-shrink-0 select-none">
                  <svg className="w-20 h-20 transform -rotate-90">
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className="text-gray-200"
                      strokeWidth="6"
                      stroke="currentColor"
                      fill="transparent"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r={radius}
                      className="text-emerald-500 transition-all duration-500 ease-out"
                      strokeWidth="6"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      stroke="currentColor"
                      fill="transparent"
                    />
                  </svg>
                  <span className="absolute text-xs font-extrabold text-gray-800">{percent}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================== COMPLETED ACHIEVEMENTS SHOWCASE ================== */}
      <div className="bg-gray-50 border border-gray-200/80 rounded-2xl p-6">
        <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4 flex items-center gap-1.5">
          <Award className="w-4 h-4 text-emerald-600" /> Completed Achievements
        </h3>
        
        {completedGoals.length === 0 ? (
          <div className="p-8 text-center text-gray-400 text-xs font-medium">
            No goals completed yet this period. Keep executing your playbooks!
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedGoals.map((goal) => (
              <div key={goal.id} className="p-4 bg-white border border-gray-200/60 rounded-xl flex items-center gap-3">
                <CheckCircle className="w-8 h-8 text-emerald-600 bg-emerald-50 p-1.5 rounded-lg flex-shrink-0" />
                <div>
                  <h4 className="font-bold text-xs text-gray-800 flex items-center gap-1.5">
                    {goal.title}
                    <Sparkles className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
                  </h4>
                  <p className="text-[10px] text-gray-400 font-semibold mt-0.5">
                    Target exceeded (Current: ₹{goal.currentValue.toLocaleString('en-IN')})
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
