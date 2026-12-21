import { ALL_CHARACTER_IDS, CHARACTERS_DATA } from '../data/characters';
import { ENEMIES_DATA } from '../data/enemies';
import { MAP_HEIGHT, MAPS_REGISTRY, MAP_WIDTH } from '../data/mapData';
import {
  AreaEffect,
  CharacterId,
  DamagePopup,
  EnemyId,
  EnemySkillKey,
  Entity,
  EscapePortal,
  GameMode,
  GamePhase,
  GameZone,
  MapHazard,
  MapPlatform,
  MapSpring,
  MatchSettings,
  Particle,
  PlayerRecords,
  Projectile,
  ZombieEntity,
} from '../types/game';
import { sound } from '../utils/audio';
import { loadMatchSettings, loadPlayerRecords, recordMatchOutcome, saveMatchSettings } from '../utils/storage';

export class GameEngine {
  public phase: GamePhase = 'select';
  public gameMode: GameMode = 'survivor';
  public selectedCharacterId: CharacterId = 'camera_normal';
  public selectedEnemyId: EnemyId = 'dark_speaker_zombie';
  public countdownTimer: number = 3;

  public player: Entity | null = null;
  public survivors: Entity[] = [];
  public zombie: ZombieEntity;
  public projectiles: Projectile[] = [];
  public areaEffects: AreaEffect[] = [];
  public particles: Particle[] = [];
  public popups: DamagePopup[] = [];

  public settings: MatchSettings = loadMatchSettings();
  public records: PlayerRecords = loadPlayerRecords();

  public zones: GameZone[] = MAPS_REGISTRY.green_hill.zones;
  public platforms: MapPlatform[] = MAPS_REGISTRY.green_hill.platforms;
  public springs: MapSpring[] = MAPS_REGISTRY.green_hill.springs;
  public hazards: MapHazard[] = MAPS_REGISTRY.green_hill.hazards;
  public portalLocations = MAPS_REGISTRY.green_hill.portalLocations;

  public matchTimer: number = 300; // Configured by settings.durationMinutes
  public isOvertime: boolean = false;
  public portal: EscapePortal | null = null;

  public cameraX: number = 0;
  public cameraY: number = 0;
  public screenShake: number = 0;
  public viewportWidth: number = 1000;
  public viewportHeight: number = 650;

  public isLastStandActive: boolean = false;
  public currentZoneName: string = 'Zona de Spawn';

  // Input states
  public keys: Record<string, boolean> = {};
  private lastDownTapTime: number = 0;

  // Stats for end screen
  public stats = {
    timeSurvived: 0,
    escapedSurvivors: [] as string[],
    deadSurvivors: [] as string[],
    stunsLanded: 0,
    damageTaken: 0,
    skillsUsed: 0,
  };

  private gameTime: number = 0;
  private hudNotifyTimer: number = 0;
  private grabDamageAccum: number = 0;
  private laserFeedbackMap: Record<string, number> = {};
  private onStateChangeCallback?: () => void;

  constructor() {
    this.loadMap(this.settings.mapId);
    this.zombie = this.createZombieEntity();
  }

  public applySettings(next: MatchSettings) {
    const mapChanged = next.mapId !== this.settings.mapId;
    this.settings = { ...next };
    saveMatchSettings(this.settings);
    if (mapChanged && this.phase === 'select') {
      this.loadMap(this.settings.mapId);
    }
    this.notify();
  }

  public toggleQuality() {
    const nextQuality = this.settings.quality === 'high' ? 'low' : 'high';
    this.settings = { ...this.settings, quality: nextQuality };
    saveMatchSettings(this.settings);
    if (nextQuality === 'low') this.screenShake = 0;
    this.notify();
  }

  public toggleControlMode() {
    const nextMode = this.settings.controlMode === 'pc' ? 'mobile' : 'pc';
    this.settings = { ...this.settings, controlMode: nextMode };
    saveMatchSettings(this.settings);
    this.notify();
  }

  private loadMap(mapId: MatchSettings['mapId']) {
    const def = MAPS_REGISTRY[mapId] || MAPS_REGISTRY.green_hill;
    this.zones = def.zones;
    this.platforms = def.platforms;
    this.springs = def.springs.map((s) => ({ ...s, springTimer: 0 }));
    this.hazards = def.hazards.map((h) => ({ ...h, cooldownMap: {} }));
    this.portalLocations = def.portalLocations;
    this.currentZoneName = def.zones[0]?.name || def.name;
  }

  public triggerShake(intensity: number) {
    if (this.settings.quality === 'low') return;
    this.screenShake = Math.max(this.screenShake, intensity);
  }

  public setOnStateChange(cb: () => void) {
    this.onStateChangeCallback = cb;
  }

  public notify() {
    if (this.onStateChangeCallback) {
      this.onStateChangeCallback();
    }
  }

  // Create Enemy entity (Dark Speaker Zombie or Hunter)
  private createZombieEntity(enemyId: EnemyId = this.selectedEnemyId): ZombieEntity {
    const isHunter = enemyId === 'hunter';
    const enemyCfg = ENEMIES_DATA[enemyId];
    return {
      id: 'zombie_boss',
      name: enemyCfg.name,
      characterId: 'zombie',
      enemyId,
      isPlayer: false,
      isZombie: true,
      x: 3200,
      y: 920,
      vx: 0,
      vy: 0,
      width: isHunter ? 48 : 44,
      height: isHunter ? 74 : 72,
      hp: isHunter ? 1400 : 1200,
      maxHp: isHunter ? 1400 : 1200,
      facing: -1,
      isGrounded: false,
      doubleJumpCooldown: 0,
      doubleJumpMaxCooldown: 6,
      doubleJumpActive: false,
      phasingUpPlatforms: [],
      dropThroughPlatforms: [],
      dropThroughTimer: 0,
      statusEffects: [],
      skill1Cooldown: 10,
      skill2Cooldown: 14,
      basicAttackCooldown: 0,
      isDead: false,
      hasEscaped: false,
      animTimer: 0,
      walkFrame: 0,
      dashTrailTimer: 0,
      invulnerableTimer: 0,

      chainsawCharging: false,
      chainsawChargeTimer: 0,
      chainsawActiveTimer: 0,
      soundwaveCooldown: 8,
      laserCharging: false,
      laserChargeTimer: 0,
      laserActiveTimer: 0,
      grabCooldown: 12,
      grabbingSurvivorId: null,
      grabActiveTimer: 0,
      chainsawCooldown: 10,
      laserCooldown: 18,

      hunterComboStep: 1,
      hunterComboTimer: 0,

      astroRingCooldown: 8,
      astroRingCrouchTimer: 0,
      astroSpeedTimer: 0,
      astroSpeedHitIds: [],

      spinCooldown: 12,
      spinCharging: false,
      spinChargeTimer: 0,
      spinDashing: false,
      spinDashTimer: 0,
      spinDashDir: -1,
      spinHitIds: [],
      spinGrabbingSurvivorId: null,
      spinGrabTimer: 0,
      spinThrownSurvivorId: null,
      spinThrownTimer: 0,

      clawCooldown: 10,
      clawActiveTimer: 0,
      clawHitsDone: 0,
      clawNextHitTimer: 0,
      clawTargetId: null,
      clawLastSide: 1,

      flightCooldown: 14,
      flightActiveTimer: 0,
      flightSlamming: false,

      isSprinting: false,
      sprintStamina: 10,
      sprintMaxStamina: 10,
      fatigueStopTimer: 0,
      fatigueSlowTimer: 0,

      targetSurvivorId: null,
      aiStateTimer: 0,
    };
  }

  // Start match countdown (Survivor Mode)
  public startMatch(characterId: CharacterId, enemyId?: EnemyId) {
    this.gameMode = 'survivor';
    this.selectedCharacterId = characterId;
    if (enemyId) {
      this.selectedEnemyId = enemyId;
    }
    this.phase = 'countdown';
    this.countdownTimer = 3;
    this.notify();
  }

  // Start match countdown (Enemy Mode)
  public startEnemyMatch(enemyId: EnemyId) {
    this.gameMode = 'enemy';
    this.selectedEnemyId = enemyId;
    this.phase = 'countdown';
    this.countdownTimer = 3;
    this.notify();
  }

  // Initialize Game Session
  public initGameSession() {
    this.loadMap(this.settings.mapId);
    this.phase = 'playing';
    this.matchTimer = this.settings.durationMinutes * 60;
    this.isOvertime = false;
    this.portal = null;
    this.isLastStandActive = false;
    this.projectiles = [];
    this.areaEffects = [];
    this.particles = [];
    this.popups = [];
    this.screenShake = 0;
    this.hudNotifyTimer = 0;
    this.grabDamageAccum = 0;
    this.laserFeedbackMap = {};
    this.stats = {
      timeSurvived: 0,
      escapedSurvivors: [],
      deadSurvivors: [],
      stunsLanded: 0,
      damageTaken: 0,
      skillsUsed: 0,
    };

    if (this.gameMode === 'enemy') {
      // ENEMY MODE: All 6 Alliance characters are AI survivors, player controls the selected enemy with infinite HP!
      const shuffled = [...ALL_CHARACTER_IDS].sort(() => Math.random() - 0.5);
      const spawnXs = [180, 400, 820, 1140, 2050, 2860];
      this.survivors = shuffled.map((charId, idx) => {
        const cfg = CHARACTERS_DATA[charId];
        return {
          id: `ai_survivor_${idx + 1}`,
          name: `IA ${cfg.name}`,
          characterId: charId,
          isPlayer: false,
          isZombie: false,
          x: spawnXs[idx] ?? 180 + idx * 90,
          y: 920,
          vx: 0,
          vy: 0,
          width: 36,
          height: 56,
          hp: cfg.maxHp,
          maxHp: cfg.maxHp,
          facing: 1,
          isGrounded: false,
          doubleJumpCooldown: 0,
          doubleJumpMaxCooldown: 5,
          doubleJumpActive: false,
          phasingUpPlatforms: [],
          dropThroughPlatforms: [],
          dropThroughTimer: 0,
          statusEffects: [],
          skill1Cooldown: Math.random() * 6,
          skill2Cooldown: Math.random() * 6,
          basicAttackCooldown: 0,
          isDead: false,
          hasEscaped: false,
          animTimer: 0,
          walkFrame: 0,
          dashTrailTimer: 0,
          invulnerableTimer: 0,
        };
      });

      const enemyCfg = ENEMIES_DATA[this.selectedEnemyId];
      this.zombie = this.createZombieEntity(this.selectedEnemyId);
      this.zombie.name = `Jugador 1 (${enemyCfg.name})`;
      this.zombie.isPlayer = true;
      this.zombie.isInfiniteHp = true;
      this.zombie.x = 1480;
      this.zombie.y = 920;
      this.zombie.facing = -1;
      // Start all player enemy abilities ready!
      this.zombie.chainsawCooldown = 0;
      this.zombie.soundwaveCooldown = 0;
      this.zombie.laserCooldown = 0;
      this.zombie.grabCooldown = 0;
      this.zombie.astroRingCooldown = 0;
      this.zombie.spinCooldown = 0;
      this.zombie.clawCooldown = 0;
      this.zombie.flightCooldown = 0;
      this.zombie.basicAttackCooldown = 0;
      this.player = this.zombie;

      sound.startMusic();
      this.notify();
      return;
    }

    // SURVIVOR MODE:
    // 1. Create Player Entity
    const playerConfig = CHARACTERS_DATA[this.selectedCharacterId];
    const playerEntity: Entity = {
      id: 'player_1',
      name: `Jugador 1 (${playerConfig.name})`,
      characterId: this.selectedCharacterId,
      isPlayer: true,
      isZombie: false,
      x: 140,
      y: 920,
      vx: 0,
      vy: 0,
      width: 36,
      height: 56,
      hp: playerConfig.maxHp,
      maxHp: playerConfig.maxHp,
      facing: 1,
      isGrounded: false,
      doubleJumpCooldown: 0,
      doubleJumpMaxCooldown: 5,
      doubleJumpActive: false,
      phasingUpPlatforms: [],
      dropThroughPlatforms: [],
      dropThroughTimer: 0,
      statusEffects: [],
      skill1Cooldown: 0,
      skill2Cooldown: 0,
      basicAttackCooldown: 0,
      isDead: false,
      hasEscaped: false,
      animTimer: 0,
      walkFrame: 0,
      dashTrailTimer: 0,
      invulnerableTimer: 0,
    };
    this.player = playerEntity;

    // 2. Select 5 distinct AI characters from the remaining 5 characters (no duplicates!)
    const remainingIds = ALL_CHARACTER_IDS.filter((id) => id !== this.selectedCharacterId);
    // Shuffle remaining IDs
    const shuffled = [...remainingIds].sort(() => Math.random() - 0.5);
    const aiSurvivors: Entity[] = shuffled.map((charId, idx) => {
      const cfg = CHARACTERS_DATA[charId];
      return {
        id: `ai_survivor_${idx + 1}`,
        name: `IA ${cfg.name}`,
        characterId: charId,
        isPlayer: false,
        isZombie: false,
        x: 180 + idx * 70,
        y: 920,
        vx: 0,
        vy: 0,
        width: 36,
        height: 56,
        hp: cfg.maxHp,
        maxHp: cfg.maxHp,
        facing: 1,
        isGrounded: false,
        doubleJumpCooldown: 0,
        doubleJumpMaxCooldown: 5,
        doubleJumpActive: false,
        phasingUpPlatforms: [],
        dropThroughPlatforms: [],
        dropThroughTimer: 0,
        statusEffects: [],
        skill1Cooldown: Math.random() * 8,
        skill2Cooldown: Math.random() * 8,
        basicAttackCooldown: 0,
        isDead: false,
        hasEscaped: false,
        animTimer: 0,
        walkFrame: 0,
        dashTrailTimer: 0,
        invulnerableTimer: 0,
      };
    });

    this.survivors = [playerEntity, ...aiSurvivors];

    // 3. Reset Selected Enemy & timers
    this.zombie = this.createZombieEntity(this.selectedEnemyId);

    sound.startMusic();
    this.notify();
  }

  // Update Game Loop (called every frame with delta seconds)
  public update(dt: number) {
    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      if (this.countdownTimer <= 0) {
        this.initGameSession();
      }
      return;
    }

    if (this.phase !== 'playing') return;

    this.gameTime += dt;
    this.stats.timeSurvived += dt;

    // Update Springs Timers
    this.springs.forEach((s) => {
      if (s.springTimer > 0) s.springTimer -= dt;
    });

    // Update Hazard Cooldowns
    this.hazards.forEach((h) => {
      Object.keys(h.cooldownMap).forEach((id) => {
        h.cooldownMap[id] -= dt;
        if (h.cooldownMap[id] <= 0) delete h.cooldownMap[id];
      });
    });

    // Match Timer logic
    this.matchTimer -= dt;

    // 4-minute mark: Escape portal appears! (at remaining time <= 60s)
    if (this.matchTimer <= 60 && (!this.portal || !this.portal.active)) {
      this.spawnEscapePortal();
    }

