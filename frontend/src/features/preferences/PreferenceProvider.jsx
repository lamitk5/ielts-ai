import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { useOptionalAuth } from '../auth/AuthProvider'
import { getStoredSession } from '../../services/authApi'
import { DEFAULT_PREFERENCES } from './preferenceDefaults'
import { LOCAL_ONLY_PREFERENCE_KEYS, mergeLocalPreferences, normalizePreferences } from './preferenceSchema'
import { createCursorAsset, getCursorEffectColor, normalizeCursorSizePercent, resolveCursorColor } from './cursorAsset'
import { readAccountPreferenceCache, readGuestPreferences, writeAccountPreferenceCache, writeGuestPreferences } from './preferenceStorage'
import { getPreferences, savePreferences } from '../../services/preferencesApi'
import { translate as translateUi } from './uiTranslations'

const PreferenceContext = createContext(null)

const themes = {
  dark: {
    '--background': '#0d1518', '--surface': '#141e22', '--surface-alt': '#1a272c',
    '--text': '#e7f1f0', '--text-secondary': '#c5d6d4', '--muted': '#93a7a5',
    '--border': 'rgba(63, 208, 187, 0.18)', '--shadow': '0 16px 40px rgba(7, 16, 18, 0.36)',
    '--surface-glass': 'rgba(20, 30, 34, 0.82)', '--surface-raised': '#1f2e33',
    '--border-soft': 'rgba(147, 167, 165, 0.22)', '--shadow-soft': '0 12px 30px rgba(7, 16, 18, 0.24)',
    '--navy': '#0d1518', '--navy-light': '#1a272c', '--gold': '#f5b95a', '--gold-light': '#f6c56b',
    '--brand': '#3fd0bb', '--brand-hover': '#6ee0d0', '--coral': '#ff9a7a',
    '--skill-reading': '#7fb1ff', '--skill-listening': '#4fd1a1', '--skill-writing': '#f5b95a', '--skill-speaking': '#f58fb4',
  },
  light: {
    '--background': '#f6faf9', '--surface': '#ffffff', '--surface-alt': '#eaf3f1',
    '--text': '#102a2e', '--text-secondary': '#34504f', '--muted': '#4f6867',
    '--border': 'rgba(16, 42, 46, 0.14)', '--shadow': '0 16px 40px rgba(16, 42, 46, 0.10)',
    '--surface-glass': 'rgba(255, 255, 255, 0.86)', '--surface-raised': '#ffffff',
    '--border-soft': 'rgba(16, 42, 46, 0.12)', '--shadow-soft': '0 12px 30px rgba(16, 42, 46, 0.08)',
    '--navy': '#102a2e', '--navy-light': '#34504f', '--gold': '#9a4d05', '--gold-light': '#8a4504',
    '--brand': '#0b6b60', '--brand-hover': '#08574e', '--coral': '#b83d28',
    '--skill-reading': '#1d4ed8', '--skill-listening': '#047857', '--skill-writing': '#9a4d05', '--skill-speaking': '#be185d',
  },
}

const accents = {
  gold: ['#f5b95a', 'rgba(245, 185, 90, 0.16)', '#9a4d05', '#9a4d05', '#ffffff', '#f6c56b', '#8a4504'],
  sapphire: ['#7fb1ff', 'rgba(127, 177, 255, 0.16)', '#1d4ed8', '#1d4ed8', '#ffffff', '#93c5fd', '#1e40af'],
  emerald: ['#4fd1a1', 'rgba(79, 209, 161, 0.16)', '#047857', '#047857', '#ffffff', '#6ee7b7', '#065f46'],
  burgundy: ['#f58fb4', 'rgba(245, 143, 180, 0.16)', '#be185d', '#be185d', '#ffffff', '#f9a8d4', '#9d174d'],
  violet: ['#c4b5fd', 'rgba(196, 181, 253, 0.16)', '#6d28d9', '#6d28d9', '#ffffff', '#d8b4fe', '#5b21b6'],
  slate: ['#a8c0be', 'rgba(168, 192, 190, 0.16)', '#3d5566', '#3d5566', '#ffffff', '#c5d6d4', '#34504f'],
}

