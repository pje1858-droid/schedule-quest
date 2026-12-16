import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  AlertCircle, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2,
  CircleHelp, Crown, Flame, ListTodo, LoaderCircle, LogOut, Plus, Sparkles,
  Swords, Trophy, UserRound, X
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './supabase'
import type { CompletionResult, LeaderboardEntry, Profile, Task } from './types'

type AuthMode = 'login' | 'signup'
type Tab = 'quests' | 'ranking'

function getSeoulDate() {
  return new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
}

function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [tasks, setTasks] = useState<Task[]>([])
  const [todayCompletionIds, setTodayCompletionIds] = useState<string[]>([])
  const [today, setToday] = useState(getSeoulDate)
  const [ranking, setRanking] = useState<LeaderboardEntry[]>([])
  const [tab, setTab] = useState<Tab>('quests')
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [authMode, setAuthMode] = useState<AuthMode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [nickname, setNickname] = useState('')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [taskTitle, setTaskTitle] = useState('')
  const [taskDescription, setTaskDescription] = useState('')
  const [taskDueDate, setTaskDueDate] = useState('')
  const [taskIsDaily, setTaskIsDaily] = useState(false)

  const client = supabase

  useEffect(() => {
    const interval = window.setInterval(() => setToday(getSeoulDate()), 60_000)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!client) {
      setAuthReady(true)
      return
    }
    client.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
    })
    return () => data.subscription.unsubscribe()
  }, [client])

  const loadDashboard = useCallback(async () => {
    if (!client || !session?.user) return
    setLoading(true)
    setError('')
    const userId = session.user.id
    const [profileResult, taskResult, completionResult, rankingResult] = await Promise.all([
      client.from('profiles').select('id,nickname,xp,level,current_streak,longest_streak,last_study_date').eq('id', userId).maybeSingle(),
      client.from('tasks').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
      client.from('task_completions').select('task_id').eq('user_id', userId).eq('completion_date', today),
      client.from('leaderboard').select('*').order('rank', { ascending: true }).limit(10)
    ])
    if (profileResult.error) setError(profileResult.error.message)
    else setProfile(profileResult.data as Profile | null)
    if (taskResult.error) setError(taskResult.error.message)
    else setTasks((taskResult.data ?? []) as Task[])
    if (completionResult.error) setError(completionResult.error.message)
    else setTodayCompletionIds((completionResult.data ?? []).map(row => row.task_id as string))
    if (!rankingResult.error) setRanking((rankingResult.data ?? []) as LeaderboardEntry[])
    setLoading(false)
  }, [client, session, today])

  useEffect(() => {
    if (session) void loadDashboard()
    else {
      setProfile(null)
      setTasks([])
      setTodayCompletionIds([])
      setRanking([])
    }
  }, [session, loadDashboard])

  const pendingTasks = useMemo(() => tasks.filter(task => task.is_daily ? !todayCompletionIds.includes(task.id) : !task.completed_at), [tasks, todayCompletionIds])
  const completedTasks = useMemo(() => tasks.filter(task => task.is_daily ? todayCompletionIds.includes(task.id) : Boolean(task.completed_at)), [tasks, todayCompletionIds])
  const todayCompleted = tasks.filter(task => task.is_daily
    ? todayCompletionIds.includes(task.id)
    : Boolean(task.completed_at && new Date(task.completed_at).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }) === today)
  ).length
  const xpProgress = profile ? profile.xp % 100 : 0

  async function handleAuth(event: FormEvent) {
    event.preventDefault()
    if (!client) return
    setLoading(true)
    setError('')
    if (authMode === 'signup') {
      const { error: authError } = await client.auth.signUp({
        email,
        password,
        options: { data: nickname.trim() ? { nickname: nickname.trim() } : {} }
      })
      if (authError) setError(authError.message)
      else setNotice('가입 요청이 완료됐어. 이메일 인증이 필요하면 메일함을 확인해 줘.')
    } else {
      const { error: authError } = await client.auth.signInWithPassword({ email, password })
      if (authError) setError(authError.message)
    }
    setLoading(false)
  }

  async function signOut() {
    if (!client) return
    await client.auth.signOut()
    setSession(null)
    setNotice('로그아웃했어.')
  }

  async function addTask(event: FormEvent) {
    event.preventDefault()
    if (!client || !taskTitle.trim()) return
    setLoading(true)
    setError('')
    const { error: insertError } = await client.from('tasks').insert({
      title: taskTitle.trim(),
      description: taskDescription.trim() || null,
      due_date: taskDueDate || null,
      is_daily: taskIsDaily
    })
    if (insertError) setError(insertError.message)
    else {
      setTaskTitle('')
      setTaskDescription('')
      setTaskDueDate('')
      setTaskIsDaily(false)
      setShowTaskForm(false)
      setNotice('새 퀘스트를 등록했어!')
      await loadDashboard()
    }
    setLoading(false)
  }

  async function completeTask(task: Task) {
    if (!client) return
    setLoading(true)
    setError('')
    const { data, error: completeError } = await client.rpc('complete_task', { p_task_id: task.id })
    if (completeError) setError(completeError.message)
    else {
      const result = (Array.isArray(data) ? data[0] : data) as CompletionResult | null
      setNotice(result ? `퀘스트 완료! +${result.xp_awarded} XP를 획득했어.` : '퀘스트를 완료했어!')
      await loadDashboard()
    }
    setLoading(false)
  }

  async function deleteTask(task: Task) {
    if (!client || !window.confirm(`"${task.title}" 퀘스트를 삭제할까?`)) return
    setLoading(true)
    const { error: deleteError } = await client.from('tasks').delete().eq('id', task.id)
    if (deleteError) setError(deleteError.message)
    else {
      setNotice('퀘스트를 삭제했어.')
      await loadDashboard()
    }
    setLoading(false)
  }

  if (!isSupabaseConfigured) return <SetupScreen />
  if (!authReady) return <LoadingScreen />

  if (!session) {
    return (
      <main className="auth-page">
        <div className="auth-card">
          <Brand />
          <div className="auth-heading">
            <span className="eyebrow">YOUR STUDY ADVENTURE</span>
            <h1>{authMode === 'login' ? '다시 모험을 시작해 볼까?' : '새로운 모험가가 되어 봐!'}</h1>
            <p>작은 공부도 퀘스트처럼. 하나씩 완료하며 성장해 봐.</p>
          </div>
          <div className="auth-switch">
            <button className={authMode === 'login' ? 'selected' : ''} onClick={() => setAuthMode('login')}>로그인</button>
            <button className={authMode === 'signup' ? 'selected' : ''} onClick={() => setAuthMode('signup')}>회원가입</button>
          </div>
          <form onSubmit={handleAuth} className="form-stack">
            {authMode === 'signup' && (
              <label>닉네임 <input value={nickname} onChange={e => setNickname(e.target.value)} placeholder="게임에서 사용할 닉네임 (선택)" maxLength={24} /></label>
            )}
            <label>이메일 <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="name@example.com" required /></label>
            <label>비밀번호 <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="비밀번호 6자 이상" minLength={6} required /></label>
            {error && <InlineMessage kind="error">{error}</InlineMessage>}
            {notice && <InlineMessage kind="success">{notice}</InlineMessage>}
            <button className="primary-button full" disabled={loading}>
              {loading ? <LoaderCircle className="spin" size={18} /> : authMode === 'login' ? '로그인' : '계정 만들기'}
              {!loading && <ArrowRight size={17} />}
            </button>
          </form>
          <p className="auth-footnote"><CircleHelp size={14} /> 계정 정보는 Supabase 인증으로 안전하게 관리돼.</p>
        </div>
      </main>
    )
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Brand />
        <div className="topbar-right">
          <span className="user-chip"><UserRound size={15} /> {profile?.nickname ?? '모험가'}</span>
          <button className="icon-button" onClick={signOut} title="로그아웃"><LogOut size={18} /></button>
        </div>
      </header>

      <main className="main-content">
        <section className="welcome-row">
          <div>
            <span className="eyebrow">YOUR DAILY QUEST</span>
            <h1>오늘도 한 단계 성장해 보자{profile?.nickname ? `, ${profile.nickname}!` : '!'}</h1>
            <p>완료한 퀘스트가 쌓일수록 레벨도 함께 올라가.</p>
          </div>
          <div className="date-pill"><CalendarDays size={16} /> {new Date().toLocaleDateString('ko-KR', { month: 'long', day: 'numeric', weekday: 'long' })}</div>
        </section>

        <section className="stats-grid">
          <div className="stat-card level-card">
            <div className="stat-top"><span>현재 레벨</span><span className="stat-icon"><Crown size={17} /></span></div>
            <div className="stat-number">Lv. {profile?.level ?? 1}</div>
            <div className="progress-track"><div className="progress-fill" style={{ width: `${xpProgress}%` }} /></div>
            <div className="stat-caption">{xpProgress}/100 XP · 다음 레벨까지 {100 - xpProgress} XP</div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>총 경험치</span><span className="stat-icon blue"><Sparkles size={17} /></span></div>
            <div className="stat-number">{(profile?.xp ?? 0).toLocaleString()} <small>XP</small></div>
            <div className="stat-caption">퀘스트 완료로 경험치를 모아 봐</div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>연속 학습</span><span className="stat-icon orange"><Flame size={17} /></span></div>
            <div className="stat-number">{profile?.current_streak ?? 0}<small>일</small></div>
            <div className="stat-caption">최장 기록 {profile?.longest_streak ?? 0}일</div>
          </div>
          <div className="stat-card">
            <div className="stat-top"><span>오늘 완료</span><span className="stat-icon green"><CheckCircle2 size={17} /></span></div>
            <div className="stat-number">{todayCompleted}<small>개</small></div>
            <div className="stat-caption">오늘의 퀘스트를 하나씩 완료해 봐</div>
          </div>
        </section>

        <nav className="tabs">
          <button className={tab === 'quests' ? 'active' : ''} onClick={() => setTab('quests')}><ListTodo size={17} /> 내 퀘스트</button>
          <button className={tab === 'ranking' ? 'active' : ''} onClick={() => setTab('ranking')}><Trophy size={17} /> 랭킹</button>
        </nav>

        {error && <InlineMessage kind="error">{error}</InlineMessage>}
        {notice && <div className="notice-bar"><CheckCircle2 size={16} /> {notice}<button onClick={() => setNotice('')}><X size={15} /></button></div>}

        {tab === 'quests' ? (
          <section className="content-panel">
            <div className="panel-heading">
              <div><h2>나의 공부 퀘스트</h2><p>할 일을 등록하고 완료해서 XP를 획득해 봐.</p></div>
              <button className="primary-button" onClick={() => setShowTaskForm(v => !v)}><Plus size={17} /> 퀘스트 추가</button>
            </div>
            {showTaskForm && (
              <form className="task-form" onSubmit={addTask}>
                <label>퀘스트 이름 <input value={taskTitle} onChange={e => setTaskTitle(e.target.value)} placeholder="예: 영어 단어 30개 외우기" maxLength={200} required autoFocus /></label>
                <label>메모 <textarea value={taskDescription} onChange={e => setTaskDescription(e.target.value)} placeholder="과제 범위나 세부 내용을 적어 봐." rows={2} /></label>
                <label>마감일 <input type="date" value={taskDueDate} onChange={e => setTaskDueDate(e.target.value)} /></label>
                <label className="daily-option"><input type="checkbox" checked={taskIsDaily} onChange={e => setTaskIsDaily(e.target.checked)} /> 매일 반복하기 <small>매일 다시 완료하고 XP를 받을 수 있어.</small></label>
                <div className="form-actions"><button type="button" className="secondary-button" onClick={() => setShowTaskForm(false)}>취소</button><button className="primary-button" disabled={loading}>추가하기</button></div>
              </form>
            )}
            <div className="list-summary"><span><span className="dot blue-dot" /> 진행 중 <b>{pendingTasks.length}</b></span><span><span className="dot green-dot" /> 완료 <b>{completedTasks.length}</b></span></div>
            {loading && tasks.length === 0 ? <LoadingScreen /> : pendingTasks.length === 0 ? (
              completedTasks.length > 0
                ? <div className="empty-state"><div className="empty-icon"><CheckCircle2 size={25} /></div><h3>오늘의 퀘스트를 모두 완료했어!</h3><p>내일이 되면 매일 반복 퀘스트가 다시 활성화돼.</p></div>
                : <div className="empty-state"><div className="empty-icon"><Swords size={25} /></div><h3>새로운 퀘스트를 기다리고 있어!</h3><p>오늘 해야 할 공부나 숙제를 추가해 봐.</p><button className="secondary-button" onClick={() => setShowTaskForm(true)}><Plus size={16} /> 첫 퀘스트 만들기</button></div>
            ) : (
              <div className="task-list">
                {pendingTasks.map(task => <TaskRow key={task.id} task={task} onComplete={() => void completeTask(task)} onDelete={() => void deleteTask(task)} disabled={loading} />)}
              </div>
            )}
            {completedTasks.length > 0 && (
              <details className="completed-section">
                <summary><CheckCircle2 size={16} /> 완료한 퀘스트 <b>{completedTasks.length}</b></summary>
                <div className="task-list completed-list">
                  {completedTasks.map(task => <TaskRow key={task.id} task={task} completed onDelete={() => void deleteTask(task)} disabled={loading} />)}
                </div>
              </details>
            )}
          </section>
        ) : (
          <section className="content-panel">
            <div className="panel-heading"><div><h2>모험가 랭킹</h2><p>누적 XP를 기준으로 한 상위 10명의 순위야.</p></div><div className="rank-label"><Trophy size={16} /> WEEKLY MOTIVATION</div></div>
            {ranking.length === 0 ? <div className="empty-state"><Trophy size={25} /><h3>아직 랭킹 데이터가 없어</h3><p>공부 퀘스트를 완료하고 첫 번째 기록을 만들어 봐.</p></div> : (
              <div className="ranking-list">
                {ranking.map((entry, index) => (
                  <div className={`ranking-row ${entry.nickname === profile?.nickname ? 'my-rank' : ''}`} key={`${entry.rank}-${entry.nickname}`}>
                    <div className={`rank-number ${index < 3 ? `top-${index + 1}` : ''}`}>{entry.rank <= 3 ? <Crown size={17} /> : entry.rank}</div>
                    <div className="avatar">{entry.nickname.slice(0, 1).toUpperCase()}</div>
                    <div className="rank-person"><b>{entry.nickname}{entry.nickname === profile?.nickname && <span className="me-tag">나</span>}</b><small>Lv. {entry.level} · 연속 {entry.current_streak}일</small></div>
                    <strong className="rank-xp">{entry.xp.toLocaleString()} <small>XP</small></strong>
                  </div>
                ))}
              </div>
            )}
            <p className="privacy-note"><AlertCircle size={14} /> 랭킹에는 닉네임과 게임 진행 정보만 표시돼.</p>
          </section>
        )}

        <footer className="footer-note"><BookOpen size={15} /> 매일 조금씩, 꾸준히 성장하는 공부 모험</footer>
      </main>
    </div>
  )
}

