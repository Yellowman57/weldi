import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  Droplets,
  Leaf,
  Loader2,
  RotateCcw,
  ShieldAlert,
  Sun,
  Upload,
} from 'lucide-react';
import { SAMPLE_SPECIMEN_OPTIONS } from '../data/starterPlants';
import type { PlantDiagnosis, PlantRecord } from '../types/plant';
import { prepareImageFile, prepareImageFromUrl } from '../utils/image';
import { SpecimenImage } from './SpecimenImage';
import { StatusIndicator } from './StatusIndicator';

interface DiagnoseStudioProps {
  plants: PlantRecord[];
  preselectedPlantId: string | null;
  triggerFilePickerSignal: number;
  onSaveNewPlant: (
    diagnosis: PlantDiagnosis,
    photoUrl: string,
    nickname: string,
    location: string,
    checkedChecklist: string[],
    markWateredToday: boolean
  ) => void;
  onUpdateExistingPlant: (
    plantId: string,
    diagnosis: PlantDiagnosis,
    photoUrl: string,
    checkedChecklist: string[],
    markWateredToday: boolean
  ) => void;
  onClearPreselectedPlant: () => void;
}

export function DiagnoseStudio({
  plants,
  preselectedPlantId,
  triggerFilePickerSignal,
  onSaveNewPlant,
  onUpdateExistingPlant,
  onClearPreselectedPlant,
}: DiagnoseStudioProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [targetPlantId, setTargetPlantId] = useState<string>(preselectedPlantId ?? '');
  const [userNotes, setUserNotes] = useState('');
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const [imageBase64, setImageBase64] = useState<string>('');
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [isDragging, setIsDragging] = useState(false);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [diagnosis, setDiagnosis] = useState<PlantDiagnosis | null>(null);

  const [nickname, setNickname] = useState('');
  const [location, setLocation] = useState('Living Room Window');
  const [checkedChecklist, setCheckedChecklist] = useState<string[]>([]);
  const [markWateredToday, setMarkWateredToday] = useState(false);
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  useEffect(() => {
    if (preselectedPlantId) {
      setTargetPlantId(preselectedPlantId);
    }
  }, [preselectedPlantId]);

  useEffect(() => {
    if (triggerFilePickerSignal > 0) {
      fileInputRef.current?.click();
    }
  }, [triggerFilePickerSignal]);

  const linkedPlant = plants.find((p) => p.id === targetPlantId) ?? null;

  const runDiagnosisRequest = async (
    base64: string,
    mimeType: string,
    notesText: string,
    existingName?: string
  ) => {
    setIsAnalyzing(true);
    setErrorMessage(null);
    setSavedBanner(null);
    setDiagnosis(null);

    try {
      const response = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType,
          userNotes: notesText,
          existingPlantName: existingName || '',
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Could not analyze this photo.');
      }

      const result = payload.diagnosis as PlantDiagnosis;
      setDiagnosis(result);
      if (result.isPlant) {
        setNickname(linkedPlant ? linkedPlant.nickname : result.commonName);
        setCheckedChecklist([]);
        setMarkWateredToday(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unexpected diagnostic error.';
      setErrorMessage(msg);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleFileChosen = async (file: File) => {
    try {
      setErrorMessage(null);
      setSavedBanner(null);
      const prepared = await prepareImageFile(file);
      setPreviewUrl(prepared.dataUrl);
      setImageBase64(prepared.base64);
      setImageMimeType(prepared.mimeType);
      await runDiagnosisRequest(
        prepared.base64,
        prepared.mimeType,
        userNotes,
        linkedPlant?.commonName || linkedPlant?.nickname
      );
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to process image file.');
    }
  };

  const handleSampleClick = async (sampleUrl: string, defaultNotes: string) => {
    try {
      setErrorMessage(null);
      setSavedBanner(null);
      const effectiveNotes = userNotes.trim() ? userNotes : defaultNotes;
      if (!userNotes.trim()) {
        setUserNotes(defaultNotes);
      }
      const prepared = await prepareImageFromUrl(sampleUrl);
      setPreviewUrl(prepared.dataUrl);
      setImageBase64(prepared.base64);
      setImageMimeType(prepared.mimeType);
      await runDiagnosisRequest(
        prepared.base64,
        prepared.mimeType,
        effectiveNotes,
        linkedPlant?.commonName || linkedPlant?.nickname
      );
    } catch (err: unknown) {
      setErrorMessage(err instanceof Error ? err.message : 'Unable to load sample image.');
    }
  };

  const handleRetryAnalysis = () => {
    if (!imageBase64) return;
    void runDiagnosisRequest(
      imageBase64,
      imageMimeType,
      userNotes,
      linkedPlant?.commonName || linkedPlant?.nickname
    );
  };

  const toggleChecklistItem = (item: string) => {
    setCheckedChecklist((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  };

  const handleSave = () => {
    if (!diagnosis || !diagnosis.isPlant || !previewUrl) return;
    if (linkedPlant) {
      onUpdateExistingPlant(
        linkedPlant.id,
        diagnosis,
        previewUrl,
        checkedChecklist,
        markWateredToday
      );
      setSavedBanner(`Updated "${linkedPlant.nickname}" and logged diagnostic entry.`);
    } else {
      const cleanNick = nickname.trim() || diagnosis.commonName;
      const cleanLoc = location.trim() || 'Indoor Window';
      onSaveNewPlant(
        diagnosis,
        previewUrl,
        cleanNick,
        cleanLoc,
        checkedChecklist,
        markWateredToday
      );
      setSavedBanner(`Added "${cleanNick}" to your collection and care schedule.`);
    }
  };

  const resetStudio = () => {
    setPreviewUrl('');
    setImageBase64('');
    setDiagnosis(null);
    setErrorMessage(null);
    setSavedBanner(null);
    setUserNotes('');
    setTargetPlantId('');
    onClearPreselectedPlant();
  };

  return (
    <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
      {/* Left Column: Editorial Intro + Photo Upload Studio */}
      <div className="lg:col-span-5 flex flex-col justify-between bg-white border border-[#E2E6E0] rounded-xl p-6 sm:p-8">
        <div>
          <p className="text-xs font-medium text-[#5A655A] tracking-wide mb-3">
            Botanical Identification &amp; Health Diagnostics
          </p>
          <h1
            className="text-3xl sm:text-4xl font-medium tracking-tight text-[#161B16] leading-[1.15] mb-3"
            style={{ textWrap: 'balance' }}
          >
            Read your plant’s leaves before problems spread.
          </h1>
          <p className="text-sm sm:text-[15px] text-[#4A544A] leading-relaxed mb-6">
            Upload a close-up of a leaf, stem, or potted plant to identify the species, inspect symptoms, and generate a tailored watering and light schedule.
          </p>

          {/* Check-in target selector */}
          <div className="mb-4">
            <label htmlFor="target-plant-select" className="block text-xs font-medium text-[#3D463D] mb-1.5">
              Diagnostic Purpose
            </label>
            <select
              id="target-plant-select"
              value={targetPlantId}
              onChange={(e) => {
                setTargetPlantId(e.target.value);
                if (!e.target.value) onClearPreselectedPlant();
              }}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            >
              <option value="">Identify a new plant specimen</option>
              {plants.map((plant) => (
                <option key={plant.id} value={plant.id}>
                  Check-in photo for: {plant.nickname} ({plant.botanicalName})
                </option>
              ))}
            </select>
          </div>

          {/* Observation notes */}
          <div className="mb-5">
            <label htmlFor="user-notes-input" className="block text-xs font-medium text-[#3D463D] mb-1.5">
              Observed Symptoms or Room Context (Optional)
            </label>
            <input
              id="user-notes-input"
              type="text"
              value={userNotes}
              onChange={(e) => setUserNotes(e.target.value)}
              placeholder="e.g., Brown crispy tips, north-facing shelf, repotted last month"
              maxLength={220}
              className="w-full h-10 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16] placeholder:text-[#7A847A] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
            />
          </div>

          {/* Photo Dropzone */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void handleFileChosen(file);
              e.target.value = '';
            }}
          />

          <div
            role="button"
            tabIndex={0}
            aria-label="Upload leaf or pot photo"
            onClick={() => fileInputRef.current?.click()}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void handleFileChosen(file);
            }}
            className={`cursor-pointer border border-dashed rounded-xl p-6 text-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332] ${
              isDragging
                ? 'border-[#1B4332] bg-[#EEF1EC]'
                : 'border-[#C6CEC4] bg-[#F9FAF8] hover:border-[#1B4332] hover:bg-[#F3F5F2]'
            }`}
          >
            <div className="w-11 h-11 mx-auto mb-3 rounded-lg bg-[#EEF1EC] flex items-center justify-center text-[#1B4332]">
              {isAnalyzing ? (
                <Loader2 className="w-5 h-5 animate-spin" />
              ) : (
                <Camera className="w-5 h-5" />
              )}
            </div>
            <p className="text-sm font-semibold text-[#161B16] mb-1">
              {isAnalyzing ? 'Inspecting leaf & pot details...' : 'Drop a leaf or pot photo here'}
            </p>
            <p className="text-xs text-[#5A655A] mb-4">
              Supports JPG, PNG, or WebP from camera or desktop
            </p>
            <span className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#1B4332] text-white rounded-lg whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" />
              Choose Photo
            </span>
          </div>
        </div>

        {/* Sample Specimen Quick Triggers */}
        <div className="mt-6 pt-5 border-t border-[#E8ECE6]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-medium text-[#5A655A]">
              Try live diagnosis with a sample photo
            </span>
            {previewUrl && (
              <button
                type="button"
                onClick={resetStudio}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-2.5">
            {SAMPLE_SPECIMEN_OPTIONS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={isAnalyzing}
                onClick={() => void handleSampleClick(sample.photoUrl, sample.defaultNotes)}
                className="group text-left border border-[#E2E6E0] rounded-lg overflow-hidden bg-[#F9FAF8] hover:border-[#1B4332] transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1B4332]"
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#EEF1EC]">
                  <SpecimenImage
                    src={sample.photoUrl}
                    alt={sample.label}
                    className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-200"
                  />
                </div>
                <div className="px-2 py-1.5">
                  <p className="text-xs font-medium text-[#161B16] truncate">{sample.label}</p>
                  <p className="text-[11px] text-[#5A655A] truncate">{sample.subtitle}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Live Diagnostic Specimen Plate */}
      <div className="lg:col-span-7 bg-white border border-[#E2E6E0] rounded-xl p-6 sm:p-8 flex flex-col">
        {isAnalyzing && (
          <div className="flex-1 flex flex-col justify-between space-y-6">
            <div className="flex items-start gap-5">
              <div className="w-28 h-24 rounded-lg overflow-hidden bg-[#EEF1EC] shrink-0 border border-[#E2E6E0]">
                {previewUrl && (
                  <SpecimenImage
                    src={previewUrl}
                    alt="Uploaded specimen being analyzed"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <div className="flex-1 space-y-2.5 pt-1">
                <div className="flex items-center gap-2 text-xs font-medium text-[#1B4332]">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Analyzing botanical morphology &amp; stress indicators...</span>
                </div>
                <div className="h-7 w-2/3 bg-[#EEF1EC] rounded animate-pulse" />
                <div className="h-4 w-1/2 bg-[#F3F5F2] rounded animate-pulse" />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="h-28 bg-[#F6F7F5] border border-[#E8ECE6] rounded-lg animate-pulse" />
              <div className="h-28 bg-[#F6F7F5] border border-[#E8ECE6] rounded-lg animate-pulse" />
            </div>
            <div className="h-32 bg-[#F6F7F5] border border-[#E8ECE6] rounded-lg animate-pulse" />
          </div>
        )}

        {!isAnalyzing && errorMessage && (
          <div className="flex-1 flex flex-col items-start justify-center max-w-lg mx-auto py-8">
            <div className="w-10 h-10 rounded-lg bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mb-4">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-medium text-[#161B16] mb-2">Diagnostic Could Not Complete</h2>
            <p className="text-sm text-[#4A544A] leading-relaxed mb-5">{errorMessage}</p>
            <div className="flex items-center gap-3">
              {imageBase64 && (
                <button
                  type="button"
                  onClick={handleRetryAnalysis}
                  className="px-4 py-2 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  Retry Analysis
                </button>
              )}
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
              >
                Upload Another Photo
              </button>
            </div>
          </div>
        )}

        {!isAnalyzing && !errorMessage && diagnosis && !diagnosis.isPlant && (
          <div className="flex-1 flex flex-col items-start justify-center max-w-lg mx-auto py-8">
            <div className="w-10 h-10 rounded-lg bg-[#FFFBEB] text-[#B45309] flex items-center justify-center mb-4">
              <Leaf className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-medium text-[#161B16] mb-2">No Plant Detected in Photo</h2>
            <p className="text-sm text-[#4A544A] leading-relaxed mb-5">
              {diagnosis.rejectionReason ||
                'Please upload a clear photo showing houseplant leaves, stems, or the potted soil surface.'}
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
            >
              Upload Leaf or Pot Photo
            </button>
          </div>
        )}

        {!isAnalyzing && !errorMessage && diagnosis && diagnosis.isPlant && (
          <div className="space-y-6">
            {/* Specimen Header */}
            <div className="flex flex-col sm:flex-row gap-5 pb-5 border-b border-[#E8ECE6]">
              <div className="w-full sm:w-40 aspect-[4/3] rounded-lg overflow-hidden bg-[#EEF1EC] border border-[#E2E6E0] shrink-0">
                <SpecimenImage
                  src={previewUrl}
                  alt={diagnosis.commonName}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <StatusIndicator status={diagnosis.healthStatus} />
                  <span className="text-xs text-[#5A655A] font-mono tabular-nums">
                    {diagnosis.confidenceLabel} match
                  </span>
                </div>

                <h2 className="text-2xl sm:text-[26px] font-medium text-[#161B16] leading-tight">
                  {diagnosis.commonName}
                </h2>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#5A655A] mt-1 mb-3">
                  <span className="italic">{diagnosis.botanicalName}</span>
                  <span aria-hidden="true">·</span>
                  <span>Family {diagnosis.family}</span>
                  <span aria-hidden="true">·</span>
                  <span>{diagnosis.petSafety}</span>
                </div>

                <p className="text-sm text-[#2E362E] leading-relaxed">{diagnosis.healthSummary}</p>
              </div>
            </div>

            {/* Light & Watering Schedules */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="border border-[#E2E6E0] rounded-lg p-4 bg-[#FAFBF9]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332] mb-2">
                  <Sun className="w-4 h-4 shrink-0" />
                  <span>Light &amp; Placement Schedule</span>
                </div>
                <p className="text-sm font-semibold text-[#161B16] mb-1">
                  {diagnosis.lightSchedule.level}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#4A544A] mb-2">
                  {diagnosis.lightSchedule.hoursPerDay} · {diagnosis.lightSchedule.windowDirection}
                </p>
                <p className="text-xs text-[#5A655A] leading-relaxed">
                  {diagnosis.lightSchedule.placementTip}
                </p>
              </div>

              <div className="border border-[#E2E6E0] rounded-lg p-4 bg-[#FAFBF9]">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#1B4332] mb-2">
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>Watering &amp; Humidity Rhythm</span>
                </div>
                <p className="text-sm font-semibold text-[#161B16] mb-1">
                  {diagnosis.wateringSchedule.cadenceLabel}
                </p>
                <p className="text-xs font-mono tabular-nums text-[#4A544A] mb-2">
                  RH {diagnosis.wateringSchedule.humidityPercent} · Feed every{' '}
                  {diagnosis.wateringSchedule.fertilizingIntervalDays}d (
                  {diagnosis.wateringSchedule.fertilizingSeason})
                </p>
                <p className="text-xs text-[#5A655A] leading-relaxed">
                  {diagnosis.wateringSchedule.moistureRule}
                </p>
              </div>
            </div>

            {/* Observed Health Issues */}
            <div>
              <h3 className="text-sm font-semibold text-[#161B16] mb-2.5">
                Leaf &amp; Pot Observations
              </h3>
              {diagnosis.detectedIssues.length === 0 ? (
                <div className="border border-[#E2E6E0] rounded-lg p-4 text-sm text-[#3D463D] bg-[#FAFBF9]">
                  No leaf lesions, pests, or watering stress markers detected. {diagnosis.soilAndPotNotes}
                </div>
              ) : (
                <div className="divide-y divide-[#E8ECE6] border border-[#E2E6E0] rounded-lg">
                  {diagnosis.detectedIssues.map((issue, idx) => (
                    <div key={`${issue.title}-${idx}`} className="p-3.5">
                      <div className="flex items-center justify-between gap-3 mb-1">
                        <span className="text-sm font-medium text-[#161B16]">{issue.title}</span>
                        <span className="text-xs font-mono text-[#5A655A] shrink-0">
                          {issue.severity} severity
                        </span>
                      </div>
                      <p className="text-xs text-[#4A544A] mb-1.5">{issue.observation}</p>
                      <p className="text-xs font-medium text-[#1B4332]">
                        Recommended action: {issue.actionStep}
                      </p>
                    </div>
                  ))}
                </div>
              )}
              {diagnosis.detectedIssues.length > 0 && diagnosis.soilAndPotNotes && (
                <p className="text-xs text-[#5A655A] mt-2.5 leading-relaxed">
                  Soil &amp; pot note: {diagnosis.soilAndPotNotes}
                </p>
              )}
            </div>

            {/* Immediate Care Checklist */}
            {diagnosis.immediateCareChecklist.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#161B16] mb-2">
                  Immediate Care Checklist
                </h3>
                <div className="space-y-1.5">
                  {diagnosis.immediateCareChecklist.map((step) => {
                    const checked = checkedChecklist.includes(step);
                    return (
                      <label
                        key={step}
                        className="flex items-start gap-2.5 text-sm text-[#2E362E] cursor-pointer py-1"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleChecklistItem(step)}
                          className="mt-0.5 w-4 h-4 accent-[#1B4332] rounded cursor-pointer"
                        />
                        <span className={checked ? 'line-through text-[#7A847A]' : ''}>{step}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Save to Journal Bar */}
            <div className="pt-5 border-t border-[#E8ECE6] space-y-3">
              {!linkedPlant && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="save-nickname"
                      className="block text-xs font-medium text-[#3D463D] mb-1"
                    >
                      Plant Nickname
                    </label>
                    <input
                      id="save-nickname"
                      type="text"
                      value={nickname}
                      onChange={(e) => setNickname(e.target.value)}
                      maxLength={60}
                      className="w-full h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="save-location"
                      className="block text-xs font-medium text-[#3D463D] mb-1"
                    >
                      Room / Window Placement
                    </label>
                    <input
                      id="save-location"
                      type="text"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                      maxLength={60}
                      className="w-full h-9 px-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
                    />
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D463D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={markWateredToday}
                    onChange={(e) => setMarkWateredToday(e.target.checked)}
                    className="w-4 h-4 accent-[#1B4332] rounded cursor-pointer"
                  />
                  <span>Also log watering today</span>
                </label>

                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                >
                  <Check className="w-4 h-4" />
                  {linkedPlant ? `Update ${linkedPlant.nickname}` : 'Save to Collection & Schedule'}
                </button>
              </div>

              {savedBanner && (
                <div className="flex items-center gap-2 text-xs font-medium text-[#1B4332] bg-[#EEF1EC] border border-[#D4DCD1] rounded-lg px-3 py-2">
                  <Check className="w-4 h-4 shrink-0" />
                  <span>{savedBanner}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {!isAnalyzing && !errorMessage && !diagnosis && (
          <div className="flex-1 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#E8ECE6]">
                <div>
                  <p className="text-xs font-medium text-[#5A655A]">Diagnostic Dossier Preview</p>
                  <h2 className="text-xl font-medium text-[#161B16] mt-0.5">
                    What every leaf or pot scan reveals
                  </h2>
                </div>
                <ShieldAlert className="w-5 h-5 text-[#2D6A4F]" aria-hidden="true" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="border border-[#E8ECE6] rounded-lg p-4 bg-[#FAFBF9]">
                  <p className="text-xs font-semibold text-[#161B16] mb-1">
                    01. Species &amp; Pet Safety
                  </p>
                  <p className="text-xs text-[#5A655A] leading-relaxed">
                    Identifies common and Latin botanical names, plant family, and toxicity cautions for cats and dogs.
                  </p>
                </div>
                <div className="border border-[#E8ECE6] rounded-lg p-4 bg-[#FAFBF9]">
                  <p className="text-xs font-semibold text-[#161B16] mb-1">
                    02. Foliar &amp; Root Stress
                  </p>
                  <p className="text-xs text-[#5A655A] leading-relaxed">
                    Detects chlorosis, tip necrosis, fungal halos, pest residue, or overwatering cues from leaf and soil imagery.
                  </p>
                </div>
                <div className="border border-[#E8ECE6] rounded-lg p-4 bg-[#FAFBF9]">
                  <p className="text-xs font-semibold text-[#161B16] mb-1">
                    03. Light &amp; Watering Rhythm
                  </p>
                  <p className="text-xs text-[#5A655A] leading-relaxed">
                    Generates concrete daily light hours, window directions, topsoil moisture checks, and watering intervals.
                  </p>
                </div>
                <div className="border border-[#E8ECE6] rounded-lg p-4 bg-[#FAFBF9]">
                  <p className="text-xs font-semibold text-[#161B16] mb-1">
                    04. Longitudinal History
                  </p>
                  <p className="text-xs text-[#5A655A] leading-relaxed">
                    Save specimens to your greenhouse to track recovery photos, watering streaks, and seasonal feeding logs.
                  </p>
                </div>
              </div>
            </div>

            <div className="border border-[#E2E6E0] rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch bg-[#F9FAF8]">
              <div className="sm:col-span-5 aspect-[4/3] sm:aspect-auto bg-[#EEF1EC]">
                <SpecimenImage
                  src="/src/assets/images/monstera_leaf_diagnosis_1797013071546.jpg"
                  alt="Monstera deliciosa leaf specimen example"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-center">
                <p className="text-xs font-mono text-[#5A655A] mb-1">SPECIMEN EXAMPLE</p>
                <p className="text-base font-medium text-[#161B16]">
                  Monstera deliciosa · Yellow Halo Check
                </p>
                <p className="text-xs text-[#5A655A] leading-relaxed mt-1.5 mb-3">
                  Click the Monstera Leaf sample thumbnail on the left to inspect how live vision diagnostics read the subtle yellow spot near the lower tip.
                </p>
                <div>
                  <button
                    type="button"
                    onClick={() =>
                      void handleSampleClick(
                        SAMPLE_SPECIMEN_OPTIONS[0].photoUrl,
                        SAMPLE_SPECIMEN_OPTIONS[0].defaultNotes
                      )
                    }
                    className="px-3.5 py-2 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
                  >
                    Run Live Sample Scan
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
