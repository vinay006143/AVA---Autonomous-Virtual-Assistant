import React, { useState, useEffect, useRef } from 'react';
import { Goal, Habit, Task } from '../types';
import { 
  Plus, Calendar, CheckCircle, Flame, Award, Brain, 
  Trash2, Sparkles, Compass, CheckSquare, RefreshCcw, Check, Square,
  Pencil, Mic, MicOff
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { planGoalWithGemini } from '../lib/geminiService';

interface GoalHabitTrackerProps {
  goals: Goal[];
  habits: Habit[];
  onSaveGoal: (goal: Goal) => void;
  onRemoveGoal: (goalId: string) => void;
  onSaveHabit: (habit: Habit) => void;
  onRemoveHabit: (habitId: string) => void;
  onBulkAddTasks: (tasks: any[]) => void;
  onAddNotification: (title: string, message: string, type: 'task' | 'bill' | 'system' | 'rescue') => void;
}

export default function GoalHabitTracker({
  goals,
  habits,
  onSaveGoal,
  onRemoveGoal,
  onSaveHabit,
  onRemoveHabit,
  onBulkAddTasks,
  onAddNotification
}: GoalHabitTrackerProps) {
  const [activeSubTab, setActiveSubTab] = useState<'goals' | 'habits'>('goals');

  // --- CELEBRATION STATES & HELPERS ---
  const [celebration, setCelebration] = useState<{ id: number; streak: number; habitTitle: string } | null>(null);
  const [confettiParticles, setConfettiParticles] = useState<any[]>([]);

  const triggerCelebration = (streak: number, habitTitle: string) => {
    setCelebration({
      id: Date.now(),
      streak,
      habitTitle
    });

    const colors = [
      '#f43f5e', '#ec4899', '#d946ef', '#a855f7', 
      '#8b5cf6', '#6366f1', '#3b82f6', '#06b6d4', 
      '#10b981', '#f59e0b', '#f97316'
    ];
    
    // Generate 120 particles for a rich burst
    const newParticles = Array.from({ length: 120 }).map((_, i) => {
      const side = Math.random() > 0.5 ? 'left' : 'right';
      const startX = side === 'left' ? -200 : 200;
      const startY = 150; 
      
      const angle = side === 'left' 
        ? (Math.random() * 60 + 15) * (Math.PI / 180) 
        : (Math.random() * 60 + 105) * (Math.PI / 180); 
        
      const velocity = Math.random() * 25 + 15;
      
      return {
        id: i,
        startX,
        startY,
        destX: startX + Math.cos(angle) * velocity * 25 + (Math.random() - 0.5) * 100,
        destY: startY - Math.sin(angle) * velocity * 20 + (Math.random() - 0.5) * 50,
        color: colors[Math.floor(Math.random() * colors.length)],
        shape: ['circle', 'square', 'triangle', 'star'][Math.floor(Math.random() * 4)],
        size: Math.random() * 12 + 6,
        rotate: Math.random() * 360,
        rotateDest: Math.random() * 720 - 360,
        delay: Math.random() * 0.15
      };
    });
    
    setConfettiParticles(newParticles);
  };

  const getMilestoneProgress = (streak: number) => {
    let nextMilestone = 7;
    let prevMilestone = 0;
    if (streak < 7) {
      nextMilestone = 7;
      prevMilestone = 0;
    } else if (streak < 30) {
      nextMilestone = 30;
      prevMilestone = 7;
    } else if (streak < 100) {
      nextMilestone = 100;
      prevMilestone = 30;
    } else {
      return {
        percent: 100,
        nextMilestone: 100,
        prevMilestone: 100,
        daysRemaining: 0,
        isUltimate: true
      };
    }

    const range = nextMilestone - prevMilestone;
    const progress = streak - prevMilestone;
    const percent = Math.min(100, Math.max(0, Math.round((progress / range) * 100)));
    const daysRemaining = nextMilestone - streak;

    return {
      percent,
      nextMilestone,
      prevMilestone,
      daysRemaining,
      isUltimate: false
    };
  };

  // --- GOAL FORM ---
  const [showGoalForm, setShowGoalForm] = useState(false);
  const [goalTitle, setGoalTitle] = useState('');
  const [goalDesc, setGoalDesc] = useState('');
  const [goalTargetDate, setGoalTargetDate] = useState('');
  const [isPlanningGoal, setIsPlanningGoal] = useState<string | null>(null);

  // --- HABIT FORM ---
  const [showHabitForm, setShowHabitForm] = useState(false);
  const [habitTitle, setHabitTitle] = useState('');
  const [habitFreq, setHabitFreq] = useState<'daily' | 'weekly'>('daily');

  // --- EDITING & DELETING STATE ---
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalMilestonesText, setGoalMilestonesText] = useState('');
  const [editingHabitId, setEditingHabitId] = useState<string | null>(null);
  const [deletingGoalId, setDeletingGoalId] = useState<string | null>(null);
  const [deletingHabitId, setDeletingHabitId] = useState<string | null>(null);

  // --- SPEECH RECOGNITION STATE ---
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSupported] = useState(false);
  const recognitionRef = useRef<any>(null);

  // Initialize Speech Recognition for Goal/Habit Tracker Tab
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
          handleProcessVoiceCommand(transcript);
        }
      };

      rec.onerror = (event: any) => {
        console.warn("Speech recognition error:", event.error);
        setIsListening(false);
        onAddNotification("Mic Access Fallback 🎙️", "Speech recognition blocked. Triggering automated voice coaching simulation.", "system");
        runVoiceSimulation();
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, [goals, habits]);

  const runVoiceSimulation = () => {
    setIsListening(true);
    const simulatedCommands = [
      "Set goal Publish Research Paper by 2026-12-31",
      "Track habit Code for 45 minutes daily",
      "Track habit Read 30 minutes daily",
      "Toggle habit Code for 45 minutes",
      "Set goal Complete Course Syllabus by 2026-08-15"
    ];
    const command = simulatedCommands[Math.floor(Math.random() * simulatedCommands.length)];

    let currentText = '';
    const words = command.split(' ');
    let wordIdx = 0;
    const interval = setInterval(() => {
      if (wordIdx < words.length) {
        currentText += (wordIdx === 0 ? '' : ' ') + words[wordIdx];
        wordIdx++;
      } else {
        clearInterval(interval);
        setIsListening(false);
        handleProcessVoiceCommand(command);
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

    if (isSpeechSupported && recognitionRef.current) {
      try {
        recognitionRef.current.start();
      } catch (e) {
        runVoiceSimulation();
      }
    } else {
      runVoiceSimulation();
    }
  };

  const handleProcessVoiceCommand = (transcript: string) => {
    onAddNotification("Voice Captured 🎙️", `Processing command: "${transcript}"`, "system");
    const text = transcript.toLowerCase().trim();

    // Command Parser logic
    if (text.startsWith("set goal") || text.startsWith("add goal")) {
      let rest = text.replace(/^(set|add) goal\s+/, "");
      let dateMatch = rest.match(/by\s+(\d{4}-\d{2}-\d{2})/);
      let date = dateMatch ? dateMatch[1] : new Date().toISOString().split('T')[0];
      let titleStr = dateMatch ? rest.replace(/\s*by\s+\d{4}-\d{2}-\d{2}/, "") : rest;
      
      titleStr = titleStr.charAt(0).toUpperCase() + titleStr.slice(1);
      
      setGoalTitle(titleStr);
      setGoalTargetDate(date);
      setGoalDesc("Vocal Goal creation parsed from speech assistant.");
      setEditingGoalId(null);
      setGoalMilestonesText("");
      setShowGoalForm(true);
      setActiveSubTab('goals');
      onAddNotification("AVA Formulated Goal ✨", `Drafted new goal: "${titleStr}"`, "system");
    } else if (text.startsWith("track habit") || text.startsWith("add habit")) {
      let rest = text.replace(/^(track|add) habit\s+/, "");
      let freq: 'daily' | 'weekly' = 'daily';
      if (rest.endsWith("weekly")) {
        freq = 'weekly';
        rest = rest.replace(/\s+weekly$/, "");
      } else if (rest.endsWith("daily")) {
        freq = 'daily';
        rest = rest.replace(/\s+daily$/, "");
      }
      rest = rest.charAt(0).toUpperCase() + rest.slice(1);

      setHabitTitle(rest);
      setHabitFreq(freq);
      setEditingHabitId(null);
      setShowHabitForm(true);
      setActiveSubTab('habits');
      onAddNotification("AVA Formulated Habit ✨", `Drafted new habit commitment: "${rest}"`, "system");
    } else if (text.startsWith("toggle habit")) {
      let query = text.replace(/^toggle habit\s+/, "").trim();
      const match = habits.find(h => h.title.toLowerCase().includes(query));
      if (match) {
        const today = new Date().toISOString().split('T')[0];
        handleToggleHabitDay(match, today);
        onAddNotification("Habit Toggled ✔️", `Updated progress for "${match.title}" for today.`, "system");
      } else {
        onAddNotification("Habit Not Found", `Could not find any active habit matching "${query}".`, "system");
      }
    } else {
      onAddNotification("Query Answered 🎙️", `AVA Goal & Habit Coach processed: "${transcript}". Try saying "set goal Publish Research Paper by 2026-12-31" or "track habit Gym Workout daily".`, "system");
    }
  };

  // Helper: Get past 7 dates
  const getLast7Days = () => {
    const dates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      dates.push({
        fullDate: `${yyyy}-${mm}-${dd}`,
        dayName: d.toLocaleDateString('en-US', { weekday: 'narrow' }),
        dayNum: d.getDate()
      });
    }
    return dates;
  };
  const last7Days = getLast7Days();

  const handleOpenGoalForm = (goal?: Goal) => {
    if (goal) {
      setEditingGoalId(goal.id);
      setGoalTitle(goal.title);
      setGoalDesc(goal.description);
      setGoalTargetDate(goal.targetDate);
      setGoalMilestonesText(goal.milestones?.join('\n') || '');
    } else {
      setEditingGoalId(null);
      setGoalTitle('');
      setGoalDesc('');
      setGoalTargetDate('');
      setGoalMilestonesText('');
    }
    setShowGoalForm(true);
  };

  const handleOpenHabitForm = (habit?: Habit) => {
    if (habit) {
      setEditingHabitId(habit.id);
      setHabitTitle(habit.title);
      setHabitFreq(habit.frequency);
    } else {
      setEditingHabitId(null);
      setHabitTitle('');
      setHabitFreq('daily');
    }
    setShowHabitForm(true);
  };

  const handleCreateGoal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitle.trim()) return;

    const parsedMilestones = goalMilestonesText
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);

    if (editingGoalId) {
      const existingGoal = goals.find(g => g.id === editingGoalId);
      if (existingGoal) {
        onSaveGoal({
          ...existingGoal,
          title: goalTitle.trim(),
          description: goalDesc.trim(),
          targetDate: goalTargetDate || new Date().toISOString().split('T')[0],
          milestones: parsedMilestones,
        });
      }
      setEditingGoalId(null);
    } else {
      const newGoal: Goal = {
        id: `goal_${Date.now()}`,
        userId: 'user_active',
        title: goalTitle.trim(),
        description: goalDesc.trim(),
        targetDate: goalTargetDate || new Date().toISOString().split('T')[0],
        status: 'in-progress',
        progress: 0,
        milestones: parsedMilestones,
        createdAt: Date.now()
      };
      onSaveGoal(newGoal);
    }

    setGoalTitle('');
    setGoalDesc('');
    setGoalTargetDate('');
    setGoalMilestonesText('');
    setShowGoalForm(false);
  };

  const handleCreateHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!habitTitle.trim()) return;

    if (editingHabitId) {
      const existingHabit = habits.find(h => h.id === editingHabitId);
      if (existingHabit) {
        onSaveHabit({
          ...existingHabit,
          title: habitTitle.trim(),
          frequency: habitFreq,
        });
      }
      setEditingHabitId(null);
    } else {
      const newHabit: Habit = {
        id: `habit_${Date.now()}`,
        userId: 'user_active',
        title: habitTitle.trim(),
        frequency: habitFreq,
        streak: 0,
        completedDates: [],
        createdAt: Date.now()
      };
      onSaveHabit(newHabit);
    }

    setHabitTitle('');
    setHabitFreq('daily');
    setShowHabitForm(false);
  };

  const handleToggleHabitDay = (habit: Habit, dateStr: string) => {
    const wasCompleted = habit.completedDates.includes(dateStr);
    let updatedDates: string[];
    
    if (wasCompleted) {
      updatedDates = habit.completedDates.filter(d => d !== dateStr);
    } else {
      updatedDates = [...habit.completedDates, dateStr];
    }

    // Recompute streak
    // Simple streak calculation: count consecutive days backwards starting from today/yesterday
    let streak = 0;
    const sortedDates = [...updatedDates].sort((a, b) => new Date(b).getTime() - new Date(a).getTime());
    
    if (sortedDates.length > 0) {
      const today = new Date().toISOString().split('T')[0];
      const yesterdayObj = new Date();
      yesterdayObj.setDate(yesterdayObj.getDate() - 1);
      const yesterday = yesterdayObj.toISOString().split('T')[0];

      if (sortedDates.includes(today) || sortedDates.includes(yesterday)) {
        let checkDate = sortedDates.includes(today) ? today : yesterday;
        let running = true;
        
        while (running) {
          if (updatedDates.includes(checkDate)) {
            streak++;
            const nextCheck = new Date(checkDate);
            nextCheck.setDate(nextCheck.getDate() - 1);
            checkDate = nextCheck.toISOString().split('T')[0];
          } else {
            running = false;
          }
        }
      }
    }

    if (!wasCompleted && (streak === 7 || streak === 30 || streak === 100)) {
      triggerCelebration(streak, habit.title);
      onAddNotification(
        "Milestone Streak Achieved! 🏆",
        `Amazing job! You've reached a ${streak}-day streak on your habit: "${habit.title}".`,
        'system'
      );
    }

    onSaveHabit({
      ...habit,
      completedDates: updatedDates,
      streak
    });
  };

  const handleTriggerAIPlanner = async (goal: Goal) => {
    setIsPlanningGoal(goal.id);
    try {
      const result = await planGoalWithGemini(goal.title, goal.description, goal.targetDate);
      
      if (result) {
        // Bulk import created tasks
        const finalTasks = result.tasks.map((task, idx) => ({
          id: `task_ai_${idx}_${Date.now()}`,
          userId: 'user_active',
          title: task.title,
          description: task.description,
          category: task.category,
          priority: task.priority,
          status: 'pending' as const,
          dueDate: task.dueDate,
          estimatedTime: task.estimatedTime,
          subtasks: [],
          dependencies: [],
          createdAt: Date.now()
        }));

        onBulkAddTasks(finalTasks);
        
        // Update current Goal with Milestones & Roadmap
        onSaveGoal({
          ...goal,
          milestones: result.subtasks,
          roadmap: result.roadmap,
          progress: 10 // initial progress booster
        });

        onAddNotification(
          "Goal Plan Formulated! 🚀",
          `Gemini successfully expanded "${goal.title}" into ${finalTasks.length} actionable tasks with milestones. Check your planner.`,
          'rescue'
        );
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsPlanningGoal(null);
    }
  };

  const handleToggleGoalProgress = (goal: Goal, isCompleted: boolean) => {
    onSaveGoal({
      ...goal,
      status: isCompleted ? 'completed' : 'in-progress',
      progress: isCompleted ? 100 : 30
    });
  };

  const handleDeleteGoal = (id: string) => {
    onRemoveGoal(id);
  };

  const handleDeleteHabit = (id: string) => {
    onRemoveHabit(id);
  };

  return (
    <div className="space-y-6">
      {/* Mini Toggle */}
      <div className="flex bg-slate-100 p-1.5 rounded-xl w-fit">
        <button
          onClick={() => setActiveSubTab('goals')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'goals' 
              ? 'bg-white text-slate-800 shadow-sm' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Dynamic Goals Planner
        </button>
        <button
          onClick={() => setActiveSubTab('habits')}
          className={`px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
            activeSubTab === 'habits' 
              ? 'bg-white text-slate-800 shadow-sm' 
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Daily Habits Builder
        </button>
      </div>

      {/* AVA Voice Coaching widget */}
      <div className="p-5 rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/40 via-purple-50/10 to-transparent flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="space-y-1">
          <div className="flex items-center gap-1.5 text-indigo-700 font-display font-bold text-sm">
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>AVA Goal & Habit Voice Coach</span>
          </div>
          <p className="text-xs text-slate-500 max-w-xl">
            Streamline your discipline with voice commands. Ask AVA to draft a target or record routine habits! Try saying <strong className="text-indigo-600 font-medium">"set goal Publish paper by 2026-12-31"</strong> or <strong className="text-indigo-600 font-medium">"track habit Code daily"</strong>.
          </p>
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto shrink-0">
          <button
            type="button"
            onClick={handleToggleMic}
            className={`p-3 rounded-2xl transition-all cursor-pointer inline-flex items-center gap-2 font-semibold text-xs ${
              isListening
                ? 'bg-rose-500 hover:bg-rose-600 text-white animate-pulse shadow-md shadow-rose-200'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm shadow-indigo-100'
            }`}
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{isListening ? 'Stop Listening' : 'Speak to Coach'}</span>
          </button>
        </div>
      </div>

      {/* Visual voice ripple waves */}
      {isListening && (
        <div className="flex gap-1.5 items-center justify-center py-2.5 px-4 bg-indigo-50/40 rounded-xl border border-indigo-100/40 animate-pulse">
          <span className="w-1 bg-indigo-500 rounded-full animate-bounce h-3" />
          <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.1s] h-5" />
          <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s] h-7" />
          <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.3s] h-4" />
          <span className="w-1 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s] h-2" />
          <span className="text-[10px] text-indigo-700 font-medium font-mono ml-2">
            AVA is listening to your voice schedule and goal commands...
          </span>
        </div>
      )}

      {activeSubTab === 'goals' ? (
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-semibold text-base text-slate-800">Dynamic Multi-Milestone Goals</h3>
            <button
              onClick={() => handleOpenGoalForm()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Set New Goal
            </button>
          </div>
 
          {/* Goal Creator */}
          <AnimatePresence>
            {showGoalForm && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4"
              >
                <h4 className="font-display font-semibold text-sm text-slate-800">
                  {editingGoalId ? "Edit Multi-Step Goal" : "Add Multi-Step Goal"}
                </h4>
                <form onSubmit={handleCreateGoal} className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-3">
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Goal Title *</label>
                        <input
                          type="text"
                          required
                          value={goalTitle}
                          onChange={(e) => setGoalTitle(e.target.value)}
                          placeholder="e.g., Publish Technical Research Paper"
                          className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Target End Date *</label>
                        <input
                          type="date"
                          required
                          value={goalTargetDate}
                          onChange={(e) => setGoalTargetDate(e.target.value)}
                          className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Description / Desired Outcomes</label>
                      <textarea
                        value={goalDesc}
                        onChange={(e) => setGoalDesc(e.target.value)}
                        placeholder="Detail key components, requirements, and targets..."
                        rows={4}
                        className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none"
                      />
                    </div>
                    
                    {/* Manual Milestone Editor */}
                    <div className="md:col-span-2">
                      <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Manual Milestones / Sub-targets (one per line)</label>
                      <textarea
                        value={goalMilestonesText}
                        onChange={(e) => setGoalMilestonesText(e.target.value)}
                        placeholder="e.g.&#10;Step 1: Literature Review&#10;Step 2: Draft Outline&#10;Step 3: Write Introduction"
                        rows={3}
                        className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200 focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => {
                        setShowGoalForm(false);
                        setEditingGoalId(null);
                      }}
                      className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      {editingGoalId ? "Save Changes" : "Set Goal"}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Goal Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {goals.length > 0 ? (
              goals.map((goal) => {
                const isPlanning = isPlanningGoal === goal.id;
                return (
                  <div 
                    key={goal.id} 
                    className={`p-5 rounded-2xl border bg-white shadow-sm flex flex-col justify-between ${
                      goal.status === 'completed' ? 'border-emerald-200 bg-emerald-50/5' : 'border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <h4 className={`font-semibold text-slate-800 text-sm ${goal.status === 'completed' ? 'line-through text-slate-400' : ''}`}>
                            {goal.title}
                          </h4>
                          <span className="text-[10px] font-mono text-slate-400 block mt-0.5 inline-flex items-center gap-1">
                            <Calendar className="w-3 h-3" /> Target: {goal.targetDate}
                          </span>
                        </div>
                        {deletingGoalId === goal.id ? (
                          <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 p-1 rounded-xl shrink-0">
                            <span className="text-[10px] font-semibold text-rose-700 px-1 font-sans">Sure?</span>
                            <button
                              onClick={() => {
                                handleDeleteGoal(goal.id);
                                setDeletingGoalId(null);
                              }}
                              className="px-1.5 py-0.5 bg-rose-600 hover:bg-rose-700 text-white text-[9px] font-bold rounded cursor-pointer transition"
                            >
                              Yes
                            </button>
                            <button
                              onClick={() => setDeletingGoalId(null)}
                              className="px-1.5 py-0.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 text-[9px] font-semibold rounded cursor-pointer transition"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              onClick={() => handleOpenGoalForm(goal)}
                              className="p-1.5 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-lg transition cursor-pointer"
                              title="Edit Goal"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => setDeletingGoalId(goal.id)}
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-lg transition cursor-pointer"
                              title="Delete Goal"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>

                      <p className="text-xs text-slate-500 leading-relaxed line-clamp-2 mb-4">
                        {goal.description || 'No description provided.'}
                      </p>

                      {/* Milestones / Roadmaps */}
                      {goal.milestones && goal.milestones.length > 0 && (
                        <div className="mb-4 bg-slate-50/50 p-3 rounded-xl border border-slate-200">
                          <span className="text-[9px] font-mono uppercase tracking-widest text-slate-400 font-bold block mb-1.5">AI Milestones Roadmap</span>
                          <div className="space-y-1.5 max-h-[120px] overflow-y-auto">
                            {goal.milestones.map((ms, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-xs text-slate-600 font-sans">
                                <span className="w-4 h-4 bg-indigo-50 border border-indigo-100 rounded-full flex items-center justify-center text-[8px] font-bold text-indigo-600 shrink-0">
                                  {idx + 1}
                                </span>
                                <span className="line-clamp-1">{ms}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Progress Slider */}
                      <div className="space-y-1 mb-4">
                        <div className="flex justify-between text-[10px] text-slate-500">
                          <span>Target Progress</span>
                          <span className="font-semibold text-slate-700">{goal.progress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div 
                            className={`h-full rounded-full transition-all duration-300 ${
                              goal.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-500'
                            }`}
                            style={{ width: `${goal.progress}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-2 pt-3 border-t border-slate-200 items-center justify-between">
                      <button
                        onClick={() => handleToggleGoalProgress(goal, goal.status !== 'completed')}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium inline-flex items-center gap-1 transition ${
                          goal.status === 'completed' 
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-100 hover:bg-emerald-100' 
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                        {goal.status === 'completed' ? 'Completed' : 'Complete'}
                      </button>

                      {/* AI Planning launcher */}
                      {!goal.roadmap ? (
                        <button
                          disabled={isPlanning}
                          onClick={() => handleTriggerAIPlanner(goal)}
                          className="bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 text-indigo-700 text-xs px-3 py-1.5 rounded-lg font-semibold inline-flex items-center gap-1 active:scale-95 transition disabled:opacity-50"
                        >
                          <Brain className="w-3.5 h-3.5" />
                          {isPlanning ? 'AI Formulating...' : 'AI Planner'}
                        </button>
                      ) : (
                        <span className="text-[10px] font-semibold text-indigo-600 bg-indigo-50 px-2 py-1 rounded inline-flex items-center gap-1">
                          <Sparkles className="w-3 h-3" /> Formulated
                        </span>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="col-span-2 p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/30">
                <span className="block text-slate-400 text-3xl mb-2">🏔️</span>
                <p className="text-slate-500 text-sm font-medium">No active goals yet.</p>
                <p className="text-xs text-slate-400 mt-1">Break the cycle of missing deadlines. Formulate targets with AVA Planner!</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        // HABITS PANEL
        <div className="space-y-6">
          <div className="flex justify-between items-center">
            <h3 className="font-display font-semibold text-base text-slate-800">Atomic Habits Board</h3>
            <button
              onClick={() => handleOpenHabitForm()}
              className="bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Track New Habit
            </button>
          </div>
 
          <AnimatePresence>
            {showHabitForm && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm space-y-4"
              >
                <h4 className="font-display font-semibold text-sm text-slate-800">
                  {editingHabitId ? "Edit Habit Commitment" : "Set Habit Commitment"}
                </h4>
                <form onSubmit={handleCreateHabit} className="flex flex-wrap gap-4 items-end">
                  <div className="flex-1 min-w-[200px]">
                    <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Habit Statement *</label>
                    <input
                      type="text"
                      required
                      value={habitTitle}
                      onChange={(e) => setHabitTitle(e.target.value)}
                      placeholder="e.g., Code for 45 minutes"
                      className="w-full text-sm px-3 py-2 rounded-xl border border-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] uppercase font-semibold text-slate-400 block mb-1">Frequency</label>
                    <select
                      value={habitFreq}
                      onChange={(e) => setHabitFreq(e.target.value as any)}
                      className="text-sm px-3 py-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="daily">Daily</option>
                      <option value="weekly">Weekly</option>
                    </select>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowHabitForm(false);
                        setEditingHabitId(null);
                      }}
                      className="px-4 py-2 bg-slate-50 hover:bg-slate-100 text-slate-500 rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-semibold cursor-pointer"
                    >
                      {editingHabitId ? "Save Changes" : "Create"}
                    </button>
                  </div>
                </form>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Habit Tracker Rows */}
          <div className="space-y-3">
            {habits.length > 0 ? (
              habits.map((habit) => {
                return (
                  <div key={habit.id} className="p-4 rounded-xl border border-slate-200 bg-white shadow-sm flex flex-wrap md:flex-nowrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-[280px]">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-slate-800 text-sm">{habit.title}</h4>
                        <span className="text-[10px] font-mono text-slate-400 bg-slate-50 px-1.5 py-0.5 rounded">
                          {habit.frequency}
                        </span>
                      </div>
                      
                      <div className="flex items-center gap-4 mt-2">
                        <span className="inline-flex items-center gap-1 text-amber-600 font-mono text-xs font-semibold">
                          <Flame className="w-4 h-4 fill-amber-50" />
                          {habit.streak} Day Streak
                        </span>
                        
                        <span className="inline-flex items-center gap-1 text-slate-400 font-mono text-[10px]">
                          <Award className="w-3.5 h-3.5" />
                          {habit.completedDates.length} overall completions
                        </span>
                      </div>

                      {/* Milestone Progress Section */}
                      {(() => {
                        const milestoneInfo = getMilestoneProgress(habit.streak);
                        return (
                          <div className="mt-3.5 space-y-2 border-t border-slate-100 pt-3">
                            <div className="flex justify-between items-center text-[10px]">
                              <span className="text-slate-500 font-medium inline-flex items-center gap-1">
                                <Award className="w-3.5 h-3.5 text-indigo-500" />
                                {milestoneInfo.isUltimate ? (
                                  <span className="text-emerald-600 font-semibold">Ultimate Streak Achieved! 👑</span>
                                ) : (
                                  <span>Next Milestone: <strong className="text-slate-700 font-semibold">{milestoneInfo.nextMilestone} Days</strong></span>
                                )}
                              </span>
                              {!milestoneInfo.isUltimate && (
                                <span className="text-slate-400 font-mono">
                                  {milestoneInfo.daysRemaining} {milestoneInfo.daysRemaining === 1 ? 'day' : 'days'} left
                                </span>
                              )}
                            </div>

                            {/* Progress bar and milestone checkpoints */}
                            <div className="relative pt-1">
                              {/* Background track */}
                              <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${milestoneInfo.percent}%` }}
                                  transition={{ duration: 0.8, ease: "easeOut" }}
                                  className={`h-full rounded-full bg-gradient-to-r ${
                                    habit.streak >= 100 
                                      ? 'from-amber-500 to-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.4)]' 
                                      : habit.streak >= 30
                                      ? 'from-indigo-500 to-amber-500'
                                      : 'from-sky-500 to-indigo-500'
                                  }`}
                                />
                              </div>

                              {/* Milestone checkpoints visual markers */}
                              <div className="flex justify-between items-center mt-1.5">
                                {/* 7 Days Checkpoint */}
                                <button 
                                  type="button"
                                  onClick={() => triggerCelebration(7, habit.title)}
                                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md transition-all border flex items-center gap-0.5 cursor-pointer ${
                                    habit.streak >= 7 
                                      ? 'bg-amber-50 border-amber-200 text-amber-700 font-bold' 
                                      : 'bg-slate-50 border-slate-100 text-slate-400'
                                  }`}
                                  title="Click to test 7-day celebration!"
                                >
                                  <span>7d</span>
                                  {habit.streak >= 7 && <Sparkles className="w-2.5 h-2.5 text-amber-500 shrink-0" />}
                                </button>

                                {/* 30 Days Checkpoint */}
                                <button 
                                  type="button"
                                  onClick={() => triggerCelebration(30, habit.title)}
                                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md transition-all border flex items-center gap-0.5 cursor-pointer ${
                                    habit.streak >= 30 
                                      ? 'bg-indigo-50 border-indigo-200 text-indigo-700 font-bold' 
                                      : 'bg-slate-50 border-slate-100 text-slate-400'
                                  }`}
                                  title="Click to test 30-day celebration!"
                                >
                                  <span>30d</span>
                                  {habit.streak >= 30 && <Sparkles className="w-2.5 h-2.5 text-indigo-500 shrink-0" />}
                                </button>

                                {/* 100 Days Checkpoint */}
                                <button 
                                  type="button"
                                  onClick={() => triggerCelebration(100, habit.title)}
                                  className={`text-[9px] font-mono px-1.5 py-0.5 rounded-md transition-all border flex items-center gap-0.5 cursor-pointer ${
                                    habit.streak >= 100 
                                      ? 'bg-rose-50 border-rose-200 text-rose-700 font-bold' 
                                      : 'bg-slate-50 border-slate-100 text-slate-400'
                                  }`}
                                  title="Click to test 100-day celebration!"
                                >
                                  <span>100d</span>
                                  {habit.streak >= 100 && <Flame className="w-2.5 h-2.5 text-rose-500 shrink-0" />}
                                </button>
                              </div>
                            </div>

                            {/* Info text and test launcher */}
                            <div className="flex items-center justify-between text-[10px] gap-2">
                              <p className="text-slate-400 italic">
                                {habit.streak >= 100 
                                  ? '🏆 Ultimate masterclass streak! You have conquered this routine.' 
                                  : `Consistency builds elite momentum.`
                                }
                              </p>
                              <button 
                                type="button"
                                onClick={() => triggerCelebration(habit.streak >= 100 ? 100 : habit.streak >= 30 ? 100 : habit.streak >= 7 ? 30 : 7, habit.title)}
                                className="text-[9px] font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-2 py-0.5 rounded transition cursor-pointer shrink-0"
                              >
                                🎉 Test Celebration
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>

                    {/* Completion grid (last 7 days) */}
                    <div className="flex items-center gap-3">
                      <div className="flex items-center gap-1 bg-slate-50 p-1.5 rounded-xl border border-slate-200/50">
                        {last7Days.map((day) => {
                          const isDone = habit.completedDates.includes(day.fullDate);
                          return (
                            <button
                              key={day.fullDate}
                              onClick={() => handleToggleHabitDay(habit, day.fullDate)}
                              className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center border text-[10px] transition active:scale-90 ${
                                isDone 
                                  ? 'bg-emerald-500 border-emerald-600 text-white font-bold' 
                                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100/50'
                              }`}
                              title={`Toggle ${day.fullDate}`}
                            >
                              <span className="text-[8px] opacity-70 uppercase leading-none font-mono">{day.dayName}</span>
                              <span className="text-xs font-bold leading-none mt-0.5">{day.dayNum}</span>
                            </button>
                          );
                        })}
                      </div>

                      {deletingHabitId === habit.id ? (
                        <div className="flex items-center gap-1 bg-rose-50 border border-rose-100 p-1.5 rounded-xl shrink-0">
                          <span className="text-[10px] font-semibold text-rose-700 px-1 font-sans">Sure?</span>
                          <button
                            onClick={() => {
                              handleDeleteHabit(habit.id);
                              setDeletingHabitId(null);
                            }}
                            className="px-2 py-1 bg-rose-600 hover:bg-rose-700 text-white text-[10px] font-bold rounded-lg cursor-pointer transition"
                          >
                            Yes
                          </button>
                          <button
                            onClick={() => setDeletingHabitId(null)}
                            className="px-2 py-1 bg-white border border-slate-200 hover:bg-slate-50 text-slate-500 text-[10px] font-semibold rounded-lg cursor-pointer transition"
                          >
                            No
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => handleOpenHabitForm(habit)}
                            className="p-2 hover:bg-indigo-50 text-slate-400 hover:text-indigo-600 rounded-xl transition cursor-pointer"
                            title="Edit Habit"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setDeletingHabitId(habit.id)}
                            className="p-2 hover:bg-rose-50 text-slate-400 hover:text-rose-500 rounded-xl transition cursor-pointer"
                            title="Delete Habit"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-12 text-center border-2 border-dashed border-slate-200 rounded-2xl bg-slate-50/30">
                <span className="block text-slate-400 text-3xl mb-2">🔥</span>
                <p className="text-slate-500 text-sm font-medium">No habits registered.</p>
                <p className="text-xs text-slate-400 mt-1">Streak building helps cement discipline. Register a routine above!</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Visual Celebration Overlay for Streak Milestones */}
      <AnimatePresence>
        {celebration && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md"
          >
            {/* Confetti Particles Container */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {confettiParticles.map((p) => (
                <motion.div
                  key={p.id}
                  initial={{ 
                    x: p.startX, 
                    y: p.startY, 
                    rotate: p.rotate, 
                    scale: 0,
                    opacity: 1 
                  }}
                  animate={{ 
                    x: p.destX, 
                    y: p.destY, 
                    rotate: p.rotateDest,
                    scale: [0, 1, 1, 0.8, 0],
                    opacity: [1, 1, 1, 0.6, 0]
                  }}
                  transition={{ 
                    duration: 2.2, 
                    ease: "easeOut", 
                    delay: p.delay 
                  }}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    width: p.size,
                    height: p.size,
                    backgroundColor: p.color,
                    borderRadius: p.shape === 'circle' ? '50%' : p.shape === 'triangle' ? '0%' : '2px',
                    clipPath: p.shape === 'triangle' 
                      ? 'polygon(50% 0%, 0% 100%, 100% 100%)' 
                      : p.shape === 'star'
                      ? 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
                      : undefined
                  }}
                />
              ))}
            </div>

            {/* Celebration Card */}
            <motion.div
              initial={{ scale: 0.9, y: 50, opacity: 0 }}
              animate={{ 
                scale: 1, 
                y: 0, 
                opacity: 1,
                transition: { type: 'spring', bounce: 0.35, duration: 0.6 }
              }}
              exit={{ scale: 0.95, y: 30, opacity: 0 }}
              className="relative w-full max-w-md bg-white rounded-3xl border border-slate-100 shadow-2xl p-6 overflow-hidden text-center"
            >
              {/* Card Sparkle Ambient Gradients */}
              <div className="absolute -top-12 -left-12 w-32 h-32 bg-indigo-100 rounded-full blur-2xl opacity-60 pointer-events-none" />
              <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-rose-100 rounded-full blur-2xl opacity-60 pointer-events-none" />

              {/* Achievement Badge */}
              <div className="relative mx-auto w-24 h-24 mb-6 flex items-center justify-center">
                {/* Outer Glow Ring */}
                <motion.div 
                  animate={{ 
                    scale: [1, 1.15, 1],
                    rotate: 360 
                  }}
                  transition={{ 
                    scale: { repeat: Infinity, duration: 2.5, ease: "easeInOut" },
                    rotate: { repeat: Infinity, duration: 20, ease: "linear" }
                  }}
                  className={`absolute inset-0 rounded-full border-4 border-dashed ${
                    celebration.streak >= 100 
                      ? 'border-amber-400' 
                      : celebration.streak >= 30 
                      ? 'border-indigo-400' 
                      : 'border-orange-300'
                  }`}
                />

                {/* Inner Badge Background with Gradients */}
                <div className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg bg-gradient-to-br ${
                  celebration.streak >= 100 
                    ? 'from-amber-400 via-yellow-300 to-amber-600 text-white' 
                    : celebration.streak >= 30 
                    ? 'from-indigo-500 via-purple-400 to-indigo-700 text-white' 
                    : 'from-orange-400 via-amber-300 to-orange-600 text-white'
                }`}>
                  {celebration.streak >= 100 ? (
                    <Flame className="w-10 h-10 fill-white/10 animate-bounce" />
                  ) : celebration.streak >= 30 ? (
                    <Award className="w-10 h-10 animate-pulse" />
                  ) : (
                    <Sparkles className="w-10 h-10" />
                  )}
                </div>
              </div>

              {/* Celebration Headers */}
              <motion.h3 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}
                className="font-sans font-bold text-xl text-slate-800"
              >
                {celebration.streak} Day Milestone! 🏆
              </motion.h3>
              
              <motion.p 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.2 } }}
                className="text-xs text-slate-400 uppercase font-mono tracking-wider mt-1"
              >
                Streak Milestone Unlocked
              </motion.p>

              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1, transition: { delay: 0.3 } }}
                className="mt-4 p-4 bg-slate-50 rounded-2xl border border-slate-100"
              >
                <p className="text-sm font-medium text-slate-700">
                  &ldquo;{celebration.habitTitle}&rdquo;
                </p>
                <p className="text-xs text-slate-500 mt-2 leading-relaxed">
                  {celebration.streak >= 100 
                    ? "Incredible, masterclass discipline! You've successfully completed 100 consecutive days. You are in the elite top tier of habit builders worldwide." 
                    : celebration.streak >= 30 
                    ? "Sensational momentum! 30 days is the tipping point where a routine cements into permanent identity. You are officially unstoppable." 
                    : "Outstanding start! You have successfully survived the critical first 7 days. Your neurological foundation is set—keep feeding the streak!"
                  }
                </p>
              </motion.div>

              {/* Action Button */}
              <motion.div 
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.45 } }}
                className="mt-6 flex gap-3 justify-center"
              >
                <button
                  type="button"
                  onClick={() => triggerCelebration(celebration.streak, celebration.habitTitle)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCcw className="w-3.5 h-3.5" /> Re-trigger Confetti
                </button>
                <button
                  type="button"
                  onClick={() => setCelebration(null)}
                  className={`px-6 py-2 text-white text-xs font-semibold rounded-xl shadow-md hover:shadow-lg transition active:scale-95 cursor-pointer ${
                    celebration.streak >= 100 
                      ? 'bg-amber-500 hover:bg-amber-600' 
                      : celebration.streak >= 30 
                      ? 'bg-indigo-600 hover:bg-indigo-700' 
                      : 'bg-orange-500 hover:bg-orange-600'
                  }`}
                >
                  Continue My Streak
                </button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
