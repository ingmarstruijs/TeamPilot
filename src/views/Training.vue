<template>
  <div class="page training-page">
    <div class="training-header">
      <h1 class="md-headline-sm training-title">{{ t('training.title') }}</h1>
      <p v-if="roster.length" class="md-label-sm training-meta">
        {{ t('training.weekMeta', { team: activeTeam?.name, week: syncedCycleWeek, theme: cycleThemeLabel }) }}
      </p>
    </div>

    <div v-if="!roster.length" class="empty-state card card-elevated">
      <span class="material-symbols-rounded empty-icon">group_off</span>
      <p class="md-title-md">{{ t('training.noPlayersTitle') }}</p>
      <p class="md-body-md">{{ t('training.noPlayersBody') }}</p>
      <RouterLink to="/players" class="btn btn-filled mt-3">{{ t('training.toPlayers') }}</RouterLink>
    </div>

    <template v-else>
      <div v-if="!isDesktop" class="training-tabs-shell">
        <TrainingTabBar v-model="activeTab" :tabs="tabItems" />
      </div>

      <div
        v-if="isGenerating && !isDesktop"
        class="session-generate-progress session-generate-progress--sticky"
        role="status"
        aria-live="polite"
      >
        <div class="session-generate-progress-head">
          <span class="material-symbols-rounded session-generate-spinner" aria-hidden="true">progress_activity</span>
          <p class="md-label-sm session-generate-status">
            {{ generateStatus || t('training.generating') }}
          </p>
          <span class="md-label-sm session-generate-pct">
            {{ Math.round(generateProgress * 100) }}%
          </span>
        </div>
        <div
          class="session-generate-bar"
          role="progressbar"
          :aria-valuenow="Math.round(generateProgress * 100)"
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div
            class="session-generate-bar-fill"
            :style="{ width: `${Math.max(2, Math.round(generateProgress * 100))}%` }"
          />
        </div>
      </div>

      <div class="training-body">
        <aside v-if="isDesktop" class="training-col-left">
          <TrainingSettingsPanel
            variant="sidebar"
            :show-present="true"
            :show-config="true"
            :show-cycle-info="false"
            :roster="roster"
            :present-ids="presentIds"
            :all-present="allPresent"
            :balance="balance"
            :training-type="trainingType"
            :duration-min="durationMin"
            :cycle-week="syncedCycleWeek"
            :cycle-theme-label="cycleThemeLabel"
            :training-types="translatedTrainingTypes"
            :type-follows-theme="typeFollowsTheme"
            :team-shirt="activeTeam?.shirt"
            @toggle-all="toggleAll"
            @toggle-all-guests="toggleAllGuests"
            @toggle-player="togglePlayer"
            @update:training-type="setTrainingType"
            @update:duration-min="durationMin = +$event || 60"
            @follow-theme="followWeekTheme"
          />
          <AiModelSettings class="card card-elevated ai-model-settings--sidebar" @change="refreshCoachMode" />
          <SavedTrainingsPanel
            class="saved-panel--sidebar"
            :recipes="savedRecipes"
            :custom-exercises="store.getCustomExercises(store.activeTeamId)"
            :pinned-count="pinnedCount"
            @use="useSavedRecipe"
            @edit="editSavedRecipe"
            @share="shareSavedRecipe"
            @duplicate="duplicateSavedRecipe"
            @delete="deleteSavedRecipe"
            @copy-exercise="copySavedExercise"
          />
        </aside>

        <div
          class="training-col-session"
          :class="{ 'tab-panel': !isDesktop }"
          v-show="isDesktop || activeTab === 'session'"
        >
          <div class="session-main">
              <div
                class="session-start card card-elevated"
                :class="{ 'is-collapsed': !startPanelOpen }"
              >
                <header class="session-start-head">
                  <div class="session-start-top">
                    <button
                      type="button"
                      class="session-start-toggle"
                      :aria-expanded="startPanelOpen"
                      aria-controls="session-start-body"
                      @click="startPanelOpen = !startPanelOpen"
                    >
                      <h2 class="md-title-sm session-start-title">{{ t('training.start') }}</h2>
                      <span
                        class="material-symbols-rounded session-start-chevron"
                        aria-hidden="true"
                      >expand_more</span>
                    </button>
                    <div class="session-start-actions">
                      <button
                        type="button"
                        class="btn btn-tonal session-head-btn"
                        :title="t('training.pickSaved')"
                        :aria-label="t('training.pickSaved')"
                        @click="showPickSaved = true"
                      >
                        <span class="material-symbols-rounded" aria-hidden="true">bookmark</span>
                        <span class="session-head-btn-label">{{ t('training.pickSaved') }}</span>
                      </button>
                    <button
                      type="button"
                      class="btn btn-filled session-head-btn"
                      :class="{ 'is-generating': isGenerating }"
                      :title="generateButtonLabel"
                      :aria-label="generateButtonLabel"
                      :disabled="!presentPlayers.length || isGenerating"
                      @click="generate"
                    >
                      <span class="material-symbols-rounded" aria-hidden="true">{{ localLlmReady ? 'auto_awesome' : 'auto_fix_high' }}</span>
                      <span class="session-head-btn-label">{{ isGenerating ? t('training.busy') : generateButtonLabel }}</span>
                    </button>
                    </div>
                  </div>
                  <p class="md-label-sm session-start-meta">
                    <span
                      v-for="(part, i) in startSettingsSummaryParts"
                      :key="`${i}-${part}`"
                      class="session-start-meta-part"
                    >
                      <span v-if="i > 0" class="session-start-meta-sep" aria-hidden="true">·</span>
                      {{ part }}
                    </span>
                  </p>
                  <div
                    v-if="isGenerating && isDesktop"
                    class="session-generate-progress"
                    role="status"
                    aria-live="polite"
                  >
                    <div class="session-generate-progress-head">
                      <span class="material-symbols-rounded session-generate-spinner" aria-hidden="true">progress_activity</span>
                      <p class="md-label-sm session-generate-status">
                        {{ generateStatus || t('training.generating') }}
                      </p>
                      <span class="md-label-sm session-generate-pct">
                        {{ Math.round(generateProgress * 100) }}%
                      </span>
                    </div>
                    <div
                      class="session-generate-bar"
                      role="progressbar"
                      :aria-valuenow="Math.round(generateProgress * 100)"
                      aria-valuemin="0"
                      aria-valuemax="100"
                    >
                      <div
                        class="session-generate-bar-fill"
                        :style="{ width: `${Math.max(2, Math.round(generateProgress * 100))}%` }"
                      />
                    </div>
                  </div>
                </header>

                <div
                  v-show="startPanelOpen"
                  id="session-start-body"
                  class="session-start-body"
                >
                  <p class="md-label-sm session-start-theme">
                    <span class="material-symbols-rounded session-start-theme-icon" aria-hidden="true">{{ cycleThemeIcon }}</span>
                    {{ t('training.weekOf', { week: syncedCycleWeek, theme: cycleThemeLabel }) }}
                  </p>

                  <TrainingSettingsPanel
                    v-if="!isDesktop"
                    variant="collapsible"
                    nested
                    :force-open="!sessionBlocks.length"
                    :summary="presentSummary"
                    :show-present="true"
                    :show-config="false"
                    :show-cycle-info="false"
                    :roster="roster"
                    :present-ids="presentIds"
                    :all-present="allPresent"
                    :balance="balance"
                    :training-type="trainingType"
                    :duration-min="durationMin"
                    :cycle-week="syncedCycleWeek"
                    :cycle-theme-label="cycleThemeLabel"
                    :training-types="translatedTrainingTypes"
                    :team-shirt="activeTeam?.shirt"
                    @toggle-all="toggleAll"
                    @toggle-all-guests="toggleAllGuests"
                    @toggle-player="togglePlayer"
                  />

                  <TrainingSettingsPanel
                    v-if="!isDesktop"
                    variant="collapsible"
                    nested
                    :summary="configSummary"
                    :show-present="false"
                    :show-config="true"
                    :show-cycle-info="false"
                    :roster="roster"
                    :present-ids="presentIds"
                    :all-present="allPresent"
                    :balance="balance"
                    :training-type="trainingType"
                    :duration-min="durationMin"
                    :cycle-week="syncedCycleWeek"
                    :cycle-theme-label="cycleThemeLabel"
                    :training-types="translatedTrainingTypes"
                    :type-follows-theme="typeFollowsTheme"
                    @update:training-type="setTrainingType"
                    @update:duration-min="durationMin = +$event || 60"
                    @follow-theme="followWeekTheme"
                  />

                  <AiModelSettings v-if="!isDesktop" collapsible @change="refreshCoachMode" />

                  <p v-if="activeSavedTrainingName" class="md-label-sm session-source">
                    Gebaseerd op: {{ activeSavedTrainingName }}
                  </p>
                </div>
              </div>

              <AiBriefingBanner
                :text="coachBriefing"
                :engine="coachEngine"
                @dismiss="coachBriefing = ''"
              />

              <section
                v-if="sessionBlocks.length"
                class="card card-elevated session-card"
                :class="{ 'session-card--fresh': sessionJustGenerated }"
              >
              <header class="session-card-head">
                <div class="session-card-top">
                  <h2 class="md-title-sm session-card-title">{{ t('training.sessionOverview') }}</h2>
                  <div class="session-card-toolbar">
                    <button
                      v-if="activeSavedTrainingId"
                      type="button"
                      class="btn btn-outlined session-head-btn"
                      :title="t('training.update')"
                      :aria-label="t('training.update')"
                      @click="updateActiveSaved"
                    >
                      <span class="material-symbols-rounded" aria-hidden="true">save</span>
                      <span class="session-head-btn-label">{{ t('training.update') }}</span>
                    </button>
                    <button
                      type="button"
                      class="btn btn-tonal session-head-btn"
                      :title="t('training.save')"
                      :aria-label="t('training.save')"
                      @click="openSaveDialog()"
                    >
                      <span class="material-symbols-rounded" aria-hidden="true">bookmark_add</span>
                      <span class="session-head-btn-label">{{ t('training.save') }}</span>
                    </button>
                    <button
                      type="button"
                      class="btn btn-tonal session-head-btn"
                      :title="t('training.shareSession')"
                      :aria-label="t('training.shareSession')"
                      @click="shareTraining"
                    >
                      <span class="material-symbols-rounded" aria-hidden="true">share</span>
                      <span class="session-head-btn-label">{{ t('training.shareSession') }}</span>
                    </button>
                  </div>
                </div>
                <p
                  class="md-label-sm session-card-meta"
                  :class="{ 'session-card-meta--warn': sessionTiming.totalMin !== durationMin }"
                >
                  {{ sessionBlocks.length }}
                  {{ sessionBlocks.length === 1 ? t('word.exercise') : t('word.exercises') }}
                  · {{ sessionTiming.totalMin }}/{{ durationMin }} {{ t('common.min') }}
                  <template v-if="pinnedCount">
                    · {{ t('training.pinnedCount', { count: pinnedCount }) }}
                  </template>
                </p>
              </header>

              <div class="session-list">
                <template v-for="(block, i) in sessionBlocks" :key="block.uid">
                  <div
                    class="session-row"
                    :class="{
                      'drag-over': dragOverIndex === i,
                      'is-dragging': dragIndex === i,
                      'is-new': block.uid === highlightUid,
                      'session-row--stagger': sessionJustGenerated,
                    }"
                    :style="sessionJustGenerated ? { '--stagger-i': i } : undefined"
                    :data-session-index="i"
                  >
                    <div
                      class="session-handle"
                      :aria-label="t('training.drag')"
                      :title="t('training.drag')"
                      @pointerdown="onHandlePointerDown(i, $event)"
                      @touchstart="onRowTouchStart(i, $event)"
                      @touchmove="onRowTouchMove"
                      @touchend="onRowTouchEnd"
                      @touchcancel="onRowTouchCancel"
                    >
                      <span class="material-symbols-rounded session-handle-grip" aria-hidden="true">drag_indicator</span>
                    </div>
                    <div
                      class="session-info session-info-btn"
                      role="button"
                      tabindex="0"
                      @click="openDetail(block)"
                      @keydown.enter.prevent="openDetail(block)"
                    >
                      <p class="md-title-sm session-title">
                        <span class="session-index md-label-sm">{{ i + 1 }}</span>
                        <span
                          v-if="block.pinned"
                          class="session-pin"
                          :title="t('training.pinnedHint')"
                        >
                          <span class="material-symbols-rounded" aria-hidden="true">push_pin</span>
                        </span>
                        <span
                          v-if="isCustomExercise(block.exercise)"
                          class="custom-ex-badge"
                          :title="t('training.customExercise')"
                        >
                          <span class="material-symbols-rounded" aria-hidden="true">draw</span>
                        </span>
                        <span class="session-title-text">{{ getExerciseTitle(block.exercise) }}</span>
                      </p>
                      <p class="md-body-sm session-meta">
                        <span>{{ categoryLabel(block.exercise.category) }} · {{ playerRangeLabel(block.exercise) }}</span>
                        <FootballRealityRating :rating="getFootballReality(block.exercise)" />
                      </p>
                      <p v-if="blockWhy(block)" class="md-label-sm session-why">
                        {{ blockWhy(block) }}
                      </p>
                    </div>
                    <div class="session-actions">
                      <div class="session-duration">
                        <input
                          type="number"
                          class="duration-input"
                          :value="block.durationMin"
                          min="1"
                          max="60"
                          step="1"
                          @change="e => setBlockDuration(i, +e.target.value)"
                          :aria-label="t('training.durationAria')"
                        />
                        <span class="md-label-sm duration-suffix">{{ t('common.min') }}</span>
                      </div>
                      <div class="session-more">
                        <button
                          type="button"
                          class="btn-icon session-more-btn"
                          :aria-label="t('training.moreActions')"
                          :aria-expanded="openRowMenu === i"
                          aria-haspopup="menu"
                          @pointerdown.stop.prevent="onMorePointerDown(i, $event)"
                          @click.stop.prevent
                        >
                          <span class="material-symbols-rounded" aria-hidden="true">more_vert</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </template>
              </div>
            </section>

            <div v-else class="session-empty card card-elevated">
              <span class="material-symbols-rounded session-empty-icon" aria-hidden="true">stadium</span>
              <p class="md-title-sm">{{ t('training.emptyTitle') }}</p>
              <p class="md-body-sm session-empty-text">
                {{ t('training.emptyBody') }}
              </p>
              <button v-if="!isDesktop" type="button" class="btn btn-tonal" @click="activeTab = 'saved'">
                <span class="material-symbols-rounded" aria-hidden="true">bookmark</span>
                {{ t('training.savedTrainings') }}
              </button>
            </div>
          </div>
        </div>

        <div
          class="training-col-library"
          :class="{ 'tab-panel': !isDesktop }"
          v-show="isDesktop || activeTab === 'library'"
        >
          <ExerciseLibraryPanel
            :exercises="filteredExercises"
            :session-blocks="sessionBlocks"
            :sidebar="isDesktop"
            v-model:query="libraryQuery"
            v-model:category="libraryCategory"
            v-model:activity="libraryActivity"
            v-model:source="librarySource"
            v-model:suitable-only="librarySuitableOnly"
            v-model:min-football-reality="libraryMinReality"
            @preview="openPreview"
            @add="addManualExercise"
            @create-custom="showCustomDialog = true"
            @reset-filters="resetLibraryFilters"
          />
        </div>

        <div
          v-if="!isDesktop"
          v-show="activeTab === 'saved'"
          class="tab-panel"
        >
          <SavedTrainingsPanel
            :recipes="savedRecipes"
            :custom-exercises="store.getCustomExercises(store.activeTeamId)"
            :pinned-count="pinnedCount"
            @use="useSavedRecipe"
            @edit="editSavedRecipe"
            @share="shareSavedRecipe"
            @duplicate="duplicateSavedRecipe"
            @delete="deleteSavedRecipe"
            @copy-exercise="copySavedExercise"
          />
        </div>
      </div>
    </template>

    <Teleport to="body">
      <div
        v-if="openRowMenu !== null"
        class="session-more-menu"
        role="menu"
        :aria-label="t('training.moreActions')"
        :style="rowMenuStyle"
        @pointerdown.stop
      >
        <button
          type="button"
          class="session-more-item"
          role="menuitem"
          :disabled="openRowMenu === 0"
          @click.stop="onMoveFromMenu(openRowMenu, -1)"
        >
          <span class="material-symbols-rounded" aria-hidden="true">keyboard_arrow_up</span>
          {{ t('training.moveUp') }}
        </button>
        <button
          type="button"
          class="session-more-item"
          role="menuitem"
          :disabled="openRowMenu === sessionBlocks.length - 1"
          @click.stop="onMoveFromMenu(openRowMenu, 1)"
        >
          <span class="material-symbols-rounded" aria-hidden="true">keyboard_arrow_down</span>
          {{ t('training.moveDown') }}
        </button>
        <button
          type="button"
          class="session-more-item"
          role="menuitem"
          @click.stop="onTogglePinFromMenu(openRowMenu)"
        >
          <span class="material-symbols-rounded" aria-hidden="true">push_pin</span>
          {{ sessionBlocks[openRowMenu]?.pinned ? t('training.unpin') : t('training.pin') }}
        </button>
        <button
          type="button"
          class="session-more-item is-danger"
          role="menuitem"
          @click.stop="onRemoveFromMenu(openRowMenu)"
        >
          <span class="material-symbols-rounded" aria-hidden="true">delete</span>
          {{ t('training.remove') }}
        </button>
      </div>
    </Teleport>

    <ExerciseDetailDialog
      :block="detailBlock"
      :exercise="previewExercise ?? detailBlock?.exercise ?? null"
      :mode="previewExercise ? 'preview' : 'session'"
      :player-count="presentPlayers.length"
      :adapting="isAdapting"
      :adapt-progress="adaptProgress"
      :adapt-status="adaptStatus"
      @close="closeDetail"
      @add="addFromPreview"
      @adapt="adaptDetailBlock"
    />

    <CustomExerciseDialog
      :open="showCustomDialog"
      :age-group="activeTeam?.ageGroup ?? 'O11'"
      @close="showCustomDialog = false"
      @save="onCustomExerciseSaved"
    />

    <SaveTrainingDialog
      :open="showSaveDialog"
      :default-name="saveDefaultName"
      :default-theme="saveDefaultTheme"
      @close="closeSaveDialog"
      @save="onSaveDialogSubmit"
    />

    <PickSavedTrainingDialog
      :open="showPickSaved"
      :recipes="savedRecipes"
      @close="showPickSaved = false"
      @select="onPickSaved"
    />
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { storeToRefs } from 'pinia'
import { useRoute } from 'vue-router'
import { useTeamStore } from '@/stores/teamStore'
import { useAiJobStore } from '@/stores/aiJobStore'
import { TRAINING_TYPES, getExerciseById } from '@/data/exercises'
import {
  generateTraining,
  getCycleTheme,
  getCycleThemeLabel,
  trainingTypeForCycleTheme,
  browseExercisesWithFilters,
  analyzePlayerBalance,
  computeSessionTiming,
} from '@/utils/trainingEngine'
import { AI_COACH_ENABLED } from '@/ai/featureFlag'
import { buildCoachContext } from '@/ai/buildCoachContext'
import { createCoach } from '@/ai/createCoach'
import { readAiPreferences } from '@/ai/aiPreferences'
import { canRunLocalLlm } from '@/ai/canRunLocalLlm'
import { orchestrateSession } from '@/ai/orchestrateSession'
import { hydrateSessionPlan } from '@/ai/hydrateSessionPlan'
import { applyAdaptedBlock, sessionBlockToPlanned } from '@/ai/sessionBlockBridge'
import { encodeTrainingSession, encodeRecipe, buildTrainingShareUrl, buildRecipeShareUrl } from '@/utils/trainingShare'
import { shareLink } from '@/utils/shareLink'
import {
  defaultSavedName,
  blocksToSerializable,
  resolveSavedBlocks,
  mergeRecipeBlocksIntoSession,
  savedTrainingFromSession,
} from '@/utils/savedTraining'
import { getCycleThemeIcon } from '@/utils/trainingIcons'
import { getKnvbLevel } from '@/data/knvbClasses'
import { trainingAttendanceCounts } from '@/utils/trainingAttendance'
import { isGuest } from '@/utils/playerStatus'
import ExerciseDetailDialog from '@/components/training/ExerciseDetailDialog.vue'
import ExerciseLibraryPanel from '@/components/training/ExerciseLibraryPanel.vue'
import TrainingSettingsPanel from '@/components/training/TrainingSettingsPanel.vue'
import TrainingTabBar from '@/components/training/TrainingTabBar.vue'
import CustomExerciseDialog from '@/components/training/CustomExerciseDialog.vue'
import SaveTrainingDialog from '@/components/training/SaveTrainingDialog.vue'
import PickSavedTrainingDialog from '@/components/training/PickSavedTrainingDialog.vue'
import SavedTrainingsPanel from '@/components/training/SavedTrainingsPanel.vue'
import AiBriefingBanner from '@/components/training/AiBriefingBanner.vue'
import AiModelSettings from '@/components/training/AiModelSettings.vue'
import { useMediaQuery } from '@/composables/useMediaQuery'
import { showSnackbar } from '@/composables/useSnackbar'
import { playerRangeLabel, getExerciseTitle, getFootballReality, isCustomExercise } from '@/utils/exerciseText'
import { commonWhyFragments, uniqueWhyThis } from '@/utils/sessionWhy'
import { t } from '@/i18n'
import FootballRealityRating from '@/components/training/FootballRealityRating.vue'

