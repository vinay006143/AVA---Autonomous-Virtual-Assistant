import React, { useState, useEffect, useRef } from 'react';
import { 
  Mic, MicOff, Send, Brain, Sparkles, Volume2, VolumeX, 
  Trash2, Terminal, AlertCircle, Compass 
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { sendMessageToAVA, ChatMessage } from '../lib/geminiService';
import { TaskCategory, TaskPriority } from '../types';

interface VoiceAssistantPanelProps {
  userEmail: string;
  assistantName?: string;
  onAddTask: (
    title: string, 
    priority?: TaskPriority, 
    category?: TaskCategory, 
    dueDate?: string, 
    estimatedTime?: number
  ) => void;
  onAddScheduleBlock: (
    title: string,
    date: string,
    startTime: string,
    endTime: string,
    category?: TaskCategory,
    description?: string
  ) => void;
  onAddNotification: (title: string, message: string, type: 'task' | 'bill' | 'system' | 'rescue') => void;
}

export default function VoiceAssistantPanel({
  userEmail,
  assistantName = 'AVA',
  onAddTask,
  onAddScheduleBlock,
  onAddNotification
 }: VoiceAssistantPanelProps) {
   const [messages, setMessages] = useState<ChatMessage[]>(() => [
     {
       role: 'model',
       content: `Hello! I am ${assistantName}, your Autonomous Virtual Assistant. I'm connected to your tasks, habits, and financial manager. Ask me to formulate a plan, prioritize tasks, or help with routines.`
     }
   ]);

   // Reset or sync the greeting message when assistantName changes and it is the only message
   useEffect(() => {
     if (messages.length === 1 && messages[0].role === 'model') {
       setMessages([
         {
           role: 'model',
           content: `Hello! I am ${assistantName}, your Autonomous Virtual Assistant. I'm connected to your tasks, habits, and financial manager. Ask me to formulate a plan, prioritize tasks, or help with routines.`
         }
       ]);
     }
   }, [assistantName]);
   const [inputText, setInputText] = useState('');
   const [isLoading, setIsLoading] = useState(false);

   // Voice Speech settings
   const [isSpeaking, setIsSpeaking] = useState(false);
   const [speechEnabled, setSpeechEnabled] = useState(() => {
     const saved = localStorage.getItem('ava_is_voice_responses_enabled');
     return saved !== null ? saved === 'true' : true;
   });
   const [isListening, setIsListening] = useState(false);

   const messagesEndRef = useRef<HTMLDivElement | null>(null);
   const messagesRef = useRef<ChatMessage[]>([]);

   useEffect(() => {
     messagesRef.current = messages;
     messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
   }, [messages, isLoading]);

   // Handle Text-To-Speech
   const speakResponse = (text: string) => {
     if (!speechEnabled) return;
     try {
       window.speechSynthesis.cancel(); // cancel current speech
       const cleanedText = text.replace(/[*#`_\-]/g, ''); // strip markdown
       const utterance = new SpeechSynthesisUtterance(cleanedText.slice(0, 300)); // speak first 300 chars
       utterance.onstart = () => setIsSpeaking(true);
       utterance.onend = () => setIsSpeaking(false);
       utterance.onerror = () => setIsSpeaking(false);
       window.speechSynthesis.speak(utterance);
     } catch (e) {
       console.error("Speech Synthesis failed:", e);
     }
   };

   // Web Speech API Integration
   const recognitionRef = useRef<any>(null);
   const [isSupported, setIsSupported] = useState(false);

   // Unified message sending
   const sendMessage = async (textToSend: string) => {
     const trimmed = textToSend.trim();
     if (!trimmed || isLoading) return;

     const userMsg: ChatMessage = { role: 'user', content: trimmed };
     const updatedMessages = [...messagesRef.current, userMsg];
     setMessages(updatedMessages);
     setInputText('');
     setIsLoading(true);

     try {
       // Send chat context to Gemini server endpoint
       const responseText = await sendMessageToAVA(updatedMessages, assistantName);
       
       let cleanedResponseText = responseText;

       // 1. Parse [CREATE_TASK: title | priority | category | dueDate | estimatedTime]
       const taskRegex = /\[CREATE_TASK:\s*([^\]]+)\]/g;
       let taskMatch;
       while ((taskMatch = taskRegex.exec(responseText)) !== null) {
         const parts = taskMatch[1].split('|').map(s => s.trim());
         if (parts.length > 0 && parts[0]) {
           const title = parts[0];
           const priority = (parts[1] || 'medium') as any;
           const category = (parts[2] || 'personal') as any;
           const dueDate = parts[3] || undefined;
           const estimatedTime = parts[4] ? parseInt(parts[4], 10) : undefined;
           
           onAddTask(title, priority, category, dueDate, estimatedTime);
         }
       }
       cleanedResponseText = cleanedResponseText.replace(taskRegex, '');

       // 2. Parse [SCHEDULE_EVENT: title | date | startTime | endTime | category | description]
       const eventRegex = /\[SCHEDULE_EVENT:\s*([^\]]+)\]/g;
       let eventMatch;
       while ((eventMatch = eventRegex.exec(responseText)) !== null) {
         const parts = eventMatch[1].split('|').map(s => s.trim());
         if (parts.length > 0 && parts[0]) {
           const title = parts[0];
           const date = parts[1] || undefined;
           const startTime = parts[2] || undefined;
           const endTime = parts[3] || undefined;
           const category = (parts[4] || 'personal') as any;
           const description = parts[5] || undefined;
           
           onAddScheduleBlock(title, date || '', startTime || '', endTime || '', category, description);
         }
       }
       cleanedResponseText = cleanedResponseText.replace(eventRegex, '');

       // Clean multiple spaces and trim
       cleanedResponseText = cleanedResponseText.trim();

       const assistantMsg: ChatMessage = { role: 'model', content: cleanedResponseText || "I have processed your command." };
       setMessages((prev) => [...prev, assistantMsg]);

       speakResponse(cleanedResponseText || "I have processed your command.");
     } catch (error) {
       console.error(error);
     } finally {
       setIsLoading(false);
     }
   };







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
           setInputText(transcript);
           onAddNotification("Voice Detected 🎙️", `Transcribed: "${transcript}"`, 'system');
           // Directly trigger sendMessage with the transcription
           sendMessage(transcript);
         }
       };

       rec.onerror = (event: any) => {
         console.warn("Speech recognition error or permission denied:", event.error);
         setIsListening(false);
         onAddNotification("Mic Access Fallback 🎙️", "Using simulated voice inputs due to iFrame/permission constraints.", 'system');
         runCommandSimulation();
       };

       rec.onend = () => {
         setIsListening(false);
       };

       recognitionRef.current = rec;
     }
   }, []);

   const runCommandSimulation = () => {
     setIsListening(true);
     const voiceCommands = [
       "Schedule a team meeting for tomorrow at 2pm",
       "Create a task for the quarterly audit",
       "Schedule gym workout tomorrow at 18:00",
       "Create high priority task: Finish quarterly financial report with estimate 90 minutes",
       "Schedule a deep work coding session tomorrow from 10:00 to 12:00",
       "Help me plan my exam preparation next week"
     ];
     const chosenCommand = voiceCommands[Math.floor(Math.random() * voiceCommands.length)];

     setTimeout(() => {
       setIsListening(false);
       setInputText(chosenCommand);
       onAddNotification("Voice Simulated 🎙️", `Command processed: "${chosenCommand}"`, 'system');
       sendMessage(chosenCommand);
     }, 2200);
   };

   const handleToggleListening = () => {
     if (isListening) {
       if (recognitionRef.current) {
         try {
           recognitionRef.current.stop();
         } catch (e) {
           console.warn(e);
         }
       }
       setIsListening(false);
       return;
     }

     if (isSupported && recognitionRef.current) {
       try {
         recognitionRef.current.start();
       } catch (e) {
         console.error("Failed to start speech recognition:", e);
         runCommandSimulation();
       }
     } else {
       runCommandSimulation();
     }
   };

   const handleSendMessage = async (e?: React.FormEvent) => {
     if (e) e.preventDefault();
     if (!inputText.trim() || isLoading) return;
     sendMessage(inputText);
   };





  const handleClearChat = () => {
    setMessages([
      {
        role: 'model',
        content: "Console logs cleared. How can I assist you with your productivity roadmap today?"
      }
    ]);
    window.speechSynthesis.cancel();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[550px]">
      {/* 1. Chat Logs Console */}
      <div className="lg:col-span-2 p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between h-full overflow-hidden">
        <div className="flex justify-between items-center pb-3 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Terminal className="w-4 h-4" />
            </span>
            <h4 className="font-display font-semibold text-sm text-slate-800">{assistantName} Agentic Intelligence</h4>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setSpeechEnabled(!speechEnabled)}
              className={`p-1.5 rounded-lg transition ${speechEnabled ? 'text-indigo-600 bg-indigo-50' : 'text-slate-400 hover:bg-slate-100'}`}
              title={speechEnabled ? "Voice Output Active" : "Voice Output Muted"}
            >
              {speechEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={handleClearChat}
              className="p-1.5 text-slate-400 hover:text-rose-500 rounded-lg hover:bg-slate-50 transition"
              title="Clear Session"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Message container */}
        <div className="flex-1 overflow-y-auto my-4 space-y-4 pr-1">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            return (
              <div 
                key={idx} 
                className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`p-3.5 rounded-2xl max-w-[85%] text-xs leading-relaxed font-sans ${
                  isUser 
                    ? 'bg-indigo-600 text-white rounded-br-none' 
                    : 'bg-slate-100 text-slate-800 rounded-bl-none border border-slate-100/50'
                }`}>
                  {!isUser && (
                    <span className="text-[9px] uppercase font-mono font-bold tracking-wider text-indigo-600 block mb-1">
                      {assistantName} Assistant
                    </span>
                  )}
                  <p className="whitespace-pre-line">{msg.content}</p>
                </div>
              </div>
            );
          })}

          {isLoading && (
            <div className="flex justify-start">
              <div className="p-3.5 bg-slate-100 text-slate-500 rounded-2xl rounded-bl-none border border-slate-100/50 max-w-[85%] text-xs flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" />
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.2s]" />
                <span className="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce [animation-delay:0.4s]" />
                <span className="font-mono text-[10px]">Processing Roadmap...</span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Preset quick command chips */}
        <div className="mb-3 pt-3 border-t border-slate-100">
          <p className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mb-2 flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5 text-indigo-500" /> Quick-execute vocal command presets:
          </p>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: "🗓️ Schedule team meeting for tomorrow at 2pm", text: "Schedule a team meeting for tomorrow at 2pm" },
              { label: "📋 Create a task for the quarterly audit", text: "Create a task for the quarterly audit" },
              { label: "🗓️ Schedule Coding block", text: "Schedule deep work coding session tomorrow from 10:00 to 12:00" },
              { label: "📋 Create high-priority task", text: "Create high priority task: Finish quarterly financial report with estimate 90 minutes" }
            ].map((p, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setInputText(p.text);
                  onAddNotification("Command pre-filled", `Loaded command: "${p.text}". Click Send or press enter to run.`, 'system');
                }}
                className="px-2.5 py-1.5 bg-slate-50 border border-slate-200 text-[11px] font-medium rounded-lg text-slate-600 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-600 cursor-pointer transition text-left"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action input bar */}
        <form id="ava-vocal-form" onSubmit={handleSendMessage} className="flex gap-2 items-center">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Type command... (e.g., Schedule 'Gym' tomorrow)"
            className="flex-1 text-sm px-3 py-2.5 bg-white border border-slate-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 rounded-xl"
          />
          <button
            type="submit"
            disabled={isLoading || !inputText.trim()}
            className="p-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-xl active:scale-95 transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* 2. Interactive Voice Waveform Controls */}
      <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm flex flex-col justify-between items-center h-full">
        <div className="text-center w-full">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-1">{assistantName} VOCAL INTERACTOR</span>
          <h4 className="font-display font-semibold text-slate-800 text-sm">Natural Audio Command</h4>
        </div>

        {/* Waveform Visualization */}
        <div className="h-28 flex items-center justify-center gap-1.5 w-full">
          {isSpeaking || isListening ? (
            Array.from({ length: 9 }).map((_, i) => (
              <span 
                key={i} 
                className={`w-1.5 bg-indigo-500 rounded-full sound-bar sound-bar-${(i % 5) + 1}`}
                style={{ height: `${Math.random() * 60 + 20}px` }}
              />
            ))
          ) : (
            <div className="flex gap-1.5 items-center">
              <span className="w-1.5 h-2 bg-slate-300 rounded-full" />
              <span className="w-1.5 h-2 bg-slate-300 rounded-full" />
              <span className="w-1.5 h-2 bg-slate-400 rounded-full" />
              <span className="w-1.5 h-2 bg-slate-300 rounded-full" />
              <span className="w-1.5 h-2 bg-slate-300 rounded-full" />
            </div>
          )}
        </div>

        {/* Trigger Button */}
        <div className="text-center space-y-4 w-full">
          <button
            onClick={handleToggleListening}
            className={`p-5 rounded-full text-white shadow-md active:scale-95 transition-all inline-flex ${
              isListening 
                ? 'bg-rose-500 hover:bg-rose-600 animate-pulse' 
                : 'bg-indigo-600 hover:bg-indigo-700'
            }`}
          >
            {isListening ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
          </button>

          <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-500">
            {isListening ? (
              <span className="font-mono text-rose-500">Listening... Simulated Audio Input Feed</span>
            ) : isSpeaking ? (
              <span className="font-mono text-indigo-600">{assistantName} Speaking Responses Aloud</span>
            ) : (
              <span>Click mic to trigger simulated voice inputs & commands!</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
