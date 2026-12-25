import { ExternalLink } from 'lucide-react';
import { DATABASE_ID, OWNER_EMAIL, firebaseConfig } from '../firebase';

export function SetupGuideView() {
  const host = typeof window !== 'undefined' ? window.location.hostname : 'your-site.netlify.app';

  return (
    <div className="max-w-3xl space-y-6">
      <div className="border-b border-[#E6DFE5] pb-5">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-[#1E1520]">
          Hosting &amp; Firebase guide
        </h1>
        <p className="mt-1 text-sm text-[#665868]">
          Quick checklist for hosting this standalone Admin Dashboard folder on Netlify and keeping
          it connected to your Firebase project.
        </p>
      </div>

      <section className="divide-y divide-[#EFEAF0] rounded-xl border border-[#E6DFE5] bg-white">
        <div className="p-5">
          <h2 className="font-display text-sm font-semibold text-[#1E1520]">
            01. Current Firebase connection
          </h2>
          <dl className="mt-3 grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
            <div>
              <dt className="text-[#665868]">Project ID</dt>
              <dd className="mt-0.5 font-mono font-medium text-[#1E1520]">
                {firebaseConfig.projectId}
              </dd>
            </div>
            <div>
              <dt className="text-[#665868]">Database ID</dt>
              <dd className="mt-0.5 font-mono font-medium text-[#1E1520]">{DATABASE_ID}</dd>
            </div>
            <div>
              <dt className="text-[#665868]">Owner email</dt>
              <dd className="mt-0.5 font-mono font-medium text-[#1E1520]">{OWNER_EMAIL}</dd>
            </div>
            <div>
              <dt className="text-[#665868]">Current host</dt>
              <dd className="mt-0.5 font-mono font-medium text-[#1E1520]">{host}</dd>
            </div>
          </dl>
        </div>

        <div className="space-y-2 p-5 text-sm leading-relaxed text-[#3C303F]">
          <h2 className="font-display text-sm font-semibold text-[#1E1520]">
            02. Upload your password &amp; authorized domain
          </h2>
          <p className="text-xs text-[#665868]">
            In Firebase Console → <strong>Authentication → Sign-in method</strong>, enable{' '}
            <strong>Email/Password</strong> and <strong>Google</strong>. Under{' '}
            <strong>Authentication → Users</strong>, add or update the password for{' '}
            <span className="font-mono">{OWNER_EMAIL}</span>. Under{' '}
            <strong>Authentication → Settings → Authorized domains</strong>, add your Netlify domain
            (for example <span className="font-mono">{host}</span>).
          </p>
          <a
            href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/users`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#A61B55] hover:underline"
          >
            <span>Open Firebase Authentication</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="space-y-2 p-5 text-sm leading-relaxed text-[#3C303F]">
          <h2 className="font-display text-sm font-semibold text-[#1E1520]">
            03. Publish Firestore security rules yourself
          </h2>
          <p className="text-xs text-[#665868]">
            The <span className="font-mono">firestore.rules</span> file is included right inside
            this standalone <span className="font-mono">admin-dashboard/</span> folder. Open
            Firebase Console → <strong>Firestore Database → Rules</strong>, paste the contents of{' '}
            <span className="font-mono">firestore.rules</span>, and click <strong>Publish</strong>.
          </p>
          <a
            href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/firestore/rules`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#A61B55] hover:underline"
          >
            <span>Open Firestore Rules</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>

        <div className="space-y-2 p-5 text-sm leading-relaxed text-[#3C303F]">
          <h2 className="font-display text-sm font-semibold text-[#1E1520]">
            04. Deploy to Netlify (drag-and-drop or Git)
          </h2>
          <p className="text-xs text-[#665868]">
            This folder includes <span className="font-mono">netlify.toml</span>,{' '}
            <span className="font-mono">public/_redirects</span>, and a verified production build in{' '}
            <span className="font-mono">dist/</span>. In Netlify, either set Build command to{' '}
            <span className="font-mono">npm run build</span> and Publish directory to{' '}
            <span className="font-mono">dist</span>, or drag-and-drop the built{' '}
            <span className="font-mono">admin-dashboard/dist</span> folder directly into Netlify
            Drop. Optional: set <span className="font-mono">VITE_API_BASE_URL</span> to your hosted
            main backend URL for live Gemini + ChatGPT auto-reply drafting.
          </p>
        </div>
      </section>
    </div>
  );
}
