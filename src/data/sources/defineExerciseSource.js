/**
 * Contract for a built-in exercise source.
 *
 * A source is a static pack of drills (no runtime fetch). Register it next to
 * KNVB Rinus in `src/data/exercises.js`. See `docs/exercise-sources.md`.
 *
 * New packs must use ids prefixed with `${id}-` (for example `club-rondo`).
 * The legacy KNVB pack opts out via `requireIdPrefix: false`.
 */

const SOURCE_ID = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/

/** Ids reserved for runtime or AI plan blocks, not static packs. */
const RESERVED_SOURCE_IDS = new Set(['custom', 'generated', 'library', 'rinus'])

const CATEGORY_IDS = new Set([
  'warming-up',
  'techniek',
  'tactiek',
  'conditie',
  'partijvorm',
  'afsluiting',
])

const REQUIRED_FIELDS = [
  'id',
  'title',
  'category',
  'durationMin',
  'ageGroups',
  'minPlayers',
  'maxPlayers',
  'description',
  'setup',
]

/**
 * @param {object} def
 * @param {string} def.id
 * @param {string} def.label            Library filter label
 * @param {string} def.attribution      Default `exercise.source` text
 * @param {string|null} [def.homepage]  Optional catalog link when an exercise has no own URL
 * @param {boolean} [def.includeInEngine=true]  Stored on each drill. The session generator
 *   still only picks KNVB Rinus (`knvb-rinus`), whatever this flag says.
 * @param {boolean} [def.requireIdPrefix=true]
 * @param {object[]} def.exercises
 */
export function defineExerciseSource(def) {
  const id = String(def?.id ?? '').trim()
  if (!SOURCE_ID.test(id)) {
    throw new Error(`Exercise source id "${id}" must be kebab-case (for example "club-handboek").`)
  }
  if (RESERVED_SOURCE_IDS.has(id)) {
    throw new Error(`Exercise source id "${id}" is reserved.`)
  }

  const label = String(def?.label ?? '').trim()
  const attribution = String(def?.attribution ?? '').trim()
  if (!label) throw new Error(`Exercise source "${id}" needs a label.`)
  if (!attribution) throw new Error(`Exercise source "${id}" needs an attribution.`)
  if (!Array.isArray(def?.exercises) || def.exercises.length === 0) {
    throw new Error(`Exercise source "${id}" needs at least one exercise.`)
  }

  const requireIdPrefix = def.requireIdPrefix !== false
  const prefix = `${id}-`
  const includeInEngine = def.includeInEngine !== false
  const homepage = def.homepage ? String(def.homepage) : null
  const seen = new Set()

  const exercises = def.exercises.map(raw => {
    if (!raw || typeof raw !== 'object') {
      throw new Error(`Exercise source "${id}" has an empty exercise entry.`)
    }
    for (const field of REQUIRED_FIELDS) {
      const value = raw[field]
      const missing = value == null || value === '' || (Array.isArray(value) && value.length === 0)
      if (missing) {
        throw new Error(`Exercise "${raw.id ?? '?'}" in source "${id}" is missing ${field}.`)
      }
    }
    if (requireIdPrefix && !String(raw.id).startsWith(prefix)) {
      throw new Error(`Exercise "${raw.id}" must start with "${prefix}".`)
    }
    if (!CATEGORY_IDS.has(raw.category)) {
      throw new Error(`Exercise "${raw.id}" has unknown category "${raw.category}".`)
    }
    if (seen.has(raw.id)) {
      throw new Error(`Duplicate exercise id "${raw.id}" in source "${id}".`)
    }
    seen.add(raw.id)

    return {
      ...raw,
      sourceId: id,
      source: raw.source || attribution,
      includeInEngine: raw.includeInEngine ?? includeInEngine,
      sourceHomepage: raw.sourceHomepage ?? homepage,
    }
  })

  return {
    id,
    label,
    attribution,
    homepage,
    includeInEngine,
    exercises,
  }
}

/** Flatten registered sources. Throws when two packs share an exercise id. */
export function composeExerciseCatalog(sources) {
  const owner = new Map()
  const catalog = []
  for (const source of sources) {
    if (!source?.id || !Array.isArray(source.exercises)) {
      throw new Error('composeExerciseCatalog expects sources from defineExerciseSource().')
    }
    for (const exercise of source.exercises) {
      const previous = owner.get(exercise.id)
      if (previous) {
        throw new Error(`Duplicate exercise id "${exercise.id}" in sources "${previous}" and "${source.id}".`)
      }
      owner.set(exercise.id, source.id)
      catalog.push(exercise)
    }
  }
  return catalog
}

/** Activity labels from any source (`activities`) plus legacy Rinus tags. */
export function exerciseActivityLabels(exercise) {
  return [...(exercise?.activities ?? []), ...(exercise?.rinusActivities ?? [])]
    .map(label => String(label || '').trim())
    .filter(Boolean)
}
