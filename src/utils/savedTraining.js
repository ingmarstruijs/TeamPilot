import { getExerciseById } from '@/data/exercises'
import { CYCLE_THEMES } from '@/utils/trainingThemes'
import { getCycleThemeIcon, getTrainingTypeIcon } from '@/utils/trainingIcons'
import { t, formatShortDate } from '@/i18n'

export { getCycleThemeIcon, getTrainingTypeIcon }

export const MAX_SAVED_TRAININGS = 25

export function getCycleThemeOptions() {
  return [
    { id: '', label: t('savedTraining.noTheme'), icon: 'stadium' },
    ...CYCLE_THEMES.map(id => ({
      id,
      label: t(`trainingType.${id}`),
      icon: getCycleThemeIcon(id),
    })),
  ]
}

export function cycleThemeLabel(theme) {
  if (!theme) return null
  return t(`trainingType.${theme}`)
}

export function defaultSavedName({ cycleWeek, cycleThemeLabel: themeLabel, trainingTypeLabel }) {
  const date = formatShortDate()
  if (themeLabel) {
    return t('savedTraining.defaultWeekName', { week: cycleWeek, theme: themeLabel, date })
  }
  return t('savedTraining.defaultTypeName', { type: trainingTypeLabel, date })
}

export function blocksToSerializable(blocks) {
  return blocks.map(b => ({
    exerciseId: b.exercise.id,
    durationMin: b.durationMin,
    ...(b.pinned ? { pinned: true } : {}),
    ...(b.ai ? { ai: b.ai } : {}),
  }))
}

export function resolveSavedBlocks(recipe, customExercises = []) {
  return describeSavedBlocks(recipe, customExercises)
    .filter(block => !block.missing)
    .map(({ exercise, durationMin, pinned }) => ({ exercise, durationMin, pinned }))
}

/** One row per saved block, including exercises that are no longer in the library. */
export function describeSavedBlocks(recipe, customExercises = []) {
  if (!recipe?.blocks?.length) return []
  return recipe.blocks.map(block => {
    const exercise = getExerciseById(block.exerciseId, customExercises)
    const durationMin = block.durationMin
    const pinned = Boolean(block.pinned)
    if (!exercise) {
      return { missing: true, exerciseId: block.exerciseId, durationMin, pinned }
    }
    return { missing: false, exercise, durationMin, pinned }
  })
}

/**
 * Put a saved training into the session.
 * Pinned session blocks stay in order, with their duration.
 * Saved exercises replace the unpinned stretch and are inserted at the first
 * unpinned slot, or after the pinned blocks when every block is pinned.
 * A saved exercise that is already pinned is not added again.
 * Pin flags stored on the saved training stay on exercises that are added.
 */
export function mergeRecipeBlocksIntoSession(sessionBlocks, recipeBlocks) {
  const session = Array.isArray(sessionBlocks) ? sessionBlocks : []
  const recipe = (Array.isArray(recipeBlocks) ? recipeBlocks : []).filter(block => block?.exercise)
  const pinned = session.filter(block => block?.pinned && block.exercise)

  if (!pinned.length) {
    return recipe.map(block => ({ ...block, pinned: Boolean(block.pinned) }))
  }

  const pinnedIds = new Set(pinned.map(block => block.exercise.id))
  const incoming = recipe
    .filter(block => !pinnedIds.has(block.exercise.id))
    .map(block => ({ ...block, pinned: Boolean(block.pinned) }))

  const result = []
  let inserted = false
  for (const block of session) {
    if (block?.pinned && block.exercise) {
      result.push(block)
      continue
    }
    if (!inserted) {
      result.push(...incoming)
      inserted = true
    }
  }
  if (!inserted) result.push(...incoming)
  return result
}

export function createSavedTraining({
  name,
  trainingType,
  durationMin,
  cycleTheme = null,
  blocks,
  source = 'manual',
  sharedFrom = null,
  notes = '',
}) {
  const now = Date.now()
  return {
    id: `st-${now}-${Math.random().toString(36).slice(2, 7)}`,
    name: name.trim(),
    createdAt: now,
    updatedAt: now,
    trainingType,
    durationMin,
    cycleTheme,
    exerciseCount: blocks.length,
    blocks,
    source,
    sharedFrom,
    notes,
  }
}

export function savedTrainingFromSession({
  name,
  trainingType,
  durationMin,
  cycleTheme,
  blocks,
  source,
  sharedFrom,
}) {
  return createSavedTraining({
    name,
    trainingType,
    durationMin,
    cycleTheme,
    blocks: blocksToSerializable(blocks),
    source,
    sharedFrom,
  })
}
