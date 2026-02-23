'use client'

import React, { useState, useEffect, useCallback, useMemo } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { cn } from '@/lib/utils'
import { format, subDays, differenceInCalendarDays } from 'date-fns'

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Badge } from '@/components/ui/badge'
import { Checkbox } from '@/components/ui/checkbox'
import { Switch } from '@/components/ui/switch'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Spinner } from '@/components/ui/spinner'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import {
  HiOutlineHome,
  HiOutlineClipboardDocumentList,
  HiOutlineChartBar,
  HiOutlineCog6Tooth,
  HiOutlinePlus,
  HiOutlineEllipsisVertical,
  HiOutlinePencil,
  HiOutlineTrash,
  HiOutlinePause,
  HiOutlinePlay,
  HiOutlineFire,
  HiOutlineCheckCircle,
  HiOutlineChartBarSquare,
  HiOutlineBolt,
  HiOutlineSparkles,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlineArrowPath,
  HiOutlineExclamationTriangle,
  HiOutlineLightBulb,
  HiOutlineHeart,
  HiOutlineAcademicCap,
  HiOutlineClock,
  HiOutlineBeaker,
  HiOutlineHandThumbUp,
} from 'react-icons/hi2'

import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RTooltip,
} from 'recharts'

// ─── TYPES ───────────────────────────────────────────────────────
interface Habit {
  id: string
  name: string
  category: string
  icon: string
  frequency: 'daily'
  createdAt: string
  paused: boolean
}

interface HabitCompletion {
  habitId: string
  date: string
}

interface AgentInsights {
  motivational_summary?: string
  strongest_habits?: string
  needs_attention?: string
  tips?: string[]
  encouraging_message?: string
}

// ─── CONSTANTS ───────────────────────────────────────────────────
const AGENT_ID = '699c2a7496978b704a8e8dd0'
const STORAGE_HABITS = 'habitflow_habits'
const STORAGE_COMPLETIONS = 'habitflow_completions'

const CATEGORIES = ['Health', 'Productivity', 'Learning', 'Fitness', 'Mindfulness', 'Other'] as const

const CATEGORY_ICONS: Record<string, React.ReactNode> = {
  Health: <HiOutlineHeart className="h-4 w-4" />,
  Productivity: <HiOutlineBolt className="h-4 w-4" />,
  Learning: <HiOutlineAcademicCap className="h-4 w-4" />,
  Fitness: <HiOutlineFire className="h-4 w-4" />,
  Mindfulness: <HiOutlineBeaker className="h-4 w-4" />,
  Other: <HiOutlineClock className="h-4 w-4" />,
}

const SAMPLE_HABITS: Habit[] = [
  { id: 'sample-1', name: 'Morning Meditation', category: 'Mindfulness', icon: 'mindfulness', frequency: 'daily', createdAt: subDays(new Date(), 45).toISOString(), paused: false },
  { id: 'sample-2', name: 'Read 30 Minutes', category: 'Learning', icon: 'learning', frequency: 'daily', createdAt: subDays(new Date(), 30).toISOString(), paused: false },
  { id: 'sample-3', name: 'Drink 8 Glasses of Water', category: 'Health', icon: 'health', frequency: 'daily', createdAt: subDays(new Date(), 60).toISOString(), paused: false },
  { id: 'sample-4', name: '30-Min Workout', category: 'Fitness', icon: 'fitness', frequency: 'daily', createdAt: subDays(new Date(), 20).toISOString(), paused: false },
  { id: 'sample-5', name: 'Journal Before Bed', category: 'Mindfulness', icon: 'mindfulness', frequency: 'daily', createdAt: subDays(new Date(), 15).toISOString(), paused: true },
]

function generateSampleCompletions(): HabitCompletion[] {
  const completions: HabitCompletion[] = []
  const today = new Date()
  for (let i = 0; i < 60; i++) {
    const date = format(subDays(today, i), 'yyyy-MM-dd')
    if (i < 7) {
      completions.push({ habitId: 'sample-1', date })
      completions.push({ habitId: 'sample-3', date })
      if (i < 5) completions.push({ habitId: 'sample-2', date })
      if (i % 2 === 0) completions.push({ habitId: 'sample-4', date })
    } else if (i < 20) {
      if (i % 2 === 0) completions.push({ habitId: 'sample-1', date })
      if (i % 3 !== 0) completions.push({ habitId: 'sample-3', date })
      if (i % 3 === 0) completions.push({ habitId: 'sample-2', date })
    } else if (i < 45) {
      if (i % 4 !== 0) completions.push({ habitId: 'sample-1', date })
      if (i % 2 === 0) completions.push({ habitId: 'sample-3', date })
    }
  }
  return completions
}

const SAMPLE_INSIGHTS: AgentInsights = {
  motivational_summary: 'You have been making great progress with your daily habits. Your consistency in Morning Meditation and Water intake shows real dedication to building a healthy routine.',
  strongest_habits: 'Morning Meditation stands out as your strongest habit with a 7-day current streak. Drink 8 Glasses of Water is also highly consistent.',
  needs_attention: 'Your 30-Min Workout could use more attention. Consider pairing it with an existing strong habit to build momentum.',
  tips: [
    'Try habit stacking: attach your workout to your meditation session',
    'Set a specific time for reading to make it non-negotiable',
    'Track your water intake with small checkpoints throughout the day',
    'Celebrate small wins to reinforce positive behavior',
  ],
  encouraging_message: 'Keep going! Every small step compounds over time. You are building the foundation for lasting change.',
}

// ─── HELPER FUNCTIONS ────────────────────────────────────────────
function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }
  return Date.now().toString(36) + Math.random().toString(36).substring(2)
}

function calculateStreak(habitId: string, completions: HabitCompletion[]): number {
  const habitCompletions = completions
    .filter(c => c.habitId === habitId)
    .map(c => c.date)
    .sort((a, b) => b.localeCompare(a))

  if (habitCompletions.length === 0) return 0

  const today = format(new Date(), 'yyyy-MM-dd')
  const yesterday = format(subDays(new Date(), 1), 'yyyy-MM-dd')

  if (!habitCompletions.includes(today) && !habitCompletions.includes(yesterday)) {
    return 0
  }

  let streak = 0
  const startDate = habitCompletions.includes(today) ? new Date() : subDays(new Date(), 1)

  for (let i = 0; i < 365; i++) {
    const checkDate = format(subDays(startDate, i), 'yyyy-MM-dd')
    if (habitCompletions.includes(checkDate)) {
      streak++
    } else {
      break
    }
  }

  return streak
}

