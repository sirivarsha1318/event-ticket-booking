import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../../lib/api';
import { CATEGORIES, type Category, type EventItem } from '../../lib/types';
import { formatCategory, formatDate, formatPrice, formatTime } from '../../lib/format';
import { EventArt } from '../../components/EventArt';
import { Modal } from '../../components/Modal';
import { Badge, Button, Card, Chip, EmptyState, ErrorText, Input, Spinner, cx } from '../../components/ui';

export function ManageEventsPage() {
  const navigate = useNavigate();
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<Category | null>(null);
  const [seatsFor, setSeatsFor] = useState<EventItem | null>(null);
  const [deleting, setDeleting] = useState<EventItem | null>(null);

  // The admin table lists upcoming events (the same list users browse).
  const load = useCallback(() => {
    api
      .listEvents()
      .then((res) => setEvents(res.events))
      .catch((err) => setError(err.message));
  }, []);
  useEffect(load, [load]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (events ?? []).filter(
      (e) => (!category || e.category === category) && (!q || e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q)),
    );
  }, [events, query, category]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold">Manage events</h1>
            <Badge tone="warn">Admin</Badge>
          </div>
          <p className="mt-1 text-sm text-dim">Add, edit or remove events and add seats</p>
        </div>
        <Button onClick={() => navigate('/admin/events/new')}>Add event</Button>
      </div>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
        <Input className="lg:w-80" placeholder="Search events by name or code" value={query} onChange={(e) => setQuery(e.target.value)} aria-label="Search events by name or code" />
        <div className="flex flex-wrap gap-2">
          <Chip active={!category} onClick={() => setCategory(null)}>
            All
          </Chip>
          {CATEGORIES.map((c) => (
            <Chip key={c} active={category === c} onClick={() => setCategory(c)}>
              {formatCategory(c)}
            </Chip>
          ))}
        </div>
      </div>

      <ErrorText>{error}</ErrorText>
      {!events && !error && <Spinner />}
      {events && visible.length === 0 && <EmptyState title="No events" text="No events match. Add one to get started." />}

      {visible.length > 0 && (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="text-[10px] font-semibold tracking-widest text-dim">
              <tr>
                {['EVENT', 'DATE', 'VENUE', 'CATEGORY', 'PRICE', 'SEATS LEFT', ''].map((h) => (
                  <th key={h} className={cx('px-4 py-4', h === '' && 'text-right')}>
                    {h || 'ACTIONS'}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visible.map((e) => (
                <tr key={e.id} className="border-t border-white/5">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <div className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
                        <EventArt event={e} compact />
                      </div>
                      <div>
                        <p className="font-medium">{e.name}</p>
                        <p className="text-xs text-dim">
                          {e.code}
                          {e.subtitle ? ` · ${e.subtitle}` : ''}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p>{formatDate(e.startsAt)}</p>
                    <p className="text-xs text-dim">{formatTime(e.startsAt)}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p>{e.venue}</p>
                    <p className="text-xs text-dim">{e.city}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Badge>{e.category}</Badge>
                  </td>
                  <td className="px-4 py-3 font-semibold">{formatPrice(e.price)}</td>
                  <td className={cx('px-4 py-3', e.seatsAvailable < 100 && 'text-orange-300')}>{e.seatsAvailable}</td>
                  <td className="px-4 py-3">
                    <div className="flex justify-end gap-2">
                      <Link to={`/admin/events/${e.id}/edit`}>
                        <Button size="sm" variant="secondary">
                          Edit
                        </Button>
                      </Link>
                      <Button size="sm" variant="secondary" onClick={() => setSeatsFor(e)}>
                        Add seats
                      </Button>
                      <Button size="sm" variant="danger" onClick={() => setDeleting(e)}>
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {seatsFor && <AddSeatsModal event={seatsFor} onClose={() => setSeatsFor(null)} onDone={() => { setSeatsFor(null); load(); }} />}
      {deleting && <DeleteModal event={deleting} onClose={() => setDeleting(null)} onDone={() => { setDeleting(null); load(); }} />}
    </div>
  );
}

function AddSeatsModal({ event, onClose, onDone }: { event: EventItem; onClose: () => void; onDone: () => void }) {
  const [seats, setSeats] = useState(50);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await api.addSeats(event.id, seats);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add seats');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Add seats" onClose={onClose}>
      <p className="text-sm text-muted">
        {event.name} currently has {event.seatsAvailable} seats available.
      </p>
      <div className="flex flex-wrap gap-2">
        {[10, 50, 100].map((n) => (
          <Chip key={n} active={seats === n} onClick={() => setSeats(n)}>
            +{n}
          </Chip>
        ))}
      </div>
      <Input type="number" min={1} step={1} aria-label="Seats to add" value={Number.isNaN(seats) ? '' : seats} onChange={(e) => setSeats(e.target.valueAsNumber)} />
      <p className="text-xs text-dim">New total: {event.seatsAvailable + (Number.isFinite(seats) ? seats : 0)} seats</p>
      <ErrorText>{error}</ErrorText>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button disabled={busy} onClick={submit}>
          Add seats
        </Button>
      </div>
    </Modal>
  );
}

function DeleteModal({ event, onClose, onDone }: { event: EventItem; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError('');
    try {
      await api.deleteEvent(event.id);
      onDone();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not delete the event');
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title="Delete this event?" onClose={onClose}>
      <p className="text-sm text-muted">
        {event.name} on {formatDate(event.startsAt)} will be permanently removed. This can’t be undone.
      </p>
      <ErrorText>{error}</ErrorText>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="danger" disabled={busy} onClick={submit}>
          Delete event
        </Button>
      </div>
    </Modal>
  );
}
