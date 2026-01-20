# 抽奖资格规则功能实现计划                                                
                                                                            
## 需求概述                                                               
                                                                        
实现以下5条抽奖资格规则：                                                 
1. 实习生、顾问不参与抽奖（但奖池中有名字）                               
2. 特等奖和一等奖各部门负责人不参与，但奖池中有名字                       
3. 2026.1.1之后入职的人不参加抽奖，但奖池中有名字                         
4. 分公司的人中奖比例不能超过20%，但奖池中有名字                          
5. 特等奖和一等奖、二等奖外部嘉宾不参与，但奖池中有名字                   
                                                                        
---                                                                       
                                                                        
## 核心设计                                                               
                                                                        
### 1. 数据模型扩展                                                       
                                                                        
**文件**: `src/types/storeType.ts`                                        
                                                                        
#### 新增枚举类型                                                         
```typescript                                                             
// 员工类型                                                               
export enum EmployeeType {                                                
FULL_TIME = 'full_time',      // 正式员工                                 
INTERN = 'intern',            // 实习生                                   
CONSULTANT = 'consultant',    // 顾问                                     
GUEST = 'guest'               // 外部嘉宾                                 
}                                                                         
                                                                        
// 职位等级                                                               
export enum PositionLevel {                                               
EXECUTIVE = 'executive',      // 高管                                     
DIRECTOR = 'director',        // 负责人                                   
MANAGER = 'manager',          // 经理                                     
STAFF = 'staff'               // 普通员工                                 
}                                                                         
                                                                        
// 奖项等级                                                               
export enum PrizeLevel {                                                  
SPECIAL = 'special',          // 特等奖                                   
FIRST = 'first',              // 一等奖                                   
SECOND = 'second',            // 二等奖                                   
THIRD = 'third',              // 三等奖                                   
OTHER = 'other'               // 其他                                     
}                                                                         
```                                                                       
                                                                        
#### 扩展 IPersonConfig 接口                                              
```typescript                                                             
export interface IPersonConfig {                                          
// ... 现有字段                                                           
employeeType: EmployeeType      // 新增：员工类型                         
positionLevel?: PositionLevel   // 新增：职位等级                         
joinDate?: string               // 新增：入职日期 YYYY-MM-DD              
subDepartment?: string          // 新增：子部门/分公司（可选）            
}                                                                         
```                                                                       
                                                                        
#### 扩展 IPrizeConfig 接口                                               
```typescript                                                             
export interface IPrizeConfig {                                           
// ... 现有字段                                                           
level: PrizeLevel              // 新增：奖项等级                          
eligibilityRules?: {           // 新增：参与规则                          
excludedEmployeeTypes?: EmployeeType[]                                    
excludedPositionLevels?: PositionLevel[]                                  
minJoinDate?: string                                                      
}                                                                         
}                                                                         
```                                                                       
                                                                        
#### 新增全局配置接口                                                     
```typescript                                                             
export interface ILotteryRuleConfig {                                     
enableEmployeeTypeFilter: boolean                                         
enablePositionLevelFilter: boolean                                        
enableJoinDateFilter: boolean                                             
enableDepartmentLimit: boolean                                            
departmentLimitPercent: number                                            
minJoinDate?: string                                                      
}                                                                         
                                                                        
export interface IGlobalConfig {                                          
// ... 现有字段                                                           
lotteryRules?: ILotteryRuleConfig                                         
}                                                                         
```                                                                       
                                                                        
---                                                                       
                                                                        
## 实施步骤                                                               
                                                                        
### 第一步：类型定义扩展                                                  
                                                                        
**文件**: `src/types/storeType.ts`                                        
                                                                        
1. 添加三个枚举类型（EmployeeType, PositionLevel, PrizeLevel）            
2. 在 IPersonConfig 中添加：employeeType, positionLevel, joinDate,        
subDepartment                                                             
3. 在 IPrizeConfig 中添加：level, eligibilityRules                        
4. 新增 ILotteryRuleConfig 接口                                           
5. 在 IGlobalConfig 中添加 lotteryRules 字段                              
                                                                        
