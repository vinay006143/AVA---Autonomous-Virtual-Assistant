import React, { useState, useEffect, useRef } from 'react';
import { Sparkles, Play, Pause, RotateCcw, Target, ShieldAlert, CheckCircle2, TrendingUp, AlertCircle, Volume2 } from 'lucide-react';
import { Task, Bill, SmartNotification, TaskCategory } from '../types';
import { motion, AnimatePresence } from 'motion/react';

interface AICoachCardProps {
  userEmail: string;
  tasks: Task[];
  bills: Bill[];
  notifications: SmartNotification[];
  onAddTask: (title: string, priority: 'low' | 'medium' | 'high', category: TaskCategory) => void;
  onAddNotification: (title: string, message: string, type: 'task' | 'bill' | 'system' | 'rescue') => void;
}

export default function AICoachCard({
  userEmail,
  tasks,
  bills,
  notifications,
  onAddTask,
  onAddNotification
}: AICoachCardProps) {
  // Greeting based on time
  const [greeting, setGreeting] = useState('');
  const [briefing, setBriefing] = useState('');
  const [quickTaskTitle, setQuickTaskTitle] = useState('');
  const [quickCategory, setQuickCategory] = useState<TaskCategory>('personal');
  const [quickPriority, setQuickPriority] = useState<'low' | 'medium' | 'high'>('medium');

  // Focus Session state
  const [isFocusActive, setIsFocusActive] = useState(false);
  const [focusTimeLeft, setFocusTimeLeft] = useState(1500); // 25 min default
  const [focusMode, setFocusMode] = useState<'work' | 'break'>('work');
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const hr = new Date().getHours();
    const name = userEmail.split('@')[0];
    const capitalized = name.charAt(0).toUpperCase() + name.slice(1);
    
    if (hr < 12) {
      setGreeting(`Good morning, ${capitalized}! 🌅`);
    } else if (hr < 17) {
      setGreeting(`Good afternoon, ${capitalized}! ☀️`);
    } else {
      setGreeting(`Good evening, ${capitalized}! 🌙`);
    }
  }, [userEmail]);

  // Pomodoro timer effect
  useEffect(() => {
    if (isFocusActive) {
      timerRef.current = setInterval(() => {
        setFocusTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setIsFocusActive(false);
            
            // Focus finished actions
            const nextMode = focusMode === 'work' ? 'break' : 'work';
            const duration = nextMode === 'work' ? 1500 : 300;
            setFocusMode(nextMode);
            setFocusTimeLeft(duration);
            
            // Notify
            onAddNotification(
              focusMode === 'work' ? "Focus Session Completed! 🎉" : "Break Over, Time to Focus! 🚀",
              focusMode === 'work' ? "You completed a 25-minute Pomodoro session. Great job!" : "Your short break has ended. Let's get back to work.",
              'system'
            );
            
            // Speak alert
            try {
              const speakText = focusMode === 'work' 
                ? "Excellent job. You completed your focus session. Time for a well-deserved break!" 
                : "Your break is finished. Let's refocus on your tasks.";
              const utterance = new SpeechSynthesisUtterance(speakText);
              window.speechSynthesis.speak(utterance);
            } catch (e) {
              console.error(e);
            }
            return duration;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isFocusActive, focusMode]);

  const toggleFocus = () => {
    setIsFocusActive(!isFocusActive);
  };

  const resetFocus = () => {
    setIsFocusActive(false);
    setFocusMode('work');
    setFocusTimeLeft(1500);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60).toString().padStart(2, '0');
    const s = (seconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  };

  // Compute stats
  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const totalTasksCount = tasks.length;
  const productivityScore = totalTasksCount > 0 
    ? Math.round((completedTasksCount / totalTasksCount) * 100) 
    : 80;

  const urgentTasks = pendingTasks
    .filter(t => t.priority === 'high' || (t.dueDate && new Date(t.dueDate) <= new Date()))
    .slice(0, 2);

  const unpaidBills = bills.filter(b => b.status === 'unpaid');
  const totalBillAmount = unpaidBills.reduce((acc, curr) => acc + curr.amount, 0);

  // Generate dynamic briefings locally based on data to make it extremely responsive
  useEffect(() => {
    let msg = "";
    if (pendingTasks.length === 0) {
      msg = "Your workspace is exceptionally clean today! All tasks completed. Time to set new ambitious goals or enjoy a relaxed evening.";
    } else {
      const highTasks = pendingTasks.filter(t => t.priority === 'high');
      if (highTasks.length > 0) {
        msg = `You have ${highTasks.length} urgent tasks requiring your immediate attention today. Focus on completing "${highTasks[0].title}" first to maintain your progress.`;
      } else {
        msg = `You are on a steady roll! You have ${pendingTasks.length} pending items. Complete at least 2 medium-priority tasks to push your daily score to 90+.`;
      }
    }
    setBriefing(msg);
  }, [tasks]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTaskTitle.trim()) return;
    onAddTask(quickTaskTitle, quickPriority, quickCategory);
    setQuickTaskTitle('');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
      {/* 1. Daily Briefing & Insights */}
      <div id="ai-daily-briefing" className="lg:col-span-2 p-6 rounded-2xl bg-white shadow-sm border border-slate-200 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-2 mb-3">
            <span className="p-2 bg-indigo-50 text-indigo-600 rounded-xl">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </span>
            <h2 className="font-display text-xl font-semibold text-slate-800">{greeting}</h2>
          </div>
          
          <p className="text-slate-600 leading-relaxed mb-6 font-sans">
            {briefing}
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80">
              <span className="text-xs font-mono text-slate-400 block mb-1">TODAY'S MISSION</span>
              {urgentTasks.length > 0 ? (
                <div className="space-y-2">
                  {urgentTasks.map(t => (
                    <div key={t.id} className="flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-slate-700 line-clamp-1">{t.title}</p>
                        <span className="text-[10px] font-mono text-slate-400">Due {t.dueDate || 'Today'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm font-medium">All high-priority targets clear!</span>
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80">
              <span className="text-xs font-mono text-slate-400 block mb-1">FINANCIAL MANAGER</span>
              {unpaidBills.length > 0 ? (
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-lg font-semibold text-slate-800">${totalBillAmount.toFixed(2)}</span>
                    <p className="text-[10px] text-slate-500">{unpaidBills.length} unpaid obligations</p>
                  </div>
                  <span className="px-2 py-1 bg-amber-50 text-amber-700 text-[10px] rounded font-medium">
                    At Risk
                  </span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle2 className="w-4 h-4" />
                  <span className="text-sm font-medium">All financial bills clear!</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick Add Form */}
        <form onSubmit={handleQuickAdd} className="pt-4 border-t border-slate-200 flex flex-wrap gap-2 items-center">
          <input
            type="text"
            value={quickTaskTitle}
            onChange={(e) => setQuickTaskTitle(e.target.value)}
            placeholder="Add quick target... (e.g., Review slides)"
            className="flex-1 min-w-[200px] text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 bg-white"
          />
          
          <select
            value={quickCategory}
            onChange={(e) => setQuickCategory(e.target.value as any)}
            className="text-xs px-2 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="personal">Personal</option>
            <option value="work">Work</option>
            <option value="academic">Academic</option>
            <option value="health">Health</option>
            <option value="finance">Finance</option>
            <option value="leisure">Leisure</option>
            <option value="other">Other</option>
          </select>

          <select
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value as any)}
            className="text-xs px-2 py-2 rounded-xl border border-slate-200 bg-white"
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>

          <button
            type="submit"
            className="text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2 rounded-xl transition duration-150 cursor-pointer"
          >
            Add Target
          </button>
        </form>
      </div>

      {/* 2. Focus Station & Productivity Stats */}
      <div id="ai-focus-station" className="p-6 rounded-2xl bg-white shadow-sm border border-slate-200 flex flex-col justify-between">
        <div className="text-center">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-mono text-slate-400 uppercase tracking-wider">FOCUS STATION</span>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-medium ${
              focusMode === 'work' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'
            }`}>
              {focusMode === 'work' ? 'DEEP WORK' : 'RECOVERY'}
            </span>
          </div>

          <div className="relative inline-flex items-center justify-center my-2">
            {/* SVG Progress Circle */}
            <svg className="w-36 h-36 transform -rotate-90">
              <circle
                cx="72"
                cy="72"
                r="64"
                className="stroke-slate-100"
                strokeWidth="6"
                fill="transparent"
              />
              <motion.circle
                cx="72"
                cy="72"
                r="64"
                className={`${focusMode === 'work' ? 'stroke-indigo-500' : 'stroke-emerald-500'}`}
                strokeWidth="6"
                fill="transparent"
                strokeDasharray={2 * Math.PI * 64}
                animate={{
                  strokeDashoffset: (2 * Math.PI * 64) * (1 - focusTimeLeft / (focusMode === 'work' ? 1500 : 300))
                }}
                transition={{ duration: 0.5, ease: 'linear' }}
              />
            </svg>
            <div className="absolute text-center">
              <span className="font-display text-3xl font-bold text-slate-800 block leading-none">
                {formatTime(focusTimeLeft)}
              </span>
              <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest mt-1 block">
                {isFocusActive ? 'active' : 'paused'}
              </span>
            </div>
          </div>

          <div className="flex justify-center gap-3 mt-4">
            <button
              onClick={toggleFocus}
              className={`p-3 rounded-full text-white shadow-sm transition-transform active:scale-95 cursor-pointer ${
                isFocusActive 
                  ? 'bg-rose-500 hover:bg-rose-600' 
                  : (focusMode === 'work' ? 'bg-indigo-600 hover:bg-indigo-700' : 'bg-emerald-600 hover:bg-emerald-700')
              }`}
            >
              {isFocusActive ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 ml-0.5" />}
            </button>

            <button
              onClick={resetFocus}
              className="p-3 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-full transition-transform active:scale-95 cursor-pointer"
              title="Reset Session"
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mini Meter */}
        <div className="mt-6 pt-4 border-t border-slate-200">
          <div className="flex justify-between text-xs text-slate-500 mb-1.5">
            <span>Productivity Score</span>
            <span className="font-semibold text-slate-700">{productivityScore}%</span>
          </div>
          <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
            <div 
              className="bg-indigo-500 h-full rounded-full transition-all duration-500" 
              style={{ width: `${productivityScore}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
