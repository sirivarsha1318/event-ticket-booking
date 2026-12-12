import { AccountLayout } from './AccountLayout';
import { Card } from '../../components/ui';

const FAQ = [
  ['How do I book tickets?', 'Open an event, choose how many tickets you want, pick your seats on the map, then choose a payment method and confirm. Your ticket appears straight away.'],
  ['Can I cancel a booking?', 'Yes. Go to My tickets and press Cancel on any confirmed booking before the event starts. The tickets are released and the seats go back on sale.'],
  ['Why is the Book button greyed out?', 'The event is either sold out or has already started. Sold-out events may reopen if more seats are added.'],
  ['Is there a booking fee?', 'No. The total is the ticket price multiplied by the number of tickets.'],
  ['How many tickets can I book at once?', 'Up to 10 per booking, and never more than the seats left.'],
];

export function HelpPage() {
  return (
    <AccountLayout>
      <div className="space-y-5">
        <div>
          <h1 className="text-3xl font-semibold">Help center</h1>
          <p className="mt-1 text-[15px] text-muted">Answers to common questions</p>
        </div>
        <Card className="divide-y divide-white/10 px-6">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-5">
              <summary className="cursor-pointer list-none text-[17px] font-medium marker:hidden">
                <span className="mr-3 inline-block text-mint transition group-open:rotate-45">+</span>
                {q}
              </summary>
              <p className="mt-3 pl-7 text-sm text-muted">{a}</p>
            </details>
          ))}
        </Card>
      </div>
    </AccountLayout>
  );
}
