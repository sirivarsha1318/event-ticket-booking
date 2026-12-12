import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { api } from '../../lib/api';
import type { Booking } from '../../lib/types';
import { hasStarted } from '../../lib/rules';
import { usePersisted } from '../../lib/usePersisted';
import { Badge, Button, Card, Field, Input, Toggle } from '../../components/ui';
import { AccountLayout, SavedNote } from './AccountLayout';

interface Details {
  phone: string;
  city: string;
}
interface Prefs {
  emailUpdates: boolean;
  smsReminders: boolean;
  presaleAlerts: boolean;
  offers: boolean;
}

export function ProfilePage() {
  const { user } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [details, saveDetails] = usePersisted<Details>(`queue.profile.${user?.id}`, { phone: '', city: '' });
  const [prefs, savePrefs] = usePersisted<Prefs>(`queue.prefs.${user?.id}`, {
    emailUpdates: true,
    smsReminders: true,
    presaleAlerts: false,
    offers: false,
  });
  const [draft, setDraft] = useState(details);
  const [saved, setSaved] = useState(false);
  const phoneRef = useRef<HTMLInputElement>(null);

  useEffect(() => setDraft(details), [details]);
  useEffect(() => {
    api.myBookings().then((res) => setBookings(res.bookings)).catch(() => undefined);
  }, []);

  const stats = useMemo(() => {
    const confirmed = bookings.filter((b) => b.status === 'CONFIRMED');
    return {
      attended: confirmed.filter((b) => hasStarted(b.event)).length,
      upcomingTickets: confirmed.filter((b) => !hasStarted(b.event)).reduce((sum, b) => sum + b.tickets, 0),
      totalBookings: bookings.length,
    };
  }, [bookings]);

  function onSave() {
    saveDetails(draft);
    setSaved(true);
    window.setTimeout(() => setSaved(false), 2000);
  }

  return (
    <AccountLayout>
      <div className="space-y-5">
        <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <div className="h-24 w-24 shrink-0 rounded-full bg-gradient-to-br from-orange to-[#5f9e8f] ring-2 ring-white/20" />
          <div className="flex-1 space-y-2">
            <h1 className="text-3xl font-semibold">{user?.name}</h1>
            <p className="text-[15px] text-muted">{user?.email}</p>
            <Badge>{user?.role === 'ADMIN' ? 'Admin' : 'Member'}</Badge>
          </div>
          <Button variant="secondary" onClick={() => phoneRef.current?.focus()}>
            Edit profile
          </Button>
        </Card>

        <div className="grid gap-5 sm:grid-cols-3">
          {[
            ['Events attended', stats.attended],
            ['Upcoming tickets', stats.upcomingTickets],
            ['Total bookings', stats.totalBookings],
          ].map(([label, value]) => (
            <Card key={label} className="p-5">
              <p className="text-[13px] text-muted">{label}</p>
              <p className="mt-1 text-4xl font-semibold">{value}</p>
            </Card>
          ))}
        </div>

        <div className="grid gap-5 xl:grid-cols-[1fr_440px]">
          <Card className="flex flex-col gap-5 p-6">
            <h2 className="text-xl font-semibold">Personal details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name">
                <Input value={user?.name ?? ''} readOnly aria-readonly title="Name is set when you sign up" />
              </Field>
              <Field label="Email address">
                <Input value={user?.email ?? ''} readOnly aria-readonly title="Email is set when you sign up" />
              </Field>
              <Field label="Phone number">
                <Input ref={phoneRef} value={draft.phone} onChange={(e) => setDraft({ ...draft, phone: e.target.value })} placeholder="+1 555 012 3456" />
              </Field>
              <Field label="City">
                <Input value={draft.city} onChange={(e) => setDraft({ ...draft, city: e.target.value })} placeholder="Los Angeles, CA" />
              </Field>
            </div>
            <div className="mt-auto flex items-center gap-3 pt-4">
              <Button onClick={onSave}>Save changes</Button>
              <Button variant="secondary" onClick={() => setDraft(details)}>
                Cancel
              </Button>
              <SavedNote show={saved} />
            </div>
          </Card>

          <Card className="space-y-5 p-6">
            <h2 className="text-xl font-semibold">Preferences</h2>
            {(
              [
                ['emailUpdates', 'Email updates', 'Order and event updates'],
                ['smsReminders', 'SMS reminders', 'Day-of-show reminders'],
                ['presaleAlerts', 'Presale alerts', 'Early access for artists you follow'],
                ['offers', 'Offers and news', 'Occasional deals from Queue'],
              ] as const
            ).map(([key, label, hint]) => (
              <div key={key} className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-[15px]">{label}</p>
                  <p className="text-xs text-dim">{hint}</p>
                </div>
                <Toggle checked={prefs[key]} onChange={(v) => savePrefs({ ...prefs, [key]: v })} label={label} />
              </div>
            ))}
          </Card>
        </div>
      </div>
    </AccountLayout>
  );
}
