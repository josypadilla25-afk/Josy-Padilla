import React from 'react';
import { X, Keyboard, Shield, Zap, Flame, Compass } from 'lucide-react';

interface Props {
  onClose: () => void;
}

export const ControlsGuide: React.FC<Props> = ({ onClose }) => {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden p-6 text-slate-100 animate-in fade-in zoom-in-95 duration-150">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-sky-500/20 text-sky-400">
              <Keyboard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Guía de Controles & Reglas</h2>
              <p className="text-xs text-slate-400">Mecánicas de supervivencia, mapas y rendimiento</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-4 text-xs md:text-sm text-slate-300">
          
          {/* Movement & Combat Keys */}
          <div className="bg-slate-950/50 p-3.5 rounded-xl border border-slate-800">
            <h3 className="font-bold text-white text-sm mb-2.5 flex items-center gap-2">
              <Compass className="w-4 h-4 text-sky-400" /> Controles de Movimiento y Habilidades
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Moverse Izquierda / Derecha</span>
                <span className="font-mono font-bold text-sky-400 bg-slate-800 px-2 py-0.5 rounded">A / D o Flechas</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Saltar</span>
                <span className="font-mono font-bold text-sky-400 bg-slate-800 px-2 py-0.5 rounded">W / Espacio / ↑</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Doble Salto (5s / Enemigos 6s)</span>
                <span className="font-mono font-bold text-emerald-400 bg-slate-800 px-2 py-0.5 rounded">2× W / Espacio / ↑</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Atravesar Piso (No suelo)</span>
                <span className="font-mono font-bold text-amber-400 bg-slate-800 px-2 py-0.5 rounded">2× S / ↓</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Habilidad 1 (30s Recarga)</span>
                <span className="font-mono font-bold text-sky-400 bg-slate-800 px-2 py-0.5 rounded">[F]</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-slate-900 border border-slate-800">
                <span>Habilidad 2 (30s Recarga)</span>
                <span className="font-mono font-bold text-amber-400 bg-slate-800 px-2 py-0.5 rounded">[Q]</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-rose-950/40 border border-rose-900/60 sm:col-span-2">
                <span>Modo Enemigo (Vida ∞ · Doble salto 6s)</span>
                <span className="font-mono font-bold text-rose-300 bg-slate-900 px-2 py-0.5 rounded">Q · E · R · F · X</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-orange-950/40 border border-orange-900/60">
                <span>Ataque Base (Enemigo jugador)</span>
                <span className="font-mono font-bold text-orange-300 bg-slate-900 px-2 py-0.5 rounded">G / Click Izq o Der</span>
              </div>
              <div className="flex items-center justify-between p-2 rounded bg-emerald-950/40 border border-emerald-900/60">
                <span>Correr +50% (Estamina 10s)</span>
                <span className="font-mono font-bold text-emerald-300 bg-slate-900 px-2 py-0.5 rounded">[T] Activar/Cancelar</span>
              </div>
            </div>
            <p className="text-[11px] text-slate-400 mt-2.5 leading-relaxed">
              Los <strong>muros internos</strong> del mapa se pueden <strong>atravesar por los costados</strong>, pero su parte superior es un <strong>piso sólido</strong> donde puedes pararte. El <strong>doble salto</strong> atraviesa pisos de arriba y <strong>2× abajo</strong> baja por plataformas elevadas (no por el suelo principal). En Modo Enemigo, el ataque básico es manual con <strong>[G] o Click Izq/Der</strong> (en IA es automático). Si agotas los 10s de carrera con <strong>[T]</strong>, te detienes <strong>2s</strong> y luego vas <strong>80% más lento por 3s</strong>.
            </p>
          </div>

          {/* Key Game Mechanics */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5 text-xs">
                <Shield className="w-4 h-4 text-amber-400" /> Último Sobreviviente
              </h4>
              <p className="text-[12px] text-slate-400 leading-relaxed">
                Cuando todos tus compañeros caen y quedas como el único sobreviviente, recibes automáticamente un <strong>50% de reducción de daño</strong> contra los ataques del enemigo.
              </p>
            </div>

            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5 text-xs">
                <Zap className="w-4 h-4 text-emerald-400" /> Radar & Portal de Escape
              </h4>
              <p className="text-[12px] text-slate-400 leading-relaxed">
                Usa el <strong>minimapa superior</strong> y las flechas en pantalla para ubicar aliados, enemigo y el portal de escape (abre en el último minuto de la partida).
              </p>
            </div>

            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5 text-xs">
                <Flame className="w-4 h-4 text-rose-400" /> Dark Speaker Zombie (Jefe)
              </h4>
              <p className="text-[12px] text-slate-400 leading-relaxed">
                Habilidades: <strong>Sierra [Q]</strong>, <strong>Onda sónica [E]</strong>, <strong>Láser [R]</strong> y <strong>Agarre mortal [F]</strong>. Paralizarlo libera a un compañero atrapado.
              </p>
            </div>

            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5 text-xs">
                <Flame className="w-4 h-4 text-amber-400" /> HUNTER (Astro Toilet Híbrido)
              </h4>
              <p className="text-[12px] text-slate-400 leading-relaxed">
                Combo de 3 golpes (8 → 12 → 16 + lento 80%). Habilidades: <strong>Aro Astro [Q]</strong>, <strong>Garras [E]</strong>, <strong>Vuelo [R] + Caída [X]</strong> y <strong>Giro [F]</strong>.
              </p>
            </div>

            <div className="bg-slate-950/50 p-3 rounded-xl border border-slate-800 sm:col-span-2">
              <h4 className="font-bold text-white mb-1 flex items-center gap-1.5 text-xs">
                <Compass className="w-4 h-4 text-sky-400" /> Mapas, Rendimiento & Récords
              </h4>
              <p className="text-[12px] text-slate-400 leading-relaxed">
                Juega en <strong>Green Hill Zone</strong>, <strong>Base de la Alianza</strong>, <strong>Ciudad en Ruinas</strong> o <strong>Base Skidibi</strong>. Puedes cambiar entre <strong>Modo PC</strong> y <strong>Modo Celular</strong> (con controles virtuales y botones de habilidades) o activar <strong>Rendimiento Bajo</strong> desde el menú o la barra superior.
              </p>
            </div>
          </div>

        </div>

        {/* Footer */}
        <div className="mt-5 pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-white font-bold transition-all cursor-pointer text-xs"
          >
            Entendido
          </button>
        </div>

      </div>
    </div>
  );
};
