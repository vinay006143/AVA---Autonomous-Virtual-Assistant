import { 
  collection, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where,
  setDoc
} from 'firebase/firestore';
import { db } from './firebase';
import { Task, Goal, Habit, Bill, SmartNotification } from '../types';

// Helper to get local storage fallback
const getLocal = <T>(key: string): T[] => {
  try {
    const data = localStorage.getItem(key);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const setLocal = <T>(key: string, data: T[]) => {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error("Local storage set failed:", e);
  }
};

// --- TASKS ---
export const getTasks = async (userId: string): Promise<Task[]> => {
  try {
    const q = query(collection(db, 'tasks'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const tasks = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Task));
    setLocal(`tasks_${userId}`, tasks);
    return tasks;
  } catch (error) {
    console.warn("Firestore tasks read failed, using localStorage fallback:", error);
    return getLocal<Task>(`tasks_${userId}`);
  }
};

export const saveTask = async (task: Task): Promise<void> => {
  try {
    const docRef = doc(db, 'tasks', task.id);
    await setDoc(docRef, task);
  } catch (error) {
    console.warn("Firestore task write failed, writing locally:", error);
  } finally {
    const local = getLocal<Task>(`tasks_${task.userId}`).filter(t => t.id !== task.id);
    setLocal(`tasks_${task.userId}`, [...local, task]);
  }
};

export const removeTask = async (userId: string, taskId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'tasks', taskId));
  } catch (error) {
    console.warn("Firestore task delete failed:", error);
  } finally {
    const local = getLocal<Task>(`tasks_${userId}`).filter(t => t.id !== taskId);
    setLocal(`tasks_${userId}`, local);
  }
};

// --- GOALS ---
export const getGoals = async (userId: string): Promise<Goal[]> => {
  try {
    const q = query(collection(db, 'goals'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const goals = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Goal));
    setLocal(`goals_${userId}`, goals);
    return goals;
  } catch (error) {
    console.warn("Firestore goals read failed, using localStorage:", error);
    return getLocal<Goal>(`goals_${userId}`);
  }
};

export const saveGoal = async (goal: Goal): Promise<void> => {
  try {
    const docRef = doc(db, 'goals', goal.id);
    await setDoc(docRef, goal);
  } catch (error) {
    console.warn("Firestore goal write failed:", error);
  } finally {
    const local = getLocal<Goal>(`goals_${goal.userId}`).filter(g => g.id !== goal.id);
    setLocal(`goals_${goal.userId}`, [...local, goal]);
  }
};

export const removeGoal = async (userId: string, goalId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'goals', goalId));
  } catch (error) {
    console.warn("Firestore goal delete failed:", error);
  } finally {
    const local = getLocal<Goal>(`goals_${userId}`).filter(g => g.id !== goalId);
    setLocal(`goals_${userId}`, local);
  }
};

// --- HABITS ---
export const getHabits = async (userId: string): Promise<Habit[]> => {
  try {
    const q = query(collection(db, 'habits'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const habits = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Habit));
    setLocal(`habits_${userId}`, habits);
    return habits;
  } catch (error) {
    console.warn("Firestore habits read failed, using localStorage:", error);
    return getLocal<Habit>(`habits_${userId}`);
  }
};

export const saveHabit = async (habit: Habit): Promise<void> => {
  try {
    const docRef = doc(db, 'habits', habit.id);
    await setDoc(docRef, habit);
  } catch (error) {
    console.warn("Firestore habit write failed:", error);
  } finally {
    const local = getLocal<Habit>(`habits_${habit.userId}`).filter(h => h.id !== habit.id);
    setLocal(`habits_${habit.userId}`, [...local, habit]);
  }
};

export const removeHabit = async (userId: string, habitId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'habits', habitId));
  } catch (error) {
    console.warn("Firestore habit delete failed:", error);
  } finally {
    const local = getLocal<Habit>(`habits_${userId}`).filter(h => h.id !== habitId);
    setLocal(`habits_${userId}`, local);
  }
};

// --- BILLS ---
export const getBills = async (userId: string): Promise<Bill[]> => {
  try {
    const q = query(collection(db, 'bills'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const bills = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Bill));
    setLocal(`bills_${userId}`, bills);
    return bills;
  } catch (error) {
    console.warn("Firestore bills read failed, using localStorage:", error);
    return getLocal<Bill>(`bills_${userId}`);
  }
};

export const saveBill = async (bill: Bill): Promise<void> => {
  try {
    const docRef = doc(db, 'bills', bill.id);
    await setDoc(docRef, bill);
  } catch (error) {
    console.warn("Firestore bill write failed:", error);
  } finally {
    const local = getLocal<Bill>(`bills_${bill.userId}`).filter(b => b.id !== bill.id);
    setLocal(`bills_${bill.userId}`, [...local, bill]);
  }
};

export const removeBill = async (userId: string, billId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'bills', billId));
  } catch (error) {
    console.warn("Firestore bill delete failed:", error);
  } finally {
    const local = getLocal<Bill>(`bills_${userId}`).filter(b => b.id !== billId);
    setLocal(`bills_${userId}`, local);
  }
};

// --- NOTIFICATIONS ---
export const getNotifications = async (userId: string): Promise<SmartNotification[]> => {
  try {
    const q = query(collection(db, 'notifications'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    const notifications = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as SmartNotification));
    setLocal(`notifications_${userId}`, notifications);
    return notifications;
  } catch (error) {
    console.warn("Firestore notifications read failed, using localStorage:", error);
    return getLocal<SmartNotification>(`notifications_${userId}`);
  }
};

export const saveNotification = async (notification: SmartNotification): Promise<void> => {
  try {
    const docRef = doc(db, 'notifications', notification.id);
    await setDoc(docRef, notification);
  } catch (error) {
    console.warn("Firestore notification write failed:", error);
  } finally {
    const local = getLocal<SmartNotification>(`notifications_${notification.userId}`).filter(n => n.id !== notification.id);
    setLocal(`notifications_${notification.userId}`, [...local, notification]);
  }
};

export const removeNotification = async (userId: string, notifId: string): Promise<void> => {
  try {
    await deleteDoc(doc(db, 'notifications', notifId));
  } catch (error) {
    console.warn("Firestore notification delete failed:", error);
  } finally {
    const local = getLocal<SmartNotification>(`notifications_${userId}`).filter(n => n.id !== notifId);
    setLocal(`notifications_${userId}`, local);
  }
};