const store = useTeamStore()
const aiJob = useAiJobStore()
const {
  progress: jobProgress,
  text: jobText,
  isRunning: jobRunning,
  status: jobStatus,
  resultPlan: jobResultPlan,
  teamId: jobTeamId,
} = storeToRefs(aiJob)
const route = useRoute()
const isDesktop = useMediaQuery('(min-width: 720px)')

const activeTeam = computed(() => store.activeTeam)
const knvbClassConfig = computed(() => store.knvbClassConfig)
const roster = computed(() => activeTeam.value?.players ?? [])
const trainingState = computed(() => store.getTrainingState())

const presentIds = ref(new Set())
const durationMin = ref(60)
const typeFollowsTheme = ref(true)
const syncedCycleWeek = computed(() => trainingState.value.cycleWeek ?? 1)
const trainingType = ref(
  trainingTypeForCycleTheme(getCycleTheme(syncedCycleWeek.value)),
)

function mappedTypeForCurrentWeek() {
  return trainingTypeForCycleTheme(getCycleTheme(syncedCycleWeek.value))
}

function setTrainingType(next) {
  trainingType.value = next
  typeFollowsTheme.value = next === mappedTypeForCurrentWeek()
}

function followWeekTheme() {
  typeFollowsTheme.value = true
  trainingType.value = mappedTypeForCurrentWeek()
}
const sessionBlocks = ref([])
const activeSavedTrainingId = ref(null)
const showSaveDialog = ref(false)
const showPickSaved = ref(false)
const activeTab = ref('session')
const showCustomDialog = ref(false)
const detailBlock = ref(null)
const previewExercise = ref(null)
const libraryQuery = ref('')
const libraryCategory = ref('')
const libraryActivity = ref('')
const librarySource = ref('')
const librarySuitableOnly = ref(false)
const libraryMinReality = ref(0)
const dragIndex = ref(null)
const dragOverIndex = ref(null)
const highlightUid = ref(null)
const coachBriefing = ref('')
const coachEngine = ref('rules')
const isGenerating = computed(() =>
  jobRunning.value && (!jobTeamId.value || jobTeamId.value === store.activeTeamId)
)
const generateStatus = computed(() => jobText.value)
const generateProgress = computed(() => jobProgress.value)
const isAdapting = ref(false)
const adaptProgress = ref(0)
const adaptStatus = ref('')
const sessionJustGenerated = ref(false)
const startPanelOpen = ref(true)
const localLlmReady = ref(false)
const openRowMenu = ref(null)
const rowMenuStyle = ref({})
let highlightTimer = null
let staggerTimer = null
let nextBlockUid = 1
let suppressDetailClick = false

