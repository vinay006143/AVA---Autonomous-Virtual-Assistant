import React, { useState, useEffect, useRef } from 'react';
import { Task, TaskCategory, TaskPriority, TaskStatus, Subtask } from '../types';
import { 
  Plus, Search, CheckCircle2, Circle, AlertCircle, Clock, Trash2, Pencil,
  ChevronDown, ChevronUp, Tag, PlusCircle, Paperclip, AlertTriangle,
  Flame, Gauge, Mic, MicOff, Play, Pause, RotateCcw, Sparkles, Check,
  Zap, Compass, RefreshCw, Volume2, VolumeX, Eye, BookOpen, Brain, ListTodo
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// Helper function to calculate urgency score and details
export const getUrgencyScore = (dueDateStr: string | undefined, isCompleted: boolean) => {
  if (isCompleted) {
    return {
      score: 0,
      label: 'Completed',
      colorClass: 'bg-emerald-500',
      textClass: 'text-emerald-700 bg-emerald-50 border-emerald-200'
    };
  }

  if (!dueDateStr) {
    return {
      score: 0,
      label: 'No Due Date',
      colorClass: 'bg-slate-300',
      textClass: 'text-slate-500 bg-slate-50 border-slate-200'
    };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(dueDateStr);
  due.setHours(0, 0, 0, 0);

  const diffTime = due.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  let score = 0;
  let label = '';
  let colorClass = '';
  let textClass = '';

  if (diffDays < 0) {
    // Overdue task
    score = Math.min(100, 90 + Math.abs(diffDays) * 2);
    label = `Overdue by ${Math.abs(diffDays)}d`;
    colorClass = 'bg-rose-600';
    textClass = 'text-rose-700 bg-rose-50 border-rose-200 animate-pulse font-semibold';
  } else if (diffDays === 0) {
    score = 90;
    label = 'Due Today';
    colorClass = 'bg-rose-500';
    textClass = 'text-rose-600 bg-rose-50 border-rose-200 font-semibold';
  } else if (diffDays === 1) {
    score = 80;
    label = 'Due Tomorrow';
    colorClass = 'bg-orange-500';
    textClass = 'text-orange-600 bg-orange-50 border-orange-200';
  } else if (diffDays === 2) {
    score = 65;
    label = 'Due in 2d';
    colorClass = 'bg-amber-500';
    textClass = 'text-amber-600 bg-amber-50 border-amber-200';
  } else if (diffDays <= 4) {
    score = 45;
    label = `Due in ${diffDays}d`;
    colorClass = 'bg-yellow-500';
    textClass = 'text-yellow-600 bg-yellow-50 border-yellow-200';
  } else if (diffDays <= 7) {
    score = 25;
    label = `Due in ${diffDays}d`;
    colorClass = 'bg-indigo-500';
    textClass = 'text-indigo-600 bg-indigo-50 border-indigo-200';
  } else {
    score = 10;
    label = `Due in ${diffDays}d`;
    colorClass = 'bg-emerald-500';
    textClass = 'text-emerald-600 bg-emerald-50 border-emerald-200';
  }

  return {
    score,
    label,
    colorClass,
    textClass
  };
};

interface TaskBoardProps {
  tasks: Task[];
  onSaveTask: (task: Task) => void;
  onRemoveTask: (taskId: string) => void;
}

// Smart NLP command parser
const parseSmartCommand = (cmd: string) => {
  const normalized = cmd.toLowerCase().trim();
  
  // 1. Detect Category
  let category: TaskCategory = 'personal';
  const categories: TaskCategory[] = ['personal', 'work', 'academic', 'health', 'finance', 'leisure', 'other'];
  for (const cat of categories) {
    if (normalized.includes(`space:${cat}`) || normalized.includes(`category:${cat}`) || normalized.includes(`for ${cat}`) || normalized.includes(` ${cat} `)) {
      category = cat;
      break;
    }
  }

  // 2. Detect Priority
  let priority: TaskPriority = 'medium';
  if (normalized.includes('high priority') || normalized.includes('priority:high') || normalized.includes('urgent') || normalized.includes('critical') || normalized.includes('high priority task')) {
    priority = 'high';
  } else if (normalized.includes('low priority') || normalized.includes('priority:low') || normalized.includes('chill') || normalized.includes('low priority task')) {
    priority = 'low';
  } else if (normalized.includes('medium priority') || normalized.includes('priority:medium')) {
    priority = 'medium';
  }

  // 3. Detect Due Date
  let dueDate = new Date().toISOString().split('T')[0];
  const dateRegex = /\b(202\d-\d{2}-\d{2})\b/;
  const dateMatch = normalized.match(dateRegex);
  if (dateMatch) {
    dueDate = dateMatch[1];
  } else if (normalized.includes('today')) {
    dueDate = new Date().toISOString().split('T')[0];
  } else if (normalized.includes('tomorrow')) {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    dueDate = tomorrow.toISOString().split('T')[0];
  } else if (normalized.includes('next week') || normalized.includes('in a week')) {
    const nextWeek = new Date();
    nextWeek.setDate(nextWeek.getDate() + 7);
    dueDate = nextWeek.toISOString().split('T')[0];
  } else if (normalized.includes('by friday') || normalized.includes('on friday') || normalized.includes('friday')) {
    const today = new Date();
    const resultDate = new Date();
    const currentDay = today.getDay();
    const distance = (5 - currentDay + 7) % 7;
    resultDate.setDate(today.getDate() + (distance === 0 ? 7 : distance));
    dueDate = resultDate.toISOString().split('T')[0];
  } else if (normalized.includes('by monday') || normalized.includes('on monday') || normalized.includes('monday')) {
    const today = new Date();
    const resultDate = new Date();
    const currentDay = today.getDay();
    const distance = (1 - currentDay + 7) % 7;
    resultDate.setDate(today.getDate() + (distance === 0 ? 7 : distance));
    dueDate = resultDate.toISOString().split('T')[0];
  }

  // 4. Estimate Time
  let estimatedTime = 30;
  const timeMatch = normalized.match(/(\d+)\s*(mins|min|minutes|hour|hours|hr|hrs)/);
  if (timeMatch) {
    const val = parseInt(timeMatch[1], 10);
    const unit = timeMatch[2];
    if (unit.startsWith('hour') || unit.startsWith('hr')) {
      estimatedTime = val * 60;
    } else {
      estimatedTime = val;
    }
  }

  // 5. Title Extraction (clean up command prefix and descriptors)
  let title = cmd;
  title = title.replace(new RegExp(`space:${category}`, 'gi'), '');
  title = title.replace(new RegExp(`category:${category}`, 'gi'), '');
  title = title.replace(new RegExp(`for ${category}`, 'gi'), '');
  title = title.replace(/high priority/gi, '');
  title = title.replace(/low priority/gi, '');
  title = title.replace(/medium priority/gi, '');
  title = title.replace(/priority:high/gi, '');
  title = title.replace(/priority:low/gi, '');
  title = title.replace(/priority:medium/gi, '');
  title = title.replace(/urgent/gi, '');
  title = title.replace(/critical/gi, '');
  title = title.replace(/chill/gi, '');
  title = title.replace(/\b(202\d-\d{2}-\d{2})\b/g, '');
  title = title.replace(/today/gi, '');
  title = title.replace(/tomorrow/gi, '');
  title = title.replace(/next week/gi, '');
  title = title.replace(/in a week/gi, '');
  title = title.replace(/by friday/gi, '');
  title = title.replace(/on friday/gi, '');
  title = title.replace(/by monday/gi, '');
  title = title.replace(/on monday/gi, '');

  if (timeMatch) {
    title = title.replace(new RegExp(timeMatch[0], 'gi'), '');
  }

  title = title.replace(/^add task/i, '');
  title = title.replace(/^create task/i, '');
  title = title.replace(/^schedule/i, '');
  title = title.replace(/^add/i, '');
  title = title.replace(/^create/i, '');
  title = title.replace(/[\s,.-]+$/, '').replace(/^\s+/, '').trim();
  
  if (!title) {
    title = cmd;
  }

  return { title, category, priority, dueDate, estimatedTime };
};

export default function TaskBoard({ tasks, onSaveTask, onRemoveTask }: TaskBoardProps) {
  const [customCategories, setCustomCategories] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('custom_task_categories');
      if (saved) {
        try {
          return JSON.parse(saved);
        } catch (e) {}
      }
    }
    return ['personal', 'work', 'marketing', 'operation', 'academic', 'health', 'finance', 'leisure', 'other'];
  });

  useEffect(() => {
    localStorage.setItem('custom_task_categories', JSON.stringify(customCategories));
  }, [customCategories]);

  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [showNewCategoryForm, setShowNewCategoryForm] = useState(false);

  const handleAddCustomCategory = () => {
    const cleaned = newCategoryInput.trim().toLowerCase();
    if (!cleaned) return;
    if (customCategories.includes(cleaned)) {
      setNewCategoryInput('');
      setShowNewCategoryForm(false);
      return;
    }
    const updated = [...customCategories, cleaned];
    setCustomCategories(updated);
    setNewCategoryInput('');
    setShowNewCategoryForm(false);
  };

  const [activeTab, setActiveTab] = useState<TaskCategory | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterPriority, setFilterPriority] = useState<TaskPriority | 'all'>('all');
  const [filterStatus, setFilterStatus] = useState<TaskStatus | 'all'>('all');

  // Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<TaskCategory>('personal');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [estimatedTime, setEstimatedTime] = useState<number>(30);
  const [notes, setNotes] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const [subtasks, setSubtasks] = useState<string[]>([]);
  const [dependencies, setDependencies] = useState<string[]>([]);
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [deletingTaskId, setDeletingTaskId] = useState<string | null>(null);

  // Expanded task ID track
  const [expandedTaskId, setExpandedTaskId] = useState<string | null>(null);

  // --- SMART FEATURES STATE ---
  const [smartInput, setSmartInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSupported, setIsSupported] = useState(false);
  const [isCommandPanelOpen, setIsCommandPanelOpen] = useState(false);
  const [parsedPreview, setParsedPreview] = useState<any>(null);
  const recognitionRef = useRef<any>(null);

  // Pomodoro Focus Timer State
  const [activeFocusTaskId, setActiveFocusTaskId] = useState<string | null>(null);
  const [focusTimeLeft, setFocusTimeLeft] = useState(1500); // 25 mins
  const [isFocusRunning, setIsFocusRunning] = useState(false);
  const [focusSessionType, setFocusSessionType] = useState<'work' | 'break'>('work');
  const [soundActive, setSoundActive] = useState(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const oscillatorRef = useRef<OscillatorNode | null>(null);

  // AI Priorities Auditor State
  const [isAuditOpen, setIsAuditOpen] = useState(false);
  const [suggestedTimeline, setSuggestedTimeline] = useState<any[]>([]);
  const [auditReasoning, setAuditReasoning] = useState('');

  // Live Parse Smart Command preview
  useEffect(() => {
    if (smartInput.trim()) {
      const parsed = parseSmartCommand(smartInput);
      setParsedPreview(parsed);
    } else {
      setParsedPreview(null);
    }
  }, [smartInput]);

  // Web Speech API initialization
  useEffect(() => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (SpeechRecognition) {
      setIsSupported(true);
      const rec = new SpeechRecognition();
      rec.continuous = false;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onstart = () => {
        setIsListening(true);
      };

      rec.onresult = (event: any) => {
        if (event.results && event.results[0] && event.results[0][0]) {
          const transcript = event.results[0][0].transcript;
          setSmartInput(transcript);
        }
      };

      rec.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  // Web Audio Focus Binaural Hum Synthesizer
  const playFocusSound = () => {
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      // Create a soft, soothing low-frequency sine wave (binaural focus frequency ~140Hz)
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, ctx.currentTime); // alpha/theta border focus frequency
      gainNode.gain.setValueAtTime(0.08, ctx.currentTime); // very soft/quiet
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start();
      oscillatorRef.current = osc;
      setSoundActive(true);
    } catch (e) {
      console.warn("Audio Context error:", e);
    }
  };

  const stopFocusSound = () => {
    if (oscillatorRef.current) {
      try {
        oscillatorRef.current.stop();
        oscillatorRef.current.disconnect();
      } catch (e) {}
      oscillatorRef.current = null;
    }
    setSoundActive(false);
  };

  const playChime = () => {
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(528, ctx.currentTime); // solfeggio frequency for transformation/miracles
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.3); // lovely bright chime
      
      gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      
      osc.start();
      osc.stop(ctx.currentTime + 1.3);
    } catch (e) {}
  };

  // Pomodoro Countdown Timer Hook
  useEffect(() => {
    let timer: any = null;
    if (isFocusRunning && activeFocusTaskId) {
      timer = setInterval(() => {
        setFocusTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timer);
            setIsFocusRunning(false);
            stopFocusSound();
            playChime();
            
            // Toggle session type or wrap up
            if (focusSessionType === 'work') {
              alert("Incredible Focus! Your work block is complete. Time for a well-deserved short break! 🥳🌸");
              setFocusSessionType('break');
              return 300; // 5 mins break
            } else {
              alert("Break's over! Ready for another hyper-focused block? Let's do this! 💪🎯");
              setFocusSessionType('work');
              return 1500; // 25 mins work
            }
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timer) clearInterval(timer);
    }
    return () => {
      if (timer) clearInterval(timer);
    };
  }, [isFocusRunning, activeFocusTaskId, focusSessionType]);

  // Simulated Voice Command Fallback
  const handleTriggerVoiceSimulation = () => {
    setIsListening(true);
    const mockPhrases = [
      "add urgent work task review annual budget draft today by 5pm with estimate 45 mins",
      "add high priority academic task complete calculus homework by tomorrow",
      "add leisure task weekend movie marathon on friday for 120 minutes",
      "add health task morning cardio session for 45 minutes every monday",
      "add personal task plan birthday party next week with priority high"
    ];
    const phrase = mockPhrases[Math.floor(Math.random() * mockPhrases.length)];
    
    // Simulate speech transcription over 1.8s
    let currentText = "";
    const words = phrase.split(" ");
    let wordIdx = 0;
    
    const interval = setInterval(() => {
      if (wordIdx < words.length) {
        currentText += (wordIdx === 0 ? "" : " ") + words[wordIdx];
        setSmartInput(currentText);
        wordIdx++;
      } else {
        clearInterval(interval);
        setIsListening(false);
      }
    }, 150);
  };

  const handleToggleMic = () => {
    if (isListening) {
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      setIsListening(false);
      return;
    }

    if (isSupported && recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        handleTriggerVoiceSimulation();
      }
    } else {
      handleTriggerVoiceSimulation();
    }
  };

  const handleCreateSmartTask = () => {
    if (!parsedPreview || !parsedPreview.title.trim()) return;
    
    const newTask: Task = {
      id: `task_${Date.now()}`,
      userId: 'user_active',
      title: parsedPreview.title,
      description: `Created automatically via Smart Vocal Command. Raw input: "${smartInput}"`,
      category: parsedPreview.category,
      priority: parsedPreview.priority,
      status: 'pending',
      dueDate: parsedPreview.dueDate,
      estimatedTime: parsedPreview.estimatedTime,
      notes: 'Smart parsed task',
      subtasks: [],
      dependencies: [],
      createdAt: Date.now()
    };
    
    onSaveTask(newTask);
    setSmartInput('');
    setParsedPreview(null);
    setIsCommandPanelOpen(false);
  };

  // Smart AI Prioritization & Grouping Audit Algorithm
  const handlePerformPrioritizationAudit = () => {
    if (tasks.length === 0) return;
    
    // 1. Calculate urgency scores for all active tasks
    const activeTasks = tasks.filter(t => t.status !== 'completed');
    if (activeTasks.length === 0) {
      setSuggestedTimeline([]);
      setAuditReasoning("Perfect job! All targets and milestones are currently accomplished. You are a focus maestro! 🏆");
      setIsAuditOpen(true);
      return;
    }

    const tasksWithScores = activeTasks.map(t => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const due = t.dueDate ? new Date(t.dueDate) : new Date();
      due.setHours(0, 0, 0, 0);
      const diffTime = due.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      let priorityScore = t.priority === 'high' ? 30 : t.priority === 'medium' ? 15 : 5;
      let dateScore = diffDays < 0 ? 50 : diffDays === 0 ? 40 : diffDays === 1 ? 30 : diffDays <= 3 ? 20 : 10;
      
      const totalScore = priorityScore + dateScore;
      
      return {
        task: t,
        score: totalScore,
        diffDays
      };
    });

    // Sort by computed score descending
    tasksWithScores.sort((a, b) => b.score - a.score);

    setSuggestedTimeline(tasksWithScores);
    
    // Draft human-understandable AI reasoning
    const firstTask = tasksWithScores[0]?.task;
    const reasonStr = `Our cognitive prioritization audit recommends taking action on "${firstTask?.title}" immediately. It carries the highest combined urgency-importance index (${tasksWithScores[0]?.score}/100) due to its priority weight (${firstTask?.priority}) and proximity of deadline. We recommend dividing this workload into focused 25-minute Pomodoro bursts using our integrated Focus Mode.`;
    setAuditReasoning(reasonStr);
    setIsAuditOpen(true);
  };

  const handleAddSubtask = () => {
    if (!subtaskInput.trim()) return;
    setSubtasks([...subtasks, subtaskInput.trim()]);
    setSubtaskInput('');
  };

  const handleRemoveFormSubtask = (index: number) => {
    setSubtasks(subtasks.filter((_, i) => i !== index));
  };

  const handleEditTask = (task: Task) => {
    setEditingTaskId(task.id);
    setTitle(task.title);
    setDescription(task.description || '');
    setCategory(task.category);
    setPriority(task.priority);
    setDueDate(task.dueDate || '');
    setEstimatedTime(task.estimatedTime || 30);
    setNotes(task.notes || '');
    setSubtasks(task.subtasks?.map(st => st.title) || []);
    setDependencies(task.dependencies || []);
    setShowAddForm(true);
  };

  const handleOpenAddForm = () => {
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setCategory('personal');
    setPriority('medium');
    setDueDate('');
    setEstimatedTime(30);
    setNotes('');
    setSubtasks([]);
    setDependencies([]);
    setShowAddForm(true);
  };

  const handleCloseForm = () => {
    setShowAddForm(false);
    setEditingTaskId(null);
    setTitle('');
    setDescription('');
    setCategory('personal');
    setPriority('medium');
    setDueDate('');
    setEstimatedTime(30);
    setNotes('');
    setSubtasks([]);
    setDependencies([]);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    if (editingTaskId) {
      const existingTask = tasks.find(t => t.id === editingTaskId);
      if (existingTask) {
        const finalSubtasks = subtasks.map((st, idx) => {
          const match = existingTask.subtasks?.find(est => est.title === st);
          return {
            id: match?.id || `sub_${idx}_${Date.now()}`,
            title: st,
            completed: match ? match.completed : false
          };
        });

        const updatedTask: Task = {
          ...existingTask,
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          dueDate: dueDate || new Date().toISOString().split('T')[0],
          estimatedTime: estimatedTime || 30,
          notes: notes.trim(),
          subtasks: finalSubtasks,
          dependencies,
        };

        onSaveTask(updatedTask);
      }
      setEditingTaskId(null);
    } else {
      const newTask: Task = {
        id: `task_${Date.now()}`,
        userId: 'user_active',
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: 'pending',
        dueDate: dueDate || new Date().toISOString().split('T')[0],
        estimatedTime: estimatedTime || 30,
        notes: notes.trim(),
        subtasks: subtasks.map((st, idx) => ({ id: `sub_${idx}_${Date.now()}`, title: st, completed: false })),
        dependencies,
        createdAt: Date.now()
      };

      onSaveTask(newTask);
    }

    // Reset Form
    setTitle('');
    setDescription('');
    setCategory('personal');
    setPriority('medium');
    setDueDate('');
    setEstimatedTime(30);
    setNotes('');
    setSubtasks([]);
    setDependencies([]);
    setShowAddForm(false);
  };

  const handleToggleTaskStatus = (task: Task) => {
    const updatedStatus: TaskStatus = task.status === 'completed' ? 'pending' : 'completed';
    onSaveTask({
      ...task,
      status: updatedStatus
    });
  };

  const handleToggleSubtask = (task: Task, subtaskId: string) => {
    const updatedSubtasks = task.subtasks.map(st => 
      st.id === subtaskId ? { ...st, completed: !st.completed } : st
    );
    onSaveTask({
      ...task,
      subtasks: updatedSubtasks
    });
  };

  const handleDeleteTask = (taskId: string) => {
    const confirmed = window.confirm("Are you sure you want to delete this task? This action cannot be undone.");
    if (confirmed) {
      onRemoveTask(taskId);
    }
  };

  // Filtering
  const filteredTasks = tasks.filter(task => {
    const matchesTab = activeTab === 'all' || task.category === activeTab;
    const matchesSearch = task.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          (task.description || '').toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;

    return matchesTab && matchesSearch && matchesPriority && matchesStatus;
  });

  return (
    <div className="space-y-6">
      {/* Search, Filters, and Advanced Smart Controls */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-white border border-slate-200 shadow-sm">
        <div className="flex-1 min-w-[250px] relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search tasks, descriptions, or requirements..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 text-sm rounded-xl"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Status filter */}
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as any)}
            className="text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All States</option>
            <option value="pending">Pending</option>
            <option value="completed">Completed</option>
          </select>

          {/* Priority filter */}
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as any)}
            className="text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl"
          >
            <option value="all">All Priorities</option>
            <option value="high">High Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="low">Low Priority</option>
          </select>

          {/* Smart Voice Toggler */}
          <button
            onClick={() => setIsCommandPanelOpen(!isCommandPanelOpen)}
            className={`text-xs font-semibold px-3 py-2 rounded-xl inline-flex items-center gap-1.5 transition cursor-pointer border ${
              isCommandPanelOpen 
                ? 'bg-purple-50 text-purple-700 border-purple-200 shadow-sm font-bold' 
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
            title="Create Task via Voice or Smart Natural Language"
          >
            <Mic className="w-3.5 h-3.5 animate-pulse text-purple-600" /> Smart Voice
          </button>

          {/* AI Prioritizer Audit */}
          <button
            onClick={handlePerformPrioritizationAudit}
            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-xs font-semibold px-3 py-2 rounded-xl inline-flex items-center gap-1.5 transition active:scale-95 cursor-pointer"
            title="Run Cognitive Prioritization Audit"
          >
            <Brain className="w-3.5 h-3.5 text-emerald-600" /> AI Priority Audit
          </button>

          <button
            onClick={handleOpenAddForm}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer"
          >
            <Plus className="w-4 h-4" /> Add Task
          </button>
        </div>
      </div>

      {/* --- INTEGRATED POMODORO FOCUS BANNER --- */}
      {activeFocusTaskId && (() => {
        const focusTask = tasks.find(t => t.id === activeFocusTaskId);
        if (!focusTask) return null;
        
        const minutes = Math.floor(focusTimeLeft / 60);
        const seconds = focusTimeLeft % 60;
        const formattedTime = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
        const totalDuration = focusSessionType === 'work' ? 1500 : 300;
        const progressPercent = ((totalDuration - focusTimeLeft) / totalDuration) * 100;

        return (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="bg-slate-900 text-white p-4 rounded-2xl shadow-lg border border-slate-800 space-y-3 relative overflow-hidden"
          >
            {/* Visual sound ripples */}
            {isFocusRunning && (
              <div className="absolute inset-0 bg-gradient-to-r from-indigo-500/5 via-transparent to-purple-500/5 pointer-events-none" />
            )}
            
            <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
              <div className="flex items-center gap-3">
                <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl animate-pulse">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <span className={`text-[9px] uppercase tracking-widest font-mono font-bold px-1.5 py-0.5 rounded ${
                    focusSessionType === 'work' ? 'bg-indigo-500/30 text-indigo-300' : 'bg-emerald-500/30 text-emerald-300'
                  }`}>
                    {focusSessionType === 'work' ? 'ACTIVE FOCUS CYCLE 🎯' : 'SHORT BREAK 🌸'}
                  </span>
                  <h5 className="text-xs font-bold text-slate-200 mt-1 line-clamp-1">
                    Focusing on: <span className="text-white font-medium italic">"{focusTask.title}"</span>
                  </h5>
                </div>
              </div>

              {/* Countdown & Play controls */}
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <div className="text-2xl font-mono font-bold tracking-tight text-white">
                    {formattedTime}
                  </div>
                  <div className="text-[9px] text-slate-400 uppercase tracking-wider font-mono">
                    Time Remaining
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setIsFocusRunning(!isFocusRunning)}
                    className={`p-2 rounded-xl transition ${
                      isFocusRunning ? 'bg-amber-500/20 text-amber-300 hover:bg-amber-500/30' : 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                    }`}
                    title={isFocusRunning ? "Pause focus timer" : "Start focus timer"}
                  >
                    {isFocusRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  </button>

                  <button
                    onClick={() => {
                      if (soundActive) {
                        stopFocusSound();
                      } else {
                        playFocusSound();
                      }
                    }}
                    className={`p-2 rounded-xl transition ${
                      soundActive ? 'bg-indigo-500 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                    title={soundActive ? "Mute Alpha Focus Hum" : "Unmute Alpha Focus Hum"}
                  >
                    {soundActive ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                  </button>

                  <button
                    onClick={() => {
                      setFocusTimeLeft(1500);
                      setIsFocusRunning(false);
                      stopFocusSound();
                    }}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-xl transition"
                    title="Reset Focus Session"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      setIsFocusRunning(false);
                      setActiveFocusTaskId(null);
                      stopFocusSound();
                    }}
                    className="text-xs font-semibold text-rose-400 hover:text-rose-300 px-2.5 py-1.5 hover:bg-rose-500/10 rounded-xl transition"
                  >
                    Quit
                  </button>
                </div>
              </div>
            </div>

            {/* Micro progress line */}
            <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden relative">
              <div 
                className="bg-gradient-to-r from-indigo-500 to-purple-500 h-full rounded-full transition-all duration-1000"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
            <p className="text-[10px] text-slate-400 text-center italic">
              {soundActive ? "✨ Binaural Alpha Focus hum active at 140Hz. Adjust your system volume softly." : "💡 Tip: Activate the Alpha Focus Hum to shield your mind from distraction."}
            </p>
          </motion.div>
        );
      })()}

      {/* --- SMART VOICE COMMAND INPUT PANEL --- */}
      <AnimatePresence>
        {isCommandPanelOpen && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-5 rounded-2xl border border-purple-100 bg-purple-50/20 shadow-inner space-y-4"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="p-1 bg-purple-100 text-purple-700 rounded-lg">
                  <Sparkles className="w-4 h-4" />
                </span>
                <h4 className="font-display font-semibold text-sm text-purple-900">Vocal Natural Language Command Parser</h4>
              </div>
              <button
                onClick={() => setIsCommandPanelOpen(false)}
                className="text-slate-400 hover:text-slate-600 text-xs font-semibold font-mono"
              >
                Close
              </button>
            </div>

            <div className="flex items-center gap-2 bg-white p-1 rounded-xl border border-purple-100 shadow-sm">
              <input
                type="text"
                value={smartInput}
                onChange={(e) => setSmartInput(e.target.value)}
                placeholder="Type or click Mic to speak... e.g., 'add high priority work review brief tomorrow'"
                className="flex-1 text-xs px-3 py-2 border-none focus:outline-none focus:ring-0 bg-transparent text-slate-800"
              />

              {/* Speech Microphone Trigger */}
              <button
                onClick={handleToggleMic}
                className={`p-2 rounded-lg transition-all ${
                  isListening 
                    ? 'bg-rose-500 text-white animate-pulse' 
                    : 'bg-purple-100 text-purple-700 hover:bg-purple-200'
                }`}
                title="Click to Record Vocals"
              >
                {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Visual voice ripple waves */}
            {isListening && (
              <div className="flex gap-1 items-center justify-center py-2 bg-white/40 rounded-xl border border-purple-50/50">
                <span className="w-1 bg-purple-500 rounded-full animate-bounce h-4" />
                <span className="w-1 bg-purple-500 rounded-full animate-bounce [animation-delay:0.1s] h-6" />
                <span className="w-1 bg-purple-500 rounded-full animate-bounce [animation-delay:0.2s] h-8" />
                <span className="w-1 bg-purple-500 rounded-full animate-bounce [animation-delay:0.3s] h-5" />
                <span className="w-1 bg-purple-500 rounded-full animate-bounce [animation-delay:0.4s] h-3" />
                <span className="text-[10px] text-purple-600 font-medium font-mono animate-pulse ml-2">Transcribing simulated or actual microphone feed...</span>
              </div>
            )}

            {/* Parsed Output Preview Card */}
            {parsedPreview && (
              <div className="p-4 bg-white rounded-xl border border-purple-100 shadow-sm space-y-3">
                <span className="text-[9px] uppercase font-mono font-bold tracking-wider text-purple-600 block">AI UNDERSTANDS THIS TARGET AS:</span>
                
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h5 className="text-xs font-bold text-slate-800">
                      {parsedPreview.title || "Specify a task title..."}
                    </h5>
                    
                    <div className="flex flex-wrap gap-1.5 items-center mt-2">
                      <span className={`text-[9px] font-mono px-2 py-0.5 rounded-full capitalize font-bold ${
                        parsedPreview.priority === 'high' 
                          ? 'bg-rose-100 text-rose-700' 
                          : parsedPreview.priority === 'medium'
                          ? 'bg-indigo-100 text-indigo-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        Priority: {parsedPreview.priority}
                      </span>

                      <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full capitalize">
                        Space: {parsedPreview.category}
                      </span>

                      <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        Due: {parsedPreview.dueDate}
                      </span>

                      <span className="text-[9px] font-mono bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                        Duration: {parsedPreview.estimatedTime}m
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={handleCreateSmartTask}
                    disabled={!parsedPreview.title.trim()}
                    className="bg-purple-600 hover:bg-purple-700 disabled:opacity-50 text-white text-[11px] font-bold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 transition"
                  >
                    <Check className="w-3.5 h-3.5" /> Confirm & Add
                  </button>
                </div>
              </div>
            )}

            <div className="text-[10px] text-slate-400">
              💡 **NLP Tip:** You can say: *"add critical academic task complete research essay by tomorrow 60 minutes"* and our engine parses it perfectly!
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* --- AI PRIORITIZATION AUDIT MODAL --- */}
      <AnimatePresence>
        {isAuditOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95, y: 15 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.95, y: 15 }}
              className="bg-white rounded-2xl shadow-xl border border-slate-100 max-w-lg w-full p-6 space-y-4"
            >
              <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                <div className="flex items-center gap-2 text-emerald-700">
                  <Brain className="w-5 h-5" />
                  <h4 className="font-display font-semibold text-slate-800">Cognitive Sequence Optimization Audit</h4>
                </div>
                <button
                  onClick={() => setIsAuditOpen(false)}
                  className="text-slate-400 hover:text-slate-600 text-xs font-semibold font-mono"
                >
                  Close
                </button>
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100 text-xs text-emerald-800 leading-relaxed">
                {auditReasoning}
              </div>

              <div className="space-y-2">
                <h5 className="text-[10px] font-mono text-slate-400 uppercase tracking-widest font-bold">OPTIMIZED SEQUENCE OF TARGETS:</h5>
                
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {suggestedTimeline.length > 0 ? (
                    suggestedTimeline.map((item, idx) => (
                      <div 
                        key={item.task.id} 
                        className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-3 ${
                          idx === 0 
                            ? 'bg-indigo-50/50 border-indigo-200' 
                            : 'bg-slate-50/40 border-slate-100'
                        }`}
                      >
                        <div>
                          <div className="flex items-center gap-1.5">
                            <span className="font-bold text-slate-700 font-mono">#{idx + 1}</span>
                            <span className="font-semibold text-slate-800 line-clamp-1">{item.task.title}</span>
                          </div>
                          <div className="flex gap-2 text-[10px] text-slate-400 mt-1 font-mono">
                            <span>Space: {item.task.category}</span>
                            <span>Priority: {item.task.priority}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="font-bold text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded">
                            Score: {item.score}
                          </span>
                          {idx === 0 && (
                            <button
                              onClick={() => {
                                setFocusTimeLeft(1500);
                                setFocusSessionType('work');
                                setActiveFocusTaskId(item.task.id);
                                setIsFocusRunning(true);
                                setIsAuditOpen(false);
                                playChime();
                              }}
                              className="bg-indigo-600 hover:bg-indigo-700 text-white text-[10px] font-bold px-2 py-1 rounded transition"
                            >
                              Focus ⏱️
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="text-center p-4 text-slate-400 text-xs">
                      No active tasks to analyze. Great job!
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => setIsAuditOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs rounded-xl transition"
                >
                  Understood
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-slate-100 pb-1.5 gap-2.5">
        <div className="flex overflow-x-auto scrollbar-none gap-1 flex-1">
          {['all', ...customCategories].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-2 text-sm font-semibold border-b-2 capitalize whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab 
                  ? 'border-indigo-600 text-indigo-600 font-bold' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab === 'all' ? 'All Spaces' : tab}
            </button>
          ))}
        </div>
        <button
          onClick={() => setShowNewCategoryForm(!showNewCategoryForm)}
          className="shrink-0 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold px-3 py-1.5 rounded-xl border border-indigo-100 transition active:scale-95 cursor-pointer flex items-center gap-1.5 self-start md:self-auto"
        >
          <span>+ Create Space Category</span>
        </button>
      </div>

      {/* Dynamic Space Category Creator Form */}
      {showNewCategoryForm && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="bg-slate-50 border border-slate-200/60 p-4 rounded-2xl flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 shadow-inner"
        >
          <div className="space-y-1">
            <span className="text-xs font-bold text-slate-700 block">Create Dynamic Space Category</span>
            <p className="text-[10px] text-slate-400">Add options like Marketing, Operations, Logistics, or HR as a workspace board.</p>
          </div>
          <div className="flex gap-2 shrink-0">
            <input
              type="text"
              value={newCategoryInput}
              onChange={(e) => setNewCategoryInput(e.target.value)}
              placeholder="e.g. Marketing, Operation..."
              className="text-xs px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 bg-white min-w-[150px] sm:min-w-[200px]"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddCustomCategory();
                }
              }}
            />
            <button
              type="button"
              onClick={handleAddCustomCategory}
              className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs px-3.5 py-2 rounded-xl cursor-pointer shadow-sm"
            >
              Add Category
            </button>
            <button
              type="button"
              onClick={() => {
                setNewCategoryInput('');
                setShowNewCategoryForm(false);
              }}
              className="bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 font-semibold text-xs px-3 py-2 rounded-xl cursor-pointer"
            >
              Cancel
            </button>
          </div>
        </motion.div>
      )}

      {/* Task List Form Modal/Panel */}
      <AnimatePresence>
        {showAddForm && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="p-6 rounded-2xl border border-slate-100 bg-white shadow-md space-y-4"
          >
            <div className="flex justify-between items-center pb-3 border-b border-slate-100">
              <h3 className="font-display font-semibold text-lg text-slate-800">
                {editingTaskId ? "Edit Productivity Target" : "New Productivity Target"}
              </h3>
              <button 
                type="button"
                onClick={handleCloseForm}
                className="text-slate-400 hover:text-slate-600 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Task Title *</label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Deliver Quarterly Operating Brief"
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Description</label>
                  <textarea
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Enter key details or requirements..."
                    rows={3}
                    className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-slate-500 block">Space Category</label>
                      <button
                        type="button"
                        onClick={() => setShowNewCategoryForm(true)}
                        className="text-[10px] text-indigo-600 hover:underline font-semibold"
                      >
                        + Create Option
                      </button>
                    </div>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as any)}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 capitalize"
                    >
                      {customCategories.map((cat) => (
                        <option key={cat} value={cat}>{cat}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1">Priority</label>
                    <select
                      value={priority}
                      onChange={(e) => setPriority(e.target.value as any)}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1">Due Date</label>
                    <input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1">Estimated Time (min)</label>
                    <input
                      type="number"
                      value={estimatedTime}
                      onChange={(e) => setEstimatedTime(Number(e.target.value))}
                      className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                </div>

                {/* Subtasks section */}
                <div>
                  <label className="text-xs font-medium text-slate-500 block mb-1">Actionable Subtasks</label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={subtaskInput}
                      onChange={(e) => setSubtaskInput(e.target.value)}
                      placeholder="Add sub-milestone..."
                      className="flex-1 text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleAddSubtask}
                      className="px-3 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-semibold"
                    >
                      Add
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-[80px] overflow-y-auto">
                    {subtasks.map((st, idx) => (
                      <span 
                        key={idx} 
                        className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-xs px-2 py-1 rounded"
                      >
                        {st}
                        <button 
                          type="button" 
                          onClick={() => handleRemoveFormSubtask(idx)} 
                          className="text-rose-500 font-bold ml-1"
                        >
                          &times;
                        </button>
                      </span>
                    ))}
                  </div>
                </div>

                {/* Dependency Selector */}
                {tasks.length > 0 && (
                  <div>
                    <label className="text-xs font-medium text-slate-500 block mb-1">Task Dependency</label>
                    <select
                      multiple
                      value={dependencies}
                      onChange={(e) => setDependencies(Array.from(e.target.selectedOptions, option => (option as HTMLOptionElement).value))}
                      className="w-full text-xs px-2 py-1 rounded-xl border border-slate-200 min-h-[50px]"
                    >
                      {tasks.map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))}
                    </select>
                    <span className="text-[10px] text-slate-400">Ctrl/Cmd + click to choose multiple dependencies.</span>
                  </div>
                )}
              </div>

              <div className="md:col-span-2 pt-2 flex justify-end">
                <button
                  type="submit"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-6 py-2.5 rounded-xl transition duration-150 cursor-pointer shadow-sm"
                >
                  {editingTaskId ? "Save Changes" : "Create Target"}
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Task List */}
      <div className="space-y-3">
        {filteredTasks.length > 0 ? (
          filteredTasks.map((task) => {
            const isExpanded = expandedTaskId === task.id;
            const completedSubtasks = task.subtasks.filter(st => st.completed).length;
            const progressPct = task.subtasks.length > 0 
              ? Math.round((completedSubtasks / task.subtasks.length) * 100)
              : (task.status === 'completed' ? 100 : 0);
            const urgency = getUrgencyScore(task.dueDate, task.status === 'completed');

            return (
              <motion.div
                key={task.id}
                layout
                className={`p-4 rounded-xl border bg-white shadow-sm hover:shadow-md transition-all ${
                  task.status === 'completed' 
                    ? 'border-emerald-200 bg-emerald-50/10' 
                    : task.priority === 'high' 
                    ? 'border-rose-200' 
                    : 'border-slate-200'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <button
                      onClick={() => handleToggleTaskStatus(task)}
                      className="mt-1 text-slate-400 hover:text-indigo-600 transition-colors"
                    >
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="w-5 h-5 text-emerald-500 fill-emerald-50" />
                      ) : (
                        <Circle className="w-5 h-5" />
                      )}
                    </button>

                    <div>
                      <h4 className={`font-semibold text-sm text-slate-800 ${task.status === 'completed' ? 'line-through text-slate-400' : ''}`}>
                        {task.title}
                      </h4>
                      
                      <div className="flex flex-wrap gap-2 items-center mt-1">
                        <span className={`text-[10px] uppercase font-mono px-1.5 py-0.5 rounded ${
                          task.priority === 'high' 
                            ? 'bg-rose-50 text-rose-600 font-semibold' 
                            : task.priority === 'medium'
                            ? 'bg-indigo-50 text-indigo-600'
                            : 'bg-slate-100 text-slate-600'
                        }`}>
                          {task.priority}
                        </span>

                        <span className="text-[10px] text-slate-400 font-mono inline-flex items-center gap-1">
                          <Tag className="w-3 h-3" />
                          {task.category}
                        </span>

                        {task.dueDate && (
                          <span className="text-[10px] text-slate-400 font-mono inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Due {task.dueDate}
                          </span>
                        )}

                        <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border inline-flex items-center gap-1 ${urgency.textClass}`}>
                          <Flame className="w-3 h-3 text-current shrink-0" />
                          Urgency: {urgency.score} ({urgency.label})
                        </span>

                        {task.estimatedTime && (
                          <span className="text-[10px] text-slate-400 font-mono inline-flex items-center gap-1">
                            {task.estimatedTime}m
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {task.status !== 'completed' && (
                      <button
                        onClick={() => {
                          setFocusTimeLeft(1500);
                          setFocusSessionType('work');
                          setActiveFocusTaskId(task.id);
                          setIsFocusRunning(true);
                          playChime();
                        }}
                        className={`p-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer ${
                          activeFocusTaskId === task.id
                            ? 'bg-indigo-600 text-white animate-pulse'
                            : 'bg-indigo-50 hover:bg-indigo-100 text-indigo-600'
                        }`}
                        title="Launch Pomodoro Focus Mode"
                      >
                        <Clock className="w-4 h-4 text-indigo-500 shrink-0" />
                        <span className="text-[10px] hidden sm:inline">Focus</span>
                      </button>
                    )}

                    <button
                      onClick={() => setExpandedTaskId(isExpanded ? null : task.id)}
                      className="p-1.5 bg-slate-50 hover:bg-slate-100 rounded-lg text-slate-500 cursor-pointer"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>

                    {deletingTaskId === task.id ? (
                      <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 p-1 rounded-xl shrink-0">
                        <span className="text-[10px] font-semibold text-rose-700 px-1 font-sans">Sure?</span>
                        <button
                          onClick={() => {
                            onRemoveTask(task.id);
                            setDeletingTaskId(null);
                          }}
                          className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white text-[9px] font-bold rounded cursor-pointer transition"
                        >
                          Yes
                        </button>
                        <button
                          onClick={() => setDeletingTaskId(null)}
                          className="px-1.5 py-0.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 text-[9px] font-semibold rounded cursor-pointer transition"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <>
                        <button
                          onClick={() => handleEditTask(task)}
                          className="p-1.5 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition cursor-pointer"
                          title="Edit Target"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => setDeletingTaskId(task.id)}
                          className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition cursor-pointer"
                          title="Delete Target"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                <AnimatePresence>
                  {isExpanded && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden mt-4 pt-4 border-t border-slate-200 space-y-3.5"
                    >
                      {task.description && (
                        <div>
                          <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider mb-0.5">Details</span>
                          <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                            {task.description}
                          </p>
                        </div>
                      )}

                      {/* Urgency Score Analysis */}
                      <div className="p-3 bg-slate-50/60 rounded-xl border border-slate-100 space-y-2">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-semibold text-slate-500 uppercase tracking-wider inline-flex items-center gap-1.5">
                            <Gauge className="w-3.5 h-3.5 text-slate-400" /> Urgency Score Analysis
                          </span>
                          <span className="text-[10px] font-mono font-bold text-slate-600 bg-slate-100/80 px-1.5 py-0.5 rounded">
                            Score: {urgency.score}/100
                          </span>
                        </div>
                        <div className="w-full bg-slate-200 h-1.5 rounded-full overflow-hidden">
                          <div className={`h-full transition-all duration-500 ${urgency.colorClass}`} style={{ width: `${Math.max(5, Math.min(100, urgency.score))}%` }} />
                        </div>
                        <p className="text-[10px] text-slate-500">
                          Calculated automatically based on deadline proximity: <strong className={urgency.score >= 80 ? 'text-rose-600 font-bold' : 'text-slate-700 font-medium'}>{urgency.label}</strong>.
                        </p>
                      </div>

                      {/* Subtasks Progress */}
                      {task.subtasks.length > 0 && (
                        <div className="space-y-1.5">
                          <div className="flex justify-between items-center text-xs">
                            <span className="font-semibold text-slate-500 uppercase tracking-wider">Subtask Progress</span>
                            <span className="text-[10px] font-mono font-medium text-slate-600">
                              {completedSubtasks}/{task.subtasks.length} ({progressPct}%)
                            </span>
                          </div>
                          
                          <div className="w-full bg-slate-100 h-1 rounded-full overflow-hidden">
                            <div className="bg-emerald-500 h-full transition-all" style={{ width: `${progressPct}%` }} />
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                            {task.subtasks.map((st) => (
                              <button
                                key={st.id}
                                onClick={() => handleToggleSubtask(task, st.id)}
                                className={`flex items-center gap-2 p-2 rounded-lg border text-left text-xs transition-colors ${
                                  st.completed 
                                    ? 'bg-slate-50 border-emerald-100 text-slate-400' 
                                    : 'bg-white border-slate-100 hover:bg-slate-50/50'
                                }`}
                              >
                                {st.completed ? (
                                  <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                                ) : (
                                  <Circle className="w-4 h-4 text-slate-300 shrink-0" />
                                )}
                                <span className={st.completed ? 'line-through' : ''}>{st.title}</span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Dependencies */}
                      {task.dependencies && task.dependencies.length > 0 && (
                        <div>
                          <span className="text-xs font-semibold text-slate-500 block uppercase tracking-wider mb-1">Prerequisites</span>
                          <div className="flex flex-wrap gap-1.5">
                            {task.dependencies.map(depId => {
                              const depTask = tasks.find(t => t.id === depId);
                              return (
                                <span key={depId} className="inline-flex items-center gap-1 px-2 py-1 bg-amber-50 text-amber-700 text-[10px] rounded border border-amber-100">
                                  <AlertTriangle className="w-3 h-3" />
                                  {depTask ? depTask.title : 'External prerequisite'}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {task.notes && (
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                          <span className="text-[10px] font-mono text-slate-400 uppercase block mb-1">Notes</span>
                          <p className="text-xs text-slate-600 italic">
                            "{task.notes}"
                          </p>
                        </div>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })
        ) : (
          <div className="p-12 text-center border-2 border-dashed border-slate-100 rounded-2xl bg-slate-50/30">
            <span className="block text-slate-400 text-3xl mb-2">🎯</span>
            <p className="text-slate-500 text-sm font-medium">No tasks found matching current filters.</p>
            <p className="text-xs text-slate-400 mt-1">Add a manual task or ask AVA to organize your work!</p>
          </div>
        )}
      </div>
    </div>
  );
}
