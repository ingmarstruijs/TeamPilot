import { CUSTOM_EXERCISE_SOURCE_ID, EXERCISES, RINUS_SOURCE_ID } from '@/data/exercises'
import { exerciseActivityLabels } from '@/data/sources/defineExerciseSource.js'
import { normalizeAgeGroup } from '@/data/formations'
import { getExerciseTitle, getFootballReality } from '@/utils/exerciseText'
import {
  CYCLE_THEMES,
  getCycleTheme,
  getCycleThemeLabel,
  trainingTypeForCycleTheme,
} from '@/utils/trainingThemes'

export {
  CYCLE_THEMES,
  getCycleTheme,
  getCycleThemeLabel,
  trainingTypeForCycleTheme,
}

export function analyzePlayerBalance(players) {
  const counts = { GK: 0, DEF: 0, WB: 0, MID: 0, ATT: 0 }
  for (const p of players) {
    if (counts[p.position] !== undefined) counts[p.position]++
  }
  const defenders = counts.DEF + counts.GK + counts.WB * 0.5
  const attackers = counts.ATT + counts.WB * 0.5
  const midfielders = counts.MID
  const total = players.length || 1
  return {
    counts,
    defenders,
    attackers,
    midfielders,
    defenderRatio: defenders / total,
    attackerRatio: attackers / total,
    needsAttackFocus: defenders > attackers + 1,
    needsDefenceFocus: attackers > defenders + 1,
  }
}

export function analyzePreferredFeet(players) {
  const counts = { L: 0, R: 0, both: 0, unknown: 0 }
  for (const player of players ?? []) {
    if (player.preferredFoot === 'L') counts.L++
    else if (player.preferredFoot === 'R') counts.R++
    else if (player.preferredFoot === 'both') counts.both++
    else counts.unknown++
  }
  const known = counts.L + counts.R
  return {
    counts,
    leftHeavy: known >= 3 && counts.L >= counts.R + 2,
    rightHeavy: known >= 3 && counts.R >= counts.L + 2,
    mixed: counts.L >= 2 && counts.R >= 2,
  }
}

function matchesTrainingType(ex, trainingType) {
  if (!trainingType) return true
  if (ex.trainingTypes?.includes(trainingType)) return true
  // Passing is a cycle theme + type; few curated rows list it on trainingTypes yet.
  if (trainingType === 'passing') {
    return Boolean(
      ex.cycleThemes?.includes('passing')
      || ex.trainingTypes?.includes('techniek'),
    )
  }
  return false
}

export function filterExercises({
  ageGroup,
  knvbLevel,
  playerCount,
  trainingType,
  category,
  categories,
  engineOnly = false,
}) {
  const normalizedAge = normalizeAgeGroup(ageGroup)
  return EXERCISES.filter(ex => {
    // Training maken / AI retrieval: KNVB Rinus only. Other packs stay in the library.
    if (engineOnly && ex.sourceId !== RINUS_SOURCE_ID) return false
    const ages = (ex.ageGroups ?? []).map(normalizeAgeGroup)
    if (!ages.includes(normalizedAge)) return false
    if (knvbLevel < ex.minKnvbLevel || knvbLevel > ex.maxKnvbLevel) return false
    if (playerCount != null && (playerCount < ex.minPlayers || playerCount > ex.maxPlayers)) return false
    if (!matchesTrainingType(ex, trainingType)) return false
    if (category && ex.category !== category) return false
    if (categories?.length && !categories.includes(ex.category)) return false
    return true
  })
}

const THEME_ACTIVITY_HINTS = {
  techniek: /pas|dribbel|aannem|meeneem|schiet|voorzet|scoren|1 tegen 1/i,
  passing: /pas|vrijloop|positiespel|overnem/i,
  tactiek: /druk|verdedig|opbouw|omschakel|storen|knijp|duel/i,
  conditie: /sprint|fit|conditie|loop|coordinat/i,
  partij: /partij|duel|scoren|omschakel/i,
  gemengd: /pas|druk|duel|positiespel/i,
}

function activityBoost(ex, cycleTheme) {
  const hint = THEME_ACTIVITY_HINTS[cycleTheme]
  if (!hint) return 0
  const haystack = [...(ex.activities ?? []), ...(ex.rinusActivities ?? []), ...(ex.rinusObjectives ?? [])].join(' ')
  return hint.test(haystack) ? 3 : 0
}

