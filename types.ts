export type Profile = {
  id: string
  nickname: string
  xp: number
  level: number
  current_streak: number
  longest_streak: number
  last_study_date: string | null
}

export type Task = {
  id: string
  user_id: string
  title: string
  description: string | null
  due_date: string | null
  completed_at: string | null
  is_daily: boolean
  created_at: string
}

export type LeaderboardEntry = {
  rank: number
  nickname: string
  level: number
  xp: number
  current_streak: number
  longest_streak: number
}

export type CompletionResult = {
  task_id: string
  xp_awarded: number
  total_xp: number
  new_level: number
  current_streak: number
}
