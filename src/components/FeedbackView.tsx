import { Phone, Star, Trash2 } from 'lucide-react';
import type { FeedbackRow } from '../types';

interface FeedbackViewProps {
  feedback: FeedbackRow[];
  deletingId: string | null;
  onDelete: (id: string) => Promise<void>;
}

export function FeedbackView({ feedback, deletingId, onDelete }: FeedbackViewProps) {
  return (
    <div className="space-y-5">
      <div className="border-b border-[#E6DFE5] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
          Customer feedback
        </h1>
        <p className="mt-1 text-sm text-[#665868]">
          {feedback.length} submitted review(s) and inquiries from your boutique app.
        </p>
      </div>

      {feedback.length === 0 ? (
        <div className="rounded-xl border border-[#E6DFE5] bg-white px-6 py-16 text-center text-sm text-[#665868]">
          No customer reviews or feedback entries yet.
        </div>
      ) : (
        <div className="divide-y divide-[#EFEAF0] overflow-hidden rounded-xl border border-[#E6DFE5] bg-white">
          {feedback.map((item) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-start"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#665868]">
                  <span className="text-sm font-semibold text-[#1E1520]">{item.name}</span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#1E1520]">
                    <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" />
                    {item.rating}/5
                  </span>
                  {item.phone && (
                    <>
                      <span aria-hidden="true">·</span>
                      <a
                        href={`tel:${item.phone}`}
                        className="inline-flex items-center gap-1 font-mono text-[#0F766E] hover:underline tabular-nums"
                      >
                        <Phone className="h-3 w-3" />
                        {item.phone}
                      </a>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {item.createdAtMs ? new Date(item.createdAtMs).toLocaleDateString() : 'Recent'}
                  </span>
                </div>
                <p className="max-w-3xl text-sm leading-relaxed text-[#3C303F]">{item.message}</p>
              </div>

              <button
                type="button"
                disabled={deletingId === item.id}
                onClick={() => void onDelete(item.id)}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[#E6DFE5] bg-white px-3 py-1.5 text-xs font-medium text-[#665868] transition hover:border-red-200 hover:bg-red-50 hover:text-[#B91C1C] disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>{deletingId === item.id ? 'Removing…' : 'Delete'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
