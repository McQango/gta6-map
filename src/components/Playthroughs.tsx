import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { scopes, type Change, type Manager } from '../playthroughs';
import type { JournalProps } from '../companion';
export function Playthroughs({ manager, journal, update }: JournalProps & { manager: Manager }) {
  const { library, change } = manager;
  const [scope, choose] = useState(scopes[0]);
  const [message, report] = useState('');
  const act = (action: Change) =>
    report(
      change(action)
        ? action.type === 'reset'
          ? 'Backup saved in Archive.'
          : 'Saved.'
        : 'Unable to save. Check local storage. Nothing was replaced.',
    );
  function named(type: 'new' | 'copy' | 'rename') {
    const name = prompt(
      'Playthrough name',
      type === 'new' ? 'New playthrough' : library.name + (type === 'copy' ? ' copy' : ''),
    )
      ?.trim()
      .slice(0, 80);
    if (name) act({ type, name });
  }
  return (
    <details>
      <summary>
        <BookOpen size={16} />
        {library.name}
      </summary>
      <small>Active playthrough · export or import below. Imports open as new runs.</small>
      <div className="pair">
        <button onClick={() => named('new')}>New game</button>
        <button onClick={() => named('copy')}>Duplicate</button>
      </div>
      <button onClick={() => named('rename')}>Rename active</button>
      <label>
        Spoiler protection
        <select
          value={journal.spoilers ?? 'standard'}
          onChange={(event) => update({ spoilers: event.target.value as typeof journal.spoilers })}
        >
          <option value="strict">Strict · lock future content</option>
          <option value="standard">Standard · hide until requested</option>
          <option value="off">Off · include future content</option>
        </select>
      </label>
      {library.others
        .filter((r) => !r.archived)
        .map((r) => (
          <section key={r.id}>
            <h4>{r.name}</h4>
            <div className="pair">
              <button onClick={() => act({ type: 'switch', id: r.id })}>Switch</button>
              <button onClick={() => act({ type: 'archive', id: r.id })}>Archive</button>
            </div>
          </section>
        ))}
      <small>Switch to a different run before archiving this one.</small>
      <details>
        <summary>Archive & backups · {library.others.filter((r) => r.archived).length}</summary>
        {library.others
          .filter((r) => r.archived)
          .map((r) => (
            <button key={r.id} onClick={() => act({ type: 'restore', id: r.id })}>
              Restore · {r.name}
            </button>
          ))}
        <p>Restore a copy to the list, then switch to it.</p>
      </details>
      <details>
        <summary>Reset progress</summary>
        <select
          aria-label="Reset scope"
          value={scope}
          onChange={(event) => choose(event.target.value)}
        >
          {scopes.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button
          onClick={() => {
            if (
              confirm(
                'Reset “' +
                  scope +
                  '” for ' +
                  library.name +
                  '? A backup will be archived before clearing progress. Category resets also clear matching notes.',
              )
            )
              act({ type: 'reset', scope });
          }}
        >
          Back up & reset
        </button>
      </details>
      <output>{message}</output>
    </details>
  );
}
