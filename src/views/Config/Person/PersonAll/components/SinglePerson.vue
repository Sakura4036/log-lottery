<script setup lang='ts'>
import { useI18n } from 'vue-i18n'
import { EmployeeType, PositionLevel } from '@/types/storeType'

defineProps<{
    addOnePersonDrawerRef: any
    addOnePerson: (addOnePersonDrawerRef: any, event: any) => void
}>()

const { t } = useI18n()
const singlePersonData = defineModel<any>('singlePersonData', { required: true })

// 确保新字段有默认值
if (!singlePersonData.value.employeeType) {
    singlePersonData.value.employeeType = EmployeeType.FULL_TIME
}
if (!singlePersonData.value.positionLevel) {
    singlePersonData.value.positionLevel = PositionLevel.STAFF
}
if (!singlePersonData.value.joinDate) {
    singlePersonData.value.joinDate = '2000-01-01'
}
if (!singlePersonData.value.subDepartment) {
    singlePersonData.value.subDepartment = ''
}
</script>

<template>
  <form class="fieldset rounded-box w-xs p-4" @submit="(e) => addOnePerson(addOnePersonDrawerRef, e)">
    <label class="fieldset">
      <span class="label">{{ t('table.number') }}</span>
      <input v-model="singlePersonData.uid" type="text" class="input validator" :placeholder="t('table.number')">
    </label>
    <fieldset class="fieldset">
      <label class="label" required>{{ t('table.name') }}<span class="text-red-500">*</span></label>
      <input v-model="singlePersonData.name" type="text" class="input validator" :placeholder="t('table.name')" required minlength="1">
      <p class="validator-hint hidden">
        {{ t('error.personNameEmpty') }}
      </p>
    </fieldset>
    <label class="fieldset">
      <span class="label">{{ t('table.department') }}</span>
      <input v-model="singlePersonData.department" type="text" class="input validator" :placeholder="t('table.department')">
    </label>
    <label class="fieldset">
      <span class="label">{{ t('table.identity') }}</span>
      <input v-model="singlePersonData.identity" type="text" class="input validator" :placeholder="t('table.identity')">
    </label>
    <label class="fieldset">
      <span class="label">{{ t('table.avatar') }}</span>
      <input v-model="singlePersonData.avatar" type="text" class="input validator" :placeholder="t('table.avatar')">
    </label>
    <!-- 新增：员工类型 -->
    <label class="fieldset">
      <span class="label">{{ t('person.employeeType') }}</span>
      <select v-model="singlePersonData.employeeType" class="select select-bordered">
        <option :value="EmployeeType.FULL_TIME">{{ t('person.fullTime') }}</option>
        <option :value="EmployeeType.INTERN">{{ t('person.intern') }}</option>
        <option :value="EmployeeType.CONSULTANT">{{ t('person.consultant') }}</option>
        <option :value="EmployeeType.GUEST">{{ t('person.guest') }}</option>
      </select>
    </label>
    <!-- 新增：职位等级 -->
    <label class="fieldset">
      <span class="label">{{ t('person.positionLevel') }}</span>
      <select v-model="singlePersonData.positionLevel" class="select select-bordered">
        <option :value="PositionLevel.STAFF">{{ t('person.staff') }}</option>
        <option :value="PositionLevel.MANAGER">{{ t('person.manager') }}</option>
        <option :value="PositionLevel.DIRECTOR">{{ t('person.director') }}</option>
        <option :value="PositionLevel.EXECUTIVE">{{ t('person.executive') }}</option>
      </select>
    </label>
    <!-- 新增：入职日期 -->
    <label class="fieldset">
      <span class="label">{{ t('person.joinDate') }}</span>
      <input v-model="singlePersonData.joinDate" type="date" class="input input-bordered">
    </label>
    <!-- 新增：子部门/分公司 -->
    <label class="fieldset">
      <span class="label">{{ t('person.subDepartment') }}</span>
      <input v-model="singlePersonData.subDepartment" type="text" class="input validator" :placeholder="t('person.subDepartment')">
    </label>
    <button class="btn btn-neutral mt-4" type="submit">
      {{ t('button.confirm') }}
    </button>
    <button class="btn btn-ghost mt-1" type="reset" @click="addOnePersonDrawerRef.closeDrawer()">
      {{ t('button.cancel') }}
    </button>
  </form>
</template>

<style scoped>

</style>
