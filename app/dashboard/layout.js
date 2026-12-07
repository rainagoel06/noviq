import { redirect } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import { getUser } from '@/lib/auth';

export const metadata = { title: 'Dashboard — Noviq' };
export default async function DashLayout({ children }) {
  const user = await getUser();
  if (!user) redirect('/auth');
  return (<div className="shell"><Sidebar user={{ name: user.name, email: user.email }} /><main className="main"><div className="page">{children}</div></main></div>);
}