function Brand() {
  return <div className="brand"><div className="brand-mark"><Swords size={20} /></div><span>Schedule <b>Quest</b></span></div>
}

function InlineMessage({ children, kind }: { children: React.ReactNode, kind: 'error' | 'success' }) {
  return <div className={`inline-message ${kind}`}>{kind === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}{children}</div>
}

function TaskRow({ task, onComplete, onDelete, completed = false, disabled = false }: {
  task: Task, onComplete?: () => void, onDelete: () => void, completed?: boolean, disabled?: boolean
}) {
  return (
    <div className={`task-row ${completed ? 'is-completed' : ''}`}>
      <div className={`task-check ${completed ? 'checked' : ''}`}>{completed && <Check size={16} />}</div>
      <div className="task-info">
        <b>{task.title}</b>
        {task.description && <p>{task.description}</p>}
        <div className="task-meta">
          {task.due_date && <span><CalendarDays size={13} /> 마감 {new Date(`${task.due_date}T00:00:00`).toLocaleDateString('ko-KR')}</span>}
          {task.is_daily && <span><CalendarDays size={13} /> 매일 반복</span>}
          {completed && <span><CheckCircle2 size={13} /> {task.is_daily ? '오늘 완료' : '완료됨'}</span>}
        </div>
      </div>
      <div className="task-actions">
        {!completed && <button className="complete-button" onClick={onComplete} disabled={disabled} title="완료하고 10 XP 받기"><Check size={16} /> 완료 <span>+10 XP</span></button>}
        <button className="delete-button" onClick={onDelete} disabled={disabled} title="삭제"><X size={17} /></button>
      </div>
    </div>
  )
}

function LoadingScreen() {
  return <div className="loading-screen"><LoaderCircle className="spin" size={25} /><span>불러오는 중...</span></div>
}

function SetupScreen() {
  return (
    <main className="setup-page">
      <div className="setup-card">
        <Brand />
        <div className="setup-icon"><AlertCircle size={28} /></div>
        <h1>Supabase 연결 설정이 필요해</h1>
        <p>프로젝트 폴더에 있는 <code>.env.example</code> 파일을 복사해서 <code>.env.local</code>로 이름을 바꾸고, Supabase 정보를 입력해 줘.</p>
        <div className="setup-steps">
          <b>입력할 항목</b>
          <code>VITE_SUPABASE_URL=프로젝트 URL</code>
          <code>VITE_SUPABASE_PUBLISHABLE_KEY=Publishable key</code>
        </div>
        <p className="small-muted">Secret key 또는 service_role 키는 절대 입력하지 마.</p>
      </div>
    </main>
  )
}

export default App