function calculateLongestStreak(habitId: string, completions: HabitCompletion[]): number {
  const dates = completions
    .filter(c => c.habitId === habitId)
    .map(c => c.date)
    .sort((a, b) => a.localeCompare(b))

  if (dates.length === 0) return 0

  let longest = 1
  let current = 1

  for (let i = 1; i < dates.length; i++) {
    const prev = new Date(dates[i - 1])
    const curr = new Date(dates[i])
    const diff = differenceInCalendarDays(curr, prev)
    if (diff === 1) {
      current++
      if (current > longest) longest = current
    } else if (diff > 1) {
      current = 1
    }
  }

  return longest
}

function calculateCompletionRate(habitId: string, completions: HabitCompletion[], days: number = 30): number {
  const today = new Date()
  let count = 0
  for (let i = 0; i < days; i++) {
    const checkDate = format(subDays(today, i), 'yyyy-MM-dd')
    if (completions.some(c => c.habitId === habitId && c.date === checkDate)) {
      count++
    }
  }
  return Math.round((count / days) * 100)
}

function isCompletedToday(habitId: string, completions: HabitCompletion[]): boolean {
  const today = format(new Date(), 'yyyy-MM-dd')
  return completions.some(c => c.habitId === habitId && c.date === today)
}

function getWeeklyRate(habits: Habit[], completions: HabitCompletion[]): number {
  const activeHabits = habits.filter(h => !h.paused)
  if (activeHabits.length === 0) return 0
  const today = new Date()
  let totalPossible = 0
  let totalDone = 0
  for (let i = 0; i < 7; i++) {
    const checkDate = format(subDays(today, i), 'yyyy-MM-dd')
    for (const h of activeHabits) {
      totalPossible++
      if (completions.some(c => c.habitId === h.id && c.date === checkDate)) {
        totalDone++
      }
    }
  }
  return totalPossible > 0 ? Math.round((totalDone / totalPossible) * 100) : 0
}

function getBestStreak(habits: Habit[], completions: HabitCompletion[]): number {
  let best = 0
  for (const h of habits) {
    const s = calculateStreak(h.id, completions)
    if (s > best) best = s
  }
  return best
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return <h4 key={i} className="font-semibold text-sm mt-3 mb-1">{line.slice(4)}</h4>
        if (line.startsWith('## '))
          return <h3 key={i} className="font-semibold text-base mt-3 mb-1">{line.slice(3)}</h3>
        if (line.startsWith('# '))
          return <h2 key={i} className="font-bold text-lg mt-4 mb-2">{line.slice(2)}</h2>
        if (line.startsWith('- ') || line.startsWith('* '))
          return <li key={i} className="ml-4 list-disc text-sm">{formatInline(line.slice(2))}</li>
        if (/^\d+\.\s/.test(line))
          return <li key={i} className="ml-4 list-decimal text-sm">{formatInline(line.replace(/^\d+\.\s/, ''))}</li>
        if (!line.trim()) return <div key={i} className="h-1" />
        return <p key={i} className="text-sm">{formatInline(line)}</p>
      })}
    </div>
  )
}

function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? <strong key={i} className="font-semibold">{part}</strong> : part
  )
}

