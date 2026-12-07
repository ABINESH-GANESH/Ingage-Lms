import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Sparkles,
  X,
  Send,
  User,
  Copy,
  Check,
  RotateCcw,
  Square,
  ChevronDown,
  Mic,
  MicOff,
  Menu,
  HelpCircle,
  MessageCircle,
  Code2,
  FileText,
  Activity,
  Image as ImageIcon,
} from 'lucide-react';
import {
  AiChatMessage,
  AiLessonContext,
  streamAiChat,
} from '../api/aiApi';
import { useAiAssistant } from '../context/AiAssistantContext';

interface AiAssistantWidgetProps {
  context?: AiLessonContext;
  onShowToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
  isOpenByDefault?: boolean;
}

export function AiAssistantWidget({
  context: propContext,
  onShowToast,
  isOpenByDefault = false,
}: AiAssistantWidgetProps) {
  const sharedAi = useAiAssistant();

  // Combine shared context with prop context
  const effectiveContext = propContext || sharedAi.context;
  const isOpen = sharedAi.isOpen;
  const setIsOpen = sharedAi.setIsOpen;

  const [inputMessage, setInputMessage] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedCodeIdx, setCopiedCodeIdx] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [showModelDetails, setShowModelDetails] = useState(false);
  const [attachedImage, setAttachedImage] = useState<string | null>(null);

  // Messages start empty to display the exact Hero Screen from the reference design
  const [messages, setMessages] = useState<AiChatMessage[]>([]);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<any>(null);

  // Handle auto-executing pending prompts from other pages
  useEffect(() => {
    if (sharedAi.pendingPrompt) {
      handleSendMessage(sharedAi.pendingPrompt);
      sharedAi.clearPendingPrompt();
    }
  }, [sharedAi.pendingPrompt]);

  // Auto-scroll on new messages or streaming chunks
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen && messages.length > 0) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Adjust textarea height dynamically
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 100)}px`;
    }
  }, [inputMessage]);

  // Image File Handler (Supports file upload, paste, or drag & drop)
  const handleImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      if (onShowToast) onShowToast('Please select an image or screenshot file (PNG, JPG, WebP).', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      if (onShowToast) onShowToast('Image size should be less than 10MB.', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setAttachedImage(reader.result as string);
      if (onShowToast) onShowToast('Screenshot attached! Ask your question.', 'success');
      // Focus textarea so student can type their question immediately
      textareaRef.current?.focus();
    };
    reader.readAsDataURL(file);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleImageFile(file);
    }
    // Reset file input value so selecting the same file again still fires change
    e.target.value = '';
  };

  // Clipboard paste detection (Ctrl+V of screenshot)
  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            handleImageFile(file);
            break;
          }
        }
      }
    }
  };

  // Speech Recognition (Web Speech API)
  const toggleSpeechRecognition = () => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      if (onShowToast) onShowToast('Voice recognition not supported in this browser.', 'info');
      return;
    }

    if (isListening) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US';
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
        if (onShowToast) onShowToast('Listening... Speak your question.', 'info');
      };

      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        if (transcript) {
          setInputMessage((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
    }
  };

  // Copy code helper
  const handleCopyCode = (codeText: string, id: string) => {
    navigator.clipboard.writeText(codeText);
    setCopiedCodeIdx(id);
    if (onShowToast) onShowToast('Code copied to clipboard!', 'success');
    setTimeout(() => setCopiedCodeIdx(null), 2000);
  };

  // Send message handler with streaming
  const handleSendMessage = async (textToSend?: string) => {
    const prompt = (textToSend || inputMessage).trim();
    const currentAttachedImage = attachedImage;

    // Must have either a prompt or an attached image
    if ((!prompt && !currentAttachedImage) || isGenerating) return;

    setInputMessage('');
    setAttachedImage(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }

    const userMessage: AiChatMessage = {
      role: 'user',
      content: prompt || (currentAttachedImage ? 'Please analyze this screenshot and help me solve my doubt.' : ''),
      image: currentAttachedImage || undefined,
    };
    const updatedMessages = [...messages, userMessage];

    // Placeholder for assistant streaming reply
    const assistantIndex = updatedMessages.length;
    const initialAssistantMessage: AiChatMessage = {
      role: 'assistant',
      content: '',
    };

    setMessages([...updatedMessages, initialAssistantMessage]);
    setIsGenerating(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await streamAiChat({
        messages: updatedMessages,
        context: effectiveContext,
        signal: controller.signal,
        onChunk: (chunk) => {
          setMessages((prev) => {
            const next = [...prev];
            if (next[assistantIndex]) {
              next[assistantIndex] = {
                ...next[assistantIndex],
                content: next[assistantIndex].content + chunk,
              };
            }
            return next;
          });
        },
        onDone: (fullText) => {
          setIsGenerating(false);
          abortControllerRef.current = null;
          if (!fullText) {
            setMessages((prev) => {
              const next = [...prev];
              if (next[assistantIndex] && !next[assistantIndex].content) {
                next[assistantIndex] = {
                  ...next[assistantIndex],
                  content: '⚠️ Could not generate an answer for this image. Please ensure the image is clear and try asking again.',
                };
              }
              return next;
            });
          }
        },
        onError: (err) => {
          setIsGenerating(false);
          abortControllerRef.current = null;
          setMessages((prev) => {
            const next = [...prev];
            if (next[assistantIndex]) {
              next[assistantIndex] = {
                ...next[assistantIndex],
                content:
                  next[assistantIndex].content ||
                  `⚠️ *Could not generate response: ${err.message}*`,
              };
            }
            return next;
          });
        },
      });
    } catch {
      setIsGenerating(false);
      abortControllerRef.current = null;
    }
  };

  // Stop active generation
  const handleStopGenerating = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
  };

  // Reset conversation back to Hero Screen
  const handleResetChat = () => {
    if (isGenerating) handleStopGenerating();
    setMessages([]);
    setInputMessage('');
    setAttachedImage(null);
  };

  // Suggested Prompts matching the screenshot layout
  const suggestedPrompts = useMemo(() => {
    const isLesson = Boolean(
      effectiveContext?.moduleTitle &&
      effectiveContext.moduleTitle !== 'Landing Page & Explore' &&
      effectiveContext.moduleTitle !== 'Platform Navigation & Learning'
    );

    if (isLesson) {
      return [
        {
          label: 'Upload screenshot to clarify doubts',
          action: () => fileInputRef.current?.click(),
          icon: ImageIcon,
        },
        {
          label: 'Summarize this lesson',
          prompt: `Give me a clear, bulleted executive summary of this lesson ("${effectiveContext?.moduleTitle}"), highlighting core takeaways and tips.`,
          icon: Activity,
        },
        {
          label: 'How can I master this topic?',
          prompt: `How can I master "${effectiveContext?.moduleTitle}" effectively? Share practical steps and real-world examples.`,
          icon: HelpCircle,
        },
        {
          label: 'Quiz me on key concepts',
          prompt: `Quiz me with 2 quick conceptual questions on "${effectiveContext?.moduleTitle}" to test my understanding.`,
          icon: MessageCircle,
        },
      ];
    }

    return [
      {
        label: 'Upload screenshot to clarify doubts',
        action: () => fileInputRef.current?.click(),
        icon: ImageIcon,
      },
      {
        label: 'Explore all courses & curriculum',
        prompt: 'What courses, topics, and full-stack projects can I explore on InGage?',
        icon: Activity,
      },
      {
        label: 'How to learn with InGage?',
        prompt: 'How does InGage help students learn topics through interactive modules, internships, and certifications?',
        icon: HelpCircle,
      },
      {
        label: 'Where are my certificates & jobs?',
        prompt: 'Where can I view my earned certificates, active projects, and hiring opportunities on InGage?',
        icon: MessageCircle,
      },
    ];
  }, [effectiveContext]);

  // Clean Markdown & Code renderer with smart UX styling
  const renderMessageContent = (rawContent: string, messageIdx: number, isUser: boolean = false) => {
    if (!rawContent) return null;

    // Split code blocks
    const parts = rawContent.split(/(```[\s\S]*?```)/g);

    return parts.map((part, pIdx) => {
      if (part.startsWith('```') && part.endsWith('```')) {
        const lines = part.slice(3, -3).split('\n');
        const lang = lines[0].trim() || 'code';
        const codeText = lines.slice(1).join('\n');
        const blockId = `${messageIdx}-${pIdx}`;
        const isCopied = copiedCodeIdx === blockId;

        return (
          <div
            key={pIdx}
            className="my-2 rounded-xl overflow-hidden border border-slate-800 bg-slate-950 shadow-md text-[11px]"
          >
            <div className="flex items-center justify-between px-2.5 py-1 bg-slate-900 border-b border-slate-800 text-[10px] font-mono text-slate-400">
              <span className="uppercase tracking-wider font-semibold text-cyan-400">
                {lang}
              </span>
              <button
                type="button"
                onClick={() => handleCopyCode(codeText, blockId)}
                className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check className="w-3 h-3 text-cyan-400" />
                    <span className="text-cyan-400 font-bold">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy</span>
                  </>
                )}
              </button>
            </div>
            <pre className="p-2.5 font-mono text-slate-200 overflow-x-auto leading-relaxed select-text text-[10.5px]">
              <code>{codeText}</code>
            </pre>
          </div>
        );
      }

      return (
        <div key={pIdx} className="space-y-1">
          {renderFormattedText(part, isUser)}
        </div>
      );
    });
  };

  const renderFormattedText = (text: string, isUser: boolean = false) => {
    const lines = text.split('\n');

    return lines.map((line, lIdx) => {
      if (!line.trim()) {
        return <div key={lIdx} className="h-1" />;
      }

      const isBullet = line.trim().startsWith('•') || line.trim().startsWith('- ') || line.trim().startsWith('* ');
      const cleanLine = isBullet ? line.replace(/^[\s•*-]+/, '').trim() : line;

      // Tokenize for bold (**...**) and inline code (`...`)
      const tokens = cleanLine.split(/(\*\*.*?\*\*|`[^`]+`)/g);

      const renderedTokens = tokens.map((token, tIdx) => {
        if (token.startsWith('**') && token.endsWith('**')) {
          return (
            <strong key={tIdx} className={`font-bold ${isUser ? 'text-white' : 'text-slate-950'}`}>
              {token.slice(2, -2)}
            </strong>
          );
        }
        if (token.startsWith('`') && token.endsWith('`')) {
          return (
            <code
              key={tIdx}
              className={`px-1 py-0.2 rounded font-mono text-[10px] font-semibold ${
                isUser
                  ? 'bg-white/20 text-cyan-200'
                  : 'bg-blue-50 text-[#143B7D] border border-blue-200/70'
              }`}
            >
              {token.slice(1, -1)}
            </code>
          );
        }
        return token;
      });

      if (isBullet) {
        return (
          <div key={lIdx} className="flex items-start gap-1.5 my-0.5 pl-0.5">
            <span className={`text-[10px] mt-0.5 shrink-0 ${isUser ? 'text-cyan-300' : 'text-[#8DB600]'}`}>•</span>
            <span className="flex-1 leading-snug">{renderedTokens}</span>
          </div>
        );
      }

      return (
        <p key={lIdx} className="leading-snug">
          {renderedTokens}
        </p>
      );
    });
  };

  return (
    <>
      {/* Hidden File Input for Image & Screenshot Upload */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/gif"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* 1. FLOATING ACTION TRIGGER BUTTON (Circular AI icon 56 × 56 px) */}
      {!isOpen && (
        <button
          id="ai-assistant-toggle-btn"
          type="button"
          onClick={() => setIsOpen(true)}
          style={{ background: 'transparent' }}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-40 sm:z-50 w-[62px] h-[68px] sm:w-[68px] sm:h-[74px] p-0 bg-transparent border-0 outline-none hover:scale-105 active:scale-95 transition-all duration-300 drop-shadow-xl cursor-pointer select-none flex items-center justify-center group"
          title="InGage AI Assistant"
          aria-label="Open InGage AI Assistant"
        >
          <img
            src="/ingage-ai-assistant.png?v=2"
            alt="InGage AI Assistant"
            className="w-full h-full object-contain group-hover:scale-105 transition-transform"
          />
        </button>
      )}

      {/* 2. CHAT DRAWER / WINDOW (Configured to Width: 285px, Height: 500px Portrait) */}
      {isOpen && (
        <div
          id="ai-assistant-drawer"
          className="fixed bottom-3 right-3 sm:bottom-6 sm:right-6 z-50 flex flex-col bg-gradient-to-b from-[#f8faff] via-[#f1f6fc] to-[#e8f1fa] text-slate-900 shadow-[0_20px_60px_-15px_rgba(20,59,125,0.22)] border border-blue-100/90 rounded-[2rem] overflow-hidden backdrop-blur-xl w-[min(320px,calc(100vw-24px))] sm:w-[300px] h-[min(500px,calc(100dvh-1.5rem))] max-h-[calc(100dvh-1.5rem)]"
        >
          {/* TOP NAVIGATION BAR */}
          <div className="px-3 pt-3 pb-1 flex items-center justify-between shrink-0 select-none relative z-10">
            {/* Left Circular Menu / Reset Button */}
            <button
              type="button"
              onClick={handleResetChat}
              className="w-8 h-8 rounded-full bg-white shadow-xs border border-blue-100/80 flex items-center justify-center text-slate-700 hover:text-slate-950 hover:bg-slate-50 transition-all cursor-pointer"
              title="Reset to home screen"
            >
              <Menu className="w-4 h-4 stroke-[2.2]" />
            </button>

            {/* Center "Chat Assistant" with Chevron dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowModelDetails(!showModelDetails)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-full hover:bg-blue-100/50 transition-colors cursor-pointer group"
              >
                <span className="text-xs font-bold text-slate-900 tracking-tight">
                  Chat Assistant
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 group-hover:text-slate-900 transition-transform duration-200" />
              </button>

              {/* Context Dropdown Popover (No model name) */}
              {showModelDetails && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1.5 w-52 bg-white/95 backdrop-blur-md rounded-2xl shadow-xl border border-blue-100 p-2.5 z-30 animate-in fade-in zoom-in-95 text-xs text-slate-700 space-y-1">
                  <div className="flex items-center justify-between pb-1 border-b border-slate-100">
                    <span className="font-semibold text-slate-900 text-[11px]">Assistant</span>
                    <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#143B7D] text-[10px] font-bold">
                      InGage AI
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">Context</span>
                    <p className="font-semibold text-slate-800 text-[11px] truncate">
                      {effectiveContext?.courseTitle || 'InGage LMS Platform'}
                    </p>
                    {effectiveContext?.moduleTitle && (
                      <p className="text-[10px] text-slate-500 truncate">
                        {effectiveContext.moduleTitle}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Right Button: Mascot Icon Close Button */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-8 h-8 p-0.5 rounded-full hover:scale-105 active:scale-95 transition-all cursor-pointer group"
                title="Close chat"
              >
                <img
                  src="/ingage-ai-assistant.png"
                  alt="InGage AI Assistant"
                  className="w-full h-full object-contain filter drop-shadow-xs group-hover:scale-105 transition-transform"
                />
              </button>
            </div>
          </div>

          {/* MAIN BODY AREA */}
          <div className="flex-1 overflow-y-auto px-3 py-1 flex flex-col justify-between">
            {/* STATE A: HERO SCREEN (When no messages yet - Compact Portrait) */}
            {messages.length === 0 ? (
              <div className="my-auto flex flex-col items-center justify-center text-center animate-in fade-in zoom-in-95 duration-200 py-2">
                {/* Robot Mascot Icon Only */}
                <div className="w-16 h-16 mb-2.5 flex items-center justify-center">
                  <img
                    src="/ingage-ai-assistant.png"
                    alt="InGage AI Assistant"
                    className="w-full h-full object-contain filter drop-shadow-lg"
                  />
                </div>

                {/* Big Headline */}
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight leading-snug max-w-[210px]">
                  What can I help you with today?
                </h1>

                {/* Suggested Questions (Compact) */}
                <div className="w-full max-w-[240px] mt-3 space-y-2 text-left">
                  {suggestedPrompts.map((item, idx) => {
                    const IconComp = item.icon;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          if (item.action) {
                            item.action();
                          } else if (item.prompt) {
                            handleSendMessage(item.prompt);
                          }
                        }}
                        className="w-full flex items-center gap-2 text-slate-600 hover:text-slate-950 font-medium text-[11px] py-1 transition-all cursor-pointer group hover:translate-x-0.5"
                      >
                        <span className="w-5 h-5 rounded-full flex items-center justify-center text-slate-400 group-hover:text-[#143B7D] transition-colors shrink-0">
                          <IconComp className="w-3.5 h-3.5 stroke-[1.8]" />
                        </span>
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* STATE B: ACTIVE CONVERSATION STREAM */
              <div className="space-y-2.5 py-1.5">
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={`flex gap-1.5 ${
                      msg.role === 'user' ? 'justify-end' : 'justify-start'
                    } animate-in fade-in duration-150`}
                  >
                    {msg.role === 'assistant' && (
                      <div className="w-6 h-6 shrink-0 mt-0.5 flex items-center justify-center">
                        <img
                          src="/ingage-ai-assistant.png"
                          alt="InGage AI Assistant"
                          className="w-full h-full object-contain filter drop-shadow-xs"
                        />
                      </div>
                    )}

                    <div
                      className={`p-2.5 text-[11px] leading-relaxed ${
                        msg.role === 'user'
                          ? 'bg-slate-950 text-white rounded-2xl rounded-tr-xs shadow-md max-w-[88%] font-medium'
                          : 'bg-white/95 text-slate-800 rounded-2xl rounded-tl-xs shadow-xs border border-blue-100/70 max-w-[90%]'
                      }`}
                    >
                      {/* Attached Image Thumbnail (if user uploaded a screenshot) */}
                      {msg.image && (
                        <div className="mb-1.5 max-w-[180px] rounded-xl overflow-hidden border border-white/20 shadow-xs">
                          <img
                            src={msg.image}
                            alt="Uploaded screenshot"
                            className="w-full h-auto object-cover max-h-36 cursor-pointer hover:opacity-95 transition-opacity"
                            onClick={() => {
                              const win = window.open();
                              if (win) {
                                win.document.write(`<img src="${msg.image}" style="max-width:100%; height:auto;" />`);
                              }
                            }}
                          />
                        </div>
                      )}

                      {renderMessageContent(msg.content, idx, msg.role === 'user')}

                      {msg.role === 'assistant' && !msg.content && isGenerating && (
                        <div className="flex items-center gap-1 py-0.5 text-[#8DB600]">
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] animate-pulse"></span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] animate-pulse delay-150"></span>
                          <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] animate-pulse delay-300"></span>
                        </div>
                      )}
                    </div>

                    {msg.role === 'user' && (
                      <div className="w-5 h-5 rounded-full bg-slate-800 text-white flex items-center justify-center shrink-0 mt-0.5 text-[10px] font-bold">
                        <User className="w-3 h-3" />
                      </div>
                    )}
                  </div>
                ))}
                <div ref={messagesEndRef} />
              </div>
            )}
          </div>

          {/* BOTTOM FLOATING INPUT CARD */}
          <div className="p-2 shrink-0">
            {isGenerating && (
              <div className="mb-1.5 flex items-center justify-between px-2">
                <span className="text-[10px] text-[#143B7D] font-mono flex items-center gap-1 font-semibold truncate max-w-[190px]">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] animate-ping shrink-0"></span>
                  generating...
                </span>
                <button
                  type="button"
                  onClick={handleStopGenerating}
                  className="inline-flex items-center gap-1 px-2 py-0.2 rounded-full bg-red-100 text-red-700 border border-red-200 text-[10px] font-semibold hover:bg-red-200 transition-colors cursor-pointer shrink-0"
                >
                  <Square className="w-2.5 h-2.5 fill-current" />
                  <span>Stop</span>
                </button>
              </div>
            )}

            <div className="bg-white rounded-2xl p-2.5 shadow-md border border-blue-100/90 relative">
              {/* Image Preview Thumbnail */}
              {attachedImage && (
                <div className="relative inline-block mb-1.5 group animate-in fade-in zoom-in-95">
                  <div className="w-12 h-12 rounded-xl overflow-hidden border-2 border-blue-300 shadow-xs bg-slate-900">
                    <img
                      src={attachedImage}
                      alt="Attached screenshot preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setAttachedImage(null)}
                    className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 hover:bg-red-600 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer"
                    title="Remove attached image"
                  >
                    <X className="w-2.5 h-2.5 stroke-[2.5]" />
                  </button>
                </div>
              )}

              {/* Text Input Area */}
              <textarea
                ref={textareaRef}
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onPaste={handlePaste}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                placeholder={
                  attachedImage
                    ? 'Describe your doubt...'
                    : effectiveContext?.moduleTitle && effectiveContext.moduleTitle !== 'Landing Page & Explore'
                    ? `Ask about ${effectiveContext.moduleTitle.slice(0, 20)}...`
                    : 'Ask me anything...'
                }
                rows={1}
                className="w-full bg-transparent text-slate-900 placeholder-slate-400 text-xs focus:outline-none resize-none max-h-16 px-0.5 py-0.5 leading-snug"
              />

              {/* Bottom Action Bar: Image upload, Mic & Send */}
              <div className="flex items-center justify-between pt-1.5">
                {/* Left: Image / Screenshot Upload Button */}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-7 h-7 rounded-full text-slate-500 hover:text-[#143B7D] hover:bg-blue-50 flex items-center justify-center transition-colors cursor-pointer group"
                  title="Upload screenshot or image"
                  aria-label="Upload screenshot or image"
                >
                  <ImageIcon className="w-4 h-4 stroke-[2] group-hover:scale-110 transition-transform" />
                </button>

                {/* Right: Mic & Audio Waveform / Send Button */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={toggleSpeechRecognition}
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isListening
                        ? 'bg-red-100 text-red-600 animate-pulse'
                        : 'text-slate-400 hover:text-slate-700 hover:bg-slate-100'
                    }`}
                    title={isListening ? 'Stop listening' : 'Voice input'}
                  >
                    {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                  </button>

                  {/* Dark Squircle Send / Waveform Button */}
                  <button
                    type="button"
                    disabled={(!inputMessage.trim() && !attachedImage && !isGenerating) || isGenerating}
                    onClick={() => handleSendMessage()}
                    className="w-8 h-8 rounded-xl bg-slate-950 hover:bg-slate-800 text-white flex items-center justify-center shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-85"
                    title={inputMessage.trim() || attachedImage ? 'Send' : 'AI Assistant'}
                  >
                    {inputMessage.trim() || attachedImage ? (
                      <Send className="w-3.5 h-3.5 text-white" />
                    ) : (
                      /* Audio waveform bars */
                      <svg
                        className="w-4 h-4 text-white"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                      >
                        <path d="M4 10v4" />
                        <path d="M8 7v10" />
                        <path d="M12 4v16" />
                        <path d="M16 8v8" />
                        <path d="M20 11v2" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
