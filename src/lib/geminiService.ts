// Client-side API calls to our Express server endpoints which wrap the server-side Gemini API

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export const sendMessageToAVA = async (messages: ChatMessage[], assistantName?: string): Promise<string> => {
  try {
    const res = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ messages, assistantName }),
    });

    if (!res.ok) {
      throw new Error(`Chat API error: ${res.statusText}`);
    }

    const data = await res.json();
    return data.reply;
  } catch (error: any) {
    console.error("Failed to fetch chat reply:", error);
    return "I encountered a communication issue with my backend brain. Please make sure the server is fully running!";
  }
};

export interface ExtractedTask {
  title: string;
  description: string;
  category: 'personal' | 'work' | 'academic' | 'health' | 'finance' | 'leisure' | 'other';
  priority: 'low' | 'medium' | 'high';
  dueDate: string;
  estimatedTime: number;
}

export interface ExtractedBill {
  name: string;
  amount: number;
  dueDate: string;
  category: string;
}

export interface ExtractedEvent {
  title: string;
  description: string;
  startTime: string;
  endTime: string;
}

export interface GmailAnalysisResult {
  tasks: ExtractedTask[];
  bills: ExtractedBill[];
  events: ExtractedEvent[];
}

export const analyzeGmailInbox = async (emails: any[]): Promise<GmailAnalysisResult> => {
  try {
    const res = await fetch("/api/gmail/analyze", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ emails }),
    });

    if (!res.ok) {
      throw new Error(`Gmail analysis API error: ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.error("Failed to analyze emails with Gemini:", error);
    return { tasks: [], bills: [], events: [] };
  }
};

export interface GoalPlanResult {
  subtasks: string[];
  tasks: ExtractedTask[];
  roadmap: string;
}

export const planGoalWithGemini = async (
  title: string,
  description: string,
  targetDate: string
): Promise<GoalPlanResult> => {
  try {
    const res = await fetch("/api/goals/plan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ title, description, targetDate }),
    });

    if (!res.ok) {
      throw new Error(`Goal planning API error: ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.error("Failed to break down goal with Gemini:", error);
    return { subtasks: [], tasks: [], roadmap: "I'm sorry, I was unable to compile an execution roadmap right now." };
  }
};

export interface RescuePlanResult {
  rescuePlan: string;
  reorganizedTasks: Array<{
    taskId: string;
    suggestedDueDate: string;
    suggestedPriority: 'low' | 'medium' | 'high';
    reason: string;
  }>;
  suggestedFocusBlocks: Array<{
    title: string;
    startTime: string;
    endTime: string;
  }>;
}

export const rescueDeadlinesWithGemini = async (
  tasks: any[],
  upcomingDeadlines: any[],
  habits: any[]
): Promise<RescuePlanResult | null> => {
  try {
    const res = await fetch("/api/deadlines/replan", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ tasks, upcomingDeadlines, habits }),
    });

    if (!res.ok) {
      throw new Error(`Deadline rescue API error: ${res.statusText}`);
    }

    return await res.json();
  } catch (error) {
    console.error("Failed to generate deadline rescue plan:", error);
    return null;
  }
};
