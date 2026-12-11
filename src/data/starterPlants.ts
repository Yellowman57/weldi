import type { CareLogEntry, PlantRecord } from '../types/plant';

export interface SampleSpecimenOption {
  id: string;
  label: string;
  subtitle: string;
  photoUrl: string;
  defaultNotes: string;
}

export const SAMPLE_SPECIMEN_OPTIONS: SampleSpecimenOption[] = [
  {
    id: 'sample-monstera',
    label: 'Monstera Leaf',
    subtitle: 'Yellow spot inspection',
    photoUrl: '/src/assets/images/monstera_leaf_diagnosis_1797013071546.jpg',
    defaultNotes: 'Small yellow halo spot appeared on lower leaf margin near east window.',
  },
  {
    id: 'sample-fiddle',
    label: 'Fiddle Leaf Fig',
    subtitle: 'Pot & light check',
    photoUrl: '/src/assets/images/fiddle_leaf_specimen_1797013073939.jpg',
    defaultNotes: 'Standing next to bright sunlit window; checking overall vigor and pot size.',
  },
  {
    id: 'sample-calathea',
    label: 'Calathea Orbifolia',
    subtitle: 'Curled leaf tip',
    photoUrl: '/src/assets/images/calathea_prayer_plant_1797013074799.jpg',
    defaultNotes: 'Leaf tip has started curling inward on shelf; indoor humidity around 42%.',
  },
  {
    id: 'sample-snake',
    label: 'Snake Plant',
    subtitle: 'Routine care profile',
    photoUrl: '/src/assets/images/snake_plant_pot_1797013073826.jpg',
    defaultNotes: 'Low-maintenance hallway corner specimen; watered infrequently.',
  },
];

function daysOffsetIso(daysOffset: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString();
}

