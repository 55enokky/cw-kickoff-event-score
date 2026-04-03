export type Phase =
  | 'waiting'
  | 'live'
  | 'mid_result'
  | 'final_battle'
  | 'final_result'

export interface Team {
  id: string
  name: string
  color: string
  sortOrder: number
}

export interface Game {
  id: string
  name: string
  isFinal: boolean
  gameOrder: number
}

export interface AppState {
  eventId: string
  phase: Phase
  updatedAt: string
}

export interface ScoreStatusItem {
  teamId: string
  teamName: string
  isRegistered: boolean
  point: number | null
  updatedAt: string | null
}

export interface GameScoreStatus {
  gameId: string
  gameName: string
  items: ScoreStatusItem[]
}

export interface RecentScoreItem {
  teamId: string
  teamName: string
  point: number
  updatedAt: string
}

export interface LeaderboardTeam {
  teamId: string
  teamName: string
  color: string
  score: number
  completedGames: number
  rank: number
  rankDelta?: number
  latestGain?: number
}

export interface LogItem {
  teamName: string
  gameName: string
  point: number
  createdAt: string
}

export interface LeaderboardData {
  phase: Phase
  teams: LeaderboardTeam[]
  logs: LogItem[]
}
