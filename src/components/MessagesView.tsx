import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  CornerUpLeft,
  Heart,
  Info,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { Character, ChatMessage, ChatThread, Persona } from '../types';
import { Avatar } from './Avatar';
import { RichText } from './RichText';
import {
  formatTimestamp,
  getRelationshipBarColor,
  getRelationshipColorClass,
} from '../utils/format';

interface MessagesViewProps {
  persona: Persona;
  characters: Character[];
  threads: ChatThread[];
  activeThreadId: string | null;
  timestampMode: 'relative' | 'exact';
  isSending: boolean;
  sendingThreadId: string | null;
  isRequestingProactive: boolean;
  chatError: string | null;
  onSelectThread: (threadId: string | null) => void;
  onSendMessage: (threadId: string, content: string, replyTo?: ChatMessage) => Promise<void>;
  onContinueChat: (threadId: string) => Promise<void>;
  onRegenerateLast: (threadId: string) => Promise<void>;
  onTriggerProactiveDm: (characterId?: string) => Promise<void>;
  onToggleProactive: (characterId: string) => void;
  onToggleMessageLike: (threadId: string, messageId: string) => void;
  onDeleteMessage: (threadId: string, messageId: string) => void;
  onCreateThread: (participantIds: string[], title?: string) => string;
  onAddParticipant: (threadId: string, characterId: string) => void;
  onUpdateSummary: (threadId: string, summary: string) => void;
  onClearThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onDismissError: () => void;
}

