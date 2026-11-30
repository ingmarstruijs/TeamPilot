import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import SavedTrainingsPanel from '@/components/training/SavedTrainingsPanel.vue'
import { EXERCISES } from '@/data/exercises'
import { getExerciseTitle } from '@/utils/exerciseText'

const recipe = {
  id: 'st-1',
  name: 'Dinsdag passing',
  trainingType: 'passing',
  durationMin: 70,
  cycleTheme: 'passing',
  exerciseCount: 2,
  blocks: [
    { exerciseId: EXERCISES[2].id, durationMin: 16, pinned: true },
    { exerciseId: 'gone-exercise', durationMin: 8 },
  ],
}

function mountPanel(props = {}) {
  return mount(SavedTrainingsPanel, {
    props: {
      recipes: [recipe],
      customExercises: [],
      pinnedCount: 1,
      ...props,
    },
  })
}

describe('SavedTrainingsPanel', () => {
  it('lists exercises and copies one into the session', async () => {
    const wrapper = mountPanel()
    expect(wrapper.text()).toContain('1 vastgezet in je sessie blijft staan')
    expect(wrapper.text()).not.toContain(getExerciseTitle(EXERCISES[2]))

    await wrapper.get('button.saved-toggle').trigger('click')
    expect(wrapper.text()).toContain(getExerciseTitle(EXERCISES[2]))
    expect(wrapper.text()).toContain('16 min')
    expect(wrapper.text()).toContain('Oefening niet beschikbaar')
    expect(wrapper.findAll('button.saved-copy')).toHaveLength(1)

    await wrapper.get('button.saved-copy').trigger('click')
    expect(wrapper.emitted('copy-exercise')[0][0]).toMatchObject({
      durationMin: 16,
    })
    expect(wrapper.emitted('copy-exercise')[0][0].exercise.id).toBe(EXERCISES[2].id)
  })

  it('tells Gebruik and Bewerken to leave pinned session exercises in place', () => {
    const wrapper = mountPanel()
    const title = 'Zet de oefeningen in de sessie. 1 vastgezet blijft staan'
    expect(wrapper.get('button.btn-filled').attributes('title')).toBe(title)
    expect(wrapper.get('button.btn-tonal').attributes('title')).toBe(title)
  })
})