const LONG_PRESS_MS = 450
const MOVE_CANCEL_PX = 12

/** @type {{ index: number|null, startX: number, startY: number, timer: ReturnType<typeof setTimeout>|null, active: boolean }} */
let touchReorder = {
  index: null,
  startX: 0,
  startY: 0,
  timer: null,
  active: false,
}

/** @type {{ index: number, pointerId: number } | null} */
let pointerDrag = null

const tabItems = computed(() => [
  {
    id: 'session',
    label: t('training.tabSession'),
    icon: 'stadium',
    badge: sessionBlocks.value.length || null,
  },
  {
    id: 'saved',
    label: t('training.tabSaved'),
    icon: 'bookmark',
    badge: savedRecipes.value.length || null,
  },
  {
    id: 'library',
    label: t('training.tabLibrary'),
    icon: 'library_books',
    badge: null,
  },
])

const savedRecipes = computed(() =>
  [...store.getSavedTrainings(store.activeTeamId)].sort((a, b) => b.updatedAt - a.updatedAt)
)

const activeSavedTrainingName = computed(() => {
  if (!activeSavedTrainingId.value) return null
  return store.getSavedTraining(store.activeTeamId, activeSavedTrainingId.value)?.name ?? null
})

const saveDefaultName = computed(() =>
  defaultSavedName({
    cycleWeek: syncedCycleWeek.value,
    cycleThemeLabel: t(`trainingType.${getCycleTheme(syncedCycleWeek.value)}`),
    trainingTypeLabel: trainingTypeLabel.value,
  })
)

const saveDefaultTheme = computed(() => getCycleTheme(syncedCycleWeek.value))

const translatedTrainingTypes = computed(() =>
  TRAINING_TYPES.map(type => ({ ...type, label: t(`trainingType.${type.id}`) }))
)

const trainingTypeLabel = computed(() => t(`trainingType.${trainingType.value}`))

const presentSummary = computed(() => {
  const bits = attendanceSummaryParts.value
  return bits.length ? `${t('settings.who')} · ${bits.join(' · ')}` : t('settings.who')
})

