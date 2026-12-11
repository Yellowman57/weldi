import { useEffect, useState } from 'react';
import {
  Camera,
  Check,
  Droplets,
  Pencil,
  Scissors,
  Sparkles,
  Sprout,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import type { CareLogEntry, CareLogType, PlantRecord } from '../types/plant';
import { formatRelativeDueLabel, formatShortDate } from '../utils/storage';
import { SpecimenImage } from './SpecimenImage';
import { StatusIndicator } from './StatusIndicator';

interface PlantDossierModalProps {
  plant: PlantRecord | null;
  logs: CareLogEntry[];
  onClose: () => void;
  onLogCare: (plantId: string, type: CareLogType, title: string, notes: string) => void;
  onUpdatePlantMeta: (
    plantId: string,
    updates: { nickname: string; location: string; frequencyDays: number }
  ) => void;
  onToggleChecklist: (plantId: string, step: string) => void;
  onReDiagnose: (plantId: string) => void;
  onDeletePlant: (plantId: string) => void;
}

export function PlantDossierModal({
  plant,
  logs,
  onClose,
  onLogCare,
  onUpdatePlantMeta,
  onToggleChecklist,
  onReDiagnose,
  onDeletePlant,
}: PlantDossierModalProps) {
  const [isEditingMeta, setIsEditingMeta] = useState(false);
  const [editNickname, setEditNickname] = useState('');
  const [editLocation, setEditLocation] = useState('');
  const [editFrequency, setEditFrequency] = useState(7);

  const [noteText, setNoteText] = useState('');
  const [noteType, setNoteType] = useState<CareLogType>('note');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (plant) {
      setEditNickname(plant.nickname);
      setEditLocation(plant.location);
      setEditFrequency(plant.wateringSchedule.frequencyDays);
      setIsEditingMeta(false);
      setConfirmDelete(false);
      setNoteText('');
    }
  }, [plant]);

  if (!plant) return null;

  const plantLogs = logs.filter((l) => l.plantId === plant.id);
  const due = formatRelativeDueLabel(plant.nextWateringAt);

  const handleSaveMeta = () => {
    onUpdatePlantMeta(plant.id, {
      nickname: editNickname.trim() || plant.commonName,
      location: editLocation.trim() || plant.location,
      frequencyDays: Math.max(1, Math.min(45, Number(editFrequency) || 7)),
    });
    setIsEditingMeta(false);
  };

  const handleQuickAction = (type: CareLogType, defaultTitle: string, defaultNotes: string) => {
    onLogCare(plant.id, type, defaultTitle, defaultNotes);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    const titleMap: Record<CareLogType, string> = {
      water: 'Logged watering',
      fertilize: 'Logged fertilizing',
      mist: 'Logged misting',
      prune: 'Pruned foliage',
      repot: 'Repotted specimen',
      diagnosis: 'Health observation',
      note: 'Care journal note',
    };
    onLogCare(plant.id, noteType, titleMap[noteType], noteText.trim());
    setNoteText('');
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#161B16]/45 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-[#DCE1DA] rounded-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto shadow-lg"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white border-b border-[#E8ECE6] px-6 py-4 flex items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-3">
              <StatusIndicator status={plant.healthStatus} />
              <span className="text-xs font-mono tabular-nums text-[#5A655A]">
                Next water: {due.label} ({formatShortDate(plant.nextWateringAt)})
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close plant dossier"
            className="p-2 rounded-lg text-[#5A655A] hover:text-[#161B16] hover:bg-[#F3F5F2] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 sm:p-8 space-y-8">
          {/* Specimen Overview */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
            <div className="md:col-span-5 aspect-[4/3] rounded-lg overflow-hidden bg-[#EEF1EC] border border-[#E2E6E0]">
              <SpecimenImage
                src={plant.photoUrl}
                alt={plant.nickname}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="md:col-span-7 space-y-4">
              {!isEditingMeta ? (
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2
                        id="dossier-title"
                        className="text-2xl sm:text-3xl font-medium text-[#161B16]"
                      >
                        {plant.nickname}
                      </h2>
                      <p className="text-xs text-[#5A655A] mt-1">
                        {plant.commonName} · <span className="italic">{plant.botanicalName}</span> ·{' '}
                        {plant.location}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsEditingMeta(true)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#DCE1DA] text-[#3D463D] rounded-lg hover:bg-[#F6F7F5] transition-colors shrink-0"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Edit Schedule
                    </button>
                  </div>
                </div>
              ) : (
                <div className="border border-[#DCE1DA] rounded-lg p-4 bg-[#FAFBF9] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-medium text-[#3D463D] mb-1">
                        Nickname
                      </label>
                      <input
                        type="text"
                        value={editNickname}
                        onChange={(e) => setEditNickname(e.target.value)}
                        className="w-full h-9 px-3 text-sm bg-white border border-[#DCE1DA] rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#3D463D] mb-1">
                        Room / Placement
                      </label>
                      <input
                        type="text"
                        value={editLocation}
                        onChange={(e) => setEditLocation(e.target.value)}
                        className="w-full h-9 px-3 text-sm bg-white border border-[#DCE1DA] rounded-lg"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-[#3D463D] mb-1">
                      Watering Interval (days)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={45}
                      value={editFrequency}
                      onChange={(e) => setEditFrequency(Number(e.target.value))}
                      className="w-32 h-9 px-3 text-sm font-mono tabular-nums bg-white border border-[#DCE1DA] rounded-lg"
                    />
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={handleSaveMeta}
                      className="px-3.5 py-1.5 text-xs font-medium bg-[#1B4332] text-white rounded-lg"
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsEditingMeta(false)}
                      className="px-3.5 py-1.5 text-xs font-medium text-[#5A655A] hover:text-[#161B16]"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}

              <p className="text-sm text-[#2E362E] leading-relaxed">{plant.healthSummary}</p>

              <p className="text-xs text-[#5A655A]">
                Family {plant.family} · {plant.petSafety}
              </p>

              {/* Quick Care Actions */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() =>
                    handleQuickAction(
                      'water',
                      'Watered specimen',
                      `Applied thorough soak (${plant.wateringSchedule.moistureRule})`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  <Droplets className="w-3.5 h-3.5" />
                  Water Now
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickAction(
                      'mist',
                      'Misted & refreshed humidity',
                      `Maintained target ${plant.wateringSchedule.humidityPercent} ambient humidity.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Mist
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickAction(
                      'fertilize',
                      'Applied balanced fertilizer',
                      `Scheduled seasonal feeding (${plant.wateringSchedule.fertilizingSeason}).`
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
                >
                  <Sprout className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Fertilize
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleQuickAction(
                      'prune',
                      'Pruned spent foliage',
                      'Trimmed damaged margins with clean shears.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
                >
                  <Scissors className="w-3.5 h-3.5 text-[#2D6A4F]" />
                  Prune
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onReDiagnose(plant.id);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium border border-[#DCE1DA] text-[#1B4332] rounded-lg hover:bg-[#EEF1EC] transition-colors whitespace-nowrap"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Photo Check-in
                </button>
              </div>
            </div>
          </div>

          {/* Light & Watering Profile */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-[#E2E6E0] rounded-lg p-4 bg-[#FAFBF9]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332] mb-2">
                <Sun className="w-4 h-4" />
                <span>Light Profile</span>
              </div>
              <p className="text-sm font-medium text-[#161B16]">{plant.lightSchedule.level}</p>
              <p className="text-xs font-mono tabular-nums text-[#4A544A] mt-0.5 mb-2">
                {plant.lightSchedule.hoursPerDay} · {plant.lightSchedule.windowDirection}
              </p>
              <p className="text-xs text-[#5A655A] leading-relaxed">
                {plant.lightSchedule.placementTip}
              </p>
            </div>

            <div className="border border-[#E2E6E0] rounded-lg p-4 bg-[#FAFBF9]">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332] mb-2">
                <Droplets className="w-4 h-4" />
                <span>Watering &amp; Soil Profile</span>
              </div>
              <p className="text-sm font-medium text-[#161B16]">
                Every {plant.wateringSchedule.frequencyDays} days ({plant.wateringSchedule.cadenceLabel})
              </p>
              <p className="text-xs font-mono tabular-nums text-[#4A544A] mt-0.5 mb-2">
                Last watered {formatShortDate(plant.lastWateredAt)} · RH{' '}
                {plant.wateringSchedule.humidityPercent}
              </p>
              <p className="text-xs text-[#5A655A] leading-relaxed">
                {plant.wateringSchedule.moistureRule}
              </p>
            </div>
          </div>

          {/* Checklist & Issues */}
          {(plant.detectedIssues.length > 0 || plant.immediateCareChecklist.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h3 className="text-sm font-semibold text-[#161B16] mb-2.5">
                  Active Care Checklist
                </h3>
                {plant.immediateCareChecklist.length === 0 ? (
                  <p className="text-xs text-[#5A655A]">No outstanding action items.</p>
                ) : (
                  <div className="space-y-2 border border-[#E2E6E0] rounded-lg p-4">
                    {plant.immediateCareChecklist.map((step) => {
                      const done = plant.completedChecklistItems.includes(step);
                      return (
                        <label
                          key={step}
                          className="flex items-start gap-2.5 text-xs text-[#2E362E] cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={done}
                            onChange={() => onToggleChecklist(plant.id, step)}
                            className="mt-0.5 w-4 h-4 accent-[#1B4332] rounded"
                          />
                          <span className={done ? 'line-through text-[#7A847A]' : ''}>{step}</span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#161B16] mb-2.5">
                  Observed Symptoms &amp; Soil Notes
                </h3>
                <div className="border border-[#E2E6E0] rounded-lg p-4 space-y-3">
                  {plant.detectedIssues.map((issue, idx) => (
                    <div key={`${issue.title}-${idx}`} className="text-xs">
                      <p className="font-semibold text-[#161B16]">
                        {issue.title} · <span className="font-mono font-normal">{issue.severity}</span>
                      </p>
                      <p className="text-[#4A544A] mt-0.5">{issue.actionStep}</p>
                    </div>
                  ))}
                  {plant.soilAndPotNotes && (
                    <p className="text-xs text-[#5A655A] pt-2 border-t border-[#ECEFE9]">
                      {plant.soilAndPotNotes}
                    </p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Add Care Log Entry */}
          <div className="pt-4 border-t border-[#E8ECE6]">
            <h3 className="text-sm font-semibold text-[#161B16] mb-3">
              Care History ({plantLogs.length})
            </h3>

            <form onSubmit={handleNoteSubmit} className="flex flex-col sm:flex-row gap-2.5 mb-5">
              <select
                value={noteType}
                onChange={(e) => setNoteType(e.target.value as CareLogType)}
                aria-label="Care entry type"
                className="h-9 px-3 text-xs bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16]"
              >
                <option value="note">Observation Note</option>
                <option value="water">Watering</option>
                <option value="fertilize">Fertilizing</option>
                <option value="mist">Misting</option>
                <option value="prune">Pruning</option>
                <option value="repot">Repotting</option>
              </select>
              <input
                type="text"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Record new leaf growth, soil moisture, or treatment note..."
                maxLength={240}
                className="flex-1 h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16] placeholder:text-[#7A847A]"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 px-4 h-9 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
              >
                <Check className="w-3.5 h-3.5" />
                Add Log
              </button>
            </form>

            {plantLogs.length === 0 ? (
              <p className="text-xs text-[#5A655A] py-4">No care entries recorded for this plant yet.</p>
            ) : (
              <div className="divide-y divide-[#ECEFE9] border border-[#E2E6E0] rounded-lg">
                {plantLogs.map((entry) => (
                  <div key={entry.id} className="p-3.5 flex items-start gap-3">
                    {entry.photoUrl && (
                      <div className="w-12 h-10 rounded overflow-hidden bg-[#EEF1EC] border border-[#E2E6E0] shrink-0">
                        <SpecimenImage
                          src={entry.photoUrl}
                          alt={entry.title}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-xs font-semibold text-[#161B16]">{entry.title}</span>
                        <span className="text-xs font-mono tabular-nums text-[#5A655A] shrink-0">
                          {formatShortDate(entry.createdAt)}
                        </span>
                      </div>
                      {entry.notes && (
                        <p className="text-xs text-[#4A544A] mt-0.5 leading-relaxed">{entry.notes}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Delete Footer */}
          <div className="pt-4 border-t border-[#E8ECE6] flex items-center justify-between">
            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#991B1B] hover:underline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove Plant from Collection
              </button>
            ) : (
              <div className="flex items-center gap-3">
                <span className="text-xs text-[#991B1B] font-medium">
                  Delete {plant.nickname} and its logs?
                </span>
                <button
                  type="button"
                  onClick={() => onDeletePlant(plant.id)}
                  className="px-3 py-1.5 text-xs font-medium bg-[#B91C1C] text-white rounded-lg hover:bg-[#991B1B]"
                >
                  Confirm Delete
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="px-2.5 py-1.5 text-xs text-[#5A655A] hover:text-[#161B16]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