---                                                                       
                                                                        
### 第二步：数据兼容性处理                                                
                                                                        
**文件**: `src/utils/index.ts` 中的 `addOtherInfo` 函数                   
                                                                        
为导入的旧数据设置默认值：                                                
```typescript                                                             
export function addOtherInfo(data: any[]) {                               
return data.map(item => ({                                                
...item,                                                                  
// 新字段的默认值                                                         
employeeType: item.employeeType || EmployeeType.FULL_TIME,                
positionLevel: item.positionLevel || PositionLevel.STAFF,                 
joinDate: item.joinDate || '2000-01-01',  // 默认很早的日期               
subDepartment: item.subDepartment || '',                                  
// ... 现有处理逻辑                                                       
}))                                                                       
}                                                                         
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第三步：资格过滤逻辑                                                  
                                                                        
**新文件**: `src/composables/useLotteryEligibility.ts`                    
                                                                        
```typescript                                                             
import type { IPersonConfig, IPrizeConfig, ILotteryRuleConfig,            
EmployeeType, PositionLevel, PrizeLevel } from '@/types/storeType'        
                                                                        
export function useLotteryEligibility() {                                 
/**                                                                       
 * 根据资格规则过滤参与者                                                  
*/                                                                        
function filterEligibleParticipants(                                      
participants: IPersonConfig[],                                            
prize: IPrizeConfig,                                                      
globalRules?: ILotteryRuleConfig                                          
): IPersonConfig[] {                                                      
const prizeRules = prize.eligibilityRules                                 
                                                                        
return participants.filter(person => {                                    
// 1. 员工类型过滤（规则1、5：实习生、顾问、外部嘉宾）                    
if (globalRules?.enableEmployeeTypeFilter &&                              
prizeRules?.excludedEmployeeTypes) {                                      
if                                                                        
(prizeRules.excludedEmployeeTypes.includes(person.employeeType)) {        
return false                                                              
}                                                                         
}                                                                         
                                                                        
// 2. 职位等级 + 奖项等级过滤（规则2：负责人不参与特等奖、一等奖）        
if (globalRules?.enablePositionLevelFilter &&                             
prizeRules?.excludedPositionLevels) {                                     
if                                                                        
(prizeRules.excludedPositionLevels.includes(person.positionLevel!)) {     
if ([PrizeLevel.SPECIAL,                                                  
PrizeLevel.FIRST].includes(prize.level)) {                                
return false                                                              
}                                                                         
}                                                                         
}                                                                         
                                                                        
// 3. 入职日期过滤（规则3：2026.1.1之后入职不参与）                       
if (globalRules?.enableJoinDateFilter && globalRules.minJoinDate &&       
person.joinDate) {                                                        
if (person.joinDate > globalRules.minJoinDate) {                          
return false                                                              
}                                                                         
}                                                                         
                                                                        
return true                                                               
})                                                                        
}                                                                         
                                                                        
/**                                                                       
 * 计算部门中奖比例并过滤（规则4：分公司比例不超过20%）                    
*/                                                                        
function filterByDepartmentLimit(                                         
candidates: IPersonConfig[],                                              
allWinners: IPersonConfig[],                                              
department: string,                                                       
maxPercent: number                                                        
): IPersonConfig[] {                                                      
// 统计该部门已中奖人数                                                   
const departmentWinners = allWinners.filter(                              
w => w.subDepartment === department || w.department === department        
)                                                                         
const currentCount = departmentWinners.length                             
const totalCount = allWinners.length                                      
                                                                        
// 如果还没有任何人中奖，不限制                                           
if (totalCount === 0) return candidates                                   
                                                                        
const maxCount = Math.floor(totalCount * (maxPercent / 100))              
                                                                        
// 如果已达上限，移除该部门候选人                                         
if (currentCount >= maxCount) {                                           
return candidates.filter(                                                 
p => p.subDepartment !== department && p.department !==                   
department                                                                
)                                                                         
}                                                                         
                                                                        
// 限制该部门候选人数量                                                   
const departmentCandidates = candidates.filter(                           
p => p.subDepartment === department || p.department === department        
)                                                                         
const allowedCount = Math.max(0, maxCount - currentCount)                 
                                                                        
if (departmentCandidates.length > allowedCount) {                         
const nonDepartmentCandidates = candidates.filter(                        
p => p.subDepartment !== department && p.department !==                   
department                                                                
)                                                                         
// 随机保留允许数量的该部门候选人                                         
const keptDepartmentCandidates = getRandomElements(                       
departmentCandidates,                                                     
allowedCount                                                              
)                                                                         
return [...nonDepartmentCandidates, ...keptDepartmentCandidates]          
}                                                                         
                                                                        
return candidates                                                         
}                                                                         
                                                                        
return {                                                                  
filterEligibleParticipants,                                               
filterByDepartmentLimit                                                   
}                                                                         
}                                                                         
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第四步：修改抽奖主逻辑                                                
                                                                        