const configSummary = computed(() =>
  t('training.configSummary', { type: trainingTypeLabel.value, min: durationMin.value })
)

const attendanceCounts = computed(() =>
  trainingAttendanceCounts(roster.value, presentIds.value),
)

const attendanceSummaryParts = computed(() => {
  const c = attendanceCounts.value
  const parts = [t('training.present', { count: c.present })]
  if (c.absent) parts.push(t('training.absentCount', { count: c.absent }))
  if (c.injured) parts.push(t('training.injuredCount', { count: c.injured }))
  if (c.guestsNotJoining) {
    parts.push(t('training.guestsNotJoining', { count: c.guestsNotJoining }))
  }
  return parts
})

const startSettingsSummaryParts = computed(() => {
  const parts = [
    ...attendanceSummaryParts.value,
    trainingTypeLabel.value,
    `${durationMin.value} ${t('common.min')}`,
  ]
  if (!typeFollowsTheme.value && trainingTypeLabel.value !== cycleThemeLabel.value) {
    parts.splice(parts.length - 1, 0, t('training.weekTheme', { theme: cycleThemeLabel.value }))
  }
  if (activeSavedTrainingName.value) parts.push(activeSavedTrainingName.value)
  return parts
})

const pinnedCount = computed(() => sessionBlocks.value.filter(block => block.pinned).length)

const generateButtonLabel = computed(() => {
  if (pinnedCount.value) {
    return localLlmReady.value ? t('training.fillRestAi') : t('training.fillRest')
  }
  return localLlmReady.value ? t('training.makeAi') : t('training.make')
})

async function refreshCoachMode() {
  const prefs = readAiPreferences()
  const supported = await canRunLocalLlm()
  localLlmReady.value = Boolean(
    prefs.preferLocalLlm && prefs.downloadAcceptedAt && supported,
  )
}

function isDragExcludedTarget(el) {
  return el?.closest('input, .session-duration, .session-more')
}

function closeRowMenu() {
  openRowMenu.value = null
}

function onMorePointerDown(index, e) {
  if (e.pointerType === 'mouse' && e.button !== 0) return
  if (openRowMenu.value === index) {
    closeRowMenu()
    return
  }
  const rect = e.currentTarget.getBoundingClientRect()
  const opensUp = window.innerHeight - rect.bottom < 220
  openRowMenu.value = index
  rowMenuStyle.value = opensUp
    ? {
        top: 'auto',
        bottom: `${Math.max(8, window.innerHeight - rect.top + 4)}px`,
        right: `${Math.max(8, window.innerWidth - rect.right)}px`,
      }
    : {
        top: `${rect.bottom + 4}px`,
        bottom: 'auto',
        right: `${Math.max(8, window.innerWidth - rect.right)}px`,
      }
}

function onMoveFromMenu(index, delta) {
  moveBlock(index, delta)
  closeRowMenu()
}

function onRemoveFromMenu(index) {
  removeBlock(index)
  closeRowMenu()
}

function onTogglePinFromMenu(index) {
  const block = sessionBlocks.value[index]
  if (!block) return
  const copy = [...sessionBlocks.value]
  copy[index] = { ...block, pinned: !block.pinned }
  sessionBlocks.value = copy
  closeRowMenu()
  persistDraft()
}

function onDocPointerDown(e) {
  if (openRowMenu.value === null) return
  if (e.target?.closest?.('.session-more, .session-more-menu')) return
  closeRowMenu()
}

function clearDragVisuals() {
  dragIndex.value = null
  dragOverIndex.value = null
}

function resetPointerDrag() {
  pointerDrag = null
  document.removeEventListener('pointermove', onPointerDragMove)
  document.removeEventListener('pointerup', onPointerDragEnd)
  document.removeEventListener('pointercancel', onPointerDragEnd)
  document.body.style.removeProperty('cursor')
  document.body.style.removeProperty('user-select')
  clearDragVisuals()
}

function onHandlePointerDown(index, e) {
  if (e.pointerType === 'touch') return
  if (e.button !== 0) return

  e.preventDefault()
  e.stopPropagation()
  closeRowMenu()

  pointerDrag = { index, pointerId: e.pointerId }
  dragIndex.value = index
  dragOverIndex.value = index
  document.body.style.cursor = 'grabbing'
  document.body.style.userSelect = 'none'

  document.addEventListener('pointermove', onPointerDragMove)
  document.addEventListener('pointerup', onPointerDragEnd)
  document.addEventListener('pointercancel', onPointerDragEnd)
}

function onPointerDragMove(e) {
  if (!pointerDrag || e.pointerId !== pointerDrag.pointerId) return
  e.preventDefault()
  const over = findSessionRowIndexAtY(e.clientY)
  if (over !== null) dragOverIndex.value = over
}

function onPointerDragEnd(e) {
  if (!pointerDrag || e.pointerId !== pointerDrag.pointerId) return
  reorderBlocks(pointerDrag.index, dragOverIndex.value ?? pointerDrag.index)
  resetPointerDrag()
}

function clearTouchReorderTimer() {
  if (touchReorder.timer !== null) {
    window.clearTimeout(touchReorder.timer)
    touchReorder.timer = null
  }
}

function resetTouchReorder() {
  clearTouchReorderTimer()
  touchReorder = { index: null, startX: 0, startY: 0, timer: null, active: false }
  clearDragVisuals()
  document.removeEventListener('touchmove', onDocumentTouchMove)
}

function onDocumentTouchMove(e) {
  if (!touchReorder.active) return
  e.preventDefault()
}

function findSessionRowIndexAtY(clientY) {
  const rows = document.querySelectorAll('.session-list [data-session-index]')
  if (!rows.length) return null

  for (const row of rows) {
    const rect = row.getBoundingClientRect()
    if (clientY >= rect.top && clientY <= rect.bottom) {
      return Number(row.dataset.sessionIndex)
    }
  }

  let nearest = null
  let nearestDist = Infinity
  for (const row of rows) {
    const rect = row.getBoundingClientRect()
    const centerY = rect.top + rect.height / 2
    const dist = Math.abs(clientY - centerY)
    if (dist < nearestDist) {
      nearestDist = dist
      nearest = Number(row.dataset.sessionIndex)
    }
  }
  return Number.isNaN(nearest) ? null : nearest
}

watch(roster, (players) => {
  if (!trainingState.value.draftSession?.presentPlayerIds) {
    presentIds.value = new Set(players.filter(p => !p.guest && !p.injured).map(p => p.id))
  }
}, { immediate: true })

watch(
  [sessionBlocks, trainingType, durationMin, presentIds],
  () => persistDraft(),
  { deep: true },
)

watch(
  () => sessionBlocks.value.length,
  (len) => {
    startPanelOpen.value = len === 0
  },
)

watch(() => store.activeTeamId, () => loadDraft())

watch(syncedCycleWeek, () => {
  if (typeFollowsTheme.value) {
    trainingType.value = mappedTypeForCurrentWeek()
  }
})

watch(
  () => route.query.library,
  value => {
    if (value === '1') activeTab.value = 'library'
  },
)

watch(
  () => route.query.saved,
  value => {
    if (value === '1') activeTab.value = 'saved'
  },
)

onMounted(() => {
  loadDraft()
  resumeAiJobIfNeeded()
  refreshCoachMode()
  if (route.query.library === '1') activeTab.value = 'library'
  if (route.query.saved === '1') activeTab.value = 'saved'
  document.addEventListener('pointerdown', onDocPointerDown)
  document.addEventListener('scroll', closeRowMenu, true)
})

onUnmounted(() => {
  document.removeEventListener('pointerdown', onDocPointerDown)
  document.removeEventListener('scroll', closeRowMenu, true)
  resetTouchReorder()
  resetPointerDrag()
  if (highlightTimer) clearTimeout(highlightTimer)
  if (staggerTimer) clearTimeout(staggerTimer)
  // Keep the job running in the store; do not abort on leave (progress resumes on remount).
})

function loadDraft() {
  const draft = trainingState.value.draftSession
  const customList = store.getCustomExercises(store.activeTeamId)
  activeSavedTrainingId.value = draft?.activeSavedTrainingId ?? null
  const themeType = mappedTypeForCurrentWeek()
  if (!draft?.blocks?.length) {
    sessionBlocks.value = []
    coachBriefing.value = ''
    coachEngine.value = 'rules'
    trainingType.value = themeType
    typeFollowsTheme.value = true
    startPanelOpen.value = true
    return
  }
  trainingType.value = draft.trainingType ?? themeType
  typeFollowsTheme.value = trainingType.value === themeType
  durationMin.value = draft.durationMin ?? durationMin.value
  if (draft.presentPlayerIds?.length) {
    presentIds.value = new Set(draft.presentPlayerIds)
  }
  sessionBlocks.value = draft.blocks
    .map(b => {
      const exercise = getExerciseById(b.exerciseId, customList)
      if (!exercise) return null
      return makeBlock(exercise, b.durationMin, b.ai, { pinned: Boolean(b.pinned) })
    })
    .filter(Boolean)
  coachBriefing.value = typeof draft.coachBriefing === 'string' ? draft.coachBriefing : ''
  coachEngine.value = draft.coachEngine === 'local-llm' ? 'local-llm' : 'rules'
  startPanelOpen.value = sessionBlocks.value.length === 0
}