    // Timer reached 0:00
    if (this.matchTimer <= 0) {
      const livingCount = this.survivors.filter((s) => !s.isDead && !s.hasEscaped).length;
      if (!this.isOvertime && livingCount >= 2) {
        // Grant +30s overtime!
        this.isOvertime = true;
        this.matchTimer = 30;
        this.addDamagePopup(this.cameraX + this.viewportWidth / 2, this.cameraY + 120, '¡TIEMPO EXTRA: +30 SEGUNDOS!', '#facc15', true);
        sound.playPortalActive();
      } else {
        // Time expired! All non-escaped survivors perish!
        this.survivors.forEach((s) => {
          if (!s.isDead && !s.hasEscaped) {
            s.isDead = true;
            this.stats.deadSurvivors.push(s.name);
          }
        });
        if (this.gameMode === 'enemy') {
          const won = this.stats.escapedSurvivors.length <= this.stats.deadSurvivors.length;
          this.endGame(won ? 'gameover_victory' : 'gameover_defeat');
        } else if (this.player && this.player.isDead) {
          this.endGame('gameover_defeat');
        } else {
          this.endGame('gameover_victory');
        }
        return;
      }
    }

    // Check Last Stand Buff (When only 1 survivor is left alive)
    const activeSurvivors = this.survivors.filter((s) => !s.isDead && !s.hasEscaped);
    this.isLastStandActive = activeSurvivors.length === 1;

    // 1. Update Player Input & Movement
    if (this.gameMode === 'enemy') {
      this.updatePlayerZombieMovement(this.zombie, dt);
    } else if (this.player && !this.player.isDead && !this.player.hasEscaped) {
      this.updatePlayerMovement(this.player, dt);
    }

    // 2. Update AI Survivors
    this.survivors.forEach((s) => {
      if (!s.isPlayer && !s.isDead && !s.hasEscaped) {
        this.updateSurvivorAI(s, dt);
      }
      this.updateEntityPhysics(s, dt);
      this.updateStatusEffects(s, dt);
      this.checkHazardCollisions(s);
      this.checkPortalCollision(s);
    });

    // 3. Update Dark Speaker Zombie
    if (!this.zombie.isDead) {
      if (this.gameMode === 'enemy') {
        this.updatePlayerZombieTimers(this.zombie, dt);
      } else {
        this.updateZombieAI(this.zombie, dt);
      }
      this.updateEntityPhysics(this.zombie, dt);
      this.updateStatusEffects(this.zombie, dt);
    }

    // 4. Update Projectiles
    this.updateProjectiles(dt);

    // 5. Update Area Effects
    this.updateAreaEffects(dt);

    // 6. Update Particles & Popups
    this.updateParticles(dt);

