export type CharacterCategory = 'camera' | 'speaker' | 'tv';

export type CharacterId =
  | 'camera_normal'
  | 'camera_plunger'
  | 'speaker_dark'
  | 'speaker_woman'
  | 'tv_woman'
  | 'tv_dark';

export interface CharacterSkill {
  name: string;
  key: 'F' | 'Q';
  description: string;
  cooldown: number; // 30 seconds
  icon: string;
  actionType: string;
}

export interface CharacterConfig {
  id: CharacterId;
  category: CharacterCategory;
  name: string;
  title: string;
  maxHp: number;
  speed: number;
  jumpForce: number;
  color: string;
  accentColor: string;
  headType: 'camera' | 'plunger' | 'speaker' | 'speaker_woman' | 'tv_woman' | 'tv_dark';
  skills: {
    skill1: CharacterSkill; // F key
    skill2: CharacterSkill; // Q key
  };
  quote: string;
}

export interface StatusEffect {
  type: 'slow' | 'paralyze' | 'invulnerable' | 'speed_boost' | 'speaker_woman_buff' | 'grabbed' | 'carrying_ally';
  duration: number; // in seconds
  value?: number; // e.g. slow percentage (0.8 = 80%, 0.2 = 20%)
  hitsRemaining?: number; // For speaker woman (3 hits)
  hitCount?: number; // How many hits delivered
}

export interface Projectile {
  id: string;
  type: 'plunger' | 'knife' | 'spikes';
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  ownerId: string;
  facing: 1 | -1;
  duration: number;
  stunDuration: number;
}

export interface AreaEffect {
  id: string;
  type:
    | 'flashlight'
    | 'soundwave'
    | 'orange_light'
    | 'smoke_cloud'
    | 'zombie_soundwave'
    | 'zombie_laser'
    | 'hunter_astro_ring'
    | 'hunter_flight_slam'
    | 'hunter_claw_slash'
    | 'melee_slash';
  x: number;
  y: number;
  width: number;
  height: number;
  radius?: number;
  facing: 1 | -1;
  duration: number;
  maxDuration: number;
  ownerId: string;
  color: string;
  damagePerSec?: number;
  slowAmount?: number;
  stunDuration?: number;
}

export interface Entity {
  id: string;
  name: string;
  characterId: CharacterId | 'zombie';
  isPlayer: boolean;
  isZombie: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  isInfiniteHp?: boolean;
  facing: 1 | -1;
  isGrounded: boolean;
  canDoubleJump?: boolean;
  doubleJumpCooldown: number;
  doubleJumpMaxCooldown: number;
  doubleJumpActive?: boolean;
  phasingUpPlatforms?: MapPlatform[];
  dropThroughPlatforms?: MapPlatform[];
  dropThroughTimer?: number;
  statusEffects: StatusEffect[];
  skill1Cooldown: number;
  skill2Cooldown: number;
  basicAttackCooldown: number;
  isDead: boolean;
  hasEscaped: boolean;
  carryingEntityId?: string | null;
  carriedByEntityId?: string | null;
  // Visual animation timers
  animTimer: number;
  walkFrame: number;
  dashTrailTimer: number;
  invulnerableTimer: number;
  grabTimer?: number;
  // AI navigation & anti-stuck tracking
  aiStuckTimer?: number;
  aiLastX?: number;
  aiLastY?: number;
  aiUnstuckTimer?: number;
  aiUnstuckDir?: 1 | -1;
  aiWanderDir?: 1 | -1;
  aiWanderTimer?: number;
}

export interface ZombieEntity extends Entity {
  characterId: 'zombie';
  isZombie: true;
  enemyId: EnemyId;
  // Dark Speaker Zombie Abilities
  chainsawCharging: boolean;
  chainsawChargeTimer: number;
  chainsawActiveTimer: number;
  
  soundwaveCooldown: number;
  
  laserCharging: boolean;
  laserChargeTimer: number;
  laserActiveTimer: number;
  
  grabCooldown: number;
  grabbingSurvivorId: string | null;
  grabActiveTimer: number;
  
  chainsawCooldown: number;
  laserCooldown: number;

  // Hunter (Astro Toilet Híbrido) Abilities & Combo
  hunterComboStep: number; // 1, 2, or 3
  hunterComboTimer: number; // 3s combo chain window