function persistDraft() {
  if (!sessionBlocks.value.length) {
    store.saveDraftSession(store.activeTeamId, null)
    activeSavedTrainingId.value = null
    return
  }
  store.saveDraftSession(store.activeTeamId, {
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    playerCount: presentPlayers.value.length,
    presentPlayerIds: [...presentIds.value],
    activeSavedTrainingId: activeSavedTrainingId.value,
    coachBriefing: coachBriefing.value || '',
    coachEngine: coachEngine.value || 'rules',
    blocks: sessionBlocks.value.map(b => ({
      exerciseId: b.exercise.id,
      durationMin: b.durationMin,
      ...(b.pinned ? { pinned: true } : {}),
      ...(b.ai ? { ai: b.ai } : {}),
    })),
  })
}

function applyPlanToSession(plan, { markFresh = true, snackbar = false, record = false } = {}) {
  const hydrated = hydrateSessionPlan(plan, {
    customExercises: store.getCustomExercises(store.activeTeamId),
    ageGroup: activeTeam.value.ageGroup,
  })
  sessionBlocks.value = hydrated.map(b => makeBlock(b.exercise, b.durationMin, b.ai, { pinned: b.pinned }))
  coachBriefing.value = plan.coachBriefing ?? ''
  coachEngine.value = plan.engine ?? 'rules'
  startPanelOpen.value = false
  if (markFresh) markSessionFresh()
  activeSavedTrainingId.value = null
  if (record) {
    store.recordTrainingSession(
      store.activeTeamId,
      hydrated.map(b => b.exercise.id),
    )
  }
  persistDraft()
  activeTab.value = 'session'
  if (snackbar) {
    const total = hydrated.reduce((s, b) => s + b.durationMin, 0)
    const kept = hydrated.filter(b => b.pinned).length
    showSnackbar(kept
      ? t('training.filled', { kept, count: hydrated.length, min: total })
      : t('training.ready', { count: hydrated.length, min: total }))
  }
  return hydrated
}

function resumeAiJobIfNeeded() {
  if (!AI_COACH_ENABLED) return
  if (jobTeamId.value && jobTeamId.value !== store.activeTeamId) return

  if (jobRunning.value && jobResultPlan.value) {
    // Structure already available while enrichment continues
    applyPlanToSession(jobResultPlan.value, { markFresh: false, snackbar: false, record: false })
    startPanelOpen.value = false
    return
  }

  if (jobStatus.value === 'done' && jobResultPlan.value) {
    applyPlanToSession(jobResultPlan.value, { markFresh: true, snackbar: true, record: true })
    aiJob.acknowledge()
  }
}

function makeBlock(exercise, durationMin, ai = null, { pinned = false } = {}) {
  return {
    uid: nextBlockUid++,
    exercise,
    durationMin,
    ...(pinned ? { pinned: true } : {}),
    ...(ai ? { ai } : {}),
  }
}

function pinnedBlocksForGenerate() {
  return sessionBlocks.value
    .filter(block => block.pinned)
    .map(block => ({ exercise: block.exercise, durationMin: block.durationMin }))
}

function reorderBlocks(from, to) {
  if (from == null || to == null || from === to) return
  const arr = [...sessionBlocks.value]
  const [item] = arr.splice(from, 1)
  arr.splice(to, 0, item)
  sessionBlocks.value = arr
}

function moveBlock(index, delta) {
  reorderBlocks(index, index + delta)
}

function onTouchMove(e) {
  if (!touchReorder.active || touchReorder.index === null) return
  e.preventDefault()
  const touch = e.touches[0]
  const overIndex = findSessionRowIndexAtY(touch.clientY)
  if (overIndex !== null) dragOverIndex.value = overIndex
}

function onRowTouchStart(index, e) {
  if (isDragExcludedTarget(e.target)) return

  resetTouchReorder()

  const touch = e.touches[0]
  touchReorder.index = index
  touchReorder.startX = touch.clientX
  touchReorder.startY = touch.clientY

  touchReorder.timer = window.setTimeout(() => {
    touchReorder.timer = null
    touchReorder.active = true
    closeRowMenu()
    dragIndex.value = index
    dragOverIndex.value = index
    suppressDetailClick = true
    document.addEventListener('touchmove', onDocumentTouchMove, { passive: false })
    navigator.vibrate?.(12)
  }, LONG_PRESS_MS)
}

function onRowTouchMove(e) {
  if (touchReorder.index === null) return

  const touch = e.touches[0]
  const moved = Math.hypot(
    touch.clientX - touchReorder.startX,
    touch.clientY - touchReorder.startY,
  )

  if (!touchReorder.active) {
    if (moved > MOVE_CANCEL_PX) clearTouchReorderTimer()
    return
  }

  onTouchMove(e)
}

function onRowTouchEnd() {
  if (touchReorder.active && touchReorder.index !== null) {
    const from = touchReorder.index
    const to = dragOverIndex.value ?? from
    reorderBlocks(from, to)
    suppressDetailClick = true
    window.setTimeout(() => { suppressDetailClick = false }, 300)
  } else {
    clearTouchReorderTimer()
  }

  resetTouchReorder()
}

function onRowTouchCancel() {
  suppressDetailClick = false
  resetTouchReorder()
}

function setBlockDuration(index, minutes) {
  const val = Math.max(1, Math.min(60, Number(minutes) || 1))
  sessionBlocks.value[index].durationMin = val
}

function removeBlock(index) {
  sessionBlocks.value = sessionBlocks.value.filter((_, i) => i !== index)
}

const trainingRegulars = computed(() =>
  roster.value.filter(p => !p.guest && !p.injured)
)

const allPresent = computed(() => (
  trainingRegulars.value.length > 0
  && trainingRegulars.value.every(p => presentIds.value.has(p.id))
))

const presentPlayers = computed(() =>
  roster.value.filter(p => presentIds.value.has(p.id))
)

const balance = computed(() => {
  if (!presentPlayers.value.length) return null
  return analyzePlayerBalance(presentPlayers.value)
})

const cycleThemeLabel = computed(() =>
  t(`trainingType.${getCycleTheme(syncedCycleWeek.value)}`)
)

const cycleThemeIcon = computed(() => getCycleThemeIcon(getCycleTheme(syncedCycleWeek.value)))

const sessionTiming = computed(() =>
  computeSessionTiming(sessionBlocks.value, durationMin.value)
)

const commonSessionWhy = computed(() => commonWhyFragments(sessionBlocks.value))

function blockWhy(block) {
  return uniqueWhyThis(block.ai?.whyThis, commonSessionWhy.value)
}

const totalMin = computed(() => sessionTiming.value.totalMin)

const filteredExercises = computed(() => {
  const custom = store.getCustomExercises(store.activeTeamId)
  return browseExercisesWithFilters({
    ageGroup: activeTeam.value?.ageGroup,
    knvbLevel: getKnvbLevel(activeTeam.value?.knvbClass),
    playerCount: presentPlayers.value.length || undefined,
    category: libraryCategory.value || undefined,
    activity: libraryActivity.value || undefined,
    sourceId: librarySource.value || undefined,
    query: libraryQuery.value.trim(),
    suitableOnly: librarySuitableOnly.value,
    minFootballReality: libraryMinReality.value,
    customExercises: custom,
  }).sort((a, b) => {
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return getExerciseTitle(a).localeCompare(getExerciseTitle(b), 'nl')
  })
})

function resetLibraryFilters() {
  libraryQuery.value = ''
  libraryCategory.value = ''
  libraryActivity.value = ''
  librarySource.value = ''
  librarySuitableOnly.value = false
  libraryMinReality.value = 0
}

function categoryLabel(id) {
  return t(`category.${id}`)
}

function togglePlayer(id) {
  const player = roster.value.find(p => p.id === id)
  if (player?.injured) return
  const next = new Set(presentIds.value)
  if (next.has(id)) next.delete(id)
  else next.add(id)
  presentIds.value = next
}

function toggleAll() {
  if (allPresent.value) {
    const guestPresent = roster.value.filter(p => isGuest(p) && presentIds.value.has(p.id)).map(p => p.id)
    presentIds.value = new Set(guestPresent)
  } else {
    presentIds.value = new Set(trainingRegulars.value.map(p => p.id))
  }
}

