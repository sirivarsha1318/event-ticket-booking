import { useState, type FormEvent } from 'react';
import { useAuth } from '../../auth/AuthContext';
import { usePersisted } from '../../lib/usePersisted';
import { brandSwatch as swatch, cardFromInput, paymentsKey, type PaymentMethod } from '../../lib/payments';
import { Badge, Button, Card, EmptyState, ErrorText, Field, Input, cx } from '../../components/ui';
import { Modal } from '../../components/Modal';
import { AccountLayout, SavedNote } from './AccountLayout';

type Method = PaymentMethod;

interface Address {
  name: string;
  street: string;
  city: string;
  zip: string;
  country: string;
}

export function PaymentMethodsPage() {
  const { user } = useAuth();
  const [methods, saveMethods] = usePersisted<Method[]>(paymentsKey(user?.id), []);
  const [address, saveAddress] = usePersisted<Address>(`queue.billing.${user?.id}`, {
    name: user?.name ?? '', street: '', city: '', zip: '', country: '',
  });
  const [draftAddress, setDraftAddress] = useState(address);
  const [adding, setAdding] = useState(false);
  const [saved, setSaved] = useState(false);

  const setDefault = (id: string) => saveMethods(methods.map((m) => ({ ...m, isDefault: m.id === id })));
  const remove = (id: string) => {
    const rest = methods.filter((m) => m.id !== id);
    if (rest.length && !rest.some((m) => m.isDefault)) rest[0] = { ...rest[0], isDefault: true };
    saveMethods(rest);
  };

  return (
    <AccountLayout>
      <div className="space-y-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-3xl font-semibold">Payment methods</h1>
            <p className="mt-1 text-[15px] text-muted">Cards and wallets you can use at checkout</p>
          </div>
          <Button onClick={() => setAdding(true)}>Add payment method</Button>
        </div>

        <p className="rounded-2xl border border-mint/30 bg-mint/5 px-4 py-3 text-xs text-muted">
          Queue confirms bookings instantly and doesn’t charge cards in this version. Only the card brand, last 4 digits and
          expiry are saved, and only in this browser.
        </p>

        <div className="grid gap-5 xl:grid-cols-[1fr_440px]">
          <div className="space-y-3">
            {methods.length === 0 && (
              <EmptyState title="No payment methods" text="Add a card to have it ready for future checkouts." action={<Button variant="secondary" onClick={() => setAdding(true)}>Add payment method</Button>} />
            )}
            {methods.map((m) => (
              <Card key={m.id} className="flex flex-col gap-4 rounded-[28px] p-4 sm:flex-row sm:items-center">
                <div className={cx('flex h-12 w-20 shrink-0 items-end rounded-xl bg-gradient-to-br p-2 text-[10px] font-semibold', swatch[m.brand])}>{m.brand}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-3">
                    <p className="text-lg font-semibold">
                      {m.brand} ending {m.last4}
                    </p>
                    {m.isDefault && <Badge>Default</Badge>}
                  </div>
                  <p className="text-[13px] text-muted">Expires {m.expiry}</p>
                </div>
                <div className="flex gap-2">
                  {!m.isDefault && (
                    <Button size="sm" variant="secondary" onClick={() => setDefault(m.id)}>
                      Set as default
                    </Button>
                  )}
                  <Button size="sm" variant="secondary" onClick={() => remove(m.id)}>
                    Remove
                  </Button>
                </div>
              </Card>
            ))}
          </div>

          <Card className="flex flex-col gap-4 p-6">
            <h2 className="text-xl font-semibold">Billing address</h2>
            <Field label="Name on card">
              <Input value={draftAddress.name} onChange={(e) => setDraftAddress({ ...draftAddress, name: e.target.value })} />
            </Field>
            <Field label="Street address">
              <Input value={draftAddress.street} onChange={(e) => setDraftAddress({ ...draftAddress, street: e.target.value })} placeholder="418 Sunset Blvd" />
            </Field>
            <Field label="City">
              <Input value={draftAddress.city} onChange={(e) => setDraftAddress({ ...draftAddress, city: e.target.value })} placeholder="Los Angeles, CA" />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="ZIP code">
                <Input value={draftAddress.zip} onChange={(e) => setDraftAddress({ ...draftAddress, zip: e.target.value })} placeholder="90028" />
              </Field>
              <Field label="Country">
                <Input value={draftAddress.country} onChange={(e) => setDraftAddress({ ...draftAddress, country: e.target.value })} placeholder="United States" />
              </Field>
            </div>
            <div className="mt-auto flex items-center gap-3 pt-4">
              <Button
                size="lg"
                className="flex-1"
                onClick={() => {
                  saveAddress(draftAddress);
                  setSaved(true);
                  window.setTimeout(() => setSaved(false), 2000);
                }}
              >
                Save address
              </Button>
              <SavedNote show={saved} />
            </div>
          </Card>
        </div>
      </div>

      {adding && (
        <AddCardModal
          onClose={() => setAdding(false)}
          onAdd={(m) => {
            saveMethods([...methods, { ...m, isDefault: methods.length === 0 }]);
            setAdding(false);
          }}
        />
      )}
    </AccountLayout>
  );
}

export function AddCardModal({ onClose, onAdd }: { onClose: () => void; onAdd: (m: Method) => void }) {
  const [number, setNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [error, setError] = useState('');

  function submit(e: FormEvent) {
    e.preventDefault();
    const result = cardFromInput(number, expiry);
    if (typeof result === 'string') return setError(result);
    onAdd(result);
  }

  return (
    <Modal title="Add payment method" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Card number">
          <Input inputMode="numeric" autoComplete="off" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="4242 4242 4242 4242" />
        </Field>
        <Field label="Expiry (MM/YY)">
          <Input value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="08/28" />
        </Field>
        <p className="text-xs text-dim">Only the last 4 digits are kept.</p>
        <ErrorText>{error}</ErrorText>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit">Add card</Button>
        </div>
      </form>
    </Modal>
  );
}
