import React, { useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { ByokModal } from './components/ByokModal';
import { ChatPanel } from './components/chat/ChatPanel';
import { TraceAndFilesPanel } from './components/trace/TraceAndFilesPanel';
import { InspectorPanel } from './components/inspector/InspectorPanel';

export const App: React.FC = () => {
  const [byokOpen, setByokOpen] = useState(false);

  return (
    <div className="flex min-h-screen w-full flex-col bg-slate-950 text-slate-100 lg:h-screen lg:overflow-hidden">
      <HeaderBar onOpenByok={() => setByokOpen(true)} />
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        <div className="h-[75vh] min-h-[420px] lg:h-auto lg:min-h-0 lg:col-span-3">
          <ChatPanel />
        </div>
        <div className="h-[75vh] min-h-[420px] lg:h-auto lg:min-h-0 lg:col-span-5">
          <TraceAndFilesPanel />
        </div>
        <div className="h-[75vh] min-h-[420px] lg:h-auto lg:min-h-0 lg:col-span-4">
          <InspectorPanel />
        </div>
      </main>
      <ByokModal open={byokOpen} onClose={() => setByokOpen(false)} />
    </div>
  );
};
