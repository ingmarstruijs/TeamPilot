import { describe, it, expect } from 'vitest'
import { describeSavedBlocks, mergeRecipeBlocksIntoSession, resolveSavedBlocks } from '@/utils/savedTraining'
import { EXERCISES } from '@/data/exercises'

const [a, b, c, d] = EXERCISES

function block(exercise, durationMin, extra = {}) {
  return { exercise, durationMin, ...extra }
}

describe('mergeRecipeBlocksIntoSession', () => {
  it('replaces an unpinned session with the saved training and keeps recipe pins', () => {
    const merged = mergeRecipeBlocksIntoSession(
      [block(a, 10), block(b, 12)],
      [block(c, 8, { pinned: true }), block(d, 15)],
    )
    expect(merged.map(item => item.exercise.id)).toEqual([c.id, d.id])
    expect(merged[0].pinned).toBe(true)
    expect(merged[1].pinned).toBe(false)
    expect(merged[0].durationMin).toBe(8)
  })

  it('keeps pinned session exercises and their duration, and skips duplicates', () => {
    const pinned = block(a, 11, { pinned: true, uid: 'keep-a' })
    const cooldown = block(b, 6, { pinned: true, uid: 'keep-b' })
    const merged = mergeRecipeBlocksIntoSession(
      [pinned, block(c, 20), cooldown],
      [block(a, 8), block(d, 14, { pinned: true }), block(c, 9)],
    )
    expect(merged.map(item => item.exercise.id)).toEqual([a.id, d.id, c.id, b.id])
    expect(merged[0]).toBe(pinned)
    expect(merged[0].durationMin).toBe(11)
    expect(merged[1].pinned).toBe(true)
    expect(merged[1].durationMin).toBe(14)
    expect(merged[2].durationMin).toBe(9)
    expect(merged[3]).toBe(cooldown)
  })

  it('appends the saved training when every session exercise is pinned', () => {
    const pinned = block(a, 12, { pinned: true })
    const merged = mergeRecipeBlocksIntoSession(
      [pinned],
      [block(a, 8), block(b, 10)],
    )
    expect(merged.map(item => item.exercise.id)).toEqual([a.id, b.id])
    expect(merged[0]).toBe(pinned)
    expect(merged[1].durationMin).toBe(10)
  })
})

describe('describeSavedBlocks', () => {
  it('keeps a row for an exercise that is no longer in the library', () => {
    const rows = describeSavedBlocks({
      blocks: [
        { exerciseId: a.id, durationMin: 8, pinned: true },
        { exerciseId: 'missing-exercise', durationMin: 10 },
      ],
    })
    expect(rows[0]).toMatchObject({ missing: false, durationMin: 8, pinned: true })
    expect(rows[0].exercise.id).toBe(a.id)
    expect(rows[1]).toEqual({
      missing: true,
      exerciseId: 'missing-exercise',
      durationMin: 10,
      pinned: false,
    })
    expect(resolveSavedBlocks({ blocks: rows.map(row => ({ exerciseId: row.exercise?.id ?? row.exerciseId, durationMin: row.durationMin })) })).toHaveLength(1)
  })

  it('resolves a custom exercise stored on the team', () => {
    const custom = {
      id: 'custom-1',
      title: 'Eigen rondo',
      category: 'techniek',
      durationMin: 12,
      custom: true,
    }
    const [row] = describeSavedBlocks(
      { blocks: [{ exerciseId: 'custom-1', durationMin: 9 }] },
      [custom],
    )
    expect(row.missing).toBe(false)
    expect(row.exercise.title).toBe('Eigen rondo')
    expect(row.durationMin).toBe(9)
  })
})
