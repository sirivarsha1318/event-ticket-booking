import { useState } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { usePersisted } from '../../lib/usePersisted';
import { Button, Card, Chip, Toggle } from '../../components/ui';
import { AccountLayout, SavedNote } from './AccountLayout';

interface NotificationSettings {
  ticketReminders: boolean;
  orderUpdates: boolean;
  priceDrops: boolean;
  presale: boolean;
  announcements: boolean;
  offers: boolean;
  email: boolean;
  sms: boolean;
  push: boolean;
  frequency: 'instantly' | 'daily' | 'weekly';
  quietHours: boolean;
}

const DEFAULTS: NotificationSettings = {
  ticketReminders: true, orderUpdates: true, priceDrops: true, presale: false, announcements: true, offers: false,
  email: true, sms: true, push: true, frequency: 'instantly', quietHours: true,
};

const TOPICS = [
  ['ticketReminders', 'Ticket reminders', 'A reminder the day before and on the day of the show'],
  ['orderUpdates', 'Order updates', 'Confirmations, receipts and changes to your order'],
  ['priceDrops', 'Price drops on saved events', 'When a saved event gets cheaper'],
  ['presale', 'Presale alerts', 'Early access for artists you follow'],
  ['announcements', 'Artist announcements', 'New tours and dates from artists you follow'],
  ['offers', 'Offers and news', 'Occasional deals from Queue'],
] as const;

export function NotificationsPage() {
  const { user } = useAuth();
  const [stored, save] = usePersisted<NotificationSettings>(`queue.notifications.${user?.id}`, DEFAULTS);
  const [draft, setDraft] = useState(stored);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof NotificationSettings>(key: K, value: NotificationSettings[K]) => setDraft((d) => ({ ...d, [key]: value }));

  const Row = ({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) => (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-[15px]">{label}</p>
        <p className="text-xs text-dim">{hint}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} />
    </div>
  );

  return (
    <AccountLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-semibold">Notifications</h1>
          <p className="mt-1 text-[15px] text-muted">Choose what we tell you about and how</p>
        </div>
        <div className="grid gap-5 xl:grid-cols-[1fr_440px]">
          <Card className="space-y-5 p-6">
            <h2 className="text-xl font-semibold">Notify me about</h2>
            {TOPICS.map(([key, label, hint]) => (
              <Row key={key} label={label} hint={hint} checked={draft[key]} onChange={(v) => set(key, v)} />
            ))}
          </Card>
          <Card className="flex flex-col gap-5 p-6">
            <h2 className="text-xl font-semibold">How we reach you</h2>
            <Row label="Email" hint={user?.email ?? ''} checked={draft.email} onChange={(v) => set('email', v)} />
            <Row label="SMS" hint="To the phone number on your profile" checked={draft.sms} onChange={(v) => set('sms', v)} />
            <Row label="Push notifications" hint="On this device" checked={draft.push} onChange={(v) => set('push', v)} />
            <div>
              <p className="mb-2 text-[13px] text-muted">How often</p>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    ['instantly', 'Instantly'],
                    ['daily', 'Daily digest'],
                    ['weekly', 'Weekly'],
                  ] as const
                ).map(([value, label]) => (
                  <Chip key={value} active={draft.frequency === value} onClick={() => set('frequency', value)}>
                    {label}
                  </Chip>
                ))}
              </div>
            </div>
            <Row label="Quiet hours" hint="10:00 PM to 8:00 AM" checked={draft.quietHours} onChange={(v) => set('quietHours', v)} />
            <div className="mt-auto flex items-center gap-3 pt-4">
              <Button
                size="lg"
                className="flex-1"
                onClick={() => {
                  save(draft);
                  setSaved(true);
                  window.setTimeout(() => setSaved(false), 2000);
                }}
              >
                Save preferences
              </Button>
              <SavedNote show={saved} />
            </div>
          </Card>
        </div>
      </div>
    </AccountLayout>
  );
}
