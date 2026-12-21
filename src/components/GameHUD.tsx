import React, { useEffect, useRef, useState } from 'react';
import { CHARACTERS_DATA } from '../data/characters';
import { ENEMIES_DATA } from '../data/enemies';
import { MAP_HEIGHT, MAP_WIDTH, MAPS_REGISTRY } from '../data/mapData';
import { GameEngine } from '../game/engine';
import { EnemySkillKey } from '../types/game';
import {
  Volume2,
  VolumeX,
  HelpCircle,
  Shield,
  Zap,
  Sparkles,
  Flame,
  Clock,
  Skull,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  Infinity as InfinityIcon,
  Gauge,
  Swords,
  Wind,
  Monitor,
  Smartphone,
} from 'lucide-react';

interface Props {
  engine: GameEngine;
  onOpenControls: () => void;
  onRestart: () => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

interface CooldownRingProps {
  remaining: number;
  max: number;
  color: string;
  size?: number;
}

const CooldownRing: React.FC<CooldownRingProps> = ({ remaining, max, color, size = 44 }) => {
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.max(0, Math.min(1, 1 - remaining / Math.max(max, 0.001)));
  const dashOffset = circumference * (1 - progress);
  const label = remaining >= 10 ? `${Math.ceil(remaining)}s` : `${remaining.toFixed(1)}s`;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="rgba(51, 65, 85, 0.7)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-[stroke-dashoffset] duration-100 ease-linear"
        />
      </svg>
      <span className="absolute text-[11px] font-black font-mono text-amber-300 leading-none">
        {label}
      </span>
    </div>
  );
};

function useJustReadyFlash(cooldown: number): boolean {
  const prevRef = useRef<number>(cooldown);
  const [flashing, setFlashing] = useState(false);

  useEffect(() => {
    if (prevRef.current > 0 && cooldown <= 0) {
      setFlashing(true);
      const t = window.setTimeout(() => setFlashing(false), 650);
      prevRef.current = cooldown;
      return () => window.clearTimeout(t);
    }
    prevRef.current = cooldown;
  }, [cooldown]);

  return flashing;
}

