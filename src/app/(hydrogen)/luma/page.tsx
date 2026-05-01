import { redirect } from 'next/navigation';

export default function LumaRootPage() {
  redirect('/events/browse');
}
