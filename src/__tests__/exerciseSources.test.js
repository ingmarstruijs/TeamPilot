import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseDiagram from '../components/training/ExerciseDiagram.vue'
import ExerciseLibraryFilters from '../components/training/ExerciseLibraryFilters.vue'
import { EXERCISES, EXERCISE_SOURCES } from '../data/exercises'
import { composeExerciseCatalog, defineExerciseSource } from '../data/sources/defineExerciseSource.js'
import { categoryForDoordebenen } from '../data/sources/doordebenen.js'
import { mergeDoordebenenPages } from '../../scripts/import-doordebenen.mjs'
import { browseExercisesWithFilters, generateTraining } from '../utils/trainingEngine'
import { getRinusSvgUrl, getRinusUrl, getSourceUrl } from '../utils/exerciseText'

const baseExercise = {
  title: 'Testdrill',
  category: 'techniek',
  durationMin: 10,
  ageGroups: ['O11'],
  minPlayers: 4,
  maxPlayers: 12,
  description: 'Korte beschrijving.',
  setup: 'Vak van 10 bij 10.',
}

describe('exercise sources', () => {
  it('registers KNVB Rinus and Doordebenen', () => {
    expect(EXERCISE_SOURCES.map(source => source.id)).toEqual(['knvb-rinus', 'doordebenen'])
    expect(EXERCISES.some(ex => ex.sourceId === 'voorbeeldbron')).toBe(false)
    expect(EXERCISES.filter(ex => ex.sourceId === 'knvb-rinus').length).toBeGreaterThan(0)
  })

  it('builds a session from KNVB Rinus only', () => {
    const session = generateTraining({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 10,
      trainingType: 'gemengd',
      durationMin: 60,
      presentPlayers: Array.from({ length: 10 }, () => ({ position: 'MID' })),
    })
    expect(session.blocks.length).toBeGreaterThan(0)
    expect(session.blocks.every(block => block.exercise.sourceId === 'knvb-rinus')).toBe(true)
  })

  it('indexes Doordebenen for O11–O13 with a link back to the source', () => {
    const pack = EXERCISES.filter(ex => ex.sourceId === 'doordebenen')
    expect(pack).toHaveLength(47)
    expect(pack.every(ex => ex.includeInEngine === false)).toBe(true)
    expect(pack.every(ex => ex.ageGroups.every(age => ['O11', 'O12', 'O13'].includes(age)))).toBe(true)
    expect(pack.every(ex => ex.externalUrl.startsWith('https://www.doordebenen.nl/'))).toBe(true)

    const tic = pack.find(ex => ex.id === 'doordebenen-tic-tac-toe')
    expect(tic.ageGroups).toEqual(['O12'])
    expect(tic.category).toBe('partijvorm')
    expect(tic.diagramUrl).toBe('https://www.doordebenen.nl/wp-content/uploads/2023/11/Tic-Tac-Toe.png')
    expect(getRinusSvgUrl(tic)).toBe(tic.diagramUrl)
    expect(getRinusUrl(tic)).toBeNull()
    expect(getSourceUrl(tic)).toBe('https://www.doordebenen.nl/wp-content/uploads/2023/11/Tic-Tac-Toe.pdf')
    expect(pack.every(ex => ex.diagramUrl?.startsWith('https://www.doordebenen.nl/wp-content/uploads/'))).toBe(true)

    const diagram = mount(ExerciseDiagram, { props: { exercise: tic, zoomable: false } })
    expect(diagram.get('img').attributes('src')).toBe(tic.diagramUrl)
    expect(diagram.text()).toContain('Schema (Doordebenen)')

    const o8 = browseExercisesWithFilters({
      ageGroup: 'O8',
      knvbLevel: 3,
      suitableOnly: false,
      sourceId: 'doordebenen',
    })
    expect(o8).toEqual([])

    const o12 = browseExercisesWithFilters({
      ageGroup: 'O12',
      knvbLevel: 3,
      suitableOnly: false,
      sourceId: 'doordebenen',
    })
    expect(o12.some(ex => ex.id === 'doordebenen-tic-tac-toe')).toBe(true)
    expect(o12.some(ex => ex.id === 'doordebenen-dribbelen-door-y-en-schieten')).toBe(false)
  })

  it('merges the same Doordebenen title across ages and ignores a mismatched PDF', () => {
    expect(categoryForDoordebenen(['Warming up', 'Positiespel'], 'Rondo met extra aanspeelpunt')).toBe('tactiek')
    const rows = mergeDoordebenenPages([
      {
        ageGroup: 'O11',
        url: 'https://www.doordebenen.nl/voetbaloefeningen/jo11/',
        drills: [{ section: 'Passen', title: 'Treintje' }],
        pdfs: [{ url: 'https://www.doordebenen.nl/wp-content/uploads/treintje.pdf', label: 'Treintje' }],
      },
      {
        ageGroup: 'O12',
        url: 'https://www.doordebenen.nl/voetbaloefeningen/jo12/',
        drills: [
          { section: 'Passen', title: 'Treintje' },
          { section: 'Spelletjes', title: 'Partijen omgekeerde doelen' },
        ],
        pdfs: [
          { url: 'https://www.doordebenen.nl/wp-content/uploads/other.pdf', label: 'Iets anders' },
          { url: 'https://www.doordebenen.nl/wp-content/uploads/wrong.pdf', label: 'Niet deze' },
        ],
      },
    ])
    const treintje = rows.find(row => row.slug === 'treintje')
    expect(treintje.ageGroups).toEqual(['O11', 'O12'])
    expect(treintje.externalUrl).toBe('https://www.doordebenen.nl/wp-content/uploads/treintje.pdf')
    const reversed = rows.find(row => row.slug === 'partijen-omgekeerde-doelen')
    expect(reversed.externalUrl).toBe('https://www.doordebenen.nl/voetbaloefeningen/jo12/')
  })

  it('filters custom drills separately from built-in packs', () => {
    const custom = {
      id: 'custom-1',
      custom: true,
      title: 'Eigen rondo',
      category: 'techniek',
      durationMin: 8,
      minPlayers: 4,
      maxPlayers: 10,
      description: 'Eigen',
      setup: 'Cirkel',
      source: 'Eigen oefening',
    }
    const onlyCustom = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      suitableOnly: false,
      sourceId: 'custom',
      customExercises: [custom],
    })
    expect(onlyCustom).toEqual([custom])

    const onlyRinus = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      suitableOnly: false,
      sourceId: 'knvb-rinus',
      customExercises: [custom],
    })
    expect(onlyRinus.some(ex => ex.id === 'custom-1')).toBe(false)
    expect(onlyRinus.every(ex => ex.sourceId === 'knvb-rinus')).toBe(true)
  })

  it('requires a source prefix and rejects reserved ids', () => {
    expect(() => defineExerciseSource({
      id: 'club',
      label: 'Club',
      attribution: 'Club',
      exercises: [{ ...baseExercise, id: 'rondo' }],
    })).toThrow(/club-/)

    expect(() => defineExerciseSource({
      id: 'custom',
      label: 'Club',
      attribution: 'Club',
      exercises: [{ ...baseExercise, id: 'custom-rondo' }],
    })).toThrow(/reserved/)
  })

  it('rejects duplicate ids across packs', () => {
    const first = defineExerciseSource({
      id: 'club-a',
      label: 'A',
      attribution: 'A',
      exercises: [{ ...baseExercise, id: 'club-a-rondo' }],
    })
    const second = defineExerciseSource({
      id: 'club-b',
      label: 'B',
      attribution: 'B',
      requireIdPrefix: false,
      exercises: [{ ...baseExercise, id: 'club-a-rondo' }],
    })
    expect(() => composeExerciseCatalog([first, second])).toThrow(/Duplicate exercise id/)
  })

  it('labels a non-Rinus diagram with that source', () => {
    const sample = {
      id: 'club-site-schema',
      sourceId: 'club-site',
      source: 'Club',
      title: 'Rondo',
      customSvg: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg"/%3E',
    }
    const wrapper = mount(ExerciseDiagram, { props: { exercise: sample, zoomable: false } })
    expect(wrapper.text()).toContain('Schema (Club)')
    expect(wrapper.text()).not.toContain('KNVB Rinus')
  })

  it('does not attach a Rinus page to another source', () => {
    const linked = defineExerciseSource({
      id: 'club-site',
      label: 'Club',
      attribution: 'Club',
      homepage: 'https://example.com/drills',
      exercises: [{ ...baseExercise, id: 'club-site-rondo' }],
    })
    expect(getSourceUrl(linked.exercises[0])).toBe('https://example.com/drills')
    expect(getRinusUrl(linked.exercises[0])).toBeNull()
  })
})

describe('ExerciseLibraryFilters source', () => {
  it('lists registered sources and emits the selection', async () => {
    const wrapper = mount(ExerciseLibraryFilters, {
      props: {
        query: '',
        category: '',
        activity: '',
        source: '',
        suitableOnly: true,
        minFootballReality: 0,
        resultCount: 2,
      },
    })

    const sourceSelect = wrapper.get('[aria-label="Bron"]')
    const labels = sourceSelect.findAll('option').map(option => option.text())
    expect(labels).toContain('Alle bronnen')
    expect(labels).toContain('KNVB Rinus')
    expect(labels).toContain('Doordebenen')
    expect(labels).not.toContain('Voorbeeldbron')
    expect(labels).toContain('Eigen oefening')

    await sourceSelect.setValue('doordebenen')
    expect(wrapper.emitted('update:source')?.[0]).toEqual(['doordebenen'])
  })
})