function toggleAllGuests() {
  const guestIds = roster.value.filter(p => isGuest(p) && !p.injured).map(p => p.id)
  if (!guestIds.length) return
  const next = new Set(presentIds.value)
  const allJoined = guestIds.every(id => next.has(id))
  if (allJoined) {
    for (const id of guestIds) next.delete(id)
  } else {
    for (const id of guestIds) next.add(id)
  }
  presentIds.value = next
}

async function generate() {
  if (isGenerating.value || !presentPlayers.value.length) return

  if (AI_COACH_ENABLED) {
    const signal = aiJob.start(store.activeTeamId)
    aiJob.setProgress({
      progress: 0.02,
      text: localLlmReady.value ? 'Lokale AI starten…' : 'Slimme planning starten…',
    })
    // Mobile: collapse heavy start panel; keep sticky progress visible
    if (!isDesktop.value) startPanelOpen.value = false
    try {
      const ctx = buildCoachContext({
        ageGroup: activeTeam.value.ageGroup,
        knvbLevel: getKnvbLevel(activeTeam.value.knvbClass),
        knvbClass: activeTeam.value.knvbClass,
        trainingType: trainingType.value,
        durationMin: durationMin.value,
        cycleWeek: syncedCycleWeek.value,
        presentPlayers: presentPlayers.value,
        recentExerciseIds: trainingState.value.recentExerciseIds ?? [],
        pinnedBlocks: pinnedBlocksForGenerate(),
      })
      const coach = await createCoach()
      const plan = await orchestrateSession(ctx, coach, {
        customExercises: store.getCustomExercises(store.activeTeamId),
        signal,
        onProgress: ({ progress, text }) => {
          aiJob.setProgress({ progress, text })
        },
        onStructure: (structurePlan) => {
          aiJob.markStructure(structurePlan)
          applyPlanToSession(structurePlan, { markFresh: true, snackbar: false, record: false })
        },
      })
      aiJob.setProgress({ progress: 0.97, text: 'Training afronden…' })
      applyPlanToSession(plan, { markFresh: true, snackbar: true, record: true })
      aiJob.complete(plan)
      aiJob.acknowledge()
    } catch (err) {
      console.error(err)
      // Keep structure if we already applied it; only toast hard failures with no blocks
      if (!sessionBlocks.value.length) showSnackbar(t('training.failed'))
      aiJob.fail(err?.message || t('training.failed'))
      aiJob.acknowledge()
    }
    return
  }

  const result = generateTraining({
    ageGroup: activeTeam.value.ageGroup,
    knvbLevel: getKnvbLevel(activeTeam.value.knvbClass),
    playerCount: presentPlayers.value.length,
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    cycleWeek: syncedCycleWeek.value,
    recentIds: trainingState.value.recentExerciseIds ?? [],
    presentPlayers: presentPlayers.value,
    pinnedBlocks: pinnedBlocksForGenerate(),
  })
  const kept = result.blocks.filter(block => block.pinned).length
  sessionBlocks.value = result.blocks.map(b => makeBlock(b.exercise, b.durationMin, null, { pinned: b.pinned }))
  coachBriefing.value = ''
  startPanelOpen.value = false
  activeSavedTrainingId.value = null
  store.recordTrainingSession(
    store.activeTeamId,
    result.blocks.map(b => b.exercise.id),
  )
  persistDraft()
  activeTab.value = 'session'
  showSnackbar(kept
    ? t('training.filled', { kept, count: result.blocks.length, min: result.totalMin })
    : t('training.generated', { count: result.blocks.length, min: result.totalMin }))
}

function markSessionFresh() {
  sessionJustGenerated.value = true
  if (staggerTimer) clearTimeout(staggerTimer)
  staggerTimer = window.setTimeout(() => {
    sessionJustGenerated.value = false
    staggerTimer = null
  }, 900)
}

function currentCoachContext() {
  return buildCoachContext({
    ageGroup: activeTeam.value.ageGroup,
    knvbLevel: getKnvbLevel(activeTeam.value.knvbClass),
    knvbClass: activeTeam.value.knvbClass,
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    cycleWeek: syncedCycleWeek.value,
    presentPlayers: presentPlayers.value,
    recentExerciseIds: trainingState.value.recentExerciseIds ?? [],
  })
}

async function adaptDetailBlock(instruction) {
  if (!detailBlock.value || isAdapting.value) return
  isAdapting.value = true
  adaptProgress.value = 0.08
  adaptStatus.value = 'Aanpassen…'
  try {
    const coach = await createCoach()
    const ctx = currentCoachContext()
    const planned = sessionBlockToPlanned(detailBlock.value)
    const adapted = await coach.adaptBlock(ctx, planned, instruction, {
      onProgress: ({ progress, text }) => {
        adaptProgress.value = Math.max(adaptProgress.value, Math.min(1, progress || 0))
        if (text) adaptStatus.value = text
      },
    })
    const next = applyAdaptedBlock(detailBlock.value, adapted, {
      engine: coachEngine.value,
    })
    const idx = sessionBlocks.value.findIndex(b => b.uid === next.uid)
    if (idx >= 0) {
      const copy = [...sessionBlocks.value]
      copy[idx] = next
      sessionBlocks.value = copy
    }
    detailBlock.value = next
    persistDraft()
    showSnackbar(t('training.adapted'))
  } catch (err) {
    console.error(err)
    showSnackbar(t('training.adaptFailed'))
  } finally {
    isAdapting.value = false
    adaptProgress.value = 0
    adaptStatus.value = ''
  }
}

function loadRecipeIntoSession(recipe) {
  const customList = store.getCustomExercises(store.activeTeamId)
  const resolved = resolveSavedBlocks(recipe, customList)
  if (!resolved.length) {
    showSnackbar(t('training.recipeMissing'))
    return null
  }
  const kept = sessionBlocks.value.filter(block => block.pinned && block.exercise).length
  const merged = mergeRecipeBlocksIntoSession(sessionBlocks.value, resolved)
  trainingType.value = recipe.trainingType
  typeFollowsTheme.value = recipe.trainingType === mappedTypeForCurrentWeek()
  durationMin.value = recipe.durationMin
  sessionBlocks.value = merged.map(block => (
    block.uid
      ? block
      : makeBlock(block.exercise, block.durationMin, block.ai ?? null, { pinned: Boolean(block.pinned) })
  ))
  coachBriefing.value = ''
  startPanelOpen.value = false
  // A merged session is no longer the saved recipe, so Bijwerken must not overwrite it.
  activeSavedTrainingId.value = kept ? null : recipe.id
  persistDraft()
  activeTab.value = 'session'
  return { kept }
}

function useSavedRecipe(recipe) {
  const loaded = loadRecipeIntoSession(recipe)
  if (!loaded) return
  showSnackbar(loaded.kept
    ? t('training.loadedKept', { name: recipe.name, kept: loaded.kept })
    : t('training.loaded', { name: recipe.name }))
}

function editSavedRecipe(recipe) {
  const loaded = loadRecipeIntoSession(recipe)
  if (!loaded) return
  showSnackbar(loaded.kept
    ? t('training.loadedKept', { name: recipe.name, kept: loaded.kept })
    : t('training.editing', { name: recipe.name }))
}

function duplicateSavedRecipe(recipe) {
  const copy = store.duplicateSavedTraining(store.activeTeamId, recipe.id)
  if (copy) showSnackbar(t('training.duplicated', { name: copy.name }))
}

function deleteSavedRecipe(recipe) {
  if (activeSavedTrainingId.value === recipe.id) {
    activeSavedTrainingId.value = null
  }
  store.deleteSavedTraining(store.activeTeamId, recipe.id)
  showSnackbar(t('training.recipeDeleted'))
}

function openSaveDialog() {
  showSaveDialog.value = true
}

function closeSaveDialog() {
  showSaveDialog.value = false
}

function onSaveDialogSubmit({ name, cycleTheme }) {
  const recipe = savedTrainingFromSession({
    name,
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    cycleTheme,
    blocks: sessionBlocks.value,
    source: 'manual',
  })
  store.addSavedTraining(store.activeTeamId, recipe)
  activeSavedTrainingId.value = recipe.id
  persistDraft()
  closeSaveDialog()
  showSnackbar(t('training.namedSaved', { name }))
}

function updateActiveSaved() {
  if (!activeSavedTrainingId.value) return
  const existing = store.getSavedTraining(store.activeTeamId, activeSavedTrainingId.value)
  if (!existing) return
  store.updateSavedTraining(store.activeTeamId, activeSavedTrainingId.value, {
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    blocks: blocksToSerializable(sessionBlocks.value),
  })
  showSnackbar(t('training.namedUpdated', { name: existing.name }))
}

function onPickSaved(recipe) {
  showPickSaved.value = false
  useSavedRecipe(recipe)
}

