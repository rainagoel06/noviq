import { getUser } from '@/lib/auth';
import { itemsFor } from '@/lib/db';
import RealtimeDashboard from '@/components/RealtimeDashboard';

export default async function DashboardPage() {
  const user = await getUser();
  const items = user ? itemsFor(user.id) : [];

  return <RealtimeDashboard initialUser={{ name: user?.name, email: user?.email }} initialItems={items} />;
}

