import { useState, useEffect, useMemo, useCallback } from 'react';
import type { Strassenverzeichnis, Schadensmeldungen, Schnellmeldung } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';

export function useDashboardData() {
  const [strassenverzeichnis, setStrassenverzeichnis] = useState<Strassenverzeichnis[]>([]);
  const [schadensmeldungen, setSchadensmeldungen] = useState<Schadensmeldungen[]>([]);
  const [schnellmeldung, setSchnellmeldung] = useState<Schnellmeldung[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  const fetchAll = useCallback(async () => {
    setError(null);
    try {
      const [strassenverzeichnisData, schadensmeldungenData, schnellmeldungData] = await Promise.all([
        LivingAppsService.getStrassenverzeichnis(),
        LivingAppsService.getSchadensmeldungen(),
        LivingAppsService.getSchnellmeldung(),
      ]);
      setStrassenverzeichnis(strassenverzeichnisData);
      setSchadensmeldungen(schadensmeldungenData);
      setSchnellmeldung(schnellmeldungData);
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Fehler beim Laden der Daten'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const strassenverzeichnisMap = useMemo(() => {
    const m = new Map<string, Strassenverzeichnis>();
    strassenverzeichnis.forEach(r => m.set(r.record_id, r));
    return m;
  }, [strassenverzeichnis]);

  return { strassenverzeichnis, setStrassenverzeichnis, schadensmeldungen, setSchadensmeldungen, schnellmeldung, setSchnellmeldung, loading, error, fetchAll, strassenverzeichnisMap };
}