    // 7. Update Camera Tracking & Screen Shake Decay
    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - dt * 28);
    }
    this.updateCamera();

    // 8. Check Match End Conditions
    this.checkGameConditions();

    // 9. Notify HUD periodically (~12.5 Hz) so timer, HP bars, and cooldown animations update live
    this.hudNotifyTimer += dt;
    if (this.hudNotifyTimer >= 0.08) {
      this.hudNotifyTimer = 0;
      this.notify();
    }
  }

  // Spawn Escape Portal at a random corner
  private spawnEscapePortal() {
    const randomLoc = this.portalLocations[Math.floor(Math.random() * this.portalLocations.length)];
    this.portal = {
      x: randomLoc.x,
      y: randomLoc.y,
      width: 60,
      height: 80,
      active: true,
      spawnTimer: 0,
      zone: randomLoc.zone,
    };
    sound.playPortalActive();
    this.addDamagePopup(this.portal.x + 30, this.portal.y - 20, `¡PORTAL DE ESCAPE ABIERTO EN ${randomLoc.zone.toUpperCase()}!`, '#38bdf8', true);
  }

  // Handle fresh key presses for double jump, double-tap down, and Enemy Mode skills (Q, E, R, F, G, T)
  public handleKeyDown(code: string, isRepeat: boolean = false) {
    this.keys[code] = true;
    if (isRepeat || this.phase !== 'playing') return;
    if (!this.player || this.player.isDead || this.player.hasEscaped) return;

    const isJumpKey = code === 'ArrowUp' || code === 'KeyW' || code === 'Space';
    const isDownKey = code === 'ArrowDown' || code === 'KeyS';

    if (isJumpKey) {
      if (this.player.isZombie && this.zombie.enemyId === 'hunter' && this.zombie.flightActiveTimer > 0 && !this.zombie.flightSlamming) {
        return;
      }
      if (this.player.isGrounded) {
        const isLockedByEnemyAction =
          this.player.isZombie &&
          (this.zombie.grabbingSurvivorId ||
            this.zombie.chainsawCharging ||
            this.zombie.laserCharging ||
            this.zombie.laserActiveTimer > 0 ||
            this.zombie.astroRingCrouchTimer > 0 ||
            this.zombie.spinCharging ||
            this.zombie.spinDashing ||
            this.zombie.spinGrabbingSurvivorId ||
            this.zombie.clawActiveTimer > 0 ||
            this.zombie.flightSlamming);
        if (!isLockedByEnemyAction && !this.player.statusEffects.some((e) => e.type === 'paralyze' || e.type === 'grabbed')) {
          let jumpForce = this.player.isZombie
            ? ENEMIES_DATA[this.selectedEnemyId].jumpForce
            : CHARACTERS_DATA[this.player.characterId as keyof typeof CHARACTERS_DATA].jumpForce;
          if (!this.player.isZombie && this.player.statusEffects.some((st) => st.type === 'speed_boost' || st.type === 'speaker_woman_buff')) {
            jumpForce *= 1.35;
          }
          this.player.vy = -jumpForce;
          this.player.isGrounded = false;
        }
      } else {
        this.performDoubleJump(this.player);
      }
    }

    if (isDownKey) {
      if (this.player.isZombie && this.zombie.enemyId === 'hunter' && this.zombie.flightActiveTimer > 0 && !this.zombie.flightSlamming) {
        return;
      }
      const now = performance.now();
      if (now - this.lastDownTapTime <= 380) {
        this.tryDropThrough(this.player);
        this.lastDownTapTime = 0;
      } else {
        this.lastDownTapTime = now;
      }
    }

    // Enemy Mode ability hotkeys: Q, E, R, F, plus extra G, T, and X for Hunter Flight Slam
    if (this.gameMode === 'enemy') {
      if (code === 'KeyQ') this.executeEnemySkill(this.zombie, 'Q');
      else if (code === 'KeyE') this.executeEnemySkill(this.zombie, 'E');
      else if (code === 'KeyR') this.executeEnemySkill(this.zombie, 'R');
      else if (code === 'KeyF') this.executeEnemySkill(this.zombie, 'F');
      else if (code === 'KeyG') this.executeEnemySkill(this.zombie, 'G');
      else if (code === 'KeyT') this.executeEnemySkill(this.zombie, 'T');
      else if (code === 'KeyX' && this.zombie.enemyId === 'hunter') {
        this.triggerHunterFlightSlam(this.zombie);
      }
    }
  }

  // Player Controls & Movement (Enemy Mode)
  private updatePlayerZombieMovement(z: ZombieEntity, dt: number) {
    if (z.isInfiniteHp) {
      z.hp = z.maxHp;
    }

    const isParalyzed = z.statusEffects.some((e) => e.type === 'paralyze');
    if (
      isParalyzed ||
      z.fatigueStopTimer > 0 ||
      z.grabbingSurvivorId ||
      z.chainsawCharging ||
      z.laserCharging ||
      z.laserActiveTimer > 0 ||
      z.astroRingCrouchTimer > 0 ||
      z.spinCharging ||
      z.spinDashing ||
      z.spinGrabbingSurvivorId ||
      z.clawActiveTimer > 0 ||
      z.flightSlamming
    ) {
      if (!z.spinDashing) z.vx = 0;
      return;
    }

    const enemyCfg = ENEMIES_DATA[z.enemyId];
    let speed = enemyCfg.speed;
    if (z.enemyId === 'dark_speaker_zombie' && z.chainsawActiveTimer > 0) {
      speed = 480;
    }
    if (z.enemyId === 'hunter' && z.astroSpeedTimer > 0) {
      speed *= 1.55;
    }
    if (z.isSprinting) {
      speed *= 1.5; // +50% Sprint speed (Key T)
    }
    if (z.fatigueSlowTimer > 0) {
      speed *= 0.2; // -80% Fatigue slow for 3s
    }
    z.statusEffects.forEach((st) => {
      if (st.type === 'slow') speed *= 1 - (st.value || 0.2);
    });

    let moveX = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.keys['a'] || this.keys['A']) {
      moveX -= 1;
      z.facing = -1;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD'] || this.keys['d'] || this.keys['D']) {
      moveX += 1;
      z.facing = 1;
    }

    z.vx = moveX * speed;

    // Hunter Flight steering
    if (z.enemyId === 'hunter' && z.flightActiveTimer > 0) {
      const moveUp = this.keys['ArrowUp'] || this.keys['KeyW'] || this.keys['w'] || this.keys['W'] || this.keys['Space'];
      const moveDown = this.keys['ArrowDown'] || this.keys['KeyS'] || this.keys['s'] || this.keys['S'];
      if (moveUp) {
        z.vy = -260;
      } else if (moveDown) {
        z.vy = 200;
      } else {
        const targetSkyY = 230;
        const diffY = targetSkyY - z.y;
        z.vy = Math.abs(diffY) > 12 ? Math.max(-360, Math.min(200, diffY * 3)) : Math.sin(this.gameTime * 4) * 28;
      }
      if (z.y < 80) z.y = 80;
      if (z.y > 760) z.y = 760;
      return;
    }

    const wantsJump = this.keys['ArrowUp'] || this.keys['KeyW'] || this.keys['w'] || this.keys['W'] || this.keys['Space'];
    if (wantsJump && z.isGrounded) {
      z.vy = -enemyCfg.jumpForce;
      z.isGrounded = false;
    }
  }

  // Tick timers, active attacks, grab hold, and auto melee strike for player-controlled Enemy
  private updatePlayerZombieTimers(z: ZombieEntity, dt: number) {
    if (z.isInfiniteHp) {
      z.hp = z.maxHp;
    }

    // Clamp cooldowns cleanly at 0
    z.basicAttackCooldown = Math.max(0, z.basicAttackCooldown - dt);
    z.chainsawCooldown = Math.max(0, z.chainsawCooldown - dt);
    z.soundwaveCooldown = Math.max(0, z.soundwaveCooldown - dt);
    z.laserCooldown = Math.max(0, z.laserCooldown - dt);
    z.grabCooldown = Math.max(0, z.grabCooldown - dt);
    z.astroRingCooldown = Math.max(0, z.astroRingCooldown - dt);
    z.spinCooldown = Math.max(0, z.spinCooldown - dt);
    z.clawCooldown = Math.max(0, z.clawCooldown - dt);
    z.flightCooldown = Math.max(0, z.flightCooldown - dt);

    // Update Sprint (T) stamina & exhaustion/fatigue penalties
    this.updateEnemySprintAndFatigue(z, dt);

    if (z.enemyId === 'hunter') {
      this.updateHunterCombat(z, dt, false);
      return;
    }

    const isParalyzed = z.statusEffects.some((e) => e.type === 'paralyze');
    if (isParalyzed) {
      z.vx = 0;
      this.cancelAllEnemyActionsOnStun(z);
      return;
    }

    // Active grab
    if (z.grabbingSurvivorId) {
      z.grabActiveTimer -= dt;
      this.grabDamageAccum += dt;
      z.vx = 0;

      const victim = this.survivors.find((s) => s.id === z.grabbingSurvivorId);
      if (!victim || victim.isDead || victim.hasEscaped) {
        this.releaseGrabbedSurvivor();
        return;
      }

      victim.x = z.x + (z.facing === 1 ? 26 : -26);
      victim.y = Math.min(1000 - victim.height, z.y + 8);
      victim.vx = 0;
      victim.vy = 0;

      if (this.grabDamageAccum >= 1.0) {
        this.grabDamageAccum -= 1.0;
        this.dealDamageToSurvivor(victim, 3, 'AGARRE');
      }

      if (z.grabActiveTimer <= 0) {
        this.releaseGrabbedSurvivor();
      }
      return;
    }

    // Chainsaw charge / sprint
    if (z.chainsawCharging) {
      z.chainsawChargeTimer -= dt;
      if (z.chainsawChargeTimer <= 0) {
        z.chainsawCharging = false;
        z.chainsawActiveTimer = 10;
        sound.playChainsaw();
        this.triggerShake(7);
        this.addDamagePopup(z.x, z.y - 25, '🔥 ¡SIERRA DESATADA!', '#f97316', true);
      }
      return;
    }
    if (z.chainsawActiveTimer > 0) {
      z.chainsawActiveTimer = Math.max(0, z.chainsawActiveTimer - dt);
    }

    // Laser charge / active
    if (z.laserCharging) {
      z.laserChargeTimer -= dt;
      if (z.laserChargeTimer <= 0) {
        z.laserCharging = false;
        z.laserActiveTimer = 5;
        sound.playSoundwave();
        this.triggerShake(9);
        this.areaEffects.push({
          id: `zombie_laser_${Date.now()}`,
          type: 'zombie_laser',
          x: z.x + (z.facing === 1 ? z.width : 0),
          y: z.y + 35,
          width: 550,
          height: 36,
          facing: z.facing,
          duration: 5,
          maxDuration: 5,
          ownerId: z.id,
          color: '#ef4444',
          damagePerSec: 4,
        });
      }
      return;
    }
    if (z.laserActiveTimer > 0) {
      z.laserActiveTimer = Math.max(0, z.laserActiveTimer - dt);
      return;
    }
    // Note: Player basic attack is MANUAL via G, Left Click, or Right Click!
  }

  // Toggle Sprint (Key T) for player-controlled Enemy
  public toggleEnemySprint(z: ZombieEntity) {
    if (z.fatigueStopTimer > 0 || z.fatigueSlowTimer > 0) {
      this.addDamagePopup(z.x + z.width / 2, z.y - 24, '😫 ¡CANSADO! ESPERA...', '#fbbf24');
      return;
    }
    if (z.isSprinting) {
      z.isSprinting = false;
      this.addDamagePopup(z.x + z.width / 2, z.y - 22, 'CARRERA DETENIDA', '#94a3b8');
    } else if (z.sprintStamina > 0.25) {
      z.isSprinting = true;
      this.addDamagePopup(z.x + z.width / 2, z.y - 24, '💨 ¡CORRIENDO (+50%)!', '#10b981', true);
    } else {
      this.addDamagePopup(z.x + z.width / 2, z.y - 24, '⚠ ESTAMINA INSUFICIENTE', '#fbbf24');
    }
    this.notify();
  }

  private updateEnemySprintAndFatigue(z: ZombieEntity, dt: number) {
    if (z.fatigueStopTimer > 0) {
      z.isSprinting = false;
      z.fatigueStopTimer = Math.max(0, z.fatigueStopTimer - dt);
      z.vx = 0;
      if (z.fatigueStopTimer <= 0) {
        z.fatigueSlowTimer = 3; // Then slowed 80% for 3s
        this.addDamagePopup(z.x + z.width / 2, z.y - 24, '🐢 ¡LENTO -80% (3s)!', '#38bdf8', true);
      }
      return;
    }

    if (z.fatigueSlowTimer > 0) {
      z.isSprinting = false;
      z.fatigueSlowTimer = Math.max(0, z.fatigueSlowTimer - dt);
      return;
    }

    if (z.isSprinting) {
      z.sprintStamina = Math.max(0, z.sprintStamina - dt);
      if (this.settings.quality === 'high' && Math.abs(z.vx) > 20 && Math.random() < 0.45) {
        this.particles.push({
          x: z.x + z.width / 2 - z.facing * 12,
          y: z.y + z.height - 4,
          vx: -z.facing * (70 + Math.random() * 50),
          vy: -(Math.random() * 45),
          life: 0.22,
          maxLife: 0.22,
          color: '#10b981',
          size: 3.5,
          shape: 'circle',
        });
      }
      if (z.sprintStamina <= 0) {
        z.isSprinting = false;
        z.fatigueStopTimer = 2; // Stops completely for 2s
        this.addDamagePopup(z.x + z.width / 2, z.y - 28, '😫 ¡AGOTADO! (2s QUIETO)', '#ef4444', true);
      }
    } else if (z.sprintStamina < z.sprintMaxStamina) {
      z.sprintStamina = Math.min(z.sprintMaxStamina, z.sprintStamina + dt);
    }
  }

  // Manual Enemy Basic Attack (G, Left Click, Right Click)
  public performEnemyBasicAttack(z: ZombieEntity) {
    if (this.phase !== 'playing' || z.isDead) return;
    if (z.statusEffects.some((e) => e.type === 'paralyze') || z.fatigueStopTimer > 0) return;
    if (
      z.grabbingSurvivorId ||
      z.chainsawCharging ||
      z.laserCharging ||
      z.laserActiveTimer > 0 ||
      z.astroRingCrouchTimer > 0 ||
      z.spinCharging ||
      z.spinDashing ||
      z.spinGrabbingSurvivorId ||
      z.clawActiveTimer > 0 ||
      z.flightActiveTimer > 0 ||
      z.flightSlamming
    ) {
      return;
    }
    if (z.basicAttackCooldown > 0) return;

    const target = this.survivors.find(
      (s) => !s.isDead && !s.hasEscaped && this.checkZombieReach(z, s, 42, 24)
    );

    // Always spawn crisp melee slash swing visual on manual attack
    this.areaEffects.push({
      id: `slash_${Date.now()}_${Math.random()}`,
      type: 'melee_slash',
      x: z.x + z.width / 2 + z.facing * 26,
      y: z.y + z.height * 0.45,
      width: 56,
      height: 56,
      facing: z.facing,
      duration: 0.18,
      maxDuration: 0.18,
      ownerId: z.id,
      color: z.enemyId === 'hunter' ? '#f59e0b' : z.chainsawActiveTimer > 0 ? '#f97316' : '#ef4444',
    });

    if (z.enemyId === 'hunter') {
      if (target) {
        this.performHunterComboHit(z, target);
      } else {
        z.basicAttackCooldown = 0.45; // Snappy whiff cooldown
        sound.playPunch();
      }
      this.notify();
      return;
    }

    // Dark Speaker Zombie manual basic attack
    z.basicAttackCooldown = target ? 3 : 0.6;
    sound.playPunch();
    if (target) {
      if (z.chainsawActiveTimer > 0) {
        this.dealDamageToSurvivor(target, 15, 'SIERRA CORTANTE');
        this.triggerShake(8);
        z.chainsawActiveTimer = 0;
      } else {
        this.dealDamageToSurvivor(target, 9, 'GOLPE ZOMBIE');
        this.triggerShake(4);
      }
    }
    this.notify();
  }

  // Execute player Enemy Mode ability by key (Q, E, R, F, extra G, T)
  public executeEnemySkill(z: ZombieEntity, key: EnemySkillKey) {
    if (this.phase !== 'playing' || z.isDead) return;
    if (z.statusEffects.some((e) => e.type === 'paralyze')) return;

    const enemyCfg = ENEMIES_DATA[z.enemyId];
    const skillCfg = enemyCfg.skills.find((s) => s.key === key);
    if (!skillCfg || skillCfg.actionType === 'none') {
      return;
    }

    // Manual Basic Attack (G) and Sprint Toggle (T)
    if (skillCfg.actionType === 'basic_attack') {
      this.performEnemyBasicAttack(z);
      return;
    }
    if (skillCfg.actionType === 'sprint_toggle') {
      this.toggleEnemySprint(z);
      return;
    }

    // Allow manual cancel of Hunter Claws or triggering Flight Slam via R while flying
    if (skillCfg.actionType === 'hunter_claws' && z.clawActiveTimer > 0) {
      this.cancelHunterClaws(z, 'GARRAS CANCELADAS');
      return;
    }
    if (skillCfg.actionType === 'hunter_flight' && z.flightActiveTimer > 0 && !z.flightSlamming) {
      this.triggerHunterFlightSlam(z);
      return;
    }

    if (
      z.grabbingSurvivorId ||
      z.chainsawCharging ||
      z.laserCharging ||
      z.laserActiveTimer > 0 ||
      z.astroRingCrouchTimer > 0 ||
      z.spinCharging ||
      z.spinDashing ||
      z.spinGrabbingSurvivorId ||
      z.clawActiveTimer > 0 ||
      z.flightActiveTimer > 0 ||
      z.flightSlamming
    ) {
      return;
    }

    if (skillCfg.actionType === 'chainsaw') {
      if (z.chainsawCooldown > 0 || z.chainsawActiveTimer > 0) return;
      z.chainsawCharging = true;
      z.chainsawChargeTimer = 0.5;
      z.chainsawCooldown = skillCfg.cooldown;
      this.stats.skillsUsed++;
      this.addDamagePopup(z.x + z.width / 2, z.y - 24, '⚙️ CARGANDO SIERRA...', '#fb923c', true);
      this.notify();
    } else if (skillCfg.actionType === 'soundwave') {
      if (z.soundwaveCooldown > 0) return;
      z.soundwaveCooldown = skillCfg.cooldown;
      this.stats.skillsUsed++;
      sound.playSoundwave();
      this.areaEffects.push({
        id: `z_sound_${Date.now()}`,
        type: 'zombie_soundwave',
        x: z.x + z.width / 2,
        y: z.y + z.height / 2,
        width: 380,
        height: 380,
        radius: 220,
        facing: z.facing,
        duration: 0.8,
        maxDuration: 0.8,
        ownerId: z.id,
        color: '#ef4444',
      });
      this.survivors.forEach((s) => {
        if (s.isDead || s.hasEscaped) return;
        const d = Math.hypot(s.x - z.x, s.y - z.y);
        if (d <= 145) {
          this.applyStatus(s, { type: 'paralyze', duration: 2 });
          s.vx = (s.x > z.x ? 1 : -1) * 450;
          this.dealDamageToSurvivor(s, 5, 'ONDA SÓNICA');
          this.stats.stunsLanded++;
        } else if (d <= 360) {
          this.applyStatus(s, { type: 'slow', duration: 4, value: 0.2 });
          this.addDamagePopup(s.x, s.y - 20, '❄️ RELENTIZADO (20%)', '#38bdf8');
        }
      });
      this.notify();
    } else if (skillCfg.actionType === 'laser') {
      if (z.laserCooldown > 0) return;
      z.laserCharging = true;
      z.laserChargeTimer = 2;
      z.laserCooldown = skillCfg.cooldown;
      this.stats.skillsUsed++;
      this.addDamagePopup(z.x + z.width / 2, z.y - 25, '🔴 CARGANDO LÁSER ROJO Y NEGRO (2s)...', '#ef4444', true);
      this.notify();
    } else if (skillCfg.actionType === 'grab') {
      if (z.grabCooldown > 0) return;
      const nearby = this.survivors.find(
        (s) => !s.isDead && !s.hasEscaped && this.checkZombieReach(z, s, 36, 24)
      );
      if (!nearby) {
        this.addDamagePopup(z.x + z.width / 2, z.y - 24, '⚠ ACÉRCATE A UN SOBREVIVIENTE', '#fbbf24');
        return;
      }
      z.grabbingSurvivorId = nearby.id;
      z.grabActiveTimer = 8;
      z.grabCooldown = skillCfg.cooldown;
      this.grabDamageAccum = 0;
      this.stats.skillsUsed++;
      nearby.statusEffects.push({ type: 'grabbed', duration: 8 });
      sound.playGrab();
      this.addDamagePopup(z.x + z.width / 2, z.y - 24, '💀 ¡AGARRE MORTAL (8s)!', '#ef4444', true);
      this.notify();
    } else if (skillCfg.actionType === 'astro_ring') {
      if (z.astroRingCooldown > 0) return;
      this.startHunterAstroRing(z, skillCfg.cooldown);
      this.stats.skillsUsed++;
      this.notify();
    } else if (skillCfg.actionType === 'hunter_spin') {
      if (z.spinCooldown > 0) return;
      this.startHunterSpin(z, skillCfg.cooldown);
      this.stats.skillsUsed++;
      this.notify();
    } else if (skillCfg.actionType === 'hunter_claws') {
      if (z.clawCooldown > 0) return;
      const nearby = this.survivors.find(
        (s) => !s.isDead && !s.hasEscaped && this.checkZombieReach(z, s, 46, 28)
      );
      if (!nearby) {
        this.addDamagePopup(z.x + z.width / 2, z.y - 24, '⚠ ACÉRCATE A UN SOBREVIVIENTE', '#fbbf24');
        return;
      }
      this.startHunterClaws(z, nearby, skillCfg.cooldown);
      this.stats.skillsUsed++;
      this.notify();
    } else if (skillCfg.actionType === 'hunter_flight') {
      if (z.flightCooldown > 0) return;
      this.startHunterFlight(z, skillCfg.cooldown);
      this.stats.skillsUsed++;
      this.notify();
    }
  }

  // --- HUNTER (ASTRO TOILET HÍBRIDO) ABILITY HELPERS ---

  private startHunterAstroRing(z: ZombieEntity, cooldown: number) {
    z.astroRingCooldown = cooldown;
    z.astroRingCrouchTimer = 0.55;
    z.vx = 0;
    sound.playAstroScream();
    this.addDamagePopup(z.x + z.width / 2, z.y - 26, '🟠 ¡ARO ASTRO!', '#f59e0b', true);
  }

  private startHunterSpin(z: ZombieEntity, cooldown: number) {
    z.spinCooldown = cooldown;
    z.spinCharging = true;
    z.spinChargeTimer = 3;
    z.spinDashing = false;
    z.spinHitIds = [];
    z.spinDashDir = z.facing;
    z.vx = 0;
    this.addDamagePopup(z.x + z.width / 2, z.y - 26, '🌀 CARGANDO GIRO (3s)...', '#ea580c', true);
  }

  private startHunterClaws(z: ZombieEntity, target: Entity, cooldown: number) {
    z.clawCooldown = cooldown;
    z.clawActiveTimer = 3;
    z.clawHitsDone = 0;
    z.clawNextHitTimer = 0.05;
    z.clawTargetId = target.id;
    z.clawLastSide = -1; // First slash will be right (1), alternating R/L (5 each)
    z.facing = target.x >= z.x ? 1 : -1;
    z.vx = 0;
    this.addDamagePopup(z.x + z.width / 2, z.y - 26, '⚔️ ¡GARRAS (10 GOLPES)!', '#ef4444', true);
  }

  private cancelHunterClaws(z: ZombieEntity, msg: string) {
    z.clawActiveTimer = 0;
    z.clawHitsDone = 0;
    z.clawTargetId = null;
    this.addDamagePopup(z.x + z.width / 2, z.y - 24, msg, '#fbbf24');
  }

  private startHunterFlight(z: ZombieEntity, cooldown: number) {
    z.flightCooldown = cooldown;
    z.flightActiveTimer = 15;
    z.flightSlamming = false;
    z.isGrounded = false;
    z.vy = -420;
    sound.playFlightLaunch();
    this.addDamagePopup(z.x + z.width / 2, z.y - 26, '🚀 ¡VUELO ASTRO (15s) — [X] CAER!', '#38bdf8', true);
  }

  public triggerHunterFlightSlam(z: ZombieEntity) {
    if (z.flightActiveTimer <= 0 || z.flightSlamming) return;
    z.flightActiveTimer = 0;
    z.flightSlamming = true;
    z.vx = 0;
    z.vy = 1150;
    sound.playSpinDash();
    this.addDamagePopup(z.x + z.width / 2, z.y - 24, '☄️ ¡CAÍDA ASTRO!', '#f97316', true);
  }

  private executeHunterFlightSlamImpact(z: ZombieEntity) {
    z.flightSlamming = false;
    sound.playFlightSlam();
    this.triggerShake(14);
    const cx = z.x + z.width / 2;
    const cy = z.y + z.height;
    this.areaEffects.push({
      id: `hunter_slam_${Date.now()}`,
      type: 'hunter_flight_slam',
      x: cx,
      y: cy - 10,
      width: 420,
      height: 120,
      radius: 220,
      facing: z.facing,
      duration: 0.7,
      maxDuration: 0.7,
      ownerId: z.id,
      color: '#f59e0b',
    });
    for (let i = 0; i < 16; i++) {
      this.particles.push({
        x: cx,
        y: cy - 6,
        vx: (Math.random() - 0.5) * 520,
        vy: -(Math.random() * 260 + 80),
        life: 0.45,
        maxLife: 0.45,
        color: i % 2 === 0 ? '#f59e0b' : '#ef4444',
        size: 5 + Math.random() * 4,
        shape: 'circle',
      });
    }
    this.survivors.forEach((s) => {
      if (s.isDead || s.hasEscaped) return;
      const dist = Math.hypot(s.x + s.width / 2 - cx, s.y + s.height / 2 - cy);
      if (dist <= 220) {
        this.applyStatus(s, { type: 'paralyze', duration: 2 });
        this.dealDamageToSurvivor(s, 10, 'IMPACTO VUELO');
        s.vx = (s.x + s.width / 2 >= cx ? 1 : -1) * 520;
        s.vy = -260;
        this.stats.stunsLanded++;
      }
    });
    this.addDamagePopup(cx, z.y - 30, '💥 ¡ONDA DE IMPACTO!', '#f97316', true);
  }

  private cancelAllEnemyActionsOnStun(z: ZombieEntity) {
    if (z.grabbingSurvivorId) {
      this.releaseGrabbedSurvivor();
    }
    if (z.spinGrabbingSurvivorId) {
      const victim = this.survivors.find((s) => s.id === z.spinGrabbingSurvivorId);
      if (victim) {
        victim.statusEffects = victim.statusEffects.filter((e) => e.type !== 'grabbed');
      }
      z.spinGrabbingSurvivorId = null;
      z.spinGrabTimer = 0;
    }
    if (z.clawActiveTimer > 0) {
      this.cancelHunterClaws(z, '¡GARRAS INTERRUMPIDAS!');
    }
    z.chainsawCharging = false;
    z.chainsawActiveTimer = 0;
    z.laserCharging = false;
    z.laserActiveTimer = 0;
    z.astroRingCrouchTimer = 0;
    z.spinCharging = false;
    z.spinChargeTimer = 0;
    z.spinDashing = false;
    z.spinDashTimer = 0;
    z.flightActiveTimer = 0;
    z.flightSlamming = false;
  }

  // Update Hunter active abilities, thrown survivor physics, combo window, and melee hits
  private updateHunterCombat(z: ZombieEntity, dt: number, isAI: boolean) {
    // Track thrown survivor collision from Giro (4th target throw)
    if (z.spinThrownSurvivorId) {
      z.spinThrownTimer -= dt;
      const thrown = this.survivors.find((s) => s.id === z.spinThrownSurvivorId);
      if (!thrown || thrown.isDead || thrown.hasEscaped || z.spinThrownTimer <= 0) {
        z.spinThrownSurvivorId = null;
        z.spinThrownTimer = 0;
      } else {
        const hitOther = this.survivors.find(
          (other) =>
            other.id !== thrown.id &&
            !other.isDead &&
            !other.hasEscaped &&
            this.checkAABB(
              { x: thrown.x - 10, y: thrown.y - 10, width: thrown.width + 20, height: thrown.height + 20 },
              other
            )
        );
        if (hitOther) {
          this.dealDamageToSurvivor(thrown, 15, 'IMPACTO GIRO');
          this.dealDamageToSurvivor(hitOther, 15, 'CHOQUE LANZADO');
          hitOther.vx = (thrown.vx >= 0 ? 1 : -1) * 420;
          thrown.vx *= -0.35;
          sound.playFlightSlam();
          z.spinThrownSurvivorId = null;
          z.spinThrownTimer = 0;
        } else if (thrown.isGrounded && z.spinThrownTimer < 0.9) {
          this.dealDamageToSurvivor(thrown, 15, 'IMPACTO SUELO');
          z.spinThrownSurvivorId = null;
          z.spinThrownTimer = 0;
        }
      }
    }

    // Combo timer window (3s)
    if (z.hunterComboTimer > 0) {
      z.hunterComboTimer -= dt;
      if (z.hunterComboTimer <= 0) {
        z.hunterComboTimer = 0;
        z.hunterComboStep = 1;
      }
    }

    // Speed boost after Aro Astro (6s; collision deals 35 dmg)
    if (z.astroSpeedTimer > 0) {
      z.astroSpeedTimer = Math.max(0, z.astroSpeedTimer - dt);
      if (Math.random() < 0.45) {
        this.particles.push({
          x: z.x + z.width / 2,
          y: z.y + z.height / 2,
          vx: -z.facing * (40 + Math.random() * 60),
          vy: (Math.random() - 0.5) * 60,
          life: 0.25,
          maxLife: 0.25,
          color: '#f59e0b',
          size: 4 + Math.random() * 3,
          shape: 'circle',
        });
      }
      this.survivors.forEach((s) => {
        if (s.isDead || s.hasEscaped || z.astroSpeedHitIds.includes(s.id)) return;
        if (this.checkZombieReach(z, s, 14, 10)) {
          z.astroSpeedHitIds.push(s.id);
          this.dealDamageToSurvivor(s, 35, 'CHOQUE ASTRO');
          s.vx = (s.x >= z.x ? 1 : -1) * 580;
          s.vy = -260;
          sound.playFlightSlam();
          this.addDamagePopup(s.x, s.y - 28, '💥 ¡CHOQUE ASTRO -35!', '#f59e0b', true);
        }
      });
    }

    // Stun/Paralyze cancels active Hunter abilities immediately
    const isParalyzed = z.statusEffects.some((e) => e.type === 'paralyze');
    if (isParalyzed) {
      z.vx = 0;
      this.cancelAllEnemyActionsOnStun(z);
      return;
    }

    // 1. Aro Astro crouch/scream phase -> triggers shockwave -> starts 6s speed boost
    if (z.astroRingCrouchTimer > 0) {
      z.astroRingCrouchTimer -= dt;
      z.vx = 0;
      if (z.astroRingCrouchTimer <= 0) {
        z.astroRingCrouchTimer = 0;
        const cx = z.x + z.width / 2;
        const cy = z.y + z.height / 2;
        this.areaEffects.push({
          id: `hunter_astro_${Date.now()}`,
          type: 'hunter_astro_ring',
          x: cx,
          y: cy,
          width: 440,
          height: 440,
          radius: 260,
          facing: z.facing,
          duration: 0.85,
          maxDuration: 0.85,
          ownerId: z.id,
          color: '#f59e0b',
        });
        this.survivors.forEach((s) => {
          if (s.isDead || s.hasEscaped) return;
          const d = Math.hypot(s.x + s.width / 2 - cx, s.y + s.height / 2 - cy);
          if (d <= 165) {
            this.applyStatus(s, { type: 'paralyze', duration: 3 });
            s.vx = (s.x >= z.x ? 1 : -1) * 480;
            this.dealDamageToSurvivor(s, 9, 'ARO ASTRO');
            this.stats.stunsLanded++;
          } else if (d <= 400) {
            this.applyStatus(s, { type: 'slow', duration: 4, value: 0.2 });
            this.addDamagePopup(s.x, s.y - 20, '❄️ RELENTIZADO (20% · 4s)', '#38bdf8');
          }
        });
        z.astroSpeedTimer = 6;
        z.astroSpeedHitIds = [];
        this.addDamagePopup(cx, z.y - 28, '⚡ ¡VELOCIDAD ASTRO (6s)!', '#fbbf24', true);
      }
      return;
    }

    // 2. Giro charging (3s stationary)
    if (z.spinCharging) {
      z.spinChargeTimer -= dt;
      z.vx = 0;
      if (Math.random() < 0.6) {
        this.particles.push({
          x: z.x + z.width / 2 + (Math.random() - 0.5) * 60,
          y: z.y + z.height / 2 + (Math.random() - 0.5) * 60,
          vx: (Math.random() - 0.5) * 90,
          vy: (Math.random() - 0.5) * 90,
          life: 0.22,
          maxLife: 0.22,
          color: '#ea580c',
          size: 4,
          shape: 'circle',
        });
      }
      if (z.spinChargeTimer <= 0) {
        z.spinCharging = false;
        z.spinDashing = true;
        z.spinDashTimer = 1.45;
        z.spinDashDir = z.facing;
        z.spinHitIds = [];
        sound.playSpinDash();
        this.addDamagePopup(z.x + z.width / 2, z.y - 26, '🌀 ¡GIRO ASTRO!', '#f97316', true);
      }
      return;
    }

    // 3. Giro dashing (pierce first 3 for 15 dmg; 4th triggers grab + 10 dmg + throw for 15 dmg)
    if (z.spinDashing) {
      z.spinDashTimer -= dt;
      z.vx = z.spinDashDir * 900;
      z.vy = 0;
      if (Math.random() < 0.8) {
        this.particles.push({
          x: z.x + z.width / 2,
          y: z.y + z.height / 2,
          vx: -z.spinDashDir * 120,
          vy: (Math.random() - 0.5) * 80,
          life: 0.2,
          maxLife: 0.2,
          color: '#fb923c',
          size: 6,
          shape: 'circle',
        });
      }
      for (const s of this.survivors) {
        if (s.isDead || s.hasEscaped || z.spinHitIds.includes(s.id)) continue;
        if (this.checkZombieReach(z, s, 16, 12)) {
          z.spinHitIds.push(s.id);
          if (z.spinHitIds.length <= 3) {
            this.dealDamageToSurvivor(s, 15, `GIRO (${z.spinHitIds.length}/3)`);
            sound.playPunch();
          } else {
            // 4th survivor: Stop, grab, deal 10 damage, then throw at nearby survivor!
            z.spinDashing = false;
            z.spinDashTimer = 0;
            z.vx = 0;
            z.spinGrabbingSurvivorId = s.id;
            z.spinGrabTimer = 0.55;
            s.statusEffects.push({ type: 'grabbed', duration: 0.7 });
            this.dealDamageToSurvivor(s, 10, 'AGARRE DE GIRO');
            sound.playGrab();
            this.addDamagePopup(z.x + z.width / 2, z.y - 30, '🔥 ¡4º ATRAPADO — LANZANDO!', '#ef4444', true);
            break;
          }
        }
      }
      if (z.spinDashTimer <= 0 || z.x <= 14 || z.x >= MAP_WIDTH - z.width - 14) {
        z.spinDashing = false;
        z.spinDashTimer = 0;
      }
      return;
    }

    // 4. Giro grab-and-throw
    if (z.spinGrabbingSurvivorId) {
      z.spinGrabTimer -= dt;
      z.vx = 0;
      const victim = this.survivors.find((s) => s.id === z.spinGrabbingSurvivorId);
      if (!victim || victim.isDead || victim.hasEscaped) {
        z.spinGrabbingSurvivorId = null;
        z.spinGrabTimer = 0;
        return;
      }
      victim.x = z.x + (z.facing === 1 ? 30 : -30);
      victim.y = Math.min(1000 - victim.height, z.y + 4);
      victim.vx = 0;
      victim.vy = 0;
      if (z.spinGrabTimer <= 0) {
        victim.statusEffects = victim.statusEffects.filter((e) => e.type !== 'grabbed');
        // Aim at nearest other living survivor
        const others = this.survivors.filter((o) => o.id !== victim.id && !o.isDead && !o.hasEscaped);
        let nearest: Entity | null = null;
        let bestDist = Infinity;
        for (const o of others) {
          const d = Math.hypot(o.x - z.x, o.y - z.y);
          if (d < bestDist) {
            bestDist = d;
            nearest = o;
          }
        }
        if (nearest) {
          const dx = nearest.x - victim.x;
          const dy = nearest.y - victim.y;
          const len = Math.max(1, Math.hypot(dx, dy));
          victim.vx = (dx / len) * 760;
          victim.vy = Math.min(-240, (dy / len) * 420 - 180);
          z.facing = dx >= 0 ? 1 : -1;
        } else {
          victim.vx = z.facing * 720;
          victim.vy = -260;
        }
        victim.isGrounded = false;
        z.spinThrownSurvivorId = victim.id;
        z.spinThrownTimer = 1.25;
        z.spinGrabbingSurvivorId = null;
        sound.playPunch();
        this.addDamagePopup(victim.x, victim.y - 24, '💨 ¡LANZADO!', '#f97316', true);
      }
      return;
    }

    // 5. Garras (5 right + 5 left = 10 hits in 3s, 5 dmg each, cancellable on stun)
    if (z.clawActiveTimer > 0) {
      z.clawActiveTimer -= dt;
      z.clawNextHitTimer -= dt;
      z.vx = 0;
      const target = this.survivors.find((s) => s.id === z.clawTargetId);
      if (!target || target.isDead || target.hasEscaped) {
        this.cancelHunterClaws(z, 'GARRAS FINALIZADAS');
        return;
      }
      // Keep target within close claw range while slashing if close
      const dist = Math.hypot(target.x - z.x, target.y - z.y);
      if (dist > 150) {
        this.cancelHunterClaws(z, 'OBJETIVO FUERA DE ALCANCE');
        return;
      }
      z.facing = target.x >= z.x ? 1 : -1;
      if (z.clawNextHitTimer <= 0 && z.clawHitsDone < 10) {
        z.clawNextHitTimer = 0.3;
        z.clawHitsDone++;
        z.clawLastSide = (z.clawLastSide * -1) as 1 | -1;
        sound.playClawSlash();
        const sideLabel = z.clawLastSide === 1 ? 'DER' : 'IZQ';
        this.areaEffects.push({
          id: `hunter_claw_${Date.now()}_${z.clawHitsDone}`,
          type: 'hunter_claw_slash',
          x: z.x + z.width / 2 + z.clawLastSide * 26,
          y: z.y + 34,
          width: 48,
          height: 48,
          facing: z.clawLastSide,
          duration: 0.18,
          maxDuration: 0.18,
          ownerId: z.id,
          color: z.clawLastSide === 1 ? '#ef4444' : '#f97316',
        });
        this.dealDamageToSurvivor(target, 5, `GARRA ${sideLabel} ${z.clawHitsDone}/10`);
      }
      if (z.clawHitsDone >= 10 || z.clawActiveTimer <= 0) {
        z.clawActiveTimer = 0;
        z.clawTargetId = null;
      }
      return;
    }

    // 6. Vuelo Slamming (falling rapidly toward ground)
    if (z.flightSlamming) {
      z.vx = 0;
      z.vy = Math.max(z.vy, 1150);
      if (z.isGrounded) {
        this.executeHunterFlightSlamImpact(z);
      }
      return;
    }

    // 7. Vuelo Levitating (15s, auto-slam for AI when survivor is directly below)
    if (z.flightActiveTimer > 0) {
      z.flightActiveTimer -= dt;
      if (Math.random() < 0.55) {
        this.particles.push({
          x: z.x + z.width / 2 + (Math.random() - 0.5) * 18,
          y: z.y + z.height,
          vx: (Math.random() - 0.5) * 60,
          vy: 140 + Math.random() * 80,
          life: 0.28,
          maxLife: 0.28,
          color: Math.random() > 0.4 ? '#38bdf8' : '#f59e0b',
          size: 4 + Math.random() * 3,
          shape: 'circle',
        });
      }
      if (isAI) {
        const targetBelow = this.survivors.find(
          (s) =>
            !s.isDead &&
            !s.hasEscaped &&
            Math.abs(s.x - z.x) <= 95 &&
            s.y > z.y + 80
        );
        if (targetBelow && z.flightActiveTimer < 13.8) {
          this.triggerHunterFlightSlam(z);
          return;
        }
        // Steer horizontally toward closest survivor while flying
        const living = this.survivors.filter((s) => !s.isDead && !s.hasEscaped);
        if (living.length > 0) {
          let best = living[0];
          let minDx = Math.abs(best.x - z.x);
          for (const s of living) {
            const dx = Math.abs(s.x - z.x);
            if (dx < minDx) {
              minDx = dx;
              best = s;
            }
          }
          const dir: 1 | -1 = best.x >= z.x ? 1 : -1;
          z.facing = dir;
          z.vx = dir * (minDx > 24 ? 340 : 0);
        }
        const targetSkyY = 250;
        const diffY = targetSkyY - z.y;
        z.vy = Math.abs(diffY) > 12 ? Math.max(-360, Math.min(200, diffY * 3)) : 0;
      }
      if (z.flightActiveTimer <= 0) {
        z.flightActiveTimer = 0;
        this.addDamagePopup(z.x + z.width / 2, z.y - 24, 'VUELO TERMINADO', '#94a3b8');
      }
      return;
    }

    // 8. Basic 3-hit Combo Attack is manual (G / Click) for players; AI triggers it in updateZombieAI
  }

  private performHunterComboHit(z: ZombieEntity, target: Entity) {
    z.basicAttackCooldown = 1.0; // Allows chaining Hit 2 & Hit 3 inside the 3s combo window!
    sound.playPunch();
    const step = z.hunterComboStep;
    if (step === 1) {
      this.dealDamageToSurvivor(target, 8, 'GOLPE 1/3');
      z.hunterComboStep = 2;
      z.hunterComboTimer = 3;
    } else if (step === 2) {
      this.dealDamageToSurvivor(target, 12, 'GOLPE 2/3');
      z.hunterComboStep = 3;
      z.hunterComboTimer = 3;
    } else {
      this.dealDamageToSurvivor(target, 16, 'GOLPE 3/3');
      this.applyStatus(target, { type: 'slow', duration: 1, value: 0.8 });
      this.addDamagePopup(target.x, target.y - 24, '❄️ ¡RELENTIZADO 80% (1s)!', '#38bdf8', true);
      z.hunterComboStep = 1;
      z.hunterComboTimer = 0;
    }
  }

  // Player Controls & Movement
  private updatePlayerMovement(p: Entity, dt: number) {
    const cfg = CHARACTERS_DATA[p.characterId as keyof typeof CHARACTERS_DATA];
    const isParalyzed = p.statusEffects.some((e) => e.type === 'paralyze' || e.type === 'grabbed');
    if (isParalyzed) {
      p.vx = 0;
      return;
    }

    // Calculate speed modifiers
    let speed = cfg.speed;
    let jumpForce = cfg.jumpForce;

    p.statusEffects.forEach((st) => {
      if (st.type === 'slow') {
        speed *= 1 - (st.value || 0.2);
      } else if (st.type === 'speed_boost' || st.type === 'speaker_woman_buff') {
        speed *= 1.45;
        jumpForce *= 1.35;
      }
    });

    let moveX = 0;
    if (this.keys['ArrowLeft'] || this.keys['KeyA'] || this.keys['a'] || this.keys['A']) {
      moveX -= 1;
      p.facing = -1;
    }
    if (this.keys['ArrowRight'] || this.keys['KeyD'] || this.keys['d'] || this.keys['D']) {
      moveX += 1;
      p.facing = 1;
    }

    p.vx = moveX * speed;

    // Grounded Jump (double jump is triggered on fresh press in handleKeyDown)
    const wantsJump = this.keys['ArrowUp'] || this.keys['KeyW'] || this.keys['w'] || this.keys['W'] || this.keys['Space'];
    if (wantsJump && p.isGrounded) {
      p.vy = -jumpForce;
      p.isGrounded = false;
    }

    // Skill 1 (F)
    if ((this.keys['KeyF'] || this.keys['f'] || this.keys['F']) && p.skill1Cooldown <= 0) {
      this.executeSkill(p, 1);
    }

    // Skill 2 (Q)
    if ((this.keys['KeyQ'] || this.keys['q'] || this.keys['Q']) && p.skill2Cooldown <= 0) {
      this.executeSkill(p, 2);
    }
  }

  // Execute Skill by key / slot
  public executeSkill(entity: Entity, slot: 1 | 2) {
    const cfg = CHARACTERS_DATA[entity.characterId as keyof typeof CHARACTERS_DATA];
    if (!cfg) return;

    if (slot === 1) {
      if (entity.skill1Cooldown > 0) return;
      entity.skill1Cooldown = 30; // 30s Cooldown
      if (entity.isPlayer) this.stats.skillsUsed++;

      const skill = cfg.skills.skill1;
      this.addDamagePopup(entity.x + entity.width / 2, entity.y - 28, `¡${skill.name.toUpperCase()}!`, cfg.color);

      // Actions
      if (skill.actionType === 'flashlight') {
        // Normal Camera Flashlight
        sound.playFlashlight();
        this.areaEffects.push({
          id: `flash_${Date.now()}`,
          type: 'flashlight',
          x: entity.x + (entity.facing === 1 ? entity.width : 0),
          y: entity.y + 20,
          width: 320,
          height: 140,
          facing: entity.facing,
          duration: 3,
          maxDuration: 3,
          ownerId: entity.id,
          color: '#fef08a',
          slowAmount: 0.8, // 80% slow for 3s
        });
      } else if (skill.actionType === 'shoot_plunger') {
        // Plunger Camera Projectile
        sound.playPlunger();
        this.projectiles.push({
          id: `proj_${Date.now()}`,
          type: 'plunger',
          x: entity.x + (entity.facing === 1 ? entity.width : -20),
          y: entity.y + 22,
          vx: entity.facing * 750,
          vy: 0,
          width: 30,
          height: 16,
          ownerId: entity.id,
          facing: entity.facing,
          duration: 2,
          stunDuration: 3, // Paralyze 3s
        });
      } else if (skill.actionType === 'knives_thrust') {
        // Dark Speaker Knives Dash & Stun
        sound.playPunch();
        entity.vx = entity.facing * 700;
        this.checkMeleeAttack(entity, 80, 5, 0, '¡CORTE DE DAGAS!');
      } else if (skill.actionType === 'speaker_woman_buff') {
        // Speaker Woman 2.0 Super Agility
        sound.playSoundwave();
        entity.statusEffects.push({
          type: 'speaker_woman_buff',
          duration: 10, // 10s duration
          hitsRemaining: 3,
          hitCount: 0,
        });
        this.addDamagePopup(entity.x, entity.y - 40, '⚡ ¡SUPER AGILIDAD X3 GOLPES!', '#fb7185');
      } else if (skill.actionType === 'orange_light') {
        // TV Woman Orange Light
        sound.playOrangeLight();
        this.areaEffects.push({
          id: `orange_${Date.now()}`,
          type: 'orange_light',
          x: entity.x + (entity.facing === 1 ? entity.width : 0),
          y: entity.y + 24,
          width: 300,
          height: 120,
          facing: entity.facing,
          duration: 3,
          maxDuration: 3,
          ownerId: entity.id,
          color: '#ea580c',
          stunDuration: 4, // 4s paralyze
        });
      } else if (skill.actionType === 'double_dash') {
        // TV Dark Double Dash
        sound.playPunch();
        entity.vx = entity.facing * 850;
        // Hit 1: 3s stun, then secondary dash
        this.checkMeleeAttack(entity, 90, 3, 0, '¡IMPACTO OSCURO 1!');
        setTimeout(() => {
          if (!entity.isDead && this.phase === 'playing') {
            sound.playPunch();
            entity.vx = entity.facing * 900;
            this.checkMeleeAttack(entity, 90, 7, 0, '¡IMPACTO OSCURO 2 (7s)!');
          }
        }, 350);
      }
    } else if (slot === 2) {
      if (entity.skill2Cooldown > 0) return;
      entity.skill2Cooldown = 30; // 30s Cooldown
      if (entity.isPlayer) this.stats.skillsUsed++;

      const skill = cfg.skills.skill2;
      this.addDamagePopup(entity.x + entity.width / 2, entity.y - 28, `¡${skill.name.toUpperCase()}!`, cfg.accentColor);

      if (skill.actionType === 'punch_dash') {
        // Normal Camera Punch
        sound.playPunch();
        entity.vx = entity.facing * 650;
        this.checkMeleeAttack(entity, 75, 2, 0, '¡GOLPE PARALIZANTE!');
      } else if (skill.actionType === 'spikes_thrust') {
        // Plunger Camera Spikes Thrust
        sound.playPunch();
        entity.vx = entity.facing * 600;
        this.checkMeleeAttack(entity, 80, 4, 0, '¡ESPINA PARALIZANTE!');
      } else if (skill.actionType === 'soundwave') {
        // Sound Wave (Dark Speaker & Speaker Woman)
        sound.playSoundwave();
        this.areaEffects.push({
          id: `snd_${Date.now()}`,
          type: 'soundwave',
          x: entity.x + entity.width / 2,
          y: entity.y + entity.height / 2,
          width: 360,
          height: 360,
          radius: 200,
          facing: entity.facing,
          duration: 0.8,
          maxDuration: 0.8,
          ownerId: entity.id,
          color: '#38bdf8',
        });
        // Evaluate close / far effect on Zombie
        const dist = Math.hypot(
          entity.x + entity.width / 2 - (this.zombie.x + this.zombie.width / 2),
          entity.y + entity.height / 2 - (this.zombie.y + this.zombie.height / 2)
        );
        if (dist <= 160) {
          // Close: Paralyze 3s & knockback!
          this.applyStatus(this.zombie, { type: 'paralyze', duration: 3 });
          this.zombie.vx = (this.zombie.x > entity.x ? 1 : -1) * 450;
          this.stats.stunsLanded++;
          this.addDamagePopup(this.zombie.x, this.zombie.y - 20, '¡PARALIZADO DE CERCA (3s)!', '#38bdf8');
          sound.playStun();
        } else if (dist <= 380) {
          // Far: Slow 20% for 5s
          this.applyStatus(this.zombie, { type: 'slow', duration: 5, value: 0.2 });
          this.addDamagePopup(this.zombie.x, this.zombie.y - 20, '¡RELENTIZADO A DISTANCIA (20%)!', '#38bdf8');
        }
      } else if (skill.actionType === 'smoke_teleport') {
        // TV Smoke Teleport (Invulnerable, speed, carry ally)
        sound.playSmoke();
        entity.statusEffects.push({ type: 'invulnerable', duration: 4 });
        entity.statusEffects.push({ type: 'speed_boost', duration: 4 });
        this.areaEffects.push({
          id: `smoke_${Date.now()}`,
          type: 'smoke_cloud',
          x: entity.x + entity.width / 2,
          y: entity.y + entity.height / 2,
          width: 100,
          height: 100,
          facing: entity.facing,
          duration: 4,
          maxDuration: 4,
          ownerId: entity.id,
          color: '#0f172a',
        });
        // Check if there is a nearby ally to rescue/carry!
        const nearbyAlly = this.survivors.find(
          (s) => s.id !== entity.id && !s.isDead && !s.hasEscaped && Math.hypot(s.x - entity.x, s.y - entity.y) < 140
        );
        if (nearbyAlly) {
          nearbyAlly.statusEffects.push({ type: 'invulnerable', duration: 4 });
          nearbyAlly.statusEffects.push({ type: 'speed_boost', duration: 4 });
          this.addDamagePopup(nearbyAlly.x, nearbyAlly.y - 20, '¡RESCATADO POR HUMO NEGRO!', '#a855f7');
        }
      }
    }
  }

  // Melee attack check against zombie
  private checkMeleeAttack(attacker: Entity, reach: number, stunDuration: number, damage: number, label: string) {
    const attackBox = {
      x: attacker.facing === 1 ? attacker.x : attacker.x - reach,
      y: attacker.y - 10,
      width: attacker.width + reach,
      height: attacker.height + 20,
    };

    if (this.checkAABB(attackBox, this.zombie)) {
      if (stunDuration > 0) {
        this.applyStatus(this.zombie, { type: 'paralyze', duration: stunDuration });
        // Stun breaks grab & Hunter claws/flight/spin!
        this.cancelAllEnemyActionsOnStun(this.zombie);
        this.stats.stunsLanded++;
        sound.playStun();
      }
      this.zombie.vx = attacker.facing * 350;
      this.addDamagePopup(this.zombie.x, this.zombie.y - 20, `${label} (${stunDuration}s)`, '#fbbf24', true);
    }
  }

  // AI Helper: detect a solid wall/pillar directly ahead in movement direction
  private findBlockingWallAhead(e: Entity, dir: 1 | -1, lookAhead = 46): MapPlatform | null {
    const probe = {
      x: dir === 1 ? e.x + e.width : e.x - lookAhead,
      y: e.y + 6,
      width: lookAhead,
      height: Math.max(12, e.height - 14),
    };
    return (
      this.platforms.find((p) => {
        if (p.type !== 'solid') return false;
        if (p.y >= 1000 || p.y < 0 || p.x < 0 || p.x >= MAP_WIDTH) return false;
        return this.checkAABB(probe, p);
      }) || null
    );
  }

  // AI Helper: detect if a tall solid wall lies between the entity and its target (so AI keeps climbing over it instead of dropping down)
  private findTallWallBetween(e: Entity, targetX: number, maxRange = 280): MapPlatform | null {
    const dir: 1 | -1 = targetX >= e.x ? 1 : -1;
    const minX = dir === 1 ? e.x + e.width - 4 : Math.max(0, targetX, e.x - maxRange);
    const maxX = dir === 1 ? Math.min(MAP_WIDTH, targetX, e.x + e.width + maxRange) : e.x + 4;
    if (maxX <= minX) return null;

    const feetY = e.y + e.height;
    return (
      this.platforms.find((p) => {
        if (p.type !== 'solid' || this.isPassableFloor(p)) return false;
        if (p.y >= 1000 || p.y < 0 || p.x < 0 || p.x >= MAP_WIDTH) return false;
        const overlapsX = p.x + p.width > minX && p.x < maxX;
        const wallRisesAboveFeet = p.y < feetY - 24;
        const wallReachesBodyOrBelow = p.y + p.height > e.y + 8;
        return overlapsX && wallRisesAboveFeet && wallReachesBodyOrBelow;
      }) || null
    );
  }

  // AI Helper: detect spike hazard ahead so survivors jump over spikes
  private findHazardAhead(e: Entity, dir: 1 | -1, lookAhead = 72): MapHazard | null {
    const probe = {
      x: dir === 1 ? e.x + e.width - 4 : e.x - lookAhead + 4,
      y: e.y,
      width: lookAhead,
      height: e.height + 12,
    };
    return this.hazards.find((h) => this.checkAABB(probe, h)) || null;
  }

  // AI Helper: check if there is a passable horizontal floor directly overhead (for double-jump passthrough)
  private hasPassableOverheadPlatform(e: Entity, maxHeightAbove = 210): boolean {
    const headY = e.y;
    return this.platforms.some(
      (p) =>
        this.isPassableFloor(p) &&
        e.x + e.width > p.x + 8 &&
        e.x < p.x + p.width - 8 &&
        p.y + p.height <= headY + 12 &&
        headY - (p.y + p.height) <= maxHeightAbove
    );
  }

  // AI Helper: locate a reachable spring or elevated platform to climb over a tall wall or reach a higher target
  private findNearbyClimbTarget(
    e: Entity,
    preferredDir: 1 | -1,
    maxDistX = 320
  ): { x: number; y: number; isSpring: boolean } | null {
    const feetY = e.y + e.height;
    const centerX = e.x + e.width / 2;

    // 1. Prefer nearby springs on a reachable level
    let bestSpring: { x: number; y: number; score: number } | null = null;
    for (const s of this.springs) {
      const sCenterX = s.x + s.width / 2;
      const distX = Math.abs(sCenterX - centerX);
      const dy = Math.abs(s.y + s.height - feetY);
      if (distX <= maxDistX && dy <= 90) {
        const dirBonus = (sCenterX - centerX) * preferredDir > 0 ? -40 : 0;
        const score = distX + dirBonus;
        if (!bestSpring || score < bestSpring.score) {
          bestSpring = { x: sCenterX, y: s.y, score };
        }
      }
    }
    if (bestSpring) {
      return { x: bestSpring.x, y: bestSpring.y, isSpring: true };
    }

    // 2. Otherwise pick the best reachable platform strictly above our feet
    let bestPlat: { x: number; y: number; score: number } | null = null;
    for (const p of this.platforms) {
      if (!this.isPassableFloor(p)) continue;
      const heightAbove = feetY - p.y;
      if (heightAbove < 30 || heightAbove > 255) continue;

      const pCenterX = p.x + p.width / 2;
      const nearestX = Math.max(p.x + 24, Math.min(p.x + p.width - 24, centerX));
      const distX = Math.abs(nearestX - centerX);
      if (distX > maxDistX) continue;

      const dirBonus = (pCenterX - centerX) * preferredDir > 0 ? -35 : 0;
      const score = distX + Math.abs(heightAbove - 130) * 0.6 + dirBonus;
      if (!bestPlat || score < bestPlat.score) {
        bestPlat = { x: nearestX, y: p.y, score };
      }
    }
    if (bestPlat) {
      return { x: bestPlat.x, y: bestPlat.y, isSpring: false };
    }

    return null;
  }

  // AI Helper: detect when an entity is stuck in roughly the same spot while trying to move
  private updateStuckTracker(e: Entity, dt: number, tryingToMove: boolean): boolean {
    if (e.aiUnstuckTimer && e.aiUnstuckTimer > 0) {
      e.aiUnstuckTimer = Math.max(0, e.aiUnstuckTimer - dt);
    }

    if (!tryingToMove) {
      e.aiStuckTimer = 0;
      e.aiLastX = e.x;
      e.aiLastY = e.y;
      return false;
    }

    if (e.aiLastX === undefined || e.aiLastY === undefined) {
      e.aiLastX = e.x;
      e.aiLastY = e.y;
      e.aiStuckTimer = 0;
      return false;
    }

    const moved = Math.hypot(e.x - e.aiLastX, e.y - e.aiLastY);
    if (moved < 14) {
      e.aiStuckTimer = (e.aiStuckTimer || 0) + dt;
      if (e.aiStuckTimer >= 0.42) {
        e.aiStuckTimer = 0;
        e.aiLastX = e.x;
        e.aiLastY = e.y;
        return true;
      }
    } else {
      e.aiStuckTimer = 0;
      e.aiLastX = e.x;
      e.aiLastY = e.y;
    }
    return false;
  }

  // Padded hitbox proximity check for reliable Zombie grab & melee attacks
  private checkZombieReach(z: ZombieEntity, target: Entity, padX: number, padY: number): boolean {
    const reachBox = {
      x: z.x - padX,
      y: z.y - padY,
      width: z.width + padX * 2,
      height: z.height + padY * 2,
    };
    return this.checkAABB(reachBox, target);
  }

  // AI Survivors Logic (smart obstacle navigation, spike jumping, and anti-stuck recovery)
  private updateSurvivorAI(ai: Entity, dt: number) {
    const isParalyzed = ai.statusEffects.some((e) => e.type === 'paralyze' || e.type === 'grabbed');
    if (isParalyzed) {
      ai.vx = 0;
      this.updateStuckTracker(ai, dt, false);
      return;
    }

    const cfg = CHARACTERS_DATA[ai.characterId as keyof typeof CHARACTERS_DATA];
    let speed = cfg.speed;
    let jumpForce = cfg.jumpForce;
    ai.statusEffects.forEach((st) => {
      if (st.type === 'slow') speed *= 1 - (st.value || 0.2);
      else if (st.type === 'speed_boost' || st.type === 'speaker_woman_buff') {
        speed *= 1.45;
        jumpForce *= 1.35;
      }
    });

    const distToZombie = Math.hypot(ai.x - this.zombie.x, ai.y - this.zombie.y);
    const hasReadyStun = ai.skill1Cooldown <= 0 || ai.skill2Cooldown <= 0;
    const isAllyGrabbed =
      this.zombie.grabbingSurvivorId !== null || this.zombie.spinGrabbingSurvivorId !== null;
    const healthyEnoughToEngage = ai.hp > ai.maxHp * 0.3 || isAllyGrabbed;
    const wantsToEngageAndStun = hasReadyStun && healthyEnoughToEngage && distToZombie < 680;

    // AI decision: Use skill when in optimal range to actually connect stuns!
    const canHitEnemy = distToZombie < (cfg.id === 'camera_plunger' ? 420 : cfg.id === 'speaker_dark' || cfg.id === 'speaker_woman' ? 280 : 210);
    if (canHitEnemy || (isAllyGrabbed && distToZombie < 320)) {
      const enemyDir: 1 | -1 = this.zombie.x >= ai.x ? 1 : -1;
      ai.facing = enemyDir;
      const skillChance = this.settings.difficulty === 'hard' ? 0.16 : this.settings.difficulty === 'easy' ? 0.06 : 0.12;
      if (ai.skill1Cooldown <= 0 && Math.random() < skillChance) {
        this.executeSkill(ai, 1);
      } else if (ai.skill2Cooldown <= 0 && Math.random() < skillChance) {
        this.executeSkill(ai, 2);
      }
    }

    // Choose desired direction & target vertical offset
    let moveDir: 1 | -1 = ai.aiWanderDir || 1;
    let targetYOffset = 0;
    let moveSpeedMult = 0.85;
    let urgency: 'portal' | 'stun' | 'flee' | 'roam' = 'roam';

    if (this.portal && this.portal.active && !isAllyGrabbed) {
      urgency = 'portal';
      moveDir = this.portal.x >= ai.x ? 1 : -1;
      targetYOffset = this.portal.y - ai.y;
      moveSpeedMult = 0.98;
    } else if (wantsToEngageAndStun && (!this.portal?.active || isAllyGrabbed)) {
      // Smart Alliance AI: proactively close distance to stun the enemy and protect teammates!
      urgency = 'stun';
      moveDir = this.zombie.x >= ai.x ? 1 : -1;
      targetYOffset = this.zombie.y - ai.y;
      moveSpeedMult = 0.94;
    } else if (distToZombie < 500) {
      urgency = 'flee';
      const awayDir: 1 | -1 = ai.x >= this.zombie.x ? 1 : -1;
      moveSpeedMult = 1;

      // Never pin into left/right map boundaries when fleeing — pivot toward open map center!
      if (ai.x < 240 && awayDir === -1) {
        moveDir = 1;
        if (ai.isGrounded) {
          ai.vy = -jumpForce;
          ai.isGrounded = false;
        } else if (ai.doubleJumpCooldown <= 0 && ai.vy > -180) {
          this.performDoubleJump(ai);
        }
      } else if (ai.x > MAP_WIDTH - 240 && awayDir === 1) {
        moveDir = -1;
        if (ai.isGrounded) {
          ai.vy = -jumpForce;
          ai.isGrounded = false;
        } else if (ai.doubleJumpCooldown <= 0 && ai.vy > -180) {
          this.performDoubleJump(ai);
        }
      } else {
        moveDir = awayDir;
      }

      // If enemy is very close on the same level, drop through elevated floor or climb up to juke
      if (ai.isGrounded && distToZombie < 170 && Math.abs(this.zombie.y - ai.y) < 46 && Math.random() < 0.09) {
        if (this.tryDropThrough(ai)) return;
      }
    } else {
      // Roam actively with persistent direction so survivors never freeze or jitter in place
      ai.aiWanderTimer = (ai.aiWanderTimer || 0) - dt;
      if (ai.aiWanderTimer <= 0) {
        ai.aiWanderDir = Math.random() > 0.5 ? 1 : -1;
        ai.aiWanderTimer = 2.0 + Math.random() * 2.5;
      }
      if (ai.x < 180) ai.aiWanderDir = 1;
      if (ai.x > MAP_WIDTH - 180) ai.aiWanderDir = -1;
      moveDir = ai.aiWanderDir || 1;
      moveSpeedMult = 0.6;
    }

    // Active unstuck detour override (prevents hugging walls/corners)
    if (ai.aiUnstuckTimer && ai.aiUnstuckTimer > 0 && ai.aiUnstuckDir) {
      moveDir = ai.aiUnstuckDir;
      moveSpeedMult = Math.max(moveSpeedMult, 0.85);
    }

    // Check for blocking walls & tall obstacles ahead
    const wallAhead = this.findBlockingWallAhead(ai, moveDir, 46);
    if (wallAhead) {
      const wallHeightAboveFeet = ai.y + ai.height - wallAhead.y;

      if (wallHeightAboveFeet > 170) {
        // Tall wall: look for a nearby platform or spring to climb over it
        const climb = this.findNearbyClimbTarget(ai, moveDir, 280);
        if (climb) {
          if (Math.abs(climb.x - (ai.x + ai.width / 2)) > 20) {
            moveDir = climb.x > ai.x + ai.width / 2 ? 1 : -1;
          }
          if (ai.isGrounded) {
            ai.vy = -jumpForce;
            ai.isGrounded = false;
          } else if (ai.doubleJumpCooldown <= 0 && ai.vy > -180) {
            this.performDoubleJump(ai);
          }
        } else if (ai.isGrounded) {
          ai.vy = -jumpForce;
          ai.isGrounded = false;
        } else if (ai.doubleJumpCooldown <= 0 && ai.vy > -160) {
          this.performDoubleJump(ai);
        }
      } else {
        // Short/medium obstacle: hop right over it
        if (ai.isGrounded) {
          ai.vy = -jumpForce;
          ai.isGrounded = false;
        } else if (ai.doubleJumpCooldown <= 0 && ai.vy > -150) {
          this.performDoubleJump(ai);
        }
      }
    }

    // Jump over spikes ahead
    const hazardAhead = this.findHazardAhead(ai, moveDir, 76);
    if (hazardAhead && ai.isGrounded) {
      ai.vy = -jumpForce;
      ai.isGrounded = false;
    }

    // Apply horizontal velocity & facing
    ai.vx = moveDir * speed * moveSpeedMult;
    ai.facing = moveDir;

    // Portal & Stun vertical navigation
    if (urgency === 'portal' || urgency === 'stun') {
      if (ai.isGrounded && targetYOffset > 65) {
        if (this.tryDropThrough(ai)) return;
      }
      if (ai.isGrounded && targetYOffset < -45) {
        ai.vy = -jumpForce;
        ai.isGrounded = false;
      } else if (!ai.isGrounded && ai.doubleJumpCooldown <= 0 && targetYOffset < -30 && ai.vy > -180) {
        this.performDoubleJump(ai);
      }
    } else if (urgency === 'flee') {
      // Climb onto overhead platforms while fleeing
      if (ai.isGrounded && (distToZombie < 210 || (this.hasPassableOverheadPlatform(ai, 180) && Math.random() < 0.05))) {
        ai.vy = -jumpForce;
        ai.isGrounded = false;
      } else if (
        !ai.isGrounded &&
        ai.doubleJumpCooldown <= 0 &&
        (distToZombie < 220 || this.hasPassableOverheadPlatform(ai, 160)) &&
        ai.vy > -160
      ) {
        this.performDoubleJump(ai);
      }
    } else if (ai.isGrounded && this.hasPassableOverheadPlatform(ai, 160) && Math.random() < 0.015) {
      ai.vy = -jumpForce;
      ai.isGrounded = false;
    }

    // Anti-stuck recovery check
    const isStuck = this.updateStuckTracker(ai, dt, true);
    if (isStuck) {
      if (ai.isGrounded) {
        // First try dropping down if on a passable floor and blocked, otherwise jump
        if (urgency !== 'portal' && Math.random() < 0.35 && this.tryDropThrough(ai)) {
          ai.aiUnstuckDir = (moveDir * -1) as 1 | -1;
          ai.aiUnstuckTimer = 0.65;
          return;
        }
        ai.vy = -jumpForce;
        ai.isGrounded = false;
      } else if (ai.doubleJumpCooldown <= 0) {
        this.performDoubleJump(ai);
      }
      // Flip direction briefly to find an open path around whatever trapped them
      ai.aiUnstuckDir = (moveDir * -1) as 1 | -1;
      ai.aiUnstuckTimer = 0.85;
      ai.aiWanderDir = ai.aiUnstuckDir;
      ai.aiWanderTimer = 2.5;
    }
  }

  // Enemy AI (Dark Speaker Zombie & Hunter Astro Toilet Híbrido)
  private updateZombieAI(z: ZombieEntity, dt: number) {
    // Cooldown timers
    z.basicAttackCooldown = Math.max(0, z.basicAttackCooldown - dt);
    z.chainsawCooldown = Math.max(0, z.chainsawCooldown - dt);
    z.soundwaveCooldown = Math.max(0, z.soundwaveCooldown - dt);
    z.laserCooldown = Math.max(0, z.laserCooldown - dt);
    z.grabCooldown = Math.max(0, z.grabCooldown - dt);
    z.astroRingCooldown = Math.max(0, z.astroRingCooldown - dt);
    z.spinCooldown = Math.max(0, z.spinCooldown - dt);
    z.clawCooldown = Math.max(0, z.clawCooldown - dt);
    z.flightCooldown = Math.max(0, z.flightCooldown - dt);

    const isParalyzed = z.statusEffects.some((e) => e.type === 'paralyze');
    if (isParalyzed) {
      z.vx = 0;
      this.updateStuckTracker(z, dt, false);
      this.cancelAllEnemyActionsOnStun(z);
      return;
    }

    if (z.enemyId === 'hunter') {
      const busyWithHunterState =
        z.astroRingCrouchTimer > 0 ||
        z.spinCharging ||
        z.spinDashing ||
        Boolean(z.spinGrabbingSurvivorId) ||
        z.clawActiveTimer > 0 ||
        z.flightActiveTimer > 0 ||
        z.flightSlamming;
      this.updateHunterCombat(z, dt, true);
      if (busyWithHunterState) {
        this.updateStuckTracker(z, dt, false);
        return;
      }
    }

    // 1. If currently grabbing a survivor (Dark Speaker Zombie)
    if (z.grabbingSurvivorId) {
      z.grabActiveTimer -= dt;
      this.grabDamageAccum += dt;
      z.vx = 0;
      this.updateStuckTracker(z, dt, false);

      const victim = this.survivors.find((s) => s.id === z.grabbingSurvivorId);
      if (!victim || victim.isDead || victim.hasEscaped) {
        this.releaseGrabbedSurvivor();
        return;
      }

      // Hold victim locked in position
      victim.x = z.x + (z.facing === 1 ? 26 : -26);
      victim.y = z.y + 8;
      victim.vx = 0;
      victim.vy = 0;

      // Clean 1-second tick: 3 damage per second during 8-second grab
      if (this.grabDamageAccum >= 1.0) {
        this.grabDamageAccum -= 1.0;
        this.dealDamageToSurvivor(victim, 3, 'AGARRE');
      }

      if (z.grabActiveTimer <= 0) {
        this.releaseGrabbedSurvivor();
      }
      return;
    }

    // 2. If Charging Chainsaw
    if (z.chainsawCharging) {
      z.chainsawChargeTimer -= dt;
      z.vx = 0;
      this.updateStuckTracker(z, dt, false);
      if (z.chainsawChargeTimer <= 0) {
        z.chainsawCharging = false;
        z.chainsawActiveTimer = 10; // 10s sprint
        sound.playChainsaw();
        this.addDamagePopup(z.x, z.y - 25, '🔥 ¡SIERRA DESATADA!', '#f97316', true);
      }
      return;
    }

    // 3. If Charging Laser
    if (z.laserCharging) {
      z.laserChargeTimer -= dt;
      z.vx = 0;
      this.updateStuckTracker(z, dt, false);
      if (z.laserChargeTimer <= 0) {
        z.laserCharging = false;
        z.laserActiveTimer = 5; // 5s laser beam
        sound.playSoundwave();
        this.areaEffects.push({
          id: `zombie_laser_${Date.now()}`,
          type: 'zombie_laser',
          x: z.x + (z.facing === 1 ? z.width : 0),
          y: z.y + 35,
          width: 550,
          height: 36,
          facing: z.facing,
          duration: 5,
          maxDuration: 5,
          ownerId: z.id,
          color: '#ef4444',
          damagePerSec: 4, // 4 dmg/sec
        });
      }
      return;
    }

    // 4. If Laser Active
    if (z.laserActiveTimer > 0) {
      z.laserActiveTimer -= dt;
      z.vx = 0; // Stationary while shooting laser
      this.updateStuckTracker(z, dt, false);
      return;
    }

    // 5. Select best active survivor target (favor closer horizontal + similar elevation)
    const activeSurvivors = this.survivors.filter((s) => !s.isDead && !s.hasEscaped);
    if (activeSurvivors.length === 0) {
      z.vx = 0;
      this.updateStuckTracker(z, dt, false);
      return;
    }

    let closestTarget = activeSurvivors[0];
    let bestScore = Infinity;
    activeSurvivors.forEach((s) => {
      const dxAbs = Math.abs(s.x - z.x);
      const dyAbs = Math.abs(s.y - z.y);
      const score = Math.hypot(dxAbs, dyAbs * 1.45);
      if (score < bestScore) {
        bestScore = score;
        closestTarget = s;
      }
    });

    z.targetSurvivorId = closestTarget.id;
    const dx = closestTarget.x - z.x;
    const dy = closestTarget.y - z.y;
    const dist = Math.hypot(dx, dy);
    const zombieJumpForce = 680;

    const targetDir: 1 | -1 = dx >= 0 ? 1 : -1;
    let moveDir: 1 | -1 = targetDir;

    // Movement speed (scaled by difficulty setting)
    const diffMult = this.settings.difficulty === 'easy' ? 0.84 : this.settings.difficulty === 'hard' ? 1.16 : 1.0;
    let zombieSpeed = ENEMIES_DATA[z.enemyId].speed * diffMult;
    if (z.enemyId === 'dark_speaker_zombie' && z.chainsawActiveTimer > 0) {
      zombieSpeed = 480 * diffMult; // Fast sprint with chainsaw
      z.chainsawActiveTimer -= dt;
    }
    if (z.enemyId === 'hunter' && z.astroSpeedTimer > 0) {
      zombieSpeed *= 1.55;
    }

    // Apply slow effects on zombie
    z.statusEffects.forEach((st) => {
      if (st.type === 'slow') {
        zombieSpeed *= 1 - (st.value || 0.2);
      }
    });

    // Honor temporary unstuck detour when trying to reach a climbable bridge/spring
    if (z.aiUnstuckTimer && z.aiUnstuckTimer > 0 && z.aiUnstuckDir) {
      moveDir = z.aiUnstuckDir;
    }

    // Smart pathing around walls/towers and across vertical levels
    const wallAhead = this.findBlockingWallAhead(z, moveDir, 50);
    const tallWallInPath = this.findTallWallBetween(z, closestTarget.x, 260);
    const needToClimbUp = dy < -55 || tallWallInPath !== null;

    if (wallAhead) {
      const wallHeightAboveFeet = z.y + z.height - wallAhead.y;
      if (wallHeightAboveFeet > 165) {
        // Wall is taller than a single jump: actively look for a nearby bridge, platform, or spring!
        const climb = this.findNearbyClimbTarget(z, targetDir, 360);
        if (climb) {
          const zCenterX = z.x + z.width / 2;
          if (Math.abs(climb.x - zCenterX) > 18) {
            moveDir = climb.x > zCenterX ? 1 : -1;
          }
        }
      }
      if (z.isGrounded) {
        z.vy = -zombieJumpForce;
        z.isGrounded = false;
      } else if (z.doubleJumpCooldown <= 0 && z.vy > -180) {
        this.performDoubleJump(z);
      }
    } else if (needToClimbUp) {
      // Target is higher up OR a tall wall blocks the way: climb bridges/platforms/springs instead of dropping down!
      const climb = this.findNearbyClimbTarget(z, targetDir, 280);
      if (climb && climb.isSpring) {
        const zCenterX = z.x + z.width / 2;
        if (Math.abs(climb.x - zCenterX) > 16) {
          moveDir = climb.x > zCenterX ? 1 : -1;
        }
      } else if (climb && z.isGrounded) {
        const zCenterX = z.x + z.width / 2;
        if (Math.abs(climb.x - zCenterX) > 120) {
          moveDir = climb.x > zCenterX ? 1 : -1;
        } else {
          z.vy = -zombieJumpForce;
          z.isGrounded = false;
        }
      }

      if (z.isGrounded && (this.hasPassableOverheadPlatform(z, 230) || (dy < -55 && Math.abs(dx) < 220))) {
        z.vy = -zombieJumpForce;
        z.isGrounded = false;
      } else if (!z.isGrounded && z.doubleJumpCooldown <= 0 && z.vy > -180) {
        // Enemy double jump (6s cooldown) - passes through overhead surfaces!
        this.performDoubleJump(z);
      }
    } else if (dy > 65 && z.isGrounded && !tallWallInPath) {
      // Target is strictly below with no blocking wall in the way: drop right through passable floor immediately!
      this.tryDropThrough(z);
    }

    z.vx = moveDir * zombieSpeed;
    z.facing = moveDir;

    // Anti-stuck recovery for the zombie so it actively finds another way around towers
    const isStuck = this.updateStuckTracker(z, dt, true);
    if (isStuck) {
      const climb = this.findNearbyClimbTarget(z, (moveDir * -1) as 1 | -1, 380);
      if (climb) {
        z.aiUnstuckDir = climb.x >= z.x + z.width / 2 ? 1 : -1;
        z.aiUnstuckTimer = 0.75;
      } else {
        z.aiUnstuckDir = (moveDir * -1) as 1 | -1;
        z.aiUnstuckTimer = 0.65;
      }

      if (z.isGrounded) {
        if (dy > 40 && !tallWallInPath && this.tryDropThrough(z)) {
          return;
        }
        z.vy = -zombieJumpForce;
        z.isGrounded = false;
      } else if (z.doubleJumpCooldown <= 0) {
        this.performDoubleJump(z);
      }
    }

    // ENEMY ABILITY USAGE (face target when using ranged/melee attacks):
    if (z.enemyId === 'hunter') {
      // Ability 3 (E): Garras (close range, 10 hits in 3s)
      if (this.checkZombieReach(z, closestTarget, 42, 24) && z.clawCooldown <= 0) {
        z.facing = targetDir;
        this.startHunterClaws(z, closestTarget, 35);
        this.notify();
        return;
      }

      // Ability 1 (Q): Aro Astro (shockwave + 6s speed boost)
      if (dist < 340 && z.astroRingCooldown <= 0 && z.astroSpeedTimer <= 0) {
        z.facing = targetDir;
        this.startHunterAstroRing(z, 35);
        this.notify();
        return;
      }

      // Ability 4 (R): Vuelo (auto-slams when directly above a survivor!)
      if (dist > 140 && dist < 540 && z.flightCooldown <= 0) {
        z.facing = targetDir;
        this.startHunterFlight(z, 35);
        this.notify();
        return;
      }

      // Ability 2 (F): Giro (charge 3s -> dash piercing up to 3 + grab/throw 4th)
      if (dist > 200 && dist < 680 && Math.abs(dy) < 120 && z.spinCooldown <= 0) {
        z.facing = targetDir;
        this.startHunterSpin(z, 40);
        this.notify();
        return;
      }

      // Basic 3-hit Combo Attack
      if (this.checkZombieReach(z, closestTarget, 26, 18) && z.basicAttackCooldown <= 0) {
        z.facing = targetDir;
        this.performHunterComboHit(z, closestTarget);
      }
      return;
    }

    // DARK SPEAKER ZOMBIE ABILITY USAGE:

    // Ability 4: Agarre (Grab) - padded AABB reach check
    if (this.checkZombieReach(z, closestTarget, 20, 16) && z.grabCooldown <= 0) {
      z.facing = targetDir;
      z.grabbingSurvivorId = closestTarget.id;
      z.grabActiveTimer = 8; // 8s grab
      z.grabCooldown = 20;
      this.grabDamageAccum = 0;
      closestTarget.statusEffects.push({ type: 'grabbed', duration: 8 });
      sound.playGrab();
      this.addDamagePopup(z.x, z.y - 20, '💀 ¡AGARRE MORTAL (8s)!', '#ef4444', true);
      this.notify();
      return;
    }

    // Ability 1: Sierra (Chainsaw Dash)
    if (dist > 180 && dist < 650 && Math.abs(dy) < 160 && z.chainsawCooldown <= 0 && !z.chainsawCharging && z.chainsawActiveTimer <= 0) {
      z.facing = targetDir;
      z.chainsawCharging = true;
      z.chainsawChargeTimer = 0.5; // 0.5s charge
      z.chainsawCooldown = 18;
      this.addDamagePopup(z.x, z.y - 20, '⚙️ CARGANDO SIERRA...', '#fb923c');
      return;
    }

    // Ability 2: Sonido (Sound Wave)
    if (dist < 380 && z.soundwaveCooldown <= 0) {
      z.facing = targetDir;
      z.soundwaveCooldown = 14;
      sound.playSoundwave();
      this.areaEffects.push({
        id: `z_sound_${Date.now()}`,
        type: 'zombie_soundwave',
        x: z.x + z.width / 2,
        y: z.y + z.height / 2,
        width: 380,
        height: 380,
        radius: 220,
        facing: z.facing,
        duration: 0.8,
        maxDuration: 0.8,
        ownerId: z.id,
        color: '#ef4444',
      });

      // Apply effect to all survivors in range
      this.survivors.forEach((s) => {
        if (s.isDead || s.hasEscaped) return;
        const d = Math.hypot(s.x - z.x, s.y - z.y);
        if (d <= 145) {
          // Close: paralyze 2s, knockback, 5 damage
          this.applyStatus(s, { type: 'paralyze', duration: 2 });
          s.vx = (s.x > z.x ? 1 : -1) * 450;
          this.dealDamageToSurvivor(s, 5, 'ONDA SÓNICA');
        } else if (d <= 360) {
          // Far: slow 20% for 4s
          this.applyStatus(s, { type: 'slow', duration: 4, value: 0.2 });
          this.addDamagePopup(s.x, s.y - 20, '❄️ RELENTIZADO (20%)', '#38bdf8');
        }
      });
      return;
    }

    // Ability 3: Tentáculos Láser (Red/Black laser beam)
    if (dist > 140 && dist < 500 && Math.abs(dy) < 90 && z.laserCooldown <= 0 && !z.laserCharging && z.laserActiveTimer <= 0) {
      z.facing = targetDir;
      z.laserCharging = true;
      z.laserChargeTimer = 2; // 2s stationary charge
      z.laserCooldown = 24;
      this.addDamagePopup(z.x, z.y - 25, '🔴 CARGANDO LÁSER ROJO Y NEGRO (2s)...', '#ef4444', true);
      return;
    }

    // Basic Melee Attack (9 damage, 3s cooldown; 15 with Chainsaw)
    if (this.checkZombieReach(z, closestTarget, 24, 18) && z.basicAttackCooldown <= 0) {
      z.facing = targetDir;
      z.basicAttackCooldown = 3; // 3-second cooldown
      sound.playPunch();

      if (z.chainsawActiveTimer > 0) {
        this.dealDamageToSurvivor(closestTarget, 15, 'SIERRA CORTANTE');
        z.chainsawActiveTimer = 0;
      } else {
        this.dealDamageToSurvivor(closestTarget, 9, 'GOLPE ZOMBIE');
      }
    }
  }

  // Release currently grabbed survivor
  private releaseGrabbedSurvivor() {
    if (this.zombie.grabbingSurvivorId) {
      const victim = this.survivors.find((s) => s.id === this.zombie.grabbingSurvivorId);
      if (victim) {
        victim.statusEffects = victim.statusEffects.filter((e) => e.type !== 'grabbed');
        this.addDamagePopup(victim.x, victim.y - 20, '¡LIBERADO DEL AGARRE!', '#22c55e');
      }
      this.zombie.grabbingSurvivorId = null;
      this.zombie.grabActiveTimer = 0;
    }
  }

  // Deal damage to survivor (applies Last Stand 50% damage reduction if only 1 survivor left standing!)
  public dealDamageToSurvivor(victim: Entity, rawDamage: number, source: string, showFeedback: boolean = true) {
    if (victim.isDead || victim.hasEscaped) return;
    if (victim.statusEffects.some((e) => e.type === 'invulnerable')) {
      if (showFeedback) {
        this.addDamagePopup(victim.x, victim.y - 20, '¡INMUNE!', '#c084fc');
      }
      return;
    }

    let actualDamage = rawDamage;

    // LAST STAND MECHANIC: If only 1 survivor is left standing, receives 50% damage reduction!
    if (this.isLastStandActive) {
      actualDamage *= 0.5;
    }

    victim.hp -= actualDamage;
    if (showFeedback) {
      sound.playHurt();
      const tag = this.isLastStandActive ? `-${actualDamage.toFixed(1)} HP (50% REDUCIDO)` : `-${actualDamage.toFixed(1)} HP`;
      this.addDamagePopup(victim.x, victim.y - 15, `${tag} [${source}]`, '#ef4444');
    }

    if (victim.isPlayer) {
      this.stats.damageTaken += actualDamage;
    }

    if (victim.hp <= 0) {
      victim.hp = 0;
      victim.isDead = true;
      this.stats.deadSurvivors.push(victim.name);
      this.addDamagePopup(victim.x, victim.y - 30, `💀 ¡${victim.name.toUpperCase()} HA CAÍDO!`, '#dc2626', true);

      // Release if grabbed
      if (this.zombie.grabbingSurvivorId === victim.id) {
        this.releaseGrabbedSurvivor();
      }

      if (victim.isPlayer) {
        // Player died! Check if other survivors remain
        const anyLiving = this.survivors.some((s) => !s.isDead && !s.hasEscaped);
        if (!anyLiving) {
          this.endGame('gameover_defeat');
          return;
        }
      }
    }

    this.notify();
  }

  // Apply Status Effect
  public applyStatus(target: Entity, effect: { type: any; duration: number; value?: number }) {
    const existing = target.statusEffects.find((e) => e.type === effect.type);
    if (existing) {
      existing.duration = Math.max(existing.duration, effect.duration);
      if (effect.value !== undefined) existing.value = effect.value;
    } else {
      target.statusEffects.push({ ...effect });
    }
  }

  // Horizontal floors/platforms that can be passed through vertically (double jump up or double-tap down).
  // Never returns true for the main bottom ground, map bounds, or vertical walls/pillars/grounded blocks.
  private isPassableFloor(p: MapPlatform): boolean {
    if (p.type === 'one_way' || p.type === 'bridge') return true;
    if (p.y >= 1000 || p.y < 0 || p.x < 0 || p.x >= MAP_WIDTH) return false;
    if (p.y + p.height >= 1000) return false;
    if (p.height >= p.width || p.height > 60) return false;
    return true;
  }

  // Execute double jump: 5s cooldown for survivors, 6s cooldown for enemies.
  // Allows passing upward through overhead horizontal surfaces (never side walls).
  public performDoubleJump(e: Entity): boolean {
    if (e.isDead || e.hasEscaped || e.isGrounded) return false;
    if (e.doubleJumpCooldown > 0) return false;
    if (e.statusEffects.some((ef) => ef.type === 'paralyze' || ef.type === 'grabbed')) return false;

    let jumpForce = e.isZombie
      ? 680
      : CHARACTERS_DATA[e.characterId as keyof typeof CHARACTERS_DATA]?.jumpForce || 620;

    if (!e.isZombie && e.statusEffects.some((st) => st.type === 'speed_boost' || st.type === 'speaker_woman_buff')) {
      jumpForce *= 1.35;
    }

    e.vy = -jumpForce * 0.98;
    e.isGrounded = false;
    e.doubleJumpActive = true;
    e.doubleJumpMaxCooldown = e.isZombie ? 6 : 5;
    e.doubleJumpCooldown = e.doubleJumpMaxCooldown;

    sound.playDoubleJump();
    this.spawnJumpParticles(e.x + e.width / 2, e.y + e.height, e.isZombie ? '#ef4444' : '#38bdf8', 'up');
    return true;
  }

  // Attempt to drop through the floor beneath the entity (double-tap down).
  // Cannot drop through the bottom main ground or wall/pillar surfaces.
  public tryDropThrough(e: Entity): boolean {
    if (e.isDead || e.hasEscaped || !e.isGrounded) return false;
    if (e.statusEffects.some((ef) => ef.type === 'paralyze' || ef.type === 'grabbed')) return false;

    const feetY = e.y + e.height;
    // Never allow dropping through the base ground floor
    if (feetY >= 992) return false;

    const platformsBeneath = this.platforms.filter(
      (p) =>
        p.y < 1000 &&
        this.isPassableFloor(p) &&
        e.x + e.width > p.x &&
        e.x < p.x + p.width &&
        Math.abs(feetY - p.y) <= 10
    );

    if (platformsBeneath.length === 0) return false;

    if (!e.dropThroughPlatforms) e.dropThroughPlatforms = [];
    platformsBeneath.forEach((p) => {
      if (!e.dropThroughPlatforms!.includes(p)) {
        e.dropThroughPlatforms!.push(p);
      }
    });

    e.dropThroughTimer = 0.35;
    e.isGrounded = false;
    e.y += 6;
    e.vy = Math.max(e.vy, 170);

    sound.playDropThrough();
    this.spawnJumpParticles(e.x + e.width / 2, feetY, '#cbd5e1', 'down');
    return true;
  }

  // Subtle particle burst for double jump and drop-through feedback
  private spawnJumpParticles(x: number, y: number, color: string, direction: 'up' | 'down') {
    this.particles.push({
      x,
      y,
      vx: 0,
      vy: direction === 'up' ? 30 : -20,
      life: 0.28,
      maxLife: 0.28,
      color,
      size: 16,
      shape: 'ring',
    });
    for (let i = 0; i < 6; i++) {
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y,
        vx: (Math.random() - 0.5) * 140,
        vy: direction === 'up' ? Math.random() * 80 + 20 : -(Math.random() * 60 + 15),
        life: 0.32,
        maxLife: 0.32,
        color,
        size: 3 + Math.random() * 2.5,
        shape: 'circle',
      });
    }
  }

  // Physics & Solid Collisions (Characters never get stuck in walls!)
  private updateEntityPhysics(e: Entity, dt: number) {
    const prevY = e.y;
    const isHunterNoGravity =
      e.isZombie &&
      (e as ZombieEntity).enemyId === 'hunter' &&
      (((e as ZombieEntity).flightActiveTimer > 0 && !(e as ZombieEntity).flightSlamming) ||
        (e as ZombieEntity).spinDashing);
    const gravity = isHunterNoGravity ? 0 : 1450;
    e.vy += gravity * dt;

    // Tick double jump cooldown (5s survivors, 6s enemies)
    if (e.doubleJumpCooldown > 0) {
      e.doubleJumpCooldown = Math.max(0, e.doubleJumpCooldown - dt);
    }

    // Tick drop-through timer
    if (e.dropThroughTimer && e.dropThroughTimer > 0) {
      e.dropThroughTimer = Math.max(0, e.dropThroughTimer - dt);
    }

    // Horizontal movement & collision
    e.x += e.vx * dt;
    this.resolveHorizontalCollisions(e, prevY);

    // Vertical movement & collision
    e.y += e.vy * dt;
    e.isGrounded = false;
    this.resolveVerticalCollisions(e, prevY);

    // Clean up phasingUpPlatforms once entity has completely exited them
    if (e.phasingUpPlatforms && e.phasingUpPlatforms.length > 0) {
      e.phasingUpPlatforms = e.phasingUpPlatforms.filter((p) => this.checkAABB(e, p));
    }

    // Clean up dropThroughPlatforms once entity clears the floor
    if (e.dropThroughPlatforms && e.dropThroughPlatforms.length > 0) {
      e.dropThroughPlatforms = e.dropThroughPlatforms.filter(
        (p) =>
          e.y < p.y + p.height &&
          e.y + e.height > p.y &&
          e.x + e.width > p.x &&
          e.x < p.x + p.width &&
          ((e.dropThroughTimer !== undefined && e.dropThroughTimer > 0) || this.checkAABB(e, p))
      );
    }

    // End double jump phasing once grounded or descending clear of any phased ceiling
    if (e.isGrounded || (e.vy >= 0 && (!e.phasingUpPlatforms || e.phasingUpPlatforms.length === 0))) {
      e.doubleJumpActive = false;
    }

    // Spring trampolines check
    this.springs.forEach((spring) => {
      if (this.checkAABB(e, spring) && e.vy >= 0) {
        e.vy = -spring.bounceForce;
        e.isGrounded = false;
        spring.springTimer = 0.25;
        sound.playSpring();
        this.addDamagePopup(e.x + e.width / 2, e.y - 20, '¡BOING!', '#ef4444');
      }
    });

    // Boundaries (including hard base ground clamp so AI & players can NEVER pass through y = 1000)
    if (e.x < 10) e.x = 10;
    if (e.x > MAP_WIDTH - e.width - 10) e.x = MAP_WIDTH - e.width - 10;
    if (e.y + e.height > 1000) {
      e.y = 1000 - e.height;
      if (e.vy > 0) e.vy = 0;
      e.isGrounded = true;
    }

    // Cooldown ticks
    if (e.skill1Cooldown > 0) e.skill1Cooldown = Math.max(0, e.skill1Cooldown - dt);
    if (e.skill2Cooldown > 0) e.skill2Cooldown = Math.max(0, e.skill2Cooldown - dt);
  }

  // Internal map walls/structures are passable horizontally from the sides
  // while keeping their top surface as a solid walkable floor!
  // Only outer map boundaries remain solid sideways.
  private resolveHorizontalCollisions(e: Entity, _prevY: number) {
    this.platforms.forEach((p) => {
      if (p.type !== 'solid') return;
      const isOuterBoundary = p.x < 0 || p.x >= MAP_WIDTH || p.y < 0;
      if (!isOuterBoundary) return; // Internal walls & platforms are passable from the sides!

      if (this.checkAABB(e, p)) {
        if (e.vx > 0) {
          e.x = p.x - e.width;
        } else if (e.vx < 0) {
          e.x = p.x + p.width;
        }
        e.vx = 0;
      }
    });
  }

  // Solid & One-way Vertical Push-out
  private resolveVerticalCollisions(e: Entity, prevY: number) {
    this.platforms.forEach((p) => {
      const isBaseGround = p.type === 'solid' && p.y >= 1000;
      // Never allow skipping or phasing through the base ground!
      if (!isBaseGround && e.dropThroughPlatforms?.includes(p)) return;

      if (p.type === 'solid') {
        if (!this.checkAABB(e, p)) return;

        // If already phasing upward through an overhead non-ground surface, let entity finish passing through cleanly
        if (!isBaseGround && e.phasingUpPlatforms?.includes(p)) {
          return;
        }

        if (isBaseGround) {
          e.y = p.y - e.height;
          if (e.vy > 0) e.vy = 0;
          e.isGrounded = true;
          return;
        }

        if (e.vy > 0) {
          // Land on top if feet were near/above the surface top
          if (prevY + e.height <= p.y + 18) {
            e.y = p.y - e.height;
            e.vy = 0;
            e.isGrounded = true;
          }
        } else if (e.vy < 0) {
          const isInternalBuilding =
            p.x >= 0 && p.x < MAP_WIDTH && p.y >= 0 && p.y < 1000 && p.height > 60;
          if (isInternalBuilding) {
            return;
          }
          // During a double jump, pass through overhead horizontal non-wall surfaces!
          if (
            e.doubleJumpActive &&
            this.isPassableFloor(p) &&
            prevY >= p.y + p.height - 12
          ) {
            if (!e.phasingUpPlatforms) e.phasingUpPlatforms = [];
            if (!e.phasingUpPlatforms.includes(p)) {
              e.phasingUpPlatforms.push(p);
            }
            return;
          }
          // Otherwise, hit ceiling normally
          e.y = p.y + p.height;
          e.vy = 0;
        }
      } else if (p.type === 'one_way' || p.type === 'bridge') {
        // Only land if falling downward and feet were above platform top
        if (
          e.vy >= 0 &&
          e.x + e.width > p.x &&
          e.x < p.x + p.width &&
          prevY + e.height <= p.y + 12 &&
          e.y + e.height >= p.y
        ) {
          e.y = p.y - e.height;
          e.vy = 0;
          e.isGrounded = true;
        }
      }
    });
  }

  // Check Hazard Collisions (3 Spikes dealing 2 damage)
  private checkHazardCollisions(s: Entity) {
    if (s.isDead || s.hasEscaped) return;
    this.hazards.forEach((hazard) => {
      if (this.checkAABB(s, hazard)) {
        if (!hazard.cooldownMap[s.id] || hazard.cooldownMap[s.id] <= 0) {
          hazard.cooldownMap[s.id] = 1.2; // 1.2s invulnerability tick from spikes
          this.dealDamageToSurvivor(s, hazard.damage, 'PINCHOS');
        }
      }
    });
  }

  // Check Escape Portal Collision
  private checkPortalCollision(s: Entity) {
    if (!this.portal || !this.portal.active || s.isDead || s.hasEscaped) return;
    if (this.checkAABB(s, this.portal)) {
      s.hasEscaped = true;
      this.stats.escapedSurvivors.push(s.name);
      sound.playVictory();
      this.addDamagePopup(s.x, s.y - 30, `🎉 ¡${s.name.toUpperCase()} ESCAPÓ!`, '#22c55e', true);

      if (s.isPlayer) {
        this.endGame('gameover_victory');
      }
    }
  }

  // Update Status Effects timers
  private updateStatusEffects(e: Entity, dt: number) {
    e.statusEffects.forEach((st) => {
      st.duration -= dt;
    });
    e.statusEffects = e.statusEffects.filter((st) => st.duration > 0);
  }

  // Update Projectiles
  private updateProjectiles(dt: number) {
    this.projectiles.forEach((p) => {
      p.x += p.vx * dt;
      p.duration -= dt;

      // Check hit with enemy
      if (p.ownerId !== this.zombie.id && this.checkAABB(p, this.zombie)) {
        p.duration = 0;
        this.applyStatus(this.zombie, { type: 'paralyze', duration: p.stunDuration });
        this.cancelAllEnemyActionsOnStun(this.zombie);
        this.stats.stunsLanded++;
        sound.playStun();
        this.addDamagePopup(this.zombie.x, this.zombie.y - 20, `🎯 ¡DESTAPACAÑO IMPACTADO (${p.stunDuration}s)!`, '#38bdf8', true);
      }
    });
    this.projectiles = this.projectiles.filter((p) => p.duration > 0);
  }

  // Update Area Effects (Flashlights, Soundwaves, Lasers, Smoke)
  private updateAreaEffects(dt: number) {
    this.areaEffects.forEach((eff) => {
      eff.duration -= dt;

      // Update positions if attached to owner
      const owner = this.survivors.find((s) => s.id === eff.ownerId) || (this.zombie.id === eff.ownerId ? this.zombie : null);
      if (owner) {
        if (eff.type === 'flashlight' || eff.type === 'orange_light') {
          eff.x = owner.x + (owner.facing === 1 ? owner.width : 0);
          eff.y = owner.y + 20;
          eff.facing = owner.facing;
        } else if (eff.type === 'smoke_cloud') {
          eff.x = owner.x + owner.width / 2;
          eff.y = owner.y + owner.height / 2;
        } else if (eff.type === 'zombie_laser') {
          eff.x = owner.x + (owner.facing === 1 ? owner.width : 0);
          eff.y = owner.y + 35;
          eff.facing = owner.facing;
        }
      }

      // Continuous Effect Checks
      if (eff.type === 'flashlight') {
        const box = {
          x: eff.facing === 1 ? eff.x : eff.x - eff.width,
          y: eff.y - eff.height / 2,
          width: eff.width,
          height: eff.height,
        };
        if (this.checkAABB(box, this.zombie)) {
          this.applyStatus(this.zombie, { type: 'slow', duration: 0.5, value: eff.slowAmount || 0.8 });
        }
      } else if (eff.type === 'orange_light') {
        const box = {
          x: eff.facing === 1 ? eff.x : eff.x - eff.width,
          y: eff.y - eff.height / 2,
          width: eff.width,
          height: eff.height,
        };
        if (this.checkAABB(box, this.zombie)) {
          this.applyStatus(this.zombie, { type: 'paralyze', duration: eff.stunDuration || 4 });
          this.cancelAllEnemyActionsOnStun(this.zombie);
        }
      } else if (eff.type === 'zombie_laser') {
        const beamBox = {
          x: eff.facing === 1 ? eff.x : eff.x - eff.width,
          y: eff.y - eff.height / 2,
          width: eff.width,
          height: eff.height,
        };
        this.survivors.forEach((s) => {
          if (!s.isDead && !s.hasEscaped && this.checkAABB(beamBox, s)) {
            this.laserFeedbackMap[s.id] = (this.laserFeedbackMap[s.id] || 0) - dt;
            const showFeedback = this.laserFeedbackMap[s.id] <= 0;
            if (showFeedback) {
              this.laserFeedbackMap[s.id] = 0.4;
            }
            this.dealDamageToSurvivor(s, (eff.damagePerSec || 4) * dt, 'LÁSER ROJO Y NEGRO', showFeedback);
          }
        });
      }
    });

    this.areaEffects = this.areaEffects.filter((eff) => eff.duration > 0);
  }

  // Update Particles and Popups
  private updateParticles(dt: number) {
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
    });
    this.particles = this.particles.filter((p) => p.life > 0);

    this.popups.forEach((pop) => {
      pop.y -= 25 * dt;
      pop.life -= dt;
    });
    this.popups = this.popups.filter((pop) => pop.life > 0);
  }

  // Add floating damage or status text popup
  public addDamagePopup(x: number, y: number, text: string, color: string, isCrit: boolean = false) {
    this.popups.push({
      id: `popup_${Math.random()}`,
      x,
      y,
      text,
      color,
      life: isCrit ? 2.2 : 1.4,
      maxLife: isCrit ? 2.2 : 1.4,
      isCrit,
    });
  }

  // Camera tracking on player (or active survivor if player dead)
  private updateCamera() {
    let focusTarget: Entity | null = this.player && !this.player.isDead ? this.player : null;
    if (!focusTarget) {
      focusTarget = this.survivors.find((s) => !s.isDead && !s.hasEscaped) || this.player;
    }

    if (focusTarget) {
      const targetCamX = focusTarget.x + focusTarget.width / 2 - this.viewportWidth / 2;
      const targetCamY = focusTarget.y + focusTarget.height / 2 - this.viewportHeight / 2;

      this.cameraX += (targetCamX - this.cameraX) * 0.12;
      this.cameraY += (targetCamY - this.cameraY) * 0.12;

      // Clamp camera bounds
      this.cameraX = Math.max(0, Math.min(MAP_WIDTH - this.viewportWidth, this.cameraX));
      this.cameraY = Math.max(0, Math.min(MAP_HEIGHT - this.viewportHeight, this.cameraY));

      // Determine current active zone
      const currentX = focusTarget.x;
      const zone = this.zones.find((z) => currentX >= z.x && currentX < z.x + z.width) || this.zones[0];
      this.currentZoneName = zone.name;
    }
  }

  // Check Game Defeat/Victory state
  private checkGameConditions() {
    const living = this.survivors.filter((s) => !s.isDead && !s.hasEscaped);
    if (living.length === 0) {
      if (this.gameMode === 'enemy') {
        const won = this.stats.escapedSurvivors.length === 0 || this.stats.deadSurvivors.length > this.stats.escapedSurvivors.length;
        this.endGame(won ? 'gameover_victory' : 'gameover_defeat');
        return;
      }
      // Everyone dead or escaped (Survivor Mode)
      if (this.player && this.player.hasEscaped) {
        this.endGame('gameover_victory');
      } else {
        this.endGame('gameover_defeat');
      }
    }
  }

  // End Game
  public endGame(finalPhase: GamePhase) {
    this.phase = finalPhase;
    sound.stopMusic();
    this.records = recordMatchOutcome({
      won: finalPhase === 'gameover_victory',
      escapedCount: this.stats.escapedSurvivors.length,
      eliminatedCount: this.stats.deadSurvivors.length,
      stunsLanded: this.stats.stunsLanded,
      timeSurvived: this.stats.timeSurvived,
    });
    if (finalPhase === 'gameover_victory') {
      sound.playVictory();
    } else {
      sound.playGameOver();
    }
    this.notify();
  }

  // AABB Collision Helper
  private checkAABB(
    a: { x: number; y: number; width: number; height: number },
    b: { x: number; y: number; width: number; height: number }
  ): boolean {
    return a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  }
}
