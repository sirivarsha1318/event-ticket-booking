import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, type EventInput } from '../../lib/api';
import { CATEGORIES, type Category, type EventItem } from '../../lib/types';
import { formatCardDate, formatPrice, toLocalInput } from '../../lib/format';
import { EventArt } from '../../components/EventArt';
import { Badge, Button, Card, ErrorText, Field, Input, Select, Spinner, Textarea, Toggle } from '../../components/ui';

interface FormState {
  code: string;
  name: string;
  subtitle: string;
  category: Category;
  startsAt: string; // datetime-local value
  price: string;
  seatsAvailable: string;
  venue: string;
  city: string;
  imageUrl: string;
  description: string;
  featured: boolean;
}

const EMPTY: FormState = {
  code: '', name: '', subtitle: '', category: 'CONCERT', startsAt: '', price: '', seatsAvailable: '',
  venue: '', city: '', imageUrl: '', description: '', featured: false,
};

const fromEvent = (e: EventItem): FormState => ({
  code: e.code, name: e.name, subtitle: e.subtitle ?? '', category: e.category, startsAt: toLocalInput(e.startsAt),
  price: String(e.price), seatsAvailable: String(e.seatsAvailable), venue: e.venue, city: e.city,
  imageUrl: e.imageUrl ?? '', description: e.description ?? '', featured: e.featured,
});

/** Builds the API body. Number/date fields are only converted when filled in, so the API reports what is missing. */
function toInput(f: FormState): Partial<EventInput> {
  const body: Record<string, unknown> = {
    code: f.code, name: f.name, category: f.category, venue: f.venue, city: f.city, featured: f.featured,
    subtitle: f.subtitle.trim() || null, imageUrl: f.imageUrl.trim() || null, description: f.description.trim() || null,
  };
  if (f.startsAt) body.startsAt = new Date(f.startsAt).toISOString();
  if (f.price !== '') body.price = Number(f.price);
  if (f.seatsAvailable !== '') body.seatsAvailable = Number(f.seatsAvailable);
  return body as Partial<EventInput>;
}

export function EventFormPage({ mode }: { mode: 'add' | 'edit' }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState | null>(mode === 'add' ? EMPTY : null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (mode === 'edit') {
      api.getEvent(id).then((res) => setForm(fromEvent(res.event))).catch((err) => setError(err.message));
    }
  }, [mode, id]);

  if (!form) return error ? <ErrorText>{error}</ErrorText> : <Spinner />;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => (f ? { ...f, [key]: value } : f));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!form) return;
    setError('');
    setBusy(true);
    try {
      if (mode === 'add') await api.createEvent(toInput(form) as EventInput);
      else await api.updateEvent(id, toInput(form));
      navigate('/admin/events');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not save the event');
    } finally {
      setBusy(false);
    }
  }

  const preview = {
    name: form.name || 'New event',
    category: form.category,
    imageUrl: form.imageUrl.trim() || null,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold">{mode === 'add' ? 'Add event' : 'Edit event'}</h1>
            <Badge tone="warn">Admin</Badge>
          </div>
          <p className="mt-1 text-sm text-dim">{mode === 'add' ? 'Fill in the details to publish a new event' : `${form.name} · Code ${form.code}`}</p>
        </div>
        <Button variant="secondary" onClick={() => navigate('/admin/events')}>
          Back to events
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <form onSubmit={onSubmit} noValidate>
          <Card className="space-y-5 p-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Event code">
                <Input value={form.code} onChange={(e) => set('code', e.target.value)} placeholder="QE-0001" />
              </Field>
              <Field label="Name">
                <Input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="The Weeknd" />
              </Field>
              <Field label="Subtitle">
                <Input value={form.subtitle} onChange={(e) => set('subtitle', e.target.value)} placeholder="After Hours til Dawn Tour" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <Field label="Category">
                <Select value={form.category} onChange={(e) => set('category', e.target.value as Category)}>
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-[#12151c]">
                      {c}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Starts at">
                <Input type="datetime-local" value={form.startsAt} onChange={(e) => set('startsAt', e.target.value)} />
              </Field>
              <Field label="Price per ticket ($)">
                <Input type="number" min={0} step="0.01" value={form.price} onChange={(e) => set('price', e.target.value)} placeholder="89" />
              </Field>
              <Field label="Seats available">
                <Input type="number" min={0} step={1} value={form.seatsAvailable} onChange={(e) => set('seatsAvailable', e.target.value)} placeholder="240" />
              </Field>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Venue">
                <Input value={form.venue} onChange={(e) => set('venue', e.target.value)} placeholder="SoFi Stadium" />
              </Field>
              <Field label="City">
                <Input value={form.city} onChange={(e) => set('city', e.target.value)} placeholder="Los Angeles" />
              </Field>
              <Field label="Image URL (optional)">
                <Input value={form.imageUrl} onChange={(e) => set('imageUrl', e.target.value)} placeholder="https://…" />
              </Field>
            </div>
            <Field label="Description">
              <Textarea value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What should people know?" />
            </Field>
            <ErrorText>{error}</ErrorText>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Toggle checked={form.featured} onChange={(v) => set('featured', v)} label="Featured event" />
                <div>
                  <p className="text-sm">Featured event</p>
                  <p className="text-xs text-dim">Show in the banner on Discover</p>
                </div>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="secondary" onClick={() => navigate('/admin/events')}>
                  Cancel
                </Button>
                <Button type="submit" disabled={busy}>
                  {busy ? 'Saving…' : mode === 'add' ? 'Create event' : 'Save changes'}
                </Button>
              </div>
            </div>
          </Card>
        </form>

        <Card className="h-fit space-y-3 p-4">
          <p className="text-xs text-muted">Preview</p>
          <Card className="p-3">
            <div className="aspect-[16/9] overflow-hidden rounded-2xl">
              <EventArt event={preview} />
            </div>
            <div className="space-y-1 px-2 pb-2 pt-3">
              <p className="text-[11px] font-semibold text-muted">{form.startsAt ? formatCardDate(new Date(form.startsAt).toISOString()) : 'DATE'}</p>
              <p className="text-lg font-semibold">{preview.name}</p>
              <p className="text-xs text-dim">
                {form.venue || 'Venue'}, {form.city || 'City'}
              </p>
              <p className="pt-2 text-xs text-dim">
                Price <span className="ml-1 text-lg font-semibold text-text">{form.price ? formatPrice(Number(form.price)) : '—'}</span>
              </p>
            </div>
          </Card>
        </Card>
      </div>
    </div>
  );
}
