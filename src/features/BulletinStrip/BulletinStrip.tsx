/**
 * @module features/BulletinStrip
 * Renders the "From the bulletin" strip powered by `useContent()`.
 * Hides completely when there are no announcements so zero placeholder rows appear.
 */
import type { ReactElement } from 'react';
import { useContent } from '../../hooks/useContent';
import './bulletin-strip.css';

/**
 * Displays live InteractUp announcements from the published Google Sheet.
 * Returns `null` when the announcements list is empty.
 */
export function BulletinStrip(): ReactElement | null {
  const { announcements } = useContent();
  if (announcements.length === 0) return null;

  return (
    <aside className="bs-strip" aria-label="From the bulletin">
      <div className="bs-head">
        <span className="bs-kicker">From the bulletin</span>
      </div>
      <ul className="bs-list">
        {announcements.map((item) => (
          <li key={item.id} className="bs-item">
            <div className="bs-copy">
              <strong className="bs-title">{item.title}</strong>
              <span className="bs-detail">{item.detail}</span>
            </div>
            {item.href && (
              <a className="bs-link" href={item.href} target="_blank" rel="noopener noreferrer">
                Open →
              </a>
            )}
          </li>
        ))}
      </ul>
    </aside>
  );
}
