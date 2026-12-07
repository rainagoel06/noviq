import Link from 'next/link';
import { redirect } from 'next/navigation';
import AuthForm from '@/components/AuthForm';
import Logo from '@/components/Logo';
import { getUser } from '@/lib/auth';

export const metadata = { title: 'Log in — Noviq' };
export default async function AuthPage({ searchParams }) {
  if (await getUser()) redirect('/dashboard');
  const { mode } = await searchParams;
  return (
    <div className="auth">
      <aside className="auth-side">
        <Link href="/"><Logo /></Link>
        <div><h1>Understand More. Do More.</h1><p>Log in to pick up your summaries, notes, and analyses, or create an account to start your own workspace.</p></div>
        <span className="small muted">Your history is private to your account.</span>
      </aside>
      <div className="auth-main"><div style={{ width: '100%', maxWidth: 400 }}>
        <div style={{ marginBottom: 18 }}><Link href="/" className="small muted">Back to home</Link></div>
        <AuthForm initialMode={mode} />
      </div></div>
    </div>
  );
}
