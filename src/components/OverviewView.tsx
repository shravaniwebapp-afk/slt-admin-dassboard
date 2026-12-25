import { ArrowRight, MapPin, MessageCircle, Trash2 } from 'lucide-react';
import type { ConvRow, CustomerRow, FeedbackRow, PhotoRow, TabId } from '../types';

interface OverviewViewProps {
  customers: CustomerRow[];
  photos: PhotoRow[];
  conversations: ConvRow[];
  feedback: FeedbackRow[];
  loading: boolean;
  dbState: 'checking' | 'ok' | 'offline' | 'error';
  onNavigate: (tab: TabId) => void;
}

export function OverviewView({
  customers,
  photos,
  conversations,
  feedback,
  loading,
  dbState,
  onNavigate,
}: OverviewViewProps) {
  const sharingCount = customers.filter((c) => c.isSharing && c.lat && c.lng).length;
  const uploadCount = photos.filter((p) => p.collectionName === 'userMedia').length;
  const avgRating =
    feedback.length > 0
      ? (feedback.reduce((sum, f) => sum + f.rating, 0) / feedback.length).toFixed(1)
      : '—';

  const kpis = [
    { label: 'Registered customers', value: customers.length, note: `${sharingCount} sharing location` },
    { label: 'Photos in Firebase', value: photos.length, note: `${uploadCount} customer uploads` },
    { label: 'Chat threads', value: conversations.length, note: 'Live tailor & customer inbox' },
    { label: 'Customer reviews', value: feedback.length, note: `Avg rating ${avgRating}` },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFE5] pb-6 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
            Studio overview
          </h1>
          <p className="mt-1 text-sm text-[#665868]">
            Connected to Firebase ·{' '}
            <span className={dbState === 'ok' ? 'text-[#0F766E]' : 'text-[#665868]'}>
              {dbState === 'ok'
                ? 'Live sync active'
                : dbState === 'offline'
                  ? 'Offline cache mode'
                  : dbState === 'error'
                    ? 'Check Firestore rules'
                    : 'Checking connection'}
            </span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => onNavigate('inbox')}
            className="inline-flex items-center gap-2 rounded-lg bg-[#A61B55] px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#8C1547] whitespace-nowrap shrink-0"
          >
            <MessageCircle className="h-4 w-4" />
            <span>Open Replies Inbox</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('media')}
            className="inline-flex items-center gap-2 rounded-lg border border-[#E6DFE5] bg-white px-4 py-2 text-sm font-medium text-[#1E1520] transition hover:bg-[#F8F7FA] whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-4 w-4" />
            <span>Manage Photos</span>
          </button>
        </div>
      </div>

      {/* Live KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-[#E6DFE5] bg-white p-5"
          >
            <p className="text-xs font-medium text-[#665868]">{item.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-[#1E1520] tabular-nums">
              {loading ? '—' : item.value}
            </p>
            <p className="mt-1.5 text-xs text-[#665868]">{item.note}</p>
          </div>
        ))}
      </div>

      {/* Two-column summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="overflow-hidden rounded-xl border border-[#E6DFE5] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E6DFE5] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#1E1520]">
              Recent customers
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('customers')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A61B55] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {customers.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[#665868]">
              No customers registered yet. New sign-ups from your main app will appear here.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAF0]">
              {customers.slice(0, 6).map((c) => (
                <div
                  key={c.uid}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm hover:bg-[#FAF8FA]"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#1E1520]">{c.name}</p>
                    <p className="truncate text-xs text-[#665868]">
                      {c.email || 'No email'} ·{' '}
                      <span className="font-mono tabular-nums">{c.phone || 'No phone'}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {c.isSharing && c.lat && c.lng ? (
                      <a
                        href={`https://www.google.com/maps?q=${c.lat},${c.lng}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                      >
                        <MapPin className="h-3.5 w-3.5" />
                        <span>Live map</span>
                      </a>
                    ) : (
                      <span className="text-xs text-[#665868]">{c.role}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-[#E6DFE5] bg-white lg:col-span-5">
          <div className="flex items-center justify-between border-b border-[#E6DFE5] px-5 py-4">
            <h2 className="font-display text-base font-semibold text-[#1E1520]">
              Latest feedback
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('feedback')}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#A61B55] hover:underline whitespace-nowrap shrink-0"
            >
              <span>View all</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {feedback.length === 0 ? (
            <div className="px-5 py-10 text-center text-sm text-[#665868]">
              No customer feedback submitted yet.
            </div>
          ) : (
            <div className="divide-y divide-[#EFEAF0]">
              {feedback.slice(0, 4).map((f) => (
                <div key={f.id} className="space-y-1 px-5 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#1E1520]">{f.name}</span>
                    <span className="font-mono text-[#665868] tabular-nums">{f.rating}/5</span>
                  </div>
                  <p className="line-clamp-2 text-xs leading-relaxed text-[#665868]">
                    {f.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