export function MessagesView({
  persona,
  characters,
  threads,
  activeThreadId,
  timestampMode,
  isSending,
  sendingThreadId,
  isRequestingProactive,
  chatError,
  onSelectThread,
  onSendMessage,
  onContinueChat,
  onRegenerateLast,
  onTriggerProactiveDm,
  onToggleProactive,
  onToggleMessageLike,
  onDeleteMessage,
  onCreateThread,
  onAddParticipant,
  onUpdateSummary,
  onClearThread,
  onDeleteThread,
  onDismissError,
}: MessagesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  const [showNewModal, setShowNewModal] = useState(false);
  const [selectedCharIds, setSelectedCharIds] = useState<string[]>([]);
  const [groupTitle, setGroupTitle] = useState('');
  const [editingSummary, setEditingSummary] = useState(false);
  const [summaryDraft, setSummaryDraft] = useState('');
  const [mobileShowList, setMobileShowList] = useState(!activeThreadId);

  const endRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const charById = useMemo(() => {
    const map = new Map<string, Character>();
    characters.forEach((c) => map.set(c.id, c));
    return map;
  }, [characters]);

  const sortedThreads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...threads]
      .sort((a, b) => new Date(b.lastActivityAt).getTime() - new Date(a.lastActivityAt).getTime())
      .filter((t) => {
        if (!q) return true;
        if (t.title.toLowerCase().includes(q)) return true;
        const last = t.messages[t.messages.length - 1];
        if (last && last.content.toLowerCase().includes(q)) return true;
        return t.participantIds.some((id) => {
          const c = charById.get(id);
          return c && (c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q));
        });
      });
  }, [threads, searchQuery, charById]);

  const activeThread = useMemo(
    () => threads.find((t) => t.id === activeThreadId) ?? null,
    [threads, activeThreadId]
  );

  const activeParticipants = useMemo(() => {
    if (!activeThread) return [];
    return activeThread.participantIds
      .map((id) => charById.get(id))
      .filter((c): c is Character => Boolean(c));
  }, [activeThread, charById]);

  const isActiveSending = Boolean(isSending && activeThread && sendingThreadId === activeThread.id);

  useEffect(() => {
    if (activeThreadId) {
      setMobileShowList(false);
    }
  }, [activeThreadId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length, isActiveSending, activeThreadId]);

  useEffect(() => {
    setSummaryDraft(activeThread?.summary ?? '');
    setEditingSummary(false);
    setReplyTo(null);
  }, [activeThread?.id]);

  const handleSend = async (textOverride?: string) => {
    if (!activeThread || isActiveSending) return;
    const text = (textOverride ?? draft).trim();
    if (!text) return;
    if (!textOverride) setDraft('');
    const currentReply = replyTo ?? undefined;
    setReplyTo(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await onSendMessage(activeThread.id, text, currentReply);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void handleSend();
    }
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedCharIds.length === 0) return;
    const newId = onCreateThread(selectedCharIds, groupTitle.trim() || undefined);
    setSelectedCharIds([]);
    setGroupTitle('');
    setShowNewModal(false);
    onSelectThread(newId);
    setMobileShowList(false);
  };

  const availableToAdd = useMemo(() => {
    if (!activeThread) return [];
    return characters.filter((c) => !activeThread.participantIds.includes(c.id));
  }, [activeThread, characters]);

  const hasCharacterReply = useMemo(() => {
    if (!activeThread) return false;
    return activeThread.messages.some((m) => m.senderId !== 'user' && m.senderId !== 'system');
  }, [activeThread]);

  return (
    <div className="flex h-[calc(100dvh-108px)] lg:h-[100dvh] w-full bg-white dark:bg-[#0B0D11] overflow-hidden">
      {/* Thread List Sidebar */}
      <div
        className={`${
          mobileShowList ? 'flex' : 'hidden'
        } md:flex flex-col w-full md:w-[300px] lg:w-[330px] shrink-0 border-r border-zinc-200 dark:border-zinc-800/80 bg-white dark:bg-[#0F1218]`}
      >
        <div className="px-4 py-3.5 border-b border-zinc-200 dark:border-zinc-800/80 flex items-center justify-between gap-2">
          <div>
            <h1 className="font-display font-bold text-[18px] text-zinc-900 dark:text-zinc-100 leading-tight">
              Messages
            </h1>
            <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
              Unlimited DMs & group chats
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedCharIds([]);
              setGroupTitle('');
              setShowNewModal(true);
            }}
            className="w-10 h-10 rounded-lg flex items-center justify-center text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
            title="New message or group chat"
            aria-label="New message or group chat"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>
        </div>

        {/* Proactive Characters banner (Status AI style — 100% Free!) */}
        <div className="mx-3 my-2.5 p-3 rounded-2xl bg-[#1C1B2A] dark:bg-[#1C1B2A] border border-indigo-500/25 text-zinc-100">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-[12.5px] font-semibold text-white leading-tight">
                Characters message you first
              </div>
              <p className="text-[11.5px] text-zinc-300 mt-0.5 leading-snug">
                Tap avatars to toggle · always free
              </p>
            </div>
            <button
              type="button"
              disabled={isRequestingProactive || characters.length === 0}
              onClick={() => void onTriggerProactiveDm()}
              className="px-2.5 py-1.5 rounded-full bg-[#3898FF] hover:bg-[#2b87ee] disabled:opacity-40 text-white text-[11.5px] font-semibold whitespace-nowrap shrink-0 inline-flex items-center gap-1 transition-colors"
            >
              {isRequestingProactive && <Loader2 className="w-3 h-3 animate-spin" />}
              Get Text
            </button>
          </div>
          {characters.length > 0 && (
            <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {characters.map((c) => {
                const enabled = c.proactiveEnabled !== false;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onToggleProactive(c.id)}
                    title={`${c.name}: ${enabled ? 'Can text you first (click to disable)' : 'Disabled (click to enable)'}`}
                    className={`rounded-full p-0.5 transition-all shrink-0 ${
                      enabled
                        ? 'ring-2 ring-emerald-400 opacity-100'
                        : 'ring-1 ring-zinc-600 opacity-45 hover:opacity-75'
                    }`}
                  >
                    <Avatar
                      src={c.avatarUrl}
                      alt={c.name}
                      initials={c.avatarInitials}
                      accent={c.avatarAccent}
                      size="xs"
                    />
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Search */}
        <div className="px-3 py-2 border-b border-zinc-100 dark:border-zinc-800/60">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search conversations..."
              className="w-full pl-9 pr-3 py-2 text-[13px] rounded-full bg-zinc-100 dark:bg-[#1A1C21] border border-transparent focus:border-[#3898FF] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none transition-colors"
            />
          </div>
        </div>

        {/* Threads */}
        <div className="flex-1 overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/50">
          {sortedThreads.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <p className="text-[14px] text-zinc-500 dark:text-zinc-400">No conversations match.</p>
              <button
                type="button"
                onClick={() => setShowNewModal(true)}
                className="mt-3 px-4 py-2 text-[13px] font-medium bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                Start a chat
              </button>
            </div>
          ) : (
            sortedThreads.map((thread) => {
              const firstChar = charById.get(thread.participantIds[0]);
              const lastMsg = thread.messages[thread.messages.length - 1];
              const isSelected = activeThread?.id === thread.id;
              return (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => {
                    onSelectThread(thread.id);
                    setMobileShowList(false);
                  }}
                  className={`w-full text-left px-4 py-3.5 flex items-center gap-3 transition-colors ${
                    isSelected
                      ? 'bg-blue-50/80 dark:bg-blue-500/10'
                      : 'hover:bg-zinc-50 dark:hover:bg-white/[0.03]'
                  }`}
                >
                  {thread.isGroup ? (
                    <div className="w-11 h-11 rounded-full bg-zinc-800 dark:bg-zinc-700 text-white flex items-center justify-center shrink-0">
                      <Users className="w-5 h-5" />
                    </div>
                  ) : (
                    <Avatar
                      src={firstChar?.avatarUrl}
                      alt={firstChar?.name || thread.title}
                      initials={firstChar?.avatarInitials || thread.title.slice(0, 2)}
                      accent={firstChar?.avatarAccent}
                      size="md"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[14px] truncate ${
                          thread.unreadCount > 0 || isSelected
                            ? 'font-semibold text-zinc-900 dark:text-zinc-100'
                            : 'font-medium text-zinc-800 dark:text-zinc-200'
                        }`}
                      >
                        {thread.title}
                      </span>
                      <span className="text-[11px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                        {lastMsg ? formatTimestamp(lastMsg.createdAt, timestampMode) : ''}
                      </span>
                    </div>
                    <div className="mt-0.5 flex items-center justify-between gap-2">
                      <p className="text-[13px] text-zinc-500 dark:text-zinc-400 truncate">
                        {lastMsg
                          ? lastMsg.senderId === 'user'
                            ? `You: ${lastMsg.content}`
                            : thread.isGroup
                            ? `${lastMsg.senderName.split(' ')[0]}: ${lastMsg.content}`
                            : lastMsg.content
                          : 'Start chatting...'}
                      </p>
                      {thread.unreadCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-blue-600 text-white text-[11px] font-mono tabular-nums font-medium flex items-center justify-center shrink-0">
                          {thread.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Chat Pane */}
      <div
        className={`${
          !mobileShowList ? 'flex' : 'hidden'
        } md:flex flex-col flex-1 min-w-0 bg-[#FAFAFB] dark:bg-[#0B0D11] relative`}
      >
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="w-14 h-14 rounded-2xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 flex items-center justify-center mb-4">
              <MessageSquarePlus className="w-6 h-6 text-zinc-500 dark:text-zinc-400" />
            </div>
            <h2 className="font-display font-semibold text-[18px] text-zinc-900 dark:text-zinc-100">
              Select a conversation
            </h2>
            <p className="mt-1.5 text-[14px] text-zinc-500 dark:text-zinc-400 max-w-sm">
              Pick a DM or group chat from the list, or start a new one with anyone in the cast. There is no message limit.
            </p>
            <button
              type="button"
              onClick={() => setShowNewModal(true)}
              className="mt-5 px-4 py-2.5 text-[14px] font-medium bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors"
            >
              Start New Chat
            </button>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <header className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800/80 bg-white/90 dark:bg-[#0F1218]/90 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowList(true)}
                  className="md:hidden -ml-1.5 p-2 rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                  aria-label="Back to messages"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                {activeThread.isGroup ? (
                  <div className="w-10 h-10 rounded-full bg-zinc-800 dark:bg-zinc-700 text-white flex items-center justify-center shrink-0">
                    <Users className="w-4 h-4" />
                  </div>
                ) : (
                  <Avatar
                    src={activeParticipants[0]?.avatarUrl}
                    alt={activeThread.title}
                    initials={activeParticipants[0]?.avatarInitials || activeThread.title.slice(0, 2)}
                    accent={activeParticipants[0]?.avatarAccent}
                    size="sm"
                  />
                )}

                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="font-display font-semibold text-[15px] text-zinc-900 dark:text-zinc-100 truncate">
                      {activeThread.title}
                    </h2>
                    {!activeThread.isGroup && activeParticipants[0]?.verified && (
                      <BadgeCheck className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                    )}
                  </div>
                  <p className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
                    {activeThread.isGroup
                      ? `${activeParticipants.length} cast · ${activeThread.messages.length} messages`
                      : `@${activeParticipants[0]?.handle || ''} · ${activeParticipants[0]?.mood || 'Online'} · ${activeParticipants[0]?.relationshipLabel || ''}`}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void onContinueChat(activeThread.id)}
                  disabled={isActiveSending || activeParticipants.length === 0}
                  className="px-3 py-1.5 text-[12px] font-medium rounded-lg border border-zinc-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 transition-colors whitespace-nowrap"
                  title="Prompt the character to send another message"
                >
                  Continue
                </button>
                <button
                  type="button"
                  onClick={() => setShowInfo((v) => !v)}
                  className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                    showInfo
                      ? 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-400'
                      : 'text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                  aria-label="Conversation memory and details"
                  title="Memory & chat details"
                >
                  <Info className="w-4 h-4" />
                </button>
              </div>
            </header>

            <div className="flex flex-1 min-h-0 overflow-hidden">
              {/* Message Stream */}
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-4">
                  {/* Top context banner */}
                  <div className="text-center pb-3 border-b border-zinc-200/70 dark:border-zinc-800/60">
                    <p className="text-[12px] text-zinc-500 dark:text-zinc-400">
                      {activeThread.isGroup
                        ? `Group chat with ${activeParticipants.map((c) => c.name).join(', ')}`
                        : `Direct message with ${activeThread.title} · ${activeParticipants[0]?.role || ''}`}
                    </p>
                    <p className="text-[11px] font-mono tabular-nums text-zinc-400 dark:text-zinc-500 mt-0.5">
                      {activeThread.messages.length} total messages · rolling memory active
                    </p>
                  </div>

                  {activeThread.messages.map((msg) => {
                    const isUser = msg.senderId === 'user';
                    const isSystem = msg.senderId === 'system';
                    const sender = !isUser ? charById.get(msg.senderId) : undefined;

                    if (isSystem) {
                      return (
                        <div key={msg.id} className="text-center py-1">
                          <span className="text-[12px] text-zinc-500 dark:text-zinc-400">
                            {msg.content}
                          </span>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={msg.id}
                        className={`group flex gap-2.5 animate-enter ${
                          isUser ? 'justify-end' : 'justify-start'
                        }`}
                      >
                        {!isUser && (
                          <div className="shrink-0 mt-auto">
                            <Avatar
                              src={sender?.avatarUrl}
                              alt={msg.senderName}
                              initials={sender?.avatarInitials || msg.senderName.slice(0, 2)}
                              accent={sender?.avatarAccent}
                              size="xs"
                            />
                          </div>
                        )}

                        <div className={`max-w-[78%] sm:max-w-[68%] flex flex-col ${isUser ? 'items-end' : 'items-start'}`}>
                          {!isUser && activeThread.isGroup && (
                            <span className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 mb-1 ml-1">
                              {msg.senderName}
                            </span>
                          )}

                          {msg.replyToSnippet && (
                            <div className="mb-1 px-2.5 py-1 rounded-lg bg-zinc-200/60 dark:bg-zinc-800/70 text-[12px] text-zinc-600 dark:text-zinc-400 max-w-full truncate">
                              Replying to: {msg.replyToSnippet}
                            </div>
                          )}

                          <div
                            className={`px-3.5 py-2.5 rounded-2xl text-[14.5px] leading-[1.48] whitespace-pre-wrap break-words ${
                              isUser
                                ? 'bg-blue-600 text-white rounded-br-md'
                                : 'bg-white dark:bg-[#171B23] text-zinc-900 dark:text-zinc-100 border border-zinc-200/80 dark:border-zinc-800 rounded-bl-md'
                            }`}
                          >
                            <RichText text={msg.content} isChat />
                          </div>

                          <div className={`mt-1 flex items-center gap-2 text-[11px] text-zinc-400 dark:text-zinc-500 ${isUser ? 'flex-row-reverse' : ''}`}>
                            <span className="font-mono tabular-nums">
                              {formatTimestamp(msg.createdAt, timestampMode)}
                            </span>
                            {msg.mood && !isUser && (
                              <span>{msg.mood}</span>
                            )}
                            {msg.likedByUser && (
                              <Heart className="w-3 h-3 text-rose-500 fill-current" />
                            )}
                            <div className="opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => setReplyTo(msg)}
                                className="p-1 hover:text-zinc-700 dark:hover:text-zinc-200"
                                title="Reply"
                                aria-label="Reply to message"
                              >
                                <CornerUpLeft className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onToggleMessageLike(activeThread.id, msg.id)}
                                className={`p-1 ${msg.likedByUser ? 'text-rose-500' : 'hover:text-rose-500'}`}
                                title="Heart"
                                aria-label="Like message"
                              >
                                <Heart className={`w-3.5 h-3.5 ${msg.likedByUser ? 'fill-current' : ''}`} />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteMessage(activeThread.id, msg.id)}
                                className="p-1 hover:text-rose-500"
                                title="Delete"
                                aria-label="Delete message"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        </div>

                        {isUser && (
                          <div className="shrink-0 mt-auto hidden sm:block">
                            <Avatar
                              src={persona.avatarUrl}
                              alt={persona.name}
                              initials={persona.avatarInitials}
                              accent={persona.avatarAccent}
                              fallbackVariant="silhouette"
                              size="xs"
                            />
                          </div>
                        )}
                      </div>
                    );
                  })}

                  {/* Typing indicator */}
                  {isActiveSending && (
                    <div className="flex items-center gap-2.5 text-[13px] text-zinc-500 dark:text-zinc-400">
                      <Loader2 className="w-4 h-4 animate-spin text-blue-600 dark:text-blue-400" />
                      <span>
                        {activeThread.isGroup ? 'Cast members are typing...' : `${activeThread.title} is typing...`}
                      </span>
                    </div>
                  )}

                  {/* API Error banner */}
                  {chatError && (
                    <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-500/10 border border-rose-200 dark:border-rose-500/30 flex items-center justify-between gap-3 text-[13px] text-rose-700 dark:text-rose-300">
                      <span>{chatError}</span>
                      <button
                        type="button"
                        onClick={onDismissError}
                        className="p-1 hover:opacity-75"
                        aria-label="Dismiss error"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  )}

                  <div ref={endRef} />
                </div>

                {/* Suggested quick replies + Regenerate bar */}
                <div className="px-4 sm:px-6 pt-2 pb-1 bg-white dark:bg-[#0F1218] border-t border-zinc-200 dark:border-zinc-800/80">
                  <div className="flex items-center gap-2 overflow-x-auto pb-2 no-scrollbar">
                    {hasCharacterReply && (
                      <button
                        type="button"
                        onClick={() => void onRegenerateLast(activeThread.id)}
                        disabled={isActiveSending}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 text-[12px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 disabled:opacity-40 whitespace-nowrap shrink-0 transition-colors"
                      >
                        <RefreshCw className="w-3 h-3" />
                        Regenerate
                      </button>
                    )}
                    {activeThread.suggestedReplies.map((s, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={isActiveSending}
                        onClick={() => void handleSend(s)}
                        className="px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/80 hover:bg-zinc-200 dark:hover:bg-zinc-700 text-[12px] text-zinc-700 dark:text-zinc-200 whitespace-nowrap shrink-0 transition-colors disabled:opacity-40"
                      >
                        {s}
                      </button>
                    ))}
                  </div>

                  {replyTo && (
                    <div className="mb-2 px-3 py-1.5 rounded-lg bg-zinc-100 dark:bg-zinc-800/70 flex items-center justify-between gap-2 text-[12px] text-zinc-600 dark:text-zinc-300">
                      <span className="truncate">
                        Replying to <strong className="font-medium">{replyTo.senderName}</strong>: {replyTo.content}
                      </span>
                      <button type="button" onClick={() => setReplyTo(null)} aria-label="Cancel reply">
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  {/* Composer */}
                  <div className="pb-3 flex items-end gap-2">
                    <textarea
                      ref={textareaRef}
                      rows={1}
                      value={draft}
                      onChange={(e) => {
                        setDraft(e.target.value);
                        e.target.style.height = 'auto';
                        e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
                      }}
                      onKeyDown={handleKeyDown}
                      placeholder={`Message ${activeThread.title}... (use *asterisks* for actions)`}
                      className="flex-1 min-w-0 resize-none px-4 py-2.5 rounded-xl bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-[14.5px] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-500 leading-snug"
                    />
                    <button
                      type="button"
                      onClick={() => void handleSend()}
                      disabled={!draft.trim() || isActiveSending}
                      className="h-11 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white font-medium text-[14px] flex items-center gap-1.5 shrink-0 transition-colors"
                      aria-label="Send message"
                    >
                      <Send className="w-4 h-4" />
                      <span className="hidden sm:inline">Send</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Info & Memory Drawer */}
              {showInfo && (
                <aside className="w-[290px] xl:w-[320px] shrink-0 border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#0F1218] overflow-y-auto p-4 space-y-5 hidden sm:block">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display font-semibold text-[14px] text-zinc-900 dark:text-zinc-100">
                      Memory & Details
                    </h3>
                    <button
                      type="button"
                      onClick={() => setShowInfo(false)}
                      className="p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200"
                      aria-label="Close details"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Participants */}
                  <div className="space-y-3">
                    <div className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
                      In this conversation
                    </div>
                    {activeParticipants.map((c) => {
                      const pct = Math.max(0, Math.min(100, (c.relationshipScore + 100) / 2));
                      return (
                        <div key={c.id} className="pb-3 border-b border-zinc-100 dark:border-zinc-800/70 last:border-b-0">
                          <div className="flex items-center gap-2.5">
                            <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="sm" />
                            <div className="min-w-0">
                              <div className="font-medium text-[14px] text-zinc-900 dark:text-zinc-100 truncate">{c.name}</div>
                              <div className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">@{c.handle} · {c.mood}</div>
                            </div>
                          </div>
                          <div className="mt-2.5">
                            <div className="flex items-center justify-between text-[12px]">
                              <span className={`font-medium ${getRelationshipColorClass(c.relationshipScore)}`}>
                                {c.relationshipLabel}
                              </span>
                              <span className="font-mono tabular-nums text-zinc-500 dark:text-zinc-400">
                                {c.relationshipScore > 0 ? `+${c.relationshipScore}` : c.relationshipScore}
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-zinc-200 dark:bg-zinc-800 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${getRelationshipBarColor(c.relationshipScore)}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                          {c.memories.length > 0 && (
                            <ul className="mt-2.5 space-y-1 text-[12px] text-zinc-600 dark:text-zinc-400">
                              {c.memories.slice(-3).map((mem, idx) => (
                                <li key={idx} className="leading-snug">· {mem}</li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Invite another character */}
                  {availableToAdd.length > 0 && (
                    <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
                      <div className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400 mb-2">
                        Add to chat
                      </div>
                      <div className="space-y-1.5">
                        {availableToAdd.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onClick={() => onAddParticipant(activeThread.id, c.id)}
                            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                          >
                            <span className="truncate">{c.name}</span>
                            <UserPlus className="w-4 h-4 text-zinc-400 shrink-0" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Rolling Memory Summary */}
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[12px] font-medium text-zinc-500 dark:text-zinc-400">
                        Chat memory summary
                      </span>
                      {!editingSummary && (
                        <button
                          type="button"
                          onClick={() => {
                            setSummaryDraft(activeThread.summary);
                            setEditingSummary(true);
                          }}
                          className="text-[12px] text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {editingSummary ? (
                      <div className="space-y-2">
                        <textarea
                          value={summaryDraft}
                          onChange={(e) => setSummaryDraft(e.target.value)}
                          rows={4}
                          className="w-full p-2 text-[12.5px] rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-300 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditingSummary(false)}
                            className="text-[12px] text-zinc-500 px-2 py-1"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateSummary(activeThread.id, summaryDraft.trim());
                              setEditingSummary(false);
                            }}
                            className="text-[12px] font-medium text-white bg-blue-600 px-3 py-1 rounded-md"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[12.5px] leading-relaxed text-zinc-600 dark:text-zinc-400">
                        {activeThread.summary || 'Key plot points and promises are automatically summarized as your chat grows.'}
                      </p>
                    )}
                  </div>

                  {/* Manage */}
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 space-y-2">
                    <button
                      type="button"
                      onClick={() => onClearThread(activeThread.id)}
                      className="w-full text-left px-3 py-2 text-[13px] rounded-lg text-zinc-600 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
                    >
                      Clear message history
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteThread(activeThread.id);
                        setShowInfo(false);
                      }}
                      className="w-full text-left px-3 py-2 text-[13px] rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 transition-colors"
                    >
                      Delete conversation
                    </button>
                  </div>
                </aside>
              )}
            </div>
          </>
        )}
      </div>

      {/* New Chat / Group Chat Modal */}
      {showNewModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center px-4 bg-black/55 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="New conversation"
          onClick={() => setShowNewModal(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#13161C] border border-zinc-200 dark:border-zinc-800 shadow-2xl overflow-hidden animate-enter"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <h3 className="font-display font-semibold text-[15px] text-zinc-900 dark:text-zinc-100">
                New DM or Group Chat
              </h3>
              <button
                type="button"
                onClick={() => setShowNewModal(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 dark:hover:bg-zinc-800"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateSubmit} className="p-4 space-y-4">
              <p className="text-[13px] text-zinc-500 dark:text-zinc-400">
                Select one character for a private DM, or pick multiple for a group chat.
              </p>

              {selectedCharIds.length > 1 && (
                <div>
                  <label className="block text-[12px] font-medium text-zinc-600 dark:text-zinc-300 mb-1">
                    Group chat name
                  </label>
                  <input
                    type="text"
                    value={groupTitle}
                    onChange={(e) => setGroupTitle(e.target.value)}
                    placeholder="Late Night Crew"
                    maxLength={60}
                    className="w-full px-3 py-2 text-[14px] rounded-lg bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              )}

              <div className="max-h-[280px] overflow-y-auto divide-y divide-zinc-100 dark:divide-zinc-800/70">
                {characters.map((c) => {
                  const checked = selectedCharIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() =>
                        setSelectedCharIds((prev) =>
                          prev.includes(c.id) ? prev.filter((id) => id !== c.id) : [...prev, c.id]
                        )
                      }
                      className={`w-full flex items-center gap-3 px-2 py-2.5 text-left transition-colors ${
                        checked ? 'bg-blue-50/70 dark:bg-blue-500/10' : 'hover:bg-zinc-50 dark:hover:bg-white/[0.02]'
                      }`}
                    >
                      <Avatar src={c.avatarUrl} alt={c.name} initials={c.avatarInitials} accent={c.avatarAccent} size="sm" />
                      <div className="min-w-0 flex-1">
                        <div className="font-medium text-[14px] text-zinc-900 dark:text-zinc-100 truncate">
                          {c.name}
                        </div>
                        <div className="text-[12px] text-zinc-500 dark:text-zinc-400 truncate">
                          @{c.handle} · {c.role}
                        </div>
                      </div>
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center text-[11px] font-bold shrink-0 ${
                          checked
                            ? 'bg-blue-600 border-blue-600 text-white'
                            : 'border-zinc-300 dark:border-zinc-600'
                        }`}
                      >
                        {checked ? '✓' : ''}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-zinc-200 dark:border-zinc-800">
                <button
                  type="button"
                  onClick={() => setShowNewModal(false)}
                  className="px-4 py-2 text-[13px] font-medium text-zinc-600 dark:text-zinc-300 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={selectedCharIds.length === 0}
                  className="px-4 py-2 text-[13px] font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-40 rounded-lg transition-colors"
                >
                  {selectedCharIds.length > 1 ? 'Create Group' : 'Start Chat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
