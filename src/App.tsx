/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import { CareJournalView } from './components/CareJournalView';
import { CareScheduleView } from './components/CareScheduleView';
import { DiagnoseStudio } from './components/DiagnoseStudio';
import { PlantCollectionView } from './components/PlantCollectionView';
import { PlantDossierModal } from './components/PlantDossierModal';
import type { CareLogEntry, CareLogType, PlantDiagnosis, PlantRecord } from './types/plant';
import {
  computeNextWateringDate,
  getDaysUntil,
  loadLogsFromStorage,
  loadPlantsFromStorage,
  resetStarterCollection,
  saveLogsToStorage,
  savePlantsToStorage,
} from './utils/storage';

type ActiveView = 'diagnose' | 'collection' | 'schedule' | 'journal';

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('diagnose');
  const [plants, setPlants] = useState<PlantRecord[]>(() => loadPlantsFromStorage());
  const [logs, setLogs] = useState<CareLogEntry[]>(() => loadLogsFromStorage());

  const [selectedPlantId, setSelectedPlantId] = useState<string | null>(null);
  const [reDiagnosePlantId, setReDiagnosePlantId] = useState<string | null>(null);
  const [filePickerSignal, setFilePickerSignal] = useState(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    savePlantsToStorage(plants);
  }, [plants]);

  useEffect(() => {
    saveLogsToStorage(logs);
  }, [logs]);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
  };

  const selectedPlant = useMemo(
    () => plants.find((p) => p.id === selectedPlantId) ?? null,
    [plants, selectedPlantId]
  );

  const dueTodayCount = useMemo(
    () => plants.filter((p) => getDaysUntil(p.nextWateringAt) <= 0).length,
    [plants]
  );

  const attentionCount = useMemo(
    () => plants.filter((p) => p.healthStatus !== 'Healthy').length,
    [plants]
  );

  const appendLog = (entry: Omit<CareLogEntry, 'id' | 'createdAt'>) => {
    const newEntry: CareLogEntry = {
      ...entry,
      id: makeId('log'),
      createdAt: new Date().toISOString(),
    };
    setLogs((prev) => [newEntry, ...prev]);
  };

  const handleSaveNewPlant = (
    diagnosis: PlantDiagnosis,
    photoUrl: string,
    nickname: string,
    location: string,
    checkedChecklist: string[],
    markWateredToday: boolean
  ) => {
    const nowIso = new Date().toISOString();
    const freqDays = Math.max(1, diagnosis.wateringSchedule.frequencyDays || 7);
    const lastWateredIso = nowIso;
    const nextWateringIso = computeNextWateringDate(
      lastWateredIso,
      markWateredToday ? freqDays : Math.max(1, Math.floor(freqDays / 2))
    );

    const newPlant: PlantRecord = {
      id: makeId('plant'),
      nickname,
      commonName: diagnosis.commonName,
      botanicalName: diagnosis.botanicalName,
      family: diagnosis.family,
      location,
      photoUrl,
      healthStatus: diagnosis.healthStatus,
      healthSummary: diagnosis.healthSummary,
      detectedIssues: diagnosis.detectedIssues,
      lightSchedule: diagnosis.lightSchedule,
      wateringSchedule: {
        ...diagnosis.wateringSchedule,
        frequencyDays: freqDays,
      },
      soilAndPotNotes: diagnosis.soilAndPotNotes,
      immediateCareChecklist: diagnosis.immediateCareChecklist,
      completedChecklistItems: checkedChecklist,
      petSafety: diagnosis.petSafety,
      lastWateredAt: lastWateredIso,
      nextWateringAt: nextWateringIso,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setPlants((prev) => [newPlant, ...prev]);
    appendLog({
      plantId: newPlant.id,
      plantName: newPlant.nickname,
      type: 'diagnosis',
      title: `Identified ${diagnosis.commonName} (${diagnosis.healthStatus})`,
      notes: diagnosis.healthSummary,
      healthStatusAtTime: diagnosis.healthStatus,
      photoUrl,
    });

    if (markWateredToday) {
      appendLog({
        plantId: newPlant.id,
        plantName: newPlant.nickname,
        type: 'water',
        title: 'Initial watering logged',
        notes: diagnosis.wateringSchedule.moistureRule,
      });
    }

    showToast(`Saved "${newPlant.nickname}" to your collection.`);
  };

  const handleUpdateExistingPlant = (
    plantId: string,
    diagnosis: PlantDiagnosis,
    photoUrl: string,
    checkedChecklist: string[],
    markWateredToday: boolean
  ) => {
    const nowIso = new Date().toISOString();
    const target = plants.find((p) => p.id === plantId);
    if (!target) return;

    const freqDays = Math.max(1, diagnosis.wateringSchedule.frequencyDays || target.wateringSchedule.frequencyDays);

    setPlants((prev) =>
      prev.map((p) => {
        if (p.id !== plantId) return p;
        return {
          ...p,
          photoUrl,
          healthStatus: diagnosis.healthStatus,
          healthSummary: diagnosis.healthSummary,
          detectedIssues: diagnosis.detectedIssues,
          lightSchedule: diagnosis.lightSchedule,
          wateringSchedule: {
            ...diagnosis.wateringSchedule,
            frequencyDays: freqDays,
          },
          soilAndPotNotes: diagnosis.soilAndPotNotes,
          immediateCareChecklist: diagnosis.immediateCareChecklist,
          completedChecklistItems: checkedChecklist,
          lastWateredAt: markWateredToday ? nowIso : p.lastWateredAt,
          nextWateringAt: markWateredToday
            ? computeNextWateringDate(nowIso, freqDays)
            : p.nextWateringAt,
          updatedAt: nowIso,
        };
      })
    );

    appendLog({
      plantId: target.id,
      plantName: target.nickname,
      type: 'diagnosis',
      title: `Photo check-in (${diagnosis.healthStatus})`,
      notes: diagnosis.healthSummary,
      healthStatusAtTime: diagnosis.healthStatus,
      photoUrl,
    });

    if (markWateredToday) {
      appendLog({
        plantId: target.id,
        plantName: target.nickname,
        type: 'water',
        title: 'Watered during check-in',
        notes: diagnosis.wateringSchedule.moistureRule,
      });
    }

    showToast(`Updated health dossier for "${target.nickname}".`);
  };

  const handleLogCare = (plantId: string, type: CareLogType, title: string, notes: string) => {
    const target = plants.find((p) => p.id === plantId);
    if (!target) return;

    const nowIso = new Date().toISOString();
    setPlants((prev) =>
      prev.map((p) => {
        if (p.id !== plantId) return p;
        if (type === 'water') {
          return {
            ...p,
            lastWateredAt: nowIso,
            nextWateringAt: computeNextWateringDate(nowIso, p.wateringSchedule.frequencyDays),
            updatedAt: nowIso,
          };
        }
        if (type === 'fertilize') {
          return { ...p, lastFertilizedAt: nowIso, updatedAt: nowIso };
        }
        if (type === 'mist') {
          return { ...p, lastMistedAt: nowIso, updatedAt: nowIso };
        }
        return { ...p, updatedAt: nowIso };
      })
    );

    appendLog({
      plantId: target.id,
      plantName: target.nickname,
      type,
      title,
      notes,
    });

    showToast(`${title} for "${target.nickname}".`);
  };

  const handleWaterPlant = (plantId: string) => {
    const target = plants.find((p) => p.id === plantId);
    if (!target) return;
    handleLogCare(
      plantId,
      'water',
      'Watered specimen',
      target.wateringSchedule.moistureRule
    );
  };

  const handleFertilizePlant = (plantId: string) => {
    const target = plants.find((p) => p.id === plantId);
    if (!target) return;
    handleLogCare(
      plantId,
      'fertilize',
      'Fertilized specimen',
      `Applied nutrients (${target.wateringSchedule.fertilizingSeason}).`
    );
  };

  const handleUpdatePlantMeta = (
    plantId: string,
    updates: { nickname: string; location: string; frequencyDays: number }
  ) => {
    setPlants((prev) =>
      prev.map((p) => {
        if (p.id !== plantId) return p;
        return {
          ...p,
          nickname: updates.nickname,
          location: updates.location,
          wateringSchedule: {
            ...p.wateringSchedule,
            frequencyDays: updates.frequencyDays,
            cadenceLabel: `Every ${updates.frequencyDays} days`,
          },
          nextWateringAt: computeNextWateringDate(p.lastWateredAt, updates.frequencyDays),
          updatedAt: new Date().toISOString(),
        };
      })
    );
    showToast('Updated care schedule.');
  };

  const handleToggleChecklist = (plantId: string, step: string) => {
    setPlants((prev) =>
      prev.map((p) => {
        if (p.id !== plantId) return p;
        const exists = p.completedChecklistItems.includes(step);
        return {
          ...p,
          completedChecklistItems: exists
            ? p.completedChecklistItems.filter((item) => item !== step)
            : [...p.completedChecklistItems, step],
          updatedAt: new Date().toISOString(),
        };
      })
    );
  };

  const handleDeletePlant = (plantId: string) => {
    const target = plants.find((p) => p.id === plantId);
    setPlants((prev) => prev.filter((p) => p.id !== plantId));
    setSelectedPlantId(null);
    if (target) {
      showToast(`Removed "${target.nickname}" from collection.`);
    }
  };

  const handleReDiagnosePlant = (plantId: string) => {
    setReDiagnosePlantId(plantId);
    setActiveView('diagnose');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrimaryIdentifyClick = () => {
    setActiveView('diagnose');
    setFilePickerSignal((n) => n + 1);
  };

  const handleResetStarters = () => {
    const restored = resetStarterCollection();
    setPlants(restored.plants);
    setLogs(restored.logs);
    showToast('Restored starter specimens and sample care logs.');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F6F7F5] text-[#161B16]">
      {/* Strict 3-Zone Top Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-xs border-b border-[#E2E6E0]">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('diagnose')}
            className="font-display text-2xl font-medium tracking-tight text-[#161B16] whitespace-nowrap shrink-0 focus:outline-none"
          >
            Folia
          </button>

          {/* Zone 2: 4 concise single-line nav links */}
          <nav
            aria-label="Primary sections"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {(
              [
                { id: 'diagnose', label: 'Diagnose' },
                { id: 'collection', label: 'Collection' },
                { id: 'schedule', label: 'Schedule' },
                { id: 'journal', label: 'Journal' },
              ] as const
            ).map((item) => {
              const isActive = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveView(item.id)}
                  className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'border-[#1B4332] text-[#161B16]'
                      : 'border-transparent text-[#5A655A] hover:text-[#161B16]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={handlePrimaryIdentifyClick}
              className="px-4 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
            >
              Identify Plant
            </button>
          </div>
        </div>

        {/* Mobile navigation row */}
        <nav
          aria-label="Mobile sections"
          className="md:hidden border-t border-[#ECEFE9] px-4 flex items-center justify-between gap-2 overflow-x-auto"
        >
          {(
            [
              { id: 'diagnose', label: 'Diagnose' },
              { id: 'collection', label: 'Collection' },
              { id: 'schedule', label: 'Schedule' },
              { id: 'journal', label: 'Journal' },
            ] as const
          ).map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                className={`py-2.5 px-2 text-xs font-medium border-b-2 whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-[#1B4332] text-[#161B16]'
                    : 'border-transparent text-[#5A655A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Operational Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => setActiveView('collection')}
            className="text-left bg-white border border-[#E2E6E0] rounded-xl px-4 py-3.5 hover:border-[#BFC9BC] transition-colors"
          >
            <p className="text-xs text-[#5A655A]">Saved Specimens</p>
            <p className="text-2xl font-medium font-mono tabular-nums text-[#161B16] mt-0.5">
              {plants.length}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('schedule')}
            className="text-left bg-white border border-[#E2E6E0] rounded-xl px-4 py-3.5 hover:border-[#BFC9BC] transition-colors"
          >
            <p className="text-xs text-[#5A655A]">Watering Due Today</p>
            <p
              className={`text-2xl font-medium font-mono tabular-nums mt-0.5 ${
                dueTodayCount > 0 ? 'text-[#B45309]' : 'text-[#1B4332]'
              }`}
            >
              {dueTodayCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('collection')}
            className="text-left bg-white border border-[#E2E6E0] rounded-xl px-4 py-3.5 hover:border-[#BFC9BC] transition-colors"
          >
            <p className="text-xs text-[#5A655A]">Flagged for Attention</p>
            <p
              className={`text-2xl font-medium font-mono tabular-nums mt-0.5 ${
                attentionCount > 0 ? 'text-[#B45309]' : 'text-[#1B4332]'
              }`}
            >
              {attentionCount}
            </p>
          </button>

          <button
            type="button"
            onClick={() => setActiveView('journal')}
            className="text-left bg-white border border-[#E2E6E0] rounded-xl px-4 py-3.5 hover:border-[#BFC9BC] transition-colors"
          >
            <p className="text-xs text-[#5A655A]">Care Journal Entries</p>
            <p className="text-2xl font-medium font-mono tabular-nums text-[#161B16] mt-0.5">
              {logs.length}
            </p>
          </button>
        </div>

        {activeView === 'diagnose' && (
          <>
            <DiagnoseStudio
              plants={plants}
              preselectedPlantId={reDiagnosePlantId}
              triggerFilePickerSignal={filePickerSignal}
              onSaveNewPlant={handleSaveNewPlant}
              onUpdateExistingPlant={handleUpdateExistingPlant}
              onClearPreselectedPlant={() => setReDiagnosePlantId(null)}
            />

            {/* Preview of Greenhouse Collection below the Diagnostic Studio */}
            <div className="pt-4 space-y-4">
              <div className="flex items-baseline justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-medium text-[#161B16]">Your Plant Collection</h2>
                  <p className="text-xs text-[#5A655A] mt-0.5">
                    Click any specimen to inspect its full schedule, checklist, and care history
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveView('schedule')}
                  className="text-xs font-medium text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
                >
                  Open Watering Calendar
                </button>
              </div>
              <PlantCollectionView
                plants={plants}
                onWaterPlant={handleWaterPlant}
                onOpenDossier={(id) => setSelectedPlantId(id)}
                onReDiagnosePlant={handleReDiagnosePlant}
                onGoToDiagnose={handlePrimaryIdentifyClick}
              />
            </div>
          </>
        )}

        {activeView === 'collection' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-medium text-[#161B16]">My Plant Collection</h1>
              <p className="text-sm text-[#5A655A] mt-1">
                Monitor leaf health, adjust custom watering rhythms, and log care actions.
              </p>
            </div>
            <PlantCollectionView
              plants={plants}
              onWaterPlant={handleWaterPlant}
              onOpenDossier={(id) => setSelectedPlantId(id)}
              onReDiagnosePlant={handleReDiagnosePlant}
              onGoToDiagnose={() => setActiveView('diagnose')}
            />
          </div>
        )}

        {activeView === 'schedule' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-medium text-[#161B16]">Light &amp; Watering Schedule</h1>
              <p className="text-sm text-[#5A655A] mt-1">
                Upcoming watering dates, moisture checks, and seasonal feeding cadence.
              </p>
            </div>
            <CareScheduleView
              plants={plants}
              onWaterPlant={handleWaterPlant}
              onFertilizePlant={handleFertilizePlant}
              onOpenDossier={(id) => setSelectedPlantId(id)}
            />
          </div>
        )}

        {activeView === 'journal' && (
          <div className="space-y-4">
            <div>
              <h1 className="text-3xl font-medium text-[#161B16]">Care Journal History</h1>
              <p className="text-sm text-[#5A655A] mt-1">
                Chronological ledger of photo diagnoses, watering, fertilizing, and observations.
              </p>
            </div>
            <CareJournalView
              plants={plants}
              logs={logs}
              onLogCare={handleLogCare}
              onOpenDossier={(id) => setSelectedPlantId(id)}
              onResetStarters={handleResetStarters}
            />
          </div>
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="border-t border-[#E2E6E0] bg-white mt-12">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#5A655A]">
          <span>Folia Houseplant Identifier &amp; Care Journal</span>
          <span>Care records are stored locally in this browser.</span>
        </div>
      </footer>

      {/* Specimen Dossier Modal */}
      <PlantDossierModal
        plant={selectedPlant}
        logs={logs}
        onClose={() => setSelectedPlantId(null)}
        onLogCare={handleLogCare}
        onUpdatePlantMeta={handleUpdatePlantMeta}
        onToggleChecklist={handleToggleChecklist}
        onReDiagnose={handleReDiagnosePlant}
        onDeletePlant={handleDeletePlant}
      />

      {/* Non-intrusive Action Toast */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 bg-[#161B16] text-white px-4 py-2.5 rounded-lg shadow-md flex items-center gap-2 text-xs font-medium"
        >
          <Check className="w-3.5 h-3.5 text-[#86EFAC] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
