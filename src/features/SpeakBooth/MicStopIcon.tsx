/**
 * @module features/SpeakBooth/MicStopIcon
 * Morphing microphone ↔ stop-square icon driven by CSS transform & opacity transitions.
 */
import type { ReactElement } from 'react';

interface MicStopIconProps {
  readonly recording: boolean;
  readonly size?: number;
}

/**
 * Renders an SVG icon that morphs from a microphone to a stop square while recording.
 * @param props - Recording state and optional pixel size.
 * @returns The morphing SVG icon.
 */
export function MicStopIcon({ recording, size = 32 }: MicStopIconProps): ReactElement {
  return (
    <svg
      className="sb-mic-morph"
      data-state={recording ? 'stop' : 'mic'}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <rect
        className="sb-morph-mic-head"
        x="9"
        y="3"
        width="6"
        height="11"
        rx="3"
        stroke="currentColor"
        strokeWidth="2"
      />
      <path
        className="sb-morph-mic-stand"
        d="M5 11a7 7 0 0 0 14 0M12 18v3M9 21h6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <rect
        className="sb-morph-stop"
        x="6"
        y="6"
        width="12"
        height="12"
        rx="2.5"
        fill="currentColor"
      />
    </svg>
  );
}
