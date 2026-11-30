import { describe, it, expect } from 'vitest'
import {
  analyzePlayerBalance,
  analyzePreferredFeet,
  generateTraining,
  getCycleTheme,
  browseExercises,
  browseExercisesWithFilters,
  computeSessionTiming,
  scoreExercise,
} from '../utils/trainingEngine'
import { EXERCISES } from '../data/exercises'

describe('trainingEngine', () => {
  it('detects when team has more defenders than attackers', () => {
    const balance = analyzePlayerBalance([
      { position: 'DEF' }, { position: 'DEF' }, { position: 'DEF' }, { position: 'ATT' },
    ])
    expect(balance.needsAttackFocus).toBe(true)
  })

  it('detects a left-footed heavy group', () => {
    const feet = analyzePreferredFeet([
      { preferredFoot: 'L' }, { preferredFoot: 'L' }, { preferredFoot: 'L' }, { preferredFoot: 'R' },
    ])
    expect(feet.leftHeavy).toBe(true)
    expect(feet.counts.L).toBe(3)
  })

  it('generates warming-up + 4 core + afsluiting for 60 min', () => {
    const players = Array.from({ length: 10 }, () => ({ position: 'MID' }))
    const result = generateTraining({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 10,
      trainingType: 'gemengd',
      durationMin: 60,
      presentPlayers: players,
    })
    expect(result.blocks.length).toBe(6)
    expect(result.blocks[0].exercise.category).toBe('warming-up')
    expect(result.blocks[result.blocks.length - 1].exercise.category).toBe('afsluiting')
    const core = result.blocks.slice(1, -1)
    expect(core).toHaveLength(4)
    expect(core.every(b => !['warming-up', 'afsluiting'].includes(b.exercise.category))).toBe(true)
    expect(result.totalMin).toBeGreaterThanOrEqual(55)
    expect(result.totalMin).toBeLessThanOrEqual(65)
  })

  it('computes session timing as sum of block durations', () => {
    const timing = computeSessionTiming([
      { durationMin: 10 },
      { durationMin: 18 },
      { durationMin: 20 },
      { durationMin: 8 },
    ], 60)
    expect(timing.totalMin).toBe(56)
    expect(timing.targetMin).toBe(60)
  })

  it('prefers exercises matching cycle theme', () => {
    const theme = getCycleTheme(1)
    expect(theme).toBe('techniek')
    const themed = EXERCISES.filter(e => e.cycleThemes?.includes('techniek'))
    expect(themed.length).toBeGreaterThan(0)
  })

  it('keeps pinned exercises and fills the remaining minutes from Rinus', () => {
    const players = Array.from({ length: 10 }, () => ({ position: 'MID' }))
    const pinned = EXERCISES.find(ex =>
      ex.sourceId === 'knvb-rinus'
      && ex.category === 'techniek'
      && ex.ageGroups.includes('O11')
      && ex.minPlayers <= 10
      && ex.maxPlayers >= 10
    )
    const door = EXERCISES.find(ex =>
      ex.sourceId === 'doordebenen'
      && ex.ageGroups.includes('O11')
      && ex.minPlayers <= 10
      && ex.maxPlayers >= 10
    )
    const result = generateTraining({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 10,
      trainingType: 'gemengd',
      durationMin: 60,
      presentPlayers: players,
      pinnedBlocks: [
        { exercise: pinned, durationMin: 12 },
        { exercise: door, durationMin: 8 },
      ],
    })
    const kept = Object.fromEntries(result.blocks.filter(block => block.pinned).map(block => [block.exercise.id, block.durationMin]))
    expect(kept[pinned.id]).toBe(12)
    expect(kept[door.id]).toBe(8)
    expect(result.blocks.some(block => !block.pinned && block.exercise.sourceId === 'knvb-rinus')).toBe(true)
    expect(result.blocks.filter(block => !block.pinned).every(block => block.exercise.sourceId === 'knvb-rinus')).toBe(true)
    expect(result.blocks[0].exercise.category).toBe('warming-up')
    expect(result.blocks.at(-1).exercise.category).toBe('afsluiting')
    expect(result.totalMin).toBeGreaterThanOrEqual(55)
    expect(result.totalMin).toBeLessThanOrEqual(65)
  })

  it('leaves suitable-only off unless the caller asks for it', () => {
    const wide = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 4,
      suitableOnly: false,
    })
    const byDefault = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 4,
    })
    const tight = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 4,
      suitableOnly: true,
    })
    expect(byDefault.length).toBe(wide.length)
    expect(wide.length).toBeGreaterThan(tight.length)
  })

  it('generates a session for trainingType passing', () => {
    const players = Array.from({ length: 10 }, () => ({ position: 'MID' }))
    const result = generateTraining({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 10,
      trainingType: 'passing',
      durationMin: 60,
      cycleWeek: 2,
      presentPlayers: players,
    })
    expect(result.cycleTheme).toBe('passing')
    expect(result.blocks.length).toBeGreaterThanOrEqual(4)
    expect(result.blocks[0].exercise.category).toBe('warming-up')
    expect(result.blocks.at(-1).exercise.category).toBe('afsluiting')
  })

  it('browseExercisesWithFilters supports text search', () => {
    const results = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      query: 'partij',
      suitableOnly: false,
    })
    expect(results.length).toBeGreaterThan(0)
    expect(results.some(e => e.title.toLowerCase().includes('partij') || e.category === 'partijvorm')).toBe(true)
  })

  it('browseExercisesWithFilters finds exercises by Rinus display title', () => {
    const results = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      query: 'Passen en lopen',
      suitableOnly: false,
    })
    expect(results.some(ex => ex.id === 'wu-loopscholing')).toBe(true)
  })

  it('browseExercisesWithFilters can require a minimum football-reality rating', () => {
    const all = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      suitableOnly: false,
    })
    const high = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      suitableOnly: false,
      minFootballReality: 5,
    })
    expect(high.length).toBeLessThan(all.length)
    expect(high.length).toBeGreaterThan(0)
  })

  it('browseExercises returns all exercises for age group without type filter', () => {
    const all = browseExercises({ ageGroup: 'O11', knvbLevel: 3 })
    const filtered = EXERCISES.filter(ex =>
      ex.ageGroups.includes('O11') && 3 >= ex.minKnvbLevel && 3 <= ex.maxKnvbLevel
    )
    expect(all.length).toBe(filtered.length)
    expect(all.length).toBeGreaterThan(10)
  })

  it('includes imported Rinus drills for O12 (not only curated)', () => {
    const o12 = browseExercises({ ageGroup: 'O12', knvbLevel: 3 })
    expect(o12.length).toBeGreaterThan(60)
    expect(o12.some(ex => String(ex.id).startsWith('rinus-'))).toBe(true)
  })

  it('prefers featured curated drills in scoreExercise', () => {
    const featured = EXERCISES.find(ex => ex.featured)
    const imported = EXERCISES.find(ex => String(ex.id).startsWith('rinus-') && !ex.featured)
    expect(featured).toBeTruthy()
    expect(imported).toBeTruthy()
    const ctx = { cycleTheme: 'techniek', recentIds: [], focusPositions: ['MID'] }
    expect(scoreExercise(featured, ctx, 10)).toBeGreaterThan(scoreExercise(imported, ctx, 10))
  })

  it('browseExercisesWithFilters can filter by Rinus activity when present', () => {
    const withActivity = EXERCISES.find(ex => ex.rinusActivities?.length)
    if (!withActivity) return
    const activity = withActivity.rinusActivities[0]
    const results = browseExercisesWithFilters({
      ageGroup: withActivity.ageGroups[0],
      knvbLevel: 3,
      suitableOnly: false,
      activity,
    })
    expect(results.length).toBeGreaterThan(0)
    expect(results.every(ex =>
      (ex.rinusActivities ?? []).includes(activity) || (ex.activities ?? []).includes(activity)
    )).toBe(true)
  })

  it('matches legacy JO age tags on exercises when team uses O*', () => {
    const joTagged = EXERCISES.find(ex => ex.ageGroups?.includes('JO12') || ex.ageGroups?.includes('O12'))
    expect(joTagged).toBeTruthy()
    const viaLegacyTeam = browseExercises({ ageGroup: 'JO12', knvbLevel: 3 })
    const viaCurrent = browseExercises({ ageGroup: 'O12', knvbLevel: 3 })
    expect(viaLegacyTeam.length).toBe(viaCurrent.length)
    expect(viaCurrent.length).toBeGreaterThan(40)
  })
})
