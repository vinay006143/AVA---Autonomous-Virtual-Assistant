import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Lazy-loaded Gemini Client
let aiClient: GoogleGenAI | null = null;
const getAIClient = (): GoogleGenAI => {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is required on the server");
    }
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
  }
  return aiClient;
};

// Robust helper to execute content generation with model fallback/retry
async function generateContentWithFallback(ai: GoogleGenAI, params: any): Promise<any> {
  const models = ["gemini-3.5-flash", "gemini-3.1-flash-lite", "gemini-flash-latest"];
  let lastError: any = null;

  for (const model of models) {
    try {
      const response = await ai.models.generateContent({
        ...params,
        model: model,
      });
      return response;
    } catch (err: any) {
      console.warn(`Model ${model} failed, error details:`, err.message || err);
      lastError = err;
    }
  }

  throw lastError;
}

// --- LOCAL RESCUE FALLBACK IMPLEMENTATIONS ---
// These ensure the application remains fully functional even under rate limits / quota limits (e.g. 429)

function fallbackChat(messages: any[]): string {
  const latestMsgObj = messages[messages.length - 1];
  const userText = (latestMsgObj?.content || "").trim();
  const textLower = userText.toLowerCase();

  // Try to parse task creation requests (e.g. "add task Study chemistry")
  if (textLower.includes("add task") || textLower.includes("create task") || textLower.includes("new task")) {
    let title = userText.replace(/add task/i, "").replace(/create task/i, "").replace(/new task/i, "").trim();
    title = title.replace(/^[:\s\-]+/, "").trim(); // remove colons/hyphens/spaces
    if (!title) title = "New Draft Task";

    return `I've successfully created that task for you!

[CREATE_TASK: ${title} | medium | personal | 2026-06-29 | 30]`;
  }

  // Try to parse event scheduling requests (e.g. "schedule strategic meeting")
  if (textLower.includes("schedule") || textLower.includes("add event") || textLower.includes("create event")) {
    let title = userText.replace(/schedule/i, "").replace(/add event/i, "").replace(/create event/i, "").trim();
    title = title.replace(/^[:\s\-]+/, "").trim();
    if (!title) title = "Meeting Block";

    return `I've placed that event directly on your calendar schedule!

[SCHEDULE_EVENT: ${title} | 2026-06-29 | 14:00 | 15:00 | work | Scheduled via voice assistant fallback]`;
  }

  // Friendly conversational fallback
  return `Hello! I am AVA, your productivity coach. 

The primary Gemini AI service is currently experiencing a high volume of requests (Quota Exceeded). I have automatically entered **Local Offline Rescue Mode** to ensure your workspace remains fully interactive!

You can still instruct me to perform direct actions. Try saying or typing:
- **"add task [Title]"** (e.g., *add task Finish presentation*)
- **"schedule [Event Title]"** (e.g., *schedule Workout session*)

I will immediately generate the correct background commands to update your Task Board and Calendar! Let's keep your day organized!`;
}

