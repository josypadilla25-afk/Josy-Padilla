import React, { useEffect, useReducer, useRef, useState } from 'react';
import { CharacterSelectModal } from './components/CharacterSelectModal';
import { ControlsGuide } from './components/ControlsGuide';
import { GameCanvas } from './components/GameCanvas';
import { GameHUD } from './components/GameHUD';
import { GameOverModal } from './components/GameOverModal';
import { GameEngine } from './game/engine';
import { CharacterId, EnemyId, GameMode } from './types/game';
import { sound } from './utils/audio';

export default function App() {
  const engineRef = useRef<GameEngine>(new GameEngine());
  const engine = engineRef.current;
  const [, forceUpdate] = useReducer((x) => x + 1, 0);

  const [gameMode, setGameMode] = useState<GameMode>('survivor');
  const [selectedCharacterId, setSelectedCharacterId] = useState<CharacterId>('camera_normal');
  const [selectedEnemyId, setSelectedEnemyId] = useState<EnemyId>('dark_speaker_zombie');
  const [showControls, setShowControls] = useState<boolean>(false);
  const [isMuted, setIsMuted] = useState<boolean>(false);

  useEffect(() => {
    engine.setOnStateChange(() => {
      forceUpdate();
    });
  }, [engine]);

  const handleSelectMode = (mode: GameMode) => {
    setGameMode(mode);
    engine.gameMode = mode;
    forceUpdate();
  };

  const handleSelectCharacter = (id: CharacterId) => {
    setSelectedCharacterId(id);
    engine.selectedCharacterId = id;
    forceUpdate();
  };

  const handleSelectEnemy = (id: EnemyId) => {
    setSelectedEnemyId(id);
    engine.selectedEnemyId = id;
    forceUpdate();
  };

  const handleConfirmCharacter = (id: CharacterId, enemyId?: EnemyId) => {
    const targetEnemy = enemyId || selectedEnemyId;
    setGameMode('survivor');
    setSelectedCharacterId(id);
    setSelectedEnemyId(targetEnemy);
    engine.startMatch(id, targetEnemy);
  };

  const handleConfirmEnemy = (id: EnemyId) => {
    setGameMode('enemy');
    setSelectedEnemyId(id);
    engine.startEnemyMatch(id);
  };

  const handleRestart = () => {
    engine.phase = 'select';
    forceUpdate();
  };

  const handleToggleMute = () => {
    const muted = sound.toggleMute();
    setIsMuted(muted);
    forceUpdate();
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 text-slate-100 flex flex-col font-sans select-none">
      
      {/* 2D Canvas Viewport */}
      <div className="relative flex-1 w-full h-full">
        <GameCanvas engine={engine} />

        {/* In-game HUD */}
        {engine.phase === 'playing' && (
          <GameHUD
            engine={engine}
            onOpenControls={() => setShowControls(true)}
            onRestart={handleRestart}
            isMuted={isMuted}
            onToggleMute={handleToggleMute}
          />
        )}
      </div>

      {/* Character & Enemy Selector Screen (at game start or restart) */}
      {(engine.phase === 'select' || engine.phase === 'countdown') && (
        <CharacterSelectModal
          gameMode={gameMode}
          onSelectMode={handleSelectMode}
          selectedId={selectedCharacterId}
          onSelect={handleSelectCharacter}
          onConfirm={handleConfirmCharacter}
          selectedEnemyId={selectedEnemyId}
          onSelectEnemy={handleSelectEnemy}
          onConfirmEnemy={handleConfirmEnemy}
          isCountingDown={engine.phase === 'countdown'}
          countdown={engine.countdownTimer}
          settings={engine.settings}
          records={engine.records}
          onUpdateSettings={(next) => engine.applySettings(next)}
        />
      )}

      {/* Game Over Outcome Screen (Victory or Defeat) */}
      {(engine.phase === 'gameover_victory' || engine.phase === 'gameover_defeat') && (
        <GameOverModal engine={engine} onRestart={handleRestart} />
      )}

      {/* Controls Guide Modal */}
      {showControls && <ControlsGuide onClose={() => setShowControls(false)} />}

    </div>
  );
}