function shareSavedRecipe(recipe) {
  const customList = store.getCustomExercises(store.activeTeamId)
  const blocks = resolveSavedBlocks(recipe, customList)
  if (!blocks.length) {
    showSnackbar(t('training.cannotShare'))
    return
  }
  const encoded = encodeRecipe({
    name: recipe.name,
    trainingType: recipe.trainingType,
    durationMin: recipe.durationMin,
    cycleTheme: recipe.cycleTheme,
    ageGroup: activeTeam.value.ageGroup,
    knvbClass: activeTeam.value.knvbClass,
    blocks,
  })
  const url = buildRecipeShareUrl(encoded)
  const text = `${recipe.name} — TeamPilot trainingsrecept`
  shareLink({ title: 'TeamPilot trainingsrecept', text, url }).then(result => {
    if (result === 'copied') showSnackbar(t('share.recipeCopied'))
    if (result === 'failed') showSnackbar(t('share.copyFailed'))
  })
}

function shareTraining() {
  if (!sessionBlocks.value.length) return
  const encoded = encodeTrainingSession({
    teamName: activeTeam.value.name,
    ageGroup: activeTeam.value.ageGroup,
    knvbClass: activeTeam.value.knvbClass,
    trainingType: trainingType.value,
    durationMin: durationMin.value,
    playerCount: presentPlayers.value.length,
    cycleWeek: syncedCycleWeek.value,
    blocks: sessionBlocks.value,
  })
  const url = buildTrainingShareUrl(encoded)
  const text = `Training ${activeTeam.value.name} (${totalMin.value} min)`
  shareLink({ title: 'Training TeamPilot', text, url }).then(result => {
    if (result === 'copied') showSnackbar(t('share.trainingCopied'))
    if (result === 'failed') showSnackbar(t('share.copyFailed'))
  })
}

function placeInSession(exercise, minutes, { pinned = false } = {}) {
  const position = sessionBlocks.value.length + 1
  const block = makeBlock(exercise, minutes, null, { pinned })
  sessionBlocks.value = [...sessionBlocks.value, block]
  highlightUid.value = block.uid
  if (highlightTimer) clearTimeout(highlightTimer)
  highlightTimer = setTimeout(() => { highlightUid.value = null }, 2000)
  persistDraft()
  activeTab.value = 'session'
  return position
}

function addManualExercise(ex) {
  const position = placeInSession(ex, ex.durationMin, { pinned: true })
  showSnackbar(t('training.added', { title: getExerciseTitle(ex), position }))
}

function copySavedExercise({ exercise, durationMin }) {
  if (!exercise) return
  const title = getExerciseTitle(exercise)
  const existing = sessionBlocks.value.find(block => block.exercise?.id === exercise.id)
  if (existing) {
    highlightUid.value = existing.uid
    if (highlightTimer) clearTimeout(highlightTimer)
    highlightTimer = setTimeout(() => { highlightUid.value = null }, 2000)
    activeTab.value = 'session'
    showSnackbar(t('savedTraining.alreadyInSession', { title }))
    return
  }
  const minutes = Math.max(1, Math.min(60, Math.round(Number(durationMin) || exercise.durationMin || 8)))
  placeInSession(exercise, minutes, { pinned: true })
  showSnackbar(t('savedTraining.copied', { title }))
}

function onCustomExerciseSaved(exercise) {
  store.addCustomExercise(store.activeTeamId, exercise)
  showCustomDialog.value = false
  activeTab.value = 'library'
  showSnackbar(t('training.customSaved', { title: exercise.title }))
}

function openPreview(ex) {
  previewExercise.value = ex
  detailBlock.value = null
}

function openDetail(block) {
  if (suppressDetailClick) return
  detailBlock.value = block
  previewExercise.value = null
}

function closeDetail() {
  detailBlock.value = null
  previewExercise.value = null
}

function addFromPreview(ex) {
  addManualExercise(ex)
  closeDetail()
}
</script>

<style scoped>
.training-page {
  padding-left: var(--sp-3);
  padding-right: var(--sp-3);
}

.training-header {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: var(--sp-2) var(--sp-3);
  margin-bottom: var(--sp-2);
}

@media (max-width: 899px) {
  .training-header {
    display: none;
  }

  .training-page {
    padding-top: 0;
    display: flex;
    flex-direction: column;
    gap: 0;
    height: calc(100dvh - var(--top-bar-height) - var(--nav-height));
    overflow: hidden;
  }

  .training-tabs-shell {
    position: sticky;
    top: 0;
    z-index: 20;
    flex-shrink: 0;
    margin: calc(-1 * var(--sp-3)) calc(-1 * var(--sp-3)) 0;
    padding: 0 var(--sp-3) var(--sp-2);
    background: var(--md-surface);
    border-bottom: 1px solid var(--md-outline-variant);
    box-shadow: var(--sticky-header-shadow);
  }

  .training-tabs-shell :deep(.training-tabs) {
    margin-bottom: 0;
    border-bottom: none;
  }

  .training-body {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
    padding-top: var(--sp-5);
  }

  .training-col-session.tab-panel,
  .training-body > .tab-panel:not(.training-col-library) {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
  }

  .training-col-library.tab-panel {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
}

.training-title {
  margin: 0;
}

.training-meta {
  margin: 0;
  color: var(--md-on-surface-variant);
}

.tab-panel {
  min-width: 0;
}

.training-body {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-height: 0;
}

.training-col-session,
.training-col-library {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.session-main {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
  min-width: 0;
}

.session-card-head,
.session-start-head {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  margin-bottom: var(--sp-3);
  padding-bottom: var(--sp-3);
  border-bottom: 1px solid var(--md-outline-variant);
}

.session-start.is-collapsed .session-start-head {
  margin-bottom: 0;
  padding-bottom: 0;
  border-bottom: 0;
}

.session-card-top,
.session-start-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-3);
  min-width: 0;
}

.session-card-title,
.session-start-title {
  margin: 0;
  line-height: 1.3;
  flex: 1;
  min-width: 0;
  font-size: 14px;
  font-weight: 500;
  letter-spacing: 0.1px;
  color: var(--md-on-surface);
}

.session-card-meta,
.session-start-meta {
  margin: 0;
  color: var(--md-on-surface-variant);
  line-height: 1.45;
}

.session-start-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  column-gap: 0;
  row-gap: 2px;
}

.session-generate-progress {
  display: flex;
  flex-direction: column;
  gap: var(--sp-1);
  margin: var(--sp-2) 0 0;
}

.session-generate-progress--sticky {
  position: sticky;
  top: 0;
  z-index: 5;
  margin: 0 0 var(--sp-2);
  padding: var(--sp-2) var(--sp-3);
  background: color-mix(in srgb, var(--md-surface) 92%, transparent);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--md-outline-variant);
}

.session-generate-progress-head {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  min-width: 0;
}

.session-generate-status {
  margin: 0;
  flex: 1;
  min-width: 0;
  color: var(--md-primary);
  line-height: 1.4;
}

.session-generate-pct {
  flex-shrink: 0;
  color: var(--md-on-surface-variant);
  font-variant-numeric: tabular-nums;
}

.session-generate-spinner {
  font-size: 18px;
  color: var(--md-primary);
  animation: generate-spin 0.9s linear infinite;
}

.session-generate-bar {
  height: 6px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--md-on-surface) 10%, transparent);
  overflow: hidden;
}

.session-generate-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: var(--md-primary);
  transition: width 180ms linear;
}

@keyframes generate-spin {
  to { transform: rotate(360deg); }
}

.session-start-meta-part {
  display: inline-flex;
  align-items: baseline;
  max-width: 100%;
  white-space: nowrap;
}

.session-start-meta-part.is-wrap {
  white-space: normal;
}

.session-start-meta-sep {
  margin: 0 0.35em;
  flex-shrink: 0;
}

.session-card-meta--warn {
  color: var(--md-tertiary);
}

.session-card-toolbar,
.session-start-actions {
  display: flex;
  flex-shrink: 0;
  align-items: center;
  gap: var(--sp-1);
}

.session-head-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--sp-1);
  height: 36px;
  min-height: 36px;
  padding: 0 var(--sp-3);
  font-size: 13px;
}

.session-head-btn .material-symbols-rounded {
  font-size: 18px;
  flex-shrink: 0;
}

@media (max-width: 899px) {
  .session-head-btn-label {
    display: none;
  }

  .session-head-btn {
    width: 40px;
    min-width: 40px;
    padding: 0;
  }
}

@media (min-width: 900px) {
  .session-head-btn {
    height: 40px;
    min-height: 40px;
    padding: 0 var(--sp-4);
    font-size: inherit;
  }
}

.session-card,
.session-start,
.session-empty {
  padding: var(--sp-3);
  overflow: visible;
}

