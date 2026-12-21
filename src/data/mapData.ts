import { GameZone, MapDefinition, MapHazard, MapId, MapPlatform, MapSpring } from '../types/game';

export const MAP_WIDTH = 5400;
export const MAP_HEIGHT = 1200;

export const GAME_ZONES: GameZone[] = [
  {
    id: 'spawn',
    name: 'Zona de Spawn',
    x: 0,
    width: 600,
    color: '#22c55e',
    description: 'Punto de partida seguro de la Alianza con trampolines y mirador.',
  },
  {
    id: 'central',
    name: 'Zona Central',
    x: 600,
    width: 700,
    color: '#10b981',
    description: 'Plataforma monumental abierta para maniobras y combates rápidos.',
  },
  {
    id: 'palmeras',
    name: 'Zona de las Palmeras',
    x: 1300,
    width: 650,
    color: '#84cc16',
    description: 'Bosque de palmeras tropicales con copas accesibles y rutas aéreas.',
  },
  {
    id: 'rampas',
    name: 'Zona de las Rampas',
    x: 1950,
    width: 750,
    color: '#eab308',
    description: 'Inclinaciones de alta velocidad estilo Sonic y desniveles estratégicos.',
  },
  {
    id: 'puentes',
    name: 'Zona de los Puentes',
    x: 2700,
    width: 750,
    color: '#f97316',
    description: 'Puentes colgantes de madera sobre precipicios y túneles inferiores.',
  },
  {
    id: 'subterranea',
    name: 'Zona Subterránea',
    x: 3450,
    width: 750,
    color: '#6366f1',
    description: 'Cavernas subterráneas iluminadas con túneles de escape rápido.',
  },
  {
    id: 'estructuras',
    name: 'Zona de las Estructuras',
    x: 4200,
    width: 700,
    color: '#8b5cf6',
    description: 'Ruinas antiguas con columnas de piedra y miradores elevados.',
  },
  {
    id: 'limites',
    name: 'Límites del Mapa y Escape',
    x: 4900,
    width: 500,
    color: '#ec4899',
    description: 'Frontera final donde se manifiesta el portal de evacuación.',
  },
];