  astroRingCooldown: number;
  astroRingCrouchTimer: number;
  astroSpeedTimer: number;
  astroSpeedHitIds: string[];

  spinCooldown: number;
  spinCharging: boolean;
  spinChargeTimer: number;
  spinDashing: boolean;
  spinDashTimer: number;
  spinDashDir: 1 | -1;
  spinHitIds: string[];
  spinGrabbingSurvivorId: string | null;
  spinGrabTimer: number;
  spinThrownSurvivorId: string | null;
  spinThrownTimer: number;

  clawCooldown: number;
  clawActiveTimer: number;
  clawHitsDone: number;
  clawNextHitTimer: number;
  clawTargetId: string | null;
  clawLastSide: 1 | -1;

  flightCooldown: number;
  flightActiveTimer: number;
  flightSlamming: boolean;

  // Enemy Sprint / Fatigue (Key T)
  isSprinting: boolean;
  sprintStamina: number; // 0..10s
  sprintMaxStamina: number; // 10s
  fatigueStopTimer: number; // 2s immobilized when exhausted
  fatigueSlowTimer: number; // 3s 80% slow after stop
  
  targetSurvivorId: string | null;
  aiStateTimer: number;
}

export interface MapPlatform {
  x: number;
  y: number;
  width: number;
  height: number;
  type: 'solid' | 'one_way' | 'bridge' | 'loop' | 'structure' | 'tunnel';
  zone: string;
  color?: string;
  hasGrass?: boolean;
}

export interface MapSpring {
  x: number;
  y: number;
  width: number;
  height: number;
  bounceForce: number;
  springTimer: number;
  zone: string;
}

export interface MapHazard {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  damage: number;
  cooldownMap: Record<string, number>;
  zone: string;
}

export interface GameZone {
  id: string;
  name: string;
  x: number;
  width: number;
  color: string;
  description: string;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
  shape?: 'circle' | 'square' | 'spark' | 'smoke' | 'note' | 'ring';
  opacity?: number;
}

export interface DamagePopup {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  isCrit?: boolean;
}

export interface EscapePortal {
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
  spawnTimer: number;
  zone: string;
}

export type GamePhase = 'select' | 'countdown' | 'playing' | 'gameover_victory' | 'gameover_defeat';

export type GameMode = 'survivor' | 'enemy';

export type EnemyId = 'dark_speaker_zombie' | 'hunter';

export type EnemySkillKey = 'Q' | 'E' | 'R' | 'F' | 'G' | 'T';

export interface EnemySkillConfig {
  key: EnemySkillKey;
  name: string;
  description: string;
  cooldown: number;
  actionType:
    | 'chainsaw'
    | 'soundwave'
    | 'laser'
    | 'grab'
    | 'astro_ring'
    | 'hunter_spin'
    | 'hunter_claws'
    | 'hunter_flight'
    | 'basic_attack'
    | 'sprint_toggle'
    | 'none';
  color: string;
  isExtra?: boolean;
}

export type MapId = 'green_hill' | 'alliance_base' | 'ruined_city' | 'base_skidibi';

export type Difficulty = 'easy' | 'normal' | 'hard';

export type GraphicsQuality = 'high' | 'low';

export type ControlMode = 'pc' | 'mobile';

export interface MatchSettings {
  mapId: MapId;
  difficulty: Difficulty;
  durationMinutes: 3 | 5 | 7;
  quality: GraphicsQuality;
  controlMode: ControlMode;
}

export interface PlayerRecords {
  matchesPlayed: number;
  wins: number;
  losses: number;
  totalEscapes: number;
  totalEliminations: number;
  totalStuns: number;
  bestTimeSurvived: number;
}

export interface MapDefinition {
  id: MapId;
  name: string;
  subtitle: string;
  themeColor: string;
  accentColor: string;
  zones: GameZone[];
  platforms: MapPlatform[];
  springs: MapSpring[];
  hazards: MapHazard[];
  portalLocations: { x: number; y: number; zone: string }[];
}

export interface EnemyConfig {
  id: EnemyId;
  name: string;
  title: string;
  speed: number;
  jumpForce: number;
  doubleJumpCooldown: number;
  color: string;
  accentColor: string;
  quote: string;
  skills: EnemySkillConfig[];
}

