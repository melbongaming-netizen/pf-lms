'use client';

import { useState, useRef, useEffect } from 'react';
import axios from 'axios';
import ChatMessage from './ChatMessage';
import ChatInput from './ChatInput';
import ProgressIndicator from './ProgressIndicator';
import { ChatSession, Message } from '@/app/page';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3005';

interface ChatInterfaceProps {
  session: ChatSession | null;
  onCreateSession: () => void;
  onUpdateMessages: (messages: Message[]) => void;
}

export default function ChatInterface({ session, onCreateSession, onUpdateMessages }: ChatInterfaceProps) {
  const [loading, setLoading] = useState(false);
  const [progress, setProgress] = useState<string>('');
  const [activeCourseName, setActiveCourseName] = useState<string | null>(null);
  const [activeCourseId, setActiveCourseId] = useState<number | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const messages = session?.messages || [];

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  // Detect active course from previous messages
  useEffect(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].courseData?.title) {
        setActiveCourseName(messages[i].courseData.title);
        setActiveCourseId(messages[i].courseData.courseId);
        break;
      }
    }
  }, [messages]);

  const handleSendMessage = async (message: string) => {
    // If no session, create one first
    if (!session) {
      onCreateSession();
      await new Promise(r => setTimeout(r, 50));
    }

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: message,
      timestamp: new Date(),
    };

    const newMessages = [...messages, userMessage];
    onUpdateMessages(newMessages);
    setLoading(true);

    // Detect if this is a management action (faster) or creation (slower)
    const isLikelyCreate = /\b(create|build|generate|make)\b.*\b(course|curriculum)\b/i.test(message);
    
    if (isLikelyCreate) {
      setProgress('Analyzing your request with GPT-4o...');
    } else {
      setProgress('Processing your request...');
    }

    try {
      let progressInterval: NodeJS.Timeout | undefined;
      
      if (isLikelyCreate) {
        const progressSteps = [
          'Designing course structure (3 levels, 6 modules)...',
          'Generating 500+ word lesson content...',
          'Creating AI images with DALL·E (1/13)...',
          'Creating AI images with DALL·E (5/13)...',
          'Creating AI images with DALL·E (9/13)...',
          'Creating AI images with DALL·E (13/13)...',
          'Uploading to Pupilfirst LMS...',
          'Finalizing course...',
        ];
        let stepIndex = 0;
        progressInterval = setInterval(() => {
          if (stepIndex < progressSteps.length) {
            setProgress(progressSteps[stepIndex]);
            stepIndex++;
          }
        }, 15000);
      }

      // Use the smart /chat endpoint that handles both create and manage
      const response = await axios.post(
        `${API_URL}/api/courses/chat`,
        {
          prompt: message,
          context: {
            courseName: activeCourseName,
            courseId: activeCourseId,
          },
          history: messages.slice(-6).map((m: Message) => ({ role: m.role, content: m.content })),
        },
        {
          headers: { 'Content-Type': 'application/json' },
          timeout: 300000,
        }
      );

      if (progressInterval) clearInterval(progressInterval);

      const responseData = response.data;
      
      // Build the AI message based on response type
      const aiMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: responseData.message,
        timestamp: new Date(),
      };

      // If it was a course creation, attach course data
      if (responseData.type === 'create' && responseData.data) {
        aiMessage.courseData = responseData.data;
        setActiveCourseName(responseData.data.title);
        setActiveCourseId(responseData.data.courseId);
      }

      // If it was a management action, attach management result
      if (responseData.type === 'manage' && responseData.data) {
        aiMessage.managementData = {
          action: responseData.data.action,
          courseName: responseData.data.courseName,
          result: responseData.data.result,
        };
      }

      onUpdateMessages([...newMessages, aiMessage]);
    } catch (error: any) {
      console.error('Error:', error);
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `Error: ${
          error.response?.data?.error || error.message || 'Failed to process request'
        }. Please try again.`,
        timestamp: new Date(),
      };
      onUpdateMessages([...newMessages, errorMessage]);
    } finally {
      setLoading(false);
      setProgress('');
    }
  };

  // Empty state — no session selected
  if (!session) {
    return (
      <main className="flex-1 flex flex-col items-center justify-center bg-dark-primary p-6">
        <div className="max-w-lg text-center animate-fade-in">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-accent-indigo to-accent-violet flex items-center justify-center mx-auto mb-6 shadow-xl shadow-accent-indigo/20">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
              <path d="M6 12v5c3 3 9 3 12 0v-5" />
            </svg>
          </div>

          <h2 className="text-2xl font-bold text-white mb-2">
            AI Course Creator
          </h2>
          <p className="text-gray-500 text-sm mb-8 leading-relaxed max-w-sm mx-auto">
            Create courses or manage existing ones. After creating, you can continue chatting
            to add calendar events, update lessons, enroll students, and more.
          </p>

          {/* Example prompts */}
          <div className="space-y-2 mb-8">
            {[
              'Create a course on Python Programming',
              'Add a calendar event to the Cybersecurity Basics course for next Monday',
              'Enroll a student in the Data Science course',
            ].map((prompt, i) => (
              <button
                key={i}
                onClick={() => {
                  onCreateSession();
                  setTimeout(() => handleSendMessage(prompt), 100);
                }}
                className="w-full text-left px-4 py-3 rounded-xl border border-white/5 bg-white/[0.02] text-sm text-gray-400
                  hover:border-accent-indigo/30 hover:bg-accent-indigo/5 hover:text-gray-300 transition-all group"
              >
                <span className="text-accent-indigo/60 mr-2 group-hover:text-accent-indigo">→</span>
                {prompt}
              </button>
            ))}
          </div>

          <button
            onClick={onCreateSession}
            className="px-5 py-2.5 rounded-xl text-sm font-medium transition-all
              bg-gradient-to-r from-accent-indigo to-accent-violet text-white
              hover:shadow-lg hover:shadow-accent-indigo/25 hover:brightness-110"
          >
            Start a new conversation
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="flex-1 flex flex-col overflow-hidden bg-dark-primary">
      {/* Active course indicator */}
      {activeCourseName && (
        <div className="flex-shrink-0 px-4 py-2 border-b border-subtle bg-accent-indigo/5">
          <div className="max-w-3xl mx-auto flex items-center gap-2 text-xs">
            <span className="text-gray-500">Active course:</span>
            <span className="text-accent-indigo font-medium">{activeCourseName}</span>
            <span className="text-gray-700">— you can manage it by chatting</span>
          </div>
        </div>
      )}

      {/* Chat Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="max-w-3xl mx-auto space-y-5">
          {messages.length === 0 && !loading && (
            <div className="flex flex-col items-center justify-center py-20 text-center animate-fade-in">
              <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center mb-4">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="text-gray-600">
                  <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
                  <path d="M6 12v5c3 3 9 3 12 0v-5" />
                </svg>
              </div>
              <p className="text-sm text-gray-500">Describe the course you want to create</p>
              <p className="text-xs text-gray-600 mt-1">Or manage an existing course with follow-up messages</p>
            </div>
          )}

          {messages.map((msg) => (
            <ChatMessage key={msg.id} message={msg} />
          ))}
          {loading && <ProgressIndicator progress={progress} />}
          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Chat Input */}
      <div className="flex-shrink-0 border-t border-subtle bg-dark-secondary/50">
        <div className="max-w-3xl mx-auto px-4 py-3">
          <ChatInput onSend={handleSendMessage} disabled={loading} />
        </div>
      </div>
    </main>
  );
}
