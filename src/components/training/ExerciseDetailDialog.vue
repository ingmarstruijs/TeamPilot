<template>
  <Transition name="fade">
    <div
      v-if="visible"
      class="exercise-detail-backdrop"
      @click.self="close"
    >
      <Transition name="dialog">
        <div
          v-if="visible"
          class="exercise-detail-dialog"
          :class="{ 'is-preview': mode === 'preview', 'is-desktop': isDesktop }"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
        >
          <header class="exercise-detail-header">
            <div class="header-text">
              <p class="exercise-detail-category md-label-sm">{{ categoryLabel(resolvedExercise.category) }}</p>
              <h2 :id="titleId" class="exercise-detail-title">{{ getExerciseTitle(resolvedExercise) }}</h2>

              <ul class="detail-meta-row" aria-label="Oefeninggegevens">
                <li v-if="fieldSizeLabel" class="detail-meta-chip">
                  <span class="material-symbols-rounded" aria-hidden="true">stadium</span>
                  <span class="detail-meta-text">
                    <span class="detail-meta-label">{{ t('exercise.fieldSize') }}</span>
                    <span class="detail-meta-value">{{ fieldSizeLabel }}</span>
                  </span>
                </li>
                <li v-if="showPlayerRange" class="detail-meta-chip">
                  <span class="material-symbols-rounded" aria-hidden="true">groups</span>
                  <span class="detail-meta-text">
                    <span class="detail-meta-label">{{ t('nav.players') }}</span>
                    <span class="detail-meta-value">{{ playerRangeLabel(resolvedExercise) }}</span>
                  </span>
                </li>
                <li v-if="ageGroupsLabel" class="detail-meta-chip">
                  <span class="material-symbols-rounded" aria-hidden="true">cake</span>
                  <span class="detail-meta-text">
                    <span class="detail-meta-label">{{ t('exercise.ageGroups') }}</span>
                    <span class="detail-meta-value">{{ ageGroupsLabel }}</span>
                  </span>
                </li>
                <li class="detail-meta-chip">
                  <span class="material-symbols-rounded" aria-hidden="true">schedule</span>
                  <span class="detail-meta-text">
                    <span class="detail-meta-label">{{ t('exercise.duration') }}</span>
                    <span class="detail-meta-value">{{ displayDuration }} {{ t('common.min') }}</span>
                  </span>
                </li>
              </ul>

              <div v-if="showRatings" class="detail-ratings">
                <div v-if="footballReality" class="detail-rating-block">
                  <div class="detail-rating-head">
                    <span class="detail-rating-label">{{ t('reality.label') }}</span>
                    <ExerciseMetricInfo
                      :title="t('reality.label')"
                      :body="t('reality.hint')"
                      :info-label="t('reality.infoLabel')"
                      :read-more-url="t('reality.readMoreUrl')"
                      :read-more-label="t('reality.readMore')"
                    />
                  </div>
                  <FootballRealityRating :rating="footballReality" />
                </div>
                <div v-if="injuryPrevention" class="detail-rating-block">
                  <div class="detail-rating-head">
                    <span class="detail-rating-label">{{ t('prevention.label') }}</span>
                    <ExerciseMetricInfo
                      :title="t('prevention.label')"
                      :body="t('prevention.hint')"
                      :info-label="t('prevention.infoLabel')"
                      :read-more-url="t('prevention.readMoreUrl')"
                      :read-more-label="t('prevention.readMore')"
                    />
                  </div>
                  <InjuryPreventionRating :rating="injuryPrevention" />
                </div>
              </div>
            </div>
            <button type="button" class="btn-icon close-btn" :aria-label="t('common.close')" @click="close">
              <span class="material-symbols-rounded">close</span>
            </button>
          </header>

          <div class="exercise-detail-body">
            <ExerciseDiagram :exercise="resolvedExercise" />

            <div class="detail-text">
              <p class="md-body-md section-text">{{ description }}</p>

              <p class="md-body-sm section-muted">
                <strong>{{ t('exercise.setup') }}:</strong> {{ setup }}
              </p>

              <section v-if="rules.length" class="content-section">
                <h3 class="content-section-title">{{ t('exercise.rules') }}</h3>
                <ul class="content-list md-body-sm">
                  <li v-for="(rule, i) in rules" :key="i">{{ rule }}</li>
                </ul>
              </section>

              <section v-if="coachingCues.length" class="content-section">
                <h3 class="content-section-title">{{ t('exercise.coachingPoints') }}</h3>
                <ul class="content-list content-list--cues md-body-sm">
                  <li v-for="(item, i) in coachingCues" :key="`c-${i}`">{{ item }}</li>
                </ul>
              </section>

              <section v-if="adaptations.length" class="content-section">
                <h3 class="content-section-title">{{ t('exercise.adaptations') }}</h3>
                <ul class="content-list md-body-sm">
                  <li v-for="(item, i) in adaptations" :key="`a-${i}`">{{ item }}</li>
                </ul>
              </section>

              <section
                v-if="showAdaptChips"
                class="adapt-panel"
                aria-labelledby="adapt-heading"
              >
                <div class="adapt-panel-copy">
                  <h3 id="adapt-heading" class="adapt-panel-title">{{ t('exercise.playstyle') }}</h3>
                  <p class="md-label-sm adapt-panel-hint">
                    {{ t('exercise.playstyleHint') }}
                  </p>
                </div>
                <div class="adapt-chips" role="group" :aria-label="t('exercise.playstyleGroup')">
                  <button
                    v-for="chip in adaptChips"
                    :key="chip.id"
                    type="button"
                    class="btn btn-tonal adapt-chip"
                    :disabled="adapting"
                    :title="chip.hint"
                    :aria-label="chip.hint"
                    @click="$emit('adapt', chip.id)"
                  >
                    <span class="material-symbols-rounded" aria-hidden="true">{{ chip.icon }}</span>
                    {{ chip.label }}
                  </button>
                </div>
                <div v-if="adapting" class="adapt-progress" aria-live="polite">
                  <p class="md-label-sm adapt-panel-status">
                    {{ adaptStatusText }}
                  </p>
                  <div
                    class="adapt-progress-track"
                    role="progressbar"
                    :aria-valuenow="adaptPercent"
                    aria-valuemin="0"
                    aria-valuemax="100"
                    :aria-label="adaptStatusText"
                  >
                    <div
                      class="adapt-progress-fill"
                      :style="{ width: `${adaptPercent}%` }"
                    />
                  </div>
                </div>
              </section>
            </div>
          </div>

          <footer class="exercise-detail-footer">
            <p v-if="showSourceLine" class="source-line md-label-sm">
              {{ t('exercise.source', { source: resolvedExercise.source }) }}
            </p>
            <a
              v-if="rinusUrl"
              :href="rinusUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="rinus-link btn btn-tonal"
            >
              <span class="material-symbols-rounded" aria-hidden="true">open_in_new</span>
              {{ t('exercise.viewRinus') }}
            </a>
            <a
              v-else-if="sourceUrl"
              :href="sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="rinus-link btn btn-tonal"
            >
              <span class="material-symbols-rounded" aria-hidden="true">open_in_new</span>
              {{ t('exercise.viewSource') }}
            </a>

            <button
              v-if="mode === 'preview'"
              type="button"
              class="btn btn-filled add-action"
              @click="$emit('add', resolvedExercise)"
            >
              <span class="material-symbols-rounded" aria-hidden="true">add</span>
              {{ t('exercise.addToTraining') }}
            </button>

            <button type="button" class="btn btn-filled close-action" @click="close">
              {{ t('common.close') }}
            </button>
          </footer>
        </div>
      </Transition>
    </div>
  </Transition>
