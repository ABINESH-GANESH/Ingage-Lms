import React, { createContext, useContext, useState, useCallback, useMemo, ReactNode } from 'react';
import { AiLessonContext } from '../api/aiApi';

interface AiAssistantContextType {
  context: AiLessonContext;
  setContext: (ctx: AiLessonContext | ((prev: AiLessonContext) => AiLessonContext)) => void;
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  toggleOpen: () => void;
  openWithPrompt: (prompt: string) => void;
  pendingPrompt: string | null;
  clearPendingPrompt: () => void;
}

const defaultContext: AiLessonContext = {
  courseTitle: 'InGage LMS Platform',
  moduleTitle: 'Platform Navigation & Learning',
};

const AiAssistantContext = createContext<AiAssistantContextType | undefined>(undefined);

export function AiAssistantProvider({ children }: { children: ReactNode }) {
  const [context, setContext] = useState<AiLessonContext>(defaultContext);
  const [isOpen, setIsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const toggleOpen = useCallback(() => setIsOpen((prev) => !prev), []);
  const openWithPrompt = useCallback((prompt: string) => {
    setPendingPrompt(prompt);
    setIsOpen(true);
  }, []);
  const clearPendingPrompt = useCallback(() => setPendingPrompt(null), []);

  const value = useMemo<AiAssistantContextType>(
    () => ({
      context,
      setContext,
      isOpen,
      setIsOpen,
      toggleOpen,
      openWithPrompt,
      pendingPrompt,
      clearPendingPrompt,
    }),
    [context, isOpen, toggleOpen, openWithPrompt, pendingPrompt, clearPendingPrompt]
  );

  return (
    <AiAssistantContext.Provider value={value}>
      {children}
    </AiAssistantContext.Provider>
  );
}

export function useAiAssistant() {
  const ctx = useContext(AiAssistantContext);
  if (!ctx) {
    return {
      context: defaultContext,
      setContext: () => {},
      isOpen: false,
      setIsOpen: () => {},
      toggleOpen: () => {},
      openWithPrompt: () => {},
      pendingPrompt: null,
      clearPendingPrompt: () => {},
    };
  }
  return ctx;
}
