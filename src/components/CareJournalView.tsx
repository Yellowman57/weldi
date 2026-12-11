import { useMemo, useState } from 'react';
import { Check, Download, RotateCcw } from 'lucide-react';
import type { CareLogEntry, CareLogType, PlantRecord } from '../types/plant';
import { formatShortDate } from '../utils/storage';
import { SpecimenImage } from './SpecimenImage';
import { StatusIndicator } from './StatusIndicator';

interface CareJournalViewProps {
  plants: PlantRecord[];
  logs: CareLogEntry[];
  onLogCare: (plantId: string, type: CareLogType, title: string, notes: string) => void;
  onOpenDossier: (plantId: string) => void;
  onResetStarters: () => void;
}

const LOG_TYPE_LABELS: Record<CareLogType, string> = {
  water: 'Watering',
  diagnosis: 'Diagnosis',
  fertilize: 'Fertilizing',
  mist: 'Misting',
  prune: 'Pruning',
  repot: 'Repotting',
  note: 'Note',
};

export function CareJournalView({
  plants,
  logs,
  onLogCare,
  onOpenDossier,
  onResetStarters,
}: CareJournalViewProps) {
  const [typeFilter, setTypeFilter] = useState<'all' | CareLogType>('all');
  const [plantFilter, setPlantFilter] = useState<string>('all');

  const [selectedPlantId, setSelectedPlantId] = useState<string>(plants[0]?.id ?? '');
  const [entryType, setEntryType] = useState<CareLogType>('note');
  const [entryNotes, setEntryNotes] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  const filteredLogs = useMemo(() => {
    return logs.filter((entry) => {
      if (typeFilter !== 'all' && entry.type !== typeFilter) return false;
      if (plantFilter !== 'all' && entry.plantId !== plantFilter) return false;
      return true;
    });
  }, [logs, typeFilter, plantFilter]);

  const handleAddEntry = (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = selectedPlantId || plants[0]?.id;
    if (!targetId || !entryNotes.trim()) return;
    onLogCare(
      targetId,
      entryType,
      `${LOG_TYPE_LABELS[entryType]} entry`,
      entryNotes.trim()
    );
    setEntryNotes('');
  };

  const handleExportCsv = () => {
    const header = ['Date', 'Plant', 'Type', 'Title', 'Notes'];
    const rows = filteredLogs.map((l) => [
      new Date(l.createdAt).toISOString(),
      l.plantName,
      LOG_TYPE_LABELS[l.type],
      l.title,
      l.notes,
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell ?? '').replaceAll('"', '""')}"`).join(',')
      )
      .join('\n');

    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `folia-care-journal-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="space-y-6">
      {/* Manual Care Logger */}
      {plants.length > 0 && (
        <form
          onSubmit={handleAddEntry}
          className="bg-white border border-[#E2E6E0] rounded-xl p-5 flex flex-col lg:flex-row gap-3 items-stretch lg:items-end"
        >
          <div className="sm:w-56">
            <label htmlFor="journal-plant-select" className="block text-xs font-medium text-[#3D463D] mb-1">
              Plant Specimen
            </label>
            <select
              id="journal-plant-select"
              value={selectedPlantId || plants[0]?.id}
              onChange={(e) => setSelectedPlantId(e.target.value)}
              className="w-full h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg"
            >
              {plants.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.nickname}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:w-40">
            <label htmlFor="journal-type-select" className="block text-xs font-medium text-[#3D463D] mb-1">
              Care Activity
            </label>
            <select
              id="journal-type-select"
              value={entryType}
              onChange={(e) => setEntryType(e.target.value as CareLogType)}
              className="w-full h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg"
            >
              <option value="note">Observation</option>
              <option value="water">Watering</option>
              <option value="fertilize">Fertilizing</option>
              <option value="mist">Misting</option>
              <option value="prune">Pruning</option>
              <option value="repot">Repotting</option>
            </select>
          </div>

          <div className="flex-1">
            <label htmlFor="journal-note-input" className="block text-xs font-medium text-[#3D463D] mb-1">
              Journal Note
            </label>
            <input
              id="journal-note-input"
              type="text"
              value={entryNotes}
              onChange={(e) => setEntryNotes(e.target.value)}
              placeholder="e.g., New aerial root emerging; misted moss pole and wiped leaves"
              maxLength={240}
              className="w-full h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg placeholder:text-[#7A847A]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-1.5 px-4 h-9 text-xs font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
          >
            <Check className="w-3.5 h-3.5" />
            Record Entry
          </button>
        </form>
      )}

      {/* Filter & Export Controls */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F5F2] rounded-lg">
          {(
            [
              { id: 'all', label: 'All Entries' },
              { id: 'diagnosis', label: 'Diagnoses' },
              { id: 'water', label: 'Watering' },
              { id: 'fertilize', label: 'Fertilizing' },
              { id: 'mist', label: 'Misting' },
              { id: 'note', label: 'Notes' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTypeFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                typeFilter === tab.id
                  ? 'bg-white text-[#161B16] shadow-xs'
                  : 'text-[#5A655A] hover:text-[#161B16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={plantFilter}
            onChange={(e) => setPlantFilter(e.target.value)}
            aria-label="Filter journal by plant"
            className="h-9 px-3 text-xs bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16]"
          >
            <option value="all">All Plants</option>
            {plants.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nickname}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            className="inline-flex items-center gap-1.5 px-3 h-9 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors disabled:opacity-40 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Download CSV
          </button>
        </div>
      </div>

      {/* Chronological Ledger */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden">
        {filteredLogs.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-base font-medium text-[#161B16] mb-1">No care entries match</p>
            <p className="text-xs text-[#5A655A]">
              Water a plant, run a leaf diagnosis, or record a manual observation above.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#ECEFE9]">
            {filteredLogs.map((entry) => {
              const plantExists = plants.some((p) => p.id === entry.plantId);
              return (
                <div
                  key={entry.id}
                  className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    {entry.photoUrl && (
                      <div className="w-16 h-12 rounded-lg overflow-hidden bg-[#EEF1EC] border border-[#E2E6E0] shrink-0">
                        <SpecimenImage
                          src={entry.photoUrl}
                          alt={entry.plantName}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A655A] mb-1">
                        <span className="font-medium text-[#1B4332]">
                          {LOG_TYPE_LABELS[entry.type]}
                        </span>
                        <span aria-hidden="true">·</span>
                        {plantExists ? (
                          <button
                            type="button"
                            onClick={() => onOpenDossier(entry.plantId)}
                            className="font-semibold text-[#161B16] hover:underline"
                          >
                            {entry.plantName}
                          </button>
                        ) : (
                          <span className="font-semibold text-[#161B16]">{entry.plantName}</span>
                        )}
                        {entry.healthStatusAtTime && (
                          <>
                            <span aria-hidden="true">·</span>
                            <StatusIndicator status={entry.healthStatusAtTime} compact />
                          </>
                        )}
                      </div>

                      <p className="text-sm font-medium text-[#161B16]">{entry.title}</p>
                      {entry.notes && (
                        <p className="text-xs text-[#4A544A] mt-1 leading-relaxed max-w-2xl">
                          {entry.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  <time
                    dateTime={entry.createdAt}
                    className="text-xs font-mono tabular-nums text-[#5A655A] shrink-0"
                  >
                    {formatShortDate(entry.createdAt)}
                  </time>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer Utility: Restore starter collection */}
      <div className="flex items-center justify-end">
        {!confirmReset ? (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="inline-flex items-center gap-1.5 text-xs text-[#5A655A] hover:text-[#161B16]"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Restore sample specimens
          </button>
        ) : (
          <div className="flex items-center gap-3 text-xs">
            <span className="text-[#4A544A]">Reset collection to the 4 starter specimens?</span>
            <button
              type="button"
              onClick={() => {
                onResetStarters();
                setConfirmReset(false);
              }}
              className="px-3 py-1 bg-[#1B4332] text-white rounded-md font-medium"
            >
              Confirm Reset
            </button>
            <button
              type="button"
              onClick={() => setConfirmReset(false)}
              className="text-[#5A655A] hover:text-[#161B16]"
            >
              Cancel
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