</template>

<script setup>
import { computed, ref, useId, watch, onUnmounted } from 'vue'
import ExerciseDiagram from '@/components/training/ExerciseDiagram.vue'
import ExerciseMetricInfo from '@/components/training/ExerciseMetricInfo.vue'
import FootballRealityRating from '@/components/training/FootballRealityRating.vue'
import InjuryPreventionRating from '@/components/training/InjuryPreventionRating.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { getExerciseById } from '@/data/exercises'
import { t } from '@/i18n'
import {
  buildExerciseDescription,
  buildExerciseSetup,
  ensureRinusDetailMaps,
  getAgeGroupsLabel,
  getExerciseDurationMin,
  getExerciseTitle,
  getFieldSizeLabel,
  getFootballReality,
  getInjuryPrevention,
  getRinusRules,
  getRinusUrl,
  getSourceUrl,
  isCustomExercise,
  playerRangeLabel,
} from '@/utils/exerciseText'

const adaptChips = computed(() => [
  {
    id: 'makkelijker',
    label: t('exercise.easier'),
    icon: 'trending_down',
    hint: t('exercise.easierHint'),
  },
  {
    id: 'moeilijker',
    label: t('exercise.harder'),
    icon: 'trending_up',
    hint: t('exercise.harderHint'),
  },
])

