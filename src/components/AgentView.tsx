import { CheckCircle2, Save } from 'lucide-react';
import type { AgentConfig } from '../types';

interface AgentViewProps {
  agent: AgentConfig;
  saving: boolean;
  saved: boolean;
  apiConfigured: boolean;
  onChange: (next: AgentConfig) => void;
  onSave: () => Promise<void>;
}

export function AgentView({
  agent,
  saving,
  saved,
  apiConfigured,
  onChange,
  onSave,
}: AgentViewProps) {
  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-[#E6DFE5] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
          AI auto-reply agent
        </h1>
        <p className="mt-1 text-sm text-[#665868]">
          Balances replies between Gemini AI and ChatGPT when connected to your main server API,
          switching automatically if either provider hits a rate limit. Never quotes prices or
          rates for any design, photo, or alteration.
        </p>
      </div>

      <div className="space-y-6 rounded-xl border border-[#E6DFE5] bg-white p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFEAF0] pb-5">
          <div>
            <p className="text-sm font-semibold text-[#1E1520]">Assistant status</p>
            <p className="mt-0.5 text-xs text-[#665868]">
              {apiConfigured
                ? 'Connected to live Gemini + ChatGPT API endpoint.'
                : 'Using saved greeting fallback (set VITE_API_BASE_URL in Netlify for live Gemini + ChatGPT replies).'}
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#1E1520]">
            <input
              type="checkbox"
              checked={agent.enabled}
              onChange={(e) => onChange({ ...agent, enabled: e.target.checked })}
              className="h-4 w-4 accent-[#A61B55]"
            />
            <span>{agent.enabled ? 'Enabled' : 'Paused'}</span>
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-xs font-medium text-[#665868]">Reply mode</p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {(
              [
                { id: 'auto', title: 'Auto Reply', desc: 'Instant bot responses' },
                { id: 'hybrid', title: 'Auto + Manual', desc: 'Drafts + personal edits' },
                { id: 'manual', title: 'Manual Only', desc: 'Miss Gangamma replies only' },
              ] as const
            ).map((opt) => {
              const active = agent.mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChange({ ...agent, mode: opt.id })}
                  className={`rounded-lg border px-4 py-3 text-left transition ${
                    active
                      ? 'border-[#A61B55] bg-[#F8EEF2]'
                      : 'border-[#E6DFE5] bg-white hover:bg-[#FAF8FA]'
                  }`}
                >
                  <p className={`text-sm font-semibold ${active ? 'text-[#A61B55]' : 'text-[#1E1520]'}`}>
                    {opt.title}
                  </p>
                  <p className="mt-0.5 text-xs text-[#665868]">{opt.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#665868]">
            Default welcome / fallback reply
          </span>
          <textarea
            rows={3}
            maxLength={300}
            value={agent.greeting}
            onChange={(e) => onChange({ ...agent, greeting: e.target.value })}
            className="w-full rounded-lg border border-[#E6DFE5] p-3 text-sm leading-relaxed text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
          />
          <span className="block text-right font-mono text-[11px] text-[#8B7D8D] tabular-nums">
            {agent.greeting.length}/300
          </span>
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#665868]">
            AI assistant instructions
          </span>
          <textarea
            rows={4}
            maxLength={1200}
            value={agent.systemPrompt}
            onChange={(e) => onChange({ ...agent, systemPrompt: e.target.value })}
            className="w-full rounded-lg border border-[#E6DFE5] p-3 text-sm leading-relaxed text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
          />
          <span className="block text-right font-mono text-[11px] text-[#8B7D8D] tabular-nums">
            {agent.systemPrompt.length}/1200
          </span>
        </label>

        <label className="block max-w-xs space-y-1.5">
          <span className="text-xs font-medium text-[#665868]">
            Default photo auto-delete window
          </span>
          <select
            value={agent.autoDeleteDays}
            onChange={(e) => onChange({ ...agent, autoDeleteDays: Number(e.target.value) })}
            className="w-full rounded-lg border border-[#E6DFE5] bg-white px-3 py-2 text-sm text-[#1E1520] focus:border-[#A61B55] focus:outline-none"
          >
            <option value={0}>Off (delete manually only)</option>
            <option value={7}>Delete uploads older than 7 days</option>
            <option value={30}>Delete uploads older than 30 days</option>
            <option value={90}>Delete uploads older than 90 days</option>
          </select>
        </label>

        <div className="flex flex-wrap items-center gap-3 border-t border-[#EFEAF0] pt-5">
          <button
            type="button"
            disabled={saving}
            onClick={() => void onSave()}
            className="inline-flex items-center gap-2 rounded-lg bg-[#A61B55] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'Saving…' : 'Save Settings'}</span>
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F766E]">
              <CheckCircle2 className="h-4 w-4" />
              Saved to Firebase
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
