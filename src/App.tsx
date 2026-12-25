import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  addDoc,
  deleteDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  orderBy,
  limit,
  serverTimestamp,
} from 'firebase/firestore';
import {
  Bot,
  HelpCircle,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquareText,
  Users,
  X,
} from 'lucide-react';
import {
  API_BASE_URL,
  OWNER_EMAIL,
  db,
  formatAuthError,
  listenAuth,
  logout,
  signInEmail,
  signInGoogle,
  sendOwnerVerification,
  testFirestoreConnection,
  verifyOwnerAdmin,
} from './firebase';
import {
  DEFAULT_AGENT,
  type AgentConfig,
  type ConvRow,
  type CustomerRow,
  type FeedbackRow,
  type MsgRow,
  type PhotoRow,
  type TabId,
} from './types';
import { LoginView } from './components/LoginView';
import { OverviewView } from './components/OverviewView';
import { CustomersView } from './components/CustomersView';
import { MediaView } from './components/MediaView';
import { InboxView } from './components/InboxView';
import { FeedbackView } from './components/FeedbackView';
import { AgentView } from './components/AgentView';
import { SetupGuideView } from './components/SetupGuideView';

const NAV_ITEMS: Array<{ id: TabId; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'media', label: 'Photos & Media', icon: ImageIcon },
  { id: 'inbox', label: 'Replies Inbox', icon: MessageCircle },
  { id: 'feedback', label: 'Feedback', icon: MessageSquareText },
  { id: 'agent', label: 'AI Auto-Reply', icon: Bot },
  { id: 'setup', label: 'Setup Guide', icon: HelpCircle },
];

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [isOwner, setIsOwner] = useState(false);
  const [ready, setReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [dbState, setDbState] = useState<'checking' | 'ok' | 'offline' | 'error'>('checking');

  const [tab, setTab] = useState<TabId>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [notice, setNotice] = useState<{ tone: 'info' | 'error' | 'ok'; text: string } | null>(null);

  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  const [photos, setPhotos] = useState<PhotoRow[]>([]);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [runningAutoClean, setRunningAutoClean] = useState(false);
  const [feedback, setFeedback] = useState<FeedbackRow[]>([]);
  const [deletingFeedbackId, setDeletingFeedbackId] = useState<string | null>(null);

  const [conversations, setConversations] = useState<ConvRow[]>([]);
  const [activeConvId, setActiveConvId] = useState('');
  const [messages, setMessages] = useState<MsgRow[]>([]);
  const [replyText, setReplyText] = useState('');
  const [draftingAI, setDraftingAI] = useState(false);
  const [sending, setSending] = useState(false);
  const [lastAISource, setLastAISource] = useState<string | null>(null);

  const [agent, setAgent] = useState<AgentConfig>(DEFAULT_AGENT);
  const [savingAgent, setSavingAgent] = useState(false);
  const [agentSaved, setAgentSaved] = useState(false);

  const showNotice = useCallback((text: string, tone: 'info' | 'error' | 'ok' = 'info') => {
    setNotice({ text, tone });
  }, []);

  useEffect(() => {
    testFirestoreConnection()
      .then((state) => setDbState(state))
      .catch(() => setDbState('error'));

    const unsub = listenAuth(async (u) => {
      setUser(u);
      if (u) {
        const ok = await verifyOwnerAdmin(u);
        setIsOwner(ok);
      } else {
        setIsOwner(false);
      }
      setReady(true);
    });
    return unsub;
  }, []);

  const loadCustomers = useCallback(async () => {
    if (!isOwner) return;
    setLoadingCustomers(true);
    try {
      const [usersSnap, locationsSnap] = await Promise.all([
        getDocs(query(collection(db, 'users'), limit(200))),
        getDocs(query(collection(db, 'locations'), limit(200))).catch(() => null),
      ]);

      const locMap = new Map<string, { lat: number; lng: number; isSharing: boolean; ms: number }>();
      if (locationsSnap) {
        for (const d of locationsSnap.docs) {
          const v = d.data();
          locMap.set(d.id, {
            lat: Number(v.lat || 0),
            lng: Number(v.lng || 0),
            isSharing: Boolean(v.isSharing),
            ms: v.updatedAt?.toMillis?.() ?? 0,
          });
        }
      }

      const rows = await Promise.all(
        usersSnap.docs.map(async (uDoc) => {
          const u = uDoc.data();
          let phone = '';
          let emailVal = '';
          let address = '';
          try {
            const privSnap = await getDoc(doc(db, 'users', uDoc.id, 'private', 'info'));
            if (privSnap.exists()) {
              const p = privSnap.data();
              phone = String(p.phone || '');
              emailVal = String(p.email || '');
              address = String(p.address || '');
            }
          } catch {
            // Leave blank if inaccessible
          }
          const loc = locMap.get(uDoc.id);
          return {
            uid: uDoc.id,
            name: String(u.displayName || 'Customer'),
            role: u.role === 'tailor' ? 'Master Tailor' : 'Customer',
            phone,
            email: emailVal,
            address,
            lat: loc?.lat,
            lng: loc?.lng,
            isSharing: loc?.isSharing,
            locationUpdatedMs: loc?.ms,
            createdAtMs: u.createdAt?.toMillis?.() ?? 0,
          } satisfies CustomerRow;
        }),
      );
      rows.sort((a, b) => b.createdAtMs - a.createdAtMs);
      setCustomers(rows);
    } catch (err) {
      showNotice(
        err instanceof Error ? err.message : 'Could not load customer directory from Firebase.',
        'error',
      );
    } finally {
      setLoadingCustomers(false);
    }
  }, [isOwner, showNotice]);

  useEffect(() => {
    if (!isOwner) return;
    void loadCustomers();

    let userUploads: PhotoRow[] = [];
    let garmentPhotos: PhotoRow[] = [];
    const emitPhotos = () => {
      setPhotos([...userUploads, ...garmentPhotos].sort((a, b) => b.createdAtMs - a.createdAtMs));
    };

    const unsubMedia = onSnapshot(
      query(collection(db, 'userMedia'), limit(150)),
      (snap) => {
        userUploads = snap.docs.map((d) => {
          const v = d.data();
          return {
            id: d.id,
            collectionName: 'userMedia',
            title: String(v.title || 'Customer Upload'),
            ownerLabel: String(v.ownerName || 'Customer'),
            category: String(v.category || 'Blouses'),
            mediaUrl: String(v.mediaUrl || ''),
            mediaType: v.mediaType === 'video' ? 'video' : 'image',
            createdAtMs: v.createdAt?.toMillis?.() ?? 0,
          };
        });
        emitPhotos();
      },
      (err) => showNotice(`Media sync issue: ${err.message}`, 'error'),
    );

    const unsubGarments = onSnapshot(
      query(collection(db, 'garments'), limit(150)),
      (snap) => {
        garmentPhotos = snap.docs
          .filter((d) => d.id !== 'healthcheck_nonexistent')
          .map((d) => {
            const v = d.data();
            return {
              id: d.id,
              collectionName: 'garments',
              title: String(v.title || 'Catalog Item'),
              ownerLabel: String(v.brand || 'Shravani Catalog'),
              category: String(v.category || 'Blouses'),
              mediaUrl: String(v.mediaUrl || ''),
              mediaType: v.mediaType === 'video' ? 'video' : 'image',
              createdAtMs: v.createdAt?.toMillis?.() ?? 0,
            };
          });
        emitPhotos();
      },
      () => {},
    );

    const unsubConv = onSnapshot(
      query(collection(db, 'conversations'), limit(100)),
      (snap) => {
        const list: ConvRow[] = snap.docs
          .map((d) => {
            const v = d.data();
            return {
              id: d.id,
              title: String(v.title || 'Chat'),
              type: v.type === 'broadcast' ? ('broadcast' as const) : ('direct' as const),
              participantA: String(v.participantA || ''),
              participantB: String(v.participantB || ''),
              lastMessage: String(v.lastMessage || ''),
              updatedAtMs: v.updatedAt?.toMillis?.() ?? 0,
            };
          })
          .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
        setConversations(list);
        setActiveConvId((prev) => prev || list[0]?.id || '');
      },
      () => {},
    );

    const unsubFeedback = onSnapshot(
      query(collection(db, 'feedback'), limit(100)),
      (snap) => {
        const list = snap.docs
          .map((d) => {
            const v = d.data();
            return {
              id: d.id,
              name: String(v.name || 'Customer'),
              phone: String(v.phone || ''),
              message: String(v.message || ''),
              rating: Number(v.rating || 5),
              createdAtMs: v.createdAt?.toMillis?.() ?? 0,
            } satisfies FeedbackRow;
          })
          .sort((a, b) => b.createdAtMs - a.createdAtMs);
        setFeedback(list);
      },
      () => {},
    );

    const unsubAgent = onSnapshot(
      doc(db, 'settings', 'aiAgent'),
      (snap) => {
        if (snap.exists()) {
          const v = snap.data() as Partial<AgentConfig>;
          setAgent({
            enabled: v.enabled !== false,
            mode:
              v.mode === 'auto' || v.mode === 'manual' || v.mode === 'hybrid'
                ? v.mode
                : 'hybrid',
            greeting: String(v.greeting || DEFAULT_AGENT.greeting),
            systemPrompt: String(v.systemPrompt || DEFAULT_AGENT.systemPrompt),
            autoDeleteDays: typeof v.autoDeleteDays === 'number' ? v.autoDeleteDays : 0,
          });
        }
      },
      () => {},
    );

    return () => {
      unsubMedia();
      unsubGarments();
      unsubConv();
      unsubFeedback();
      unsubAgent();
    };
  }, [isOwner, loadCustomers, showNotice]);

  useEffect(() => {
    if (!isOwner || !activeConvId) {
      setMessages([]);
      return;
    }
    const q = query(
      collection(db, 'conversations', activeConvId, 'messages'),
      orderBy('createdAt', 'asc'),
      limit(150),
    );
    return onSnapshot(
      q,
      (snap) => {
        setMessages(
          snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              senderId: String(v.senderId || ''),
              senderName: String(v.senderName || 'Guest'),
              type: (v.type as MsgRow['type']) || 'text',
              text: String(v.text || ''),
              mediaUrl: String(v.mediaUrl || ''),
              lat: typeof v.lat === 'number' ? v.lat : 0,
              lng: typeof v.lng === 'number' ? v.lng : 0,
              createdAtMs: v.createdAt?.toMillis?.() ?? 0,
            };
          }),
        );
      },
      () => setMessages([]),
    );
  }, [isOwner, activeConvId]);

  const handleEmailSignIn = async (emailVal: string, passwordVal: string) => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const u = await signInEmail(emailVal, passwordVal);
      const ok = await verifyOwnerAdmin(u);
      setIsOwner(ok);
      if (!ok) {
        if (u.email?.toLowerCase() === OWNER_EMAIL.toLowerCase() && !u.emailVerified) {
          await sendOwnerVerification(u).catch(() => {});
          setAuthError(
            `Verification link sent to ${u.email}. Click the link in your Gmail inbox (then tap "I verified — Open Dashboard"), or use Continue with Google for direct access.`,
          );
        } else {
          setAuthError(`This dashboard is locked to the verified owner account (${OWNER_EMAIL}).`);
        }
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    try {
      const u = await signInGoogle();
      const ok = await verifyOwnerAdmin(u);
      setIsOwner(ok);
      if (!ok) {
        setAuthError(`This dashboard is locked to the owner account (${OWNER_EMAIL}).`);
      }
    } catch (err) {
      setAuthError(formatAuthError(err));
    } finally {
      setAuthBusy(false);
    }
  };

  const handleRecheckVerification = async () => {
    if (!user) return;
    setAuthBusy(true);
    setAuthError(null);
    try {
      const ok = await verifyOwnerAdmin(user);
      setIsOwner(ok);
      if (!ok) {
        setAuthError('Email is not verified yet. Click the link in your inbox, then try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const deletePhotoEverywhere = async (row: PhotoRow) => {
    const key = `${row.collectionName}:${row.id}`;
    setDeletingKey(key);
    try {
      await deleteDoc(doc(db, row.collectionName, row.id));
      if (API_BASE_URL && row.mediaUrl.startsWith('/uploads/')) {
        const filename = row.mediaUrl.split('/').pop();
        if (filename) {
          await fetch(`${API_BASE_URL}/api/upload/${encodeURIComponent(filename)}`, {
            method: 'DELETE',
          }).catch(() => {});
        }
      }
      showNotice(`Deleted "${row.title}" from Firebase.`, 'ok');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not delete photo.', 'error');
    } finally {
      setDeletingKey(null);
    }
  };

  const runAutoDelete = async () => {
    const days = agent.autoDeleteDays;
    if (days <= 0) {
      showNotice('Select an auto-delete window (7, 30, or 90 days) first.', 'info');
      return;
    }
    const cutoff = Date.now() - days * 86_400_000;
    const expired = photos.filter(
      (r) => r.collectionName === 'userMedia' && r.createdAtMs > 0 && r.createdAtMs < cutoff,
    );
    if (expired.length === 0) {
      showNotice(`No customer photos older than ${days} days found.`, 'info');
      return;
    }
    setRunningAutoClean(true);
    try {
      for (const row of expired) {
        await deleteDoc(doc(db, row.collectionName, row.id));
        if (API_BASE_URL && row.mediaUrl.startsWith('/uploads/')) {
          const filename = row.mediaUrl.split('/').pop();
          if (filename) {
            await fetch(`${API_BASE_URL}/api/upload/${encodeURIComponent(filename)}`, {
              method: 'DELETE',
            }).catch(() => {});
          }
        }
      }
      showNotice(`Auto-deleted ${expired.length} photo(s) older than ${days} days.`, 'ok');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Auto-delete failed.', 'error');
    } finally {
      setRunningAutoClean(false);
    }
  };

  const deleteFeedbackItem = async (id: string) => {
    setDeletingFeedbackId(id);
    try {
      await deleteDoc(doc(db, 'feedback', id));
      showNotice('Feedback removed.', 'ok');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not delete feedback.', 'error');
    } finally {
      setDeletingFeedbackId(null);
    }
  };

  const sendReply = async (text: string, senderLabel: string) => {
    if (!user || !activeConvId || !text.trim()) return;
    setSending(true);
    try {
      await addDoc(collection(db, 'conversations', activeConvId, 'messages'), {
        senderId: user.uid,
        senderName: senderLabel.slice(0, 80),
        type: 'text',
        text: text.trim().slice(0, 1500),
        mediaUrl: '',
        lat: 0,
        lng: 0,
        locationLabel: '',
        replyToId: '',
        replyToText: '',
        reaction: '',
        status: 'sent',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await updateDoc(doc(db, 'conversations', activeConvId), {
        lastMessage: text.trim().slice(0, 120),
        lastSenderId: user.uid,
        updatedAt: serverTimestamp(),
      });
      setReplyText('');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Failed to send reply.', 'error');
    } finally {
      setSending(false);
    }
  };

  const generateAIReply = async (sendNow: boolean) => {
    const lastCustomerMsg =
      [...messages].reverse().find((m) => m.senderId !== user?.uid)?.text || 'Customer inquiry';
    setDraftingAI(true);
    let reply = agent.greeting || DEFAULT_AGENT.greeting;
    let sourceLabel = 'Saved Greeting';
    try {
      if (API_BASE_URL) {
        const res = await fetch(`${API_BASE_URL}/api/ai/auto-reply`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customerName: conversations.find((c) => c.id === activeConvId)?.title || 'Customer',
            message: lastCustomerMsg,
            systemPrompt: agent.systemPrompt,
            greeting: agent.greeting,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          reply?: string;
          source?: string;
          failoverUsed?: boolean;
        };
        if (data.reply?.trim()) reply = data.reply.trim();
        sourceLabel =
          data.source === 'gemini'
            ? 'Gemini AI'
            : data.source === 'chatgpt'
              ? 'ChatGPT'
              : 'Saved Greeting';
        if (data.failoverUsed) sourceLabel += ' (failover)';
      }
    } catch {
      // Gracefully fall back to saved greeting when API endpoint is offline
    } finally {
      setDraftingAI(false);
    }

    setLastAISource(sourceLabel);
    if (sendNow) {
      await sendReply(reply, 'Shravani Auto-Reply');
    } else {
      setReplyText(reply);
    }
  };

  const saveAgentSettings = async () => {
    if (!user) return;
    setSavingAgent(true);
    setAgentSaved(false);
    try {
      await setDoc(doc(db, 'settings', 'aiAgent'), {
        enabled: agent.enabled,
        mode: agent.mode,
        greeting: agent.greeting.slice(0, 300),
        systemPrompt: agent.systemPrompt.slice(0, 1200),
        autoDeleteDays: Number(agent.autoDeleteDays || 0),
        updatedBy: user.uid,
        updatedAt: serverTimestamp(),
      });
      setAgentSaved(true);
      showNotice('AI auto-reply settings saved to Firebase.', 'ok');
    } catch (err) {
      showNotice(err instanceof Error ? err.message : 'Could not save settings.', 'error');
    } finally {
      setSavingAgent(false);
    }
  };

  const handleOpenChatWith = (customer: CustomerRow) => {
    const match = conversations.find(
      (c) =>
        c.participantA === customer.uid ||
        c.participantB === customer.uid ||
        c.title.toLowerCase().includes(customer.name.toLowerCase()),
    );
    if (match) {
      setActiveConvId(match.id);
    } else {
      showNotice(`No existing chat with ${customer.name} yet — showing latest inbox threads.`, 'info');
    }
    setTab('inbox');
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F8F7FA] text-sm font-medium text-[#665868]">
        Loading Shravani Admin…
      </div>
    );
  }

  if (!user || !isOwner) {
    return (
      <LoginView
        user={user}
        busy={authBusy}
        authError={authError}
        onEmailSignIn={handleEmailSignIn}
        onGoogleSignIn={handleGoogleSignIn}
        onRecheckVerification={handleRecheckVerification}
      />
    );
  }

  const currentNav = NAV_ITEMS.find((n) => n.id === tab) || NAV_ITEMS[0];

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 border-b border-[#E6DFE5] px-5">
        <img
          src="/slt-logo.jpg"
          alt="Shravani Ladies Tailor"
          className="h-8 w-8 rounded-lg border border-[#E6DFE5] object-cover"
        />
        <span className="font-display text-base font-semibold tracking-tight text-[#1E1520] whitespace-nowrap shrink-0">
          Shravani Admin
        </span>
      </div>

      <nav className="flex-1 space-y-1 p-3" aria-label="Dashboard sections">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          const count =
            item.id === 'customers'
              ? customers.length
              : item.id === 'media'
                ? photos.length
                : item.id === 'inbox'
                  ? conversations.length
                  : item.id === 'feedback'
                    ? feedback.length
                    : null;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm font-medium transition whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-[#F8EEF2] text-[#A61B55]'
                  : 'text-[#524554] hover:bg-[#F3EFF3] hover:text-[#1E1520]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </span>
              {count !== null && (
                <span className="font-mono text-xs text-[#665868] tabular-nums">{count}</span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#E6DFE5] p-4">
        <p className="truncate text-xs font-medium text-[#1E1520]">{user.email}</p>
        <p className="mt-0.5 text-[11px] text-[#665868]">Owner account</p>
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-[#E6DFE5] bg-white px-3 py-2 text-xs font-medium text-[#1E1520] transition hover:border-[#A61B55] hover:text-[#A61B55]"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F8F7FA] text-[#1E1520]">
      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[#E6DFE5] bg-white lg:block lg:sticky lg:top-0 lg:h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/30"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] border-r border-[#E6DFE5] bg-white">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close menu"
              className="absolute right-3 top-4 rounded-md p-1.5 text-[#665868] hover:bg-[#F3EFF3]"
            >
              <X className="h-4 w-4" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#E6DFE5] bg-white/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-lg border border-[#E6DFE5] p-2 text-[#1E1520] hover:bg-[#F8F7FA] lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <p className="text-sm text-[#665868] whitespace-nowrap shrink-0">
              <span>Shravani Admin</span>
              <span className="mx-2 text-[#C2B6C4]">/</span>
              <span className="font-medium text-[#1E1520]">{currentNav.label}</span>
            </p>
          </div>

          <button
            type="button"
            onClick={() => void logout()}
            className="hidden items-center gap-1.5 rounded-lg border border-[#E6DFE5] bg-white px-3 py-1.5 text-xs font-medium text-[#524554] transition hover:border-[#A61B55] hover:text-[#A61B55] sm:inline-flex whitespace-nowrap shrink-0"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </header>

        <main className="mx-auto w-full max-w-[1280px] flex-1 space-y-5 px-4 py-6 sm:px-8 sm:py-8">
          {notice && (
            <div
              role="status"
              className={`flex items-center justify-between gap-4 rounded-lg border px-4 py-3 text-xs ${
                notice.tone === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : notice.tone === 'ok'
                    ? 'border-teal-200 bg-teal-50 text-teal-900'
                    : 'border-[#E6DFE5] bg-white text-[#1E1520]'
              }`}
            >
              <span>{notice.text}</span>
              <button
                type="button"
                onClick={() => setNotice(null)}
                aria-label="Dismiss notice"
                className="rounded p-1 hover:bg-black/5"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {tab === 'overview' && (
            <OverviewView
              customers={customers}
              photos={photos}
              conversations={conversations}
              feedback={feedback}
              loading={loadingCustomers}
              dbState={dbState}
              onNavigate={setTab}
            />
          )}

          {tab === 'customers' && (
            <CustomersView
              customers={customers}
              loading={loadingCustomers}
              onRefresh={loadCustomers}
              onOpenChatWith={handleOpenChatWith}
            />
          )}

          {tab === 'media' && (
            <MediaView
              photos={photos}
              agent={agent}
              deletingKey={deletingKey}
              runningAutoClean={runningAutoClean}
              onChangeAutoDeleteDays={(days) =>
                setAgent((prev) => ({ ...prev, autoDeleteDays: days }))
              }
              onRunAutoDelete={runAutoDelete}
              onDeletePhoto={deletePhotoEverywhere}
            />
          )}

          {tab === 'inbox' && (
            <InboxView
              currentUid={user.uid}
              conversations={conversations}
              activeConvId={activeConvId}
              messages={messages}
              replyText={replyText}
              draftingAI={draftingAI}
              sending={sending}
              lastAISource={lastAISource}
              onSelectConv={setActiveConvId}
              onChangeReplyText={setReplyText}
              onSendManualReply={() => sendReply(replyText, 'Miss Gangamma')}
              onGenerateAI={generateAIReply}
            />
          )}

          {tab === 'feedback' && (
            <FeedbackView
              feedback={feedback}
              deletingId={deletingFeedbackId}
              onDelete={deleteFeedbackItem}
            />
          )}

          {tab === 'agent' && (
            <AgentView
              agent={agent}
              saving={savingAgent}
              saved={agentSaved}
              apiConfigured={Boolean(API_BASE_URL)}
              onChange={(next) => {
                setAgent(next);
                setAgentSaved(false);
              }}
              onSave={saveAgentSettings}
            />
          )}

          {tab === 'setup' && <SetupGuideView />}
        </main>
      </div>
    </div>
  );
}
