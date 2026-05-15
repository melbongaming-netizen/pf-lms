'use client';

import ChatInterface from '@/components/ChatInterface';
import Header from '@/components/Header';
import Sidebar from '@/components/Sidebar';
import { useState, useCallback, useEffect } from 'react';

export interface ChatSession {
  id: string;
  title: string;
  createdAt: Date;
  messages: Message[];
}

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  courseData?: any;
  managementData?: {
    action: string;
    courseName: string;
    result: any;
  };
  timestamp: Date;
}

export default function Home() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mounted, setMounted] = useState(false);

  // Load from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pupilfirst_chat_sessions');
      if (saved) {
        const parsed = JSON.parse(saved);
        const parsedSessions = parsed.map((s: any) => ({
          ...s,
          createdAt: new Date(s.createdAt),
          messages: s.messages.map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp)
          }))
        }));
        setSessions(parsedSessions);
        
        const savedActiveId = localStorage.getItem('pupilfirst_active_session');
        if (savedActiveId && parsedSessions.some((s: any) => s.id === savedActiveId)) {
          setActiveSessionId(savedActiveId);
        } else if (parsedSessions.length > 0) {
          setActiveSessionId(parsedSessions[0].id);
        }
      }
    } catch (e) {
      console.error('Failed to load sessions', e);
    }
    setMounted(true);
  }, []);

  // Save to localStorage when sessions change
  useEffect(() => {
    if (mounted) {
      localStorage.setItem('pupilfirst_chat_sessions', JSON.stringify(sessions));
    }
  }, [sessions, mounted]);

  // Save active session to localStorage
  useEffect(() => {
    if (mounted && activeSessionId) {
      localStorage.setItem('pupilfirst_active_session', activeSessionId);
    } else if (mounted && !activeSessionId) {
      localStorage.removeItem('pupilfirst_active_session');
    }
  }, [activeSessionId, mounted]);

  const activeSession = sessions.find(s => s.id === activeSessionId) || null;

  const createNewSession = useCallback(() => {
    const newSession: ChatSession = {
      id: Date.now().toString(),
      title: 'New Chat',
      createdAt: new Date(),
      messages: [],
    };
    setSessions(prev => [newSession, ...prev]);
    setActiveSessionId(newSession.id);
  }, []);

  const updateSessionMessages = useCallback((sessionId: string, messages: Message[]) => {
    setSessions(prev => prev.map(s => {
      if (s.id === sessionId) {
        const title = messages.find(m => m.role === 'user')?.content.slice(0, 50) || 'New Chat';
        return { ...s, messages, title };
      }
      return s;
    }));
  }, []);

  const deleteSession = useCallback((sessionId: string) => {
    setSessions(prev => prev.filter(s => s.id !== sessionId));
    if (activeSessionId === sessionId) {
      setActiveSessionId(null);
    }
  }, [activeSessionId]);

  if (!mounted) return null;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-dark-primary">
      <Header
        onToggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        sidebarOpen={sidebarOpen}
      />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar
          sessions={sessions}
          activeSessionId={activeSessionId}
          onSelectSession={setActiveSessionId}
          onNewSession={createNewSession}
          onDeleteSession={deleteSession}
          isOpen={sidebarOpen}
        />
        <ChatInterface
          session={activeSession}
          onCreateSession={createNewSession}
          onUpdateMessages={(messages) => {
            if (activeSessionId) {
              updateSessionMessages(activeSessionId, messages);
            }
          }}
        />
      </div>
    </div>
  );
}
