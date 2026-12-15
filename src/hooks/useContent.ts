/**
 * @module hooks/useContent
 * Non-blocking hook that starts with bundled `src/content/` data on first paint
 * and seamlessly swaps in live Google-Sheet content from `GET /api/content`.
 */
import { useEffect, useState } from 'react';
import { getBundledContent, type ContentApiResponse } from '../core/content-sheet';
import { fetchLiveContent } from '../lib/api-client';

/**
 * Returns live competitions, bulletin announcements, and events without blocking
 * initial render.
 */
export function useContent(): ContentApiResponse {
  const [data, setData] = useState<ContentApiResponse>(getBundledContent);

  useEffect(() => {
    let active = true;
    void fetchLiveContent().then((next) => {
      if (active) setData(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return data;
}
