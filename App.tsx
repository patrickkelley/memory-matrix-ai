
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { GameStatus, GameState, AICoachResponse } from './types';
import { getCoachFeedback } from './services/geminiService';
import { Trophy, Zap, Heart, RefreshCw, BrainCircuit, Info } from 'lucide-react';

const INITIAL_STATE: GameState = {
  level: 1,
  gridSize: 3,
  targetCount: 3,
  pattern: [],
  userSelections: [],
  status: GameStatus.IDLE,
  score: 0,
  highScore: 0,
  lives: 3
};

const App: React.FC = () => {
  const [game, setGame] = useState<GameState>(() => {
    const saved = localStorage.getItem('memory_matrix_highscore');
    return { ...INITIAL_STATE, highScore: saved ? parseInt(saved) : 0 };
  });

  const [coachFeedback, setCoachFeedback] = useState<AICoachResponse | null>(null);
  const [isLoadingCoach, setIsLoadingCoach] = useState(false);

  // Sound effects (simulated with standard tones)
  const playSound = (freq: number, type: OscillatorType = 'sine') => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.1, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.5);
  };

  const generatePattern = useCallback((gridSize: number, targetCount: number) => {
    const totalCells = gridSize * gridSize;
    const pattern: number[] = [];
    while (pattern.length < targetCount) {
      const random = Math.floor(Math.random() * totalCells);
      if (!pattern.includes(random)) {
        pattern.push(random);
      }
    }
    return pattern;
  }, []);

  const startGame = () => {
    const newPattern = generatePattern(game.gridSize, game.targetCount);
    setGame(prev => ({
      ...prev,
      pattern: newPattern,
      userSelections: [],
      status: GameStatus.SHOWING_PATTERN
    }));
  };

  const resetGame = () => {
    setGame({ ...INITIAL_STATE, highScore: game.highScore });
    setCoachFeedback(null);
  };

  useEffect(() => {
    if (game.status === GameStatus.SHOWING_PATTERN) {
      const timer = setTimeout(() => {
        setGame(prev => ({ ...prev, status: GameStatus.USER_INPUT }));
      }, 1500 + game.level * 100); // Dynamic reveal time
      return () => clearTimeout(timer);
    }
  }, [game.status, game.level]);

  const handleCellClick = (index: number) => {
    if (game.status !== GameStatus.USER_INPUT) return;
    if (game.userSelections.includes(index)) return;

    const isCorrect = game.pattern.includes(index);
    const newUserSelections = [...game.userSelections, index];

    if (isCorrect) {
      playSound(400 + newUserSelections.length * 50);
      if (newUserSelections.length === game.pattern.length) {
        // Level complete
        const nextLevel = game.level + 1;
        // Logic for grid growth: 
        // 3x3 for levels 1-3, 4x4 for 4-7, 5x5 for 8-12, etc.
        const nextGridSize = Math.min(8, 3 + Math.floor(nextLevel / 4));
        const nextTargetCount = Math.min(Math.floor((nextGridSize * nextGridSize) * 0.4), 3 + Math.floor(nextLevel / 1.5));
        
        const newScore = game.score + (game.level * 10);
        const newHighScore = Math.max(newScore, game.highScore);
        localStorage.setItem('memory_matrix_highscore', newHighScore.toString());

        setGame(prev => ({
          ...prev,
          status: GameStatus.SUCCESS,
          score: newScore,
          highScore: newHighScore,
          userSelections: newUserSelections
        }));

        fetchCoachFeedback(nextLevel, newScore, 'win');

        setTimeout(() => {
          setGame(prev => ({
            ...prev,
            level: nextLevel,
            gridSize: nextGridSize,
            targetCount: nextTargetCount,
            pattern: generatePattern(nextGridSize, nextTargetCount),
            userSelections: [],
            status: GameStatus.SHOWING_PATTERN
          }));
        }, 1200);
      } else {
        setGame(prev => ({ ...prev, userSelections: newUserSelections }));
      }
    } else {
      // Wrong selection
      playSound(150, 'sawtooth');
      const nextLives = game.lives - 1;
      if (nextLives <= 0) {
        setGame(prev => ({ ...prev, status: GameStatus.GAME_OVER, lives: 0 }));
        fetchCoachFeedback(game.level, game.score, 'loss');
      } else {
        setGame(prev => ({ 
          ...prev, 
          lives: nextLives, 
          status: GameStatus.FAILURE,
          userSelections: newUserSelections 
        }));
        setTimeout(() => {
          setGame(prev => ({
            ...prev,
            status: GameStatus.SHOWING_PATTERN,
            userSelections: [],
            pattern: generatePattern(game.gridSize, game.targetCount)
          }));
        }, 1200);
      }
    }
  };

  const fetchCoachFeedback = async (lvl: number, scr: number, res: 'win' | 'loss') => {
    setIsLoadingCoach(true);
    const feedback = await getCoachFeedback(lvl, scr, res);
    setCoachFeedback(feedback);
    setIsLoadingCoach(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center p-4 md:p-8">
      {/* Header */}
      <header className="w-full max-w-4xl flex flex-col md:flex-row justify-between items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <div className="bg-indigo-600 p-2 rounded-lg shadow-lg shadow-indigo-500/20">
            <BrainCircuit size={32} className="text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Memory Matrix <span className="text-indigo-400 italic">AI</span></h1>
            <p className="text-slate-400 text-sm">Enhance your visual-spatial recall</p>
          </div>
        </div>

        <div className="flex gap-6 items-center bg-slate-900/50 px-6 py-3 rounded-2xl border border-slate-800 backdrop-blur-sm">
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Level</span>
            <span className="text-xl font-bold text-indigo-400">{game.level}</span>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Score</span>
            <span className="text-xl font-bold text-emerald-400">{game.score}</span>
          </div>
          <div className="h-8 w-px bg-slate-800" />
          <div className="flex flex-col items-center">
            <span className="text-[10px] uppercase tracking-widest text-slate-500 font-semibold">Lives</span>
            <div className="flex gap-1 mt-1">
              {[...Array(3)].map((_, i) => (
                <Heart 
                  key={i} 
                  size={14} 
                  fill={i < game.lives ? "#ef4444" : "transparent"} 
                  className={i < game.lives ? "text-red-500" : "text-slate-700"}
                />
              ))}
            </div>
          </div>
        </div>
      </header>

      <main className="w-full max-w-4xl flex flex-col lg:flex-row gap-8 items-start justify-center">
        {/* Game Board */}
        <div className="flex-1 flex flex-col items-center w-full">
          <div className="relative group">
            {/* Grid Container */}
            <div 
              className="grid gap-2 bg-slate-900 p-3 rounded-2xl border border-slate-800 shadow-2xl transition-all duration-500"
              style={{
                gridTemplateColumns: `repeat(${game.gridSize}, minmax(0, 1fr))`,
                width: 'min(90vw, 450px)',
                height: 'min(90vw, 450px)'
              }}
            >
              {[...Array(game.gridSize * game.gridSize)].map((_, i) => {
                const isTarget = game.pattern.includes(i);
                const isSelected = game.userSelections.includes(i);
                const isShowing = game.status === GameStatus.SHOWING_PATTERN;
                const isSuccess = game.status === GameStatus.SUCCESS;
                const isFailure = game.status === GameStatus.FAILURE || game.status === GameStatus.GAME_OVER;

                let bgColor = "bg-slate-800 hover:bg-slate-700";
                let ringColor = "";

                if (isShowing && isTarget) {
                  bgColor = "bg-indigo-500 shadow-lg shadow-indigo-500/50 scale-95";
                } else if (isSelected) {
                  if (isTarget) {
                    bgColor = "bg-emerald-500 shadow-lg shadow-emerald-500/50 scale-95";
                  } else {
                    bgColor = "bg-rose-500 shadow-lg shadow-rose-500/50 shake animate-pulse";
                  }
                } else if (isSuccess && isTarget) {
                  bgColor = "bg-emerald-400 shadow-lg shadow-emerald-400/50";
                } else if (isFailure && isTarget && !isSelected) {
                   bgColor = "bg-indigo-800/50 border border-indigo-400/50";
                }

                return (
                  <button
                    key={i}
                    disabled={game.status !== GameStatus.USER_INPUT}
                    onClick={() => handleCellClick(i)}
                    className={`
                      w-full h-full rounded-lg transition-all duration-300 
                      ${bgColor} ${ringColor}
                      active:scale-90 disabled:cursor-default
                    `}
                  />
                );
              })}
            </div>

            {/* Status Overlay */}
            {game.status === GameStatus.IDLE && (
              <div className="absolute inset-0 z-10 flex items-center justify-center bg-slate-950/80 rounded-2xl backdrop-blur-sm border border-slate-800">
                <button 
                  onClick={startGame}
                  className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-4 rounded-xl font-bold text-xl shadow-xl shadow-indigo-600/20 flex items-center gap-2 group transition-all active:scale-95"
                >
                  <Zap className="fill-white" size={24} />
                  START GAME
                </button>
              </div>
            )}

            {game.status === GameStatus.GAME_OVER && (
              <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-950/90 rounded-2xl backdrop-blur-md border border-rose-900/50 p-6 text-center">
                <Trophy size={64} className="text-amber-400 mb-4 animate-bounce" />
                <h2 className="text-4xl font-black text-white mb-2">GAME OVER</h2>
                <p className="text-slate-400 mb-8 max-w-xs">You reached level {game.level} with a score of {game.score}. Not bad!</p>
                <div className="flex gap-4">
                  <button 
                    onClick={resetGame}
                    className="bg-indigo-600 hover:bg-indigo-500 text-white px-8 py-3 rounded-xl font-bold flex items-center gap-2 transition-all active:scale-95"
                  >
                    <RefreshCw size={20} />
                    TRY AGAIN
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Instructions */}
          <div className="mt-8 bg-slate-900/50 p-4 rounded-xl border border-slate-800 max-w-md w-full">
            <div className="flex items-center gap-2 text-indigo-400 mb-2 font-semibold text-sm">
              <Info size={16} />
              <span>How to play</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Memorize the glowing tiles. Once they disappear, tap the locations where they were. 
              The patterns get more complex as you level up. 3 lives available per run.
            </p>
          </div>
        </div>

        {/* AI Sidebar */}
        <aside className="w-full lg:w-80 space-y-4">
           {/* High Score Card */}
           <div className="bg-slate-900 border border-slate-800 p-5 rounded-2xl shadow-xl">
             <div className="flex items-center gap-3 mb-4">
               <Trophy className="text-amber-400" size={20} />
               <h3 className="font-bold text-slate-200 uppercase tracking-wider text-xs">High Score</h3>
             </div>
             <div className="text-4xl font-black text-white">
               {game.highScore}
             </div>
           </div>

          {/* Coach Insight */}
          <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/20 p-6 rounded-2xl shadow-xl">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="bg-indigo-500/20 p-2 rounded-lg">
                  <BrainCircuit className="text-indigo-400" size={20} />
                </div>
                <h3 className="font-bold text-slate-100 uppercase tracking-wider text-xs">AI Coach Insight</h3>
              </div>
              {isLoadingCoach && <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-500 border-t-transparent" />}
            </div>

            {coachFeedback ? (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div>
                  <p className="text-slate-200 font-medium italic mb-2 text-sm">"{coachFeedback.message}"</p>
                  <div className="h-px w-full bg-indigo-500/10" />
                </div>
                
                <div className="space-y-2">
                  <span className="text-[10px] text-indigo-400 font-bold uppercase tracking-widest block">Pro Tip</span>
                  <p className="text-xs text-slate-400 leading-relaxed">{coachFeedback.tip}</p>
                </div>

                <div className="space-y-2">
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest block">Psychology</span>
                  <p className="text-xs text-slate-400 leading-relaxed bg-slate-950/40 p-3 rounded-lg border border-slate-800">
                    {coachFeedback.analysis}
                  </p>
                </div>
              </div>
            ) : (
              <div className="text-slate-500 text-sm py-10 text-center space-y-2">
                <BrainCircuit size={40} className="mx-auto opacity-20" />
                <p>Complete a level to receive personalized cognitive feedback.</p>
              </div>
            )}
          </div>

          <div className="flex justify-center pt-4">
            <button 
              onClick={resetGame}
              className="text-slate-500 hover:text-slate-300 text-xs flex items-center gap-2 transition-colors uppercase font-bold tracking-widest"
            >
              <RefreshCw size={14} />
              Reset All
            </button>
          </div>
        </aside>
      </main>

      <footer className="mt-auto py-8 text-slate-600 text-xs">
        &copy; 2024 Memory Matrix AI • Powered by Gemini Flash
      </footer>

      <style>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-4px); }
          75% { transform: translateX(4px); }
        }
        .shake {
          animation: shake 0.2s ease-in-out 2;
        }
      `}</style>
    </div>
  );
};

export default App;
