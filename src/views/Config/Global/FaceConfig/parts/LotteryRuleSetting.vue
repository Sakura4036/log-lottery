<script setup lang='ts'>
import { useGlobalConfig } from '@/store/globalConfig'
import { useI18n } from 'vue-i18n'
import { computed } from 'vue'

const { t } = useI18n()
const globalConfigStore = useGlobalConfig()

const formData = computed({
  get: () => globalConfigStore.getLotteryRules || {
    enableEmployeeTypeFilter: false,
    enablePositionLevelFilter: false,
    enableJoinDateFilter: false,
    enableDepartmentLimit: false,
    departmentLimitPercent: 20,
    minJoinDate: '2026-01-01',
    branchDepartmentName: '分公司',
  },
  set: (value) => {
    globalConfigStore.setLotteryRules(value)
  },
})
</script>

<template>
  <div class="card bg-base-200">
    <div class="card-body">
      <h2 class="card-title">
        {{ t('config.lotteryRules') }}
      </h2>

      <!-- 员工类型过滤 -->
      <label class="cursor-pointer label">
        <span class="label-text">{{ t('config.enableEmployeeTypeFilter') }}</span>
        <input v-model="formData.enableEmployeeTypeFilter" type="checkbox" class="checkbox">
      </label>

      <!-- 职位等级过滤 -->
      <label class="cursor-pointer label">
        <span class="label-text">{{ t('config.enablePositionLevelFilter') }}</span>
        <input v-model="formData.enablePositionLevelFilter" type="checkbox" class="checkbox">
      </label>

      <!-- 入职日期过滤 -->
      <div class="form-control">
        <label class="cursor-pointer label">
          <span class="label-text">{{ t('config.enableJoinDateFilter') }}</span>
          <input v-model="formData.enableJoinDateFilter" type="checkbox" class="checkbox">
        </label>
        <input
          v-if="formData.enableJoinDateFilter"
          v-model="formData.minJoinDate"
          type="date"
          class="input input-bordered"
        >
      </div>

      <!-- 部门比例限制 -->
      <div class="form-control">
        <label class="cursor-pointer label">
          <span class="label-text">{{ t('config.enableDepartmentLimit') }}</span>
          <input v-model="formData.enableDepartmentLimit" type="checkbox" class="checkbox">
        </label>
        <div v-if="formData.enableDepartmentLimit" class="flex gap-2 items-center">
          <input v-model="formData.departmentLimitPercent" type="number" class="input input-bordered w-24" min="0" max="100">
          <span class="self-center">%</span>
        </div>
        <input
          v-if="formData.enableDepartmentLimit"
          v-model="formData.branchDepartmentName"
          type="text"
          class="input input-bordered mt-2"
          :placeholder="t('config.branchDepartmentName')"
        >
      </div>
    </div>
  </div>
</template>
