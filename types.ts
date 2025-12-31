
export enum GameStatus {
  IDLE = 'IDLE',
  SHOWING_PATTERN = 'SHOWING_PATTERN',
  USER_INPUT = 'USER_INPUT',
  SUCCESS = 'SUCCESS',
  FAILURE = 'FAILURE',
  GAME_OVER = 'GAME_OVER'
}

export interface GameState {
  level: number;
  gridSize: number;
  targetCount: number;
  pattern: number[];
  userSelections: number[];
  status: GameStatus;
  score: number;
  highScore: number;
  lives: number;
}

export interface AICoachResponse {
  message: string;
  tip: string;
  analysis: string;
}