**文件**: `src/views/Home/useViewModel.ts`                                
                                                                        
在 `startLottery()` 函数中添加资格过滤：                                  
                                                                        
```typescript                                                             
// 导入资格过滤逻辑                                                       
import { useLotteryEligibility } from                                     
'@/composables/useLotteryEligibility'                                     
                                                                        
function startLottery() {                                                 
// ... 现有验证逻辑                                                       
                                                                        
const { filterEligibleParticipants, filterByDepartmentLimit } =           
useLotteryEligibility()                                                   
const globalRules = globalConfig.value.lotteryRules                       
                                                                        
// 1. 基础抽奖池                                                          
let eligiblePool = currentPrize.value.isAll ?                             
notThisPrizePersonList.value :                                            
notPersonList.value                                                       
                                                                        
// 2. 应用资格规则过滤                                                    
if (globalRules?.enableEmployeeTypeFilter ||                              
globalRules?.enablePositionLevelFilter ||                                 
globalRules?.enableJoinDateFilter) {                                      
eligiblePool = filterEligibleParticipants(eligiblePool,                   
currentPrize.value, globalRules)                                          
}                                                                         
                                                                        
// 3. 应用部门比例限制                                                    
if (globalRules?.enableDepartmentLimit) {                                 
// 假设分公司名称为 "分公司" 或从配置读取                                 
const branchDepartment = '分公司'                                         
eligiblePool = filterByDepartmentLimit(                                   
eligiblePool,                                                             
personConfig.value.alreadyPersonList,                                     
branchDepartment,                                                         
globalRules.departmentLimitPercent                                        
)                                                                         
}                                                                         
                                                                        
// 4. 验证过滤后人数是否足够                                              
if (eligiblePool.length < neededCount) {                                  
// 显示警告：资格过滤后人数不足                                           
return                                                                    
}                                                                         
                                                                        
personPool.value = eligiblePool                                           
                                                                        
// ... 继续现有抽奖逻辑                                                   
}                                                                         
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第五步：全局配置UI                                                    
                                                                        
**文件**: `src/views/Config/Global/FaceConfig/index.vue`                  
                                                                        
添加抽奖规则配置模块：                                                    
                                                                        
```vue                                                                    
<!-- 新增：抽奖规则设置 -->                                               
<div class="card bg-base-200">                                            
<div class="card-body">                                                   
<h2 class="card-title">{{ t('config.lotteryRules') }}</h2>                
                                                                        
<!-- 规则总开关 -->                                                       
<label class="cursor-pointer label">                                      
<span class="label-text">{{ t('config.enableLotteryRules')                
}}</span>                                                                 
<input v-model="enableRules" type="checkbox" class="checkbox              
checkbox-primary" />                                                      
</label>                                                                  
                                                                        
