import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Copy,
  Loader2,
  MessageSquare,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from 'lucide-react';
import AppShell from '../components/layout/AppShell';
import ProvenanceBadge from '../components/ui/ProvenanceBadge';
import { ASSISTANT_STARTER_PROMPTS } from '../data/dreamspaceData';
import { useApp } from '../context/useApp';
import { useToast } from '../context/useToast';

export default function AssistantPage() {
  const { showToast } = useToast();
  const {
    isAuthenticated,
    backendHealth,
    studio,
    conversations,
    activeConversation,
    activeConversationId,
    setActiveConversationId,
    assistantSending,
    lastAssistantSource,
    sendAssistantMessage,
    createNewConversation,
    deleteConversation,
  } = useApp();

  const [input, setInput] = useState('');
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages?.length, assistantSending]);

  const sendQuestion = async (text) => {
    if (!text.trim() || assistantSending) return;
    try {
      await sendAssistantMessage(text);
    } catch (err) {
      showToast(err.message || 'Could not send message.', 'error');
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const text = input;
    setInput('');
    await sendQuestion(text);
  };

  const handleCopyMessage = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast('Recommendation copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy automatically.', 'error');
    }
  };

  const handleCreateChat = async () => {
    try {
      await createNewConversation();
      showToast('Started a new consultation thread.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not create conversation.', 'error');
    }
  };

  const handleDeleteChat = async (e, convId) => {
    e.stopPropagation();
    try {
      await deleteConversation(convId);
      showToast('Conversation deleted.', 'info');
    } catch (err) {
      showToast(err.message || 'Could not delete conversation.', 'error');
    }
  };

  const geminiReady = Boolean(backendHealth?.ai?.prompt_enhancer_connected);

  return (
    <AppShell
      subtitle="Conversational Advisor"
      title="AI Design Assistant"
      actions={
        <>
          <ProvenanceBadge
            variant={isAuthenticated && geminiReady ? 'ai' : 'preview'}
            label={
              isAuthenticated
                ? lastAssistantSource.usedGemini || geminiReady
                  ? 'Gemini 4 Hydrogen · PostgreSQL'
                  : 'PostgreSQL Persisted'
                : 'Guest Preview'
            }
          />
          <button
            type="button"
            onClick={handleCreateChat}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-xs font-semibold hover:bg-[#8D5A3B]"
          >
            <Plus className="w-4 h-4" />
            New Chat
          </button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Conversation History + Studio Context (4 Cols on Desktop) */}
        <aside className="lg:col-span-4 min-w-0 space-y-4">
          <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-2.5">
            <p className="text-[11px] uppercase tracking-wider font-semibold text-[#B78362]">
              Active Studio Context
            </p>
            <p className="text-xs text-[#30352F] leading-relaxed">
              Recommendations automatically consider your active Studio selection:{' '}
              <strong>{studio.selectedStyle}</strong> {studio.roomType.toLowerCase()} (
              {studio.noBudgetLimit ? 'flexible budget' : studio.budget}).
            </p>
            <Link
              to="/studio"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#B78362] hover:text-[#9E6D4E]"
            >
              Adjust in Studio →
            </Link>
          </div>

          <div className="p-4 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-sm font-bold text-[#30352F]">Conversations</h2>
              <span className="text-[11px] text-[#5E6158]">{conversations.length}</span>
            </div>

            <div className="space-y-1.5">
              {conversations.map((conv) => {
                const active = conv.id === activeConversationId;
                return (
                  <div
                    key={conv.id}
                    onClick={() => setActiveConversationId(conv.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        setActiveConversationId(conv.id);
                      }
                    }}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer flex items-start justify-between gap-2 ${
                      active
                        ? 'bg-[#EDEAE2] border-[#B78362] text-[#30352F]'
                        : 'bg-[#F7F5F0] border-[#E2DDD4] text-[#5E6158] hover:bg-[#EDEAE2]/60'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <MessageSquare className="w-3.5 h-3.5 shrink-0 text-[#B78362]" />
                        <p className="text-xs font-semibold text-[#30352F] truncate">
                          {conv.title}
                        </p>
                      </div>
                      <p className="text-[10px] text-[#5E6158] mt-1">{conv.updatedAt}</p>
                    </div>
                    {conversations.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => handleDeleteChat(e, conv.id)}
                        aria-label="Delete conversation"
                        className="p-1 rounded text-[#5E6158] hover:text-[#B3503C] hover:bg-[#FBF3EE] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right: Chat Window (8 Cols on Desktop) */}
        <section className="lg:col-span-8 min-w-0 rounded-xl bg-[#FCFBF8] border border-[#E2DDD4] flex flex-col min-h-[540px] max-h-[75vh]">
          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {activeConversation?.messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                >
                  <div
                    className={`max-w-[90%] sm:max-w-[82%] rounded-xl px-4 py-3 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                      isUser
                        ? 'bg-[#30352F] text-[#FCFBF8]'
                        : 'bg-[#F7F5F0] border border-[#E2DDD4] text-[#30352F]'
                    }`}
                  >
                    {!isUser && (
                      <div className="flex items-center justify-between gap-4 pb-1.5 mb-1.5 border-b border-[#E2DDD4]">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#B78362]">
                          <Sparkles className="w-3 h-3" />
                          DreamSpace Advisor
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyMessage(msg.content)}
                          aria-label="Copy recommendation"
                          className="text-[#5E6158] hover:text-[#30352F]"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                    {msg.content}
                  </div>
                  <span className="text-[10px] text-[#5E6158] mt-1 px-1">{msg.createdAt}</span>
                </div>
              );
            })}

            {assistantSending && (
              <div className="flex items-start">
                <div className="px-4 py-3 rounded-xl bg-[#F7F5F0] border border-[#E2DDD4] text-xs text-[#5E6158] inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-[#B78362]" />
                  <span>Thinking through your room design...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Starter Prompts + Input Bar */}
          <div className="p-4 border-t border-[#E2DDD4] bg-[#F7F5F0] rounded-b-xl space-y-3">
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-0.5">
              {ASSISTANT_STARTER_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={assistantSending}
                  onClick={() => sendQuestion(prompt)}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-[#FCFBF8] border border-[#E2DDD4] text-xs font-medium text-[#30352F] hover:border-[#B78362] hover:bg-[#EDEAE2] transition-colors disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form onSubmit={handleSubmit} className="flex gap-2.5">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={assistantSending}
                placeholder="Ask about wall colors, lighting, small spaces, or BDT budgets..."
                aria-label="Ask the AI Design Assistant"
                className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-[#E2DDD4] bg-[#FCFBF8] text-sm text-[#30352F] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={!input.trim() || assistantSending}
                aria-label="Send message"
                className="px-4 py-2.5 rounded-lg bg-[#9A6544] text-[#FCFBF8] text-sm font-semibold hover:bg-[#8D5A3B] disabled:opacity-50 inline-flex items-center gap-1.5 shrink-0"
              >
                {assistantSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span className="hidden sm:inline">Send</span>
              </button>
            </form>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
