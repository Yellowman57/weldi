export type HealthStatus = 'Healthy' | 'Needs Attention' | 'Critical';

export type IssueSeverity = 'Low' | 'Moderate' | 'High';

export interface DiagnosticIssue {
  title: string;
  severity: IssueSeverity;
  observation: string;
  actionStep: string;
}

export interface LightSchedule {
  level: string;
  hoursPerDay: string;
  windowDirection: string;
  placementTip: string;
}

export interface WateringSchedule {
  frequencyDays: number;
  cadenceLabel: string;
  moistureRule: string;
  humidityPercent: string;
  mistingDays: number;
  fertilizingIntervalDays: number;
  fertilizingSeason: string;
}

export interface PlantDiagnosis {
  isPlant: boolean;
  rejectionReason: string;
  commonName: string;
  botanicalName: string;
  family: string;
  confidenceLabel: string;
  healthStatus: HealthStatus;
  healthSummary: string;
  detectedIssues: DiagnosticIssue[];
  lightSchedule: LightSchedule;
  wateringSchedule: WateringSchedule;
  soilAndPotNotes: string;
  immediateCareChecklist: string[];
  petSafety: string;
}

export interface PlantRecord {
  id: string;
  nickname: string;
  commonName: string;
  botanicalName: string;
  family: string;
  location: string;
  photoUrl: string;
  healthStatus: HealthStatus;
  healthSummary: string;
  detectedIssues: DiagnosticIssue[];
  lightSchedule: LightSchedule;
  wateringSchedule: WateringSchedule;
  soilAndPotNotes: string;
  immediateCareChecklist: string[];
  completedChecklistItems: string[];
  petSafety: string;
  lastWateredAt: string;
  nextWateringAt: string;
  lastFertilizedAt?: string;
  lastMistedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type CareLogType =
  | 'water'
  | 'fertilize'
  | 'mist'
  | 'prune'
  | 'repot'
  | 'diagnosis'
  | 'note';

export interface CareLogEntry {
  id: string;
  plantId: string;
  plantName: string;
  type: CareLogType;
  title: string;
  notes: string;
  healthStatusAtTime?: HealthStatus;
  photoUrl?: string;
  createdAt: string;
}
