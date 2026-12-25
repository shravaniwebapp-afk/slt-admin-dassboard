import { useMemo, useState } from 'react';
import { Download, ExternalLink, MapPin, MessageCircle, RefreshCw, Search } from 'lucide-react';
import type { CustomerRow } from '../types';

interface CustomersViewProps {
  customers: CustomerRow[];
  loading: boolean;
  onRefresh: () => Promise<void>;
  onOpenChatWith: (customer: CustomerRow) => void;
}

type FilterKey = 'all' | 'sharing' | 'hasPhone';

export function CustomersView({
  customers,
  loading,
  onRefresh,
  onOpenChatWith,
}: CustomersViewProps) {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterKey>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter((c) => {
      if (filter === 'sharing' && !(c.isSharing && c.lat && c.lng)) return false;
      if (filter === 'hasPhone' && !c.phone) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.role.toLowerCase().includes(q)
      );
    });
  }, [customers, search, filter]);

  const exportCsv = () => {
    const header = ['Name', 'Phone', 'Email', 'Role', 'Sharing Location', 'Latitude', 'Longitude'];
    const escape = (val: string | number | boolean | undefined) =>
      `"${String(val ?? '').replace(/"/g, '""')}"`;
    const rows = filtered.map((c) =>
      [
        c.name,
        c.phone,
        c.email,
        c.role,
        c.isSharing ? 'Yes' : 'No',
        c.lat ?? '',
        c.lng ?? '',
      ]
        .map(escape)
        .join(','),
    );
    const blob = new Blob([[header.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shravani-customers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 border-b border-[#E6DFE5] pb-5 lg:flex-row lg:items-end">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
            Customers
          </h1>
          <p className="mt-1 text-sm text-[#665868]">
            {customers.length} total accounts · name, phone number, email address, and live
            location.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFE5] bg-white px-3.5 py-2 text-xs font-semibold text-[#1E1520] transition hover:bg-[#F8F7FA] whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            disabled={filtered.length === 0}
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#A61B55] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#8C1547] disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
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
            placeholder="Search by name, phone, or email…"
            className="w-full rounded-lg border border-[#E6DFE5] bg-white py-2 pl-9 pr-3 text-sm text-[#1E1520] focus:border-[#A61B55] focus:outline-none focus:ring-2 focus:ring-[#A61B55]/15"
          />
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-[#EEE9EE] p-1">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'sharing', label: 'Live location' },
              { id: 'hasPhone', label: 'With phone' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition whitespace-nowrap shrink-0 ${
                filter === item.id
                  ? 'bg-white text-[#1E1520] shadow-xs'
                  : 'text-[#665868] hover:text-[#1E1520]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-[#E6DFE5] bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#E6DFE5] bg-[#FAF8FA] text-xs font-semibold text-[#665868]">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Phone number</th>
                <th className="px-4 py-3">Email address</th>
                <th className="px-4 py-3">Live location</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAF0]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={6} className="px-4 py-3.5">
                      <div className="h-4 w-full max-w-md animate-pulse rounded bg-[#F0EBF0]" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-sm text-[#665868]">
                    {search || filter !== 'all'
                      ? 'No customers match your current search or filter.'
                      : 'No customers registered in Firebase yet.'}
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr key={c.uid} className="h-12 transition hover:bg-[#FAF8FA]">
                    <td className="px-4 py-3 font-medium text-[#1E1520]">{c.name}</td>
                    <td className="px-4 py-3 font-mono text-xs tabular-nums">
                      {c.phone ? (
                        <a
                          href={`tel:${c.phone}`}
                          className="text-[#0F766E] hover:underline"
                        >
                          {c.phone}
                        </a>
                      ) : (
                        <span className="text-[#8B7D8D]">Not added</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#3C303F]">
                      {c.email || <span className="text-[#8B7D8D]">—</span>}
                    </td>
                    <td className="px-4 py-3">
                      {c.isSharing && c.lat && c.lng ? (
                        <a
                          href={`https://www.google.com/maps?q=${c.lat},${c.lng}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 font-mono text-xs font-medium text-[#0F766E] hover:underline tabular-nums"
                        >
                          <MapPin className="h-3.5 w-3.5 shrink-0" />
                          <span>
                            {c.lat.toFixed(4)}, {c.lng.toFixed(4)}
                          </span>
                          <ExternalLink className="h-3 w-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-xs text-[#8B7D8D]">Not sharing</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#665868]">{c.role}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => onOpenChatWith(c)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#E6DFE5] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1E1520] transition hover:border-[#A61B55] hover:text-[#A61B55] whitespace-nowrap shrink-0"
                      >
                        <MessageCircle className="h-3.5 w-3.5" />
                        <span>Reply</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
