import { useCallback, useEffect, useState } from 'react';
import { ChartColumn, ExternalLink, LogOut } from 'lucide-react';
import { SIGNED_OUT_EVENT, api, readUser, signOut } from './api';
import { ErrorBox, Spinner, Toaster } from './components/ui';
import useLoad from './useLoad';
import AudienceScreen from './screens/AudienceScreen';
import ContentScreen from './screens/ContentScreen';
import ItemEditor from './screens/ItemEditor';
import LoginScreen from './screens/LoginScreen';
import ManualScreen from './screens/ManualScreen';
import OverallScreen from './screens/OverallScreen';
import RangesScreen from './screens/RangesScreen';

/** Where the numbers show up. */
const INSIGHTS_URL = 'https://lokgroundtalksmediaa.com/dashboard?tab=Insights';

const TABS = [
  { value: 'ranges', label: 'Ranges' },
  { value: 'content', label: 'Content' },
  { value: 'manual', label: 'Manually edited' },
  { value: 'audience', label: 'Audience' },
  { value: 'overall', label: 'Overall' },
];

export default function App() {
  const [user, setUser] = useState(readUser);

  useEffect(() => {
    const forget = () => setUser(null);
    window.addEventListener(SIGNED_OUT_EVENT, forget);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, forget);
  }, []);

  return (
    <>
      {user ? <Panel user={user} onSignOut={async () => { await signOut(); setUser(null); }} /> : <LoginScreen onSignedIn={setUser} />}
      <Toaster />
    </>
  );
}

const loadSettings = () => api.get('/admin/insights/settings').then((res) => res.data);

/** The signed-in panel: tabs across the top, and an item's editor when one is open. */
function Panel({ user, onSignOut }) {
  const [tab, setTab] = useState('ranges');
  const [editing, setEditing] = useState(null);
  const settings = useLoad(loadSettings);
  const { data, setData } = settings;

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [tab, editing]);

  /** Saves part of the settings and keeps what the server sends back. */
  const save = useCallback(async (patch) => {
    const res = await api.put('/admin/insights/settings', patch);
    setData({ ...data, settings: res.data.settings });
  }, [data, setData]);

  const open = (item) => setEditing({ kind: item.kind, id: item.id, title: item.title });

  const chooseTab = (value) => {
    setEditing(null);
    setTab(value);
  };

  return (
    <div className="min-h-screen">
      <header className="bg-navy text-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent"><ChartColumn className="h-5 w-5" /></span>
            <span className="text-base font-black">LGTM Analytics</span>
          </div>
          <div className="flex items-center gap-1 sm:gap-3">
            <a href={INSIGHTS_URL} target="_blank" rel="noreferrer" className="hidden sm:inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white">
              See Insights <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <span className="hidden md:block text-xs font-semibold text-white/60">{user.name}</span>
            <button type="button" onClick={onSignOut} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-bold text-white/80 hover:bg-white/10 hover:text-white cursor-pointer">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Sign out</span>
            </button>
          </div>
        </div>
        <nav className="mx-auto flex max-w-5xl gap-1 overflow-x-auto no-scrollbar px-2.5">
          {TABS.map((option) => {
            const isActive = option.value === tab && !editing;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => chooseTab(option.value)}
                className={`relative shrink-0 px-3 pb-3 pt-1 text-sm font-bold transition-colors cursor-pointer ${isActive ? 'text-white' : 'text-white/50 hover:text-white/80'}`}
              >
                {option.label}
                {isActive && <span className="absolute inset-x-2 bottom-0 h-[3px] rounded-full bg-accent" />}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-5 pb-24">
        {!data && (settings.error ? <ErrorBox message={settings.error} onRetry={settings.reload} /> : <Spinner />)}
        {data && (editing ? (
          <ItemEditor key={`${editing.kind}-${editing.id}`} target={editing} kinds={data.kinds} onBack={() => setEditing(null)} />
        ) : (
          <>
            {tab === 'ranges' && <RangesScreen data={data} onSave={save} />}
            {tab === 'content' && <ContentScreen onOpen={open} />}
            {tab === 'manual' && <ManualScreen onOpen={open} />}
            {tab === 'audience' && <AudienceScreen data={data} onSave={save} onEditDays={() => setEditing({ kind: 'audience', id: 0, title: 'Audience' })} />}
            {tab === 'overall' && <OverallScreen data={data} onSave={save} />}
          </>
        ))}
      </main>
    </div>
  );
}