.session-start-toggle {
  display: flex;
  align-items: center;
  gap: var(--sp-1);
  flex: 1;
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.session-start-chevron {
  flex-shrink: 0;
  font-size: 22px;
  color: var(--md-on-surface-variant);
  transition: transform var(--md-duration-short) var(--md-motion-standard);
}

.session-start.is-collapsed .session-start-chevron {
  transform: rotate(-90deg);
}

.session-start-body {
  display: flex;
  flex-direction: column;
  gap: var(--sp-2);
}

.session-start-body :deep(.settings-panel.is-nested) {
  margin: 0;
}

.session-start-body :deep(.settings-panel.is-nested .settings-summary) {
  padding: var(--sp-1) 0;
}

.session-start-body :deep(.ai-model-settings.is-collapsible) {
  margin-top: 0;
  padding-top: 0;
  border-top: 0;
}

.ai-model-settings--sidebar {
  padding: var(--sp-3);
  margin-top: var(--sp-2);
  border-top: 0;
}

.session-start-theme {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--sp-1);
  margin: 0;
  color: var(--md-on-surface-variant);
}

.session-start-theme-icon {
  font-size: 16px;
  color: var(--md-primary);
}

.session-source {
  margin: 0;
  color: var(--md-on-surface-variant);
}

.session-head-btn.is-generating {
  animation: generate-pulse 1s ease-in-out infinite;
}

@keyframes generate-pulse {
  0%, 100% { filter: brightness(1); }
  50% { filter: brightness(1.12); }
}

.session-why {
  margin: 0;
  color: var(--md-primary);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  padding-left: calc(1.5rem + 8px);
}

.session-row--stagger {
  animation: session-stagger-in 0.42s var(--md-motion-standard) both;
  animation-delay: calc(var(--stagger-i, 0) * 45ms);
}

@keyframes session-stagger-in {
  from {
    opacity: 0;
    transform: translateY(8px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.saved-hint {
  margin: 0 0 var(--sp-3);
  color: var(--md-outline);
}

.session-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  gap: var(--sp-2);
  padding: var(--sp-4) var(--sp-3);
}

.session-empty-icon {
  font-size: 40px;
  color: var(--md-primary);
  opacity: 0.85;
}

.session-empty-text {
  margin: 0 0 var(--sp-2);
  color: var(--md-on-surface-variant);
  max-width: 28rem;
}

.session-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
  overflow: visible;
}

.session-row {
  display: flex;
  align-items: flex-start;
  gap: var(--sp-2);
  padding: var(--sp-2) 0;
  border-radius: var(--md-shape-md);
  transition: background var(--md-duration-short), opacity var(--md-duration-short), box-shadow var(--md-duration-short);
  touch-action: manipulation;
  user-select: none;
  position: relative;
}

.session-row.is-new {
  background: color-mix(in srgb, var(--md-primary) 10%, transparent);
  box-shadow: inset 0 0 0 2px var(--md-primary);
  padding-left: var(--sp-1);
  padding-right: var(--sp-1);
}

.session-handle {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 1.25rem;
  min-height: 1.5rem;
  padding: 2px 0 0;
  margin: 0;
  cursor: grab;
  color: var(--md-on-surface-variant);
  touch-action: none;
  border-radius: var(--md-shape-sm);
  user-select: none;
  -webkit-tap-highlight-color: transparent;
}

.session-handle:active {
  cursor: grabbing;
}

.session-handle-grip {
  font-size: 18px;
  line-height: 1;
  opacity: 0.72;
  pointer-events: none;
}

.session-row.is-dragging {
  opacity: 0.55;
  touch-action: none;
}

.session-row:hover {
  background: color-mix(in srgb, var(--md-on-surface) 4%, transparent);
}

.session-row.drag-over {
  background: color-mix(in srgb, var(--md-primary) 8%, transparent);
  box-shadow: inset 0 0 0 2px var(--md-primary);
}

.session-info-btn {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  padding: 1px 0 0;
  border-radius: var(--md-shape-sm);
}

.session-actions {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: var(--sp-2);
  flex-shrink: 0;
}

.session-info-btn:hover {
  background: color-mix(in srgb, var(--md-on-surface) 4%, transparent);
}

.session-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px 8px;
  color: var(--md-on-surface-variant);
  margin: 0;
  line-height: 1.4;
  padding-left: calc(1.5rem + 8px);
}

.session-duration {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 0;
  flex-shrink: 0;
  cursor: default;
  padding-top: 1px;
}

.duration-input {
  width: 2.75rem;
  min-width: 2.75rem;
  padding: 6px 2px;
  border: 1px solid var(--md-outline-variant);
  border-radius: var(--md-shape-sm);
  font: inherit;
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  text-align: center;
  background: var(--md-surface);
  color: var(--md-on-surface);
}

.duration-input::-webkit-outer-spin-button,
.duration-input::-webkit-inner-spin-button {
  -webkit-appearance: none;
  margin: 0;
}

.duration-suffix {
  color: var(--md-on-surface-variant);
  white-space: nowrap;
  line-height: 1.2;
  margin-top: 1px;
}

.session-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.5rem;
  height: 1.5rem;
  flex-shrink: 0;
  border-radius: var(--md-shape-full);
  background: var(--md-primary-container);
  color: var(--md-on-primary-container);
  font-size: 11px;
  font-weight: 700;
}

.session-title {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin: 0;
  min-width: 0;
  width: 100%;
  line-height: 1.35;
}

.session-pin {
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  color: var(--md-primary);
  margin-top: 1px;
}

.session-pin .material-symbols-rounded {
  font-size: 16px;
  font-variation-settings: 'FILL' 1, 'wght' 500, 'GRAD' 0, 'opsz' 20;
}

.session-title-text {
  min-width: 0;
  flex: 1;
  white-space: normal;
  overflow-wrap: anywhere;
  word-break: break-word;
  line-height: 1.35;
}

.session-more {
  position: relative;
  flex-shrink: 0;
  margin-right: -6px;
}

.session-more-btn {
  width: 36px;
  height: 36px;
  color: var(--md-on-surface-variant);
}

.session-more-btn .material-symbols-rounded {
  font-size: 20px;
}

.session-more-menu {
  position: fixed;
  z-index: 400;
  min-width: 196px;
  padding: var(--sp-1) 0;
  background: var(--md-surface);
  border: 1px solid var(--md-outline-variant);
  border-radius: var(--md-shape-md);
  box-shadow: var(--md-elevation-3);
}

.session-more-item {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
  width: 100%;
  padding: 10px var(--sp-4);
  background: transparent;
  border: none;
  cursor: pointer;
  color: var(--md-on-surface);
  font-size: 14px;
  text-align: left;
  -webkit-tap-highlight-color: transparent;
}

.session-more-item .material-symbols-rounded {
  font-size: 20px;
  color: var(--md-on-surface-variant);
}

.session-more-item:hover,
.session-more-item:active {
  background: color-mix(in srgb, var(--md-on-surface) 8%, transparent);
}

.session-more-item:disabled {
  opacity: 0.4;
  pointer-events: none;
}

.session-more-item.is-danger {
  color: var(--md-error);
}

.session-more-item.is-danger .material-symbols-rounded {
  color: var(--md-error);
}


.custom-ex-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border-radius: var(--md-shape-sm);
  background: var(--md-tertiary-container);
  color: var(--md-on-tertiary-container);
  flex-shrink: 0;
}

.custom-ex-badge .material-symbols-rounded {
  font-size: 15px;
}

.empty-state {
  text-align: center;
  padding: var(--sp-8) var(--sp-4);
}

.empty-icon {
  font-size: 48px;
  color: var(--md-outline);
  display: block;
  margin-bottom: var(--sp-3);
}

@media (min-width: 720px) {
  .training-page {
    display: flex;
    flex-direction: column;
    height: calc(100dvh - var(--top-bar-height));
    max-width: none;
    overflow: hidden;
    gap: var(--sp-3);
    padding-bottom: var(--sp-3);
  }

  .training-header {
    flex-shrink: 0;
    margin-bottom: 0;
  }

  .training-tabs-shell {
    flex-shrink: 0;
    margin-bottom: 0;
  }

  .training-body {
    display: grid;
    grid-template-columns: minmax(260px, 300px) minmax(0, 1fr) minmax(0, 1fr);
    gap: var(--sp-4);
    align-items: stretch;
    flex: 1;
    min-height: 0;
  }

  .training-col-left {
    display: flex;
    flex-direction: column;
    gap: var(--sp-3);
    min-height: 0;
    overflow-y: auto;
    align-self: start;
    max-height: 100%;
  }

  .training-col-left :deep(.saved-panel--sidebar) {
    flex-shrink: 0;
  }

  .training-col-session,
  .training-col-library {
    min-height: 0;
  }

  .training-col-session {
    overflow-y: auto;
  }

  .training-col-library {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
}

@media (min-width: 1024px) {
  .training-body {
    grid-template-columns: minmax(280px, 320px) minmax(0, 1fr) minmax(0, 1fr);
  }
}

@media (min-width: 1280px) {
  .training-body {
    grid-template-columns: minmax(300px, 340px) minmax(0, 1.1fr) minmax(0, 1fr);
  }
}
</style>
