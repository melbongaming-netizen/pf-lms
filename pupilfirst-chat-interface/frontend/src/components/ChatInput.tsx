'use client';

import { useState, KeyboardEvent, useRef, useEffect } from 'react';

interface ChatInputProps {
  onSend: (message: string) => void;
  disabled: boolean;
}

export default function ChatInput({ onSend, disabled }: ChatInputProps) {
  const [input, setInput] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = Math.min(textareaRef.current.scrollHeight, 150) + 'px';
    }
  }, [input]);

  const handleSubmit = () => {
    if (input.trim() && !disabled) {
      onSend(input.trim());
      setInput('');
      // Reset height
      if (textareaRef.current) {
        textareaRef.current.style.height = 'auto';
      }
    }
  };

  const handleKeyPress = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  return (
    <div className="relative flex items-end gap-2">
      {/* Textarea wrapper */}
      <div className="flex-1 relative">
        <textarea
          ref={textareaRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyPress}
          placeholder="Describe the course you want to create..."
          disabled={disabled}
          rows={1}
          className="w-full px-4 py-3 pr-12 rounded-xl text-sm resize-none transition-all
            bg-dark-tertiary border border-subtle text-white placeholder-gray-600
            focus:outline-none focus:border-accent-indigo/40 focus:shadow-lg focus:shadow-accent-indigo/5
            disabled:opacity-40 disabled:cursor-not-allowed"
          style={{ minHeight: '44px', maxHeight: '150px' }}
        />
        {/* Character count - subtle */}
        {input.length > 0 && (
          <span className="absolute bottom-1.5 right-3 text-[10px] text-gray-700">
            {input.length}
          </span>
        )}
      </div>

      {/* Send button — perfectly aligned */}
      <button
        onClick={handleSubmit}
        disabled={disabled || !input.trim()}
        className="flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center transition-all
          disabled:opacity-30 disabled:cursor-not-allowed
          bg-gradient-to-r from-accent-indigo to-accent-violet text-white
          hover:shadow-lg hover:shadow-accent-indigo/25 hover:brightness-110
          active:scale-95"
        aria-label="Send message"
      >
        {disabled ? (
          <div className="flex gap-1">
            <span className="loading-dot w-1 h-1 bg-white rounded-full"></span>
            <span className="loading-dot w-1 h-1 bg-white rounded-full"></span>
            <span className="loading-dot w-1 h-1 bg-white rounded-full"></span>
          </div>
        ) : (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <line x1="22" y1="2" x2="11" y2="13" />
            <polygon points="22 2 15 22 11 13 2 9 22 2" />
          </svg>
        )}
      </button>
    </div>
  );
}
