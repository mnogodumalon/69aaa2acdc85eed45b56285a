import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import { enrichSchadensmeldungen } from '@/lib/enrich';
import type { EnrichedSchadensmeldungen } from '@/types/enriched';
import { LivingAppsService } from '@/services/livingAppsService';
import { formatDate } from '@/lib/formatters';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { AlertCircle, Plus, MapPin, AlertTriangle, Calendar, User, ArrowRight, ClipboardList, Wrench, CheckCircle2, XCircle, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatCard } from '@/components/StatCard';
import { SchadensmeldungenDialog } from '@/components/dialogs/SchadensmeldungenDialog';
import { SchnellmeldungDialog } from '@/components/dialogs/SchnellmeldungDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import type { Schadensmeldungen } from '@/types/app';

const STATUS_COLUMNS = [
  {
    key: 'gemeldet',
    label: 'Gemeldet',
    icon: ClipboardList,
    color: 'text-amber-600',
    bg: 'bg-amber-50 dark:bg-amber-950/20',
    border: 'border-amber-200 dark:border-amber-800',
    badge: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-400',
  },
  {
    key: 'in_bearbeitung',
    label: 'In Bearbeitung',
    icon: Wrench,
    color: 'text-blue-600',
    bg: 'bg-blue-50 dark:bg-blue-950/20',
    border: 'border-blue-200 dark:border-blue-800',
    badge: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-400',
  },
  {
    key: 'behoben',
    label: 'Behoben',
    icon: CheckCircle2,
    color: 'text-green-600',
    bg: 'bg-green-50 dark:bg-green-950/20',
    border: 'border-green-200 dark:border-green-800',
    badge: 'bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-400',
  },
  {
    key: 'abgelehnt',
    label: 'Abgelehnt',
    icon: XCircle,
    color: 'text-red-500',
    bg: 'bg-red-50 dark:bg-red-950/20',
    border: 'border-red-200 dark:border-red-800',
    badge: 'bg-red-100 text-red-600 dark:bg-red-900/40 dark:text-red-400',
  },
] as const;

const SEVERITY_COLORS: Record<string, string> = {
  gering: 'bg-green-100 text-green-700',
  mittel: 'bg-yellow-100 text-yellow-700',
  hoch: 'bg-orange-100 text-orange-700',
  kritisch: 'bg-red-100 text-red-700',
};

