import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createTestingPinia } from '@pinia/testing'
import { EXERCISES } from '@/data/exercises'
import { getExerciseTitle } from '@/utils/exerciseText'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({ query: { saved: '1' } })),
  useRouter: vi.fn(() => ({ push: vi.fn() })),
}))
vi.mock('@/composables/useSnackbar', () => ({ showSnackbar: vi.fn() }))
vi.mock('@/ai/canRunLocalLlm', () => ({ canRunLocalLlm: vi.fn(async () => false) }))

import Training from '@/views/Training.vue'
import { showSnackbar } from '@/composables/useSnackbar'

const teamId = 't1'
const players = [
  { id: 'p1', name: 'Jan', number: 1, position: 'GK' },
  { id: 'p2', name: 'Piet', number: 2, position: 'DEF' },
]
const kept = EXERCISES[0]
const flexible = EXERCISES[1]
const copied = EXERCISES[2]
const added = EXERCISES[3]

const recipe = {
  id: 'st-passing',
  name: 'Dinsdag passing',
  trainingType: 'passing',
  durationMin: 75,
  cycleTheme: null,
  exerciseCount: 3,
  blocks: [
    { exerciseId: kept.id, durationMin: 8, pinned: true },
    { exerciseId: copied.id, durationMin: 18 },
    { exerciseId: added.id, durationMin: 12 },
  ],
}

function mountTraining() {
  return mount(Training, {
    global: {
      plugins: [
        createTestingPinia({
          createSpy: vi.fn,
          stubActions: false,
          initialState: {
            team: {
              teams: [{
                id: teamId,
                name: 'Test Team',
                ageGroup: 'O12',
                knvbClass: '5e',
                shirt: { style: 'solid', primary: '#1a6b3c', secondary: '#ffffff' },
                players,
              }],
              activeTeamId: teamId,
              activeLineupId: null,
              lineups: [],
              trainingState: {
                [teamId]: {
                  cycleWeek: 1,
                  cycleIsoWeek: null,
                  recentExerciseIds: [],
                  draftSession: {
                    trainingType: 'techniek',
                    durationMin: 60,
                    playerCount: 2,
                    presentPlayerIds: players.map(player => player.id),
                    blocks: [
                      { exerciseId: kept.id, durationMin: 11, pinned: true },
                      { exerciseId: flexible.id, durationMin: 14 },
                    ],
                  },
                },
              },
              customExercises: {},
              savedTrainings: { [teamId]: [recipe] },
            },
          },
        }),
      ],
      stubs: {
        RouterLink: true,
        ExerciseDetailDialog: true,
        CustomExerciseDialog: true,
        SaveTrainingDialog: true,
        PickSavedTrainingDialog: true,
        FootballRealityRating: true,
        AiModelSettings: true,
        AiBriefingBanner: true,
      },
    },
  })
}

function sessionTitles(wrapper) {
  return wrapper.findAll('.session-title-text').map(node => node.text())
}

describe('saved training into session', () => {
  beforeEach(() => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    showSnackbar.mockClear()
  })

  it('shows the exercises, copies one as pinned, then keeps pinned exercises when the training is used', async () => {
    const wrapper = mountTraining()
    await flushPromises()

    expect(wrapper.text()).toContain('Dinsdag passing')
    await wrapper.get('button.saved-toggle').trigger('click')
    expect(wrapper.text()).toContain(getExerciseTitle(copied))
    expect(wrapper.text()).toContain('18 min')

    await wrapper.get(`button[aria-label="Kopieer ${getExerciseTitle(copied)} naar sessie"]`).trigger('click')
    await flushPromises()

    expect(showSnackbar).toHaveBeenCalledWith(
      `"${getExerciseTitle(copied)}" naar sessie gekopieerd en vastgezet`,
    )
    expect(sessionTitles(wrapper)).toEqual([
      getExerciseTitle(kept),
      getExerciseTitle(flexible),
      getExerciseTitle(copied),
    ])
    expect(wrapper.findAll('.session-pin')).toHaveLength(2)
    expect(wrapper.findAll('.duration-input')[2].element.value).toBe('18')

    await wrapper.get('.training-tab:nth-child(2)').trigger('click')
    await wrapper.get('.saved-panel .btn-filled').trigger('click')
    await flushPromises()

    expect(sessionTitles(wrapper)).toEqual([
      getExerciseTitle(kept),
      getExerciseTitle(added),
      getExerciseTitle(copied),
    ])
    expect(wrapper.findAll('.session-pin')).toHaveLength(2)
    expect(wrapper.findAll('.duration-input').map(node => node.element.value)).toEqual(['11', '12', '18'])
    expect(wrapper.text()).not.toContain('Bijwerken')
    expect(showSnackbar).toHaveBeenCalledWith('"Dinsdag passing" in sessie · 2 vastgezet gehouden')
  })
})
