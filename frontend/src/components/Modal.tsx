import type { ReactNode } from 'react';
import { Card } from './ui';

export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md" onClick={(e) => e.stopPropagation()}>
        <Card className="space-y-4 bg-[#12151c] p-6">
          <h2 className="text-lg font-semibold">{title}</h2>
          {children}
        </Card>
      </div>
    </div>
  );
}
