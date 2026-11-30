/**
 * Reference pack: copy this file when adding a source.
 *
 * Not KNVB content. `includeInEngine: false` keeps auto-generate on the
 * existing library until a pack is ready to be suggested automatically.
 * Set it to true to opt the pack into session generation and AI retrieval.
 */
import { defineExerciseSource } from './defineExerciseSource.js'

const ALL_AGE = ['O8', 'O9', 'O10', 'O11', 'O12', 'O13', 'Senior']

const poortjesSvg = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140">
    <rect width="320" height="140" fill="#e8f5e9"/>
    <g fill="none" stroke="#2e7d32" stroke-width="4">
      <path d="M40 100 V40 M70 100 V40 M110 100 V40 M140 100 V40 M180 100 V40 M210 100 V40 M250 100 V40 M280 100 V40"/>
    </g>
    <circle cx="28" cy="108" r="7" fill="#1565c0"/>
    <path d="M28 108 H292" stroke="#1565c0" stroke-width="2" stroke-dasharray="5 4"/>
  </svg>`
)}`

const driehoekSvg = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180">
    <rect width="320" height="180" fill="#e8f5e9"/>
    <polygon points="160,36 56,148 264,148" fill="none" stroke="#2e7d32" stroke-width="3"/>
    <circle cx="160" cy="36" r="8" fill="#1565c0"/>
    <circle cx="56" cy="148" r="8" fill="#1565c0"/>
    <circle cx="264" cy="148" r="8" fill="#1565c0"/>
  </svg>`
)}`

export const voorbeeldbronSource = defineExerciseSource({
  id: 'voorbeeldbron',
  label: 'Voorbeeldbron',
  attribution: 'Voorbeeldbron',
  homepage: null,
  includeInEngine: false,
  exercises: [
    {
      id: 'voorbeeldbron-poortjesloop',
      title: 'Poortjesloop',
      category: 'warming-up',
      durationMin: 8,
      ageGroups: ALL_AGE,
      minKnvbLevel: 1,
      maxKnvbLevel: 7,
      minPlayers: 6,
      maxPlayers: 16,
      focusPositions: ['MID', 'ATT', 'DEF'],
      intensity: 'low',
      trainingTypes: ['techniek', 'gemengd', 'conditie'],
      description: 'Spelers dribbelen door een rij poortjes. Bij elk poortje een andere beweging: binnenkant, buitenkant of een schaar. Laag tempo, veel balcontact.',
      setup: 'Zet zes poortjes van twee meter breed op een rij, met vijf meter ertussen.',
      rules: [
        'Dribbel door elk poortje.',
        'Wissel de beweging bij elk volgend poortje.',
        'Geen verdediger in deze vorm.',
      ],
      activities: ['Dribbelen'],
      cycleThemes: ['techniek'],
      customSvg: poortjesSvg,
      diagram: {},
    },
    {
      id: 'voorbeeldbron-driehoek-wissel',
      title: 'Driehoek met wissel',
      category: 'techniek',
      durationMin: 12,
      ageGroups: ALL_AGE,
      minKnvbLevel: 1,
      maxKnvbLevel: 7,
      minPlayers: 6,
      maxPlayers: 12,
      focusPositions: ['MID', 'DEF', 'ATT'],
      intensity: 'medium',
      trainingTypes: ['techniek', 'passing', 'gemengd'],
      description: 'Drie posities passen in een driehoek. Na de pass volg je de bal en neem je de volgende positie over.',
      setup: 'Drie pionnen, acht meter uit elkaar. Twee spelers per pion.',
      rules: [
        'Maximaal twee aanrakingen.',
        'Volg je pass.',
        'De wachtende speler vraagt de bal.',
      ],
      activities: ['Passen'],
      cycleThemes: ['techniek', 'passing'],
      customSvg: driehoekSvg,
      diagram: {},
    },
  ],
})