const props = defineProps({
  block: { type: Object, default: null },
  exercise: { type: Object, default: null },
  mode: { type: String, default: 'session' },
  playerCount: { type: Number, default: 0 },
  showPlayerRange: { type: Boolean, default: true },
  adapting: { type: Boolean, default: false },
  adaptProgress: { type: Number, default: 0 },
  adaptStatus: { type: String, default: '' },
})

const emit = defineEmits(['close', 'add', 'adapt'])

const titleId = useId()
const isDesktop = useMediaQuery('(min-width: 720px)')

const adaptPercent = computed(() =>
  Math.round(Math.max(0, Math.min(1, props.adaptProgress || 0)) * 100)
)

const adaptStatusText = computed(() =>
  props.adaptStatus?.trim() || t('exercise.adapting')
)

const visible = computed(() => Boolean(props.block || props.exercise))
const detailMapsReady = ref(false)

watch(visible, async (open) => {
  if (!open) return
  await ensureRinusDetailMaps()
  detailMapsReady.value = true
}, { immediate: true })

/**
 * Library (preview) and Session share one dialog. Always resolve to the catalog
 * exercise when possible so Rinus meta (veld, leeftijd, ratings) is identical.
 */
const resolvedExercise = computed(() => {
  const raw = props.block?.exercise ?? props.exercise ?? null
  if (!raw) return null
  if (isCustomExercise(raw)) return raw
  if (!raw.id) return raw
  return getExerciseById(raw.id) ?? raw
})

const displayDuration = computed(() => {
  if (props.block?.durationMin != null) return props.block.durationMin
  if (!resolvedExercise.value) return 0
  return getExerciseDurationMin(resolvedExercise.value)
})

const description = computed(() =>
  resolvedExercise.value
    ? buildExerciseDescription(resolvedExercise.value, props.playerCount)
    : ''
)

const setup = computed(() =>
  resolvedExercise.value
    ? buildExerciseSetup(resolvedExercise.value, props.playerCount)
    : ''
)

const aiMeta = computed(() => props.block?.ai ?? null)

const adaptations = computed(() =>
  Array.isArray(aiMeta.value?.adaptations) ? aiMeta.value.adaptations.filter(Boolean) : []
)

const coachingCues = computed(() =>
  Array.isArray(aiMeta.value?.coachingCues) ? aiMeta.value.coachingCues.filter(Boolean) : []
)

const fieldSizeLabel = computed(() =>
  resolvedExercise.value ? getFieldSizeLabel(resolvedExercise.value) : null
)

const ageGroupsLabel = computed(() =>
  resolvedExercise.value ? getAgeGroupsLabel(resolvedExercise.value) : null
)

const injuryPrevention = computed(() =>
  resolvedExercise.value ? getInjuryPrevention(resolvedExercise.value) : null
)

const showRatings = computed(() =>
  Boolean(footballReality.value || injuryPrevention.value)
)

const showAdaptChips = computed(() =>
  props.mode === 'session' && Boolean(props.block)
)