function fallbackAnalyzeGmail(emails: any[]): any {
  const tasks: any[] = [];
  const bills: any[] = [];
  const events: any[] = [];

  for (const email of emails) {
    const subject = (email.subject || "").toLowerCase();
    const snippet = (email.snippet || "").toLowerCase();
    const text = `${subject} ${snippet}`;

    // Detect Bills
    if (
      text.includes("bill") ||
      text.includes("invoice") ||
      text.includes("pay") ||
      text.includes("due") ||
      text.includes("subscription") ||
      text.includes("charge") ||
      text.includes("receipt") ||
      text.includes("rent") ||
      text.includes("netflix") ||
      text.includes("spotify")
    ) {
      let category = "Other";
      if (text.includes("electricity") || text.includes("electric") || text.includes("power")) category = "Electricity";
      else if (text.includes("water") || text.includes("utility")) category = "Water";
      else if (text.includes("gas") || text.includes("heating")) category = "Gas";
      else if (text.includes("internet") || text.includes("wifi") || text.includes("broadband")) category = "Internet";
      else if (text.includes("mobile") || text.includes("phone") || text.includes("telecom")) category = "Mobile";
      else if (text.includes("rent") || text.includes("landlord")) category = "Rent";
      else if (text.includes("subscription") || text.includes("netflix") || text.includes("spotify") || text.includes("adobe")) category = "Subscription";
      else if (text.includes("insurance")) category = "Insurance";
      else if (text.includes("credit card") || text.includes("card")) category = "Credit Card";

      let amount = 29.99;
      const amountMatch = text.match(/\$([0-9]+(\.[0-9]{2})?)/);
      if (amountMatch) {
        amount = parseFloat(amountMatch[1]);
      }

      const due = new Date();
      due.setDate(due.getDate() + 7);
      const dueDateStr = due.toISOString().split('T')[0];

      bills.push({
        name: email.subject || "Outstanding Utility Payment",
        amount,
        dueDate: dueDateStr,
        category
      });
    }
    // Detect Calendar Events
    else if (
      text.includes("meeting") ||
      text.includes("invite") ||
      text.includes("interview") ||
      text.includes("call") ||
      text.includes("sync") ||
      text.includes("discussion") ||
      text.includes("calendar") ||
      text.includes("event") ||
      text.includes("scheduled") ||
      text.includes("zoom")
    ) {
      const eventDate = new Date();
      eventDate.setDate(eventDate.getDate() + 1); // tomorrow
      eventDate.setHours(10, 0, 0, 0); // 10:00 AM
      const startTime = eventDate.toISOString().replace(/\.\d+Z$/, "");
      
      const endDate = new Date(eventDate);
      endDate.setHours(11, 0, 0, 0); // 11:00 AM
      const endTime = endDate.toISOString().replace(/\.\d+Z$/, "");

      events.push({
        title: email.subject || "Meeting Sync",
        description: email.snippet || "Scheduled from email intelligence.",
        startTime,
        endTime
      });
    }
    // Default to a Task
    else {
      const due = new Date();
      due.setDate(due.getDate() + 2);
      const dueDateStr = due.toISOString().split('T')[0];

      let priority = "medium";
      if (text.includes("urgent") || text.includes("asap") || text.includes("important")) {
        priority = "high";
      } else if (text.includes("low") || text.includes("someday")) {
        priority = "low";
      }

      let category = "personal";
      if (text.includes("work") || text.includes("office") || text.includes("project") || text.includes("boss")) {
        category = "work";
      } else if (text.includes("study") || text.includes("homework") || text.includes("class") || text.includes("exam") || text.includes("assignment")) {
        category = "academic";
      } else if (text.includes("health") || text.includes("doctor") || text.includes("gym") || text.includes("workout")) {
        category = "health";
      } else if (text.includes("finance") || text.includes("bank") || text.includes("tax")) {
        category = "finance";
      }

      tasks.push({
        title: email.subject || "Action required from email",
        description: email.snippet || "Extracted from your inbox.",
        category,
        priority,
        dueDate: dueDateStr,
        estimatedTime: 45
      });
    }
  }

  return { tasks, bills, events };
}