export function createStarterPlants(): PlantRecord[] {
  return [
    {
      id: 'plant-monstera-01',
      nickname: 'East Sill Monstera',
      commonName: 'Swiss Cheese Plant',
      botanicalName: 'Monstera deliciosa',
      family: 'Araceae',
      location: 'Living Room East Sill',
      photoUrl: '/src/assets/images/monstera_leaf_diagnosis_1797013071546.jpg',
      healthStatus: 'Needs Attention',
      healthSummary:
        'Foliage shows mature fenestrations with one localized chlorotic halo spot near the lower tip, consistent with minor irregular moisture or early fungal speck.',
      detectedIssues: [
        {
          title: 'Localized Chlorotic Halo Spot',
          severity: 'Low',
          observation: 'Single small yellow-ringed lesion visible near the lower right lobe tip.',
          actionStep: 'Keep foliage dry when watering, improve airflow around the windowsill, and monitor for spread.',
        },
      ],
      lightSchedule: {
        level: 'Bright Indirect Light',
        hoursPerDay: '6-8 hours',
        windowDirection: 'East or bright South-facing (filtered)',
        placementTip: 'Keep 2-3 ft back from harsh midday glass to avoid leaf scorch while preserving fenestrations.',
      },
      wateringSchedule: {
        frequencyDays: 7,
        cadenceLabel: 'Every 7-9 days',
        moistureRule: 'Water thoroughly once the top 2 inches (5 cm) of potting mix feel dry.',
        humidityPercent: '50-65%',
        mistingDays: 0,
        fertilizingIntervalDays: 30,
        fertilizingSeason: 'Spring through early Autumn',
      },
      soilAndPotNotes:
        'Matte ceramic pot holds moisture longer than terracotta; verify drainage saucer is emptied 15 minutes after watering.',
      immediateCareChecklist: [
        'Check top 2 inches of soil moisture before next soak',
        'Wipe dust off upper leaf lamina with a damp soft cloth',
        'Rotate pot 90 degrees weekly for even stem growth',
      ],
      completedChecklistItems: ['Wipe dust off upper leaf lamina with a damp soft cloth'],
      petSafety: 'Toxic to cats and dogs if chewed (calcium oxalates)',
      lastWateredAt: daysOffsetIso(-7),
      nextWateringAt: daysOffsetIso(0),
      lastFertilizedAt: daysOffsetIso(-22),
      createdAt: daysOffsetIso(-28),
      updatedAt: daysOffsetIso(-1),
    },
    {
      id: 'plant-calathea-02',
      nickname: 'Study Shelf Calathea',
      commonName: 'Round-Leaf Prayer Plant',
      botanicalName: 'Goeppertia orbifolia',
      family: 'Marantaceae',
      location: 'Study Alcove Shelf',
      photoUrl: '/src/assets/images/calathea_prayer_plant_1797013074799.jpg',
      healthStatus: 'Needs Attention',
      healthSummary:
        'Silver-striped leaves have vibrant contrast, though a slight inward tip curl indicates ambient humidity is slightly low or substrate is drying too fast.',
      detectedIssues: [
        {
          title: 'Mild Tip Curling from Low Humidity',
          severity: 'Low',
          observation: 'Margin tip on the foreground leaf curls inward without necrotic browning.',
          actionStep: 'Use filtered or rainwater and place near a pebble tray or humidifier to sustain 55%+ RH.',
        },
      ],
      lightSchedule: {
        level: 'Medium Filtered Light',
        hoursPerDay: '5-6 hours',
        windowDirection: 'North or shaded East-facing',
        placementTip: 'Avoid direct sunbeams, which fade the pale silver striping and curl leaves rapidly.',
      },
      wateringSchedule: {
        frequencyDays: 5,
        cadenceLabel: 'Every 5-6 days',
        moistureRule: 'Keep evenly moist like a wrung-out sponge; water when top 1 inch dries.',
        humidityPercent: '55-70%',
        mistingDays: 2,
        fertilizingIntervalDays: 30,
        fertilizingSeason: 'Half-strength balanced feed in Spring & Summer',
      },
      soilAndPotNotes: 'Needs airy peat-free bark & coco coir mix that retains light moisture without waterlogging.',
      immediateCareChecklist: [
        'Switch tap water to filtered or distilled water to prevent mineral burn',
        'Check topsoil moisture and hydrate lightly today',
        'Move away from dry heating or AC drafts',
      ],
      completedChecklistItems: [],
      petSafety: 'Non-toxic to cats and dogs',
      lastWateredAt: daysOffsetIso(-6),
      nextWateringAt: daysOffsetIso(-1),
      lastFertilizedAt: daysOffsetIso(-18),
      lastMistedAt: daysOffsetIso(-3),
      createdAt: daysOffsetIso(-20),
      updatedAt: daysOffsetIso(-2),
    },
    {
      id: 'plant-fiddle-03',
      nickname: 'Corner Fiddle Fig',
      commonName: 'Fiddle Leaf Fig',
      botanicalName: 'Ficus lyrata',
      family: 'Moraceae',
      location: 'Dining Room Window',
      photoUrl: '/src/assets/images/fiddle_leaf_specimen_1797013073939.jpg',
      healthStatus: 'Healthy',
      healthSummary:
        'Dense canopy with deep emerald glossy leaves, firm petioles, and upright branching posture beside an unobstructed bright window.',
      detectedIssues: [],
      lightSchedule: {
        level: 'Bright Indirect to Gentle Direct Sun',
        hoursPerDay: '6-8 hours',
        windowDirection: 'South or West-facing with sheer curtain',
        placementTip: 'Keep stationary once settled; Ficus lyrata drops lower leaves if moved frequently.',
      },
      wateringSchedule: {
        frequencyDays: 9,
        cadenceLabel: 'Every 8-10 days',
        moistureRule: 'Drench deeply until draining out the bottom once top 2-3 inches are dry.',
        humidityPercent: '45-60%',
        mistingDays: 0,
        fertilizingIntervalDays: 28,
        fertilizingSeason: 'Spring through late Summer',
      },
      soilAndPotNotes: 'Heavy textured stoneware pot provides good stability for top-heavy canopy.',
      immediateCareChecklist: [
        'Keep watering rhythm consistent without shifting pot location',
        'Inspect leaf undersides monthly for spider mites',
      ],
      completedChecklistItems: ['Inspect leaf undersides monthly for spider mites'],
      petSafety: 'Mildly toxic to pets if ingested (sap irritant)',
      lastWateredAt: daysOffsetIso(-4),
      nextWateringAt: daysOffsetIso(5),
      lastFertilizedAt: daysOffsetIso(-12),
      createdAt: daysOffsetIso(-45),
      updatedAt: daysOffsetIso(-4),
    },
    {
      id: 'plant-snake-04',
      nickname: 'Hallway Snake Plant',
      commonName: 'Snake Plant',
      botanicalName: 'Dracaena trifasciata',
      family: 'Asparagaceae',
      location: 'Entryway Concrete Bench',
      photoUrl: '/src/assets/images/snake_plant_pot_1797013073826.jpg',
      healthStatus: 'Healthy',
      healthSummary:
        'Firm, upright sword-shaped leaves with crisp variegation and zero basal rot or wrinkling.',
      detectedIssues: [],
      lightSchedule: {
        level: 'Low to Bright Indirect Light',
        hoursPerDay: '4-8 hours',
        windowDirection: 'Any orientation (tolerates lower indoor light)',
        placementTip: 'Grows fastest in bright indirect light; slow water intake in dim corners.',
      },
      wateringSchedule: {
        frequencyDays: 18,
        cadenceLabel: 'Every 14-21 days',
        moistureRule: 'Allow potting mix to dry out almost completely between deep waterings.',
        humidityPercent: '30-50%',
        mistingDays: 0,
        fertilizingIntervalDays: 45,
        fertilizingSeason: 'Twice during Spring & Summer',
      },
      soilAndPotNotes: 'Top-dressed with mineral grit to keep crown dry and discourage fungus gnats.',
      immediateCareChecklist: [
        'Wait until soil is completely dry before watering again',
        'Ensure pot stays away from cold drafts below 50°F',
      ],
      completedChecklistItems: [],
      petSafety: 'Mildly toxic to cats and dogs if chewed',
      lastWateredAt: daysOffsetIso(-8),
      nextWateringAt: daysOffsetIso(10),
      createdAt: daysOffsetIso(-60),
      updatedAt: daysOffsetIso(-8),
    },
  ];
}