export const MAP_PLATFORMS: MapPlatform[] = [
  // ================= MAIN GROUND =================
  // Left border ground
  { x: 0, y: 1000, width: 5400, height: 200, type: 'solid', zone: 'all', hasGrass: true },

  // Boundary walls
  { x: -50, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
  { x: 5400, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
  { x: 0, y: -50, width: 5400, height: 50, type: 'solid', zone: 'limites' },

  // ================= 1. SPAWN ZONE (0 - 600) =================
  { x: 100, y: 860, width: 220, height: 24, type: 'one_way', zone: 'spawn', hasGrass: true },
  { x: 300, y: 720, width: 200, height: 24, type: 'one_way', zone: 'spawn', hasGrass: true },
  { x: 150, y: 580, width: 180, height: 24, type: 'one_way', zone: 'spawn', hasGrass: true },
  // Spawn overlook pillar
  { x: 450, y: 800, width: 80, height: 200, type: 'solid', zone: 'spawn' },

  // ================= 2. ZONA CENTRAL (600 - 1300) =================
  // Monument center high platform
  { x: 700, y: 850, width: 250, height: 30, type: 'solid', zone: 'central', hasGrass: true },
  { x: 800, y: 700, width: 220, height: 24, type: 'one_way', zone: 'central', hasGrass: true },
  { x: 950, y: 550, width: 240, height: 24, type: 'one_way', zone: 'central', hasGrass: true },
  // Arch structure
  { x: 650, y: 600, width: 60, height: 400, type: 'solid', zone: 'central' },
  { x: 1200, y: 750, width: 90, height: 250, type: 'solid', zone: 'central' },
  { x: 1100, y: 880, width: 180, height: 24, type: 'one_way', zone: 'central', hasGrass: true },

  // ================= 3. ZONA DE LAS PALMERAS (1300 - 1950) =================
  // Tree canopy platforms
  { x: 1400, y: 820, width: 200, height: 24, type: 'one_way', zone: 'palmeras', hasGrass: true },
  { x: 1550, y: 680, width: 220, height: 24, type: 'one_way', zone: 'palmeras', hasGrass: true },
  { x: 1700, y: 540, width: 200, height: 24, type: 'one_way', zone: 'palmeras', hasGrass: true },
  { x: 1450, y: 480, width: 180, height: 24, type: 'one_way', zone: 'palmeras', hasGrass: true },
  { x: 1800, y: 780, width: 140, height: 24, type: 'one_way', zone: 'palmeras', hasGrass: true },

  // ================= 4. ZONA DE LAS RAMPAS & CHASE LOOPS (1950 - 2700) =================
  // Sonic-style stepped slopes & loop platforms
  { x: 2000, y: 900, width: 160, height: 100, type: 'solid', zone: 'rampas', hasGrass: true },
  { x: 2160, y: 800, width: 160, height: 200, type: 'solid', zone: 'rampas', hasGrass: true },
  { x: 2320, y: 700, width: 180, height: 300, type: 'solid', zone: 'rampas', hasGrass: true },
  // High ramp roof
  { x: 2100, y: 560, width: 320, height: 24, type: 'one_way', zone: 'rampas', hasGrass: true },
  { x: 2450, y: 600, width: 200, height: 24, type: 'one_way', zone: 'rampas', hasGrass: true },
  { x: 2500, y: 820, width: 180, height: 24, type: 'one_way', zone: 'rampas', hasGrass: true },

  // ================= 5. ZONA DE LOS PUENTES (2700 - 3450) =================
  // Massive suspension wooden bridges over deep chasms
  { x: 2750, y: 720, width: 280, height: 20, type: 'bridge', zone: 'puentes' },
  { x: 3080, y: 640, width: 300, height: 20, type: 'bridge', zone: 'puentes' },
  // Support towers
  { x: 2700, y: 650, width: 60, height: 350, type: 'solid', zone: 'puentes' },
  { x: 3020, y: 580, width: 70, height: 420, type: 'solid', zone: 'puentes' },
  { x: 3370, y: 600, width: 70, height: 400, type: 'solid', zone: 'puentes' },
  // Lower bridge path
  { x: 2850, y: 880, width: 220, height: 20, type: 'bridge', zone: 'puentes' },
  { x: 3150, y: 860, width: 200, height: 20, type: 'bridge', zone: 'puentes' },

  // ================= 6. ZONA SUBTERRÁNEA & TUNNELS (3450 - 4200) =================
  // Cave ceiling that creates underground tunnels
  { x: 3480, y: 750, width: 680, height: 50, type: 'solid', zone: 'subterranea', hasGrass: true },
  // Cave inner platforms
  { x: 3550, y: 900, width: 240, height: 24, type: 'one_way', zone: 'subterranea' },
  { x: 3850, y: 880, width: 260, height: 24, type: 'one_way', zone: 'subterranea' },
  // Cave top surface runway
  { x: 3600, y: 590, width: 240, height: 24, type: 'one_way', zone: 'subterranea', hasGrass: true },
  { x: 3900, y: 500, width: 220, height: 24, type: 'one_way', zone: 'subterranea', hasGrass: true },

  // ================= 7. ZONA DE LAS ESTRUCTURAS (4200 - 4900) =================
  // Ancient Temple Colonnade
  { x: 4250, y: 800, width: 60, height: 200, type: 'solid', zone: 'estructuras' },
  { x: 4420, y: 720, width: 60, height: 280, type: 'solid', zone: 'estructuras' },
  { x: 4600, y: 640, width: 60, height: 360, type: 'solid', zone: 'estructuras' },
  { x: 4780, y: 760, width: 60, height: 240, type: 'solid', zone: 'estructuras' },
  // Temple top beams
  { x: 4220, y: 620, width: 640, height: 30, type: 'solid', zone: 'estructuras', hasGrass: true },
  { x: 4350, y: 480, width: 380, height: 24, type: 'one_way', zone: 'estructuras', hasGrass: true },
  { x: 4500, y: 350, width: 200, height: 24, type: 'one_way', zone: 'estructuras', hasGrass: true },

  // ================= 8. LÍMITES & PORTAL ESCAPE (4900 - 5400) =================
  { x: 4950, y: 850, width: 220, height: 24, type: 'one_way', zone: 'limites', hasGrass: true },
  { x: 5100, y: 700, width: 220, height: 24, type: 'one_way', zone: 'limites', hasGrass: true },
  { x: 4980, y: 550, width: 240, height: 24, type: 'one_way', zone: 'limites', hasGrass: true },
  { x: 5200, y: 880, width: 160, height: 24, type: 'one_way', zone: 'limites', hasGrass: true },
];

// Trampolines / Springs with high upward bounce and one-way platform passthrough!
export const MAP_SPRINGS: MapSpring[] = [
  { x: 260, y: 976, width: 44, height: 24, bounceForce: 920, springTimer: 0, zone: 'spawn' },
  { x: 1050, y: 976, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'central' },
  { x: 1650, y: 976, width: 44, height: 24, bounceForce: 980, springTimer: 0, zone: 'palmeras' },
  { x: 2400, y: 676, width: 44, height: 24, bounceForce: 940, springTimer: 0, zone: 'rampas' },
  { x: 3000, y: 976, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'puentes' },
  { x: 3750, y: 976, width: 44, height: 24, bounceForce: 920, springTimer: 0, zone: 'subterranea' },
  { x: 4180, y: 726, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'subterranea' },
  { x: 4720, y: 596, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'estructuras' },
  { x: 5260, y: 976, width: 44, height: 24, bounceForce: 940, springTimer: 0, zone: 'limites' },
];

// Exactly 3 Spike hazard areas dealing 2 damage when touched
export const MAP_HAZARDS: MapHazard[] = [
  {
    id: 'spikes_1',
    x: 1850,
    y: 978,
    width: 80,
    height: 22,
    damage: 2,
    cooldownMap: {},
    zone: 'palmeras',
  },
  {
    id: 'spikes_2',
    x: 3380,
    y: 978,
    width: 90,
    height: 22,
    damage: 2,
    cooldownMap: {},
    zone: 'puentes',
  },
  {
    id: 'spikes_3',
    x: 4860,
    y: 978,
    width: 80,
    height: 22,
    damage: 2,
    cooldownMap: {},
    zone: 'estructuras',
  },
];

// Potential portal spawn points at 4 minutes in random corners
export const PORTAL_CANDIDATE_LOCATIONS = [
  { x: 220, y: 520, zone: 'Spawn Alto' },
  { x: 1720, y: 480, zone: 'Copa Palmeras' },
  { x: 3200, y: 580, zone: 'Torre de Puentes' },
  { x: 4550, y: 290, zone: 'Cúspide de Estructuras' },
  { x: 5120, y: 640, zone: 'Frontera Este' },
  { x: 3880, y: 820, zone: 'Cámara Subterránea Secreta' },
];

export const MAPS_REGISTRY: Record<MapId, MapDefinition> = {
  green_hill: {
    id: 'green_hill',
    name: 'Green Hill Zone',
    subtitle: 'Colinas soleadas, puentes colgantes y palmeras',
    themeColor: '#22c55e',
    accentColor: '#38bdf8',
    zones: GAME_ZONES,
    platforms: MAP_PLATFORMS,
    springs: MAP_SPRINGS,
    hazards: MAP_HAZARDS,
    portalLocations: PORTAL_CANDIDATE_LOCATIONS,
  },
  alliance_base: {
    id: 'alliance_base',
    name: 'Base de la Alianza',
    subtitle: 'Fortaleza metálica nocturna con pasarelas de neón',
    themeColor: '#3b82f6',
    accentColor: '#22d3ee',
    zones: [
      { id: 'hangar', name: 'Hangar Principal', x: 0, width: 900, color: '#3b82f6', description: 'Bahía de despliegue de la Alianza.' },
      { id: 'pasarelas', name: 'Pasarelas A', x: 900, width: 950, color: '#0ea5e9', description: 'Niveles metálicos suspendidos.' },
      { id: 'reactor', name: 'Núcleo del Reactor', x: 1850, width: 950, color: '#06b6d4', description: 'Zona central de energía y salto.' },
      { id: 'lab', name: 'Laboratorio CCTV', x: 2800, width: 950, color: '#6366f1', description: 'Módulos de investigación de cámaras.' },
      { id: 'torres', name: 'Torres de Radar', x: 3750, width: 950, color: '#8b5cf6', description: 'Plataformas elevadas de vigilancia.' },
      { id: 'salida', name: 'Compuerta de Escape', x: 4700, width: 700, color: '#14b8a6', description: 'Salida de emergencia al exterior.' },
    ],
    platforms: [
      { x: 0, y: 1000, width: 5400, height: 200, type: 'solid', zone: 'all' },
      { x: -50, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
      { x: 5400, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
      { x: 0, y: -50, width: 5400, height: 50, type: 'solid', zone: 'limites' },

      { x: 120, y: 840, width: 320, height: 22, type: 'one_way', zone: 'hangar' },
      { x: 480, y: 690, width: 280, height: 22, type: 'one_way', zone: 'hangar' },
      { x: 200, y: 540, width: 260, height: 22, type: 'one_way', zone: 'hangar' },
      { x: 760, y: 780, width: 140, height: 220, type: 'solid', zone: 'hangar' },

      { x: 960, y: 860, width: 360, height: 20, type: 'bridge', zone: 'pasarelas' },
      { x: 1120, y: 660, width: 340, height: 20, type: 'bridge', zone: 'pasarelas' },
      { x: 1480, y: 500, width: 300, height: 22, type: 'one_way', zone: 'pasarelas' },
      { x: 1560, y: 780, width: 100, height: 220, type: 'solid', zone: 'pasarelas' },

      { x: 1920, y: 820, width: 260, height: 24, type: 'one_way', zone: 'reactor' },
      { x: 2200, y: 680, width: 320, height: 28, type: 'solid', zone: 'reactor' },
      { x: 2050, y: 520, width: 240, height: 22, type: 'one_way', zone: 'reactor' },
      { x: 2480, y: 520, width: 260, height: 22, type: 'one_way', zone: 'reactor' },
      { x: 2290, y: 380, width: 180, height: 22, type: 'one_way', zone: 'reactor' },

      { x: 2880, y: 840, width: 300, height: 22, type: 'one_way', zone: 'lab' },
      { x: 3220, y: 700, width: 280, height: 22, type: 'one_way', zone: 'lab' },
      { x: 3000, y: 560, width: 340, height: 20, type: 'bridge', zone: 'lab' },
      { x: 3520, y: 780, width: 120, height: 220, type: 'solid', zone: 'lab' },

      { x: 3840, y: 860, width: 240, height: 22, type: 'one_way', zone: 'torres' },
      { x: 4060, y: 700, width: 260, height: 22, type: 'one_way', zone: 'torres' },
      { x: 4300, y: 540, width: 260, height: 22, type: 'one_way', zone: 'torres' },
      { x: 3920, y: 460, width: 220, height: 22, type: 'one_way', zone: 'torres' },
      { x: 4460, y: 800, width: 100, height: 200, type: 'solid', zone: 'torres' },

      { x: 4780, y: 840, width: 280, height: 22, type: 'one_way', zone: 'salida' },
      { x: 5000, y: 660, width: 280, height: 22, type: 'one_way', zone: 'salida' },
      { x: 4860, y: 490, width: 240, height: 22, type: 'one_way', zone: 'salida' },
    ],
    springs: [
      { x: 340, y: 976, width: 44, height: 24, bounceForce: 940, springTimer: 0, zone: 'hangar' },
      { x: 1320, y: 976, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'pasarelas' },
      { x: 2330, y: 976, width: 44, height: 24, bounceForce: 990, springTimer: 0, zone: 'reactor' },
      { x: 3150, y: 976, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'lab' },
      { x: 4220, y: 976, width: 44, height: 24, bounceForce: 970, springTimer: 0, zone: 'torres' },
      { x: 5200, y: 976, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'salida' },
    ],
    hazards: [
      { id: 'base_spikes_1', x: 1740, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'pasarelas' },
      { id: 'base_spikes_2', x: 2740, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'reactor' },
      { id: 'base_spikes_3', x: 4620, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'torres' },
    ],
    portalLocations: [
      { x: 300, y: 470, zone: 'Hangar Superior' },
      { x: 1580, y: 430, zone: 'Pasarelas Altas' },
      { x: 2350, y: 310, zone: 'Cúpula del Reactor' },
      { x: 3140, y: 490, zone: 'Laboratorio CCTV' },
      { x: 4400, y: 470, zone: 'Torre de Radar' },
      { x: 5080, y: 590, zone: 'Compuerta Este' },
    ],
  },
  ruined_city: {
    id: 'ruined_city',
    name: 'Ciudad en Ruinas',
    subtitle: 'Atardecer ceniciento, rascacielos y escombros',
    themeColor: '#f97316',
    accentColor: '#fbbf24',
    zones: [
      { id: 'avenida', name: 'Avenida Caída', x: 0, width: 950, color: '#f97316', description: 'Asfalto fracturado y autos abandonados.' },
      { id: 'plaza', name: 'Plaza del Reloj', x: 950, width: 950, color: '#ea580c', description: 'Ruinas abiertas con puentes caídos.' },
      { id: 'torres_r', name: 'Distrito Roto', x: 1900, width: 1000, color: '#dc2626', description: 'Edificios escalonados y saltos verticales.' },
      { id: 'viaducto', name: 'Viaducto en Llamas', x: 2900, width: 950, color: '#f59e0b', description: 'Autopista elevada con brasas flotantes.' },
      { id: 'hospital', name: 'Azotea Norte', x: 3850, width: 850, color: '#d97706', description: 'Terrazas altas de evacuación.' },
      { id: 'frontera', name: 'Salida del Puente', x: 4700, width: 700, color: '#eab308', description: 'Límite final de la metrópolis.' },
    ],
    platforms: [
      { x: 0, y: 1000, width: 5400, height: 200, type: 'solid', zone: 'all' },
      { x: -50, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
      { x: 5400, y: 0, width: 50, height: 1200, type: 'solid', zone: 'limites' },
      { x: 0, y: -50, width: 5400, height: 50, type: 'solid', zone: 'limites' },

      { x: 160, y: 860, width: 220, height: 24, type: 'one_way', zone: 'avenida' },
      { x: 420, y: 740, width: 260, height: 24, type: 'one_way', zone: 'avenida' },
      { x: 700, y: 600, width: 200, height: 24, type: 'one_way', zone: 'avenida' },

      { x: 1020, y: 820, width: 300, height: 22, type: 'bridge', zone: 'plaza' },
      { x: 1380, y: 680, width: 260, height: 24, type: 'one_way', zone: 'plaza' },
      { x: 1120, y: 520, width: 220, height: 24, type: 'one_way', zone: 'plaza' },
      { x: 1680, y: 760, width: 120, height: 240, type: 'solid', zone: 'plaza' },

      { x: 1960, y: 880, width: 200, height: 120, type: 'solid', zone: 'torres_r' },
      { x: 2200, y: 740, width: 220, height: 260, type: 'solid', zone: 'torres_r' },
      { x: 2460, y: 600, width: 260, height: 24, type: 'one_way', zone: 'torres_r' },
      { x: 2100, y: 480, width: 280, height: 24, type: 'one_way', zone: 'torres_r' },

      { x: 2940, y: 760, width: 780, height: 32, type: 'solid', zone: 'viaducto' },
      { x: 3050, y: 590, width: 260, height: 24, type: 'one_way', zone: 'viaducto' },
      { x: 3420, y: 520, width: 240, height: 24, type: 'one_way', zone: 'viaducto' },

      { x: 3920, y: 850, width: 260, height: 24, type: 'one_way', zone: 'hospital' },
      { x: 4200, y: 700, width: 280, height: 24, type: 'one_way', zone: 'hospital' },
      { x: 4000, y: 540, width: 240, height: 24, type: 'one_way', zone: 'hospital' },
      { x: 4380, y: 410, width: 240, height: 24, type: 'one_way', zone: 'hospital' },

      { x: 4760, y: 820, width: 240, height: 22, type: 'bridge', zone: 'frontera' },
      { x: 5040, y: 680, width: 260, height: 22, type: 'bridge', zone: 'frontera' },
      { x: 4860, y: 520, width: 220, height: 24, type: 'one_way', zone: 'frontera' },
    ],
    springs: [
      { x: 520, y: 976, width: 44, height: 24, bounceForce: 940, springTimer: 0, zone: 'avenida' },
      { x: 1480, y: 976, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'plaza' },
      { x: 2680, y: 976, width: 44, height: 24, bounceForce: 990, springTimer: 0, zone: 'torres_r' },
      { x: 3320, y: 736, width: 44, height: 24, bounceForce: 930, springTimer: 0, zone: 'viaducto' },
      { x: 4160, y: 976, width: 44, height: 24, bounceForce: 970, springTimer: 0, zone: 'hospital' },
      { x: 5180, y: 976, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'frontera' },
    ],
    hazards: [
      { id: 'city_spikes_1', x: 900, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'avenida' },
      { id: 'city_spikes_2', x: 2820, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'torres_r' },
      { id: 'city_spikes_3', x: 4600, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'hospital' },
    ],
    portalLocations: [
      { x: 760, y: 530, zone: 'Avenida Alta' },
      { x: 1200, y: 450, zone: 'Plaza del Reloj' },
      { x: 2220, y: 410, zone: 'Azotea Rota' },
      { x: 3500, y: 450, zone: 'Viaducto Superior' },
      { x: 4460, y: 340, zone: 'Azotea Norte' },
      { x: 5120, y: 610, zone: 'Puente Final' },
    ],
  },
  base_skidibi: {
    id: 'base_skidibi',
    name: 'Base Skidibi',
    subtitle: 'Montaña y edificios sin plataformas flotantes',
    themeColor: '#64748b',
    accentColor: '#e2e8f0',
    zones: [
      { id: 'entrada_sk', name: 'Entrada Exterior', x: 0, width: 900, color: '#64748b', description: 'Acceso frontal hacia la base.' },
      { id: 'patio_oeste', name: 'Patio Oeste', x: 900, width: 1000, color: '#475569', description: 'Edificios atravesables y toilets vacíos.' },
      { id: 'puerta_central', name: 'Puerta Central', x: 1900, width: 1600, color: '#94a3b8', description: 'Frente a la gran puerta de la montaña.' },
      { id: 'patio_este', name: 'Patio Este', x: 3500, width: 1000, color: '#475569', description: 'Bloques industriales altos.' },
      { id: 'sector_final', name: 'Sector Final', x: 4500, width: 900, color: '#64748b', description: 'Límite del perímetro exterior.' },
    ],
    platforms: [
      // Main solid ground & outer map walls (no floating platforms at all!)
      { x: 0, y: 1000, width: 5400, height: 200, type: 'solid', zone: 'entrada_sk', hasGrass: false },
      { x: -60, y: -200, width: 60, height: 1400, type: 'solid', zone: 'entrada_sk' },
      { x: 5400, y: -200, width: 60, height: 1400, type: 'solid', zone: 'sector_final' },

      // Grounded buildings: walls passable from the sides, solid walkable floor on top!
      { x: 260, y: 760, width: 290, height: 240, type: 'solid', zone: 'entrada_sk' },
      { x: 760, y: 660, width: 320, height: 340, type: 'solid', zone: 'patio_oeste' },
      { x: 1320, y: 780, width: 270, height: 220, type: 'solid', zone: 'patio_oeste' },
      { x: 1840, y: 620, width: 300, height: 380, type: 'solid', zone: 'puerta_central' },
      { x: 2430, y: 720, width: 540, height: 280, type: 'solid', zone: 'puerta_central' },
      { x: 3240, y: 610, width: 310, height: 390, type: 'solid', zone: 'puerta_central' },
      { x: 3820, y: 760, width: 290, height: 240, type: 'solid', zone: 'patio_este' },
      { x: 4360, y: 680, width: 340, height: 320, type: 'solid', zone: 'patio_este' },
      { x: 4910, y: 770, width: 270, height: 230, type: 'solid', zone: 'sector_final' },
    ],
    springs: [
      { x: 640, y: 976, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'patio_oeste' },
      { x: 1710, y: 976, width: 44, height: 24, bounceForce: 990, springTimer: 0, zone: 'puerta_central' },
      { x: 3090, y: 976, width: 44, height: 24, bounceForce: 990, springTimer: 0, zone: 'puerta_central' },
      { x: 4210, y: 976, width: 44, height: 24, bounceForce: 960, springTimer: 0, zone: 'patio_este' },
      { x: 5250, y: 976, width: 44, height: 24, bounceForce: 950, springTimer: 0, zone: 'sector_final' },
    ],
    hazards: [
      { id: 'sk_spikes_1', x: 1170, y: 978, width: 80, height: 22, damage: 2, cooldownMap: {}, zone: 'patio_oeste' },
      { id: 'sk_spikes_2', x: 2250, y: 978, width: 85, height: 22, damage: 2, cooldownMap: {}, zone: 'puerta_central' },
      { id: 'sk_spikes_3', x: 3660, y: 978, width: 80, height: 22, damage: 2, cooldownMap: {}, zone: 'patio_este' },
    ],
    portalLocations: [
      { x: 380, y: 680, zone: 'Techo Entrada' },
      { x: 890, y: 580, zone: 'Azotea Oeste' },
      { x: 1960, y: 540, zone: 'Torre Izquierda' },
      { x: 2670, y: 640, zone: 'Hangar Central' },
      { x: 3360, y: 530, zone: 'Torre Derecha' },
      { x: 4500, y: 600, zone: 'Búnker Este' },
      { x: 5010, y: 690, zone: 'Puesto Final' },
    ],
  },
};

export const ALL_MAP_IDS: MapId[] = ['green_hill', 'alliance_base', 'ruined_city', 'base_skidibi'];