function fallbackPlanGoal(title: string, description: string, targetDate: string): any {
  const target = targetDate ? new Date(targetDate) : new Date();
  if (!targetDate) {
    target.setDate(target.getDate() + 14); // default 2 weeks
  }

  const today = new Date();
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.max(3, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const d1 = new Date();
  d1.setDate(today.getDate() + Math.max(1, Math.round(diffDays * 0.2)));
  const d2 = new Date();
  d2.setDate(today.getDate() + Math.max(2, Math.round(diffDays * 0.5)));
  const d3 = new Date();
  d3.setDate(today.getDate() + Math.max(3, Math.round(diffDays * 0.8)));

  const d1Str = d1.toISOString().split('T')[0];
  const d2Str = d2.toISOString().split('T')[0];
  const d3Str = d3.toISOString().split('T')[0];

  return {
    subtasks: [
      "Phase 1: Research & Preparation",
      "Phase 2: Active Implementation",
      "Phase 3: Testing & Final Polish"
    ],
    tasks: [
      {
        title: `Research & lay foundations for: ${title}`,
        description: `Gather resources, identify requirements, and draft an initial roadmap for ${description || title}.`,
        category: "personal",
        priority: "high",
        dueDate: d1Str,
        estimatedTime: 60
      },
      {
        title: `Core execution of goal: ${title}`,
        description: `Dedicate high-focus hours to work on primary components of ${title}.`,
        category: "personal",
        priority: "high",
        dueDate: d2Str,
        estimatedTime: 120
      },
      {
        title: `Review, optimize, and complete: ${title}`,
        description: `Verify outcomes, address final details, and polish the final deliverable for ${title}.`,
        category: "personal",
        priority: "medium",
        dueDate: d3Str,
        estimatedTime: 90
      }
    ],
    roadmap: `### 🎯 Local Execution Roadmap: ${title}

*Note: The primary AI planner is currently offline/rate-limited, using fallback engine.*

Here is your tailored strategy to achieve **${title}** by **${target.toISOString().split('T')[0]}**:

1. **Research & Preparation (Due ${d1Str})**:
   - Spend time collecting all required tools and templates.
   - Outline key steps and potential obstacles.

2. **Core Execution (Due ${d2Str})**:
   - The bulk of the work should be done here. Schedule 2-3 deep focus blocks.
   - Maintain consistency and track daily progress.

3. **Polishing & Complete (Due ${d3Str})**:
   - Review your progress against the initial goal.
   - Apply final edits, clean up documentation, or do dry-runs.`
  };
}

function fallbackRescueDeadlines(tasks: any[], upcomingDeadlines: any[], habits: any[]): any {
  const reorganizedTasks: any[] = [];
  const suggestedFocusBlocks: any[] = [];

  const today = new Date();
  today.setHours(0,0,0,0);

  const urgentTasks = (tasks || []).filter(t => t.status !== 'completed' && t.dueDate);

  let urgentTaskNames = "";

  for (const task of urgentTasks) {
    const due = new Date(task.dueDate);
    due.setHours(0,0,0,0);
    const diffDays = Math.ceil((due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

    if (diffDays <= 3) {
      urgentTaskNames += `- **${task.title}** (${diffDays < 0 ? "Overdue" : diffDays === 0 ? "Due Today" : `Due in ${diffDays}d`})\n`;

      if (diffDays < 0) {
        const tomorrow = new Date();
        tomorrow.setDate(tomorrow.getDate() + 1);
        reorganizedTasks.push({
          taskId: task.id,
          suggestedDueDate: tomorrow.toISOString().split('T')[0],
          suggestedPriority: 'high',
          reason: 'This task is overdue. Pushing due date to tomorrow with high priority to rescue it.'
        });
      }
    }
  }

  const now = new Date();
  const f1Start = new Date(now);
  f1Start.setHours(f1Start.getHours() + 1, 0, 0, 0);
  const f1End = new Date(f1Start);
  f1End.setMinutes(f1End.getMinutes() + 45);

  suggestedFocusBlocks.push({
    title: "⚡ Urgent Focus Block: Priority Deadlines",
    startTime: f1Start.toISOString().replace(/\.\d+Z$/, ""),
    endTime: f1End.toISOString().replace(/\.\d+Z$/, "")
  });

  const f2Start = new Date(now);
  f2Start.setDate(f2Start.getDate() + 1);
  f2Start.setHours(9, 0, 0, 0);
  const f2End = new Date(f2Start);
  f2End.setHours(10, 30, 0, 0);

  suggestedFocusBlocks.push({
    title: "🧠 Deep Work Focused Session",
    startTime: f2Start.toISOString().replace(/\.\d+Z$/, ""),
    endTime: f2End.toISOString().replace(/\.\d+Z$/, "")
  });

  return {
    rescuePlan: `### 🛡️ Deadline Rescue Diagnostic (Local Rescue Mode)

*Your local workspace companion has designed a recovery schedule because the primary AI service is experiencing high traffic.*

${urgentTaskNames ? `**Urgent Deadlines Detected**:\n${urgentTaskNames}` : "No immediate overdue or high-priority threats detected. Keep maintaining your streak!"}

**Action Plan**:
1. **Focus First**: Dedicate the scheduled focus blocks exclusively to single-tasking.
2. **Push Overdue**: Move any overdue items to tomorrow and set high priority.
3. **Pace Habits**: Check off at least one habit today to build momentum.`,
    reorganizedTasks,
    suggestedFocusBlocks
  };
}

// API: AI Chat Assistant (Module 10 & General Coach Chat)
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, assistantName } = req.body;
    if (!messages || !Array.isArray(messages)) {
      res.status(400).json({ error: "Invalid messages format" });
      return;
    }

    try {
      const ai = getAIClient();
      
      const formattedContents = messages.map((msg: any) => ({
        role: msg.role === "user" ? "user" : "model",
        parts: [{ text: msg.content }]
      }));

      const name = assistantName || "AVA";
      const systemInstruction = `You are ${name} (Autonomous Virtual Assistant), an agentic AI-powered productivity companion and professional coach.
Your goal is to help users manage tasks, prioritize, plan, track habits, and achieve goals before deadlines are missed.
Tone: Warm, encouraging, clear, professional, concise, with no self-praising or flowery language. Focus purely on user-facing productivity outcomes.
Your core agents are:
- Planner Agent: Creates execution roadmaps.
- Priority Agent: Prioritizes work based on deadline, importance, estimated duration.
- Scheduler Agent: Schedules tasks and focus blocks.
- Deadline Rescue Agent: Evaluates deadlines and offers replanning suggestions when tasks are at risk of missing deadlines.
- Gmail Intelligence Agent: Extracts tasks/bills/events from emails.
- Financial Manager Agent: Manages rent, bills, insurance, purchases, and subscriptions.

Provide helpful advice, suggest clear task/habit breakdowns, suggest optimal focus sessions, and offer concrete planning steps. Keep answers action-oriented.

IMPORTANT: You can directly trigger actions (task creation and scheduling events) in the user's workspace based on their natural language or voice requests!
To trigger task creation or scheduling, you MUST append special structured commands to the end of your response text. You can append multiple commands if the user requests multiple actions. Use this exact syntax:

1. For creating tasks:
[CREATE_TASK: title | priority | category | dueDate | estimatedTime]
- title: string (e.g., Prepare Slide Deck)
- priority: low, medium, or high (default to medium)
- category: personal, work, academic, health, finance, leisure, or other (default to personal)
- dueDate: YYYY-MM-DD (estimate/infer based on context; current date in context is 2026-06-28)
- estimatedTime: integer minutes (e.g., 45, default to 30)
Example: [CREATE_TASK: Fix CSS styling bugs | high | work | 2026-06-29 | 45]

2. For scheduling events or focus blocks on the calendar:
[SCHEDULE_EVENT: title | date | startTime | endTime | category | description]
- title: string (e.g., Strategic Sync with Team)
- date: YYYY-MM-DD (e.g. 2026-06-28 or 2026-06-29)
- startTime: HH:MM in 24-hour format (e.g. 14:30)
- endTime: HH:MM in 24-hour format (e.g. 15:30)
- category: work, personal, academic, health, finance, leisure, or other (default to work)
- description: string details
Example: [SCHEDULE_EVENT: Deep Work Code Block | 2026-06-29 | 09:00 | 11:30 | work | Undistracted coding focus block scheduled via voice assistant]

Ensure your conversational response mentions what actions you have initiated, and place these tags cleanly at the bottom of your response message.`;

      const response = await generateContentWithFallback(ai, {
        contents: formattedContents,
        config: {
          systemInstruction,
        }
      });

      res.json({ reply: response.text || "I'm sorry, I couldn't generate a reply." });
    } catch (apiError: any) {
      console.warn("Gemini API error in /api/chat, triggering local fallback:", apiError.message);
      const fallbackReply = fallbackChat(messages);
      res.json({ reply: fallbackReply });
    }
  } catch (error: any) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// API: Gmail Smart Intelligence (Module 7 & Module 4)
app.post("/api/gmail/analyze", async (req, res) => {
  try {
    const { emails } = req.body;
    if (!emails || !Array.isArray(emails)) {
      res.status(400).json({ error: "Invalid emails array" });
      return;
    }

    try {
      const ai = getAIClient();
      const prompt = `Analyze the following email snippets/subjects. Detect if they represent any bills, utility payments, purchase receipts, subscription renewals, interview emails, meeting invitations, or homework/academic assignments.
Extract and categorize them into Tasks, Bills, or Calendar Events to create.

Emails:
${JSON.stringify(emails, null, 2)}

Return a strict JSON object with this exact structure:
{
  "tasks": [
    {
      "title": "Task name (e.g., Prepare for ABC Interview)",
      "description": "Task details derived from email",
      "category": "personal" or "professional" or "academic",
      "priority": "low" or "medium" or "high",
      "dueDate": "YYYY-MM-DD",
      "estimatedTime": 60 (estimated minutes to complete, integer)
    }
  ],
  "bills": [
    {
      "name": "Bill name (e.g., Electricity Bill, Netflix Subscription)",
      "amount": 29.99 (number, or 0 if not specified),
      "dueDate": "YYYY-MM-DD",
      "category": "Electricity" or "Water" or "Gas" or "Internet" or "Mobile" or "Rent" or "Subscription" or "Other"
    }
  ],
  "events": [
    {
      "title": "Event name (e.g., Interview with TechCorp)",
      "description": "Details from email",
      "startTime": "YYYY-MM-DDTHH:MM:SS" (in ISO format, estimate if time is generic),
      "endTime": "YYYY-MM-DDTHH:MM:SS" (usually 1 hour after start if not specified)
    }
  ]
}

Only return valid parseable JSON. Do not include markdown codeblocks or other formatting.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (apiError: any) {
      console.warn("Gemini API error in /api/gmail/analyze, triggering local fallback:", apiError.message);
      const fallbackResult = fallbackAnalyzeGmail(emails);
      res.json(fallbackResult);
    }
  } catch (error: any) {
    console.error("Gmail Analysis Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Helper for offline expense parsing
function fallbackParseExpense(text: string): any {
  const textLower = text.toLowerCase();
  let amount = 0;
  const amountMatch = textLower.match(/(?:₹|rs\.?|rupees?|\b)\s*([0-9]+(?:\.[0-9]{1,2})?)/i);
  if (amountMatch) {
    amount = parseFloat(amountMatch[1]);
  }

  let isPurchase = true;
  let category = "Others";
  let name = "Expense Entry";

  if (textLower.includes("electricity")) {
    category = "Electricity Bill";
    isPurchase = false;
    name = "Electricity Bill";
  } else if (textLower.includes("water bill") || textLower.includes("water utility")) {
    category = "Water Bill";
    isPurchase = false;
    name = "Water Bill";
  } else if (textLower.includes("gas bill") || textLower.includes("lpg") || textLower.includes("cylinder")) {
    category = "Gas Bill";
    isPurchase = false;
    name = "Gas Bill";
  } else if (textLower.includes("internet") || textLower.includes("wifi") || textLower.includes("broadband")) {
    category = "Internet Bill";
    isPurchase = false;
    name = "Internet Bill";
  } else if (textLower.includes("mobile recharge") || textLower.includes("mobile bill") || textLower.includes("phone recharge")) {
    category = "Mobile Recharge";
    isPurchase = false;
    name = "Mobile Recharge";
  } else if (textLower.includes("tv recharge") || textLower.includes("dth") || textLower.includes("tata play")) {
    category = "TV/DTH Recharge";
    isPurchase = false;
    name = "TV/DTH Recharge";
  } else if (textLower.includes("rent") || textLower.includes("house rent")) {
    category = "House Rent";
    isPurchase = false;
    name = "House Rent";
  } else if (textLower.includes("emi") || textLower.includes("loan")) {
    category = "EMI";
    isPurchase = false;
    name = "EMI Payment";
  } else if (textLower.includes("credit card") || textLower.includes("card payment")) {
    category = "Credit Card";
    isPurchase = false;
    name = "Credit Card Payment";
  } else if (textLower.includes("insurance") || textLower.includes("lic")) {
    category = "Insurance";
    isPurchase = false;
    name = "Insurance Premium";
  } else if (textLower.includes("food") || textLower.includes("grocery") || textLower.includes("groceries") || textLower.includes("eat") || textLower.includes("restaurant") || textLower.includes("dinner") || textLower.includes("lunch")) {
    category = "Food";
    name = "Groceries/Food";
  } else if (textLower.includes("shopping") || textLower.includes("clothes") || textLower.includes("amazon") || textLower.includes("flipkart")) {
    category = "Shopping";
    name = "Shopping Purchase";
  } else if (textLower.includes("transport") || textLower.includes("uber") || textLower.includes("cab") || textLower.includes("ola") || textLower.includes("auto") || textLower.includes("train") || textLower.includes("bus") || textLower.includes("petrol") || textLower.includes("fuel")) {
    category = "Transport";
    name = "Transport Spends";
  } else if (textLower.includes("medical") || textLower.includes("doctor") || textLower.includes("medicine") || textLower.includes("hospital")) {
    category = "Medical";
    name = "Medical Spends";
  } else if (textLower.includes("education") || textLower.includes("school") || textLower.includes("college") || textLower.includes("book") || textLower.includes("course")) {
    category = "Education";
    name = "Education Spends";
  } else if (textLower.includes("entertainment") || textLower.includes("movie") || textLower.includes("netflix") || textLower.includes("spotify") || textLower.includes("show")) {
    category = "Entertainment";
    name = "Entertainment Spends";
  } else if (textLower.includes("travel") || textLower.includes("hotel") || textLower.includes("trip") || textLower.includes("flight") || textLower.includes("vacation")) {
    category = "Travel";
    name = "Travel Spends";
  } else if (textLower.includes("bill")) {
    category = "Bills";
    name = "General Bill";
  } else {
    const nameMatch = text.match(/(?:spent|spent ₹\d+|spent rs\s*\d+|\bon\b|\bfor\b)\s*([a-zA-Z0-9\s]{3,20})/i);
    if (nameMatch) {
      name = nameMatch[1].trim();
    }
  }

  return {
    name,
    amount,
    category,
    isPurchase,
    dueDate: new Date().toISOString().split('T')[0]
  };
}

// API: Parse Natural Language Expense / Bill
app.post("/api/expenses/parse", async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || typeof text !== "string") {
      res.status(400).json({ error: "Text prompt is required" });
      return;
    }

    try {
      const ai = getAIClient();
      const prompt = `Analyze the following user text indicating a financial transaction (expense, purchase, or bill). 
Extract the name/description of the item, the amount (always convert to a clean number, if Rupees or other currency are implied, extract just the raw number), and assign the most appropriate category and type (isPurchase).

User input: "${text}"

Available Categories for Expenses (isPurchase: true):
- Food
- Shopping
- Transport
- Bills
- Medical
- Education
- Entertainment
- Travel
- Others

Available Categories for Bills (isPurchase: false):
- Electricity Bill
- Water Bill
- Gas Bill
- Internet Bill
- Mobile Recharge
- TV/DTH Recharge
- House Rent
- EMI
- Credit Card
- Insurance

Rule: If it represents a recurring utility, rent, EMI, or insurance bill, set isPurchase to false, and map it to one of the Bill categories. Otherwise, set isPurchase to true and map it to one of the Expense categories.

Return a strict JSON object with this exact structure:
{
  "name": "Item Name (clean and concise, e.g., 'Groceries', 'Netflix Recharge', 'Uber Ride')",
  "amount": 500,
  "category": "Matched category name",
  "isPurchase": true,
  "dueDate": "2026-06-29"
}

Only return valid parseable JSON. Do not include markdown codeblocks or other formatting.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const resultText = response.text || "{}";
      const cleanedText = resultText.replace(/```json/g, "").replace(/```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (apiError: any) {
      console.warn("Gemini API error in /api/expenses/parse, triggering local fallback:", apiError.message);
      const fallbackResult = fallbackParseExpense(text);
      res.json(fallbackResult);
    }
  } catch (error: any) {
    console.error("Expense Parsing Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// API: AI Planner (Module 5 & Module 4)
app.post("/api/goals/plan", async (req, res) => {
  try {
    const { title, description, targetDate } = req.body;
    if (!title) {
      res.status(400).json({ error: "Goal title is required" });
      return;
    }

    try {
      const ai = getAIClient();
      const prompt = `Break down the following goal into a sequence of actionable tasks with realistic deadlines and priorities leading up to the target date (${targetDate || "unscheduled"}).

Goal Title: ${title}
Goal Description: ${description || "No description provided"}
Target Date: ${targetDate || "No target date"}

Return a strict JSON object with this exact structure:
{
  "subtasks": ["Milestone 1", "Milestone 2", "Milestone 3"],
  "tasks": [
    {
      "title": "Actionable task name",
      "description": "Detailed explanation of what to do",
      "category": "personal" or "professional" or "academic",
      "priority": "low" or "medium" or "high",
      "dueDate": "YYYY-MM-DD",
      "estimatedTime": 90 (minutes)
    }
  ],
  "roadmap": "A summary explanation (markdown text) of the execution strategy, milestones, and tips for success."
}

Only return valid parseable JSON. Do not include markdown codeblocks or other formatting.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (apiError: any) {
      console.warn("Gemini API error in /api/goals/plan, triggering local fallback:", apiError.message);
      const fallbackResult = fallbackPlanGoal(title, description, targetDate);
      res.json(fallbackResult);
    }
  } catch (error: any) {
    console.error("Goal Planning Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// API: Deadline Rescue Agent (Module 4 & Module 6 & Module 9)
app.post("/api/deadlines/replan", async (req, res) => {
  try {
    const { tasks, upcomingDeadlines, habits } = req.body;

    try {
      const ai = getAIClient();
      const prompt = `You are the Deadline Rescue Agent. Analyze the user's active tasks, upcoming deadlines, and tracked habits. Identify any tasks or milestones that are at risk of missing deadlines, and suggest a prioritized rescue recovery plan.

Active Tasks:
${JSON.stringify(tasks, null, 2)}

Upcoming Deadlines & Bills:
${JSON.stringify(upcomingDeadlines, null, 2)}

Habits Tracking:
${JSON.stringify(habits, null, 2)}

Evaluate time conflicts, tight schedules, or high workload. Suggest optimal time-blocking focus sessions and proposed task due-dates/priority shifts.

Return a strict JSON object with this exact structure:
{
  "rescuePlan": "A clear, actionable diagnostic explanation of what is at risk of being missed, why, and a recommended strategy to complete high-priority work first (markdown text).",
  "reorganizedTasks": [
    {
      "taskId": "id of the task",
      "suggestedDueDate": "YYYY-MM-DD",
      "suggestedPriority": "low" or "medium" or "high",
      "reason": "Why this shift is suggested"
    }
  ],
  "suggestedFocusBlocks": [
    {
      "title": "Focus Session title (e.g., Deep Work: Course Project)",
      "startTime": "ISO timestamp for start",
      "endTime": "ISO timestamp for end"
    }
  ]
}

Only return valid parseable JSON. Do not include markdown codeblocks or other formatting.`;

      const response = await generateContentWithFallback(ai, {
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });

      const text = response.text || "{}";
      const cleanedText = text.replace(/```json/g, "").replace(/```/g, "").trim();
      res.json(JSON.parse(cleanedText));
    } catch (apiError: any) {
      console.warn("Gemini API error in /api/deadlines/replan, triggering local fallback:", apiError.message);
      const fallbackResult = fallbackRescueDeadlines(tasks, upcomingDeadlines, habits);
      res.json(fallbackResult);
    }
  } catch (error: any) {
    console.error("Deadline Rescue Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Serve Frontend App
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