const fontScales = { small: '0.9375', default: '1', large: '1.125' }
const densities = { spacious: '1.125', default: '1', compact: '0.875' }

export function applyPreferenceTokens(value) {
  const preferences = normalizePreferences(value)
  const systemDark = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false
  const systemReduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  const theme = preferences.themeMode === 'system' ? (systemDark ? 'dark' : 'light') : preferences.themeMode
  const reduced = systemReduced || preferences.reduceMotion === 'reduce'
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false
  const [darkStrong, soft, lightStrong, lightAction, lightActionText, darkHover, lightHover] = accents[preferences.accentPreset]
  const strong = theme === 'light' ? lightStrong : darkStrong
  const hover = theme === 'light' ? lightHover : darkHover
  const cursorColor = resolveCursorColor(preferences.cursorColor, strong)
  const status = theme === 'light'
    ? { '--success': '#047857', '--warning': '#9a4d05', '--danger': '#be185d', '--info': '#1d4ed8' }
    : { '--success': '#4fd1a1', '--warning': '#f5b95a', '--danger': '#f58fb4', '--info': '#7fb1ff' }
  const exam = theme === 'light'
    ? {
        '--exam-bg': '#f6faf9', '--exam-paper': '#ffffff', '--exam-ink': '#102a2e', '--exam-muted': '#4f6867',
        '--exam-line': 'rgba(16, 42, 46, 0.14)', '--exam-accent': '#0b6b60', '--exam-accent-soft': 'rgba(11, 107, 96, 0.12)',
        '--exam-focus': '#0b6b60', '--exam-success': '#047857', '--exam-danger': '#be185d', '--exam-warn': '#9a4d05',
      }
    : {
        '--exam-bg': '#0d1518', '--exam-paper': '#141e22', '--exam-ink': '#e7f1f0', '--exam-muted': '#93a7a5',
        '--exam-line': 'rgba(63, 208, 187, 0.18)', '--exam-accent': '#3fd0bb', '--exam-accent-soft': 'rgba(63, 208, 187, 0.12)',
        '--exam-focus': '#3fd0bb', '--exam-success': '#4fd1a1', '--exam-danger': '#f58fb4', '--exam-warn': '#f5b95a',
      }
  const tokens = {
    ...themes[theme],
    ...status,
    ...exam,
    '--bg-page': themes[theme]['--background'],
    '--bg-section': themes[theme]['--surface-alt'],
    '--surface-1': themes[theme]['--surface'],
    '--surface-2': themes[theme]['--surface-alt'],
    '--surface-elevated': themes[theme]['--surface-raised'],
    '--surface-glass': themes[theme]['--surface-glass'],
    '--surface-raised': themes[theme]['--surface-raised'],
    '--surface-interactive': themes[theme]['--surface-alt'],
    '--text-primary': themes[theme]['--text'],
    '--text-secondary': themes[theme]['--text-secondary'],
    '--text-muted': themes[theme]['--muted'],
    '--text-inverse': theme === 'light' ? '#ffffff' : '#0d1518',
    '--border-subtle': themes[theme]['--border'],
    '--border-soft': themes[theme]['--border-soft'],
    '--overlay': 'rgba(13, 21, 24, 0.65)',
    '--glass-bg': themes[theme]['--surface-glass'],
    '--shadow-sm': theme === 'light' ? '0 2px 8px rgba(16, 42, 46, 0.08)' : '0 2px 8px rgba(7, 16, 18, 0.22)',
    '--shadow-md': themes[theme]['--shadow'],
    '--shadow-lg': theme === 'light' ? '0 24px 64px rgba(16, 42, 46, 0.14)' : '0 24px 64px rgba(7, 16, 18, 0.40)',
    '--shadow-soft': themes[theme]['--shadow-soft'],
    '--navy': themes[theme]['--navy'], '--navy-light': themes[theme]['--navy-light'],
    '--gold': themes[theme]['--gold'], '--gold-light': themes[theme]['--gold-light'],
    '--brand': themes[theme]['--brand'], '--brand-hover': themes[theme]['--brand-hover'], '--coral': themes[theme]['--coral'],
    '--skill-reading': themes[theme]['--skill-reading'], '--skill-listening': themes[theme]['--skill-listening'],
    '--skill-writing': themes[theme]['--skill-writing'], '--skill-speaking': themes[theme]['--skill-speaking'],
    '--accent': strong, '--accent-strong': strong, '--accent-soft': soft,
    '--accent-hover': hover,
    '--focus': strong, '--focus-ring': strong, '--link': strong, '--selected': strong, '--selected-soft': soft,
    '--border-strong': strong, '--selected-border': strong,
    '--primary-action': theme === 'light' ? lightAction : strong,
    '--primary-action-text': theme === 'light' ? lightActionText : '#0d1518',
    '--selected-text': theme === 'light' ? '#ffffff' : '#0d1518',
    '--chart-accent': strong,
    '--radius': '20px', '--radius-control': '12px', '--radius-card': '20px', '--radius-pill': '999px',
    '--space': densities[preferences.density],
    '--type-scale': fontScales[preferences.fontScale],
    '--ease-bounce': 'cubic-bezier(0.34, 1.4, 0.64, 1)',
    '--motion-fast': reduced ? '0ms' : '160ms',
    '--motion-base': reduced ? '0ms' : '240ms',
    '--motion-slow': reduced ? '0ms' : '420ms',
    '--motion-duration': reduced ? '0ms' : '240ms',
    '--font-display': "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif",
    '--font-body': "'Be Vietnam Pro', 'Segoe UI', system-ui, sans-serif",
  }
  for (const [name, value] of Object.entries(tokens)) document.documentElement.style.setProperty(name, value)
  document.documentElement.style.colorScheme = theme
  document.documentElement.dataset.theme = theme
  document.documentElement.dataset.density = preferences.density
  document.documentElement.dataset.reducedMotion = String(reduced)
  document.documentElement.dataset.language = preferences.language
  document.documentElement.dataset.cursorStyle = preferences.cursorStyle
  document.documentElement.dataset.cursorSize = String(normalizeCursorSizePercent(preferences.cursorSizePercent))
  document.documentElement.dataset.cursorColor = preferences.cursorColor
  document.documentElement.style.setProperty('--cursor-asset', createCursorAsset({
    style: preferences.cursorStyle,
    sizePercent: preferences.cursorSizePercent,
    color: cursorColor,
  }))
  document.documentElement.style.setProperty('--cursor-effect-color', getCursorEffectColor(cursorColor))
  document.documentElement.dataset.cursorEffects = !coarsePointer && !reduced && preferences.cursorEffects ? 'on' : 'off'
  document.documentElement.dataset.cursorPointer = coarsePointer ? 'coarse' : 'fine'
}