export function scoreExercise(ex, ctx, targetMin = 0) {
  let score = 10
  if (ex.featured) score += 6
  if (ex.cycleThemes?.includes(ctx.cycleTheme)) score += 5
  score += activityBoost(ex, ctx.cycleTheme)
  if (ex.focusPositions?.some(p => ctx.focusPositions?.includes(p))) score += 3
  if (ctx.needsAttackFocus && ex.focusPositions?.includes('ATT')) score += 4
  if (ctx.needsDefenceFocus && ex.focusPositions?.includes('DEF')) score += 4
  if (ctx.feet?.mixed && (ex.category === 'partijvorm' || ex.category === 'tactiek')) score += 2
  if (ctx.recentIds?.includes(ex.id)) score -= 8
  if (targetMin >= 14 && ex.durationMin >= 14) score += 5
  if (targetMin >= 10 && ex.durationMin >= targetMin * 0.75) score += 4
  return score
}

function pickBest(pool, ctx, usedIds, targetMin = 0) {
  const available = pool.filter(ex => !usedIds.has(ex.id))
  if (!available.length) return null
  const ranked = [...available].sort((a, b) => scoreExercise(b, ctx, targetMin) - scoreExercise(a, ctx, targetMin))
  return ranked[0]
}

function slotAccepts(slot, category) {
  if (slot.category) return slot.category === category
  return Boolean(slot.categories?.includes(category))
}

function clampGeneratedDuration(minutes) {
  return Math.max(4, Math.min(30, Math.round(minutes)))
}

/**
 * Scale generated blocks to `budget` minutes. Drop middle drills first when
 * they cannot all stay at the 4-minute minimum. Pinned blocks are untouched.
 */
function fitUnpinnedDurations(blocks, budget) {
  const keepScore = (block) => {
    const category = block.exercise?.category
    if (category === 'warming-up' || category === 'afsluiting') return 2
    return 0
  }
  let current = blocks.map(block => ({ ...block }))
  while (true) {
    const flexible = current.map((block, index) => (block.pinned ? -1 : index)).filter(index => index >= 0)
    if (!flexible.length || flexible.length * 4 <= budget) break
    const drop = [...flexible].sort((a, b) => keepScore(current[a]) - keepScore(current[b]) || b - a)[0]
    current = current.filter((_, index) => index !== drop)
  }
  const flexible = current.map((block, index) => (block.pinned ? -1 : index)).filter(index => index >= 0)
  if (!flexible.length || budget < 4) return current
  const sum = flexible.reduce((total, index) => total + current[index].durationMin, 0) || 1
  for (const index of flexible) {
    current[index] = {
      ...current[index],
      durationMin: clampGeneratedDuration((current[index].durationMin * budget) / sum),
    }
  }
  let nextSum = flexible.reduce((total, index) => total + current[index].durationMin, 0)
  let guard = 0
  while (nextSum !== budget && guard < 80) {
    const diff = budget > nextSum ? 1 : -1
    const index = flexible.find(slot => {
      const next = current[slot].durationMin + diff
      return next >= 4 && next <= 30
    })
    if (index == null) break
    current[index] = { ...current[index], durationMin: current[index].durationMin + diff }
    nextSum += diff
    guard++
  }
  return current
}

/** Warming-up + 4 core exercises + afsluiting (6 slots). Shares sum to 1.0. */
const SESSION_TEMPLATES = {
  techniek: [
    { category: 'warming-up', share: 0.10 },
    { category: 'techniek', share: 0.24 },
    { category: 'techniek', share: 0.24 },
    { category: 'partijvorm', share: 0.22 },
    { category: 'conditie', share: 0.10 },
    { category: 'afsluiting', share: 0.10 },
  ],
  passing: [
    { category: 'warming-up', share: 0.10 },
    { category: 'techniek', share: 0.24 },
    { category: 'techniek', share: 0.24 },
    { category: 'partijvorm', share: 0.22 },
    { category: 'tactiek', share: 0.10 },
    { category: 'afsluiting', share: 0.10 },
  ],
  tactiek: [
    { category: 'warming-up', share: 0.10 },
    { category: 'tactiek', share: 0.32 },
    { category: 'tactiek', share: 0.23 },
    { category: 'partijvorm', share: 0.25 },
    { category: 'afsluiting', share: 0.10 },
  ],
  conditie: [
    { category: 'warming-up', share: 0.12 },
    { category: 'conditie', share: 0.32 },
    { category: 'conditie', share: 0.23 },
    { category: 'partijvorm', share: 0.23 },
    { category: 'afsluiting', share: 0.10 },
  ],
  gemengd: [
    { category: 'warming-up', share: 0.10 },
    { categories: ['techniek', 'tactiek', 'conditie'], share: 0.22 },
    { categories: ['techniek', 'tactiek', 'conditie'], share: 0.22 },
    { category: 'partijvorm', share: 0.26 },
    { categories: ['techniek', 'tactiek', 'conditie'], share: 0.10 },
    { category: 'afsluiting', share: 0.10 },
  ],
  partij: [
    { category: 'warming-up', share: 0.12 },
    { category: 'partijvorm', share: 0.35 },
    { category: 'partijvorm', share: 0.23 },
    { category: 'techniek', share: 0.12 },
    { category: 'tactiek', share: 0.08 },
    { category: 'afsluiting', share: 0.10 },
  ],
}