<template v-if="enableRules">                                             
<!-- 员工类型过滤 -->                                                     
<label class="cursor-pointer label">                                      
<span class="label-text">{{ t('config.enableEmployeeTypeFilter')          
}}</span>                                                                 
<input v-model="enableEmployeeTypeFilter" type="checkbox"                 
class="checkbox" />                                                       
</label>                                                                  
                                                                        
<!-- 职位等级过滤 -->                                                     
<label class="cursor-pointer label">                                      
<span class="label-text">{{ t('config.enablePositionLevelFilter')         
}}</span>                                                                 
<input v-model="enablePositionLevelFilter" type="checkbox"                
class="checkbox" />                                                       
</label>                                                                  
                                                                        
<!-- 入职日期过滤 -->                                                     
<div class="form-control">                                                
<label class="cursor-pointer label">                                      
<span class="label-text">{{ t('config.enableJoinDateFilter')              
}}</span>                                                                 
<input v-model="enableJoinDateFilter" type="checkbox"                     
class="checkbox" />                                                       
</label>                                                                  
<input v-if="enableJoinDateFilter" v-model="minJoinDate"                  
type="date" class="input input-bordered" />                               
</div>                                                                    
                                                                        
<!-- 部门比例限制 -->                                                     
<div class="form-control">                                                
<label class="cursor-pointer label">                                      
<span class="label-text">{{ t('config.enableDepartmentLimit')             
}}</span>                                                                 
<input v-model="enableDepartmentLimit" type="checkbox"                    
class="checkbox" />                                                       
</label>                                                                  
<div v-if="enableDepartmentLimit" class="flex gap-2">                     
<input v-model="departmentLimitPercent" type="number"                     
class="input input-bordered w-20" />                                      
<span class="self-center">%</span>                                        
</div>                                                                    
</div>                                                                    
</template>                                                               
</div>                                                                    
</div>                                                                    
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第六步：参与者编辑表单                                                
                                                                        
**文件**: `src/views/Config/Person/PersonAll/components/SinglePerson.vue` 
                                                                        
添加新字段编辑：                                                          
                                                                        
```vue                                                                    
<!-- 员工类型 -->                                                         
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('person.employeeType') }}</span>            
</label>                                                                  
<select v-model="formData.employeeType" class="select select-bordered">   
<option :value="EmployeeType.FULL_TIME">{{ t('person.fullTime')           
}}</option>                                                               
<option :value="EmployeeType.INTERN">{{ t('person.intern')                
}}</option>                                                               
<option :value="EmployeeType.CONSULTANT">{{ t('person.consultant')        
}}</option>                                                               
<option :value="EmployeeType.GUEST">{{ t('person.guest') }}</option>      
</select>                                                                 
</div>                                                                    
                                                                        
<!-- 职位等级 -->                                                         
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('person.positionLevel') }}</span>           
</label>                                                                  
<select v-model="formData.positionLevel" class="select                    
select-bordered">                                                         
<option :value="PositionLevel.STAFF">{{ t('person.staff') }}</option>     
<option :value="PositionLevel.MANAGER">{{ t('person.manager')             
}}</option>                                                               
<option :value="PositionLevel.DIRECTOR">{{ t('person.director')           
}}</option>                                                               
<option :value="PositionLevel.EXECUTIVE">{{ t('person.executive')         
}}</option>                                                               
</select>                                                                 
</div>                                                                    
                                                                        
<!-- 入职日期 -->                                                         
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('person.joinDate') }}</span>                
</label>                                                                  
<input v-model="formData.joinDate" type="date" class="input               
input-bordered" />                                                        
</div>                                                                    
                                                                        
<!-- 子部门/分公司 -->                                                    
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('person.subDepartment') }}</span>           
</label>                                                                  
<input v-model="formData.subDepartment" type="text" class="input          
input-bordered" />                                                        
</div>                                                                    
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第七步：奖项编辑表单                                                  
                                                                        
**文件**: `src/views/Config/Prize/components/EditPrizeDialog.vue`         
                                                                        
添加奖项等级和资格规则配置：                                              
                                                                        
```vue                                                                    
<!-- 奖项等级 -->                                                         
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('prize.level') }}</span>                    
</label>                                                                  
<select v-model="formData.level" class="select select-bordered">          
<option :value="PrizeLevel.SPECIAL">{{ t('prize.special') }}</option>     
<option :value="PrizeLevel.FIRST">{{ t('prize.first') }}</option>         
<option :value="PrizeLevel.SECOND">{{ t('prize.second') }}</option>       
<option :value="PrizeLevel.THIRD">{{ t('prize.third') }}</option>         
<option :value="PrizeLevel.OTHER">{{ t('prize.other') }}</option>         
</select>                                                                 
</div>                                                                    
                                                                        