export function PreferenceProvider({ children }) {
  const existing = useContext(PreferenceContext)
  if (existing) return children
  return <PreferenceRootProvider>{children}</PreferenceRootProvider>
}

function PreferenceRootProvider({ children }) {
  const auth = useOptionalAuth()
  const userId = auth?.isAuthenticated ? auth.user?.id : null
  const initial = () => userId ? (readAccountPreferenceCache(userId)?.preferences ?? DEFAULT_PREFERENCES) : readGuestPreferences()
  const [preferences, setPreferences] = useState(initial)
  const [confirmedPreferences, setConfirmedPreferences] = useState(null)
  const [status, setStatus] = useState(userId ? 'loading' : 'idle')
  const preferencesRef = useRef(preferences)
  const confirmedRef = useRef(null)
  const timerRef = useRef(null)
  const savingEpochRef = useRef(null)
  const epochRef = useRef(0)
  const editRef = useRef(0)
  const dirtyRef = useRef(false)
  const identityRef = useRef(userId)
  const mountedRef = useRef(false)
  identityRef.current = userId
  const [systemDark, setSystemDark] = useState(() => window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false)
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false)
  const isStoredIdentityCurrent = (expectedUserId) => {
    if (!expectedUserId) return !getStoredSession()?.user?.id
    return getStoredSession()?.user?.id === expectedUserId
  }

  useEffect(() => {
    mountedRef.current = true
    const epoch = ++epochRef.current
    savingEpochRef.current = null
    clearTimeout(timerRef.current)
    editRef.current = 0
    dirtyRef.current = false
    const cached = userId ? readAccountPreferenceCache(userId)?.preferences ?? DEFAULT_PREFERENCES : readGuestPreferences()
    preferencesRef.current = cached
    setPreferences(cached)
    confirmedRef.current = null
    setConfirmedPreferences(null)
    setStatus(userId ? 'loading' : 'idle')
    const current = () => mountedRef.current
      && epochRef.current === epoch
      && identityRef.current === userId
      && isStoredIdentityCurrent(userId)
    let automaticHydrationRetries = 0
    const hydrate = async (editAtRequest) => {
      try {
        const record = await getPreferences()
        if (!current()) return
        const normalized = mergeLocalPreferences(normalizePreferences(record), cached)
        confirmedRef.current = record
        setConfirmedPreferences(normalized)
        writeAccountPreferenceCache(userId, normalized, record.version)
        if (!dirtyRef.current && editRef.current === editAtRequest) {
          preferencesRef.current = normalized
          setPreferences(normalized)
          setStatus('synced')
        } else {
          setStatus('saving')
          clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => persist(preferencesRef.current, editRef.current, epoch), 300)
        }
      } catch {
        if (!current()) return
        setStatus('unsynced')
        if ((dirtyRef.current || editRef.current !== editAtRequest) && automaticHydrationRetries < 1) {
          automaticHydrationRetries += 1
          clearTimeout(timerRef.current)
          timerRef.current = setTimeout(() => hydrate(editRef.current), 300)
        }
      }
    }
    if (userId) void hydrate(editRef.current)
    return () => { mountedRef.current = false; ++epochRef.current; clearTimeout(timerRef.current) }
  }, [userId])

  useLayoutEffect(() => {
    const colorQuery = window.matchMedia?.('(prefers-color-scheme: dark)')
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)')
    const onColorChange = (event) => setSystemDark(event.matches)
    const onMotionChange = (event) => setSystemReduced(event.matches)
    colorQuery?.addEventListener?.('change', onColorChange)
    motionQuery?.addEventListener?.('change', onMotionChange)
    return () => {
      colorQuery?.removeEventListener?.('change', onColorChange)
      motionQuery?.removeEventListener?.('change', onMotionChange)
    }
  }, [])

  useLayoutEffect(() => {
    applyPreferenceTokens(preferences)
  }, [preferences, systemDark, systemReduced])

  const persist = async (snapshot, edit, epoch) => {
    const confirmed = confirmedRef.current
    if (!confirmed || epochRef.current !== epoch || identityRef.current !== userId || !mountedRef.current || savingEpochRef.current === epoch) return
    savingEpochRef.current = epoch
    setStatus('saving')
    try {
      const record = await savePreferences(snapshot, confirmed.version)
      if (epochRef.current !== epoch || identityRef.current !== userId || !mountedRef.current) return
      confirmedRef.current = record
      const normalized = mergeLocalPreferences(normalizePreferences(record), snapshot)
      setConfirmedPreferences(normalized)
      writeAccountPreferenceCache(userId, normalized, record.version)
      if (editRef.current === edit) {
        dirtyRef.current = false
        preferencesRef.current = normalized
        setPreferences(normalized)
        setStatus('synced')
      } else {
        timerRef.current = setTimeout(() => persist(preferencesRef.current, editRef.current, epoch), 300)
      }
    } catch (error) {
      if (epochRef.current !== epoch) return
      if (error.code === 'CONFLICT') {
        const editAtConflictFetch = editRef.current
        try {
          const record = await getPreferences()
          if (epochRef.current !== epoch || identityRef.current !== userId || !mountedRef.current) return
          const normalized = mergeLocalPreferences(normalizePreferences(record), preferencesRef.current)
          confirmedRef.current = record
          setConfirmedPreferences(normalized)
          writeAccountPreferenceCache(userId, normalized, record.version)
          if (editRef.current === editAtConflictFetch) {
            preferencesRef.current = normalized
            setPreferences(normalized)
            dirtyRef.current = false
            setStatus('conflict')
          } else {
            setStatus('saving')
          }
        } catch {
          if (epochRef.current === epoch) setStatus('unsynced')
        }
      } else setStatus('unsynced')
    } finally {
      if (savingEpochRef.current === epoch) savingEpochRef.current = null
      if (epochRef.current === epoch && identityRef.current === userId && mountedRef.current && editRef.current !== edit) {
        clearTimeout(timerRef.current)
        timerRef.current = setTimeout(() => persist(preferencesRef.current, editRef.current, epoch), 300)
      }
    }
  }

  const updatePreference = (key, value) => {
    const next = normalizePreferences({ ...preferencesRef.current, [key]: value })
    preferencesRef.current = next
    if (userId) dirtyRef.current = true
    setPreferences(next)
    if (!userId) {
      setStatus(writeGuestPreferences(next) ? 'synced' : 'unsynced')
    } else {
      if (LOCAL_ONLY_PREFERENCE_KEYS.includes(key)) {
        writeAccountPreferenceCache(userId, next, confirmedRef.current?.version)
      }
      const edit = ++editRef.current
      clearTimeout(timerRef.current)
      setStatus(confirmedRef.current ? 'saving' : 'loading')
      timerRef.current = setTimeout(() => persist(next, edit, epochRef.current), 300)
    }
  }

  const retry = () => {
    if (!userId) { setStatus(writeGuestPreferences(preferencesRef.current) ? 'synced' : 'unsynced'); return }
    if (confirmedRef.current) persist(preferencesRef.current, ++editRef.current, epochRef.current)
    else {
      const initiatingUserId = userId
      const epoch = epochRef.current
      const editAtRequest = editRef.current
      const isCurrent = () => mountedRef.current
        && identityRef.current === initiatingUserId
        && epochRef.current === epoch
        && isStoredIdentityCurrent(initiatingUserId)
      setStatus('loading')
      getPreferences().then((record) => {
        if (!isCurrent()) return
        const normalized = mergeLocalPreferences(normalizePreferences(record), preferencesRef.current)
        confirmedRef.current = record
        setConfirmedPreferences(normalized)
        writeAccountPreferenceCache(userId, normalized, record.version)
        if (!dirtyRef.current && editRef.current === editAtRequest) {
          preferencesRef.current = normalized
          setPreferences(normalized)
          dirtyRef.current = false
          setStatus('synced')
        } else {
          timerRef.current = setTimeout(() => persist(preferencesRef.current, editRef.current, epoch), 300)
        }
      }).catch(() => { if (isCurrent()) setStatus('unsynced') })
    }
  }

  const translate = (key, fallback) => translateUi(preferences.language, key, fallback)

  return (
    <PreferenceContext.Provider value={{ preferences, updatePreference, status, confirmedPreferences, retry, translate, reducedMotion: systemReduced || preferences.reduceMotion === 'reduce' }}>
      {children}
    </PreferenceContext.Provider>
  )
}

export function usePreferences() {
  const context = useContext(PreferenceContext)
  if (!context) throw new Error('usePreferences must be used inside PreferenceProvider')
  return context
}

export function useOptionalPreferences() {
  return useContext(PreferenceContext)
}

export function useEffectiveReducedMotion() {
  const context = useContext(PreferenceContext)
  const systemReduced = useReducedMotion()
  return context ? context.reducedMotion : Boolean(systemReduced)
}
