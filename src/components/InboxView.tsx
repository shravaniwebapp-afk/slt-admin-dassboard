import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, ExternalLink, MapPin, Search, Send, Sparkles } from 'lucide-react';
import type { ConvRow, MsgRow } from '../types';

interface InboxViewProps {
  currentUid: string;
  conversations: ConvRow[];
  activeConvId: string;
  messages: MsgRow[];
  replyText: string;
  draftingAI: boolean;
  sending: boolean;
  lastAISource: string | null;
  onSelectConv: (id: string) => void;
  onChangeReplyText: (text: string) => void;
  onSendManualReply: () => Promise<void>;
  onGenerateAI: (sendNow: boolean) => Promise<void>;
}

function fmtTime(ms: number): string {
  if (!ms) return '';
  return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function InboxView({
  currentUid,
  conversations,
  activeConvId,
  messages,
  replyText,
  draftingAI,
  sending,
  lastAISource,
  onSelectConv,
  onChangeReplyText,
  onSendManualReply,
  onGenerateAI,
}: InboxViewProps) {
  const [search, setSearch] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) || c.lastMessage.toLowerCase().includes(q),
    );
  }, [conversations, search]);

  const activeConv = conversations.find((c) => c.id === activeConvId);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, activeConvId]);

  return (
    <div className="space-y-4">
      <div className="border-b border-[#E6DFE5] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
          Replies inbox
        </h1>
        <p className="mt-1 text-sm text-[#665868]">
          Reply manually or draft and send balanced Gemini AI + ChatGPT auto-replies directly into
          customer conversations.
        </p>
      </div>

      <div className="grid min-h-[580px] overflow-hidden rounded-xl border border-[#E6DFE5] bg-white lg:grid-cols-12">
        {/* Threads sidebar */}
        <aside className="flex flex-col border-b border-[#E6DFE5] lg:col-span-4 lg:border-b-0 lg:border-r">
          <div className="border-b border-[#E6DFE5] p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#665868]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search conversations…"
                className="w-full rounded-lg border border-[#E6DFE5] bg-[#FAF8FA] py-2 pl-9 pr-3 text-xs text-[#1E1520] focus:border-[#A61B55] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div className="max-h-[300px] flex-1 divide-y divide-[#EFEAF0] overflow-y-auto lg:max-h-[520px]">
            {filtered.length === 0 ? (
              <p className="px-4 py-10 text-center text-xs text-[#665868]">
                No conversations found yet.
              </p>
            ) : (
              filtered.map((c) => {
                const active = c.id === activeConvId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => onSelectConv(c.id)}
                    className={`block w-full px-4 py-3.5 text-left transition ${
                      active ? 'bg-[#F8EEF2]' : 'hover:bg-[#FAF8FA]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-medium text-[#1E1520]">{c.title}</p>
                      <span className="font-mono text-[11px] text-[#8B7D8D] tabular-nums shrink-0">
                        {fmtTime(c.updatedAtMs)}
                      </span>
                    </div>
                    <p className="mt-1 truncate text-xs text-[#665868]">
                      {c.type === 'broadcast' ? 'Broadcast · ' : ''}
                      {c.lastMessage || 'No messages yet'}
                    </p>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Active thread pane */}
        <section className="flex flex-col lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFE5] px-5 py-3.5">
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-semibold text-[#1E1520]">
                {activeConv ? activeConv.title : 'Select a conversation'}
              </p>
              <p className="text-xs text-[#665868]">
                {lastAISource
                  ? `Last AI reply via ${lastAISource}`
                  : activeConv
                    ? `${activeConv.type === 'broadcast' ? 'Official broadcast channel' : 'Direct customer chat'}`
                    : 'Choose a thread on the left to start replying'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={!activeConvId || draftingAI}
                onClick={() => void onGenerateAI(false)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFE5] bg-white px-3 py-1.5 text-xs font-medium text-[#1E1520] transition hover:border-[#0F766E] hover:text-[#0F766E] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{draftingAI ? 'Drafting…' : 'Draft AI'}</span>
              </button>
              <button
                type="button"
                disabled={!activeConvId || draftingAI || sending}
                onClick={() => void onGenerateAI(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0D655E] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Bot className="h-3.5 w-3.5" />
                <span>Auto-Reply</span>
              </button>
            </div>
          </div>

          <div className="max-h-[420px] flex-1 space-y-3 overflow-y-auto bg-[#F8F7FA] p-5 lg:max-h-[460px]">
            {!activeConvId ? (
              <div className="flex h-full items-center justify-center text-sm text-[#665868]">
                Select a chat thread to view messages.
              </div>
            ) : messages.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-[#665868]">
                No messages in this thread yet.
              </div>
            ) : (
              messages.map((m) => {
                const mine = m.senderId === currentUid;
                return (
                  <div
                    key={m.id}
                    className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-[78%] rounded-xl px-4 py-2.5 text-sm ${
                        mine
                          ? 'bg-[#A61B55] text-white'
                          : 'border border-[#E6DFE5] bg-white text-[#1E1520]'
                      }`}
                    >
                      {!mine && (
                        <p className="mb-0.5 text-[11px] font-semibold text-[#A61B55]">
                          {m.senderName}
                        </p>
                      )}
                      {m.type === 'image' && m.mediaUrl && (
                        <img
                          src={m.mediaUrl}
                          alt="Chat attachment"
                          referrerPolicy="no-referrer"
                          className="mb-2 max-h-48 rounded-lg object-cover"
                        />
                      )}
                      {m.type === 'location' && m.lat && m.lng ? (
                        <a
                          href={`https://www.google.com/maps?q=${m.lat},${m.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className={`mb-1 inline-flex items-center gap-1.5 text-xs font-medium underline ${
                            mine ? 'text-white' : 'text-[#0F766E]'
                          }`}
                        >
                          <MapPin className="h-3.5 w-3.5" />
                          <span className="font-mono tabular-nums">
                            {m.lat.toFixed(4)}, {m.lng.toFixed(4)}
                          </span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : null}
                      {m.text && <p className="whitespace-pre-wrap leading-relaxed">{m.text}</p>}
                      <p
                        className={`mt-1 text-right font-mono text-[10px] tabular-nums ${
                          mine ? 'text-white/75' : 'text-[#8B7D8D]'
                        }`}
                      >
                        {fmtTime(m.createdAtMs)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void onSendManualReply();
            }}
            className="flex items-center gap-2 border-t border-[#E6DFE5] bg-white p-3.5"
          >
            <input
              type="text"
              value={replyText}
              onChange={(e) => onChangeReplyText(e.target.value)}
              placeholder="Write a manual reply or edit your AI draft…"
              className="min-w-0 flex-1 rounded-lg border border-[#E6DFE5] px-3.5 py-2.5 text-sm text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
            />
            <button
              type="submit"
              disabled={!activeConvId || !replyText.trim() || sending}
              className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-[#A61B55] px-4 text-sm font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Send className="h-4 w-4" />
              <span>Send</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
