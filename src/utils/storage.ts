import { createStarterLogs, createStarterPlants } from '../data/starterPlants';
import type { CareLogEntry, PlantRecord } from '../types/plant';

const PLANTS_KEY = 'folia_plants_v1';
const LOGS_KEY = 'folia_logs_v1';

export function computeNextWateringDate(fromIso: string, frequencyDays: number): string {
  const date = new Date(fromIso);
  date.setDate(date.getDate() + Math.max(1, Math.round(frequencyDays)));
  return date.toISOString();
}

export function loadPlantsFromStorage(): PlantRecord[] {
  try {
    const raw = localStorage.getItem(PLANTS_KEY);
    if (!raw) {
      const starter = createStarterPlants();
      localStorage.setItem(PLANTS_KEY, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createStarterPlants();
  }
}

export function savePlantsToStorage(plants: PlantRecord[]): void {
  try {
    localStorage.setItem(PLANTS_KEY, JSON.stringify(plants));
  } catch (err) {
    console.warn('Could not persist plants to localStorage:', err);
  }
}

export function loadLogsFromStorage(): CareLogEntry[] {
  try {
    const raw = localStorage.getItem(LOGS_KEY);
    if (!raw) {
      const starterLogs = createStarterLogs();
      localStorage.setItem(LOGS_KEY, JSON.stringify(starterLogs));
      return starterLogs;
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return createStarterLogs();
  }
}

export function saveLogsToStorage(logs: CareLogEntry[]): void {
  try {
    localStorage.setItem(LOGS_KEY, JSON.stringify(logs));
  } catch (err) {
    console.warn('Could not persist care logs to localStorage:', err);
  }
}

export function resetStarterCollection(): { plants: PlantRecord[]; logs: CareLogEntry[] } {
  const plants = createStarterPlants();
  const logs = createStarterLogs();
  savePlantsToStorage(plants);
  saveLogsToStorage(logs);
  return { plants, logs };
}

export function getDaysUntil(targetIso: string): number {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(targetIso);
  const targetStart = new Date(target.getFullYear(), target.getMonth(), target.getDate()).getTime();
  return Math.round((targetStart - todayStart) / (1000 * 60 * 60 * 24));
}

export function formatShortDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
  });
}

export function formatRelativeDueLabel(nextWateringIso: string): {
  label: string;
  urgency: 'overdue' | 'due-today' | 'soon' | 'ok';
} {
  const diff = getDaysUntil(nextWateringIso);
  if (diff < 0) {
    const abs = Math.abs(diff);
    return {
      label: abs === 1 ? 'Overdue by 1 day' : `Overdue by ${abs} days`,
      urgency: 'overdue',
    };
  }
  if (diff === 0) {
    return { label: 'Due today', urgency: 'due-today' };
  }
  if (diff === 1) {
    return { label: 'Due tomorrow', urgency: 'soon' };
  }
  if (diff <= 2) {
    return { label: `In ${diff} days`, urgency: 'soon' };
  }
  return { label: `In ${diff} days`, urgency: 'ok' };
}