<!-- 资格规则 -->                                                         
<details class="collapse collapse-arrow bg-base-200">                     
<summary class="collapse-title">{{ t('prize.eligibilityRules')            
}}</summary>                                                              
<div class="collapse-content">                                            
<!-- 排除的员工类型 -->                                                   
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('prize.excludedEmployeeTypes')              
}}</span>                                                                 
</label>                                                                  
<div class="flex flex-wrap gap-2">                                        
<label v-for="type in EmployeeType" :key="type"                           
class="cursor-pointer label">                                             
<input v-model="excludedTypes" :value="type" type="checkbox"              
class="checkbox checkbox-sm" />                                           
<span class="label-text">{{ t(`person.${type}`) }}</span>                 
</label>                                                                  
</div>                                                                    
</div>                                                                    
                                                                        
<!-- 排除的职位等级 -->                                                   
<div class="form-control">                                                
<label class="label">                                                     
<span class="label-text">{{ t('prize.excludedPositionLevels')             
}}</span>                                                                 
</label>                                                                  
<div class="flex flex-wrap gap-2">                                        
<label v-for="level in PositionLevel" :key="level"                        
class="cursor-pointer label">                                             
<input v-model="excludedLevels" :value="level" type="checkbox"            
class="checkbox checkbox-sm" />                                           
<span class="label-text">{{ t(`person.${level}`) }}</span>                
</label>                                                                  
</div>                                                                    
</div>                                                                    
</div>                                                                    
</details>                                                                
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第八步：国际化文件                                                    
                                                                        
**文件**: `src/locales/zhCn.ts` 和 `src/locales/en.ts`                    
                                                                        
