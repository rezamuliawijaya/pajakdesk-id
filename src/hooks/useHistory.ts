import { useEffect, useRef, useState } from 'react';
import type { AppData } from '../types/tax';

const HISTORY_LIMIT = 25;

/**
 * Riwayat undo/redo berbasis cuplikan AppData. Merekam snapshot sebelumnya setiap
 * kali `current` berubah; perubahan yang dipicu undo/redo/reset dilewati agar
 * tidak menciptakan entri riwayat baru.
 */
export function useHistory(current: AppData) {
  const [past, setPast] = useState<AppData[]>([]);
  const [future, setFuture] = useState<AppData[]>([]);
  const prevRef = useRef(current);
  const skipRef = useRef(false);

  useEffect(() => {
    if (prevRef.current !== current) {
      if (!skipRef.current) {
        setPast((p) => [...p, prevRef.current].slice(-HISTORY_LIMIT));
        setFuture([]);
      } else {
        skipRef.current = false;
      }
      prevRef.current = current;
    }
  }, [current]);

  const undo = (): AppData | null => {
    const prev = past[past.length - 1];
    if (!prev) return null;
    setFuture((f) => [current, ...f].slice(0, HISTORY_LIMIT));
    setPast((p) => p.slice(0, -1));
    skipRef.current = true;
    return prev;
  };

  const redo = (): AppData | null => {
    const next = future[0];
    if (!next) return null;
    setPast((p) => [...p, current].slice(-HISTORY_LIMIT));
    setFuture((f) => f.slice(1));
    skipRef.current = true;
    return next;
  };

  /** Buang riwayat (dipakai saat reset/restore agar tidak ada undo menembus). */
  const flush = () => {
    setPast([]);
    setFuture([]);
    skipRef.current = true;
    prevRef.current = current;
  };

  return { undo, redo, flush };
}