export function computeSessionTiming(blocks, targetDurationMin = 60) {
  const totalMin = blocks.reduce((s, b) => s + b.durationMin, 0)
  return {
    totalMin,
    targetMin: targetDurationMin,
  }
}

function poolForSlot(slot, filters) {
  return filterExercises({
    ...filters,
    category: slot.category,
    categories: slot.categories,
    engineOnly: true,
  })
}

export function generateTraining({
  ageGroup,
  knvbLevel,
  playerCount,
  trainingType = 'gemengd',
  durationMin = 60,
  cycleWeek = 1,
  recentIds = [],
  presentPlayers = [],
  pinnedBlocks = [],
}) {
  const balance = analyzePlayerBalance(presentPlayers)
  const feet = analyzePreferredFeet(presentPlayers)
  const cycleTheme = getCycleTheme(cycleWeek)
  const ctx = {
    cycleTheme,
    recentIds,
    needsAttackFocus: balance.needsAttackFocus,
    needsDefenceFocus: balance.needsDefenceFocus,
    focusPositions: presentPlayers.map(p => p.position),
    feet,
  }

  const template = SESSION_TEMPLATES[trainingType] ?? SESSION_TEMPLATES.gemengd
  const filters = { ageGroup, knvbLevel, playerCount, trainingType }
  const pinned = (pinnedBlocks ?? [])
    .filter(block => block?.exercise)
    .map(block => ({
      exercise: block.exercise,
      durationMin: Math.max(1, Math.min(60, Math.round(Number(block.durationMin) || block.exercise.durationMin || 8))),
      pinned: true,
    }))
  const usedIds = new Set(pinned.map(block => block.exercise.id))

  if (!pinned.length) {
    const blocks = []
    for (const slot of template) {
      const targetMin = Math.round(durationMin * slot.share)
      if (targetMin < 4) continue
      const ex = pickBest(poolForSlot(slot, filters), ctx, usedIds, targetMin)
      if (!ex) continue
      blocks.push({ exercise: ex, durationMin: targetMin, pinned: false })
      usedIds.add(ex.id)
    }
    const timing = computeSessionTiming(blocks, durationMin)
    return { blocks, totalMin: timing.totalMin, balance, cycleTheme, cycleWeek }
  }

  const pinnedMin = pinned.reduce((sum, block) => sum + block.durationMin, 0)
  const remaining = Math.max(0, durationMin - pinnedMin)
  const assigned = template.map(() => null)
  const extra = []
  for (const block of pinned) {
    const index = assigned.findIndex((taken, slotIndex) => !taken && slotAccepts(template[slotIndex], block.exercise.category))
    if (index >= 0) assigned[index] = block
    else extra.push(block)
  }

  if (remaining >= 4) {
    const open = template
      .map((slot, index) => ({ slot, index }))
      .filter(({ index }) => !assigned[index])
    const shareSum = open.reduce((sum, { slot }) => sum + slot.share, 0) || 1
    const fillRank = (slot) => {
      if (slot.category === 'warming-up') return 0
      if (slot.category === 'afsluiting') return 1
      return 2
    }
    let budget = remaining
    for (const { slot, index } of [...open].sort((a, b) => fillRank(a.slot) - fillRank(b.slot))) {
      if (budget < 4) break
      const proportional = Math.round(remaining * (slot.share / shareSum))
      const targetMin = Math.max(4, Math.min(30, proportional, budget))
      const ex = pickBest(poolForSlot(slot, filters), ctx, usedIds, targetMin)
      if (!ex) continue
      assigned[index] = { exercise: ex, durationMin: targetMin, pinned: false }
      usedIds.add(ex.id)
      budget -= targetMin
    }
  }

  const ordered = []
  let extrasPlaced = false
  for (let index = 0; index < template.length; index++) {
    if (template[index].category === 'afsluiting' && !extrasPlaced) {
      ordered.push(...extra)
      extrasPlaced = true
    }
    if (assigned[index]) ordered.push(assigned[index])
  }
  if (!extrasPlaced) ordered.push(...extra)

  const blocks = fitUnpinnedDurations(ordered, remaining)
  const timing = computeSessionTiming(blocks, durationMin)
  return { blocks, totalMin: timing.totalMin, balance, cycleTheme, cycleWeek }
}