export const GameHUD: React.FC<Props> = ({
  engine,
  onOpenControls,
  onRestart,
  isMuted,
  onToggleMute,
}) => {
  const player = engine.player;
  const zombie = engine.zombie;
  const isEnemyMode = engine.gameMode === 'enemy';

  const skill1Flash = useJustReadyFlash(player && !isEnemyMode ? player.skill1Cooldown : 0);
  const skill2Flash = useJustReadyFlash(player && !isEnemyMode ? player.skill2Cooldown : 0);
  const doubleJumpFlash = useJustReadyFlash(player ? player.doubleJumpCooldown : 0);

  const isHunter = zombie.enemyId === 'hunter';
  const enemyQCd = isHunter ? zombie.astroRingCooldown : zombie.chainsawCooldown;
  const enemyECd = isHunter ? zombie.clawCooldown : zombie.soundwaveCooldown;
  const enemyRCd = isHunter ? zombie.flightCooldown : zombie.laserCooldown;
  const enemyFCd = isHunter ? zombie.spinCooldown : zombie.grabCooldown;

  // Enemy mode flashes for Q, E, R, F
  const enemyQFlash = useJustReadyFlash(isEnemyMode ? enemyQCd : 0);
  const enemyEFlash = useJustReadyFlash(isEnemyMode ? enemyECd : 0);
  const enemyRFlash = useJustReadyFlash(isEnemyMode ? enemyRCd : 0);
  const enemyFFlash = useJustReadyFlash(isEnemyMode ? enemyFCd : 0);

  if (!player) return null;

  const playerConfig = !isEnemyMode
    ? CHARACTERS_DATA[player.characterId as keyof typeof CHARACTERS_DATA]
    : null;
  const enemyConfig = isEnemyMode ? ENEMIES_DATA[zombie.enemyId] : null;
  const aiSurvivors = engine.survivors.filter((s) => !s.isPlayer);
  const aliveSurvivorsCount = engine.survivors.filter((s) => !s.isDead && !s.hasEscaped).length;

  // Format match time
  const minutes = Math.floor(Math.max(0, engine.matchTimer) / 60);
  const seconds = Math.floor(Math.max(0, engine.matchTimer) % 60);
  const timeFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  const isPortalActive = engine.portal && engine.portal.active;
  const isOvertime = engine.isOvertime;
  const isLastStand = engine.isLastStandActive;

  const getEnemyCooldown = (key: EnemySkillKey): number => {
    switch (key) {
      case 'Q':
        return Math.max(0, enemyQCd);
      case 'E':
        return Math.max(0, enemyECd);
      case 'R':
        return Math.max(0, enemyRCd);
      case 'F':
        return Math.max(0, enemyFCd);
      case 'G':
        return Math.max(0, zombie.basicAttackCooldown);
      case 'T':
        return zombie.fatigueStopTimer > 0
          ? zombie.fatigueStopTimer
          : zombie.fatigueSlowTimer > 0
          ? zombie.fatigueSlowTimer
          : 0;
      default:
        return 0;
    }
  };

  const getEnemyFlash = (key: EnemySkillKey): boolean => {
    switch (key) {
      case 'Q':
        return enemyQFlash;
      case 'E':
        return enemyEFlash;
      case 'R':
        return enemyRFlash;
      case 'F':
        return enemyFFlash;
      default:
        return false;
    }
  };

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-3 md:p-5 select-none font-sans">
      
      {/* ================= TOP BAR ================= */}
      <div className="flex items-start justify-between gap-2">
        
        {/* Top Left: Player Status & Zone */}
        <div className="flex flex-col gap-2 pointer-events-auto">
          {isEnemyMode && enemyConfig ? (
            <div className="bg-slate-950/85 backdrop-blur-md border border-rose-600/70 rounded-xl p-3 shadow-xl flex items-center gap-3 min-w-[240px] md:min-w-[285px]">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-inner border border-rose-300/40"
                style={{ backgroundColor: enemyConfig.color }}
              >
                <Skull className="w-6 h-6" />
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm text-white truncate">{enemyConfig.name}</span>
                  <span className="font-mono text-xs font-black text-emerald-300 flex items-center gap-1">
                    <InfinityIcon className="w-4 h-4" /> HP
                  </span>
                </div>

                {/* Infinite Health Bar */}
                <div className="w-full bg-slate-800 rounded-full h-3.5 overflow-hidden border border-rose-700/60 p-0.5">
                  <div className="h-full w-full rounded-full bg-gradient-to-r from-rose-600 via-red-500 to-rose-400 animate-pulse" />
                </div>

                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-bold">
                    MODO ENEMIGO
                  </span>
                  {zombie.fatigueStopTimer > 0 ? (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-red-600/30 text-red-200 border border-red-400 font-bold animate-pulse">
                      CANSADO · QUIETO ({zombie.fatigueStopTimer.toFixed(1)}s)
                    </span>
                  ) : zombie.fatigueSlowTimer > 0 ? (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-400 font-bold">
                      LENTO -80% ({zombie.fatigueSlowTimer.toFixed(1)}s)
                    </span>
                  ) : zombie.isSprinting ? (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/25 text-emerald-200 border border-emerald-400 font-bold">
                      CORRIENDO +50% ({zombie.sprintStamina.toFixed(1)}s)
                    </span>
                  ) : null}
                  {isHunter && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 font-bold">
                      COMBO {zombie.hunterComboStep}/3 ({zombie.hunterComboStep === 1 ? '8' : zombie.hunterComboStep === 2 ? '12' : '16'})
                    </span>
                  )}
                  <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold">
                    {engine.currentZoneName}
                  </span>
                </div>
              </div>
            </div>
          ) : playerConfig ? (
            <div className="bg-slate-950/85 backdrop-blur-md border border-slate-700/80 rounded-xl p-3 shadow-xl flex items-center gap-3 min-w-[240px] md:min-w-[280px]">
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center font-black text-xl text-white shadow-inner border border-white/20"
                style={{ backgroundColor: playerConfig.color }}
              >
                {playerConfig.name[0]}
              </div>

              <div className="flex-1">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm text-white truncate">{playerConfig.name}</span>
                  <span className="font-mono text-xs font-bold text-slate-300">
                    {Math.ceil(player.hp)} / {player.maxHp} HP
                  </span>
                </div>

                {/* Health Progress Bar */}
                <div className="w-full bg-slate-800 rounded-full h-3.5 overflow-hidden border border-slate-700/60 p-0.5">
                  <div
                    className={`h-full rounded-full transition-all duration-150 ${
                      player.hp / player.maxHp > 0.5
                        ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                        : player.hp / player.maxHp > 0.25
                        ? 'bg-amber-500'
                        : 'bg-rose-600 animate-pulse'
                    }`}
                    style={{ width: `${Math.max(0, (player.hp / player.maxHp) * 100)}%` }}
                  />
                </div>

                {/* Status Tags */}
                <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                  <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/40 font-semibold">
                    {engine.currentZoneName}
                  </span>
                  {isLastStand && !player.isDead && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/60 font-bold animate-bounce">
                      🛡️ -50% DAÑO (ÚLTIMO EN PIE)
                    </span>
                  )}
                  {player.hasEscaped && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/60 font-bold">
                      🎉 ¡ESCAPASTE!
                    </span>
                  )}
                  {player.isDead && (
                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/60 font-bold">
                      💀 CAÍDO
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Top Center: Match Clock & Portal Warning */}
        <div className="flex flex-col items-center">
          <div
            className={`flex items-center gap-2 px-5 py-2 rounded-2xl border backdrop-blur-md shadow-2xl transition-all ${
              isOvertime
                ? 'bg-rose-950/90 border-rose-500 text-rose-300 animate-pulse scale-105'
                : isPortalActive
                ? 'bg-amber-950/90 border-amber-500 text-amber-300 scale-105'
                : 'bg-slate-950/80 border-slate-700 text-slate-100'
            }`}
          >
            <Clock className={`w-5 h-5 ${isOvertime || isPortalActive ? 'animate-spin' : ''}`} />
            <span className="text-2xl md:text-3xl font-black font-mono tracking-wider">{timeFormatted}</span>
          </div>

          {isPortalActive && (
            <div className="mt-1 flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-500/20 border border-sky-400 text-sky-300 text-xs font-black animate-pulse shadow-lg">
              <Sparkles className="w-3.5 h-3.5" />
              <span>¡PORTAL DE ESCAPE ABIERTO!</span>
            </div>
          )}

          {isOvertime && (
            <div className="mt-1 flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/30 border border-rose-400 text-rose-200 text-xs font-black animate-bounce shadow-lg">
              <span>¡TIEMPO EXTRA (+30s)!</span>
            </div>
          )}

          {/* Compact Radar / Minimap */}
          <div className="mt-1.5 hidden sm:flex flex-col items-center bg-slate-950/80 border border-slate-700/80 rounded-xl px-2 py-1.5 shadow-xl">
            <div className="relative w-[220px] md:w-[270px] h-[36px] rounded-md overflow-hidden bg-slate-900/95 border border-slate-800">
              {/* Platforms */}
              {engine.platforms.map((p, idx) => {
                if (p.x < 0 || p.x >= MAP_WIDTH || p.y < 0) return null;
                const left = `${(p.x / MAP_WIDTH) * 100}%`;
                const top = `${(p.y / MAP_HEIGHT) * 100}%`;
                const width = `${Math.max(0.6, (p.width / MAP_WIDTH) * 100)}%`;
                const height = `${Math.max(4, (p.height / MAP_HEIGHT) * 100)}%`;
                return (
                  <div
                    key={idx}
                    className={`absolute ${
                      p.type === 'solid' && p.y < 980
                        ? 'bg-slate-600/55 border-t border-slate-400/70'
                        : p.y >= 980
                        ? 'bg-slate-500/70'
                        : 'bg-slate-500/45'
                    }`}
                    style={{ left, top, width, height }}
                  />
                );
              })}

              {/* Camera Viewport Frame */}
              <div
                className="absolute inset-y-0 border border-white/25 bg-white/[0.04] pointer-events-none"
                style={{
                  left: `${Math.max(0, (engine.cameraX / MAP_WIDTH) * 100)}%`,
                  width: `${Math.min(100, (engine.viewportWidth / MAP_WIDTH) * 100)}%`,
                }}
              />

              {/* Escape Portal Beacon */}
              {isPortalActive && engine.portal && (
                <div
                  className="absolute w-2.5 h-3.5 -ml-1.5 -mt-2 rounded-full bg-sky-400 border border-white animate-pulse shadow-[0_0_8px_#38bdf8]"
                  style={{
                    left: `${(engine.portal.x / MAP_WIDTH) * 100}%`,
                    top: `${(engine.portal.y / MAP_HEIGHT) * 100}%`,
                  }}
                />
              )}

              {/* Survivors */}
              {engine.survivors.map((s) => {
                if (s.isDead || s.hasEscaped) return null;
                return (
                  <div
                    key={s.id}
                    className={`absolute rounded-full -translate-x-1/2 -translate-y-1/2 ${
                      s.isPlayer
                        ? 'w-2.5 h-2.5 bg-cyan-300 border border-white z-10'
                        : 'w-1.5 h-1.5 bg-emerald-400'
                    }`}
                    style={{
                      left: `${Math.max(0, Math.min(100, ((s.x + s.width / 2) / MAP_WIDTH) * 100))}%`,
                      top: `${Math.max(0, Math.min(100, ((s.y + s.height / 2) / MAP_HEIGHT) * 100))}%`,
                    }}
                  />
                );
              })}

              {/* Active Enemy */}
              <div
                className={`absolute w-2.5 h-2.5 -translate-x-1/2 -translate-y-1/2 rounded-sm rotate-45 border border-white z-20 ${
                  isHunter ? 'bg-amber-400' : 'bg-rose-500'
                }`}
                style={{
                  left: `${Math.max(0, Math.min(100, ((zombie.x + zombie.width / 2) / MAP_WIDTH) * 100))}%`,
                  top: `${Math.max(0, Math.min(100, ((zombie.y + zombie.height / 2) / MAP_HEIGHT) * 100))}%`,
                }}
              />
            </div>
            <div className="w-full flex items-center justify-between text-[9px] text-slate-400 mt-0.5 px-0.5 font-mono">
              <span className="truncate">{MAPS_REGISTRY[engine.settings.mapId].name}</span>
              <span className="flex items-center gap-1.5 shrink-0">
                <span className="text-emerald-400">● Aliados</span>
                <span className={isHunter ? 'text-amber-400' : 'text-rose-400'}>◆ Enemigo</span>
                {isPortalActive && <span className="text-sky-300">✦ Portal</span>}
              </span>
            </div>
          </div>
        </div>

        {/* Top Right: System Menu & Opponent Card */}
        <div className="flex flex-col items-end gap-2 pointer-events-auto">
          <div className="flex items-center gap-2">
            <button
              onClick={() => engine.toggleControlMode()}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-lg ${
                engine.settings.controlMode === 'mobile'
                  ? 'bg-emerald-950/90 border-emerald-400 text-emerald-200'
                  : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="Cambiar entre Modo PC y Modo Celular (controles virtuales)"
            >
              {engine.settings.controlMode === 'mobile' ? (
                <Smartphone className="w-3.5 h-3.5" />
              ) : (
                <Monitor className="w-3.5 h-3.5" />
              )}
              <span className="hidden md:inline">
                {engine.settings.controlMode === 'mobile' ? 'Celular' : 'PC'}
              </span>
            </button>
            <button
              onClick={() => engine.toggleQuality()}
              className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-lg ${
                engine.settings.quality === 'low'
                  ? 'bg-emerald-950/90 border-emerald-500 text-emerald-300'
                  : 'bg-slate-950/80 border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
              title="Cambiar calidad gráfica (Modo Rendimiento para gama baja)"
            >
              <Gauge className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{engine.settings.quality === 'low' ? 'Bajo' : 'Alta'}</span>
            </button>
            <button
              onClick={onToggleMute}
              className="p-2 rounded-xl bg-slate-950/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer shadow-lg"
              title={isMuted ? 'Activar Sonido' : 'Silenciar'}
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            <button
              onClick={onOpenControls}
              className="p-2 rounded-xl bg-slate-950/80 border border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800 transition-all cursor-pointer shadow-lg"
              title="Guía de Controles"
            >
              <HelpCircle className="w-4 h-4" />
            </button>
          </div>

          {isEnemyMode ? (
            <div className="bg-slate-950/85 backdrop-blur-md border border-slate-700/80 rounded-xl p-2.5 shadow-xl flex items-center gap-2.5 min-w-[200px] md:min-w-[225px]">
              <div className="w-9 h-9 rounded-lg bg-sky-950 border border-sky-500 flex items-center justify-center text-sky-400">
                <Shield className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs font-bold text-sky-300 mb-0.5">
                  <span>SOBREVIVIENTES</span>
                  <span className="font-mono">{aliveSurvivorsCount} / {engine.survivors.length}</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-slate-800">
                  <div
                    className="h-full bg-sky-500 transition-all"
                    style={{ width: `${(aliveSurvivorsCount / Math.max(1, engine.survivors.length)) * 100}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-between">
                  <span>💀 {engine.stats.deadSurvivors.length} eliminados</span>
                  <span>🚪 {engine.stats.escapedSurvivors.length}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-slate-950/85 backdrop-blur-md border border-rose-900/60 rounded-xl p-2.5 shadow-xl flex items-center gap-2.5 min-w-[200px] md:min-w-[230px]">
              <div className="w-9 h-9 rounded-lg bg-rose-950 border border-rose-600 flex items-center justify-center text-rose-400">
                <Skull className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between text-xs font-bold text-rose-300 mb-1">
                  <span>{isHunter ? 'HUNTER · ASTRO TOILET' : 'ZOMBIE SPEAKER'}</span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-2 overflow-hidden border border-rose-950">
                  <div
                    className={`h-full transition-all ${isHunter ? 'bg-amber-500' : 'bg-rose-600'}`}
                    style={{ width: `${Math.max(0, (zombie.hp / zombie.maxHp) * 100)}%` }}
                  />
                </div>
                <div className="text-[10px] text-slate-400 mt-0.5 flex items-center justify-between gap-2">
                  <span>
                    {isHunter
                      ? zombie.flightActiveTimer > 0
                        ? '🚀 ¡VOLANDO!'
                        : zombie.flightSlamming
                        ? '☄️ ¡CAÍDA!'
                        : zombie.spinCharging || zombie.spinDashing
                        ? '🌀 ¡GIRO!'
                        : zombie.clawActiveTimer > 0
                        ? `⚔️ GARRAS ${zombie.clawHitsDone}/10`
                        : zombie.astroSpeedTimer > 0
                        ? '⚡ VELOCIDAD!'
                        : 'Acechando'
                      : zombie.chainsawActiveTimer > 0
                      ? '🔥 ¡SIERRA!'
                      : zombie.laserActiveTimer > 0
                      ? '⚡ LÁSER'
                      : zombie.grabbingSurvivorId
                      ? '💀 AGARRANDO'
                      : 'Acechando'}
                  </span>
                  <span className={zombie.doubleJumpCooldown > 0 ? 'font-mono text-amber-400' : 'text-rose-300 font-semibold'}>
                    2×↑ {zombie.doubleJumpCooldown > 0 ? `${Math.ceil(zombie.doubleJumpCooldown)}s` : 'Listo'}
                  </span>
                </div>
                <div className="w-full bg-slate-900 rounded-full h-1 mt-1 overflow-hidden border border-slate-800">
                  <div
                    className={`h-full transition-[width] duration-100 ease-linear ${
                      zombie.doubleJumpCooldown > 0 ? 'bg-amber-400' : 'bg-rose-400'
                    }`}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, (1 - zombie.doubleJumpCooldown / Math.max(zombie.doubleJumpMaxCooldown || 6, 1)) * 100)
                      )}%`,
                    }}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

      </div>

      {/* ================= MIDDLE NOTIFICATIONS ================= */}
      {!isEnemyMode && isLastStand && !player.isDead && (
        <div className="self-center bg-gradient-to-r from-amber-500/20 via-amber-500/40 to-amber-500/20 border border-amber-400/80 rounded-xl px-4 py-1.5 shadow-2xl backdrop-blur-sm animate-pulse flex items-center gap-2 text-amber-200 text-xs md:text-sm font-black">
          <Shield className="w-4 h-4 text-amber-400" />
          <span>¡ÚLTIMO SOBREVIVIENTE EN PIE! 50% REDUCCIÓN DE DAÑO ACTIVA</span>
        </div>
      )}

      {/* ================= BOTTOM BAR ================= */}
      {engine.settings.controlMode === 'mobile' ? (
        <div className="flex items-end justify-between gap-3 w-full touch-none select-none pb-1">
          {/* Mobile Virtual Movement Pad (Bottom Left) */}
          <div className="pointer-events-auto flex items-end gap-2">
            <div className="flex items-center gap-2 bg-slate-950/65 backdrop-blur-sm p-2 rounded-2xl border border-slate-700/80 shadow-2xl">
              <button
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  engine.keys['KeyA'] = true;
                  engine.keys['ArrowLeft'] = true;
                }}
                onPointerUp={() => {
                  engine.keys['KeyA'] = false;
                  engine.keys['ArrowLeft'] = false;
                }}
                onPointerCancel={() => {
                  engine.keys['KeyA'] = false;
                  engine.keys['ArrowLeft'] = false;
                }}
                onPointerLeave={() => {
                  engine.keys['KeyA'] = false;
                  engine.keys['ArrowLeft'] = false;
                }}
                className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-slate-800/90 border border-slate-600 text-white flex items-center justify-center active:bg-sky-600 active:scale-95 transition-all touch-none shadow-lg"
                aria-label="Mover izquierda"
              >
                <ArrowLeft className="w-7 h-7" />
              </button>
              <button
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  engine.keys['KeyD'] = true;
                  engine.keys['ArrowRight'] = true;
                }}
                onPointerUp={() => {
                  engine.keys['KeyD'] = false;
                  engine.keys['ArrowRight'] = false;
                }}
                onPointerCancel={() => {
                  engine.keys['KeyD'] = false;
                  engine.keys['ArrowRight'] = false;
                }}
                onPointerLeave={() => {
                  engine.keys['KeyD'] = false;
                  engine.keys['ArrowRight'] = false;
                }}
                className="w-14 h-14 md:w-16 md:h-16 rounded-xl bg-slate-800/90 border border-slate-600 text-white flex items-center justify-center active:bg-sky-600 active:scale-95 transition-all touch-none shadow-lg"
                aria-label="Mover derecha"
              >
                <ArrowRight className="w-7 h-7" />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <button
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  engine.handleKeyDown('KeyW', false);
                }}
                onPointerUp={() => {
                  engine.keys['KeyW'] = false;
                }}
                onPointerCancel={() => {
                  engine.keys['KeyW'] = false;
                }}
                onPointerLeave={() => {
                  engine.keys['KeyW'] = false;
                }}
                className={`relative w-14 h-14 md:w-16 md:h-16 rounded-2xl border-2 text-white flex flex-col items-center justify-center font-black shadow-2xl active:scale-95 transition-all touch-none ${
                  player.doubleJumpCooldown <= 0
                    ? 'bg-emerald-600/85 border-emerald-300'
                    : 'bg-sky-700/85 border-sky-400'
                }`}
                aria-label="Saltar / doble salto"
              >
                <ArrowUp className="w-6 h-6" />
                <span className="text-[9px] font-mono leading-none mt-0.5">
                  {player.doubleJumpCooldown > 0 ? `${Math.ceil(player.doubleJumpCooldown)}s` : '2×↑'}
                </span>
              </button>
              <button
                onPointerDown={(ev) => {
                  ev.preventDefault();
                  engine.handleKeyDown('ArrowDown', false);
                }}
                onPointerUp={() => {
                  engine.keys['ArrowDown'] = false;
                }}
                onPointerCancel={() => {
                  engine.keys['ArrowDown'] = false;
                }}
                onPointerLeave={() => {
                  engine.keys['ArrowDown'] = false;
                }}
                className="w-14 h-11 md:w-16 md:h-12 rounded-xl bg-slate-800/90 border border-amber-500/70 text-amber-200 flex items-center justify-center gap-0.5 font-bold shadow-xl active:bg-amber-600 active:scale-95 transition-all touch-none"
                aria-label="Bajar / atravesar piso (doble toque)"
              >
                <ArrowDown className="w-5 h-5" />
                <span className="text-[9px] font-mono">2×</span>
              </button>
            </div>
          </div>

          {/* Mobile Virtual Ability Buttons (Bottom Right) */}
          <div className="pointer-events-auto flex flex-col items-end gap-2 max-w-[54vw]">
            {isEnemyMode && enemyConfig ? (
              <div className="grid grid-cols-3 gap-2">
                {enemyConfig.skills.map((skill) => {
                  const isBasicAttack = skill.actionType === 'basic_attack';
                  const isSprint = skill.actionType === 'sprint_toggle';
                  const isFlightSlamReady =
                    isHunter &&
                    skill.actionType === 'hunter_flight' &&
                    zombie.flightActiveTimer > 0 &&
                    !zombie.flightSlamming;
                  const isClawCancelable =
                    isHunter && skill.actionType === 'hunter_claws' && zombie.clawActiveTimer > 0;
                  const remaining = getEnemyCooldown(skill.key);
                  const ready = (remaining <= 0 || isFlightSlamReady || isClawCancelable) && !zombie.isDead;

                  if (isSprint) {
                    const isFatigueStop = zombie.fatigueStopTimer > 0;
                    const isFatigueSlow = !isFatigueStop && zombie.fatigueSlowTimer > 0;
                    const isActive = zombie.isSprinting && !isFatigueStop && !isFatigueSlow;
                    return (
                      <button
                        key={skill.key}
                        onPointerDown={(ev) => {
                          ev.preventDefault();
                          engine.executeEnemySkill(zombie, skill.key);
                        }}
                        className={`w-16 h-14 md:w-20 md:h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-all touch-none ${
                          isFatigueStop
                            ? 'bg-red-900/90 border-red-400 text-red-100'
                            : isFatigueSlow
                            ? 'bg-cyan-900/90 border-cyan-400 text-cyan-100'
                            : isActive
                            ? 'bg-emerald-500/85 border-emerald-200 text-slate-950'
                            : 'bg-slate-900/90 border-emerald-500 text-emerald-200'
                        }`}
                      >
                        <Wind className="w-4 h-4" />
                        <span className="text-[10px] font-black leading-tight">
                          {isFatigueStop
                            ? `${zombie.fatigueStopTimer.toFixed(1)}s`
                            : isFatigueSlow
                            ? `-${zombie.fatigueSlowTimer.toFixed(1)}s`
                            : `${zombie.sprintStamina.toFixed(0)}s T`}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={skill.key}
                      onPointerDown={(ev) => {
                        ev.preventDefault();
                        engine.executeEnemySkill(zombie, skill.key);
                      }}
                      disabled={!ready}
                      className={`w-16 h-14 md:w-20 md:h-16 rounded-2xl border-2 flex flex-col items-center justify-center shadow-xl active:scale-95 transition-all touch-none ${
                        isFlightSlamReady
                          ? 'bg-amber-500/90 border-amber-200 text-slate-950 animate-pulse'
                          : isBasicAttack && ready
                          ? 'bg-orange-500/85 border-orange-200 text-white'
                          : ready
                          ? 'bg-rose-600/85 border-rose-300 text-white'
                          : 'bg-slate-950/85 border-slate-700 text-slate-400'
                      }`}
                    >
                      <span className="text-xs font-black leading-none">
                        {isFlightSlamReady ? 'X' : skill.key}
                      </span>
                      <span className="text-[9px] font-bold font-mono leading-tight mt-0.5">
                        {isFlightSlamReady
                          ? 'CAER'
                          : isClawCancelable
                          ? `${zombie.clawHitsDone}/10`
                          : ready
                          ? isBasicAttack
                            ? 'GOLPE'
                            : skill.name.split(' ')[0].slice(0, 6)
                          : `${Math.ceil(remaining)}s`}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : playerConfig ? (
              <div className="flex items-end gap-2.5">
                {([
                  { key: 'F', num: 1 as const, name: playerConfig.skills.skill1.name, cd: player.skill1Cooldown, max: playerConfig.skills.skill1.cooldown || 30, color: '#38bdf8', readyCls: 'bg-sky-500/85 border-sky-200 text-white' },
                  { key: 'Q', num: 2 as const, name: playerConfig.skills.skill2.name, cd: player.skill2Cooldown, max: playerConfig.skills.skill2.cooldown || 30, color: '#fbbf24', readyCls: 'bg-amber-500/85 border-amber-200 text-slate-950' },
                ]).map((ab) => {
                  const ready = ab.cd <= 0 && !player.isDead;
                  return (
                    <button
                      key={ab.key}
                      onPointerDown={(ev) => {
                        ev.preventDefault();
                        engine.executeSkill(player, ab.num);
                      }}
                      disabled={!ready}
                      className={`w-20 h-20 md:w-22 md:h-22 rounded-full border-2 flex flex-col items-center justify-center shadow-2xl active:scale-95 transition-all touch-none ${
                        ready ? ab.readyCls : 'bg-slate-950/85 border-slate-700 text-slate-300'
                      }`}
                    >
                      {ready ? (
                        <>
                          <span className="text-lg font-black leading-none">{ab.key}</span>
                          <span className="text-[9px] font-bold mt-1 truncate max-w-[68px]">{ab.name.split(' ')[0]}</span>
                        </>
                      ) : (
                        <CooldownRing remaining={ab.cd} max={ab.max} color={ab.color} size={46} />
                      )}
                    </button>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      ) : (
      <div className="flex flex-wrap items-end justify-between gap-3">
        
        {/* Bottom Left: Team Status (AI Survivors) */}
        <div className="pointer-events-auto bg-slate-950/80 backdrop-blur-md border border-slate-800 rounded-xl p-2.5 shadow-xl hidden lg:block">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <span>{isEnemyMode ? '🎯 Objetivos Alianza (6 IAs)' : '🛡️ Equipo Alianza (5 IAs)'}</span>
          </div>
          <div className={`grid gap-1.5 ${isEnemyMode ? 'grid-cols-6' : 'grid-cols-5'}`}>
            {aiSurvivors.map((ai) => {
              const cfg = CHARACTERS_DATA[ai.characterId as keyof typeof CHARACTERS_DATA];
              const hpPercent = Math.max(0, (ai.hp / ai.maxHp) * 100);
              return (
                <div
                  key={ai.id}
                  className={`flex flex-col items-center p-1.5 rounded-lg border text-center transition-all min-w-[46px] ${
                    ai.hasEscaped
                      ? 'bg-emerald-950/40 border-emerald-600 text-emerald-300'
                      : ai.isDead
                      ? 'bg-slate-900/40 border-slate-800 opacity-40 text-slate-500'
                      : 'bg-slate-900/80 border-slate-700/80 text-slate-200'
                  }`}
                >
                  <div
                    className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-black text-white mb-0.5 shadow"
                    style={{ backgroundColor: cfg?.color || '#475569' }}
                  >
                    {cfg?.name[0] || 'A'}
                  </div>
                  <div className="text-[8px] font-bold truncate w-full">{cfg?.name.split(' ')[0]}</div>
                  <div className="w-full bg-slate-800 rounded-full h-1 mt-0.5 overflow-hidden">
                    <div
                      className={`h-full ${hpPercent > 50 ? 'bg-emerald-400' : hpPercent > 20 ? 'bg-amber-400' : 'bg-rose-500'}`}
                      style={{ width: `${hpPercent}%` }}
                    />
                  </div>
                  <span className="text-[8px] mt-0.5 font-mono">
                    {ai.hasEscaped ? '🎉' : ai.isDead ? '💀' : `${Math.ceil(ai.hp)}`}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Center: Ability Bar */}
        {isEnemyMode && enemyConfig ? (
          <div className="pointer-events-auto flex items-center gap-2 flex-wrap justify-center mx-auto lg:mx-0">
            {enemyConfig.skills.map((skill) => {
              const isBasicAttack = skill.actionType === 'basic_attack';
              const isSprint = skill.actionType === 'sprint_toggle';
              const remaining = getEnemyCooldown(skill.key);
              const maxCd = Math.max(skill.cooldown, 1);

              // Special live tile for Sprint [T] with 10s stamina bar and fatigue states
              if (isSprint) {
                const staminaPct = Math.max(
                  0,
                  Math.min(100, (zombie.sprintStamina / Math.max(zombie.sprintMaxStamina || 10, 1)) * 100)
                );
                const isFatigueStop = zombie.fatigueStopTimer > 0;
                const isFatigueSlow = !isFatigueStop && zombie.fatigueSlowTimer > 0;
                const isActive = zombie.isSprinting && !isFatigueStop && !isFatigueSlow;
                return (
                  <button
                    key={skill.key}
                    onClick={() => engine.executeEnemySkill(zombie, skill.key)}
                    className={`relative overflow-hidden flex flex-col items-center justify-center p-2.5 rounded-2xl border-2 shadow-2xl transition-all min-w-[82px] md:min-w-[96px] cursor-pointer active:scale-95 ${
                      isFatigueStop
                        ? 'bg-red-950/85 border-red-500 text-red-200 animate-pulse'
                        : isFatigueSlow
                        ? 'bg-cyan-950/85 border-cyan-400 text-cyan-200'
                        : isActive
                        ? 'bg-emerald-500/30 border-emerald-300 text-emerald-100 shadow-emerald-500/30 ring-2 ring-emerald-400/50'
                        : 'bg-slate-950/85 hover:bg-slate-900 border-emerald-700/70 text-emerald-200'
                    }`}
                  >
                    <div
                      className={`absolute inset-x-0 bottom-0 transition-[height] duration-100 ease-linear pointer-events-none ${
                        isFatigueStop
                          ? 'bg-red-500/25 border-t border-red-400'
                          : isFatigueSlow
                          ? 'bg-cyan-500/25 border-t border-cyan-400'
                          : 'bg-emerald-500/20 border-t border-emerald-400/70'
                      }`}
                      style={{ height: `${staminaPct}%` }}
                    />
                    <div className="relative z-10 flex items-center gap-1 text-[11px] font-black mb-1">
                      <span
                        className={`px-1.5 py-0.5 rounded font-black text-[10px] ${
                          isFatigueStop
                            ? 'bg-red-400 text-slate-950'
                            : isFatigueSlow
                            ? 'bg-cyan-300 text-slate-950'
                            : 'bg-emerald-400 text-slate-950'
                        }`}
                      >
                        T
                      </span>
                      <span>Correr</span>
                    </div>
                    <div className="relative z-10 flex flex-col items-center justify-center h-[40px] w-full">
                      {isFatigueStop ? (
                        <span className="text-[11px] font-black text-red-300 font-mono">
                          {zombie.fatigueStopTimer.toFixed(1)}s
                        </span>
                      ) : isFatigueSlow ? (
                        <span className="text-[11px] font-black text-cyan-200 font-mono">
                          -80% {zombie.fatigueSlowTimer.toFixed(1)}s
                        </span>
                      ) : (
                        <div className="flex items-center gap-1 text-[11px] font-black font-mono">
                          <Wind className={`w-3.5 h-3.5 ${isActive ? 'animate-pulse text-emerald-200' : 'text-emerald-400'}`} />
                          <span>{zombie.sprintStamina.toFixed(1)}s</span>
                        </div>
                      )}
                      <div className="w-full h-1.5 bg-slate-900/90 rounded-full overflow-hidden border border-slate-700 mt-1">
                        <div
                          className={`h-full transition-[width] duration-100 ease-linear ${
                            isFatigueStop
                              ? 'bg-red-500'
                              : isFatigueSlow
                              ? 'bg-cyan-400'
                              : isActive
                              ? 'bg-emerald-300'
                              : 'bg-emerald-500'
                          }`}
                          style={{ width: `${staminaPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="relative z-10 text-[8px] text-slate-300 mt-0.5 truncate max-w-[84px]">
                      {isFatigueStop
                        ? 'Cansado: quieto'
                        : isFatigueSlow
                        ? 'Recuperando'
                        : isActive
                        ? 'Activo (+50%)'
                        : 'Activar / Cancel'}
                    </div>
                  </button>
                );
              }

              const isFlightSlamReady = isHunter && skill.actionType === 'hunter_flight' && zombie.flightActiveTimer > 0 && !zombie.flightSlamming;
              const isClawCancelable = isHunter && skill.actionType === 'hunter_claws' && zombie.clawActiveTimer > 0;
              const ready = (remaining <= 0 || isFlightSlamReady || isClawCancelable) && !zombie.isDead;
              const flash = getEnemyFlash(skill.key);
              const fillPct = ready ? 100 : Math.max(0, Math.min(100, (1 - remaining / maxCd) * 100));

              return (
                <button
                  key={skill.key}
                  onClick={() => engine.executeEnemySkill(zombie, skill.key)}
                  disabled={!ready}
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-2.5 rounded-2xl border-2 shadow-2xl transition-all min-w-[78px] md:min-w-[92px] ${
                    isFlightSlamReady
                      ? 'bg-amber-500/35 hover:bg-amber-500/45 border-amber-300 text-amber-100 shadow-amber-500/30 cursor-pointer animate-pulse'
                      : isBasicAttack && ready
                      ? 'bg-orange-500/20 hover:bg-orange-500/35 border-orange-400 text-orange-100 shadow-orange-500/25 cursor-pointer active:scale-95'
                      : ready
                      ? `bg-rose-500/20 hover:bg-rose-500/30 border-rose-400 text-rose-100 shadow-rose-500/25 cursor-pointer active:scale-95 ${
                          flash ? 'scale-105 ring-4 ring-rose-400/60' : ''
                        }`
                      : 'bg-slate-950/85 border-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {!ready && (
                    <div
                      className={`absolute inset-x-0 bottom-0 border-t transition-[height] duration-100 ease-linear pointer-events-none ${
                        isBasicAttack ? 'bg-orange-500/20 border-orange-400/70' : 'bg-rose-500/20 border-rose-400/70'
                      }`}
                      style={{ height: `${fillPct}%` }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-1 text-[11px] font-black mb-1">
                    <span
                      className={`px-1.5 py-0.5 rounded font-black text-[10px] ${
                        isFlightSlamReady
                          ? 'bg-amber-300 text-slate-950'
                          : isBasicAttack
                          ? 'bg-orange-400 text-slate-950'
                          : 'bg-rose-400 text-slate-950'
                      }`}
                    >
                      {isFlightSlamReady ? 'X' : skill.key}
                    </span>
                    <span className="truncate max-w-[54px]">
                      {isFlightSlamReady ? 'CAER' : isBasicAttack ? 'Golpe' : skill.name.split(' ')[0]}
                    </span>
                  </div>

                  <div className="relative z-10 flex items-center justify-center h-[40px]">
                    {isFlightSlamReady ? (
                      <span className="text-[11px] font-black text-amber-200">
                        {Math.ceil(zombie.flightActiveTimer)}s
                      </span>
                    ) : isClawCancelable ? (
                      <span className="text-[10px] font-black text-amber-300">
                        {zombie.clawHitsDone}/10
                      </span>
                    ) : !ready ? (
                      <CooldownRing
                        remaining={remaining}
                        max={maxCd}
                        color={isBasicAttack ? '#fb923c' : '#fb7185'}
                        size={40}
                      />
                    ) : isBasicAttack ? (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-orange-300">
                        <Swords className="w-3.5 h-3.5" /> ¡LISTO!
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-rose-300 animate-pulse">
                        <Flame className="w-3.5 h-3.5" /> ¡LISTO!
                      </div>
                    )}
                  </div>
                  <div className="relative z-10 text-[8px] text-slate-400 mt-0.5 truncate max-w-[82px]">
                    {isFlightSlamReady
                      ? 'Toca [X] caer'
                      : isClawCancelable
                      ? 'Cancelar'
                      : isBasicAttack
                      ? 'G / Click Izq-Der'
                      : ready
                      ? 'Disponible'
                      : 'Recargando...'}
                  </div>
                </button>
              );
            })}

            {/* Enemy Double Jump (6s cooldown) */}
            {(() => {
              const maxCd = zombie.doubleJumpMaxCooldown || 6;
              const remaining = Math.max(0, zombie.doubleJumpCooldown);
              const ready = remaining <= 0 && !zombie.isDead;
              const fillPct = ready ? 100 : Math.max(0, Math.min(100, (1 - remaining / maxCd) * 100));
              return (
                <div
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-2.5 rounded-2xl border-2 shadow-2xl transition-all min-w-[78px] md:min-w-[92px] ${
                    ready
                      ? `bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-emerald-500/25 ${
                          doubleJumpFlash ? 'scale-105 ring-4 ring-emerald-400/60' : ''
                        }`
                      : 'bg-slate-950/85 border-slate-800 text-slate-400'
                  }`}
                >
                  {!ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-emerald-500/20 border-t border-emerald-400/70 transition-[height] duration-100 ease-linear pointer-events-none"
                      style={{ height: `${fillPct}%` }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-1 text-[11px] font-black mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[10px]">2×↑</span>
                    <span>Salto</span>
                  </div>
                  <div className="relative z-10 flex items-center justify-center h-[40px]">
                    {!ready ? (
                      <CooldownRing remaining={remaining} max={maxCd} color="#34d399" size={40} />
                    ) : (
                      <div className="flex items-center gap-1 text-[11px] font-bold text-emerald-300 animate-pulse">
                        <ArrowUp className="w-3.5 h-3.5" /> ¡LISTO!
                      </div>
                    )}
                  </div>
                  <div className="relative z-10 text-[8px] text-slate-400 mt-0.5 truncate max-w-[82px]">
                    {ready ? '2×↓ Atravesar' : 'Recargando...'}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : playerConfig ? (
          <div className="pointer-events-auto flex items-center gap-3">
            {/* Ability 1 [F] */}
            {(() => {
              const maxCd = playerConfig.skills.skill1.cooldown || 30;
              const remaining = Math.max(0, player.skill1Cooldown);
              const ready = remaining <= 0 && !player.isDead;
              const fillPct = ready ? 100 : Math.max(0, Math.min(100, (1 - remaining / maxCd) * 100));
              return (
                <button
                  onClick={() => engine.executeSkill(player, 1)}
                  disabled={!ready}
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-3 rounded-2xl border-2 shadow-2xl transition-all min-w-[108px] md:min-w-[126px] ${
                    ready
                      ? `bg-sky-500/20 hover:bg-sky-500/30 border-sky-400 text-sky-200 shadow-sky-500/25 cursor-pointer active:scale-95 ${
                          skill1Flash ? 'scale-105 ring-4 ring-sky-400/60' : ''
                        }`
                      : 'bg-slate-950/85 border-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {!ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-sky-500/20 border-t border-sky-400/70 transition-[height] duration-100 ease-linear pointer-events-none"
                      style={{ height: `${fillPct}%` }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-1.5 text-xs font-black mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-sky-400 text-slate-950 font-black text-[11px]">F</span>
                    <span className="truncate max-w-[78px]">{playerConfig.skills.skill1.name}</span>
                  </div>

                  <div className="relative z-10 flex items-center justify-center h-[44px]">
                    {!ready ? (
                      <CooldownRing remaining={remaining} max={maxCd} color="#38bdf8" />
                    ) : (
                      <div className="flex items-center gap-1 text-xs font-bold text-sky-300 animate-pulse">
                        <Sparkles className="w-4 h-4" /> ¡LISTO!
                      </div>
                    )}
                  </div>
                  <div className="relative z-10 text-[9px] text-slate-400 mt-0.5 truncate max-w-[100px]">
                    {ready ? 'Habilidad 1' : 'Recargando...'}
                  </div>
                </button>
              );
            })()}

            {/* Ability 2 [Q] */}
            {(() => {
              const maxCd = playerConfig.skills.skill2.cooldown || 30;
              const remaining = Math.max(0, player.skill2Cooldown);
              const ready = remaining <= 0 && !player.isDead;
              const fillPct = ready ? 100 : Math.max(0, Math.min(100, (1 - remaining / maxCd) * 100));
              return (
                <button
                  onClick={() => engine.executeSkill(player, 2)}
                  disabled={!ready}
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-3 rounded-2xl border-2 shadow-2xl transition-all min-w-[108px] md:min-w-[126px] ${
                    ready
                      ? `bg-amber-500/20 hover:bg-amber-500/30 border-amber-400 text-amber-200 shadow-amber-500/25 cursor-pointer active:scale-95 ${
                          skill2Flash ? 'scale-105 ring-4 ring-amber-400/60' : ''
                        }`
                      : 'bg-slate-950/85 border-slate-800 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  {!ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-amber-500/20 border-t border-amber-400/70 transition-[height] duration-100 ease-linear pointer-events-none"
                      style={{ height: `${fillPct}%` }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-1.5 text-xs font-black mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-black text-[11px]">Q</span>
                    <span className="truncate max-w-[78px]">{playerConfig.skills.skill2.name}</span>
                  </div>

                  <div className="relative z-10 flex items-center justify-center h-[44px]">
                    {!ready ? (
                      <CooldownRing remaining={remaining} max={maxCd} color="#fbbf24" />
                    ) : (
                      <div className="flex items-center gap-1 text-xs font-bold text-amber-300 animate-pulse">
                        <Zap className="w-4 h-4" /> ¡LISTO!
                      </div>
                    )}
                  </div>
                  <div className="relative z-10 text-[9px] text-slate-400 mt-0.5 truncate max-w-[100px]">
                    {ready ? 'Habilidad 2' : 'Recargando...'}
                  </div>
                </button>
              );
            })()}

            {/* Double Jump Indicator (5s cooldown) */}
            {(() => {
              const maxCd = player.doubleJumpMaxCooldown || 5;
              const remaining = Math.max(0, player.doubleJumpCooldown);
              const ready = remaining <= 0 && !player.isDead;
              const fillPct = ready ? 100 : Math.max(0, Math.min(100, (1 - remaining / maxCd) * 100));
              return (
                <div
                  className={`relative overflow-hidden flex flex-col items-center justify-center p-3 rounded-2xl border-2 shadow-2xl transition-all min-w-[102px] md:min-w-[118px] ${
                    ready
                      ? `bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-emerald-500/25 ${
                          doubleJumpFlash ? 'scale-105 ring-4 ring-emerald-400/60' : ''
                        }`
                      : 'bg-slate-950/85 border-slate-800 text-slate-400'
                  }`}
                >
                  {!ready && (
                    <div
                      className="absolute inset-x-0 bottom-0 bg-emerald-500/20 border-t border-emerald-400/70 transition-[height] duration-100 ease-linear pointer-events-none"
                      style={{ height: `${fillPct}%` }}
                    />
                  )}
                  <div className="relative z-10 flex items-center gap-1.5 text-xs font-black mb-1">
                    <span className="px-1.5 py-0.5 rounded bg-emerald-400 text-slate-950 font-black text-[11px]">2×↑</span>
                    <span>Salto</span>
                  </div>

                  <div className="relative z-10 flex items-center justify-center h-[44px]">
                    {!ready ? (
                      <CooldownRing remaining={remaining} max={maxCd} color="#34d399" />
                    ) : (
                      <div className="flex items-center gap-1 text-xs font-bold text-emerald-300 animate-pulse">
                        <ArrowUp className="w-4 h-4" /> ¡LISTO!
                      </div>
                    )}
                  </div>
                  <div className="relative z-10 text-[9px] text-slate-400 mt-0.5 truncate max-w-[100px]">
                    {ready ? '2×↓ Atravesar' : 'Recargando...'}
                  </div>
                </div>
              );
            })()}
          </div>
        ) : null}

        {/* End PC Bottom Bar */}
      </div>
      )}

    </div>
  );
};