```typescript                                                             
// zhCn.ts                                                                
export default {                                                          
// ... 现有翻译                                                           
                                                                        
config: {                                                                 
// ... 现有配置翻译                                                       
lotteryRules: '抽奖规则',                                                 
enableLotteryRules: '启用抽奖规则',                                       
enableEmployeeTypeFilter: '员工类型过滤',                                 
enablePositionLevelFilter: '职位等级过滤',                                
enableJoinDateFilter: '入职日期过滤',                                     
enableDepartmentLimit: '部门比例限制',                                    
minJoinDate: '最晚入职日期',                                              
departmentLimitPercent: '部门比例上限（%）'                               
},                                                                        
                                                                        
person: {                                                                 
// ... 现有人员翻译                                                       
employeeType: '员工类型',                                                 
positionLevel: '职位等级',                                                
joinDate: '入职日期',                                                     
subDepartment: '子部门/分公司',                                           
fullTime: '正式员工',                                                     
intern: '实习生',                                                         
consultant: '顾问',                                                       
guest: '外部嘉宾',                                                        
staff: '普通员工',                                                        
manager: '经理',                                                          
director: '负责人',                                                       
executive: '高管'                                                         
},                                                                        
                                                                        
prize: {                                                                  
// ... 现有奖项翻译                                                       
level: '奖项等级',                                                        
eligibilityRules: '资格规则',                                             
excludedEmployeeTypes: '排除的员工类型',                                  
excludedPositionLevels: '排除的职位等级',                                 
special: '特等奖',                                                        
first: '一等奖',                                                          
second: '二等奖',                                                         
third: '三等奖',                                                          
other: '其他'                                                             
}                                                                         
}                                                                         
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第九步：Store 更新                                                    
                                                                        
**文件**: `src/store/personConfig.ts`                                     
                                                                        
添加新字段的默认值处理：                                                  
                                                                        
```typescript                                                             
export const usePersonConfigStore = defineStore('personConfig', {         
state: () => ({                                                           
personConfig: {                                                           
allPersonList: [],                                                        
alreadyPersonList: []                                                     
}                                                                         
}),                                                                       
                                                                        
getters: {                                                                
// 为旧数据补充默认值                                                     
getNotPersonList(state) {                                                 
return state.personConfig.allPersonList                                   
.filter((item: IPersonConfig) => !item.isWin)                             
.map(item => ({                                                           
...item,                                                                  
employeeType: item.employeeType || EmployeeType.FULL_TIME,                
positionLevel: item.positionLevel || PositionLevel.STAFF,                 
joinDate: item.joinDate || '2000-01-01',                                  
subDepartment: item.subDepartment || ''                                   
}))                                                                       
}                                                                         
}                                                                         
})                                                                        
```                                                                       
                                                                        
**文件**: `src/store/globalConfig.ts`                                     
                                                                        
添加抽奖规则配置：                                                        
                                                                        
```typescript                                                             
export const useGlobalConfigStore = defineStore('globalConfig', {         
state: () => ({                                                           
globalConfig: {                                                           
// ... 现有配置                                                           
lotteryRules: {                                                           
enableEmployeeTypeFilter: false,                                          
enablePositionLevelFilter: false,                                         
enableJoinDateFilter: false,                                              
enableDepartmentLimit: false,                                             
departmentLimitPercent: 20,                                               
minJoinDate: '2026-01-01'                                                 
}                                                                         
}                                                                         
})                                                                        
})                                                                        
```                                                                       
                                                                        
---                                                                       
                                                                        
### 第十步：Excel 模板更新                                                
                                                                        
**文件**: Excel 模板文件（在 public 目录下）                              
                                                                        
更新 Excel 导入模板，添加新列：                                           
- 员工类型                                                                
- 职位等级                                                                
- 入职日期                                                                
- 子部门/分公司                                                           
                                                                        
---                                                                       
                                                                        
## 关键文件清单                                                           
                                                                        
| 文件路径 | 修改内容 |                                                   
|---------|---------|                                                     
| `src/types/storeType.ts` | 添加枚举、扩展接口、新增配置接口 |           
| `src/utils/index.ts` | 更新 `addOtherInfo` 函数添加默认值 |             
| `src/composables/useLotteryEligibility.ts` | **新建**：资格过滤核心逻辑 
|                                                                         
| `src/views/Home/useViewModel.ts` | 修改抽奖主流程添加过滤逻辑 |         
| `src/views/Config/Global/FaceConfig/index.vue` | 添加抽奖规则配置UI |   
| `src/views/Config/Person/PersonAll/components/SinglePerson.vue` |       
添加新字段编辑 |                                                          
| `src/views/Config/Prize/components/EditPrizeDialog.vue` |               
添加奖项等级和规则配置 |                                                  
| `src/locales/zhCn.ts` | 添加中文翻译 |                                  
| `src/locales/en.ts` | 添加英文翻译 |                                    
| `src/store/personConfig.ts` | 添加默认值兼容逻辑 |                      
| `src/store/globalConfig.ts` | 添加抽奖规则配置 |                        
| `public/*.xlsx` | 更新 Excel 导入模板 |                                 
                                                                        
---                                                                       
                                                                        
## 验证计划                                                               
                                                                        
### 1. 功能测试                                                           
                                                                        
1. **配置测试**                                                           
- 进入全局配置页面，验证抽奖规则配置项是否显示                            
- 设置各项规则开关，验证是否正确保存到 store                              
                                                                        
2. **参与者编辑测试**                                                     
- 手动添加参与者，填写新字段（员工类型、职位等级、入职日期等）            
- 验证数据是否正确保存                                                    
- Excel 导入带有新字段的数据                                              
                                                                        
3. **奖项配置测试**                                                       
- 编辑奖项，设置奖项等级（特等奖、一等奖等）                              
- 配置奖项的资格规则（排除的员工类型、职位等级）                          
                                                                        
4. **抽奖流程测试**                                                       
- 添加测试数据：                                                          
- 实习生 A（employeeType: INTERN）                                        
- 顾问 B（employeeType: CONSULTANT）                                      
- 外部嘉宾 C（employeeType: GUEST）                                       
- 负责人 D（positionLevel: DIRECTOR）                                     
- 2026-02-01 入职的员工 E                                                 
- 分公司员工 F                                                            
- 启用各项规则，验证抽奖时是否正确过滤                                    
- 检查部门比例是否按预期限制                                              
                                                                        
### 2. 兼容性测试                                                         
                                                                        
1. **旧数据兼容**                                                         
- 导入没有新字段的旧数据                                                  
- 验证是否自动填充默认值                                                  
- 验证抽奖是否正常工作                                                    
                                                                        
2. **数据迁移**                                                           
- 验证 IndexedDB 中存储的旧数据是否能正确加载                             
                                                                        
### 3. 边界情况测试                                                       
                                                                        
1. 所有参与者都被过滤掉的情况                                             
2. 过滤后人数不足的情况                                                   
3. 部门比例达到上限的情况                                                 
4. 同时满足多个排除规则的情况                                             
                                                                        
---                                                                       
                                                                        
## 预期结果                                                               
                                                                        
实现后，用户可以：                                                        
                                                                        
1. 在全局配置中启用/禁用各项抽奖规则                                      
2. 为参与者设置详细的属性（员工类型、职位等级、入职日期、部门）           
3. 为奖项配置资格规则（排除特定类型人员参与特定等级奖项）                 
4. 系统自动根据规则过滤抽奖池，确保符合规则的人员参与抽奖                 
5. 旧数据能自动兼容，无需手动迁移

# 实现结果
The lottery eligibility rules feature has been successfully implemented. Here's a summary of what was done:

## Summary of Implementation

### 1. Type Definitions (src/types/storeType.ts)

- Added EmployeeType enum (full_time, intern, consultant, guest)
- Added PositionLevel enum (executive, director, manager, staff)
- Added PrizeLevel enum (special, first, second, third, other)
- Extended IPersonConfig with: employeeType, positionLevel, joinDate, subDepartment
- Extended IPrizeConfig with: level, eligibilityRules
- Added ILotteryRuleConfig interface for global rule settings

### 2. Core Logic

- Created src/composables/useLotteryEligibility.ts with filtering functions:
- filterEligibleParticipants() - Filters based on employee type, position level, and join date
- filterByDepartmentLimit() - Limits branch department winners to a percentage

### 3. Store Updates

- globalConfig.ts - Added lotteryRules configuration with default values
- personConfig.ts - Added default value handling for new fields via ensureDefaultValues()
- prizeConfig.ts - Updated prize objects with level and eligibilityRules
- data.ts - Updated default person list with new fields, prize data with levels

### 4. UI Components

- Global Config (LotteryRuleSetting.vue) - New UI for configuring:
- Employee type filter
- Position level filter
- Join date filter
- Department limit percentage
- Person Edit (SinglePerson.vue) - Added fields for:
- Employee type dropdown
- Position level dropdown
- Join date picker
- Sub-department input
- Prize Config (PrizeConfig.vue) - Added:
- Prize level selector
- Eligibility rules configuration (excluded employee types/position levels)

### 5. Lottery Flow Integration (useViewModel.ts)

- Modified startLottery() to apply eligibility filters before drawing
- Uses configured rules to filter the participant pool

### 6. Internationalization

- Added lotteryRules.ts, person.ts, and prize.ts locale modules
- Updated both Chinese (zhCn.ts) and English (en.ts) translations

### 7. Data Compatibility

- addOtherInfo() in utils/index.ts - Sets default values for imported data
- Ensures backward compatibility with existing participant/prize data

The build completed successfully with no TypeScript errors.