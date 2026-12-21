import React, { useState } from 'react';
import { CHARACTERS_DATA } from '../data/characters';
import { ALL_ENEMY_IDS, ENEMIES_DATA } from '../data/enemies';
import { ALL_MAP_IDS, MAPS_REGISTRY } from '../data/mapData';
import {
  CharacterCategory,
  CharacterId,
  Difficulty,
  EnemyId,
  GameMode,
  MatchSettings,
  PlayerRecords,
} from '../types/game';
import {
  Camera,
  Volume2,
  Tv,
  Shield,
  Heart,
  Zap,
  Sparkles,
  CheckCircle2,
  Play,
  Skull,
  Infinity as InfinityIcon,
  MapPin,
  Gauge,
  Trophy,
  Clock,
  Swords,
  X,
  Monitor,
  Smartphone,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Props {
  gameMode: GameMode;
  onSelectMode: (mode: GameMode) => void;
  selectedId: CharacterId;
  onSelect: (id: CharacterId) => void;
  onConfirm: (id: CharacterId, enemyId?: EnemyId) => void;
  selectedEnemyId: EnemyId;
  onSelectEnemy: (id: EnemyId) => void;
  onConfirmEnemy: (id: EnemyId) => void;
  isCountingDown: boolean;
  countdown: number;
  settings: MatchSettings;
  records: PlayerRecords;
  onUpdateSettings: (next: MatchSettings) => void;
}

export const CharacterSelectModal: React.FC<Props> = ({
  gameMode,
  onSelectMode,
  selectedId,
  onSelect,
  onConfirm,
  selectedEnemyId,
  onSelectEnemy,
  onConfirmEnemy,
  isCountingDown,
  countdown,
  settings,
  records,
  onUpdateSettings,
}) => {
  const [activeCategory, setActiveCategory] = useState<CharacterCategory>('camera');
  const [survivorStep, setSurvivorStep] = useState<'survivor' | 'opponent'>('survivor');
  const [showRecords, setShowRecords] = useState<boolean>(false);
  const [lastClickedId, setLastClickedId] = useState<string | null>(null);
  const [lastClickTime, setLastClickTime] = useState<number>(0);

  const isEnemyMode = gameMode === 'enemy';
  const isPickingOpponent = !isEnemyMode && survivorStep === 'opponent';

  const categories: { id: CharacterCategory; label: string; icon: React.ReactNode; desc: string }[] = [
    { id: 'camera', label: 'Tipo Cámara', icon: <Camera className="w-5 h-5" />, desc: '2 Clases de Vigilancia & Control' },
    { id: 'speaker', label: 'Tipo Speaker', icon: <Volume2 className="w-5 h-5" />, desc: '2 Clases de Ondas & Combate' },
    { id: 'tv', label: 'Tipo TV Man', icon: <Tv className="w-5 h-5" />, desc: '2 Clases de Luz & Teleportación' },
  ];

  const currentCategoryCharacters = Object.values(CHARACTERS_DATA).filter(
    (c) => c.category === activeCategory
  );

  const handleCardClick = (id: CharacterId) => {
    const now = Date.now();
    if (lastClickedId === id && now - lastClickTime < 450) {
      onSelect(id);
      setSurvivorStep('opponent');
    } else {
      setLastClickedId(id);
      setLastClickTime(now);
      onSelect(id);
    }
  };

  const handleEnemyCardClick = (id: EnemyId) => {
    const now = Date.now();
    if (lastClickedId === id && now - lastClickTime < 450) {
      onSelectEnemy(id);
      if (isPickingOpponent) {
        onConfirm(selectedId, id);
      } else {
        onConfirmEnemy(id);
      }
    } else {
      setLastClickedId(id);
      setLastClickTime(now);
      onSelectEnemy(id);
    }
  };

  const selectedChar = CHARACTERS_DATA[selectedId];
  const selectedEnemy = ENEMIES_DATA[selectedEnemyId];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-5xl bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col my-auto text-slate-100">
        
        {/* Countdown Overlay */}
        <AnimatePresence>
          {isCountingDown && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 z-50 bg-slate-950/90 backdrop-blur-lg flex flex-col items-center justify-center text-center p-6"
            >
              <div
                className={`w-24 h-24 rounded-full border-2 flex items-center justify-center mb-4 animate-pulse ${
                  isEnemyMode ? 'bg-rose-500/20 border-rose-400' : 'bg-sky-500/20 border-sky-400'
                }`}
              >
                <span className={`text-5xl font-black ${isEnemyMode ? 'text-rose-400' : 'text-sky-400'}`}>
                  {Math.ceil(countdown)}
                </span>
              </div>
              <h2 className="text-3xl font-black text-white tracking-wider mb-2">
                {isEnemyMode ? '¡INICIANDO CACERÍA!' : '¡INICIANDO PARTIDA!'}
              </h2>
              <p className="text-slate-300 max-w-md">
                {isEnemyMode ? (
                  <>
                    Jugarás como <span className="text-rose-400 font-bold">{selectedEnemy.name}</span> con{' '}
                    <span className="text-emerald-400 font-bold">vida infinita</span>. Elimina a los 6 sobrevivientes antes de que escapen.
                  </>
                ) : (
                  <>
                    Has seleccionado a <span className="text-sky-400 font-bold">{selectedChar.name}</span> contra{' '}
                    <span className="text-rose-400 font-bold">{selectedEnemy.name}</span>. Tus otros 5 compañeros de la Alianza serán controlados por IA.
                  </>
                )}
              </p>
              <div className="mt-6 flex items-center gap-2 text-xs text-amber-400 bg-amber-950/40 border border-amber-800/60 px-4 py-2 rounded-lg">
                <Sparkles className="w-4 h-4" />
                <span>
                  {isEnemyMode
                    ? 'Q, E, R, F · G/Click: Ataque · T: Correr (10s) · 2×↑: Salto (6s)'
                    : `Mapa: ${MAPS_REGISTRY[settings.mapId].name} · Duración: ${settings.durationMinutes} min (Portal en el último minuto)`}
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Records Overlay */}
        <AnimatePresence>
          {showRecords && (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              className="absolute inset-0 z-40 bg-slate-950/92 backdrop-blur-md flex flex-col items-center justify-center p-6"
            >
              <div className="w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl">
                <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-xl bg-amber-500/20 text-amber-400">
                      <Trophy className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-xl font-black text-white">Récords Locales</h2>
                      <p className="text-xs text-slate-400">Guardados automáticamente en este dispositivo</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowRecords(false)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] text-slate-400 font-semibold mb-1">Partidas</div>
                    <div className="text-2xl font-black text-white font-mono">{records.matchesPlayed}</div>
                  </div>
                  <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-3">
                    <div className="text-[11px] text-emerald-300 font-semibold mb-1">Victorias</div>
                    <div className="text-2xl font-black text-emerald-400 font-mono">{records.wins}</div>
                  </div>
                  <div className="bg-rose-950/30 border border-rose-800/50 rounded-xl p-3">
                    <div className="text-[11px] text-rose-300 font-semibold mb-1">Derrotas</div>
                    <div className="text-2xl font-black text-rose-400 font-mono">{records.losses}</div>
                  </div>
                  <div className="bg-sky-950/30 border border-sky-800/50 rounded-xl p-3">
                    <div className="text-[11px] text-sky-300 font-semibold mb-1">Mejor Tiempo</div>
                    <div className="text-2xl font-black text-sky-400 font-mono">
                      {Math.floor(records.bestTimeSurvived / 60)}:{String(records.bestTimeSurvived % 60).padStart(2, '0')}
                    </div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] text-emerald-300 font-semibold mb-1">Escapes</div>
                    <div className="text-xl font-black text-slate-100 font-mono">{records.totalEscapes}</div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] text-rose-300 font-semibold mb-1">Eliminaciones</div>
                    <div className="text-xl font-black text-slate-100 font-mono">{records.totalEliminations}</div>
                  </div>
                  <div className="bg-slate-950/70 border border-slate-800 rounded-xl p-3 col-span-2">
                    <div className="text-[11px] text-amber-300 font-semibold mb-1">Aturdimientos Acertados</div>
                    <div className="text-xl font-black text-amber-300 font-mono">{records.totalStuns}</div>
                  </div>
                </div>

                <div className="mt-5 flex justify-end">
                  <button
                    onClick={() => setShowRecords(false)}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold cursor-pointer"
                  >
                    Cerrar
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Header */}
        <div
          className={`p-6 pb-4 border-b border-slate-800 ${
            isEnemyMode
              ? 'bg-gradient-to-r from-rose-950/60 via-slate-900 to-slate-900'
              : 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900'
          }`}
        >
          {/* Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="inline-flex p-1 rounded-xl bg-slate-950/80 border border-slate-700/80 gap-1">
              <button
                onClick={() => {
                  setSurvivorStep('survivor');
                  onSelectMode('survivor');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all cursor-pointer ${
                  !isEnemyMode
                    ? 'bg-sky-500 text-white shadow-md shadow-sky-500/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Shield className="w-4 h-4" />
                <span>Modo Sobreviviente</span>
              </button>
              <button
                onClick={() => {
                  setSurvivorStep('survivor');
                  onSelectMode('enemy');
                }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs md:text-sm font-bold transition-all cursor-pointer ${
                  isEnemyMode
                    ? 'bg-rose-600 text-white shadow-md shadow-rose-500/25'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <Skull className="w-4 h-4" />
                <span>Modo Enemigo</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => setShowRecords(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 text-xs font-bold cursor-pointer transition-all"
              >
                <Trophy className="w-3.5 h-3.5" />
                <span>Récords ({records.wins}V)</span>
              </button>

              <button
                onClick={() =>
                  onUpdateSettings({
                    ...settings,
                    quality: settings.quality === 'high' ? 'low' : 'high',
                  })
                }
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold cursor-pointer transition-all ${
                  settings.quality === 'low'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                    : 'bg-slate-800/80 hover:bg-slate-700 border-slate-600 text-slate-200'
                }`}
                title="Reduce animaciones, sombras y detalles del mapa para dispositivos de gama baja"
              >
                <Gauge className="w-3.5 h-3.5" />
                <span>{settings.quality === 'low' ? 'Rendimiento: Bajo (Fluido)' : 'Calidad: Alta'}</span>
              </button>

              {isEnemyMode && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
                  <InfinityIcon className="w-4 h-4" /> Vida ∞ · Q,E,R,F · G/Click · T Correr
                </div>
              )}
              {isPickingOpponent && (
                <button
                  onClick={() => setSurvivorStep('survivor')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 text-xs font-bold cursor-pointer"
                >
                  ← Cambiar Sobreviviente ({selectedChar.name})
                </button>
              )}
            </div>
          </div>

          {/* Match Settings Bar */}
          <div className="mb-4 p-2.5 rounded-xl bg-slate-950/65 border border-slate-800 flex flex-wrap items-center gap-3 text-xs">
            {/* Map Picker */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-sky-400" /> Mapa:
              </span>
              {ALL_MAP_IDS.map((mId) => {
                const mapDef = MAPS_REGISTRY[mId];
                const active = settings.mapId === mId;
                return (
                  <button
                    key={mId}
                    onClick={() => onUpdateSettings({ ...settings, mapId: mId })}
                    className={`px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mapDef.name}
                  </button>
                );
              })}
            </div>

            {/* Difficulty Picker */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <Swords className="w-3.5 h-3.5 text-rose-400" /> IA:
              </span>
              {([
                { id: 'easy', label: 'Fácil' },
                { id: 'normal', label: 'Normal' },
                { id: 'hard', label: 'Difícil' },
              ] as { id: Difficulty; label: string }[]).map((d) => {
                const active = settings.difficulty === d.id;
                return (
                  <button
                    key={d.id}
                    onClick={() => onUpdateSettings({ ...settings, difficulty: d.id })}
                    className={`px-2 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {d.label}
                  </button>
                );
              })}
            </div>

            {/* Duration Picker */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-400" /> Duración:
              </span>
              {([3, 5, 7] as const).map((min) => {
                const active = settings.durationMinutes === min;
                return (
                  <button
                    key={min}
                    onClick={() => onUpdateSettings({ ...settings, durationMinutes: min })}
                    className={`px-2 py-1 rounded-lg font-bold font-mono transition-all cursor-pointer border ${
                      active
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {min}m
                  </button>
                );
              })}
            </div>

            {/* Control Mode Picker (PC / Celular) */}
            <div className="flex items-center gap-1.5">
              <span className="text-slate-400 font-semibold flex items-center gap-1">
                {settings.controlMode === 'mobile' ? (
                  <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <Monitor className="w-3.5 h-3.5 text-sky-400" />
                )}
                Modo:
              </span>
              <button
                onClick={() => onUpdateSettings({ ...settings, controlMode: 'pc' })}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                  settings.controlMode === 'pc'
                    ? 'bg-sky-500/20 border-sky-400 text-sky-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Monitor className="w-3 h-3" /> PC
              </button>
              <button
                onClick={() => onUpdateSettings({ ...settings, controlMode: 'mobile' })}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold transition-all cursor-pointer border ${
                  settings.controlMode === 'mobile'
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-slate-200'
                }`}
              >
                <Smartphone className="w-3 h-3" /> Celular
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full border text-xs font-semibold uppercase tracking-wider mb-1 ${
                  isEnemyMode || isPickingOpponent
                    ? 'bg-rose-500/10 border-rose-500/30 text-rose-400'
                    : 'bg-sky-500/10 border-sky-500/30 text-sky-400'
                }`}
              >
                {isEnemyMode || isPickingOpponent ? <Skull className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
                {isEnemyMode
                  ? 'Modo Enemigo · Cacería Total'
                  : isPickingOpponent
                  ? `Paso 2/2 · ${selectedChar.name} vs Enemigo`
                  : 'Outcome Memories 2D: Alianza vs Enemigos'}
              </div>
              <h1 className="text-2xl md:text-3xl font-black text-white tracking-tight">
                {isEnemyMode
                  ? 'SELECTOR DE ENEMIGO'
                  : isPickingOpponent
                  ? 'ELIGE AL ENEMIGO A ENFRENTAR'
                  : 'SELECTOR DE PERSONAJE'}
              </h1>
              <p className="text-slate-400 text-xs md:text-sm">
                {isEnemyMode
                  ? 'Toca dos veces un enemigo para iniciar de inmediato con contador de 3s'
                  : isPickingOpponent
                  ? 'Selecciona el jefe enemigo contra el que jugarás (doble clic para iniciar)'
                  : 'Elige tu sobreviviente y luego selecciona al enemigo que enfrentarás'}
              </p>
            </div>

            {/* Ready Confirm Button */}
            {isEnemyMode ? (
              <button
                onClick={() => onConfirmEnemy(selectedEnemyId)}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-red-700 hover:from-rose-500 hover:to-red-600 text-white font-bold shadow-lg shadow-rose-500/25 transition-all transform active:scale-95 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Jugar como {selectedEnemy.name}</span>
              </button>
            ) : isPickingOpponent ? (
              <button
                onClick={() => onConfirm(selectedId, selectedEnemyId)}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-rose-600 to-amber-600 hover:from-rose-500 hover:to-amber-500 text-white font-bold shadow-lg shadow-rose-500/25 transition-all transform active:scale-95 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Enfrentar a {selectedEnemy.name}</span>
              </button>
            ) : (
              <button
                onClick={() => setSurvivorStep('opponent')}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold shadow-lg shadow-sky-500/25 transition-all transform active:scale-95 cursor-pointer"
              >
                <Play className="w-5 h-5 fill-current" />
                <span>Siguiente: Elegir Enemigo</span>
              </button>
            )}
          </div>

          {/* Category Tabs (Survivor Mode step 1 only) */}
          {!isEnemyMode && !isPickingOpponent && (
            <div className="grid grid-cols-3 gap-2 md:gap-4 mt-6">
              {categories.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer text-left ${
                      isActive
                        ? 'bg-sky-500/15 border-sky-500 text-sky-400 shadow-md shadow-sky-500/10'
                        : 'bg-slate-800/40 border-slate-700/60 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                    }`}
                  >
                    <div className={`p-2 rounded-lg ${isActive ? 'bg-sky-500 text-white' : 'bg-slate-700 text-slate-300'}`}>
                      {cat.icon}
                    </div>
                    <div>
                      <div className="font-bold text-sm md:text-base leading-tight">{cat.label}</div>
                      <div className="text-[11px] opacity-75 hidden sm:block">{cat.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Enemy Cards Grid (Enemy Mode OR Survivor Mode Opponent Picker) */}
        {isEnemyMode || isPickingOpponent ? (
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-5 bg-slate-900/60 max-h-[62vh] overflow-y-auto">
            {ALL_ENEMY_IDS.map((enemyId) => {
              const enemy = ENEMIES_DATA[enemyId];
              const isSelected = selectedEnemyId === enemyId;
              const isHunterCard = enemy.id === 'hunter';
              return (
                <div
                  key={enemy.id}
                  onClick={() => handleEnemyCardClick(enemy.id)}
                  className={`relative rounded-xl border-2 p-4 transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? isHunterCard
                        ? 'bg-slate-800/90 border-amber-500 shadow-xl shadow-amber-500/15 ring-2 ring-amber-500/20'
                        : 'bg-slate-800/90 border-rose-500 shadow-xl shadow-rose-500/15 ring-2 ring-rose-500/20'
                      : 'bg-slate-800/40 border-slate-700 hover:border-rose-400/60 hover:bg-slate-800/70'
                  }`}
                >
                  {isSelected && (
                    <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-600 text-white text-xs font-bold shadow-md">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Seleccionado</span>
                    </div>
                  )}

                  <div>
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="w-14 h-14 rounded-xl flex items-center justify-center border shadow-inner text-white"
                        style={{ backgroundColor: enemy.color, borderColor: enemy.accentColor }}
                      >
                        <Skull className="w-7 h-7" />
                      </div>
                      <div>
                        <h3 className="text-2xl font-black text-white">{enemy.name}</h3>
                        <p className="text-xs text-rose-300 font-semibold">{enemy.title}</p>
                      </div>
                    </div>

                    <p className="text-xs italic text-slate-300/80 mb-4 bg-slate-950/40 px-3 py-1.5 rounded-lg border border-slate-800">
                      "{enemy.quote}"
                    </p>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4 text-center">
                      <div className="bg-slate-950/60 p-2.5 rounded-lg border border-rose-900/50">
                        <div className="flex items-center justify-center gap-1 text-rose-400 text-xs font-semibold mb-0.5">
                          <Heart className="w-3.5 h-3.5" /> Vida
                        </div>
                        <div className="text-base font-black text-emerald-300 flex items-center justify-center gap-1">
                          <InfinityIcon className="w-4 h-4" /> Infinita
                        </div>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-sky-400 text-xs font-semibold mb-0.5">
                          <Zap className="w-3.5 h-3.5" /> Velocidad
                        </div>
                        <div className="text-base font-black text-slate-100">{enemy.speed}</div>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-amber-400 text-xs font-semibold mb-0.5">
                          <Shield className="w-3.5 h-3.5" /> Salto
                        </div>
                        <div className="text-base font-black text-slate-100">{enemy.jumpForce}</div>
                      </div>
                      <div className="bg-slate-950/60 p-2.5 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-emerald-400 text-xs font-semibold mb-0.5">
                          2×↑ Doble Salto
                        </div>
                        <div className="text-base font-black text-slate-100">{enemy.doubleJumpCooldown}s</div>
                      </div>
                    </div>

                    {/* Enemy Abilities (Q, E, R, F + Extra G, T) */}
                    <div className="grid grid-cols-1 gap-2">
                      {enemy.skills
                        .filter((s) => !s.isExtra || isEnemyMode)
                        .map((skill) => (
                          <div
                            key={skill.key}
                            className={`rounded-lg p-2 border ${
                              skill.isExtra
                                ? 'bg-slate-950/30 border-slate-800/60 opacity-65'
                                : 'bg-slate-950/60 border-rose-900/40'
                            }`}
                          >
                            <div className="flex items-center justify-between mb-0.5">
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[10px] font-black ${
                                    skill.isExtra
                                      ? 'bg-slate-800 border-slate-600 text-slate-400'
                                      : 'bg-rose-500/20 border-rose-400 text-rose-300'
                                  }`}
                                >
                                  [{skill.key}]
                                </span>
                                <span className="font-bold text-xs text-slate-200">{skill.name}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-mono">
                                {skill.isExtra ? 'Extra' : `${skill.cooldown}s`}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-300 leading-snug">{skill.description}</p>
                          </div>
                        ))}
                    </div>
                  </div>

                  <div className="mt-3 pt-2.5 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400 gap-2">
                    <span className={enemy.id === 'hunter' ? 'text-amber-400' : 'text-rose-400'}>
                      {enemy.id === 'hunter'
                        ? 'Combo: 8 → 12 → 16 (+80% lento) · G/Click · T Correr · [X] Caer'
                        : 'Golpe base: G / Click Izq-Der (Auto en IA) · T Correr'}
                    </span>
                    <span className="font-mono text-[10px] shrink-0">
                      {isPickingOpponent ? 'Rival IA' : 'Jugable'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          /* Character Cards Grid for Selected Category (Survivor Mode) */
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-900/60">
            {currentCategoryCharacters.map((char) => {
              const isSelected = selectedId === char.id;
              return (
                <div
                  key={char.id}
                  onClick={() => handleCardClick(char.id)}
                  className={`relative rounded-xl border-2 p-5 transition-all cursor-pointer flex flex-col justify-between ${
                    isSelected
                      ? 'bg-slate-800/90 border-sky-400 shadow-xl shadow-sky-500/15 ring-2 ring-sky-400/20'
                      : 'bg-slate-800/40 border-slate-700 hover:border-slate-500 hover:bg-slate-800/70'
                  }`}
                >
                  {/* Selection Badge */}
                  {isSelected && (
                    <div className="absolute top-4 right-4 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-sky-500 text-white text-xs font-bold shadow-md">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Seleccionado</span>
                    </div>
                  )}

                  <div>
                    {/* Header info */}
                    <div className="flex items-center gap-3 mb-3">
                      <div
                        className="w-12 h-12 rounded-xl flex items-center justify-center border shadow-inner font-black text-xl text-white"
                        style={{ backgroundColor: char.color, borderColor: char.accentColor }}
                      >
                        {char.name[0]}
                      </div>
                      <div>
                        <h3 className="text-xl font-bold text-white">{char.name}</h3>
                        <p className="text-xs text-slate-400 font-medium">{char.title}</p>
                      </div>
                    </div>

                    {/* Quote */}
                    <p className="text-xs italic text-slate-300/80 mb-4 bg-slate-950/40 px-3 py-1.5 rounded-lg border border-slate-800">
                      "{char.quote}"
                    </p>

                    {/* Base Stats */}
                    <div className="grid grid-cols-3 gap-2 mb-4 text-center">
                      <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-emerald-400 text-xs font-semibold mb-0.5">
                          <Heart className="w-3.5 h-3.5" /> Vida Max
                        </div>
                        <div className="text-base font-black text-slate-100">{char.maxHp} HP</div>
                      </div>
                      <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-sky-400 text-xs font-semibold mb-0.5">
                          <Zap className="w-3.5 h-3.5" /> Velocidad
                        </div>
                        <div className="text-base font-black text-slate-100">{char.speed}</div>
                      </div>
                      <div className="bg-slate-950/50 p-2 rounded-lg border border-slate-800">
                        <div className="flex items-center justify-center gap-1 text-amber-400 text-xs font-semibold mb-0.5">
                          <Shield className="w-3.5 h-3.5" /> Salto
                        </div>
                        <div className="text-base font-black text-slate-100">{char.jumpForce}</div>
                      </div>
                    </div>

                    {/* Skills Display */}
                    <div className="space-y-2.5">
                      {/* Skill 1 (F) */}
                      <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-sky-500/20 border border-sky-400 text-sky-300 text-xs font-bold">
                              TECLA [F]
                            </span>
                            <span className="font-bold text-sm text-slate-200">{char.skills.skill1.name}</span>
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">Recarga: 30s</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{char.skills.skill1.description}</p>
                      </div>

                      {/* Skill 2 (Q) */}
                      <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 rounded bg-amber-500/20 border border-amber-400 text-amber-300 text-xs font-bold">
                              TECLA [Q]
                            </span>
                            <span className="font-bold text-sm text-slate-200">{char.skills.skill2.name}</span>
                          </div>
                          <span className="text-[11px] text-slate-400 font-mono">Recarga: 30s</span>
                        </div>
                        <p className="text-xs text-slate-300 leading-relaxed">{char.skills.skill2.description}</p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                    <span className="text-sky-400">💡 Doble clic para jugar</span>
                    <span className="font-mono text-[11px]">Alianza 2D</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer Rules Reminder */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <div className="flex items-center gap-4 flex-wrap">
            {isEnemyMode ? (
              <>
                <span>💀 1 Enemigo (Tú, vida ∞) vs 6 Sobrevivientes IA</span>
                <span>⏱️ {settings.durationMinutes}:00 min (Portal a {settings.durationMinutes - 1}:00)</span>
                <span>⌨️ Q, E, R, F · G/Click: Ataque · T: Correr</span>
              </>
            ) : (
              <>
                <span>⚔️ 6 Sobrevivientes (Tú + 5 IAs)</span>
                <span>⏱️ {settings.durationMinutes}:00 min (Portal a {settings.durationMinutes - 1}:00)</span>
                <span>🗺️ {MAPS_REGISTRY[settings.mapId].name}</span>
              </>
            )}
          </div>
          <div className="text-slate-500">Outcome Memories v2.1</div>
        </div>

      </div>
    </div>
  );
};