export function searchExercises(filters) {
  return filterExercises(filters)
}

function normalizeSearchText(text) {
  return (text ?? '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
}

function exerciseMatchesQuery(ex, query) {
  if (!query) return true
  const haystack = normalizeSearchText(
    [
      getExerciseTitle(ex),
      ex.title,
      ex.description,
      ex.setup,
      ex.source,
      ...(ex.activities ?? []),
      ...(ex.rinusActivities ?? []),
      ...(ex.rinusObjectives ?? []),
    ]
      .filter(Boolean)
      .join(' ')
  )
  return haystack.includes(normalizeSearchText(query))
}

function exerciseMatchesActivity(ex, activity) {
  if (!activity) return true
  const needle = normalizeSearchText(activity)
  return exerciseActivityLabels(ex).some(a => normalizeSearchText(a) === needle)
}

/** Browse built-in + optional custom exercises with filters and text search. */
export function browseExercisesWithFilters({
  ageGroup,
  knvbLevel,
  playerCount,
  trainingType,
  category,
  activity = '',
  sourceId = '',
  query = '',
  suitableOnly = false,
  customExercises = [],
  minFootballReality = 0,
}) {
  const wantCustom = !sourceId || sourceId === CUSTOM_EXERCISE_SOURCE_ID
  const wantBuiltIn = !sourceId || sourceId !== CUSTOM_EXERCISE_SOURCE_ID
  let builtIn
  if (!wantBuiltIn) {
    builtIn = []
  } else if (suitableOnly) {
    builtIn = filterExercises({
      ageGroup,
      knvbLevel,
      playerCount: playerCount || undefined,
      trainingType: trainingType || undefined,
      category: category || undefined,
    })
  } else {
    const normalizedAge = normalizeAgeGroup(ageGroup)
    builtIn = EXERCISES.filter(ex => {
      const ages = (ex.ageGroups ?? []).map(normalizeAgeGroup)
      if (!ages.includes(normalizedAge)) return false
      if (knvbLevel < ex.minKnvbLevel || knvbLevel > ex.maxKnvbLevel) return false
      if (category && ex.category !== category) return false
      return true
    })
  }
  if (sourceId && sourceId !== CUSTOM_EXERCISE_SOURCE_ID) {
    builtIn = builtIn.filter(ex => ex.sourceId === sourceId)
  }

  let custom = wantCustom ? [...customExercises] : []
  if (category) custom = custom.filter(ex => ex.category === category)
  if (suitableOnly && playerCount) {
    custom = custom.filter(ex => playerCount >= ex.minPlayers && playerCount <= ex.maxPlayers)
  }
  if (activity) {
    custom = custom.filter(ex => exerciseMatchesActivity(ex, activity))
  }
  if (query) {
    custom = custom.filter(ex => exerciseMatchesQuery(ex, query))
  }

  const merged = [
    ...custom,
    ...builtIn.filter(ex =>
      exerciseMatchesQuery(ex, query) && exerciseMatchesActivity(ex, activity)
    ),
  ]
  const minReality = Number(minFootballReality) || 0
  const filtered = minReality
    ? merged.filter(ex => (getFootballReality(ex) ?? 0) >= minReality)
    : merged
  return filtered.sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return a.title.localeCompare(b.title, 'nl')
  })
}

/** All exercises for manual browse — age group + level only (no type/player filter). */
export function browseExercises({ ageGroup, knvbLevel }) {
  const normalizedAge = normalizeAgeGroup(ageGroup)
  return EXERCISES.filter(ex => {
    const ages = (ex.ageGroups ?? []).map(normalizeAgeGroup)
    if (!ages.includes(normalizedAge)) return false
    if (knvbLevel < ex.minKnvbLevel || knvbLevel > ex.maxKnvbLevel) return false
    return true
  })
}
