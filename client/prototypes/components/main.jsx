// Preview only. Sample data; never calls the API and is not part of the build.
import React, { useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, Inbox, Phone, Trash2 } from 'lucide-react';
import './preview.css';
import { FeedbackProvider, useConfirm, useToast } from '../../src/context/FeedbackContext';
import Button from '../../src/components/common/Button';
import EmptyState from '../../src/components/common/EmptyState';
import ErrorState from '../../src/components/common/ErrorState';
import Input, { fieldClass } from '../../src/components/common/Input';
import LoadingSpinner from '../../src/components/common/LoadingSpinner';
import Modal from '../../src/components/common/Modal';
import Skeleton from '../../src/components/common/Skeleton';

const start = new URLSearchParams(location.search).get('theme') || 'light';
document.documentElement.dataset.theme = start;

const Part = ({ title, children }) => <section className="space-y-3"><h2 className="text-lead">{title}</h2>{children}</section>;

function Page() {
  const [theme, setTheme] = useState(start);
  const [open, setOpen] = useState(false);
  const [locked, setLocked] = useState(false);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const confirm = useConfirm();
  const flip = () => { const t = theme === 'dark' ? 'light' : 'dark'; document.documentElement.dataset.theme = t; setTheme(t); };
  const remove = async () => { if (await confirm({ title: 'Delete this report?', message: 'It disappears from the danger map for everyone. You cannot undo this.', confirmLabel: 'Delete report', cancelLabel: 'Keep it', danger: true })) toast('Report deleted'); };
  return (
    <main className="mx-auto max-w-5xl px-5 py-8">
      <div className="mb-8 flex items-center justify-between gap-4"><h1 className="text-alert">Components</h1><Button size="sm" variant="secondary" onClick={flip}>{theme === 'dark' ? 'Show light' : 'Show dark'}</Button></div>
      <div className="grid gap-10 md:grid-cols-2">
        <Part title="Buttons"><div className="flex flex-wrap gap-3">
          <Button>Start ride</Button><Button variant="secondary">Not yet</Button><Button variant="ghost">See on map</Button><Button variant="danger" onClick={remove}><Trash2 className="h-5 w-5" />Delete report</Button>
          <Button variant="sos" size="lg"><Phone className="h-5 w-5" />Call 999</Button><Button size="sm">Small</Button><Button disabled>Disabled</Button>
          <Button loadingText="Saving…" loading={busy} onClick={() => { setBusy(true); setTimeout(() => setBusy(false), 2000); }}>Save changes</Button></div></Part>
        <Part title="Fields"><Input label="Destination" placeholder="Area or road" defaultValue="ধানমন্ডি ২৭" hint="Your guardians will see this." /><Input label="Phone" type="tel" defaultValue="0171" error="Enter all 11 digits, like 01712345678." /><Input label="Email" defaultValue="rafi@example.com" disabled /><textarea aria-label="Note" className={fieldClass} rows={2} placeholder="Anything your guardians should know" /></Part>
        <Part title="Dialogs and messages"><div className="flex flex-wrap gap-3"><Button variant="secondary" onClick={() => setOpen(true)}>Open dialog</Button><Button variant="secondary" onClick={() => setLocked(true)}>No Escape</Button><Button variant="secondary" onClick={() => toast('Ride saved')}>Success message</Button><Button variant="secondary" onClick={() => toast('Could not save. Check your connection and try again.', 'error')}>Error message</Button></div></Part>
        <Part title="Loading"><div className="rounded-sheet bg-surface p-4 shadow-raise"><p className="font-semibold">ঢাকা মেট্রো-থ ১৪-২৭৩৬</p><p className="text-small text-muted">Green CNG, Farmgate to Dhanmondi 27</p></div><div className="space-y-2"><Skeleton className="w-2/3" /><Skeleton /><Skeleton className="w-1/2" /></div><LoadingSpinner label="Finding your location" /></Part>
        <div className="rounded-sheet bg-surface p-4 shadow-raise"><EmptyState icon={Inbox} title="No reports near you" message="Nothing has been reported within 800 m in the last 24 hours." action={<Button variant="secondary">Report a danger</Button>} /></div>
        <div className="rounded-sheet bg-surface p-4 shadow-raise"><ErrorState title="Reports did not load" message="The connection dropped. Your ride is still being shared." onRetry={() => toast('Trying again')} /></div>
      </div>
      <Modal isOpen={open} onClose={() => setOpen(false)} title="Add a guardian"><div className="space-y-4"><Input label="Name" /><Input label="Phone" type="tel" /><Button className="w-full" onClick={() => setOpen(false)}><Bell className="h-5 w-5" />Send request</Button></div></Modal>
      <Modal isOpen={locked} onClose={() => setLocked(false)} closeOnEscape={false} title="Escape does nothing here"><Button className="w-full shadow-lg" onClick={() => setLocked(false)}>Close it</Button></Modal>
    </main>
  );
}
createRoot(document.getElementById('root')).render(<FeedbackProvider><Page /></FeedbackProvider>);
