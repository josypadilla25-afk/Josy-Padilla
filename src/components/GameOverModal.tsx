import React, { useEffect } from 'react';
import { ENEMIES_DATA } from '../data/enemies';
import { GameEngine } from '../game/engine';
import { Trophy, Skull, RotateCcw, Clock, Zap, Shield, Sparkles, CheckCircle2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface Props {
  engine: GameEngine;
  onRestart: () => void;
}

export const GameOverModal: React.FC<Props> = ({ engine, onRestart }) => {
  const isVictory = engine.phase === 'gameover_victory';
  const isEnemyMode = engine.gameMode === 'enemy';

  useEffect(() => {
    if (isVictory) {
      confetti({
        particleCount: 120,
        spread: 80,
        origin: { y: 0.6 },
      });
    }
  }, [isVictory]);

  const minutes = Math.floor(engine.stats.timeSurvived / 60);
  const seconds = Math.floor(engine.stats.timeSurvived % 60);
  const timeFormatted = `${minutes}:${seconds.toString().padStart(2, '0')}`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 backdrop-blur-md p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-6 text-slate-100 text-center animate-in fade-in zoom-in-95 duration-200">
        
        {/* Outcome Header */}
        <div className="flex flex-col items-center mb-6">
          <div
            className={`w-20 h-20 rounded-2xl flex items-center justify-center mb-3 shadow-xl ${
              isVictory
                ? 'bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400'
                : 'bg-rose-500/20 border-2 border-rose-500 text-rose-500'
            }`}
          >
            {isVictory ? <Trophy className="w-10 h-10" /> : <Skull className="w-10 h-10" />}
          </div>

          <h2 className="text-3xl font-black tracking-tight text-white mb-1">
            {isEnemyMode
              ? isVictory
                ? '¡VICTORIA DEL ENEMIGO!'
                : '¡ESCAPARON LOS SOBREVIVIENTES!'
              : isVictory
              ? '¡SOBREVIVISTE A LA INFECCIÓN!'
              : '¡FUISTE DERROTADO!'}
          </h2>
          <p className="text-sm text-slate-400 max-w-sm">
            {isEnemyMode
              ? isVictory
                ? 'Lograste cazar a la Alianza antes de que escaparan.'
                : 'Demasiados sobrevivientes lograron escapar por el portal.'
              : isVictory
              ? 'Has logrado evacuar con éxito a través del portal interdimensional.'
              : `${ENEMIES_DATA[engine.zombie.enemyId].name} acabó con los supervivientes de la Alianza.`}
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-3 mb-6 text-left">
          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{isEnemyMode ? 'Tiempo de Cacería' : 'Tiempo Sobrevivido'}</div>
              <div className="text-lg font-black text-slate-100">{timeFormatted}</div>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{isEnemyMode ? 'Eliminados' : 'Parálisis Conectadas'}</div>
              <div className="text-lg font-black text-slate-100">
                {isEnemyMode ? `${engine.stats.deadSurvivors.length} / ${engine.survivors.length}` : engine.stats.stunsLanded}
              </div>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">Habilidades Usadas</div>
              <div className="text-lg font-black text-slate-100">{engine.stats.skillsUsed}</div>
            </div>
          </div>

          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/20 text-rose-400">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] text-slate-400">{isEnemyMode ? 'Escaparon' : 'Daño Recibido'}</div>
              <div className="text-lg font-black text-slate-100">
                {isEnemyMode ? `${engine.stats.escapedSurvivors.length}` : `${Math.ceil(engine.stats.damageTaken)} HP`}
              </div>
            </div>
          </div>
        </div>

        {/* Survivors Summary */}
        <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800 mb-6 text-left">
          <div className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            Estado de los {engine.survivors.length} Sobrevivientes
          </div>
          <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1 text-xs">
            {engine.survivors.map((s) => (
              <div key={s.id} className="flex items-center justify-between py-1 border-b border-slate-800/60 last:border-0">
                <span className="font-semibold text-slate-200">{s.name}</span>
                {s.hasEscaped ? (
                  <span className="flex items-center gap-1 text-emerald-400 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Escapó
                  </span>
                ) : (
                  <span className="flex items-center gap-1 text-rose-400 font-bold">
                    <Skull className="w-3.5 h-3.5" /> Caído
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Restart Button */}
        <button
          onClick={onRestart}
          className="w-full flex items-center justify-center gap-2 py-3.5 rounded-xl bg-gradient-to-r from-sky-500 to-blue-600 hover:from-sky-400 hover:to-blue-500 text-white font-bold shadow-lg shadow-sky-500/25 transition-all cursor-pointer"
        >
          <RotateCcw className="w-5 h-5" />
          <span>Volver al Selector de Personajes</span>
        </button>

      </div>
    </div>
  );
};
