import { useMemo } from 'react';
import { CalendarDays, Droplets, Sprout, Sun } from 'lucide-react';
import type { PlantRecord } from '../types/plant';
import { formatRelativeDueLabel, formatShortDate, getDaysUntil } from '../utils/storage';
import { SpecimenImage } from './SpecimenImage';

interface CareScheduleViewProps {
  plants: PlantRecord[];
  onWaterPlant: (plantId: string) => void;
  onFertilizePlant: (plantId: string) => void;
  onOpenDossier: (plantId: string) => void;
}

export function CareScheduleView({
  plants,
  onWaterPlant,
  onFertilizePlant,
  onOpenDossier,
}: CareScheduleViewProps) {
  const upcomingSevenDays = useMemo(() => {
    const days: { offset: number; label: string; dateText: string; plantsDue: PlantRecord[] }[] = [];
    const now = new Date();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      const dayLabel =
        i === 0
          ? 'Today'
          : i === 1
            ? 'Tomorrow'
            : d.toLocaleDateString('en-US', { weekday: 'short' });
      const dateText = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      const plantsDue = plants.filter((p) => {
        const diff = getDaysUntil(p.nextWateringAt);
        return i === 0 ? diff <= 0 : diff === i;
      });
      days.push({ offset: i, label: dayLabel, dateText, plantsDue });
    }
    return days;
  }, [plants]);

  const sortedPlants = useMemo(() => {
    return [...plants].sort(
      (a, b) => new Date(a.nextWateringAt).getTime() - new Date(b.nextWateringAt).getTime()
    );
  }, [plants]);

  const urgentPlants = sortedPlants.filter((p) => getDaysUntil(p.nextWateringAt) <= 1);
  const laterPlants = sortedPlants.filter((p) => getDaysUntil(p.nextWateringAt) > 1);

  const renderScheduleRow = (plant: PlantRecord) => {
    const due = formatRelativeDueLabel(plant.nextWateringAt);
    const urgencyClass =
      due.urgency === 'overdue'
        ? 'text-[#B91C1C] font-semibold'
        : due.urgency === 'due-today'
          ? 'text-[#B45309] font-semibold'
          : 'text-[#3D463D]';

    return (
      <div
        key={plant.id}
        className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBF9] transition-colors"
      >
        <div className="flex items-start sm:items-center gap-4 min-w-0">
          <button
            type="button"
            onClick={() => onOpenDossier(plant.id)}
            className="w-16 h-12 rounded-lg overflow-hidden bg-[#EEF1EC] border border-[#E2E6E0] shrink-0"
          >
            <SpecimenImage
              src={plant.photoUrl}
              alt={plant.nickname}
              className="w-full h-full object-cover"
            />
          </button>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onOpenDossier(plant.id)}
                className="text-sm font-semibold text-[#161B16] hover:text-[#1B4332] truncate"
              >
                {plant.nickname}
              </button>
              <span className="text-xs text-[#5A655A] truncate">· {plant.location}</span>
            </div>
            <p className="text-xs text-[#4A544A] mt-0.5 line-clamp-1">
              {plant.wateringSchedule.moistureRule}
            </p>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#5A655A] mt-1">
              <span className="inline-flex items-center gap-1">
                <Sun className="w-3 h-3 text-[#2D6A4F]" />
                {plant.lightSchedule.level} ({plant.lightSchedule.hoursPerDay})
              </span>
              <span className="font-mono tabular-nums">
                Cadence: every {plant.wateringSchedule.frequencyDays}d
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
          <div className="text-left sm:text-right">
            <p className={`text-xs font-mono tabular-nums ${urgencyClass}`}>{due.label}</p>
            <p className="text-[11px] font-mono tabular-nums text-[#5A655A]">
              {formatShortDate(plant.nextWateringAt)}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onWaterPlant(plant.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
            >
              <Droplets className="w-3.5 h-3.5" />
              Water
            </button>
            <button
              type="button"
              onClick={() => onFertilizePlant(plant.id)}
              title="Log fertilizing"
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#DCE1DA] text-[#3D463D] rounded-lg hover:bg-white transition-colors whitespace-nowrap"
            >
              <Sprout className="w-3.5 h-3.5 text-[#2D6A4F]" />
              Feed
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <section className="space-y-6">
      {/* 7-Day Forecast Strip */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl p-5 sm:p-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#1B4332]" />
            <h2 className="text-lg font-medium text-[#161B16]">7-Day Watering Outlook</h2>
          </div>
          <span className="text-xs font-mono tabular-nums text-[#5A655A]">
            {plants.length} tracked {plants.length === 1 ? 'specimen' : 'specimens'}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {upcomingSevenDays.map((day) => (
            <div
              key={day.offset}
              className={`border rounded-lg p-3 ${
                day.offset === 0
                  ? 'border-[#1B4332] bg-[#FAFBF9]'
                  : 'border-[#E8ECE6] bg-[#FCFCFA]'
              }`}
            >
              <div className="flex items-baseline justify-between gap-1 mb-2">
                <span className="text-xs font-semibold text-[#161B16]">{day.label}</span>
                <span className="text-[11px] font-mono tabular-nums text-[#5A655A]">
                  {day.dateText}
                </span>
              </div>

              {day.plantsDue.length === 0 ? (
                <p className="text-[11px] text-[#7A847A]">No watering due</p>
              ) : (
                <div className="space-y-1">
                  {day.plantsDue.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onOpenDossier(p.id)}
                      className="block w-full text-left text-[11px] font-medium text-[#1B4332] hover:underline truncate"
                    >
                      {p.nickname}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Urgent & Due Soon */}
      <div className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E8ECE6] flex items-center justify-between">
          <h3 className="text-base font-medium text-[#161B16]">
            Due Today or Tomorrow ({urgentPlants.length})
          </h3>
          <span className="text-xs text-[#5A655A]">Check topsoil before pouring</span>
        </div>
        {urgentPlants.length === 0 ? (
          <p className="p-6 text-sm text-[#5A655A]">
            All houseplants are hydrated and caught up through tomorrow.
          </p>
        ) : (
          <div className="divide-y divide-[#ECEFE9]">{urgentPlants.map(renderScheduleRow)}</div>
        )}
      </div>

      {/* Later Schedule */}
      {laterPlants.length > 0 && (
        <div className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E8ECE6]">
            <h3 className="text-base font-medium text-[#161B16]">
              Upcoming Later ({laterPlants.length})
            </h3>
          </div>
          <div className="divide-y divide-[#ECEFE9]">{laterPlants.map(renderScheduleRow)}</div>
        </div>
      )}
    </section>
  );
}