const rules = computed(() => {
  if (!resolvedExercise.value) return []
  if (Array.isArray(aiMeta.value?.rules) && aiMeta.value.rules.length) {
    return aiMeta.value.rules
  }
  // Recompute after lazy SVG/rules maps finish loading.
  if (!detailMapsReady.value) return []
  return getRinusRules(resolvedExercise.value)
})

const rinusUrl = computed(() =>
  resolvedExercise.value ? getRinusUrl(resolvedExercise.value) : null
)

const sourceUrl = computed(() =>
  resolvedExercise.value ? getSourceUrl(resolvedExercise.value) : null
)

const showSourceLine = computed(() => {
  const exercise = resolvedExercise.value
  return Boolean(exercise?.sourceId && exercise.sourceId !== 'knvb-rinus' && exercise.source)
})

const footballReality = computed(() =>
  resolvedExercise.value ? getFootballReality(resolvedExercise.value) : null
)

function categoryLabel(id) {
  return t(`category.${id}`)
}

function close() {
  emit('close')
}

watch(
  visible,
  isOpen => {
    document.body.style.overflow = isOpen ? 'hidden' : ''
  },
  { immediate: true }
)

onUnmounted(() => {
  document.body.style.overflow = ''
})
</script>

<style scoped>
.exercise-detail-backdrop {
  position: fixed;
  inset: 0;
  z-index: 900;
  background: rgba(0, 0, 0, 0.44);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: max(var(--sp-3), env(safe-area-inset-top, 0px)) var(--sp-3)
    max(var(--sp-3), env(safe-area-inset-bottom, 0px));
}

.exercise-detail-dialog {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  max-height: min(90dvh, calc(100dvh - env(safe-area-inset-top, 0px) - env(safe-area-inset-bottom, 0px) - var(--sp-6)));
  background: var(--md-surface);
  border-radius: var(--md-shape-xl);
  box-shadow: var(--md-elevation-3);
  overflow: hidden;
}

.exercise-detail-dialog.is-preview {
  max-width: 520px;
}

.exercise-detail-header {
  flex-shrink: 0;
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  padding: var(--sp-4) var(--sp-4) var(--sp-3);
  border-bottom: 1px solid var(--md-outline-variant);
  background: var(--md-surface);
}

.header-text {
  flex: 1;
  min-width: 0;
}

.exercise-detail-category {
  margin: 0 0 var(--sp-1);
  color: var(--md-primary);
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.exercise-detail-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--md-on-surface);
  word-break: break-word;
}

.detail-meta-row {
  list-style: none;
  margin: var(--sp-3) 0 0;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--sp-2);
}

.detail-meta-chip {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  padding: var(--sp-2);
  border-radius: var(--md-shape-md);
  background: var(--md-surface-container-low, var(--md-surface-container));
}

.detail-meta-chip .material-symbols-rounded {
  font-size: 20px;
  color: var(--md-primary);
  flex-shrink: 0;
  margin-top: 1px;
}

.detail-meta-text {
  display: flex;
  flex-direction: column;
  gap: 1px;
  min-width: 0;
}

.detail-meta-label {
  font-size: 0.6875rem;
  line-height: 1.3;
  letter-spacing: 0.03em;
  text-transform: uppercase;
  color: var(--md-on-surface-variant);
}

.detail-meta-value {
  font-size: 0.8125rem;
  line-height: 1.35;
  font-weight: 600;
  color: var(--md-on-surface);
  word-break: break-word;
}

.detail-ratings {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-3);
  margin-top: var(--sp-3);
  padding-top: var(--sp-3);
  border-top: 1px solid var(--md-outline-variant);
}

.detail-rating-block {
  flex: 1 1 140px;
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
}

.detail-rating-head {
  display: flex;
  align-items: center;
  gap: 2px;
}

.detail-rating-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--md-on-surface-variant);
}

.close-btn {
  flex-shrink: 0;
  margin-top: -4px;
}

.exercise-detail-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  padding: var(--sp-4);
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
}

.detail-text {
  display: flex;
  flex-direction: column;
  gap: var(--sp-4);
  min-width: 0;
}

.section-text {
  margin: 0;
  line-height: 1.55;
}

