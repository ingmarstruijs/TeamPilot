import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ExerciseDiagram from '../components/training/ExerciseDiagram.vue'
import ExerciseLibraryFilters from '../components/training/ExerciseLibraryFilters.vue'
import { EXERCISES, EXERCISE_SOURCES } from '../data/exercises'
import { composeExerciseCatalog, defineExerciseSource } from '../data/sources/defineExerciseSource.js'
import { browseExercisesWithFilters, generateTraining } from '../utils/trainingEngine'
import { getRinusUrl, getSourceUrl } from '../utils/exerciseText'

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
  it('registers KNVB Rinus and the reference pack', () => {
    expect(EXERCISE_SOURCES.map(source => source.id)).toEqual(['knvb-rinus', 'voorbeeldbron'])
    const sample = EXERCISES.filter(ex => ex.sourceId === 'voorbeeldbron')
    expect(sample.map(ex => ex.id)).toEqual([
      'voorbeeldbron-poortjesloop',
      'voorbeeldbron-driehoek-wissel',
    ])
    expect(sample.every(ex => ex.source === 'Voorbeeldbron' && ex.includeInEngine === false)).toBe(true)
    expect(EXERCISES.filter(ex => ex.sourceId === 'knvb-rinus').every(ex => ex.includeInEngine === true)).toBe(true)
  })

  it('keeps the reference pack in the library and out of auto-generate', () => {
    const listed = browseExercisesWithFilters({
      ageGroup: 'O11',
      knvbLevel: 3,
      suitableOnly: false,
      sourceId: 'voorbeeldbron',
    })
    expect(listed.map(ex => ex.id)).toEqual([
      'voorbeeldbron-driehoek-wissel',
      'voorbeeldbron-poortjesloop',
    ])

    const session = generateTraining({
      ageGroup: 'O11',
      knvbLevel: 3,
      playerCount: 10,
      trainingType: 'gemengd',
      durationMin: 60,
      presentPlayers: Array.from({ length: 10 }, () => ({ position: 'MID' })),
    })
    expect(session.blocks.every(block => block.exercise.sourceId !== 'voorbeeldbron')).toBe(true)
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
    const sample = EXERCISES.find(ex => ex.id === 'voorbeeldbron-poortjesloop')
    const wrapper = mount(ExerciseDiagram, { props: { exercise: sample, zoomable: false } })
    expect(wrapper.text()).toContain('Schema (Voorbeeldbron)')
    expect(wrapper.text()).not.toContain('KNVB Rinus')
  })

  it('does not attach a Rinus page to another source', () => {
    const sample = EXERCISES.find(ex => ex.id === 'voorbeeldbron-poortjesloop')
    expect(getRinusUrl(sample)).toBeNull()
    expect(getSourceUrl(sample)).toBeNull()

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
    expect(labels).toContain('Voorbeeldbron')
    expect(labels).toContain('Eigen oefening')

    await sourceSelect.setValue('voorbeeldbron')
    expect(wrapper.emitted('update:source')?.[0]).toEqual(['voorbeeldbron'])
  })
})
