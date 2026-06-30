import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Check, Plus, Calendar, ChevronLeft, ChevronRight, 
  BarChart3, Clock, Zap, Target, Search, MoreVertical, 
  Smile, ShieldCheck, Flame, ArrowRight, BrainCircuit, Play, Pause, RotateCcw
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, CartesianGrid } from 'recharts';
import { Task, Habit, Bill, TaskCategory, TaskPriority, ScheduleBlock } from '../types';

interface HomeDashboardProps {
  tasks: Task[];
  onToggleTask: (taskId: string) => void;
  onAddTask: (task: { title: string; category: TaskCategory; priority: TaskPriority; dueDate: string; estimatedTime: number }) => void;
  onOptimizeDay: () => void;
  habits: Habit[];
  bills: Bill[];
  userName: string;
  scheduleBlocks: ScheduleBlock[];
}

export default function HomeDashboard({
  tasks,
  onToggleTask,
  onAddTask,
  onOptimizeDay,
  habits,
  bills,
  userName,
  scheduleBlocks
}: HomeDashboardProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [customCategories] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('custom_task_categories');
      if (saved) {
        try { return JSON.parse(saved); } catch (e) {}
      }
    }
    return ['personal', 'work', 'marketing', 'operation', 'academic', 'health', 'finance', 'leisure', 'other'];
  });
  const [taskFilter, setTaskFilter] = useState<string>('all');
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<Date>(new Date());

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Compute stats
  const todayStr = new Date().toISOString().split('T')[0];
  const pendingTasksTodayCount = tasks.filter(t => t.status === 'pending' && t.dueDate === todayStr).length;
  
  // Meetings count (Schedule blocks that are 'work' for selectedCalendarDate)
  const selDateStr = selectedCalendarDate.toISOString().split('T')[0];
  const meetingsCount = scheduleBlocks.filter(b => b.date === todayStr && b.category === 'work').length;
  
  // Due soon count (tasks pending in next 3 days)
  const dueSoonCount = tasks.filter(t => {
    if (t.status !== 'pending') return false;
    const diff = new Date(t.dueDate).getTime() - new Date().getTime();
    const diffDays = Math.ceil(diff / (1000 * 60 * 60 * 24));
    return diffDays >= 0 && diffDays <= 3;
  }).length;

  // Productivity Score
  const totalTasksCount = tasks.length;
  const completedTasksCount = tasks.filter(t => t.status === 'completed').length;
  const productivityScore = totalTasksCount > 0 
    ? Math.round((completedTasksCount / totalTasksCount) * 100) 
    : 85;

  // Greeting based on hour
  const getGreeting = () => {
    const hr = new Date().getHours();
    if (hr < 12) return 'Good Morning';
    if (hr < 18) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Clickable week dates generator
  const getWeekDates = () => {
    const dates = [];
    const base = new Date();
    // Start of week (Sunday)
    const day = base.getDay();
    const sun = new Date(base);
    sun.setDate(base.getDate() - day);
    
    for (let i = 0; i < 7; i++) {
      const d = new Date(sun);
      d.setDate(sun.getDate() + i);
      dates.push(d);
    }
    return dates;
  };

  const weekDates = getWeekDates();

  // Filtered Tasks for Tasks Column
  const getFilteredTasks = () => {
    let list = [...tasks];
    
    // Text search filter
    if (searchQuery.trim() !== '') {
      list = list.filter(t => t.title.toLowerCase().includes(searchQuery.toLowerCase()) || t.description.toLowerCase().includes(searchQuery.toLowerCase()));
    }

    // Category / Type tabs
    if (taskFilter === 'habits') {
      list = list.filter(t => t.category === 'health' || t.category === 'personal');
    } else if (taskFilter !== 'all') {
      list = list.filter(t => t.category === taskFilter);
    }

    return list.slice(0, 8); // Limit to beautiful fit
  };

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;
    
    // Choose category based on selected tab or defaults
    let category: TaskCategory = 'work';
    if (customCategories.includes(taskFilter)) {
      category = taskFilter;
    } else if (taskFilter === 'personal') {
      category = 'personal';
    }
    
    onAddTask({
      title: newTaskTitle,
      category,
      priority: 'medium',
      dueDate: todayStr,
      estimatedTime: 30
    });
    setNewTaskTitle('');
  };

  // Data for Charts
  const priorityData = [
    { name: 'High', value: tasks.filter(t => t.priority === 'high').length || 4, color: '#f87171' },
    { name: 'Medium', value: tasks.filter(t => t.priority === 'medium').length || 6, color: '#fbbf24' },
    { name: 'Low', value: tasks.filter(t => t.priority === 'low').length || 3, color: '#34d399' }
  ];

  const categoryBreakdown = [
    { name: 'Work', value: tasks.filter(t => t.category === 'work').length || 5, color: '#6366f1' },
    { name: 'Personal', value: tasks.filter(t => t.category === 'personal').length || 3, color: '#14b8a6' },
    { name: 'Academic', value: tasks.filter(t => t.category === 'academic').length || 2, color: '#f59e0b' },
    { name: 'Others', value: tasks.filter(t => !['work', 'personal', 'academic'].includes(t.category)).length || 1, color: '#a855f7' }
  ];

  const trendData = [
    { name: 'Mon', Completed: 3 },
    { name: 'Tue', Completed: 5 },
    { name: 'Wed', Completed: 4 },
    { name: 'Thu', Completed: 8 },
    { name: 'Fri', Completed: 6 },
    { name: 'Sat', Completed: 9 },
    { name: 'Sun', Completed: completedTasksCount || 7 }
  ];

  // Specific day schedule timeline items
  const activeTimelineBlocks = scheduleBlocks.filter(b => b.date === selDateStr);

  return (
    <div className="space-y-6">
      {/* 3-column Bento layout on desktop, wraps beautifully on smaller viewports */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
        
        {/* ================= COLUMN 1: INTERACTIVE DASHBOARD DECK ================= */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[580px]">
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">Dashboard</h3>
              <div className="flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[10px] font-mono font-bold text-emerald-600 uppercase">Live Optimizer</span>
              </div>
            </div>

            {/* AI Welcome Greeting */}
            <div className="bg-gradient-to-br from-indigo-50/50 to-violet-50/50 border border-indigo-100/50 rounded-2xl p-4 relative overflow-hidden mb-5">
              <div className="absolute right-2 bottom-1 w-14 h-14 opacity-20">
                {/* Embedded Cute Mascot Representation SVG */}
                <svg viewBox="0 0 100 100" className="w-full h-full text-indigo-600 fill-current">
                  <path d="M50 15c-15 0-25 10-25 25v10c0 15 10 25 25 25s25-10 25-25V40c0-15-10-25-25-25zm-10 28c0-2 1.5-4 4-4s4 2 4 4-1.5 4-4 4-4-2-4-4zm20 0c0-2 1.5-4 4-4s4 2 4 4-1.5 4-4 4-4-2-4-4zm-15 15c2 2 5 3 5 3s3-1 5-3" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </div>
              <div className="relative z-10">
                <h4 className="font-display font-bold text-slate-850 text-base leading-tight">
                  {getGreeting()}, {userName}! ☀️
                </h4>
                <p className="text-xs text-slate-500 mt-1">Here is your automated intelligent breakdown for today.</p>
              </div>
            </div>

            {/* KPI Cards Strip */}
            <div className="grid grid-cols-2 gap-2.5 mb-5">
              <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Target className="w-3.5 h-3.5 text-indigo-500" />
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider">Tasks Today</span>
                </div>
                <div className="text-lg font-bold text-slate-850">{pendingTasksTodayCount} Pending</div>
              </div>

              <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Calendar className="w-3.5 h-3.5 text-sky-500" />
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider">Meetings</span>
                </div>
                <div className="text-lg font-bold text-slate-850">{meetingsCount} Slots</div>
              </div>

              <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Clock className="w-3.5 h-3.5 text-amber-500" />
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider">Due Soon</span>
                </div>
                <div className="text-lg font-bold text-slate-850">{dueSoonCount} Tasks</div>
              </div>

              <div className="p-3 bg-slate-50/70 border border-slate-100 rounded-xl">
                <div className="flex items-center gap-1.5 text-slate-400 mb-1">
                  <Zap className="w-3.5 h-3.5 text-emerald-500" />
                  <span className="text-[9px] font-mono font-bold uppercase tracking-wider">Productivity</span>
                </div>
                <div className="text-lg font-bold text-slate-850">{productivityScore}%</div>
              </div>
            </div>

            {/* Today's Priorities list preview */}
            <div className="mb-4">
              <div className="flex justify-between items-center mb-2.5">
                <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest">Today's Priorities</span>
                <span className="text-[10px] text-indigo-600 font-bold hover:underline cursor-pointer">View all</span>
              </div>
              <div className="space-y-1.5 max-h-[160px] overflow-y-auto scrollbar-none">
                {tasks.filter(t => t.status === 'pending').slice(0, 3).map(task => (
                  <div key={task.id} className="flex items-center justify-between p-2 rounded-xl border border-slate-100 hover:border-slate-200 transition bg-slate-50/30">
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        onClick={() => onToggleTask(task.id)}
                        className="w-4 h-4 rounded border border-slate-350 hover:border-indigo-500 flex items-center justify-center shrink-0 bg-white hover:bg-indigo-50 transition cursor-pointer"
                      >
                        <Check className="w-3 h-3 text-indigo-600 stroke-[3px] opacity-0 hover:opacity-100" />
                      </button>
                      <span className="text-xs text-slate-700 font-medium truncate">{task.title}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-[9px] uppercase tracking-wider font-mono text-slate-400">{task.category}</span>
                      <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider ${
                        task.priority === 'high' ? 'bg-rose-50 text-rose-600 border border-rose-150' : 
                        task.priority === 'medium' ? 'bg-amber-50 text-amber-600 border border-amber-150' :
                        'bg-slate-50 text-slate-500 border border-slate-100'
                      }`}>
                        {task.priority}
                      </span>
                    </div>
                  </div>
                ))}
                {tasks.filter(t => t.status === 'pending').length === 0 && (
                  <div className="text-center p-6 text-slate-400 text-xs">
                    🌟 All set! No pending priorities today.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* AI Suggestion Area Card */}
          <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3 bg-indigo-50/20 p-3 rounded-2xl border border-indigo-100/30">
            <div className="space-y-1">
              <span className="text-[9px] font-mono font-bold text-indigo-600 uppercase tracking-widest block">AI suggestion</span>
              <p className="text-[10px] text-slate-500 leading-tight">
                You have {tasks.filter(t => t.priority === 'high' && t.status === 'pending').length} high-priority tasks pending. Let's block out focus time.
              </p>
              <button
                onClick={onOptimizeDay}
                className="mt-1.5 text-[10px] font-bold bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1 shadow-sm shadow-indigo-100"
              >
                Optimize My Day <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            
            {/* Round Productivity Radial Score */}
            <div className="relative w-16 h-16 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="32" cy="32" r="26" className="text-slate-100" strokeWidth="4.5" fill="transparent" stroke="currentColor" />
                <circle cx="32" cy="32" r="26" className="text-indigo-600 transition-all duration-500" strokeWidth="4.5" fill="transparent" strokeDasharray={`${2 * Math.PI * 26}`} strokeDashoffset={`${2 * Math.PI * 26 * (1 - productivityScore/100)}`} strokeLinecap="round" stroke="currentColor" />
              </svg>
              <div className="absolute flex flex-col items-center">
                <span className="text-xs font-bold font-mono text-slate-800">{productivityScore}%</span>
                <span className="text-[6px] font-mono uppercase text-slate-400 tracking-widest">Score</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================= COLUMN 2: TASKS BOARD PANEL ================= */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[580px]">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">Tasks</h3>
              <div className="flex gap-1">
                <button className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-700 transition">
                  <Search className="w-4 h-4" />
                </button>
                <button className="p-1 hover:bg-slate-50 rounded-lg text-slate-400 hover:text-slate-700 transition">
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Category selection Tabs */}
            <div className="flex bg-slate-100 p-0.5 rounded-xl border border-slate-200/40 mb-4 overflow-x-auto scrollbar-none gap-0.5">
              {['all', ...customCategories, 'habits'].map(tab => (
                <button
                  key={tab}
                  onClick={() => setTaskFilter(tab)}
                  className={`px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer whitespace-nowrap capitalize ${
                    taskFilter === tab 
                      ? 'bg-white text-indigo-600 shadow-xs font-extrabold' 
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>

            {/* Quick add Input bar */}
            <form onSubmit={handleQuickAdd} className="flex gap-1.5 mb-4">
              <input
                type="text"
                placeholder="Add new prompt/task..."
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                className="flex-1 text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/10 focus:border-indigo-500 bg-slate-50/50"
              />
              <button
                type="submit"
                className="w-8 h-8 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl flex items-center justify-center transition cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {/* Interactive Tasks Checklist */}
            <div className="space-y-2 max-h-[340px] overflow-y-auto scrollbar-none">
              <span className="text-[8px] font-mono uppercase font-bold text-slate-400 tracking-wider block mb-1">
                {taskFilter === 'all' ? 'Combined Tasks Ledger' : `${taskFilter} tasks`} ({getFilteredTasks().length})
              </span>
              {getFilteredTasks().map(task => (
                <div
                  key={task.id}
                  className={`flex items-start justify-between p-3 rounded-xl border transition ${
                    task.status === 'completed' 
                      ? 'bg-slate-50/50 border-slate-100 opacity-60' 
                      : 'bg-white border-slate-150 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <button
                      onClick={() => onToggleTask(task.id)}
                      className={`w-4.5 h-4.5 rounded border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                        task.status === 'completed'
                          ? 'bg-emerald-500 border-emerald-500 text-white'
                          : 'border-slate-350 hover:border-indigo-500 bg-white'
                      }`}
                    >
                      {task.status === 'completed' && <Check className="w-3 h-3 stroke-[3px]" />}
                    </button>
                    <div className="min-w-0">
                      <span className={`text-xs font-semibold block leading-tight ${
                        task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-750'
                      }`}>
                        {task.title}
                      </span>
                      <span className="text-[9px] text-slate-400 font-mono mt-0.5 block flex items-center gap-1">
                        <Clock className="w-3 h-3 text-slate-300" /> {task.estimatedTime}m • Due {task.dueDate}
                      </span>
                    </div>
                  </div>

                  <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider shrink-0 ${
                    task.priority === 'high' ? 'bg-rose-50 text-rose-600 border border-rose-100' : 
                    task.priority === 'medium' ? 'bg-amber-50 text-amber-600 border border-amber-100' :
                    'bg-slate-100 text-slate-500'
                  }`}>
                    {task.priority}
                  </span>
                </div>
              ))}
              {getFilteredTasks().length === 0 && (
                <div className="text-center p-12 text-slate-400 text-xs bg-slate-50/50 rounded-xl">
                  📝 No tasks matching filter constraints.
                </div>
              )}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 font-mono italic mt-4 pt-3 border-t border-slate-100 text-center">
            * Complete tasks to trigger real-time AI report compilation
          </div>
        </div>

        {/* ================= COLUMN 3: CALENDAR TIMELINE PANEL ================= */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs flex flex-col justify-between min-h-[580px]">
          <div>
            <div className="flex justify-between items-center mb-3">
              <h3 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-widest">Calendar</h3>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold text-slate-500 font-mono">
                  {selectedCalendarDate.toLocaleDateString([], { month: 'short', year: 'numeric' })}
                </span>
                <Calendar className="w-4 h-4 text-slate-400" />
              </div>
            </div>

            {/* Clickable horizontal week calendar ribbon */}
            <div className="grid grid-cols-7 gap-1 text-center bg-slate-50 p-1 rounded-xl border border-slate-100 mb-4">
              {weekDates.map((date, idx) => {
                const isSelected = date.toDateString() === selectedCalendarDate.toDateString();
                const isToday = date.toDateString() === new Date().toDateString();
                const dayAbbrev = date.toLocaleDateString([], { weekday: 'narrow' });
                
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedCalendarDate(date)}
                    className={`flex flex-col items-center py-1.5 rounded-lg select-none cursor-pointer transition-all ${
                      isSelected 
                        ? 'bg-indigo-600 text-white font-bold shadow-xs shadow-indigo-100 scale-105' 
                        : isToday
                        ? 'bg-indigo-50 text-indigo-600 font-bold'
                        : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
                    }`}
                  >
                    <span className="text-[8px] uppercase tracking-wider opacity-75">{dayAbbrev}</span>
                    <span className="text-xs font-bold mt-0.5">{date.getDate()}</span>
                  </button>
                );
              })}
            </div>

            {/* Active Schedule Timeline List */}
            <div className="space-y-2 max-h-[350px] overflow-y-auto pr-0.5 scrollbar-none">
              <span className="text-[8px] font-mono uppercase font-bold text-slate-400 tracking-wider block mb-1">
                Day Timeline Blocks ({activeTimelineBlocks.length})
              </span>
              {activeTimelineBlocks.map((block) => (
                <div
                  key={block.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col gap-1 ${
                    block.isGoogleEvent 
                      ? 'border-sky-150 bg-sky-50/40 text-sky-800' 
                      : block.category === 'work'
                      ? 'border-indigo-150 bg-indigo-50/30 text-indigo-800'
                      : block.category === 'personal'
                      ? 'border-teal-150 bg-teal-50/30 text-teal-800'
                      : block.category === 'academic'
                      ? 'border-amber-150 bg-amber-50/30 text-amber-800'
                      : block.category === 'health'
                      ? 'border-emerald-150 bg-emerald-50/30 text-emerald-800'
                      : 'border-slate-150 bg-slate-50/30 text-slate-700'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-xs leading-none truncate">{block.title}</span>
                    <span className="text-[8px] font-mono uppercase font-bold opacity-80 shrink-0">
                      {block.startTime} - {block.endTime}
                    </span>
                  </div>
                  {block.description && (
                    <p className="text-[10px] opacity-75 truncate">{block.description}</p>
                  )}
                  <div className="flex justify-between items-center mt-1">
                    <span className="text-[8px] font-mono tracking-widest uppercase opacity-60">
                      {block.category}
                    </span>
                    {block.isGoogleEvent && (
                      <span className="text-[7px] font-mono bg-sky-200/50 text-sky-800 px-1 rounded">
                        Google Calendar
                      </span>
                    )}
                  </div>
                </div>
              ))}

              {activeTimelineBlocks.length === 0 && (
                <div className="text-center py-16 px-6 border border-dashed border-slate-200 bg-slate-50/30 rounded-xl">
                  <span className="text-xl mb-1.5 block">🗓️</span>
                  <p className="text-slate-500 text-xs font-semibold">No scheduled blocks found.</p>
                  <p className="text-[10px] text-slate-400 mt-1">Use the AI Calendar page or optimizer to generate focus times.</p>
                </div>
              )}
            </div>
          </div>

          <div className="text-[10px] text-slate-400 font-mono italic mt-4 pt-3 border-t border-slate-100 text-center">
            * Selected: {selectedCalendarDate.toDateString() === new Date().toDateString() ? "Today" : selectedCalendarDate.toLocaleDateString([], { month: 'short', day: 'numeric' })}
          </div>
        </div>

      </div>

      {/* ================= EXTRA HIGH FIDELITY LOWER DECK WIREFRAME FLOWS ================= */}
      <div className="border border-slate-200/60 bg-white rounded-2xl p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
          <div>
            <h4 className="font-display font-bold text-slate-800 text-sm">System Frameworks & Architecture</h4>
            <p className="text-xs text-slate-500 mt-1">Unified interactive lifecycle maps and wireframe paths parsed by AVA Core Engine.</p>
          </div>
          <span className="px-3 py-1 bg-indigo-50 border border-indigo-150 text-indigo-700 font-mono text-[10px] font-bold uppercase rounded-lg self-start sm:self-center">
            AVA-Companion-V2.6
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Wireframes outline */}
          <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/40">
            <h5 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3.5">Structural Wireframe Layouts</h5>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-[10px] font-mono">
              <div className="p-3 bg-white border border-slate-150 rounded-xl flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-indigo-300 transition">
                <span className="text-base">📊</span>
                <span className="font-bold text-slate-750">Dashboard</span>
              </div>
              <div className="p-3 bg-white border border-slate-150 rounded-xl flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-indigo-300 transition">
                <span className="text-base">📝</span>
                <span className="font-bold text-slate-750">Tasks</span>
              </div>
              <div className="p-3 bg-white border border-slate-150 rounded-xl flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-indigo-300 transition">
                <span className="text-base">🗓️</span>
                <span className="font-bold text-slate-750">Calendar</span>
              </div>
              <div className="p-3 bg-white border border-slate-150 rounded-xl flex flex-col items-center justify-center gap-1.5 shadow-2xs hover:border-indigo-300 transition">
                <span className="text-base">🎙️</span>
                <span className="font-bold text-slate-750">AI Voice</span>
              </div>
            </div>
          </div>

          {/* User Flow outline */}
          <div className="border border-slate-100 rounded-xl p-4 bg-slate-50/40">
            <h5 className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-3.5">Core User State Flowchart</h5>
            <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-mono">
              <span className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-650 rounded-lg">Splash/Onboarding</span>
              <span className="text-slate-350">➔</span>
              <span className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-650 rounded-lg">Login / Sign Up</span>
              <span className="text-slate-350">➔</span>
              <span className="px-2.5 py-1.5 bg-indigo-50 border border-indigo-200 text-indigo-700 font-bold rounded-lg shadow-2xs">Master Bento Dashboard</span>
              <span className="text-slate-350">➔</span>
              <span className="px-2.5 py-1.5 bg-white border border-slate-200 text-slate-650 rounded-lg">Task Clearance completed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
