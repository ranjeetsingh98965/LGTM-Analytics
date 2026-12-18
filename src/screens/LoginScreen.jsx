import { useState } from 'react';
import { ChartColumn } from 'lucide-react';
import { signIn } from '../api';
import { Button, TextBox } from '../components/ui';

/** Sign in with an admin account of the Lok Ground dashboard. */
export default function LoginScreen({ onSignedIn }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      onSignedIn(await signIn(email.trim(), password));
    } catch (failure) {
      setError(failure.message);
      setBusy(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-navy px-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-3xl bg-white p-6 sm:p-8 shadow-2xl">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-white">
          <ChartColumn className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-2xl font-black text-navy">LGTM Analytics</h1>
        <p className="mt-1 text-sm font-medium text-slate-500">Sign in with your Lok Ground admin account.</p>

        <div className="mt-6 space-y-3">
          <TextBox label="Email" type="email" value={email} onChange={setEmail} autoComplete="username" required />
          <TextBox label="Password" type="password" value={password} onChange={setPassword} autoComplete="current-password" required />
        </div>

        {error && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm font-bold text-red-600">{error}</p>}

        <Button type="submit" tone="accent" busy={busy} className="mt-5 w-full py-2.5">Sign in</Button>
      </form>
    </div>
  );
}