.section-muted {
  margin: 0;
  color: var(--md-on-surface-variant);
  line-height: 1.55;
}

.content-section {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  padding-top: var(--sp-1);
  border-top: 1px solid var(--md-outline-variant);
}

.content-section-title {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--md-on-surface-variant);
}

.content-list {
  margin: 0;
  padding-left: 1.15rem;
  color: var(--md-on-surface-variant);
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  line-height: 1.5;
}

.content-list--cues {
  margin-top: var(--sp-1);
  color: var(--md-on-surface);
}

.adapt-panel {
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  margin-top: var(--sp-1);
  padding: var(--sp-3) 0 0;
  border-top: 1px solid var(--md-outline-variant);
}

.adapt-panel-copy {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.adapt-panel-title {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--md-on-surface-variant);
}

.adapt-panel-hint {
  margin: 0;
  color: var(--md-on-surface-variant);
  line-height: 1.4;
}

.adapt-chips {
  display: flex;
  flex-wrap: wrap;
  gap: var(--sp-2);
}

.adapt-chip {
  height: 40px;
  min-height: 40px;
  padding: 0 var(--sp-4);
  font-size: 14px;
  gap: var(--sp-1);
}

.adapt-chip .material-symbols-rounded {
  font-size: 18px;
}

.adapt-chip:disabled {
  opacity: 0.6;
  cursor: wait;
}

.adapt-panel-status {
  margin: 0;
  color: var(--md-on-surface-variant);
}

.adapt-progress {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.adapt-progress-track {
  height: 4px;
  border-radius: 2px;
  background: var(--md-surface-container-highest);
  overflow: hidden;
}

.adapt-progress-fill {
  height: 100%;
  border-radius: inherit;
  background: var(--md-primary);
  transition: width 0.2s ease;
}

.source-line {
  width: 100%;
  margin: 0;
  color: var(--md-on-surface-variant);
}

.exercise-detail-footer {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  gap: var(--sp-3);
  padding: var(--sp-3) var(--sp-4);
  padding-bottom: max(var(--sp-4), env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--md-outline-variant);
  background: var(--md-surface);
}

.rinus-link,
.add-action,
.close-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-2);
  width: 100%;
  text-decoration: none;
  min-height: 44px;
}

@media (max-width: 719px) {
  .exercise-detail-dialog.is-preview {
    max-width: none;
    max-height: 100dvh;
    height: 100dvh;
    border-radius: var(--md-shape-xl) var(--md-shape-xl) 0 0;
    align-self: flex-end;
  }

  .exercise-detail-backdrop:has(.is-preview) {
    align-items: flex-end;
    padding: 0;
  }
}

@media (min-width: 720px) {
  .exercise-detail-backdrop {
    padding: var(--sp-5);
  }

  .exercise-detail-dialog {
    max-width: 560px;
    max-height: min(90dvh, 720px);
  }

  .exercise-detail-dialog.is-desktop .exercise-detail-body {
    flex-direction: row;
    align-items: flex-start;
    gap: var(--sp-5);
    padding: var(--sp-5);
  }

  .exercise-detail-dialog.is-desktop .exercise-detail-body :deep(.diagram-wrap) {
    flex: 0 0 42%;
    max-width: 42%;
  }

  .detail-text {
    gap: var(--sp-4);
  }

  .exercise-detail-header {
    padding: var(--sp-5) var(--sp-5) var(--sp-4);
  }

  .exercise-detail-title {
    font-size: 1.375rem;
    font-weight: 400;
  }

  .exercise-detail-footer {
    padding: var(--sp-4) var(--sp-5) var(--sp-5);
    flex-direction: row;
    flex-wrap: wrap;
  }

  .rinus-link,
  .add-action {
    width: auto;
    flex: 1;
  }

  .close-action {
    display: none;
  }
}

.dialog-enter-active,
.dialog-leave-active {
  transition: transform var(--md-duration-medium) var(--md-motion-standard),
    opacity var(--md-duration-medium);
}

.dialog-enter-from,
.dialog-leave-to {
  transform: translateY(12px) scale(0.98);
  opacity: 0;
}
</style>
