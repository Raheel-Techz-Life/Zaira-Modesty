import { requireViewer } from '@/lib/auth';
import { getCustomerOrders, getSavedAddresses } from '@/lib/account';
import AccountView from './account-view';

export const metadata = { title: 'My account | Zaira Modesty' };

export default async function AccountPage() {
  const viewer = await requireViewer('/account');
  const [addresses, orders] = await Promise.all([getSavedAddresses(viewer.id), getCustomerOrders(viewer.id)]);
  return <AccountView viewer={viewer} addresses={addresses} orders={orders} />;
}
