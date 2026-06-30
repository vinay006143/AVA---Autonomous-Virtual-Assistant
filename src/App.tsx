import React, { useState, useEffect, useRef } from 'react';
import { 
  Sparkles, ListTodo, Calendar, CreditCard, BrainCircuit, BarChart3, 
  MessageSquareCode, LogOut, Bell, ShieldAlert, CheckCircle, Flame, 
  Settings, LogIn, Compass, ArrowRight, CheckCircle2, User, HelpCircle, 
  Activity, Zap, Clock, Menu, X, RefreshCw, Mail, Phone, MapPin
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { User as FirebaseUser } from 'firebase/auth';

import { 
  Task, Goal, Habit, Bill, SmartNotification, TaskCategory, TaskPriority, ScheduleBlock 
} from './types';
import { 
  googleSignIn, logout, initAuth, getAccessToken 
} from './lib/firebase';
import { 
  getTasks, saveTask, removeTask,
  getGoals, saveGoal, removeGoal,
  getHabits, saveHabit, removeHabit,
  getBills, saveBill, removeBill,
  getNotifications, saveNotification, removeNotification
} from './lib/firestoreService';
import { rescueDeadlinesWithGemini, RescuePlanResult } from './lib/geminiService';

// Subcomponents
import AICoachCard from './components/AICoachCard';
import TaskBoard from './components/TaskBoard';
import GoalHabitTracker from './components/GoalHabitTracker';
import FinancialTracker from './components/FinancialTracker';
import VoiceAssistantPanel from './components/VoiceAssistantPanel';
import DashboardAnalytics from './components/DashboardAnalytics';
import AICalendarScheduler from './components/AICalendarScheduler';
import HomeDashboard from './components/HomeDashboard';

const getAccentClasses = (color: string) => {
  switch (color) {
    case 'emerald':
      return {
        bg: 'bg-emerald-600',
        text: 'text-emerald-600',
        light: 'bg-emerald-50 text-emerald-700 border-emerald-100',
        border: 'border-emerald-500',
        ring: 'focus:ring-emerald-500',
        hoverBg: 'hover:bg-emerald-700',
        gradient: 'from-emerald-500 to-teal-600',
        badge: 'bg-emerald-100 text-emerald-800'
      };
    case 'amber':
      return {
        bg: 'bg-amber-500',
        text: 'text-amber-600',
        light: 'bg-amber-50 text-amber-700 border-amber-100',
        border: 'border-amber-500',
        ring: 'focus:ring-amber-500',
        hoverBg: 'hover:bg-amber-600',
        gradient: 'from-amber-400 to-orange-500',
        badge: 'bg-amber-100 text-amber-800'
      };
    case 'rose':
      return {
        bg: 'bg-rose-600',
        text: 'text-rose-600',
        light: 'bg-rose-50 text-rose-700 border-rose-100',
        border: 'border-rose-500',
        ring: 'focus:ring-rose-500',
        hoverBg: 'hover:bg-rose-700',
        gradient: 'from-rose-500 to-red-600',
        badge: 'bg-rose-100 text-rose-800'
      };
    case 'purple':
      return {
        bg: 'bg-purple-600',
        text: 'text-purple-600',
        light: 'bg-purple-50 text-purple-700 border-purple-100',
        border: 'border-purple-500',
        ring: 'focus:ring-purple-500',
        hoverBg: 'hover:bg-purple-700',
        gradient: 'from-purple-500 to-fuchsia-600',
        badge: 'bg-purple-100 text-purple-800'
      };
    case 'slate':
      return {
        bg: 'bg-slate-700',
        text: 'text-slate-700',
        light: 'bg-slate-100 text-slate-800 border-slate-200',
        border: 'border-slate-500',
        ring: 'focus:ring-slate-500',
        hoverBg: 'hover:bg-slate-800',
        gradient: 'from-slate-600 to-slate-800',
        badge: 'bg-slate-100 text-slate-800'
      };
    case 'indigo':
    default:
      return {
        bg: 'bg-indigo-600',
        text: 'text-indigo-600',
        light: 'bg-indigo-50 text-indigo-700 border-indigo-100',
        border: 'border-indigo-500',
        ring: 'focus:ring-indigo-500',
        hoverBg: 'hover:bg-indigo-700',
        gradient: 'from-indigo-500 to-violet-600',
        badge: 'bg-indigo-100 text-indigo-800'
      };
  }
};

const getThemeStyles = (theme: 'slate' | 'sepia' | 'nordic' | 'cyber') => {
  switch (theme) {
    case 'sepia':
      return {
        bg: 'bg-[#FAF6EE] text-amber-950',
        sidebar: 'bg-[#FFFDF9] border-amber-200/80',
        card: 'bg-[#FFFDF9] border-amber-200/60 shadow-sm',
        text: 'text-amber-950',
        textMuted: 'text-amber-800/70',
        border: 'border-[#F0E6D2]',
        btnSecondary: 'bg-[#F5EFE2] hover:bg-[#EDE5D5] text-amber-950 border-[#E5DAC0]',
        heading: 'font-serif text-amber-950 font-bold',
        header: 'bg-[#FAF6EE]/90 backdrop-blur-md border-b border-[#F0E6D2]',
      };
    case 'nordic':
      return {
        bg: 'bg-[#0F172A] text-slate-100',
        sidebar: 'bg-[#1E293B] border-slate-800',
        card: 'bg-[#1E293B] border-slate-800 shadow-xl shadow-slate-950/10',
        text: 'text-slate-100',
        textMuted: 'text-slate-400',
        border: 'border-slate-800',
        btnSecondary: 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700',
        heading: 'font-sans text-slate-50 font-bold',
        header: 'bg-[#0F172A]/90 backdrop-blur-md border-b border-slate-800',
      };
    case 'cyber':
      return {
        bg: 'bg-black text-[#00FFCC] font-mono',
        sidebar: 'bg-[#0A0A0A] border-[#00FFCC]/20',
        card: 'bg-[#121212] border-[#00FFCC]/20 shadow-[0_0_15px_rgba(0,255,204,0.05)]',
        text: 'text-[#00FFCC]',
        textMuted: 'text-[#00FFCC]/60',
        border: 'border-[#00FFCC]/15',
        btnSecondary: 'bg-[#1A1A1A] hover:bg-[#2A2A2A] text-[#00FFCC] border-[#00FFCC]/20',
        heading: 'font-mono text-white uppercase tracking-wider font-bold',
        header: 'bg-black/90 backdrop-blur-md border-b border-[#00FFCC]/20',
      };
    case 'slate':
    default:
      return {
        bg: 'bg-[#F8FAFC] text-slate-900',
        sidebar: 'bg-white border-slate-200',
        card: 'bg-white border-slate-200/80 shadow-sm',
        text: 'text-slate-900',
        textMuted: 'text-slate-500',
        border: 'border-slate-200',
        btnSecondary: 'bg-slate-50 hover:bg-slate-100/60 text-slate-600 border-slate-200',
        heading: 'font-display text-slate-900 font-bold',
        header: 'bg-white/95 backdrop-blur-md border-b border-slate-200',
      };
  }
};

type ActiveTab = 'dashboard' | 'profile' | 'tasks' | 'goals' | 'finances' | 'calendar' | 'voice' | 'analytics';

export default function App() {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [googleToken, setGoogleToken] = useState<string | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoadingAuth, setIsLoadingAuth] = useState(true);
  const hasAlertedDeadlinesRef = useRef(false);

  // Theme styles computation
  const [currentTheme, setCurrentTheme] = useState<'slate' | 'sepia' | 'nordic' | 'cyber'>(() => {
    return (localStorage.getItem('ava_theme_mode') as any) || 'slate';
  });
  const themeStyles = getThemeStyles(currentTheme);

  // App core state collections
  const [tasks, setTasks] = useState<Task[]>([]);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [habits, setHabits] = useState<Habit[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [notifications, setNotifications] = useState<SmartNotification[]>([]);
  const [scheduleBlocks, setScheduleBlocks] = useState<ScheduleBlock[]>(() => {
    const saved = localStorage.getItem('ava_schedule_blocks');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return [];
      }
    }
    const todayStr = new Date().toISOString().split('T')[0];
    return [
      {
        id: 'b1',
        title: 'Team Standup',
        description: 'Undistracted focus block scheduled by AVA',
        date: todayStr,
        startTime: '09:00',
        endTime: '10:00',
        category: 'work'
      },
      {
        id: 'b2',
        title: 'Deep Work: Coding Session',
        description: 'Building critical product modules',
        date: todayStr,
        startTime: '10:30',
        endTime: '12:30',
        category: 'work'
      },
      {
        id: 'b3',
        title: 'Exercise: Outdoor Run',
        description: 'Cardio routine',
        date: todayStr,
        startTime: '17:30',
        endTime: '18:15',
        category: 'personal'
      }
    ];
  });

  useEffect(() => {
    localStorage.setItem('ava_schedule_blocks', JSON.stringify(scheduleBlocks));
  }, [scheduleBlocks]);

  // Navigation / Tabs
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');

  // Custom Profile Section States
  const [profileBio, setProfileBio] = useState('Workspace Mastermind & Productivity Architect');
  const [editableBio, setEditableBio] = useState('');
  const [profileAccent, setProfileAccent] = useState('indigo'); // indigo, emerald, amber, rose, purple, slate
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [customDisplayName, setCustomDisplayName] = useState('');
  const [editableDisplayName, setEditableDisplayName] = useState('');
  const [isNotificationsEnabled, setIsNotificationsEnabled] = useState(true);
  const [isVoiceResponsesEnabled, setIsVoiceResponsesEnabled] = useState(true);
  const [isCompactUI, setIsCompactUI] = useState(false);

  const [customEmail, setCustomEmail] = useState(() => localStorage.getItem('ava_custom_email') || 'offline-sandbox@ava.ai');
  const [editableEmail, setEditableEmail] = useState('');

  const [customPhone, setCustomPhone] = useState(() => localStorage.getItem('ava_custom_phone') || '+1 (555) 019-2834');
  const [editablePhone, setEditablePhone] = useState('');

  const [customLocation, setCustomLocation] = useState(() => localStorage.getItem('ava_custom_location') || 'San Francisco, CA');
  const [editableLocation, setEditableLocation] = useState('');

  const [voiceAssistantName, setVoiceAssistantName] = useState<string>(() => {
    return localStorage.getItem('ava_assistant_name') || 'AVA';
  });
  const [editableAssistantName, setEditableAssistantName] = useState<string>('');
  
  // Custom focus settings
  const [focusBudget, setFocusBudget] = useState(() => {
    const val = parseInt(localStorage.getItem('ava_focus_budget') || '6', 10);
    return isNaN(val) ? 6 : val;
  });
  const [editableFocusBudget, setEditableFocusBudget] = useState(6);
  const [workStyle, setWorkStyle] = useState(() => localStorage.getItem('ava_work_style') || 'Focus Blocks'); // 'Focus Blocks' or 'Pomodoro Intervals'
  const [editableWorkStyle, setEditableWorkStyle] = useState('Focus Blocks');

  useEffect(() => {
    localStorage.setItem('ava_theme_mode', currentTheme);
  }, [currentTheme]);

  useEffect(() => {
    localStorage.setItem('ava_assistant_name', voiceAssistantName);
  }, [voiceAssistantName]);

  useEffect(() => {
    localStorage.setItem('ava_custom_phone', customPhone);
  }, [customPhone]);

  useEffect(() => {
    localStorage.setItem('ava_focus_budget', focusBudget.toString());
  }, [focusBudget]);

  useEffect(() => {
    localStorage.setItem('ava_work_style', workStyle);
  }, [workStyle]);

  const handleTabChange = (tab: ActiveTab) => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  // UI States
  const [showNotifPanel, setShowNotifPanel] = useState(false);
  const [isRescuing, setIsRescuing] = useState(false);
  const [rescueResult, setRescueResult] = useState<RescuePlanResult | null>(null);
  const [showRescueModal, setShowRescueModal] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isAutoSyncingWorkspace, setIsAutoSyncingWorkspace] = useState(false);

  // Initialize Authentication & Load Database Collections
  useEffect(() => {
    const unsubscribe = initAuth(
      async (firebaseUser, token) => {
        setUser(firebaseUser);
        setGoogleToken(token);
        setNeedsAuth(false);
        setIsLoadingAuth(false);
        // Load custom Firestore data for logged in user
        loadUserData(firebaseUser.uid);
      },
      () => {
        setNeedsAuth(true);
        setIsLoadingAuth(false);
        // Load fallback offline data if not authenticated yet
        loadUserData('offline_user');
      }
    );

    return () => unsubscribe();
  }, []);

  const playNotificationSound = (type: 'info' | 'warning' | 'deadline' = 'info') => {
    if (!isNotificationsEnabled) return;
    try {
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioContext) return;
      const ctx = new AudioContext();
      
      if (type === 'deadline') {
        // Play a beautiful urgent tri-tone warning chime (D5 -> B4 -> E5)
        const playBeep = (freq: number, start: number, duration: number) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
          gain.gain.setValueAtTime(0.001, ctx.currentTime + start);
          gain.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + start + 0.05);
          gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + start + duration);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(ctx.currentTime + start);
          osc.stop(ctx.currentTime + start + duration);
        };
        playBeep(587.33, 0, 0.2); // D5
        playBeep(493.88, 0.15, 0.2); // B4
        playBeep(659.25, 0.3, 0.45); // E5
      } else {
        // Play a beautiful dual-tone notification sound (C5 -> G5)
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.12); // G5
        gain.gain.setValueAtTime(0.08, ctx.currentTime + 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.4);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.45);
      }
    } catch (e) {
      console.warn("AudioContext notification sound failed:", e);
    }
  };

  const checkAndPlayDeadlineAlerts = (allTasks: Task[], allBills: Bill[]) => {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const twoDaysFromNow = new Date(today.getTime() + 2 * 24 * 60 * 60 * 1000);

    const upcomingTasks = allTasks.filter(t => {
      if (t.status !== 'pending') return false;
      if (!t.dueDate) return false;
      const due = new Date(t.dueDate);
      const dueDateZero = new Date(due.getFullYear(), due.getMonth(), due.getDate());
      return dueDateZero >= today && dueDateZero <= twoDaysFromNow;
    });

    const upcomingBills = allBills.filter(b => {
      if (b.status !== 'unpaid') return false;
      if (!b.dueDate) return false;
      const due = new Date(b.dueDate);
      const dueDateZero = new Date(due.getFullYear(), due.getMonth(), due.getDate());
      return dueDateZero >= today && dueDateZero <= twoDaysFromNow;
    });

    const totalDeadlines = upcomingTasks.length + upcomingBills.length;
    if (totalDeadlines > 0) {
      playNotificationSound('deadline');
      
      const taskNames = upcomingTasks.map(t => t.title).join(", ");
      const billNames = upcomingBills.map(b => b.name).join(", ");
      
      let msg = "You have approaching deadlines: ";
      if (upcomingTasks.length > 0) msg += `Tasks (${upcomingTasks.length}): ${taskNames}. `;
      if (upcomingBills.length > 0) msg += `Bills (${upcomingBills.length}): ${billNames}. `;
      
      handleAddNotification(
        "Urgent Deadline Warning! 🚨",
        msg + "Ensure items are completed or rescheduled.",
        "rescue"
      );
      
      if (isVoiceResponsesEnabled) {
        try {
          const utterance = new SpeechSynthesisUtterance("Attention. You have critical deadlines approaching in the next 48 hours. Please review your active priorities.");
          window.speechSynthesis.speak(utterance);
        } catch (e) {}
      }
    }
  };

  const loadUserData = async (uid: string) => {
    const loadedTasks = await getTasks(uid);
    const loadedGoals = await getGoals(uid);
    const loadedHabits = await getHabits(uid);
    const loadedBills = await getBills(uid);
    const loadedNotifs = await getNotifications(uid);

    setTasks(loadedTasks);
    setGoals(loadedGoals);
    setHabits(loadedHabits);
    setBills(loadedBills);
    setNotifications(loadedNotifs);

    // Auto-create initial dummy data if everything is empty (for amazing visual greeting experience!)
    if (loadedTasks.length === 0 && loadedGoals.length === 0 && loadedHabits.length === 0 && loadedBills.length === 0) {
      const initialTasks: Task[] = [
        {
          id: `task_init_1`,
          userId: uid,
          title: "Setup AVA Workspace Environments",
          description: "Initialize your Agentic productivity dashboard and verify Google API synchronizers.",
          category: 'work',
          priority: 'high',
          status: 'completed',
          dueDate: new Date().toISOString().split('T')[0],
          estimatedTime: 20,
          subtasks: [{ id: 'sub1', title: 'Connect Google Login', completed: true }],
          dependencies: [],
          createdAt: Date.now() - 3600000
        },
        {
          id: `task_init_2`,
          userId: uid,
          title: "Formulate Academic Roadmap with AI",
          description: "Ask AVA to break down goals into milestones, deadlines, and Focus Blocks.",
          category: 'academic',
          priority: 'medium',
          status: 'pending',
          dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
          estimatedTime: 45,
          subtasks: [],
          dependencies: [],
          createdAt: Date.now()
        }
      ];

      const initialGoals: Goal[] = [
        {
          id: `goal_init_1`,
          userId: uid,
          title: "Master Machine Learning Engineering",
          description: "Read textbooks, build neural nets, complete certifications.",
          targetDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
          status: 'in-progress',
          progress: 25,
          milestones: ["Build linear regression models", "Complete neural network optimization", "Build transformers"],
          createdAt: Date.now()
        }
      ];

      const initialHabits: Habit[] = [
        {
          id: `habit_init_1`,
          userId: uid,
          title: "Commit Code Contributions",
          frequency: 'daily',
          streak: 3,
          completedDates: [new Date().toISOString().split('T')[0]],
          createdAt: Date.now()
        }
      ];

      const initialBills: Bill[] = [
        {
          id: `bill_init_1`,
          userId: uid,
          name: "AWS Server Hosting Billing",
          amount: 14.99,
          dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
          status: 'unpaid',
          category: 'Subscription',
          createdAt: Date.now()
        }
      ];

      const initialNotifs: SmartNotification[] = [
        {
          id: `notif_init_1`,
          userId: uid,
          title: "Welcome to AVA Dashboard 🚀",
          message: "Hi! I am ready to secure your personal deadlines. Scan your Gmail inbox to get started.",
          dueDate: new Date().toISOString().split('T')[0],
          type: 'system',
          read: false,
          createdAt: Date.now()
        }
      ];

      for (const t of initialTasks) await saveTask(t);
      for (const g of initialGoals) await saveGoal(g);
      for (const h of initialHabits) await saveHabit(h);
      for (const b of initialBills) await saveBill(b);
      for (const n of initialNotifs) await saveNotification(n);

      setTasks(initialTasks);
      setGoals(initialGoals);
      setHabits(initialHabits);
      setBills(initialBills);
      setNotifications(initialNotifs);
    }

    // Trigger deadline check exactly once on load or login
    setTimeout(() => {
      if (!hasAlertedDeadlinesRef.current) {
        hasAlertedDeadlinesRef.current = true;
        setTasks(currentTasks => {
          setBills(currentBills => {
            checkAndPlayDeadlineAlerts(currentTasks, currentBills);
            return currentBills;
          });
          return currentTasks;
        });
      }
    }, 1000);
  };

  const handleAutoSyncWorkspace = async (token: string) => {
    if (!token || isAutoSyncingWorkspace) return;
    setIsAutoSyncingWorkspace(true);
    
    handleAddNotification(
      "Workspace Syncing... 🔄",
      "AVA is automatically integrating your Gmail, Google Calendar, and Google Tasks in the background.",
      "system"
    );

    try {
      // 1. Fetch Google Tasks
      let googleTasksLoaded = 0;
      try {
        const res = await fetch('https://www.googleapis.com/tasks/v1/lists/@default/tasks?maxResults=15', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const data = await res.json();
          const gTasks = data.items || [];
          if (gTasks.length > 0) {
            const formattedTasks: Task[] = gTasks.map((gt: any) => ({
              id: `task_gt_${gt.id || Date.now() + Math.random()}`,
              userId: user ? user.uid : 'offline_user',
              title: gt.title || "Untitled Google Task",
              description: gt.notes || "Synced from Google Tasks",
              category: 'work',
              priority: 'medium',
              status: gt.status === 'completed' ? 'completed' : 'pending',
              dueDate: gt.due ? gt.due.split('T')[0] : new Date().toISOString().split('T')[0],
              estimatedTime: 30,
              subtasks: [],
              dependencies: [],
              createdAt: Date.now()
            }));
            
            // Deduplicate: check if any of these already exist in current tasks
            setTasks(prev => {
              const existingIds = new Set(prev.map(t => t.id));
              const existingTitles = new Set(prev.map(t => t.title.toLowerCase()));
              const newUnique = formattedTasks.filter(t => !existingIds.has(t.id) && !existingTitles.has(t.title.toLowerCase()));
              googleTasksLoaded = newUnique.length;
              
              newUnique.forEach(async (t) => {
                await saveTask(t);
              });
              
              return [...prev, ...newUnique];
            });
          }
        }
      } catch (err) {
        console.error("Failed to auto-sync Google Tasks:", err);
      }

      // 2. Scan and Auto-analyze Gmail (Bills and Purchases)
      let gmailItemsCount = 0;
      try {
        const query = 'is:unread (subject:bill OR subject:invoice OR subject:statement OR subject:payment OR subject:receipt OR subject:order OR subject:purchase OR subject:confirmed)';
        const res = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages?maxResults=8&q=${encodeURIComponent(query)}`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        
        if (res.ok) {
          const data = await res.json();
          let emailsToAnalyze = [];
          if (data.messages && data.messages.length > 0) {
            for (const msg of data.messages) {
              const detailRes = await fetch(`https://www.googleapis.com/gmail/v1/users/me/messages/${msg.id}`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              if (detailRes.ok) {
                const detail = await detailRes.json();
                const headers = detail.payload.headers;
                const subject = headers.find((h: any) => h.name === 'Subject')?.value || 'No Subject';
                const from = headers.find((h: any) => h.name === 'From')?.value || 'Unknown Sender';
                const date = headers.find((h: any) => h.name === 'Date')?.value || '';
                emailsToAnalyze.push({
                  id: msg.id,
                  subject,
                  from,
                  date,
                  snippet: detail.snippet
                });
              }
            }
          }

          // Fallback demo emails if live inbox search yields empty for the sandbox, ensuring beautiful onboarding
          if (emailsToAnalyze.length === 0) {
            emailsToAnalyze = [
              {
                id: "msg_auto_1",
                from: "billing@utilitygrid.com",
                subject: "Your Electricity Bill for June 2026",
                date: "2026-06-25",
                snippet: "Your bill of $143.20 is due on July 5, 2026. Please log in to complete your transaction."
              },
              {
                id: "msg_auto_2",
                from: "Netflix Renewals",
                subject: "Netflix Premium Membership Auto-Renewal",
                date: "2026-06-28",
                snippet: "This is a reminder that your monthly subscription of $22.99 is renewing on July 4, 2026."
              },
              {
                id: "msg_auto_3",
                from: "auto-confirm@amazon.com",
                subject: "Your Amazon.com order #114-8273921 confirmation",
                date: "2026-06-27",
                snippet: "Thank you for your order! We've successfully processed your payment of $189.99 for 1x Ergonomic Office Chair. Your order will be delivered by July 1, 2026."
              }
            ];
          }

          const { analyzeGmailInbox } = await import('./lib/geminiService');
          const gmailResults = await analyzeGmailInbox(emailsToAnalyze);
          
          // Format and bulk save tasks
          if (gmailResults.tasks && gmailResults.tasks.length > 0) {
            const formattedTasks = gmailResults.tasks.map((t, idx) => ({
              id: `task_gmail_auto_${idx}_${Date.now()}`,
              userId: user ? user.uid : 'offline_user',
              title: t.title,
              description: t.description,
              category: t.category,
              priority: t.priority,
              status: 'pending' as const,
              dueDate: t.dueDate,
              estimatedTime: t.estimatedTime,
              subtasks: [],
              dependencies: [],
              createdAt: Date.now()
            }));
            
            setTasks(prev => {
              const existingTitles = new Set(prev.map(t => t.title.toLowerCase()));
              const uniqueNewTasks = formattedTasks.filter(t => !existingTitles.has(t.title.toLowerCase()));
              gmailItemsCount += uniqueNewTasks.length;
              
              uniqueNewTasks.forEach(async (t) => {
                await saveTask(t);
              });
              
              return [...prev, ...uniqueNewTasks];
            });
          }

          // Format and bulk save bills/purchases
          if (gmailResults.bills && gmailResults.bills.length > 0) {
            const formattedBills = gmailResults.bills.map((b, idx) => {
              const isPurchase = b.name.toLowerCase().includes('order') || b.name.toLowerCase().includes('receipt') || b.name.toLowerCase().includes('purchase') || b.name.toLowerCase().includes('amazon') || b.name.toLowerCase().includes('apple');
              return {
                id: `bill_gmail_auto_${idx}_${Date.now()}`,
                userId: user ? user.uid : 'offline_user',
                name: b.name,
                amount: b.amount,
                dueDate: b.dueDate,
                status: isPurchase ? ('paid' as const) : ('unpaid' as const),
                category: b.category,
                isAutoImported: true,
                isPurchase,
                createdAt: Date.now()
              };
            });

            setBills(prev => {
              const existingNames = new Set(prev.map(b => b.name.toLowerCase()));
              const uniqueNewBills = formattedBills.filter(b => !existingNames.has(b.name.toLowerCase()));
              gmailItemsCount += uniqueNewBills.length;
              
              uniqueNewBills.forEach(async (b) => {
                await saveBill(b);
              });
              
              return [...prev, ...uniqueNewBills];
            });
          }
        }
      } catch (err) {
        console.error("Failed to auto-sync Gmail emails:", err);
      }

      // 3. Fetch Google Calendar
      let googleCalendarEventsCount = 0;
      try {
        const timeMin = new Date();
        timeMin.setDate(timeMin.getDate() - 3);
        const timeMax = new Date();
        timeMax.setDate(timeMax.getDate() + 7);

        const res = await fetch(`https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${timeMin.toISOString()}&maxResults=20&singleEvents=true&orderBy=startTime`, {
          headers: { Authorization: `Bearer ${token}` }
        });

        if (res.ok) {
          const data = await res.json();
          const gEvents = data.items || [];

          const formattedGoogleBlocks = gEvents.map((ev: any, idx: number) => {
            const startDateTime = ev.start?.dateTime || ev.start?.date;
            const endDateTime = ev.end?.dateTime || ev.end?.date;
            if (!startDateTime) return null;

            const dateObj = new Date(startDateTime);
            const endDateObj = endDateTime ? new Date(endDateTime) : dateObj;

            const dateStr = dateObj.toISOString().split('T')[0];
            const startStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
            const endStr = endDateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

            return {
              id: `google_${ev.id || idx}`,
              title: ev.summary || "Google Calendar Event",
              description: ev.description || "Synced from Google Workspace",
              date: dateStr,
              startTime: startStr,
              endTime: endStr,
              category: 'other' as const,
              isGoogleEvent: true
            };
          }).filter(Boolean) as ScheduleBlock[];

          googleCalendarEventsCount = formattedGoogleBlocks.length;

          setScheduleBlocks(prev => {
            const offlineOnly = prev.filter(b => !b.isGoogleEvent);
            return [...offlineOnly, ...formattedGoogleBlocks];
          });
        }
      } catch (err) {
        console.error("Failed to auto-sync Google Calendar in background:", err);
      }

      // Show completion notification
      handleAddNotification(
        "Workspace Sync Successful! 🌐",
        `Integrated ${googleCalendarEventsCount} calendar slots, synced ${googleTasksLoaded} Google Tasks, and loaded ${gmailItemsCount} Gmail actionables.`,
        "system"
      );
    } catch (e) {
      console.error("Workspace auto-sync error:", e);
    } finally {
      setIsAutoSyncingWorkspace(false);
    }
  };

  // Automatically trigger Workspace sync when user logs in or token is refreshed
  useEffect(() => {
    if (googleToken) {
      handleAutoSyncWorkspace(googleToken);
    }
  }, [googleToken]);

  const handleSignIn = async () => {
    try {
      const result = await googleSignIn();
      if (result) {
        setUser(result.user);
        setGoogleToken(result.accessToken);
        setNeedsAuth(false);
        loadUserData(result.user.uid);
        
        // Custom greeting utterance
        try {
          const utterance = new SpeechSynthesisUtterance(`Welcome back, ${result.user.displayName || 'Friend'}. I am retrieving your workspace targets.`);
          window.speechSynthesis.speak(utterance);
        } catch (e) {}
      }
    } catch (err) {
      console.error('Sign in failed:', err);
    }
  };

  const handleSignOut = async () => {
    if (window.confirm("Are you sure you want to log out of your AVA workspace?")) {
      await logout();
      setUser(null);
      setGoogleToken(null);
      setNeedsAuth(true);
      hasAlertedDeadlinesRef.current = false;
      loadUserData('offline_user');
    }
  };

  // State mutators with DB sync
  const handleSaveTask = async (task: Task) => {
    const uid = user ? user.uid : 'offline_user';
    const updatedTask = { ...task, userId: uid };
    setTasks(prev => {
      const idx = prev.findIndex(t => t.id === task.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = updatedTask;
        return copy;
      }
      return [...prev, updatedTask];
    });
    await saveTask(updatedTask);
  };

  const handleRemoveTask = async (taskId: string) => {
    const uid = user ? user.uid : 'offline_user';
    setTasks(prev => prev.filter(t => t.id !== taskId));
    await removeTask(uid, taskId);
  };

  const handleSaveGoal = async (goal: Goal) => {
    const uid = user ? user.uid : 'offline_user';
    const updatedGoal = { ...goal, userId: uid };
    setGoals(prev => {
      const idx = prev.findIndex(g => g.id === goal.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = updatedGoal;
        return copy;
      }
      return [...prev, updatedGoal];
    });
    await saveGoal(updatedGoal);
  };

  const handleRemoveGoal = async (goalId: string) => {
    const uid = user ? user.uid : 'offline_user';
    setGoals(prev => prev.filter(g => g.id !== goalId));
    await removeGoal(uid, goalId);
  };

  const handleSaveHabit = async (habit: Habit) => {
    const uid = user ? user.uid : 'offline_user';
    const updatedHabit = { ...habit, userId: uid };
    setHabits(prev => {
      const idx = prev.findIndex(h => h.id === habit.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = updatedHabit;
        return copy;
      }
      return [...prev, updatedHabit];
    });
    await saveHabit(updatedHabit);
  };

  const handleRemoveHabit = async (habitId: string) => {
    const uid = user ? user.uid : 'offline_user';
    setHabits(prev => prev.filter(h => h.id !== habitId));
    await removeHabit(uid, habitId);
  };

  const handleSaveBill = async (bill: Bill) => {
    const uid = user ? user.uid : 'offline_user';
    const updatedBill = { ...bill, userId: uid };
    setBills(prev => {
      const idx = prev.findIndex(b => b.id === bill.id);
      if (idx > -1) {
        const copy = [...prev];
        copy[idx] = updatedBill;
        return copy;
      }
      return [...prev, updatedBill];
    });
    await saveBill(updatedBill);
  };

  const handleRemoveBill = async (billId: string) => {
    const uid = user ? user.uid : 'offline_user';
    setBills(prev => prev.filter(b => b.id !== billId));
    await removeBill(uid, billId);
  };

  // Bulk add tasks/bills (AI Scanned from Gmail / Planner roadmap)
  const handleBulkAddTasks = async (newTasks: Task[]) => {
    const uid = user ? user.uid : 'offline_user';
    const normalized = newTasks.map(t => ({ ...t, userId: uid }));
    setTasks(prev => [...prev, ...normalized]);
    for (const t of normalized) {
      await saveTask(t);
    }
  };

  const handleBulkAddBills = async (newBills: Bill[]) => {
    const uid = user ? user.uid : 'offline_user';
    const normalized = newBills.map(b => ({ ...b, userId: uid }));
    setBills(prev => [...prev, ...normalized]);
    for (const b of normalized) {
      await saveBill(b);
    }
  };

  // Alarms & Notification creation
  const handleAddNotification = async (
    title: string,
    message: string,
    type: 'task' | 'bill' | 'system' | 'rescue'
  ) => {
    const uid = user ? user.uid : 'offline_user';
    const newNotif: SmartNotification = {
      id: `notif_${Date.now()}`,
      userId: uid,
      title,
      message,
      dueDate: new Date().toISOString().split('T')[0],
      type,
      read: false,
      createdAt: Date.now()
    };

    setNotifications(prev => [newNotif, ...prev]);
    await saveNotification(newNotif);
    
    // Play the modern high-tech notification sound
    playNotificationSound(type === 'rescue' ? 'deadline' : 'info');
  };

  const handleMarkNotificationRead = async (id: string) => {
    const notif = notifications.find(n => n.id === id);
    if (!notif) return;
    const updated = { ...notif, read: true };
    setNotifications(prev => prev.map(n => n.id === id ? updated : n));
    await saveNotification(updated);
  };

  const handleClearNotification = async (id: string) => {
    const uid = user ? user.uid : 'offline_user';
    setNotifications(prev => prev.filter(n => n.id !== id));
    await removeNotification(uid, id);
  };

  // AI Rescue Plan trigger
  const handleTriggerDeadlineRescue = async () => {
    setIsRescuing(true);
    setRescueResult(null);
    setShowRescueModal(true);

    try {
      const activePendingTasks = tasks.filter(t => t.status === 'pending');
      const unpaidBills = bills.filter(b => b.status === 'unpaid');
      
      const upcomingDeadlines = [
        ...activePendingTasks.map(t => ({ title: t.title, dueDate: t.dueDate, type: 'task', priority: t.priority })),
        ...unpaidBills.map(b => ({ title: b.name, dueDate: b.dueDate, type: 'bill', priority: 'high' }))
      ];

      const rescueResult = await rescueDeadlinesWithGemini(
        activePendingTasks,
        upcomingDeadlines,
        habits
      );

      if (rescueResult) {
        setRescueResult(rescueResult);
        
        // Register a visual Smart Notification for the user
        handleAddNotification(
          "Deadline Rescue Evaluated! ⚠️",
          "Workload analysis complete. Shift recommendations prepared to rescue near-term obligations.",
          'rescue'
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsRescuing(false);
    }
  };

  const handleAcceptRescuePlan = async () => {
    if (!rescueResult) return;

    // Apply reorganizations to tasks
    const updatedTasks = [...tasks];
    for (const reorg of rescueResult.reorganizedTasks) {
      const idx = updatedTasks.findIndex(t => t.id === reorg.taskId);
      if (idx > -1) {
        updatedTasks[idx] = {
          ...updatedTasks[idx],
          dueDate: reorg.suggestedDueDate,
          priority: reorg.suggestedPriority
        };
        await saveTask(updatedTasks[idx]);
      }
    }

    setTasks(updatedTasks);
    setShowRescueModal(false);
    setRescueResult(null);

    handleAddNotification(
      "Rescue Plan Implemented! ⚡",
      "Successfully adjusted and optimized target schedules to rescue active deadlines.",
      'system'
    );

    try {
      const utterance = new SpeechSynthesisUtterance("I have successfully reorganized your priorities to give you breathing room.");
      window.speechSynthesis.speak(utterance);
    } catch (e) {}
  };

  const handleResetWorkspace = async () => {
    const uid = user ? user.uid : 'offline_user';
    if (!window.confirm("Are you sure you want to reset all tasks, goals, habits, and bills to default? All custom data will be permanently cleared.")) return;
    
    // Clear Firestore
    for (const t of tasks) await removeTask(uid, t.id);
    for (const g of goals) await removeGoal(uid, g.id);
    for (const h of habits) await removeHabit(uid, h.id);
    for (const b of bills) await removeBill(uid, b.id);
    for (const n of notifications) await removeNotification(uid, n.id);

    // Re-trigger load with dummy data
    setTasks([]);
    setGoals([]);
    setHabits([]);
    setBills([]);
    setNotifications([]);

    const initialTasks: Task[] = [
      {
        id: `task_init_1`,
        userId: uid,
        title: "Setup AVA Workspace Environments",
        description: "Initialize your Agentic productivity dashboard and verify Google API synchronizers.",
        category: 'work',
        priority: 'high',
        status: 'completed',
        dueDate: new Date().toISOString().split('T')[0],
        estimatedTime: 20,
        subtasks: [{ id: 'sub1', title: 'Connect Google Login', completed: true }],
        dependencies: [],
        createdAt: Date.now() - 3600000
      },
      {
        id: `task_init_2`,
        userId: uid,
        title: "Formulate Academic Roadmap with AI",
        description: "Ask AVA to break down goals into milestones, deadlines, and Focus Blocks.",
        category: 'academic',
        priority: 'medium',
        status: 'pending',
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0],
        estimatedTime: 45,
        subtasks: [],
        dependencies: [],
        createdAt: Date.now()
      }
    ];

    const initialGoals: Goal[] = [
      {
        id: `goal_init_1`,
        userId: uid,
        title: "Master Machine Learning Engineering",
        description: "Read textbooks, build neural nets, complete certifications.",
        targetDate: new Date(Date.now() + 86400000 * 30).toISOString().split('T')[0],
        status: 'in-progress',
        progress: 25,
        milestones: ["Build linear regression models", "Complete neural network optimization", "Build transformers"],
        createdAt: Date.now()
      }
    ];

    const initialHabits: Habit[] = [
      {
        id: `habit_init_1`,
        userId: uid,
        title: "Commit Code Contributions",
        frequency: 'daily',
        streak: 3,
        completedDates: [new Date().toISOString().split('T')[0]],
        createdAt: Date.now()
      }
    ];

    const initialBills: Bill[] = [
      {
        id: `bill_init_1`,
        userId: uid,
        name: "AWS Server Hosting Billing",
        amount: 14.99,
        dueDate: new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
        status: 'unpaid',
        category: 'Subscription',
        createdAt: Date.now()
      }
    ];

    const initialNotifs: SmartNotification[] = [
      {
        id: `notif_init_1`,
        userId: uid,
        title: "Workspace Restored! 🚀",
        message: "Your AVA productivity profile and connected sandbox have been reset to factory defaults successfully.",
        dueDate: new Date().toISOString().split('T')[0],
        type: 'system',
        read: false,
        createdAt: Date.now()
      }
    ];

    setTasks(initialTasks);
    setGoals(initialGoals);
    setHabits(initialHabits);
    setBills(initialBills);
    setNotifications(initialNotifs);

    for (const t of initialTasks) await saveTask(t);
    for (const g of initialGoals) await saveGoal(g);
    for (const h of initialHabits) await saveHabit(h);
    for (const b of initialBills) await saveBill(b);
    for (const n of initialNotifs) await saveNotification(n);

    handleAddNotification(
      "Workspace Reset Completed 🛡️",
      "Successfully restored default tasks, goals, habits, and active bills.",
      "system"
    );
  };

  // Count unread notifications
  const unreadNotifCount = notifications.filter(n => !n.read).length;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row font-sans selection:bg-indigo-500/10 selection:text-indigo-600 overflow-hidden">
      
      {/* Mobile Sidebar Backdrop overlay */}
      {isMobileMenuOpen && (
        <div 
          onClick={() => setIsMobileMenuOpen(false)}
          className="fixed inset-0 bg-slate-900/35 backdrop-blur-sm z-45 md:hidden transition-opacity"
        />
      )}

      {/* Workspace Nav Sidebar */}
      <nav className={`fixed inset-y-0 left-0 z-50 w-64 ${themeStyles.sidebar} border-r p-5 flex flex-col shrink-0 h-screen overflow-y-auto transform transition-transform duration-300 ease-in-out md:sticky md:translate-x-0 ${
        isMobileMenuOpen ? 'translate-x-0 shadow-2xl' : '-translate-x-full md:translate-x-0'
      }`}>
        {/* Brand Header */}
        <div className="py-2 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 ${getAccentClasses(profileAccent).bg} rounded-xl flex items-center justify-center shadow-md text-white`}>
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-slate-900 tracking-tight leading-none">{voiceAssistantName}</h1>
              <span className="text-[10px] font-semibold text-slate-400 block mt-1">
                AI Productivity Companion
              </span>
            </div>
          </div>

          <button
            onClick={() => setIsMobileMenuOpen(false)}
            className="p-1.5 -mr-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-50 rounded-lg md:hidden transition cursor-pointer"
            title="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Brand Mission Statement */}
        <div className="p-3 bg-slate-50 border border-slate-100 rounded-xl mb-4 text-[11px]">
          <p className={`font-bold ${getAccentClasses(profileAccent).text} mb-0.5`}>Plan. Prioritize. Achieve.</p>
          <p className="text-slate-550 leading-relaxed">
            {voiceAssistantName} is your AI companion that helps you plan, prioritize and complete tasks before deadlines are missed.
          </p>
        </div>

        <span className="text-[9px] font-mono uppercase text-slate-400 font-bold tracking-widest block px-3 mb-2 shrink-0">
          PRODUCTIVITY SPACES
        </span>

        {/* Nav Links Stack */}
        <div className="space-y-1 flex-1 overflow-y-auto pr-0.5 scrollbar-none">
          <button
            onClick={() => handleTabChange('dashboard')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'dashboard' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Compass className="w-4 h-4" /> Dashboard
          </button>

          <button
            onClick={() => handleTabChange('tasks')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'tasks' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <ListTodo className="w-4 h-4" /> Smart Tasks Board
          </button>

          <button
            onClick={() => handleTabChange('calendar')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'calendar' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-4 h-4" /> AI Calendar Scheduling
          </button>

          <button
            onClick={() => handleTabChange('goals')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'goals' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <BrainCircuit className="w-4 h-4" /> Goals & Habits Tracker
          </button>

          <button
            onClick={() => handleTabChange('finances')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'finances' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <CreditCard className="w-4 h-4" /> Financial Manager
          </button>

          <button
            onClick={() => handleTabChange('voice')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'voice' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <MessageSquareCode className="w-4 h-4" /> Voice Assistant
          </button>

          <button
            onClick={() => handleTabChange('analytics')}
            className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              activeTab === 'analytics' 
                ? `${getAccentClasses(profileAccent).bg} text-white font-bold shadow-sm` 
                : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
            }`}
          >
            <BarChart3 className="w-4 h-4" /> Productivity Analytics
          </button>
        </div>

        {/* Bottom User Card Details Row */}
        <div className="pt-4 border-t border-slate-100 mt-auto shrink-0 flex items-center justify-between gap-3 bg-slate-50/50 p-2.5 rounded-xl">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold text-xs bg-gradient-to-br ${getAccentClasses(profileAccent).gradient} shrink-0`}>
              {customDisplayName 
                ? customDisplayName.slice(0, 2).toUpperCase() 
                : user?.displayName 
                  ? user.displayName.slice(0, 2).toUpperCase() 
                  : "VN"}
            </div>
            <div className="min-w-0">
              <span className="text-xs font-bold text-slate-850 block truncate">
                Hi, {customDisplayName || (user?.displayName ? user.displayName.split(' ')[0] : 'Vinay')} 👋
              </span>
              <span className="text-[9px] text-indigo-600 font-bold block">Pro Plan Partner</span>
            </div>
          </div>
          <button
            onClick={() => handleTabChange('profile')}
            className="p-1.5 hover:bg-slate-200/50 rounded-lg text-slate-400 hover:text-slate-700 transition cursor-pointer"
            title="Workspace Preferences"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </nav>

      {/* Main Panel Content with Header inside */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Header Bar */}
        <header className={`sticky top-0 z-40 ${themeStyles.header} px-4 md:px-6 py-4 flex items-center justify-between shrink-0`}>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsMobileMenuOpen(true)}
              className="p-2 -ml-2 text-slate-500 hover:text-indigo-600 hover:bg-slate-50 rounded-xl md:hidden transition cursor-pointer"
              title="Open Navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h2 className={`text-sm md:text-base font-bold ${themeStyles.text} tracking-tight line-clamp-1`}>
              {user ? `Welcome back, ${customDisplayName || user.displayName || 'Friend'}` : `Welcome back, ${customDisplayName || 'Friend'}`}
            </h2>
            <span className="hidden sm:inline-block px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded uppercase tracking-wider">
              Action Required
            </span>
          </div>

          {/* Global Toolbar */}
          <div className="flex items-center gap-4">
            
            {/* Rescue Trigger Button */}
            <button
              onClick={handleTriggerDeadlineRescue}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold transition border border-rose-100 cursor-pointer"
              title="Diagnose near-term deadline conflicts and schedule focus rescues."
            >
              <ShieldAlert className="w-4 h-4 animate-bounce" />
              Rescue Deadlines
            </button>

            {/* Alert Bell */}
            <div className="relative">
              <button 
                onClick={() => setShowNotifPanel(!showNotifPanel)}
                className="p-2 hover:bg-slate-50 text-slate-600 hover:text-slate-900 rounded-xl relative transition"
              >
                <Bell className="w-5 h-5" />
                {unreadNotifCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full animate-pulse" />
                )}
              </button>

              {/* Notification drop panel */}
              <AnimatePresence>
                {showNotifPanel && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute right-0 mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden py-2"
                  >
                    <div className="px-4 py-2 border-b border-slate-100 flex justify-between items-center">
                      <span className="text-xs font-bold text-slate-800">Alert Center</span>
                      <span className="text-[10px] font-mono text-slate-400 font-medium">{unreadNotifCount} unread</span>
                    </div>

                    <div className="max-h-[250px] overflow-y-auto">
                      {notifications.length > 0 ? (
                        notifications.map(n => (
                          <div 
                            key={n.id} 
                            onClick={() => handleMarkNotificationRead(n.id)}
                            className={`p-3.5 border-b border-slate-100 flex items-start gap-3 cursor-pointer hover:bg-slate-50 transition ${
                              !n.read ? 'bg-indigo-50/20' : ''
                            }`}
                          >
                            <span className={`p-1.5 rounded mt-0.5 ${
                              n.type === 'bill' ? 'bg-amber-50 text-amber-600' : n.type === 'rescue' ? 'bg-rose-50 text-rose-600' : 'bg-indigo-50 text-indigo-600'
                            }`}>
                              <ShieldAlert className="w-3.5 h-3.5" />
                            </span>
                            <div className="flex-1">
                              <h5 className="text-xs font-semibold text-slate-800 leading-tight">{n.title}</h5>
                              <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{n.message}</p>
                              <span className="text-[9px] text-slate-400 block mt-1 font-mono">Alert logged</span>
                            </div>
                            <button 
                              onClick={(e) => { e.stopPropagation(); handleClearNotification(n.id); }}
                              className="text-slate-400 hover:text-rose-500 text-xs font-bold"
                            >
                              &times;
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="p-8 text-center text-xs text-slate-400">
                          No active workspace alarms.
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User Section / Login */}
            {user ? (
              <div className="flex items-center gap-3">
                <div className="hidden md:block text-right">
                  <span className="text-xs font-semibold text-slate-800 block leading-none">
                    {user.displayName || 'Friend'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 block mt-1">
                    Google Account Active
                  </span>
                </div>
                
                <button
                  onClick={handleSignOut}
                  className="p-2 hover:bg-rose-50 text-slate-500 hover:text-rose-600 rounded-xl transition cursor-pointer"
                  title="Log Out Workspace"
                >
                  <LogOut className="w-5 h-5" />
                </button>
              </div>
            ) : (
              <button
                onClick={handleSignIn}
                className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
              >
                <LogIn className="w-4 h-4" /> Sign In
              </button>
            )}

          </div>
        </header>

        {/* Workspace Synchronization Indicator banner */}
        {isAutoSyncingWorkspace && (
          <div className="bg-indigo-50 border-b border-indigo-100 px-6 py-3 flex items-center gap-3 text-indigo-700 text-xs font-semibold animate-pulse shrink-0">
            <RefreshCw className="w-4 h-4 animate-spin text-indigo-600 shrink-0" />
            <span>AVA is automatically scanning your Google Workspace (Gmail, Google Tasks, Calendar) to catalog new targets...</span>
          </div>
        )}

        {/* Dynamic Workspace Panel */}
        <main className="flex-1 p-6 md:p-8 max-w-7xl mx-auto w-full overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 15 }}
              transition={{ duration: 0.25 }}
            >
              {activeTab === 'dashboard' && (
                <HomeDashboard
                  tasks={tasks}
                  onToggleTask={(id) => {
                    const taskToToggle = tasks.find(t => t.id === id);
                    if (taskToToggle) {
                      const updated = { ...taskToToggle, status: (taskToToggle.status === 'completed' ? 'pending' : 'completed') as any };
                      handleSaveTask(updated);
                    }
                  }}
                  onAddTask={(t) => {
                    const nt: Task = {
                      id: `task_${Date.now()}`,
                      userId: user ? user.uid : 'offline_user',
                      title: t.title,
                      description: 'Added via Dashboard Quick Entry',
                      category: t.category,
                      priority: t.priority,
                      status: 'pending',
                      dueDate: t.dueDate,
                      estimatedTime: t.estimatedTime,
                      subtasks: [],
                      dependencies: [],
                      createdAt: Date.now()
                    };
                    handleSaveTask(nt);
                  }}
                  onOptimizeDay={handleTriggerDeadlineRescue}
                  habits={habits}
                  bills={bills}
                  userName={customDisplayName || (user?.displayName ? user.displayName.split(' ')[0] : 'Vinay')}
                  scheduleBlocks={scheduleBlocks}
                />
              )}

              {activeTab === 'profile' && (
                <div className="space-y-6">
                  {/* Profile Header Block */}
                  <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm relative overflow-hidden">
                    {/* Visual Background Accent bar */}
                    <div className={`absolute top-0 inset-x-0 h-2 bg-gradient-to-r ${getAccentClasses(profileAccent).gradient}`} />
                    
                    <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                      <div className="flex flex-col sm:flex-row items-center sm:items-start md:items-center gap-5 w-full">
                        {/* Avatar */}
                        <div className={`w-18 h-18 rounded-2xl flex items-center justify-center text-white font-display font-bold text-2xl shrink-0 shadow-md bg-gradient-to-br ${getAccentClasses(profileAccent).gradient}`}>
                          {customDisplayName 
                            ? customDisplayName.slice(0, 2).toUpperCase() 
                            : user?.displayName 
                              ? user.displayName.slice(0, 2).toUpperCase() 
                              : "FR"}
                        </div>
                        
                        <div className="text-center sm:text-left space-y-1 flex-1 min-w-0">
                          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                            <h3 className="font-display font-bold text-slate-800 text-lg md:text-xl tracking-tight leading-none truncate">
                              {customDisplayName || user?.displayName || 'Friend'}
                            </h3>
                            <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider ${getAccentClasses(profileAccent).badge}`}>
                              Pro Architect
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 font-mono flex items-center justify-center sm:justify-start gap-1">
                            <Mail className="w-3.5 h-3.5 inline" /> {customEmail || user?.email || 'offline-sandbox@ava.ai'}
                          </p>
                          <p className="text-xs text-slate-550 font-medium italic">
                            "{profileBio}"
                          </p>
                          
                          {/* Extra personal details and assistant metadata */}
                          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3 border-t border-slate-100 text-slate-500 w-full text-xs">
                            <p className="flex items-center gap-1.5 justify-center sm:justify-start font-medium text-slate-650">
                              <Phone className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{customPhone}</span>
                            </p>
                            <p className="flex items-center gap-1.5 justify-center sm:justify-start font-medium text-slate-650">
                              <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span>{customLocation}</span>
                            </p>
                            <p className="flex items-center gap-1.5 justify-center sm:justify-start font-bold text-indigo-650 font-mono">
                              <MessageSquareCode className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                              <span>AI: {voiceAssistantName}</span>
                            </p>
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-row flex-wrap gap-2 w-full md:w-auto shrink-0">
                        <button
                          onClick={() => {
                            setEditableDisplayName(customDisplayName || user?.displayName || '');
                            setEditableBio(profileBio);
                            setEditableEmail(customEmail || user?.email || 'offline-sandbox@ava.ai');
                            setEditablePhone(customPhone);
                            setEditableLocation(customLocation);
                            setEditableAssistantName(voiceAssistantName);
                            setEditableFocusBudget(focusBudget);
                            setEditableWorkStyle(workStyle);
                            setIsEditingProfile(!isEditingProfile);
                          }}
                          className="flex-1 sm:flex-initial px-4 py-2 border border-slate-200 hover:border-slate-300 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-800 bg-slate-50 hover:bg-slate-100/60 transition cursor-pointer flex items-center justify-center gap-1.5"
                        >
                          <Settings className="w-3.5 h-3.5" />
                          {isEditingProfile ? "View Profile" : "Edit Settings & Details"}
                        </button>
                        
                        <button
                          onClick={() => googleToken ? handleAutoSyncWorkspace(googleToken) : handleAddNotification("Simulation Sync 🔄", "Triggered manual workspace cache validation.", "system")}
                          disabled={isAutoSyncingWorkspace}
                          className={`flex-1 sm:flex-initial px-4 py-2 rounded-xl text-xs font-bold text-white transition cursor-pointer flex items-center justify-center gap-1.5 ${getAccentClasses(profileAccent).bg} hover:opacity-90 disabled:opacity-50`}
                        >
                          <RefreshCw className={`w-3.5 h-3.5 ${isAutoSyncingWorkspace ? 'animate-spin' : ''}`} />
                          Sync Workspace
                        </button>
                      </div>
                    </div>

                    {/* Edit Profile Pane Overlay/Section */}
                    {isEditingProfile && (
                      <div className="mt-6 pt-6 border-t border-slate-100 space-y-5">
                        <h4 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">Customize Identity Configuration</h4>
                        
                        {/* Part 1: Personal Details */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-3">
                          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <User className="w-3.5 h-3.5 text-indigo-500" /> 1. Personal Details Update
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Display Alias / Full Name</label>
                              <input
                                type="text"
                                value={editableDisplayName}
                                onChange={(e) => setEditableDisplayName(e.target.value)}
                                placeholder="Your full name or alias..."
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Professional Slogan / Bio</label>
                              <input
                                type="text"
                                value={editableBio}
                                onChange={(e) => setEditableBio(e.target.value)}
                                placeholder="Productivity motto or role..."
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Contact Email Address</label>
                              <input
                                type="email"
                                value={editableEmail}
                                onChange={(e) => setEditableEmail(e.target.value)}
                                placeholder="Email address..."
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Phone / Contact Number</label>
                              <input
                                type="text"
                                value={editablePhone}
                                onChange={(e) => setEditablePhone(e.target.value)}
                                placeholder="Telephone..."
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                              />
                            </div>

                            <div className="sm:col-span-2">
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Location / Timezone Indicator</label>
                              <input
                                type="text"
                                value={editableLocation}
                                onChange={(e) => setEditableLocation(e.target.value)}
                                placeholder="City, Country or Timezone..."
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm"
                              />
                            </div>
                          </div>
                        </div>

                        {/* Part 2: Assistant Configuration */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-3">
                          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                            <MessageSquareCode className="w-3.5 h-3.5 text-indigo-500" /> 2. AI Assistant Settings
                          </p>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-500 mb-1">AI Voice Assistant Custom Name</label>
                            <input
                              type="text"
                              value={editableAssistantName}
                              onChange={(e) => setEditableAssistantName(e.target.value)}
                              placeholder="Name your assistant (e.g., AVA, Jarvis, Athena...)"
                              className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm font-semibold"
                            />
                            <p className="text-[10px] text-slate-400 mt-1 font-mono">This name will be applied across the Voice assistant console, visual greetings, and chat log notifications.</p>
                          </div>
                        </div>

                        {/* Part 3: Workspace Color Themes & Global Layout Themes */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-4">
                          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <Sparkles className="w-3.5 h-3.5 text-indigo-500" /> 3. Themes & Branding Options
                          </p>
                          
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-2">Global Visual Theme</label>
                              <div className="grid grid-cols-2 gap-2">
                                {[
                                  { id: 'slate', name: 'Default Slate', desc: 'Clean slate & indigo', colors: 'bg-white border-slate-200 text-slate-800' },
                                  { id: 'sepia', name: 'Warm Sepia', desc: 'Soft sepia & amber', colors: 'bg-[#FAF6EE] border-[#F0E6D2] text-amber-950' },
                                  { id: 'nordic', name: 'Nordic Dark', desc: 'Cozy deep dark blue', colors: 'bg-[#1E293B] border-slate-700 text-slate-100' },
                                  { id: 'cyber', name: 'Cyber Midnight', desc: 'Neon cyan terminal', colors: 'bg-black border-[#00FFCC]/40 text-[#00FFCC]' }
                                ].map((t) => (
                                  <button
                                    key={t.id}
                                    type="button"
                                    onClick={() => setCurrentTheme(t.id as any)}
                                    className={`p-2.5 rounded-xl border text-left transition relative cursor-pointer hover:scale-[1.02] ${t.colors} ${
                                      currentTheme === t.id ? 'ring-2 ring-indigo-500 scale-[1.02]' : ''
                                    }`}
                                  >
                                    <span className="block text-xs font-bold leading-tight">{t.name}</span>
                                    <span className="block text-[10px] opacity-75 mt-0.5 leading-none">{t.desc}</span>
                                    {currentTheme === t.id && (
                                      <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-2">Select Accent Highlight Color</label>
                              <div className="grid grid-cols-2 gap-2">
                                {['indigo', 'emerald', 'amber', 'rose', 'purple', 'slate'].map((color) => (
                                  <button
                                    key={color}
                                    type="button"
                                    onClick={() => setProfileAccent(color)}
                                    className={`px-3 py-1.5 rounded-lg border flex items-center gap-2 transition capitalize cursor-pointer ${
                                      profileAccent === color 
                                        ? 'border-slate-800 bg-white font-bold' 
                                        : 'border-slate-200 bg-white/70 hover:border-slate-300'
                                    }`}
                                    title={`${color} Accent`}
                                  >
                                    <span className={`w-2.5 h-2.5 rounded-full bg-${color === 'amber' ? 'amber-500' : color === 'slate' ? 'slate-600' : color + '-600'}`} />
                                    <span className="text-[11px] text-slate-700">{color}</span>
                                  </button>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Part 4: Personal Preferences & Details */}
                        <div className="bg-slate-50/50 p-4 rounded-xl border border-slate-200/60 space-y-3">
                          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
                            <Activity className="w-3.5 h-3.5 text-indigo-500" /> 4. Personal Preferences & Details
                          </p>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Daily Focus Session Budget (Hours)</label>
                              <input
                                type="number"
                                min="2"
                                max="16"
                                value={editableFocusBudget}
                                onChange={(e) => setEditableFocusBudget(parseInt(e.target.value, 10) || 6)}
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm font-semibold text-slate-850"
                              />
                            </div>

                            <div>
                              <label className="block text-[11px] font-semibold text-slate-500 mb-1">Preferred Productivity Workstyle</label>
                              <select
                                value={editableWorkStyle}
                                onChange={(e) => setEditableWorkStyle(e.target.value)}
                                className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-sm font-semibold text-slate-800"
                              >
                                <option value="Focus Blocks">Focus Blocks (90-120 mins)</option>
                                <option value="Pomodoro Intervals">Pomodoro Intervals (25 mins)</option>
                                <option value="Action-Item Sprints">Action-Item Sprints (45 mins)</option>
                              </select>
                            </div>
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2">
                          <button
                            onClick={() => setIsEditingProfile(false)}
                            className="px-4 py-2 border border-slate-200 hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-600 cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={() => {
                              setCustomDisplayName(editableDisplayName);
                              setProfileBio(editableBio);
                              setCustomEmail(editableEmail);
                              setCustomPhone(editablePhone);
                              setCustomLocation(editableLocation);
                              setVoiceAssistantName(editableAssistantName);
                              setFocusBudget(editableFocusBudget);
                              setWorkStyle(editableWorkStyle);
                              
                              localStorage.setItem('ava_custom_display_name', editableDisplayName);
                              localStorage.setItem('ava_profile_bio', editableBio);
                              localStorage.setItem('ava_custom_email', editableEmail);
                              localStorage.setItem('ava_custom_phone', editablePhone);
                              localStorage.setItem('ava_custom_location', editableLocation);
                              localStorage.setItem('ava_voice_assistant_name', editableAssistantName);
                              localStorage.setItem('ava_profile_accent', profileAccent);
                              localStorage.setItem('ava_theme_mode', currentTheme);
                              localStorage.setItem('ava_focus_budget', editableFocusBudget.toString());
                              localStorage.setItem('ava_work_style', editableWorkStyle);

                              setIsEditingProfile(false);
                              handleAddNotification(
                                "Profile Updated! 🎨",
                                "Successfully updated your workspace configuration.",
                                "system"
                              );
                            }}
                            className={`px-4 py-2 ${getAccentClasses(profileAccent).bg} hover:opacity-90 text-white rounded-xl text-xs font-bold transition cursor-pointer`}
                          >
                            Apply Settings
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Profile Layout Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Left & Middle Column: Stats and Insights */}
                    <div className="md:col-span-2 space-y-6">
                      
                      {/* Workspace Health Stats */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                        <h4 className="font-display font-semibold text-slate-800 text-sm mb-4">Workspace Statistics Ledger</h4>
                        
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                          <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Targets</span>
                            <span className="text-xl font-bold text-slate-800">
                              {tasks.filter(t => t.status === 'completed').length} / {tasks.length}
                            </span>
                            <span className="text-[9px] text-slate-400 mt-1">Items Completed</span>
                          </div>

                          <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Routines</span>
                            <span className="text-xl font-bold text-slate-800 flex items-center justify-center gap-1">
                              <Flame className="w-5 h-5 text-amber-500 fill-amber-100" />
                              {habits.length}
                            </span>
                            <span className="text-[9px] text-slate-400 mt-1">Streaking Habits</span>
                          </div>

                          <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Fiscal</span>
                            <span className="text-xl font-bold text-slate-800">
                              {bills.filter(b => b.status === 'paid').length} / {bills.length}
                            </span>
                            <span className="text-[9px] text-slate-400 mt-1">Liabilities Paid</span>
                          </div>

                          <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-100 flex flex-col items-center justify-center text-center">
                            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest mb-1">Alarms</span>
                            <span className="text-xl font-bold text-slate-800 flex items-center justify-center gap-1">
                              <Bell className="w-5 h-5 text-rose-500 fill-rose-50" />
                              {notifications.length}
                            </span>
                            <span className="text-[9px] text-slate-400 mt-1">Logged Warnings</span>
                          </div>
                        </div>
                      </div>

                      {/* Productivity insights & checklist */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                        <h4 className="font-display font-semibold text-slate-800 text-sm mb-4">Workspace Performance Audit</h4>
                        <div className="space-y-3.5">
                          {/* Item 1 */}
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800">Agentic Deadline Rescue Diagnostics Ready</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">The algorithm will instantly reorganise your task dates to fit critical academic constraints if warning alarms are raised.</p>
                            </div>
                          </div>
                          
                          {/* Item 2 */}
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800">Google OAuth Authorization Set</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">Secure Google API scopes are granted in-memory, permitting automated scanning of bills and synchronized tasks.</p>
                            </div>
                          </div>

                          {/* Item 3 */}
                          <div className="flex items-start gap-3">
                            <CheckCircle2 className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" />
                            <div>
                              <p className="text-xs font-semibold text-slate-800">Dynamic Audio Synthesizer Integrated</p>
                              <p className="text-[11px] text-slate-500 mt-0.5">The voice assistant features a local speech output loop to provide hands-free updates on active workloads.</p>
                            </div>
                          </div>
                        </div>
                      </div>

                    </div>

                    {/* Right Column: Google cloud Integration list & Custom config */}
                    <div className="md:col-span-1 space-y-6">
                      
                      {/* Integrations checklist */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                        <h4 className="font-display font-semibold text-slate-800 text-sm mb-3.5 flex items-center gap-1.5">
                          <Activity className="w-4 h-4 text-indigo-600" />
                          API Connection Status
                        </h4>

                        <div className="space-y-4">
                          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                            <div className="space-y-0.5">
                              <span className="font-semibold text-slate-800 block">Google Calendar API</span>
                              <span className="text-[10px] text-slate-400 block font-mono">Scope: calendar.events</span>
                            </div>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded uppercase tracking-wider font-mono">
                              {googleToken ? "Active" : "Offline Sandbox"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                            <div className="space-y-0.5">
                              <span className="font-semibold text-slate-800 block">Gmail Inbox Reader</span>
                              <span className="text-[10px] text-slate-400 block font-mono">Scope: gmail.readonly</span>
                            </div>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded uppercase tracking-wider font-mono">
                              {googleToken ? "Active" : "Offline Sandbox"}
                            </span>
                          </div>

                          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs">
                            <div className="space-y-0.5">
                              <span className="font-semibold text-slate-800 block">Google Tasks Service</span>
                              <span className="text-[10px] text-slate-400 block font-mono">Scope: tasks</span>
                            </div>
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 text-[9px] font-bold rounded uppercase tracking-wider font-mono">
                              {googleToken ? "Active" : "Offline Sandbox"}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Custom Quick Preferences toggles */}
                      <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-sm">
                        <h4 className="font-display font-semibold text-slate-800 text-sm mb-3.5">Preferences</h4>
                        
                        <div className="space-y-3.5 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-600">Smart Alerts</span>
                            <button 
                              onClick={() => setIsNotificationsEnabled(!isNotificationsEnabled)}
                              className={`w-9 h-5 rounded-full transition-colors relative focus:outline-none ${isNotificationsEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
                            >
                              <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${isNotificationsEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-600">Audio Feedback</span>
                            <button 
                              onClick={() => setIsVoiceResponsesEnabled(!isVoiceResponsesEnabled)}
                              className={`w-9 h-5 rounded-full transition-colors relative focus:outline-none ${isVoiceResponsesEnabled ? 'bg-indigo-600' : 'bg-slate-200'}`}
                            >
                              <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${isVoiceResponsesEnabled ? 'translate-x-4' : 'translate-x-0'}`} />
                            </button>
                          </div>

                          <div className="flex items-center justify-between">
                            <span className="font-medium text-slate-600">Compact Table Layout</span>
                            <button 
                              onClick={() => setIsCompactUI(!isCompactUI)}
                              className={`w-9 h-5 rounded-full transition-colors relative focus:outline-none ${isCompactUI ? 'bg-indigo-600' : 'bg-slate-200'}`}
                            >
                              <span className={`absolute top-0.5 left-0.5 bg-white w-4 h-4 rounded-full transition-transform ${isCompactUI ? 'translate-x-4' : 'translate-x-0'}`} />
                            </button>
                          </div>

                          <div className="pt-3.5 border-t border-slate-100 flex flex-col gap-2">
                            <button
                              onClick={() => {
                                playNotificationSound('deadline');
                                setTasks(currentTasks => {
                                  setBills(currentBills => {
                                    checkAndPlayDeadlineAlerts(currentTasks, currentBills);
                                    return currentBills;
                                  });
                                  return currentTasks;
                                });
                              }}
                              className="w-full bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold py-2 px-3 rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" style={{ animationDuration: '3s' }} />
                              Scan Deadlines & Test Alarm Chime
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Dangerous Factory Reset Zone */}
                      <div className="bg-rose-50/50 border border-rose-100 rounded-2xl p-5 shadow-sm">
                        <h4 className="font-display font-bold text-rose-800 text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4" />
                          Danger Action Zone
                        </h4>
                        <p className="text-[11px] text-slate-500 leading-normal mb-3.5">
                          Restores initial onboarding presets and deletes all custom items permanently from your Firebase Firestore.
                        </p>
                        <button
                          onClick={handleResetWorkspace}
                          className="w-full bg-white border border-rose-200 hover:border-rose-300 hover:bg-rose-50 text-rose-700 text-xs font-bold py-2 px-3 rounded-xl transition cursor-pointer"
                        >
                          Reset Workspace Cache
                        </button>
                      </div>

                    </div>
                  </div>

                  {/* Reports & Analytics Embedded Dashboard Section */}
                  <div className="pt-6 border-t border-slate-200">
                    <div className="mb-4">
                      <h4 className="font-display font-semibold text-sm text-slate-800">Workspace Reports & Analytics</h4>
                      <p className="text-xs text-slate-500">Real-time charts, completion trends, priority metrics, and breakdown of active workflow domains.</p>
                    </div>
                    <DashboardAnalytics
                      tasks={tasks}
                      bills={bills}
                      habits={habits}
                    />
                  </div>
                </div>
              )}

              {activeTab === 'tasks' && (
                <TaskBoard
                  tasks={tasks}
                  onSaveTask={handleSaveTask}
                  onRemoveTask={handleRemoveTask}
                />
              )}

              {activeTab === 'goals' && (
                <GoalHabitTracker
                  goals={goals}
                  habits={habits}
                  onSaveGoal={handleSaveGoal}
                  onRemoveGoal={handleRemoveGoal}
                  onSaveHabit={handleSaveHabit}
                  onRemoveHabit={handleRemoveHabit}
                  onBulkAddTasks={handleBulkAddTasks}
                  onAddNotification={handleAddNotification}
                />
              )}

              {activeTab === 'finances' && (
                <FinancialTracker
                  bills={bills}
                  googleToken={googleToken}
                  onSaveBill={handleSaveBill}
                  onRemoveBill={handleRemoveBill}
                  onBulkAddTasks={handleBulkAddTasks}
                  onBulkAddBills={handleBulkAddBills}
                  onAddNotification={handleAddNotification}
                />
              )}

              {activeTab === 'calendar' && (
                <AICalendarScheduler
                  tasks={tasks}
                  googleToken={googleToken}
                  onAddNotification={handleAddNotification}
                  scheduleBlocks={scheduleBlocks}
                  setScheduleBlocks={setScheduleBlocks}
                />
              )}

              {activeTab === 'voice' && (
                <VoiceAssistantPanel
                  userEmail={user ? user.email || 'friend' : 'friend'}
                  assistantName={voiceAssistantName}
                  onAddTask={(title, priority, cat, dueDate, estimatedTime) => {
                    const nt: Task = {
                      id: `task_${Date.now()}`,
                      userId: user ? user.uid : 'offline_user',
                      title,
                      description: 'Created via AVA Voice Command Assistant',
                      category: cat || 'personal',
                      priority: priority || 'medium',
                      status: 'pending',
                      dueDate: dueDate || new Date().toISOString().split('T')[0],
                      estimatedTime: estimatedTime || 30,
                      subtasks: [],
                      dependencies: [],
                      createdAt: Date.now()
                    };
                    handleSaveTask(nt);
                  }}
                  onAddScheduleBlock={(title, date, startTime, endTime, category, description) => {
                    const newBlock: ScheduleBlock = {
                      id: `sb_${Date.now()}`,
                      title,
                      date: date || new Date().toISOString().split('T')[0],
                      startTime: startTime || '10:00',
                      endTime: endTime || '11:00',
                      category: category || 'personal',
                      description: description || 'Scheduled via AVA Voice Assistant'
                    };
                    setScheduleBlocks(prev => [...prev, newBlock]);
                  }}
                  onAddNotification={handleAddNotification}
                />
              )}

              {activeTab === 'analytics' && (
                <div className="bg-white border border-slate-200/80 rounded-2xl p-6 shadow-sm">
                  <h3 className="font-display font-bold text-slate-800 text-lg mb-5">Workspace Analytics Overview</h3>
                  <DashboardAnalytics
                    tasks={tasks}
                    bills={bills}
                    habits={habits}
                  />
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Deadline Rescue Modal Panel */}
      <AnimatePresence>
        {showRescueModal && (
          <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-2xl shadow-xl max-w-lg w-full p-6 border border-slate-100 flex flex-col max-h-[85vh]"
            >
              <div className="flex justify-between items-center pb-3 border-b border-slate-100 shrink-0">
                <div className="flex items-center gap-2 text-rose-600">
                  <ShieldAlert className="w-5 h-5 animate-pulse" />
                  <h4 className="font-display font-bold text-slate-900 text-base">Deadline Rescue Diagnostics</h4>
                </div>
                <button 
                  onClick={() => setShowRescueModal(false)} 
                  className="text-slate-400 hover:text-slate-600 font-bold text-sm"
                >
                  &times;
                </button>
              </div>

              <div className="flex-1 overflow-y-auto py-4 space-y-4 pr-1">
                {isRescuing ? (
                  <div className="text-center py-12 space-y-3">
                    <span className="relative flex h-10 w-10 mx-auto">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-10 w-10 bg-rose-500 items-center justify-center text-white">
                        <Activity className="w-5 h-5 animate-spin" />
                      </span>
                    </span>
                    <p className="text-sm font-semibold text-slate-700">Analyzing scheduling buffers & tight parameters...</p>
                    <p className="text-xs text-slate-400 font-mono">Invoking Gemini Rescue Optimization models...</p>
                  </div>
                ) : rescueResult ? (
                  <div className="space-y-4">
                    {/* Diagnosis report */}
                    <div className="bg-rose-50/50 p-4 rounded-xl border border-rose-100/50">
                      <h5 className="text-xs font-bold text-rose-800 uppercase tracking-wide mb-1 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4" /> Diagnosis & Rescue Strategy
                      </h5>
                      <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                        {rescueResult.rescuePlan}
                      </p>
                    </div>

                    {/* Task Reorganizations */}
                    {rescueResult.reorganizedTasks && rescueResult.reorganizedTasks.length > 0 && (
                      <div>
                        <h5 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">Suggested Scheduling Postponements</h5>
                        <div className="space-y-2">
                          {rescueResult.reorganizedTasks.map((re, idx) => {
                            const taskRef = tasks.find(t => t.id === re.taskId);
                            return (
                              <div key={idx} className="p-3 bg-slate-50 rounded-xl border border-slate-100 text-xs">
                                <div className="flex justify-between font-semibold text-slate-800 mb-1">
                                  <span>{taskRef ? taskRef.title : "Active Goal Milestones"}</span>
                                  <span className="text-[10px] text-rose-600 font-mono">Shift to: {re.suggestedDueDate}</span>
                                </div>
                                <p className="text-[11px] text-slate-500 leading-snug font-sans">{re.reason}</p>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Recommended deep work blocks */}
                    {rescueResult.suggestedFocusBlocks && rescueResult.suggestedFocusBlocks.length > 0 && (
                      <div>
                        <h5 className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider mb-2">Optimal Deep Work focus reserves</h5>
                        <div className="space-y-1.5">
                          {rescueResult.suggestedFocusBlocks.map((fb, idx) => {
                            const sTime = new Date(fb.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            return (
                              <div key={idx} className="p-2 bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs rounded-lg flex justify-between items-center font-semibold">
                                <span className="flex items-center gap-1.5">
                                  <Clock className="w-3.5 h-3.5" /> {fb.title}
                                </span>
                                <span className="font-mono text-[10px]">{sTime}</span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400 text-center py-6">Unable to generate a rescue plan. All deadlines are within safe buffer parameters.</p>
                )}
              </div>

              {!isRescuing && rescueResult && (
                <div className="pt-3 border-t border-slate-100 flex justify-end gap-2 shrink-0">
                  <button
                    onClick={() => setShowRescueModal(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-xl text-xs font-semibold"
                  >
                    Decline Shift
                  </button>
                  <button
                    onClick={handleAcceptRescuePlan}
                    className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold"
                  >
                    Implement Rescue Plan
                  </button>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
}
