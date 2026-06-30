export type TaskCategory = string;
export type TaskPriority = 'low' | 'medium' | 'high';
export type TaskStatus = 'pending' | 'completed' | 'archived';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  userId: string;
  title: string;
  description: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  estimatedTime: number; // in minutes
  notes?: string;
  subtasks: Subtask[];
  dependencies: string[]; // task IDs
  createdAt: number;
}

export interface Goal {
  id: string;
  userId: string;
  title: string;
  description: string;
  targetDate: string; // YYYY-MM-DD
  status: 'in-progress' | 'completed';
  progress: number; // 0 - 100
  milestones: string[]; // brief subtasks
  roadmap?: string; // Markdown formatted execution plan
  createdAt: number;
}

export interface Habit {
  id: string;
  userId: string;
  title: string;
  frequency: 'daily' | 'weekly';
  streak: number;
  completedDates: string[]; // Array of YYYY-MM-DD
  createdAt: number;
}

export interface Bill {
  id: string;
  userId: string;
  name: string;
  amount: number;
  dueDate: string; // YYYY-MM-DD
  status: 'unpaid' | 'paid';
  category: string;
  isAutoImported?: boolean;
  isPurchase?: boolean;
  isCredit?: boolean;
  senderBank?: string;
  createdAt: number;
}

export interface SmartNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  dueDate: string;
  type: 'task' | 'bill' | 'system' | 'rescue';
  read: boolean;
  createdAt: number;
}

export interface FocusSession {
  isActive: boolean;
  taskId?: string;
  taskTitle?: string;
  durationLeft: number; // seconds
  totalDuration: number; // seconds
  type: 'pomodoro' | 'short-break' | 'long-break';
}

export interface ScheduleBlock {
  id: string;
  title: string;
  description?: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  category: TaskCategory;
  isGoogleEvent?: boolean;
}
