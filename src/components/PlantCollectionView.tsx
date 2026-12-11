import { useMemo, useState } from 'react';
import { Camera, Droplets, Search, Sun } from 'lucide-react';
import type { PlantRecord } from '../types/plant';
import { formatRelativeDueLabel, getDaysUntil } from '../utils/storage';
import { SpecimenImage } from './SpecimenImage';
import { StatusIndicator } from './StatusIndicator';

type FilterTab = 'all' | 'due' | 'attention' | 'healthy';

interface PlantCollectionViewProps {
  plants: PlantRecord[];
  onWaterPlant: (plantId: string) => void;
  onOpenDossier: (plantId: string) => void;
  onReDiagnosePlant: (plantId: string) => void;
  onGoToDiagnose: () => void;
}

export function PlantCollectionView({
  plants,
  onWaterPlant,
  onOpenDossier,
  onReDiagnosePlant,
  onGoToDiagnose,
}: PlantCollectionViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('all');

  const filteredPlants = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return plants.filter((plant) => {
      const matchesQuery =
        !q ||
        plant.nickname.toLowerCase().includes(q) ||
        plant.commonName.toLowerCase().includes(q) ||
        plant.botanicalName.toLowerCase().includes(q) ||
        plant.location.toLowerCase().includes(q);

      if (!matchesQuery) return false;

      if (filterTab === 'due') {
        return getDaysUntil(plant.nextWateringAt) <= 1;
      }
      if (filterTab === 'attention') {
        return plant.healthStatus !== 'Healthy';
      }
      if (filterTab === 'healthy') {
        return plant.healthStatus === 'Healthy';
      }
      return true;
    });
  }, [plants, searchQuery, filterTab]);

  const dueCount = useMemo(
    () => plants.filter((p) => getDaysUntil(p.nextWateringAt) <= 1).length,
    [plants]
  );
  const attentionCount = useMemo(
    () => plants.filter((p) => p.healthStatus !== 'Healthy').length,
    [plants]
  );

  return (
    <section className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white border border-[#E2E6E0] rounded-xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3F5F2] rounded-lg">
          {(
            [
              { id: 'all', label: `All (${plants.length})` },
              { id: 'due', label: `Water Due (${dueCount})` },
              { id: 'attention', label: `Needs Attention (${attentionCount})` },
              { id: 'healthy', label: 'Healthy' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                filterTab === tab.id
                  ? 'bg-white text-[#161B16] shadow-xs'
                  : 'text-[#5A655A] hover:text-[#161B16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#7A847A] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search species, nickname, or room..."
            aria-label="Search plant collection"
            className="w-full h-9 pl-9 pr-3 text-sm bg-[#F6F7F5] border border-[#DCE1DA] rounded-lg text-[#161B16] placeholder:text-[#7A847A] focus:outline-none focus:ring-2 focus:ring-[#1B4332]"
          />
        </div>
      </div>

      {/* Empty State */}
      {filteredPlants.length === 0 ? (
        <div className="bg-white border border-[#E2E6E0] rounded-xl p-10 text-center">
          <p className="text-lg font-medium text-[#161B16] mb-1.5">
            {plants.length === 0
              ? 'Your plant collection is empty'
              : 'No plants match this filter'}
          </p>
          <p className="text-sm text-[#5A655A] mb-5 max-w-md mx-auto">
            {plants.length === 0
              ? 'Upload a leaf or pot photo in the Diagnostic Studio to identify your first houseplant and start its care schedule.'
              : 'Try clearing your search text or switching back to all specimens.'}
          </p>
          {plants.length === 0 ? (
            <button
              type="button"
              onClick={onGoToDiagnose}
              className="px-4 py-2 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap"
            >
              Identify Your First Plant
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setFilterTab('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 text-xs font-medium border border-[#DCE1DA] text-[#161B16] rounded-lg hover:bg-[#F6F7F5] transition-colors whitespace-nowrap"
            >
              Show All Specimens
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredPlants.map((plant) => {
            const due = formatRelativeDueLabel(plant.nextWateringAt);
            const dueColor =
              due.urgency === 'overdue'
                ? 'text-[#B91C1C] font-semibold'
                : due.urgency === 'due-today'
                  ? 'text-[#B45309] font-semibold'
                  : 'text-[#3D463D]';

            return (
              <article
                key={plant.id}
                className="bg-white border border-[#E2E6E0] rounded-xl overflow-hidden flex flex-col justify-between hover:border-[#BFC9BC] transition-colors"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onOpenDossier(plant.id)}
                    className="block w-full aspect-[4/3] bg-[#EEF1EC] overflow-hidden focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#1B4332]"
                  >
                    <SpecimenImage
                      src={plant.photoUrl}
                      alt={`${plant.nickname} (${plant.botanicalName})`}
                      className="w-full h-full object-cover hover:scale-[1.02] transition-transform duration-200"
                    />
                  </button>

                  <div className="p-5">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <StatusIndicator status={plant.healthStatus} compact />
                      <span className={`text-xs font-mono tabular-nums ${dueColor}`}>
                        {due.label}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onOpenDossier(plant.id)}
                      className="text-left block w-full group focus:outline-none"
                    >
                      <h3 className="text-lg font-medium text-[#161B16] group-hover:text-[#1B4332] transition-colors truncate">
                        {plant.nickname}
                      </h3>
                    </button>

                    <div className="flex items-center gap-1.5 text-xs text-[#5A655A] mt-0.5 mb-3 truncate">
                      <span className="italic truncate">{plant.botanicalName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="truncate">{plant.location}</span>
                    </div>

                    <div className="pt-3 border-t border-[#ECEFE9] space-y-1.5 text-xs text-[#4A544A]">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[#5A655A]">
                          <Droplets className="w-3.5 h-3.5 text-[#2D6A4F]" />
                          Watering
                        </span>
                        <span className="font-mono tabular-nums text-[#161B16]">
                          Every {plant.wateringSchedule.frequencyDays}d
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[#5A655A]">
                          <Sun className="w-3.5 h-3.5 text-[#2D6A4F]" />
                          Light
                        </span>
                        <span className="text-[#161B16] truncate max-w-[18ch]">
                          {plant.lightSchedule.level}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3 bg-[#FAFBF9] border-t border-[#ECEFE9] flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onWaterPlant(plant.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#1B4332] text-white rounded-lg hover:bg-[#143326] transition-colors whitespace-nowrap shrink-0"
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    Water Now
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onReDiagnosePlant(plant.id)}
                      title="Upload check-in photo"
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium border border-[#DCE1DA] text-[#3D463D] rounded-lg hover:bg-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Check-in
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenDossier(plant.id)}
                      className="px-2.5 py-1.5 text-xs font-medium text-[#1B4332] hover:underline whitespace-nowrap shrink-0"
                    >
                      Dossier
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
