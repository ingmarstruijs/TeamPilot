/**
 * Doordebenen JO11–JO13 catalog.
 * Offline index plus a link to the original drill. See scripts/import-doordebenen.mjs.
 */
import { defineExerciseSource } from './defineExerciseSource.js'
import { DOORDEBENEN_INDEX } from './doordebenen.generated.js'
import { DOORDEBENEN_SETUP, DOORDEBENEN_SUMMARIES } from './doordebenenSummaries.js'

const TRAINING_TYPES = {
  'warming-up': ['gemengd', 'techniek', 'tactiek', 'conditie', 'partij'],
  techniek: ['techniek', 'passing', 'gemengd'],
  tactiek: ['tactiek', 'gemengd', 'partij'],
  partijvorm: ['partij', 'gemengd', 'tactiek'],
  conditie: ['conditie', 'gemengd'],
}

const CYCLE_THEMES = {
  'warming-up': ['techniek'],
  techniek: ['techniek', 'passing'],
  tactiek: ['tactiek'],
  partijvorm: ['partij', 'tactiek'],
  conditie: ['conditie'],
}

const DURATION = {
  'warming-up': 8,
  techniek: 12,
  tactiek: 12,
  partijvorm: 15,
  conditie: 8,
}

export function categoryForDoordebenen(sections, title) {
  const mapped = sections.map(section => {
    const key = String(section || '').toLowerCase()
    if (key === 'positiespel') return /partij/i.test(title) ? 'partijvorm' : 'tactiek'
    if (key === 'warming up') return 'warming-up'
    if (key === 'snelheid' || key === 'conditie') return 'conditie'
    if (key === 'spelletjes') return 'partijvorm'
    return 'techniek'
  })
  const unique = [...new Set(mapped)]
  if (unique.length === 1) return unique[0]
  return unique.find(category => category !== 'warming-up') ?? 'warming-up'
}

function playerBounds(title) {
  const text = title.toLowerCase()
  if (text.includes('1 tegen 1')) return { minPlayers: 4, maxPlayers: 12 }
  if (text.includes('2 tegen 2') || text.includes('2 spelers')) return { minPlayers: 6, maxPlayers: 14 }
  if (text.includes('rondo')) return { minPlayers: 6, maxPlayers: 12 }
  if (text.includes('treintje') || text.includes('kaatsen')) return { minPlayers: 8, maxPlayers: 16 }
  return { minPlayers: 6, maxPlayers: 16 }
}

function activitiesFor(title, sections) {
  const blob = `${title} ${sections.join(' ')}`.toLowerCase()
  const labels = []
  if (/dribbel/.test(blob)) labels.push('Dribbelen')
  if (/pass|kaats|rondo/.test(blob)) labels.push('Passen')
  if (/schiet|afrond|trap/.test(blob)) labels.push('Schieten')
  if (/partij|duel|1 tegen 1|vossen|kat en muis/.test(blob)) labels.push('Duel om de bal')
  return labels
}

export function buildDoordebenenExercises(index = DOORDEBENEN_INDEX) {
  return index.map(row => {
    const summary = DOORDEBENEN_SUMMARIES[row.slug]
    if (!summary) {
      throw new Error(`Doordebenen drill "${row.slug}" has no TeamPilot summary.`)
    }
    const category = categoryForDoordebenen(row.sections, row.title)
    return {
      id: `doordebenen-${row.slug}`,
      title: row.title,
      category,
      durationMin: DURATION[category] ?? 10,
      ageGroups: row.ageGroups,
      ...playerBounds(row.title),
      minKnvbLevel: 1,
      maxKnvbLevel: 7,
      focusPositions: ['DEF', 'MID', 'ATT'],
      intensity: category === 'warming-up' ? 'low' : category === 'conditie' ? 'high' : 'medium',
      trainingTypes: TRAINING_TYPES[category] ?? ['gemengd'],
      description: summary,
      setup: DOORDEBENEN_SETUP,
      activities: activitiesFor(row.title, row.sections),
      cycleThemes: CYCLE_THEMES[category] ?? ['techniek'],
      diagramUrl: row.diagramUrl,
      externalUrl: row.externalUrl,
      featured: false,
    }
  })
}

export const doordebenenSource = defineExerciseSource({
  id: 'doordebenen',
  label: 'Doordebenen',
  attribution: 'Doordebenen',
  homepage: 'https://www.doordebenen.nl/voetbaloefeningen/',
  includeInEngine: false,
  exercises: buildDoordebenenExercises(),
})