export function createStarterLogs(): CareLogEntry[] {
  return [
    {
      id: 'log-01',
      plantId: 'plant-monstera-01',
      plantName: 'East Sill Monstera',
      type: 'diagnosis',
      title: 'Photo health inspection logged',
      notes: 'Observed minor chlorotic halo spot on lower lobe; advised checking top 2 inches before watering.',
      healthStatusAtTime: 'Needs Attention',
      photoUrl: '/src/assets/images/monstera_leaf_diagnosis_1797013071546.jpg',
      createdAt: daysOffsetIso(-1),
    },
    {
      id: 'log-02',
      plantId: 'plant-fiddle-03',
      plantName: 'Corner Fiddle Fig',
      type: 'water',
      title: 'Watered thoroughly (650 ml)',
      notes: 'Top 2.5 inches felt dry; drained excess water from saucer after 10 minutes.',
      createdAt: daysOffsetIso(-4),
    },
    {
      id: 'log-03',
      plantId: 'plant-calathea-02',
      plantName: 'Study Shelf Calathea',
      type: 'mist',
      title: 'Humidity misting & filtered water',
      notes: 'Refreshed pebble tray and wiped leaves.',
      createdAt: daysOffsetIso(-3),
    },
    {
      id: 'log-04',
      plantId: 'plant-snake-04',
      plantName: 'Hallway Snake Plant',
      type: 'water',
      title: 'Deep soak watering',
      notes: 'Potting mix was 100% dry to the bottom of the pot.',
      createdAt: daysOffsetIso(-8),
    },
  ];
}
