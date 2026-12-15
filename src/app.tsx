import { useState } from 'react';
import { AddBookView } from './components/add-book-view';
import { BottomNav } from './components/bottom-nav';
import type { Tab } from './components/bottom-nav';
import { ShelfView } from './components/shelf-view';
import { StatsView } from './components/stats-view';
import { TimerView } from './components/timer-view';
import { useLibrary } from './state/library-context';

/** Top-level screens and navigation. */
export function App() {
  const { ready, loadError, saveError, clearSaveError } = useLibrary();
  if (loadError) {
    return (
      <main className="screen">
        <h1>Something's wrong</h1>
        <p className="error">{loadError}</p>
      </main>
    );
  }
  if (!ready) return <div className="loading" aria-busy="true" />;
  return (
    <>
      {saveError && (
        <div className="toast" role="alert">
          <span>{saveError}</span>
          <button type="button" className="btn-text" onClick={clearSaveError}>
            OK
          </button>
        </div>
      )}
      <Screens />
    </>
  );
}

function Screens() {
  const { settings } = useLibrary();
  // Reopen the timer if one was left going when the app was closed.
  const [tab, setTab] = useState<Tab>(() =>
    settings.timer ? 'read' : 'shelf',
  );
  const [adding, setAdding] = useState(false);
  const [readBookId, setReadBookId] = useState<string | null>(null);

  if (adding) {
    return (
      <AddBookView
        onDone={(book) => {
          setAdding(false);
          if (book?.status === 'reading') setReadBookId(book.id);
        }}
      />
    );
  }

  return (
    <div className="app">
      {tab === 'shelf' && (
        <ShelfView
          onAdd={() => setAdding(true)}
          onStartReading={(book) => {
            setReadBookId(book.id);
            setTab('read');
          }}
        />
      )}
      {tab === 'read' && (
        <TimerView
          requestedBookId={readBookId}
          onPickBook={setReadBookId}
          onAddBook={() => setAdding(true)}
        />
      )}
      {tab === 'stats' && <StatsView />}
      <BottomNav
        tab={tab}
        onChange={setTab}
        timerRunning={settings.timer?.runningSince != null}
      />
    </div>
  );
}