export default function DashboardOverview() {
  const {
    strassenverzeichnis, schadensmeldungen, schnellmeldung,
    strassenverzeichnisMap,
    loading, error, fetchAll,
  } = useDashboardData();

  const [selectedCard, setSelectedCard] = useState<EnrichedSchadensmeldungen | null>(null);
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [schnellDialogOpen, setSchnellDialogOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [movingId, setMovingId] = useState<string | null>(null);
  const [filterSeverity, setFilterSeverity] = useState<string>('alle');

  const enrichedSchadensmeldungen = useMemo(
    () => enrichSchadensmeldungen(schadensmeldungen, { strassenverzeichnisMap }),
    [schadensmeldungen, strassenverzeichnisMap]
  );

  const filteredMeldungen = useMemo(() => {
    if (filterSeverity === 'alle') return enrichedSchadensmeldungen;
    return enrichedSchadensmeldungen.filter(
      m => m.fields.schweregrad?.key === filterSeverity
    );
  }, [enrichedSchadensmeldungen, filterSeverity]);

  const byStatus = useMemo(() => {
    const map: Record<string, EnrichedSchadensmeldungen[]> = {
      gemeldet: [],
      in_bearbeitung: [],
      behoben: [],
      abgelehnt: [],
    };
    filteredMeldungen.forEach(m => {
      const s = m.fields.status?.key ?? 'gemeldet';
      if (map[s]) map[s].push(m);
      else map['gemeldet'].push(m);
    });
    return map;
  }, [filteredMeldungen]);

  const kritischCount = useMemo(
    () => schadensmeldungen.filter(m => m.fields.schweregrad?.key === 'kritisch').length,
    [schadensmeldungen]
  );

  const offenCount = useMemo(
    () => schadensmeldungen.filter(m => ['gemeldet', 'in_bearbeitung'].includes(m.fields.status?.key ?? 'gemeldet')).length,
    [schadensmeldungen]
  );

  const schnellCount = schnellmeldung.length;

  async function moveToStatus(record: EnrichedSchadensmeldungen, newStatus: string) {
    setMovingId(record.record_id);
    try {
      await LivingAppsService.updateSchadensmeldungenEntry(record.record_id, {
        status: newStatus as unknown as import('@/types/app').LookupValue,
      });
      fetchAll();
    } finally {
      setMovingId(null);
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteSchadensmeldungenEntry(deleteTarget);
    fetchAll();
    setDeleteTarget(null);
    if (selectedCard?.record_id === deleteTarget) setSelectedCard(null);
  }

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Schadensmeldungen</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Übersicht aller Straßenschäden und deren Bearbeitungsstatus</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" size="sm" onClick={() => setSchnellDialogOpen(true)} className="gap-2">
            <Zap size={15} />
            Schnellmeldung
          </Button>
          <Button size="sm" onClick={() => setCreateDialogOpen(true)} className="gap-2">
            <Plus size={15} />
            Neue Meldung
          </Button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard
          title="Gesamt"
          value={String(schadensmeldungen.length)}
          description="Schadensmeldungen"
          icon={<ClipboardList size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Offen"
          value={String(offenCount)}
          description="Gemeldet & in Bearbeitung"
          icon={<Wrench size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Kritisch"
          value={String(kritischCount)}
          description="Dringend zu bearbeiten"
          icon={<AlertTriangle size={18} className={kritischCount > 0 ? 'text-red-500' : 'text-muted-foreground'} />}
        />
        <StatCard
          title="Schnellmeldungen"
          value={String(schnellCount)}
          description="Bürger-Meldungen"
          icon={<Zap size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Severity Filter */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium text-muted-foreground">Filter:</span>
        {['alle', 'gering', 'mittel', 'hoch', 'kritisch'].map(sev => (
          <button
            key={sev}
            onClick={() => setFilterSeverity(sev)}
            className={`px-3 py-1 rounded-full text-xs font-medium transition-all ${
              filterSeverity === sev
                ? 'bg-primary text-primary-foreground shadow-sm'
                : 'bg-muted text-muted-foreground hover:bg-muted/70'
            }`}
          >
            {sev === 'alle' ? 'Alle' : sev.charAt(0).toUpperCase() + sev.slice(1)}
          </button>
        ))}
      </div>

      {/* Kanban Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {STATUS_COLUMNS.map(col => {
          const Icon = col.icon;
          const cards = byStatus[col.key] ?? [];
          return (
            <div key={col.key} className={`rounded-2xl border ${col.border} ${col.bg} p-3 flex flex-col gap-3 min-h-[420px]`}>
              {/* Column Header */}
              <div className="flex items-center justify-between px-1">
                <div className="flex items-center gap-2">
                  <Icon size={15} className={col.color} />
                  <span className="font-semibold text-sm">{col.label}</span>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.badge}`}>{cards.length}</span>
              </div>

              {/* Cards */}
              <div className="flex flex-col gap-2 flex-1">
                {cards.length === 0 && (
                  <div className="flex-1 flex items-center justify-center">
                    <p className="text-xs text-muted-foreground text-center">Keine Meldungen</p>
                  </div>
                )}
                {cards.map(card => (
                  <DamageCard
                    key={card.record_id}
                    card={card}
                    isSelected={selectedCard?.record_id === card.record_id}
                    isMoving={movingId === card.record_id}
                    statusColumns={STATUS_COLUMNS}
                    currentStatus={col.key}
                    onSelect={() => setSelectedCard(prev => prev?.record_id === card.record_id ? null : card)}
                    onMove={moveToStatus}
                    onDelete={() => setDeleteTarget(card.record_id)}
                    onEdit={() => setSelectedCard(card)}
                  />
                ))}
              </div>

              {/* Add to column button */}
              {col.key === 'gemeldet' && (
                <button
                  onClick={() => setCreateDialogOpen(true)}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-muted-foreground hover:text-foreground hover:bg-white/50 dark:hover:bg-white/5 transition-colors border border-dashed border-current/30"
                >
                  <Plus size={13} />
                  Meldung hinzufügen
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Detail Panel */}
      {selectedCard && (
        <DetailPanel
          card={selectedCard}
          strassenverzeichnis={strassenverzeichnis}
          onClose={() => setSelectedCard(null)}
          onDelete={() => setDeleteTarget(selectedCard.record_id)}
          onUpdate={async (fields) => {
            await LivingAppsService.updateSchadensmeldungenEntry(selectedCard.record_id, fields);
            fetchAll();
            setSelectedCard(null);
          }}
        />
      )}

      {/* Schnellmeldungen Preview */}
      {schnellmeldung.length > 0 && (
        <div className="rounded-2xl border bg-card p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Zap size={16} className="text-primary" />
              <h2 className="font-semibold text-sm">Aktuelle Schnellmeldungen</h2>
            </div>
            <Badge variant="secondary">{schnellmeldung.length}</Badge>
          </div>
          <div className="space-y-2">
            {schnellmeldung.slice(0, 5).map(sm => (
              <div key={sm.record_id} className="flex items-center gap-3 p-2 rounded-xl hover:bg-muted/50 transition-colors">
                <div className="w-2 h-2 rounded-full bg-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate">
                    {sm.fields.art_des_schadens?.label ?? 'Unbekannt'}
                    {sm.fields.position ? ` · ${sm.fields.position}` : ''}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">
                    {sm.fields.vorname} {sm.fields.nachname}
                    {sm.fields.beschreibung_kurz ? ` · ${sm.fields.beschreibung_kurz}` : ''}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground shrink-0">{formatDate(sm.createdat)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dialogs */}
      <SchadensmeldungenDialog
        open={createDialogOpen}
        onClose={() => setCreateDialogOpen(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createSchadensmeldungenEntry(fields);
          fetchAll();
        }}
        straßenverzeichnisList={strassenverzeichnis}
        enablePhotoScan={AI_PHOTO_SCAN['Schadensmeldungen']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Schadensmeldungen']}
      />

      <SchnellmeldungDialog
        open={schnellDialogOpen}
        onClose={() => setSchnellDialogOpen(false)}
        onSubmit={async (fields) => {
          await LivingAppsService.createSchnellmeldungEntry(fields);
          fetchAll();
        }}
        straßenverzeichnisList={strassenverzeichnis}
        enablePhotoScan={AI_PHOTO_SCAN['Schnellmeldung']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Schnellmeldung']}
      />

      {selectedCard && (
        <SchadensmeldungenDialog
          open={false}
          onClose={() => {}}
          onSubmit={async () => {}}
          straßenverzeichnisList={strassenverzeichnis}
          enablePhotoScan={AI_PHOTO_SCAN['Schadensmeldungen']}
          enablePhotoLocation={AI_PHOTO_LOCATION['Schadensmeldungen']}
        />
      )}

      <ConfirmDialog
        open={!!deleteTarget}
        title="Meldung löschen"
        description="Soll diese Schadensmeldung wirklich gelöscht werden? Diese Aktion kann nicht rückgängig gemacht werden."
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

// ─── Damage Card ──────────────────────────────────────────────────────────────

interface DamageCardProps {
  card: EnrichedSchadensmeldungen;
  isSelected: boolean;
  isMoving: boolean;
  statusColumns: typeof STATUS_COLUMNS;
  currentStatus: string;
  onSelect: () => void;
  onMove: (card: EnrichedSchadensmeldungen, status: string) => void;
  onDelete: () => void;
  onEdit: () => void;
}

function DamageCard({ card, isSelected, isMoving, statusColumns, currentStatus, onSelect, onMove, onDelete }: DamageCardProps) {
  const severityKey = card.fields.schweregrad?.key ?? '';
  const severityClass = SEVERITY_COLORS[severityKey] ?? 'bg-muted text-muted-foreground';

  const nextStatus = statusColumns.find(
    (_, i) => statusColumns[i - 1]?.key === currentStatus
  );

  return (
    <div
      className={`rounded-xl bg-white dark:bg-card border transition-all cursor-pointer select-none ${
        isSelected
          ? 'border-primary shadow-md ring-1 ring-primary/30'
          : 'border-border hover:border-primary/40 hover:shadow-sm'
      } ${isMoving ? 'opacity-50 pointer-events-none' : ''}`}
      onClick={onSelect}
    >
      <div className="p-3 space-y-2">
        {/* Top row */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-sm leading-tight truncate">
              {card.strasseName || card.fields.hausnummer_bereich || 'Unbekannte Straße'}
            </p>
            {card.strasseName && card.fields.hausnummer_bereich && (
              <p className="text-xs text-muted-foreground truncate">Nr. {card.fields.hausnummer_bereich}</p>
            )}
          </div>
          {severityKey && (
            <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${severityClass}`}>
              {card.fields.schweregrad?.label}
            </span>
          )}
        </div>

        {/* Damage type */}
        {card.fields.schadenstyp && (
          <div className="flex items-center gap-1.5">
            <AlertTriangle size={12} className="text-muted-foreground shrink-0" />
            <span className="text-xs text-muted-foreground">{card.fields.schadenstyp.label}</span>
          </div>
        )}

        {/* Description preview */}
        {card.fields.beschreibung && (
          <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
            {card.fields.beschreibung}
          </p>
        )}

        {/* Footer */}
        <div className="flex items-center justify-between pt-1 border-t border-border/50">
          <div className="flex items-center gap-1.5">
            {card.fields.meldedatum && (
              <div className="flex items-center gap-1">
                <Calendar size={11} className="text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{formatDate(card.fields.meldedatum)}</span>
              </div>
            )}
          </div>
          {nextStatus && (
            <button
              className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 font-medium transition-colors"
              onClick={e => { e.stopPropagation(); onMove(card, nextStatus.key); }}
            >
              <span>{nextStatus.label}</span>
              <ArrowRight size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Expanded detail */}
      {isSelected && (
        <div className="border-t border-border/50 px-3 py-2 space-y-2 bg-muted/30 rounded-b-xl">
          {(card.fields.melder_vorname || card.fields.melder_nachname) && (
            <div className="flex items-center gap-1.5">
              <User size={12} className="text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {[card.fields.melder_vorname, card.fields.melder_nachname].filter(Boolean).join(' ')}
                {card.fields.melder_telefon ? ` · ${card.fields.melder_telefon}` : ''}
              </span>
            </div>
          )}
          {card.fields.gps_position && (
            <div className="flex items-center gap-1.5">
              <MapPin size={12} className="text-muted-foreground" />
              <span className="text-xs text-muted-foreground truncate">
                {card.fields.gps_position.info || `${card.fields.gps_position.lat?.toFixed(5)}, ${card.fields.gps_position.long?.toFixed(5)}`}
              </span>
            </div>
          )}
          {card.fields.fotos && (
            <div className="relative h-24 rounded-lg overflow-hidden">
              <img src={card.fields.fotos} alt="Schadensfoto" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
            </div>
          )}
          <div className="flex gap-2 pt-1">
            {STATUS_COLUMNS.filter(s => s.key !== (card.fields.status?.key ?? 'gemeldet')).map(s => (
              <button
                key={s.key}
                onClick={e => { e.stopPropagation(); onMove(card, s.key); }}
                className={`flex-1 text-xs py-1 rounded-lg font-medium transition-colors ${s.badge} hover:opacity-80`}
              >
                → {s.label}
              </button>
            ))}
          </div>
          <button
            onClick={e => { e.stopPropagation(); onDelete(); }}
            className="w-full text-xs py-1 rounded-lg text-destructive hover:bg-destructive/10 transition-colors"
          >
            Löschen
          </button>
        </div>
      )}
    </div>
  );
}

// ─── Detail Panel ─────────────────────────────────────────────────────────────

interface DetailPanelProps {
  card: EnrichedSchadensmeldungen;
  strassenverzeichnis: import('@/types/app').Strassenverzeichnis[];
  onClose: () => void;
  onDelete: () => void;
  onUpdate: (fields: Partial<Schadensmeldungen['fields']>) => Promise<void>;
}

function DetailPanel({ card, onClose, onDelete }: DetailPanelProps) {
  return (
    <div className="rounded-2xl border bg-card p-5 space-y-4">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-bold text-base">{card.strasseName || 'Schadensmeldung'}</h2>
          {card.fields.hausnummer_bereich && (
            <p className="text-sm text-muted-foreground">Nr. {card.fields.hausnummer_bereich}</p>
          )}
        </div>
        <button onClick={onClose} className="text-muted-foreground hover:text-foreground transition-colors text-sm">
          ✕
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">
        {card.fields.schadenstyp && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Schadenstyp</p>
            <Badge variant="secondary">{card.fields.schadenstyp.label}</Badge>
          </div>
        )}
        {card.fields.schweregrad && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Schweregrad</p>
            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full inline-block ${SEVERITY_COLORS[card.fields.schweregrad.key] ?? 'bg-muted text-muted-foreground'}`}>
              {card.fields.schweregrad.label}
            </span>
          </div>
        )}
        {card.fields.status && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Status</p>
            <Badge variant="outline">{card.fields.status.label}</Badge>
          </div>
        )}
        {card.fields.meldedatum && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Meldedatum</p>
            <p className="font-medium">{formatDate(card.fields.meldedatum)}</p>
          </div>
        )}
        {(card.fields.melder_vorname || card.fields.melder_nachname) && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">Melder</p>
            <p className="font-medium">{[card.fields.melder_vorname, card.fields.melder_nachname].filter(Boolean).join(' ')}</p>
          </div>
        )}
        {card.fields.melder_email && (
          <div>
            <p className="text-xs text-muted-foreground mb-1">E-Mail</p>
            <a href={`mailto:${card.fields.melder_email}`} className="font-medium text-primary hover:underline truncate block">{card.fields.melder_email}</a>
          </div>
        )}
      </div>

      {card.fields.beschreibung && (
        <div>
          <p className="text-xs text-muted-foreground mb-1">Beschreibung</p>
          <p className="text-sm leading-relaxed">{card.fields.beschreibung}</p>
        </div>
      )}

      {card.fields.gps_position && (
        <div>
          <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
            <MapPin size={11} /> GPS-Position
          </p>
          <p className="text-sm">{card.fields.gps_position.info || `${card.fields.gps_position.lat?.toFixed(6)}, ${card.fields.gps_position.long?.toFixed(6)}`}</p>
        </div>
      )}

      {card.fields.fotos && (
        <div className="relative h-48 rounded-xl overflow-hidden">
          <img src={card.fields.fotos} alt="Schadensfoto" className="w-full h-full object-cover" onError={e => { (e.target as HTMLImageElement).style.display = 'none'; }} />
        </div>
      )}

      <div className="flex justify-end">
        <button
          onClick={onDelete}
          className="text-xs text-destructive hover:underline"
        >
          Meldung löschen
        </button>
      </div>
    </div>
  );
}

// ─── Skeleton & Error ─────────────────────────────────────────────────────────

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-96 rounded-2xl" />)}
      </div>
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <AlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