// ─── ERROR BOUNDARY ──────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button onClick={() => this.setState({ hasError: false, error: '' })} className="px-4 py-2 bg-primary text-primary-foreground rounded-md text-sm">Try again</button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── HEATMAP COMPONENT ──────────────────────────────────────────
function HabitHeatmap({ habitId, completions }: { habitId: string; completions: HabitCompletion[] }) {
  const today = new Date()
  const dayOfWeek = today.getDay()
  const totalDays = 364 + dayOfWeek + 1
  const startDate = subDays(today, totalDays - 1)

  const completionDates = useMemo(() => {
    const set = new Set<string>()
    completions
      .filter(c => c.habitId === habitId)
      .forEach(c => set.add(c.date))
    return set
  }, [habitId, completions])

  const weeks: { date: Date; dateStr: string; completed: boolean }[][] = useMemo(() => {
    const result: { date: Date; dateStr: string; completed: boolean }[][] = []
    let currentWeek: { date: Date; dateStr: string; completed: boolean }[] = []

    for (let i = 0; i < totalDays; i++) {
      const d = subDays(today, totalDays - 1 - i)
      const dateStr = format(d, 'yyyy-MM-dd')
      const dayIdx = d.getDay()

      if (dayIdx === 0 && currentWeek.length > 0) {
        result.push(currentWeek)
        currentWeek = []
      }

      currentWeek.push({
        date: d,
        dateStr,
        completed: completionDates.has(dateStr),
      })
    }
    if (currentWeek.length > 0) {
      result.push(currentWeek)
    }
    return result
  }, [completionDates, totalDays, today])

  const monthLabels = useMemo(() => {
    const labels: { label: string; weekIndex: number }[] = []
    let lastMonth = -1
    weeks.forEach((week, wIdx) => {
      const firstDay = week[0]
      if (firstDay) {
        const m = firstDay.date.getMonth()
        if (m !== lastMonth) {
          lastMonth = m
          labels.push({ label: format(firstDay.date, 'MMM'), weekIndex: wIdx })
        }
      }
    })
    return labels
  }, [weeks])

  const dayLabels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  return (
    <div className="overflow-x-auto">
      <div className="inline-flex flex-col gap-0.5 min-w-max">
        <div className="flex gap-0.5 ml-8 mb-1">
          {monthLabels.map((ml, i) => (
            <span
              key={i}
              className="text-[10px] text-muted-foreground tracking-wide"
              style={{ position: 'relative', left: `${ml.weekIndex * 14}px` }}
            >
              {i === 0 || (monthLabels[i - 1] && ml.weekIndex - monthLabels[i - 1].weekIndex > 3) ? ml.label : ''}
            </span>
          ))}
        </div>
        <div className="flex gap-0.5">
          <div className="flex flex-col gap-0.5 mr-1">
            {dayLabels.map((label, i) => (
              <div key={i} className="h-[12px] flex items-center justify-end pr-1">
                {i % 2 === 1 ? (
                  <span className="text-[9px] text-muted-foreground">{label}</span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex gap-0.5">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-0.5">
                {Array.from({ length: 7 }).map((_, dayIdx) => {
                  const cell = week.find(c => c.date.getDay() === dayIdx)
                  if (!cell) {
                    return <div key={dayIdx} className="w-[12px] h-[12px]" />
                  }
                  return (
                    <TooltipProvider key={dayIdx} delayDuration={100}>
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <div
                            className={cn(
                              'w-[12px] h-[12px] rounded-[1px] transition-colors',
                              cell.completed
                                ? 'bg-foreground/80'
                                : 'bg-secondary'
                            )}
                          />
                        </TooltipTrigger>
                        <TooltipContent side="top" className="text-xs">
                          {format(cell.date, 'MMM d, yyyy')} {cell.completed ? '(Completed)' : '(Missed)'}
                        </TooltipContent>
                      </Tooltip>
                    </TooltipProvider>
                  )
                })}
              </div>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1 mt-2 ml-8">
          <span className="text-[10px] text-muted-foreground mr-1">Less</span>
          <div className="w-[12px] h-[12px] rounded-[1px] bg-secondary" />
          <div className="w-[12px] h-[12px] rounded-[1px] bg-foreground/30" />
          <div className="w-[12px] h-[12px] rounded-[1px] bg-foreground/60" />
          <div className="w-[12px] h-[12px] rounded-[1px] bg-foreground/80" />
          <span className="text-[10px] text-muted-foreground ml-1">More</span>
        </div>
      </div>
    </div>
  )
}

// ─── MAIN PAGE ───────────────────────────────────────────────────
export default function Page() {
  // Navigation
  const [activeView, setActiveView] = useState<'dashboard' | 'habits' | 'progress' | 'settings'>('dashboard')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)

  // Data
  const [habits, setHabits] = useState<Habit[]>([])
  const [completions, setCompletions] = useState<HabitCompletion[]>([])
  const [mounted, setMounted] = useState(false)

  // Sample data
  const [sampleMode, setSampleMode] = useState(false)

  // Dialog states
  const [addDialogOpen, setAddDialogOpen] = useState(false)
  const [editDialogOpen, setEditDialogOpen] = useState(false)
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null)

  // Form
  const [formName, setFormName] = useState('')
  const [formCategory, setFormCategory] = useState<string>('Health')

  // AI Insights
  const [insightsLoading, setInsightsLoading] = useState(false)
  const [insights, setInsights] = useState<AgentInsights | null>(null)
  const [insightsError, setInsightsError] = useState('')
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null)

  // Progress view
  const [selectedHabitId, setSelectedHabitId] = useState<string>('')

  // Settings
  const [displayName, setDisplayName] = useState('')
  const [resetDialogOpen, setResetDialogOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  // ─── DATA: active data (sample or real) ─────────────────────
  const activeHabits = useMemo(() => sampleMode ? SAMPLE_HABITS : habits, [sampleMode, habits])
  const activeCompletions = useMemo(() => sampleMode ? generateSampleCompletions() : completions, [sampleMode, completions])
  const activeInsights = useMemo(() => sampleMode ? SAMPLE_INSIGHTS : insights, [sampleMode, insights])

  // ─── LOAD FROM LOCALSTORAGE ─────────────────────────────────
  useEffect(() => {
    try {
      const storedHabits = localStorage.getItem(STORAGE_HABITS)
      if (storedHabits) {
        const parsed = JSON.parse(storedHabits)
        if (Array.isArray(parsed)) setHabits(parsed)
      }
      const storedCompletions = localStorage.getItem(STORAGE_COMPLETIONS)
      if (storedCompletions) {
        const parsed = JSON.parse(storedCompletions)
        if (Array.isArray(parsed)) setCompletions(parsed)
      }
      const storedName = localStorage.getItem('habitflow_displayName')
      if (storedName) setDisplayName(storedName)
    } catch { /* ignore */ }
    setMounted(true)
  }, [])

  // ─── SAVE TO LOCALSTORAGE ───────────────────────────────────
  useEffect(() => {
    if (!mounted) return
    localStorage.setItem(STORAGE_HABITS, JSON.stringify(habits))
  }, [habits, mounted])

  useEffect(() => {
    if (!mounted) return
    localStorage.setItem(STORAGE_COMPLETIONS, JSON.stringify(completions))
  }, [completions, mounted])

  useEffect(() => {
    if (!mounted) return
    localStorage.setItem('habitflow_displayName', displayName)
  }, [displayName, mounted])

  // ─── HABIT OPERATIONS ───────────────────────────────────────
  const addHabit = useCallback(() => {
    if (!formName.trim()) return
    const newHabit: Habit = {
      id: generateId(),
      name: formName.trim(),
      category: formCategory,
      icon: formCategory.toLowerCase(),
      frequency: 'daily',
      createdAt: new Date().toISOString(),
      paused: false,
    }
    setHabits(prev => [...prev, newHabit])
    setFormName('')
    setFormCategory('Health')
    setAddDialogOpen(false)
  }, [formName, formCategory])

  const updateHabit = useCallback(() => {
    if (!editingHabit || !formName.trim()) return
    setHabits(prev =>
      prev.map(h =>
        h.id === editingHabit.id
          ? { ...h, name: formName.trim(), category: formCategory, icon: formCategory.toLowerCase() }
          : h
      )
    )
    setFormName('')
    setFormCategory('Health')
    setEditingHabit(null)
    setEditDialogOpen(false)
  }, [editingHabit, formName, formCategory])

  const deleteHabit = useCallback((habitId: string) => {
    setHabits(prev => prev.filter(h => h.id !== habitId))
    setCompletions(prev => prev.filter(c => c.habitId !== habitId))
  }, [])

  const togglePause = useCallback((habitId: string) => {
    setHabits(prev =>
      prev.map(h => (h.id === habitId ? { ...h, paused: !h.paused } : h))
    )
  }, [])

  const toggleCompletion = useCallback((habitId: string) => {
    if (sampleMode) return
    const today = format(new Date(), 'yyyy-MM-dd')
    setCompletions(prev => {
      const exists = prev.some(c => c.habitId === habitId && c.date === today)
      if (exists) {
        return prev.filter(c => !(c.habitId === habitId && c.date === today))
      }
      return [...prev, { habitId, date: today }]
    })
  }, [sampleMode])

  const openEdit = useCallback((habit: Habit) => {
    setEditingHabit(habit)
    setFormName(habit.name)
    setFormCategory(habit.category)
    setEditDialogOpen(true)
  }, [])

  // ─── AI INSIGHTS ────────────────────────────────────────────
  const fetchInsights = useCallback(async () => {
    if (sampleMode) return
    setInsightsLoading(true)
    setInsightsError('')
    setActiveAgentId(AGENT_ID)
    try {
      const habitsData = habits.filter(h => !h.paused)
      if (habitsData.length === 0) {
        setInsightsError('Add some habits first to get AI insights.')
        setInsightsLoading(false)
        setActiveAgentId(null)
        return
      }
      const message = `Here is my habit tracking data:\n\nHabits:\n${habitsData.map(h => {
        const streak = calculateStreak(h.id, completions)
        const rate = calculateCompletionRate(h.id, completions)
        return `- ${h.name} (${h.category}): Current streak: ${streak} days, Completion rate: ${rate}%`
      }).join('\n')}\n\nPlease provide motivational insights and tips.`

      const result = await callAIAgent(message, AGENT_ID)
      if (result?.success) {
        const data = result?.response?.result
        setInsights({
          motivational_summary: data?.motivational_summary ?? '',
          strongest_habits: data?.strongest_habits ?? '',
          needs_attention: data?.needs_attention ?? '',
          tips: Array.isArray(data?.tips) ? data.tips : [],
          encouraging_message: data?.encouraging_message ?? '',
        })
      } else {
        setInsightsError('Failed to fetch insights. Please try again.')
      }
    } catch {
      setInsightsError('An error occurred while fetching insights.')
    }
    setInsightsLoading(false)
    setActiveAgentId(null)
  }, [habits, completions, sampleMode])

  // ─── RESET DATA ─────────────────────────────────────────────
  const resetAllData = useCallback(() => {
    setHabits([])
    setCompletions([])
    setInsights(null)
    setDisplayName('')
    localStorage.removeItem(STORAGE_HABITS)
    localStorage.removeItem(STORAGE_COMPLETIONS)
    localStorage.removeItem('habitflow_displayName')
    setResetDialogOpen(false)
    setStatusMessage('All data has been reset.')
    setTimeout(() => setStatusMessage(''), 3000)
  }, [])

  // ─── COMPUTED ───────────────────────────────────────────────
  const todayFormatted = useMemo(() => {
    if (!mounted) return ''
    return format(new Date(), 'EEEE, MMMM d')
  }, [mounted])

  const nonPausedHabits = useMemo(() => activeHabits.filter(h => !h.paused), [activeHabits])
  const completedTodayCount = useMemo(
    () => nonPausedHabits.filter(h => isCompletedToday(h.id, activeCompletions)).length,
    [nonPausedHabits, activeCompletions]
  )
  const bestStreak = useMemo(() => getBestStreak(activeHabits, activeCompletions), [activeHabits, activeCompletions])
  const weeklyRate = useMemo(() => getWeeklyRate(activeHabits, activeCompletions), [activeHabits, activeCompletions])

  // Progress chart data
  const progressChartData = useMemo(() => {
    if (!selectedHabitId) return []
    const today = new Date()
    const data: { day: string; completed: number }[] = []
    for (let i = 29; i >= 0; i--) {
      const d = subDays(today, i)
      const dateStr = format(d, 'yyyy-MM-dd')
      const done = activeCompletions.some(c => c.habitId === selectedHabitId && c.date === dateStr) ? 1 : 0
      data.push({ day: format(d, 'MMM d'), completed: done })
    }
    return data
  }, [selectedHabitId, activeCompletions])

  // Weekly bar chart
  const weeklyBarData = useMemo(() => {
    if (!selectedHabitId) return []
    const today = new Date()
    const weeks: { week: string; rate: number }[] = []
    for (let w = 3; w >= 0; w--) {
      let done = 0
      for (let d = 0; d < 7; d++) {
        const dateStr = format(subDays(today, w * 7 + d), 'yyyy-MM-dd')
        if (activeCompletions.some(c => c.habitId === selectedHabitId && c.date === dateStr)) done++
      }
      const weekStart = format(subDays(today, w * 7 + 6), 'MMM d')
      weeks.push({ week: `Week of ${weekStart}`, rate: Math.round((done / 7) * 100) })
    }
    return weeks
  }, [selectedHabitId, activeCompletions])

  if (!mounted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Spinner className="h-6 w-6 text-muted-foreground" />
      </div>
    )
  }

  // ─── NAV ITEMS ──────────────────────────────────────────────
  const navItems = [
    { id: 'dashboard' as const, label: 'Dashboard', icon: <HiOutlineHome className="h-5 w-5" /> },
    { id: 'habits' as const, label: 'My Habits', icon: <HiOutlineClipboardDocumentList className="h-5 w-5" /> },
    { id: 'progress' as const, label: 'Progress', icon: <HiOutlineChartBar className="h-5 w-5" /> },
    { id: 'settings' as const, label: 'Settings', icon: <HiOutlineCog6Tooth className="h-5 w-5" /> },
  ]

  // ─── RENDER ─────────────────────────────────────────────────
  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans tracking-wide leading-relaxed">
        {/* ─── LAYOUT ──────────────────────────────── */}
        <div className="flex min-h-screen">
          {/* ─── SIDEBAR ─────────────────────────── */}
          <aside
            className={cn(
              'flex flex-col border-r border-border bg-card transition-all duration-200',
              sidebarCollapsed ? 'w-16' : 'w-56'
            )}
          >
            {/* Logo */}
            <div className="flex items-center gap-2 p-4 border-b border-border h-14">
              <HiOutlineBolt className="h-6 w-6 text-foreground flex-shrink-0" />
              {!sidebarCollapsed && (
                <span className="text-base font-semibold tracking-wide">HabitFlow</span>
              )}
            </div>

            {/* Nav Links */}
            <nav className="flex-1 p-2 space-y-1">
              {navItems.map(item => (
                <button
                  key={item.id}
                  onClick={() => setActiveView(item.id)}
                  className={cn(
                    'flex items-center gap-3 w-full px-3 py-2 rounded-sm text-sm font-medium transition-colors',
                    activeView === item.id
                      ? 'bg-accent text-accent-foreground'
                      : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                  )}
                >
                  {item.icon}
                  {!sidebarCollapsed && <span>{item.label}</span>}
                </button>
              ))}
            </nav>

            {/* Collapse Toggle */}
            <button
              onClick={() => setSidebarCollapsed(prev => !prev)}
              className="flex items-center justify-center p-3 border-t border-border text-muted-foreground hover:text-foreground transition-colors"
            >
              {sidebarCollapsed ? <HiOutlineChevronRight className="h-4 w-4" /> : <HiOutlineChevronLeft className="h-4 w-4" />}
            </button>
          </aside>

          {/* ─── MAIN ────────────────────────────── */}
          <div className="flex-1 flex flex-col min-w-0">
            {/* Header */}
            <header className="flex items-center justify-between px-6 h-14 border-b border-border bg-card">
              <div>
                <h1 className="text-lg font-semibold tracking-wide">HabitFlow</h1>
                {todayFormatted && (
                  <p className="text-xs text-muted-foreground">{todayFormatted}</p>
                )}
              </div>
              <div className="flex items-center gap-4">
                {/* Sample Data Toggle */}
                <div className="flex items-center gap-2">
                  <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer">Sample Data</Label>
                  <Switch
                    id="sample-toggle"
                    checked={sampleMode}
                    onCheckedChange={setSampleMode}
                  />
                </div>
                {activeView === 'dashboard' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={sampleMode ? undefined : fetchInsights}
                    disabled={insightsLoading || sampleMode}
                    className="text-xs"
                  >
                    {insightsLoading ? (
                      <><Spinner className="mr-1.5 h-3 w-3" /> Analyzing...</>
                    ) : (
                      <><HiOutlineSparkles className="mr-1.5 h-3.5 w-3.5" /> Get Insights</>
                    )}
                  </Button>
                )}
              </div>
            </header>

            {/* Content Area */}
            <ScrollArea className="flex-1">
              <main className="p-6 max-w-6xl mx-auto w-full">
                {/* ─── DASHBOARD ─────────────────────── */}
                {activeView === 'dashboard' && (
                  <div className="space-y-6">
                    {/* Stat Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">Completed Today</p>
                              <p className="text-2xl font-semibold mt-1">{completedTodayCount}<span className="text-base text-muted-foreground">/{nonPausedHabits.length}</span></p>
                            </div>
                            <div className="h-10 w-10 rounded-sm bg-accent flex items-center justify-center">
                              <HiOutlineCheckCircle className="h-5 w-5 text-foreground" />
                            </div>
                          </div>
                          <Progress value={nonPausedHabits.length > 0 ? (completedTodayCount / nonPausedHabits.length) * 100 : 0} className="mt-3 h-1.5" />
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">Best Streak</p>
                              <p className="text-2xl font-semibold mt-1">{bestStreak}<span className="text-base text-muted-foreground"> days</span></p>
                            </div>
                            <div className="h-10 w-10 rounded-sm bg-accent flex items-center justify-center">
                              <HiOutlineFire className="h-5 w-5 text-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">Weekly Rate</p>
                              <p className="text-2xl font-semibold mt-1">{weeklyRate}<span className="text-base text-muted-foreground">%</span></p>
                            </div>
                            <div className="h-10 w-10 rounded-sm bg-accent flex items-center justify-center">
                              <HiOutlineChartBarSquare className="h-5 w-5 text-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div>
                              <p className="text-xs text-muted-foreground font-medium tracking-wide uppercase">Active Habits</p>
                              <p className="text-2xl font-semibold mt-1">{nonPausedHabits.length}</p>
                            </div>
                            <div className="h-10 w-10 rounded-sm bg-accent flex items-center justify-center">
                              <HiOutlineClipboardDocumentList className="h-5 w-5 text-foreground" />
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Today's Habits */}
                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base font-semibold tracking-wide">Today&apos;s Habits</CardTitle>
                        <CardDescription className="text-xs">Check off your habits as you complete them</CardDescription>
                      </CardHeader>
                      <CardContent>
                        {nonPausedHabits.length === 0 ? (
                          <div className="text-center py-8">
                            <HiOutlineClipboardDocumentList className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
                            <p className="text-sm text-muted-foreground">
                              {sampleMode ? 'No sample habits available' : 'No active habits yet. Go to My Habits to add some.'}
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            {nonPausedHabits.map(habit => {
                              const completed = isCompletedToday(habit.id, activeCompletions)
                              const streak = calculateStreak(habit.id, activeCompletions)
                              return (
                                <div
                                  key={habit.id}
                                  className={cn(
                                    'flex items-center gap-3 p-3 rounded-sm border border-border transition-colors',
                                    completed ? 'bg-accent/50' : 'bg-card'
                                  )}
                                >
                                  <Checkbox
                                    checked={completed}
                                    onCheckedChange={() => toggleCompletion(habit.id)}
                                    disabled={sampleMode}
                                    className="h-5 w-5"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <p className={cn('text-sm font-medium', completed && 'line-through text-muted-foreground')}>{habit.name}</p>
                                  </div>
                                  <Badge variant="secondary" className="text-[10px] font-medium tracking-wide">
                                    {CATEGORY_ICONS[habit.category]}
                                    <span className="ml-1">{habit.category}</span>
                                  </Badge>
                                  {streak > 0 && (
                                    <Badge variant="outline" className="text-[10px] font-medium">
                                      <HiOutlineFire className="h-3 w-3 mr-0.5" />
                                      {streak}d
                                    </Badge>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* AI Insights Panel */}
                    <Card>
                      <CardHeader className="pb-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <CardTitle className="text-base font-semibold tracking-wide flex items-center gap-2">
                              <HiOutlineSparkles className="h-4 w-4" />
                              AI Coach Insights
                            </CardTitle>
                            <CardDescription className="text-xs mt-1">Personalized analysis from your Habit Coach</CardDescription>
                          </div>
                          {!sampleMode && !insightsLoading && (
                            <Button variant="ghost" size="sm" onClick={fetchInsights} className="text-xs">
                              <HiOutlineArrowPath className="h-3.5 w-3.5 mr-1" />
                              Refresh
                            </Button>
                          )}
                        </div>
                      </CardHeader>
                      <CardContent>
                        {insightsLoading ? (
                          <div className="flex flex-col items-center justify-center py-8">
                            <Spinner className="h-6 w-6 mb-3" />
                            <p className="text-sm text-muted-foreground">Analyzing your habit data...</p>
                          </div>
                        ) : insightsError ? (
                          <div className="text-center py-6">
                            <HiOutlineExclamationTriangle className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
                            <p className="text-sm text-muted-foreground">{insightsError}</p>
                          </div>
                        ) : activeInsights ? (
                          <div className="space-y-4">
                            {/* Motivational Summary */}
                            {activeInsights.motivational_summary && (
                              <div className="p-3 rounded-sm bg-accent/30 border border-border">
                                <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground mb-1.5">Summary</p>
                                <div className="text-sm">{renderMarkdown(activeInsights.motivational_summary)}</div>
                              </div>
                            )}

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              {/* Strongest Habits */}
                              {activeInsights.strongest_habits && (
                                <div className="p-3 rounded-sm border border-border">
                                  <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground mb-1.5 flex items-center gap-1.5">
                                    <HiOutlineHandThumbUp className="h-3.5 w-3.5" />
                                    Strongest Habits
                                  </p>
                                  <div className="text-sm">{renderMarkdown(activeInsights.strongest_habits)}</div>
                                </div>
                              )}

                              {/* Needs Attention */}
                              {activeInsights.needs_attention && (
                                <div className="p-3 rounded-sm border border-border">
                                  <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground mb-1.5 flex items-center gap-1.5">
                                    <HiOutlineExclamationTriangle className="h-3.5 w-3.5" />
                                    Needs Attention
                                  </p>
                                  <div className="text-sm">{renderMarkdown(activeInsights.needs_attention)}</div>
                                </div>
                              )}
                            </div>

                            {/* Tips */}
                            {Array.isArray(activeInsights?.tips) && activeInsights.tips.length > 0 && (
                              <div className="p-3 rounded-sm border border-border">
                                <p className="text-xs font-semibold tracking-wide uppercase text-muted-foreground mb-2 flex items-center gap-1.5">
                                  <HiOutlineLightBulb className="h-3.5 w-3.5" />
                                  Tips
                                </p>
                                <ul className="space-y-1.5">
                                  {activeInsights.tips.map((tip, i) => (
                                    <li key={i} className="flex items-start gap-2 text-sm">
                                      <span className="text-muted-foreground mt-0.5 text-xs">{i + 1}.</span>
                                      <span>{tip}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {/* Encouraging Message */}
                            {activeInsights.encouraging_message && (
                              <div className="p-3 rounded-sm bg-accent/30 border border-border text-center">
                                <p className="text-sm italic">{activeInsights.encouraging_message}</p>
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="text-center py-8">
                            <HiOutlineSparkles className="h-8 w-8 mx-auto text-muted-foreground mb-3" />
                            <p className="text-sm text-muted-foreground">Click &quot;Get Insights&quot; to receive personalized coaching based on your habit data.</p>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ─── MY HABITS ──────────────────────── */}
                {activeView === 'habits' && (
                  <div className="space-y-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="text-xl font-semibold tracking-wide">My Habits</h2>
                        <p className="text-xs text-muted-foreground mt-0.5">Manage your daily habits</p>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => {
                          if (sampleMode) return
                          setFormName('')
                          setFormCategory('Health')
                          setAddDialogOpen(true)
                        }}
                        disabled={sampleMode}
                        className="text-xs"
                      >
                        <HiOutlinePlus className="mr-1.5 h-3.5 w-3.5" />
                        Add Habit
                      </Button>
                    </div>

                    {/* Filter */}
                    <div className="flex items-center gap-3">
                      <Select
                        value="all"
                        onValueChange={() => {/* filtering handled inline */}}
                      >
                        <SelectTrigger className="w-40 h-8 text-xs">
                          <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">All Categories</SelectItem>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {/* Habit Cards */}
                    {activeHabits.length === 0 ? (
                      <div className="text-center py-16">
                        <HiOutlineClipboardDocumentList className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                        <p className="text-sm text-muted-foreground mb-4">No habits yet. Start building your routine.</p>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setFormName('')
                            setFormCategory('Health')
                            setAddDialogOpen(true)
                          }}
                          className="text-xs"
                        >
                          <HiOutlinePlus className="mr-1.5 h-3.5 w-3.5" />
                          Create Your First Habit
                        </Button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {activeHabits.map(habit => {
                          const streak = calculateStreak(habit.id, activeCompletions)
                          const longestStreak = calculateLongestStreak(habit.id, activeCompletions)
                          const rate = calculateCompletionRate(habit.id, activeCompletions)
                          const completed = isCompletedToday(habit.id, activeCompletions)
                          return (
                            <Card key={habit.id} className={cn(habit.paused && 'opacity-60')}>
                              <CardHeader className="pb-2">
                                <div className="flex items-start justify-between">
                                  <div className="flex items-center gap-2">
                                    <div className="h-8 w-8 rounded-sm bg-accent flex items-center justify-center">
                                      {CATEGORY_ICONS[habit.category] ?? <HiOutlineClock className="h-4 w-4" />}
                                    </div>
                                    <div>
                                      <CardTitle className="text-sm font-medium">{habit.name}</CardTitle>
                                      <div className="flex items-center gap-1.5 mt-0.5">
                                        <Badge variant="secondary" className="text-[10px] h-4 px-1.5">{habit.category}</Badge>
                                        {habit.paused && (
                                          <Badge variant="outline" className="text-[10px] h-4 px-1.5">Paused</Badge>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                  {!sampleMode && (
                                    <DropdownMenu>
                                      <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                          <HiOutlineEllipsisVertical className="h-4 w-4" />
                                        </Button>
                                      </DropdownMenuTrigger>
                                      <DropdownMenuContent align="end">
                                        <DropdownMenuItem onClick={() => openEdit(habit)}>
                                          <HiOutlinePencil className="h-3.5 w-3.5 mr-2" />
                                          Edit
                                        </DropdownMenuItem>
                                        <DropdownMenuItem onClick={() => togglePause(habit.id)}>
                                          {habit.paused ? (
                                            <><HiOutlinePlay className="h-3.5 w-3.5 mr-2" /> Resume</>
                                          ) : (
                                            <><HiOutlinePause className="h-3.5 w-3.5 mr-2" /> Pause</>
                                          )}
                                        </DropdownMenuItem>
                                        <DropdownMenuSeparator />
                                        <DropdownMenuItem onClick={() => deleteHabit(habit.id)} className="text-destructive focus:text-destructive">
                                          <HiOutlineTrash className="h-3.5 w-3.5 mr-2" />
                                          Delete
                                        </DropdownMenuItem>
                                      </DropdownMenuContent>
                                    </DropdownMenu>
                                  )}
                                </div>
                              </CardHeader>
                              <CardContent className="pt-2">
                                <div className="grid grid-cols-3 gap-2 text-center">
                                  <div>
                                    <p className="text-lg font-semibold">{streak}</p>
                                    <p className="text-[10px] text-muted-foreground tracking-wide uppercase">Streak</p>
                                  </div>
                                  <div>
                                    <p className="text-lg font-semibold">{longestStreak}</p>
                                    <p className="text-[10px] text-muted-foreground tracking-wide uppercase">Best</p>
                                  </div>
                                  <div>
                                    <p className="text-lg font-semibold">{rate}%</p>
                                    <p className="text-[10px] text-muted-foreground tracking-wide uppercase">Rate</p>
                                  </div>
                                </div>
                                {!habit.paused && (
                                  <div className="mt-3 flex items-center gap-2">
                                    <Checkbox
                                      checked={completed}
                                      onCheckedChange={() => toggleCompletion(habit.id)}
                                      disabled={sampleMode}
                                      className="h-4 w-4"
                                    />
                                    <span className={cn('text-xs', completed ? 'text-muted-foreground line-through' : 'text-foreground')}>
                                      {completed ? 'Done for today' : 'Mark as done'}
                                    </span>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}

                {/* ─── PROGRESS ───────────────────────── */}
                {activeView === 'progress' && (
                  <div className="space-y-6">
                    <div>
                      <h2 className="text-xl font-semibold tracking-wide">Progress</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">Visualize your habit completion over time</p>
                    </div>

                    {/* Habit Selector */}
                    <div className="w-full max-w-xs">
                      <Label className="text-xs text-muted-foreground mb-1.5 block">Select a habit</Label>
                      <Select value={selectedHabitId} onValueChange={setSelectedHabitId}>
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Choose habit..." />
                        </SelectTrigger>
                        <SelectContent>
                          {activeHabits.map(h => (
                            <SelectItem key={h.id} value={h.id}>{h.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {!selectedHabitId ? (
                      <div className="text-center py-16">
                        <HiOutlineChartBar className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
                        <p className="text-sm text-muted-foreground">Select a habit above to see its progress</p>
                      </div>
                    ) : (
                      <>
                        {/* Summary Stats */}
                        {(() => {
                          const streak = calculateStreak(selectedHabitId, activeCompletions)
                          const longest = calculateLongestStreak(selectedHabitId, activeCompletions)
                          const rate = calculateCompletionRate(selectedHabitId, activeCompletions)
                          const totalCompletions = activeCompletions.filter(c => c.habitId === selectedHabitId).length
                          return (
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                              <Card>
                                <CardContent className="p-4 text-center">
                                  <p className="text-2xl font-semibold">{totalCompletions}</p>
                                  <p className="text-[10px] text-muted-foreground tracking-wide uppercase mt-0.5">Total Completions</p>
                                </CardContent>
                              </Card>
                              <Card>
                                <CardContent className="p-4 text-center">
                                  <p className="text-2xl font-semibold">{streak}</p>
                                  <p className="text-[10px] text-muted-foreground tracking-wide uppercase mt-0.5">Current Streak</p>
                                </CardContent>
                              </Card>
                              <Card>
                                <CardContent className="p-4 text-center">
                                  <p className="text-2xl font-semibold">{longest}</p>
                                  <p className="text-[10px] text-muted-foreground tracking-wide uppercase mt-0.5">Longest Streak</p>
                                </CardContent>
                              </Card>
                              <Card>
                                <CardContent className="p-4 text-center">
                                  <p className="text-2xl font-semibold">{rate}%</p>
                                  <p className="text-[10px] text-muted-foreground tracking-wide uppercase mt-0.5">30-Day Rate</p>
                                </CardContent>
                              </Card>
                            </div>
                          )
                        })()}

                        {/* Heatmap */}
                        <Card>
                          <CardHeader className="pb-3">
                            <CardTitle className="text-sm font-semibold tracking-wide">Completion Heatmap</CardTitle>
                            <CardDescription className="text-xs">Last 365 days</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <HabitHeatmap habitId={selectedHabitId} completions={activeCompletions} />
                          </CardContent>
                        </Card>

                        {/* Charts */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          {/* Completion Timeline */}
                          <Card>
                            <CardHeader className="pb-3">
                              <CardTitle className="text-sm font-semibold tracking-wide">30-Day Timeline</CardTitle>
                              <CardDescription className="text-xs">Daily completion over the last 30 days</CardDescription>
                            </CardHeader>
                            <CardContent>
                              <ResponsiveContainer width="100%" height={200}>
                                <BarChart data={progressChartData}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 15%)" />
                                  <XAxis
                                    dataKey="day"
                                    tick={{ fontSize: 9, fill: 'hsl(0 0% 60%)' }}
                                    interval={4}
                                    axisLine={{ stroke: 'hsl(0 0% 15%)' }}
                                    tickLine={false}
                                  />
                                  <YAxis
                                    tick={{ fontSize: 9, fill: 'hsl(0 0% 60%)' }}
                                    axisLine={{ stroke: 'hsl(0 0% 15%)' }}
                                    tickLine={false}
                                    domain={[0, 1]}
                                    ticks={[0, 1]}
                                    tickFormatter={(v: number) => (v === 1 ? 'Done' : 'Miss')}
                                  />
                                  <Bar dataKey="completed" fill="hsl(0 0% 80%)" radius={[1, 1, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </CardContent>
                          </Card>

                          {/* Weekly Rates */}
                          <Card>
                            <CardHeader className="pb-3">
                              <CardTitle className="text-sm font-semibold tracking-wide">Weekly Completion Rate</CardTitle>
                              <CardDescription className="text-xs">Last 4 weeks comparison</CardDescription>
                            </CardHeader>
                            <CardContent>
                              <ResponsiveContainer width="100%" height={200}>
                                <LineChart data={weeklyBarData}>
                                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(0 0% 15%)" />
                                  <XAxis
                                    dataKey="week"
                                    tick={{ fontSize: 9, fill: 'hsl(0 0% 60%)' }}
                                    axisLine={{ stroke: 'hsl(0 0% 15%)' }}
                                    tickLine={false}
                                  />
                                  <YAxis
                                    tick={{ fontSize: 9, fill: 'hsl(0 0% 60%)' }}
                                    axisLine={{ stroke: 'hsl(0 0% 15%)' }}
                                    tickLine={false}
                                    domain={[0, 100]}
                                    tickFormatter={(v: number) => `${v}%`}
                                  />
                                  <RTooltip
                                    contentStyle={{ background: 'hsl(0 0% 9%)', border: '1px solid hsl(0 0% 15%)', borderRadius: '2px', fontSize: '12px' }}
                                    labelStyle={{ color: 'hsl(0 0% 95%)' }}
                                  />
                                  <Line type="monotone" dataKey="rate" stroke="hsl(0 0% 80%)" strokeWidth={2} dot={{ r: 3, fill: 'hsl(0 0% 80%)' }} />
                                </LineChart>
                              </ResponsiveContainer>
                            </CardContent>
                          </Card>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* ─── SETTINGS ───────────────────────── */}
                {activeView === 'settings' && (
                  <div className="space-y-6 max-w-lg">
                    <div>
                      <h2 className="text-xl font-semibold tracking-wide">Settings</h2>
                      <p className="text-xs text-muted-foreground mt-0.5">Configure your HabitFlow experience</p>
                    </div>

                    {statusMessage && (
                      <div className="p-3 rounded-sm border border-border bg-accent/30 text-sm">{statusMessage}</div>
                    )}

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold tracking-wide">Profile</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label htmlFor="displayName" className="text-xs text-muted-foreground">Display Name</Label>
                          <Input
                            id="displayName"
                            value={displayName}
                            onChange={(e) => setDisplayName(e.target.value)}
                            placeholder="Enter your name"
                            className="mt-1.5 h-9 text-sm"
                            disabled={sampleMode}
                          />
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold tracking-wide">Appearance</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">Theme</p>
                            <p className="text-xs text-muted-foreground">Minimal Dark</p>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">Fixed</Badge>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm font-semibold tracking-wide">Data Management</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">Total Habits</p>
                            <p className="text-xs text-muted-foreground">{habits.length} habit{habits.length !== 1 ? 's' : ''} tracked</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm font-medium">Total Completions</p>
                            <p className="text-xs text-muted-foreground">{completions.length} completion{completions.length !== 1 ? 's' : ''} logged</p>
                          </div>
                        </div>
                        <Separator />
                        <AlertDialog open={resetDialogOpen} onOpenChange={setResetDialogOpen}>
                          <AlertDialogTrigger asChild>
                            <Button variant="destructive" size="sm" className="text-xs" disabled={sampleMode}>
                              <HiOutlineTrash className="mr-1.5 h-3.5 w-3.5" />
                              Reset All Data
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle className="text-base">Reset All Data</AlertDialogTitle>
                              <AlertDialogDescription className="text-sm">
                                This will permanently delete all your habits, completions, and settings. This action cannot be undone.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel className="text-xs">Cancel</AlertDialogCancel>
                              <AlertDialogAction onClick={resetAllData} className="text-xs bg-destructive text-destructive-foreground hover:bg-destructive/90">
                                Reset Everything
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* ─── AGENT STATUS ───────────────────── */}
                <div className="mt-8">
                  <Card>
                    <CardContent className="p-3">
                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5">
                          <div className={cn('h-2 w-2 rounded-full', activeAgentId ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground/40')} />
                          <span className="text-[10px] text-muted-foreground tracking-wide uppercase font-medium">Habit Coach Agent</span>
                        </div>
                        <Separator orientation="vertical" className="h-3" />
                        <span className="text-[10px] text-muted-foreground">
                          {activeAgentId ? 'Processing...' : 'Ready'}
                        </span>
                        <span className="text-[10px] text-muted-foreground ml-auto">Powered by Lyzr AI</span>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </main>
            </ScrollArea>
          </div>
        </div>

        {/* ─── ADD HABIT DIALOG ─────────────────────── */}
        <Dialog open={addDialogOpen} onOpenChange={setAddDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">Add New Habit</DialogTitle>
              <DialogDescription className="text-xs">Create a new daily habit to track</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label htmlFor="habit-name" className="text-xs text-muted-foreground">Habit Name</Label>
                <Input
                  id="habit-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Morning Meditation"
                  className="mt-1.5 h-9 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && addHabit()}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select value={formCategory} onValueChange={setFormCategory}>
                  <SelectTrigger className="mt-1.5 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Frequency</Label>
                <Input value="Daily" disabled className="mt-1.5 h-9 text-sm" />
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button variant="outline" size="sm" onClick={() => setAddDialogOpen(false)} className="text-xs">Cancel</Button>
              <Button size="sm" onClick={addHabit} disabled={!formName.trim()} className="text-xs">Add Habit</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* ─── EDIT HABIT DIALOG ────────────────────── */}
        <Dialog open={editDialogOpen} onOpenChange={setEditDialogOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base font-semibold">Edit Habit</DialogTitle>
              <DialogDescription className="text-xs">Update your habit details</DialogDescription>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <Label htmlFor="edit-name" className="text-xs text-muted-foreground">Habit Name</Label>
                <Input
                  id="edit-name"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="e.g., Morning Meditation"
                  className="mt-1.5 h-9 text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && updateHabit()}
                />
              </div>
              <div>
                <Label className="text-xs text-muted-foreground">Category</Label>
                <Select value={formCategory} onValueChange={setFormCategory}>
                  <SelectTrigger className="mt-1.5 h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(cat => (
                      <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter className="mt-4">
              <Button variant="outline" size="sm" onClick={() => setEditDialogOpen(false)} className="text-xs">Cancel</Button>
              <Button size="sm" onClick={updateHabit} disabled={!formName.trim()} className="text-xs">Save Changes</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </ErrorBoundary>
  )
}
