import { useMemo, useState } from 'react';
import { Image as ImageIcon, Search, Trash2 } from 'lucide-react';
import type { AgentConfig, PhotoRow } from '../types';

interface MediaViewProps {
  photos: PhotoRow[];
  agent: AgentConfig;
  deletingKey: string | null;
  runningAutoClean: boolean;
  onChangeAutoDeleteDays: (days: number) => void;
  onRunAutoDelete: () => Promise<void>;
  onDeletePhoto: (row: PhotoRow) => Promise<void>;
}

export function MediaView({
  photos,
  agent,
  deletingKey,
  runningAutoClean,
  onChangeAutoDeleteDays,
  onRunAutoDelete,
  onDeletePhoto,
}: MediaViewProps) {
  const [search, setSearch] = useState('');
  const [source, setSource] = useState<'all' | 'userMedia' | 'garments'>('all');
  const [confirmKey, setConfirmKey] = useState<string | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      if (source !== 'all' && p.collectionName !== source) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.ownerLabel.toLowerCase().includes(q)
      );
    });
  }, [photos, search, source]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFE5] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
            Photos &amp; media
          </h1>
          <p className="mt-1 text-sm text-[#665868]">
            Deleting a photo here removes it directly from Firebase Firestore and linked uploads.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Auto-delete window"
            value={agent.autoDeleteDays}
            onChange={(e) => onChangeAutoDeleteDays(Number(e.target.value))}
            className="rounded-lg border border-[#E6DFE5] bg-white px-3 py-2 text-xs font-medium text-[#1E1520] focus:border-[#A61B55] focus:outline-none"
          >
            <option value={0}>Auto-delete: Off</option>
            <option value={7}>Older than 7 days</option>
            <option value={30}>Older than 30 days</option>
            <option value={90}>Older than 90 days</option>
          </select>
          <button
            type="button"
            disabled={runningAutoClean}
            onClick={() => void onRunAutoDelete()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#A61B55] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{runningAutoClean ? 'Cleaning…' : 'Run Auto-Delete'}</span>
          </button>
        </div>
      </div>

      {/* Filter toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#665868]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title, category, or owner…"
            className="w-full rounded-lg border border-[#E6DFE5] bg-white py-2 pl-9 pr-3 text-sm text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[#EEE9EE] p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'userMedia', label: 'Uploads' },
              { id: 'garments', label: 'Catalog' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setSource(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                source === item.id
                  ? 'bg-white text-[#1E1520] shadow-xs'
                  : 'text-[#665868] hover:text-[#1E1520]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[#E6DFE5] bg-white px-6 py-16 text-center text-sm text-[#665868]">
          No photos or videos match this filter in Firebase yet.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filtered.map((row) => {
            const key = `${row.collectionName}:${row.id}`;
            const confirming = confirmKey === key;
            const busy = deletingKey === key;
            const imgBroken = failedImages[key] || !row.mediaUrl;
            const dateText = row.createdAtMs
              ? new Date(row.createdAtMs).toLocaleDateString()
              : 'Recent';

            return (
              <article
                key={key}
                className="flex flex-col overflow-hidden rounded-xl border border-[#E6DFE5] bg-white"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3EFF3]">
                  {row.mediaType === 'video' && row.mediaUrl ? (
                    <video
                      src={row.mediaUrl}
                      controls
                      className="h-full w-full object-cover"
                    />
                  ) : imgBroken ? (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-[#F3EFF3] to-[#E8E0E8] text-[#665868]">
                      <ImageIcon className="h-6 w-6 opacity-60" />
                      <span className="px-3 text-center text-xs">{row.title}</span>
                    </div>
                  ) : (
                    <img
                      src={row.mediaUrl}
                      alt={row.title}
                      referrerPolicy="no-referrer"
                      onError={() => setFailedImages((prev) => ({ ...prev, [key]: true }))}
                      className="h-full w-full object-cover object-top"
                    />
                  )}
                </div>

                <div className="flex flex-1 flex-col justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-semibold text-[#1E1520]">{row.title}</h3>
                    <p className="mt-1 truncate text-xs text-[#665868]">
                      {row.category} · {row.ownerLabel}
                    </p>
                    <p className="mt-0.5 text-[11px] text-[#8B7D8D] tabular-nums">
                      {row.collectionName === 'garments' ? 'Catalog' : 'Customer upload'} ·{' '}
                      {dateText}
                    </p>
                  </div>

                  {confirming ? (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          await onDeletePhoto(row);
                          setConfirmKey(null);
                        }}
                        className="flex-1 rounded-lg bg-[#B91C1C] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#991B1B] disabled:opacity-60"
                      >
                        {busy ? 'Deleting…' : 'Confirm'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmKey(null)}
                        className="rounded-lg border border-[#E6DFE5] bg-white px-3 py-1.5 text-xs font-medium text-[#1E1520] hover:bg-[#F8F7FA]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmKey(key)}
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-red-50/70 px-3 py-1.5 text-xs font-medium text-[#B91C1C] transition hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>Delete photo</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
