// Preview only: the real app shell at any size, with sample data. SOS here only changes local state.
// Query: role=operator, busy, unsafe, sending, blocked, many, none, theme=dark
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter } from 'react-router-dom';
import './preview.css';
import { FeedbackProvider } from '../../src/context/FeedbackContext';
import { VoiceContext } from '../../src/context/VoiceContext';
import CallDialog from '../../src/components/layout/CallDialog';
import MicButton from '../../src/components/layout/MicButton';
import MobileBottomNav from '../../src/components/layout/MobileBottomNav';
import SideColumn from '../../src/components/layout/SideColumn';
import Sidebar from '../../src/components/layout/Sidebar';
import StatusStrips from '../../src/components/layout/StatusStrips';

const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get('theme') || 'light';
const guardians = [{ name: 'Ma', phone: '01700000001' }, { name: 'Rafi Ahmed Chowdhury-Rahman', phone: '01700000002' }, { email: 'a.very.long.email.address.for.testing@example.com' }];
const user = { role: query.get('role') || 'commuter' };
const unread = query.has('many') ? 240 : 3;
const nothing = () => {};

function Shell() {
  const [countdown, setCountdown] = useState(null);
  const [call, setCall] = useState(false);
  const [mic, setMic] = useState(true);
  useEffect(() => { if (countdown === null) return undefined; const t = setTimeout(() => setCountdown(countdown > 1 ? countdown - 1 : null), 1000); return () => clearTimeout(t); }, [countdown]);
  const busy = query.has('busy');
  const sos = { countdown, sending: query.has('sending'), isUnsafe: query.has('unsafe'), press: () => setCountdown(countdown === null ? 5 : null) };
  return (
    <VoiceContext.Provider value={{ isListening: mic, setHandsFreeActive: setMic, permissionDenied: query.has('blocked') }}>
      <div className="flex h-[100dvh] overflow-hidden bg-page text-ink">
        <Sidebar user={user} unreadCount={unread} onSignOut={nothing} />
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="bg-surface"><div className="flex h-14 items-center justify-between border-b border-line pl-5 pr-3 text-lead font-bold md:hidden">PathProhori<MicButton className="flex min-h-touch items-center gap-2 px-3 text-small font-semibold text-muted" /></div><StatusStrips isConnected={!busy} hasRide={busy} sosFrom={busy ? 'Rafi Ahmed Chowdhury-Rahman' : null} onOpenSos={nothing} /></header>
          <main className="flex-1 overflow-y-auto p-5"><h1 className="text-title">Home</h1><div className="h-[900px] border-b-4 border-edge text-muted">Page content</div></main>
          <MobileBottomNav user={user} unreadCount={unread} sos={sos} onAskAssistant={nothing} onCall={() => setCall(true)} onSignOut={nothing} />
        </div>
        <SideColumn user={user} sos={sos} onAskAssistant={nothing} onCall={() => setCall(true)} />
        <CallDialog isOpen={call} onClose={() => setCall(false)} guardians={query.has('none') ? [] : guardians} />
      </div>
    </VoiceContext.Provider>
  );
}
createRoot(document.getElementById('root')).render(<MemoryRouter><FeedbackProvider><Shell /></FeedbackProvider></MemoryRouter>);
