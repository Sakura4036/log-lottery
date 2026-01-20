<script setup lang='ts'>
import { Grip } from 'lucide-vue-next'
import { VueDraggable } from 'vue-draggable-plus'
import { ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { EmployeeType, PositionLevel, PrizeLevel } from '@/types/storeType'
import EditSeparateDialog from '@/components/NumberSeparate/EditSeparateDialog.vue'
import PageHeader from '@/components/PageHeader/index.vue'
import { usePrizeConfig } from './usePrizeConfig'

const importFileRef = ref<HTMLInputElement>(null!)
const { addPrize, resetDefault, delAll, delItem, prizeList, currentPrize, selectedPrize, submitData, changePrizePerson, changePrizeStatus, selectPrize, localImageList, handleImportFile, downloadTemplate, exportData, sortByLevelAsc, sortByLevelDesc } = usePrizeConfig({ importFileRef })
const { t } = useI18n()
</script>

<template>
  <div>
    <PageHeader :title="t('viewTitle.prizeManagement')">
      <template #buttons>
        <div class="flex w-full gap-3 flex-wrap">
          <button class="btn btn-info btn-sm" @click="addPrize">
            {{ t('button.add') }}
          </button>
          <button class="btn btn-info btn-sm" @click="resetDefault">
            {{ t('button.resetDefault') }}
          </button>
          <button class="btn btn-error btn-sm" @click="delAll">
            {{ t('button.allDelete') }}
          </button>
          <button class="btn btn-secondary btn-sm" @click="downloadTemplate">
            {{ t('prize.downloadTemplate') }}
          </button>
          <label class="btn btn-secondary btn-sm">
            {{ t('prize.importPrize') }}
            <input ref="importFileRef" type="file" accept=".xlsx,.xls,.csv" class="hidden" @change="handleImportFile">
          </label>
          <button class="btn btn-secondary btn-sm" @click="exportData">
            {{ t('prize.exportPrize') }}
          </button>
          <button class="btn btn-accent btn-sm" @click="sortByLevelAsc">
            {{ t('button.sortByLevelAsc') }}
          </button>
          <button class="btn btn-accent btn-sm" @click="sortByLevelDesc">
            {{ t('button.sortByLevelDesc') }}
          </button>
        </div>
      </template>
      <template #alerts>
        <div role="alert" class="w-full my-4 alert alert-info">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" class="w-6 h-6 stroke-current shrink-0">
            <path
              stroke-linecap="round" stroke-linejoin="round" stroke-width="2"
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <span>{{ t('dialog.tipResetPrize') }}</span>
        </div>
      </template>
    </PageHeader>
    <VueDraggable
      v-model="prizeList"
      :animation="150"
      handle=".handle"
      class="p-0 m-0"
    >
      <div
        v-for="item in prizeList" :key="item.id" class="flex items-center justify-center gap-10 py-5"
        :class="currentPrize.id === item.id ? 'border border-dotted rounded-xl' : null"
      >
        <label class="flex items-center justify-center max-w-xs px-2 handle form-control">
          <Grip class="w-10 h-10 cursor-move handle" />
        </label>
        <label class="w-1/2 max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.prizeName') }}</span>
          </div>
          <input
            v-model="item.name" type="text" :placeholder="t('placeHolder.name')"
            class="w-full max-w-xs input-sm input input-bordered"
          >
        </label>
        <label class="flex items-center w-1/2 max-w-xs gap-2 form-control">
          <div class="label">
            <span class="label-text">{{ t('table.fullParticipation') }}</span>
          </div>
          <input
            type="checkbox" :checked="item.isAll" class="border-solid checkbox checkbox-secondary border"
            @change="item.isAll = !item.isAll"
          >
        </label>
        <label class="w-1/2 max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.numberParticipants') }}</span>
          </div>
          <input
            v-model="item.count" type="number" :placeholder="t('placeHolder.winnerCount')" class="w-full max-w-xs p-0 m-0 input-sm input input-bordered"
            @change="changePrizePerson(item)"
          >
          <div class="tooltip tooltip-bottom" :data-tip="`${t('table.isDone') + item.isUsedCount}/${item.count}`">
            <progress class="w-full progress" :value="item.isUsedCount" :max="item.count" />
          </div>
        </label>
        <label class="flex items-center w-1/2 max-w-xs gap-2 form-control">
          <div class="label">
            <span class="label-text">{{ t('table.isDone') }}</span>
          </div>
          <input
            type="checkbox" :checked="item.isUsed" class="border-solid checkbox checkbox-secondary border"
            @change="changePrizeStatus(item)"
          >
        </label>
        <label class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.image') }}</span>
          </div>
          <select v-model="item.picture" class="truncate select select-warning select-sm">
            <option v-if="item.picture.id" :value="{ id: '', name: '', url: '' }">❌</option>
            <option disabled selected>{{ t('table.selectPicture') }}</option>
            <option v-for="picItem in localImageList" :key="picItem.id" :title="picItem.name" class="w-full max-w-full" :value="picItem">
              <span class="truncate w-option-xs">{{ picItem.name }}</span>
            </option>
          </select>
        </label>
        <label v-if="item.separateCount" class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.onceNumber') }}</span>
          </div>
          <div class="flex justify-start w-full h-full" @click="selectPrize(item)">
            <ul
              v-if="item.separateCount.countList.length"
              class="flex flex-wrap w-full h-full gap-1 p-0 pt-1 m-0 cursor-pointer"
            >
              <li
                v-for="se in item.separateCount.countList"
                :key="se.id" class="relative flex items-center justify-center w-8 h-8 bg-slate-600/60 separated"
              >
                <div
                  class="flex items-center justify-center w-full h-full tooltip"
                  :data-tip="`${t('tooltip.doneCount') + se.isUsedCount}/${se.count}`"
                >
                  <div
                    class="absolute left-0 z-50 h-full bg-blue-300/80"
                    :style="`width:${se.isUsedCount * 100 / se.count}%`"
                  />
                  <span>{{ se.count }}</span>
                </div>
              </li>
            </ul>
            <button v-else class="btn btn-secondary btn-xs">{{ t('button.setting') }}</button>
          </div>
        </label>
        <!-- 新增：奖项等级 -->
        <label class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('prize.level') }}</span>
          </div>
          <select v-model="item.level" class="select select-bordered select-sm">
            <option :value="PrizeLevel.OTHER">{{ t('prize.other') }}</option>
            <option :value="PrizeLevel.THIRD">{{ t('prize.third') }}</option>
            <option :value="PrizeLevel.SECOND">{{ t('prize.second') }}</option>
            <option :value="PrizeLevel.FIRST">{{ t('prize.first') }}</option>
            <option :value="PrizeLevel.SPECIAL">{{ t('prize.special') }}</option>
          </select>
        </label>
        <!-- 新增：资格规则（折叠显示） -->
        <label class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('prize.eligibilityRules') }}</span>
          </div>
          <details class="collapse collapse-arrow bg-base-200 collapse-sm">
            <summary class="collapse-title text-sm">{{ t('prize.configureRules') }}</summary>
            <div class="collapse-content">
              <!-- 排除的员工类型 -->
              <div class="form-control py-1">
                <span class="label-text text-xs">{{ t('prize.excludedEmployeeTypes') }}</span>
                <div class="flex flex-wrap gap-2 mt-1">
                  <label v-for="type in [EmployeeType.INTERN, EmployeeType.CONSULTANT, EmployeeType.GUEST]" :key="type" class="cursor-pointer label gap-2 p-0">
                    <input
                      v-model="item.eligibilityRules!.excludedEmployeeTypes"
                      :value="type"
                      type="checkbox"
                      class="checkbox checkbox-xs"
                    >
                    <span class="label-text text-xs">{{ t(`person.${type}`) }}</span>
                  </label>
                </div>
              </div>
              <!-- 排除的职位等级 -->
              <div class="form-control py-1">
                <span class="label-text text-xs">{{ t('prize.excludedPositionLevels') }}</span>
                <div class="flex flex-wrap gap-2 mt-1">
                  <label v-for="level in [PositionLevel.DIRECTOR, PositionLevel.EXECUTIVE]" :key="level" class="cursor-pointer label gap-2 p-0">
                    <input
                      v-model="item.eligibilityRules!.excludedPositionLevels"
                      :value="level"
                      type="checkbox"
                      class="checkbox checkbox-xs"
                    >
                    <span class="label-text text-xs">{{ t(`person.${level}`) }}</span>
                  </label>
                </div>
              </div>
            </div>
          </details>
        </label>
        <label class="w-full max-w-xs form-control">
          <div class="label">
            <span class="label-text">{{ t('table.operation') }}</span>
          </div>
          <div class="flex gap-2">
            <button class="btn btn-error btn-xs" @click="delItem(item)">{{ t('button.delete') }}</button>
          </div>
        </label>
      </div>
    </VueDraggable>
    <EditSeparateDialog
      :total-number="selectedPrize?.count" :separated-number="selectedPrize?.separateCount.countList"
      @submit-data="submitData"
    />
  </div>
</template>

<style lang='scss' scoped></style>
