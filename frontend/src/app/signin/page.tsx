'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useRef, useState, type FormEvent } from 'react';
import { Field, Notice, PasswordField } from '../../components/ui';
import { STOREFRONT } from '../../features/home/content';
import { safeNext } from '../../features/session/safe-next';
import { useStore } from '../../features/session/store';
import type { User } from '../../features/types';
import { api, ApiError, errorText } from '../../lib/api';

type Step = 'signin' | 'register' | 'verify' | 'forgot' | 'reset';
const titles: Record<Step, string> = {
  signin: 'Log in to Shagun Shopping', register: 'Create your Shagun Shopping account', verify: 'Check your email', forgot: 'Reset your password', reset: 'Choose a new password',
};

function SignIn() {
  const { signedIn } = useStore();
  const router = useRouter();
  const asked = useSearchParams().get('next');
  const next = safeNext(asked);
  const [step, setStep] = useState<Step>('signin');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<{ text: string; tone: 'good' | 'bad' } | null>(null);
  const [busy, setBusy] = useState(false);
  // Sent again with the emailed code, so the code activates only the password typed here.
  const password = useRef('');
  const go = (to: Step, text?: string) => { setStep(to); setMessage(text ? { text, tone: 'good' } : null); };

  const finish = async ({ user }: { user: User }) => {
    await signedIn(user);
    router.push(next);
  };

  async function resend() {
    setBusy(true);
    setMessage(null);
    try {
      await api('/auth/resend', 'POST', { email });
      setMessage({ text: 'We sent a new code. The old one no longer works.', tone: 'good' });
    } catch (error) {
      setMessage({ text: errorText(error), tone: 'bad' });
    } finally {
      setBusy(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    if (data.password) password.current = data.password;
    const body = { email, ...data };
    setBusy(true);
    setMessage(null);
    try {
      if (step === 'signin') await finish(await api('/auth/login', 'POST', body));
      if (step === 'register') { await api('/auth/register', 'POST', body); go('verify', 'We sent a 6-digit code to your email.'); }
      if (step === 'verify') await finish(await api('/auth/verify', 'POST', { ...body, password: password.current }));
      if (step === 'forgot') { await api('/auth/forgot', 'POST', body); go('reset', 'If that account exists, a code is on its way.'); }
      if (step === 'reset') { await api('/auth/reset', 'POST', body); go('signin', 'Password changed. Log in with the new one.'); }
    } catch (error) {
      if (step === 'signin' && error instanceof ApiError && error.status === 403) setStep('verify');
      setMessage({ text: errorText(error), tone: 'bad' });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-page">
      <img src={STOREFRONT} alt="" />
      <div className="auth">
        <p className="brand">{step === 'register' ? 'Join us' : 'Welcome'}</p>
        <h1>{titles[step]}</h1>
        <Notice tone={message?.tone}>{message?.text}</Notice>
        <form className="stack" onSubmit={submit} key={step}>
          {step === 'register' && <Field label="Name" name="name" autoComplete="name" />}
          {['signin', 'register', 'forgot'].includes(step) && (
            <Field label="Email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          )}
          {(step === 'verify' || step === 'reset') && <Field label="6-digit code" name="code" inputMode="numeric" pattern="\d{6}" autoComplete="one-time-code" />}
          {['signin', 'register', 'reset'].includes(step) && (
            <PasswordField
              label={step === 'reset' ? 'New password' : 'Password'}
              name="password"
              minLength={step === 'signin' ? 1 : 8}
              autoComplete={step === 'signin' ? 'current-password' : 'new-password'}
            />
          )}
          <button className="button dark big" disabled={busy}>
            {{ signin: 'Log in', register: 'Create account', verify: 'Confirm', forgot: 'Send code', reset: 'Change password' }[step]}
          </button>
        </form>
        <p className="row">
          {step === 'signin' ? (
            <>
              <button className="link" onClick={() => go('register')}>Create an account</button>
              <button className="link" onClick={() => go('forgot')}>Forgot password?</button>
            </>
          ) : <button className="link" onClick={() => go('signin')}>Back to log in</button>}
          {step === 'verify' && <button className="link" onClick={resend} disabled={busy}>Resend code</button>}
        </p>
      </div>
    </div>
  );
}

export default function SignInPage() {
  return <Suspense><SignIn /></Suspense>;
}
