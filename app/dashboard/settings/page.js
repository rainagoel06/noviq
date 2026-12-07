import { getUser } from '@/lib/auth';
import SettingsForm from '@/components/SettingsForm';
export const metadata = { title: 'Settings — Noviq' };
export default async function Page() {
  const u = await getUser();
  return (<><div className="page-head"><h1>Settings</h1><p>Manage your profile and your data.</p></div><SettingsForm user={{ name: u.name, email: u.email }} /></>);
}
