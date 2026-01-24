import type { IPersonConfig, IPrizeConfig, EmployeeType, PositionLevel } from '@/types/storeType'
import dayjs from 'dayjs'
import { defineStore } from 'pinia'
import { v4 as uuidv4 } from 'uuid'
import { computed, ref, toRaw } from 'vue'
import { IndexDb } from '@/utils/dexie'
import { defaultPersonList } from './data'
import { usePrizeConfig } from './prizeConfig'

// 获取IPersonConfig的key组成数组
export const personListKey = Object.keys(defaultPersonList[0])
export const usePersonConfig = defineStore('person', () => {
    const personDb = new IndexDb('person', ['allPersonList', 'alreadyPersonList'], 1, ['createTime'])
    // NOTE: state
    const personConfig = ref({
        allPersonList: [] as IPersonConfig[],
        alreadyPersonList: [] as IPersonConfig[],
    })
    personDb.getDataSortedByDateTime('allPersonList', 'createTime').then((data) => {
        personConfig.value.allPersonList = data
    })
    personDb.getAllData('alreadyPersonList').then((data) => {
        personConfig.value.alreadyPersonList = data
    })

    // 为旧数据补充默认值的辅助函数
    function ensureDefaultValues(person: IPersonConfig): IPersonConfig {
        return {
            ...person,
            employeeType: person.employeeType || 'full_time' as EmployeeType,
            positionLevel: person.positionLevel || 'staff' as PositionLevel,
            joinDate: person.joinDate || '2000-01-01',
            subDepartment: person.subDepartment || '',
        }
    }

    // NOTE: getter
    // 获取全部配置
    const getPersonConfig = computed(() => personConfig.value)
    // 获取全部人员名单（确保包含默认值）
    const getAllPersonList = computed(() =>
        personConfig.value.allPersonList.map(ensureDefaultValues)
    )
    // 获取未获此奖的人员名单（确保包含默认值）
    const getNotThisPrizePersonList = computed(() => {
        const currentPrize = usePrizeConfig().prizeConfig.currentPrize
        const data = personConfig.value.allPersonList.filter((item: IPersonConfig) => {
            return !item.prizeId.includes(currentPrize.id as string)
        })

        return data.map(ensureDefaultValues)
    })

    // 获取已中奖人员名单（确保包含默认值）
    const getAlreadyPersonList = computed(() => {
        return personConfig.value.allPersonList
            .filter((item: IPersonConfig) => {
                return item.isWin === true
            })
            .map(ensureDefaultValues)
    })
    // 获取中奖人员详情（确保包含默认值）
    const getAlreadyPersonDetail = computed(() =>
        personConfig.value.alreadyPersonList.map(ensureDefaultValues)
    )
    // 获取未中奖人员名单（确保包含默认值）
    const getNotPersonList = computed(() =>
        personConfig.value.allPersonList
            .filter((item: IPersonConfig) => {
                return item.isWin === false
            })
            .map(ensureDefaultValues)
    )
    // NOTE: action
    // 添加全部未中奖人员
    function addNotPersonList(personList: IPersonConfig[]) {
        if (personList.length <= 0) {
            return
        }
        personList.forEach((item: IPersonConfig) => {
            personConfig.value.allPersonList.push(item)
        })
        personDb.setAllData('allPersonList', personList)
    }
    // 添加数据
    function addOnePerson(person: IPersonConfig[]) {
        if (person.length <= 0) {
            return
        }
        if (person.length > 1) {
            console.warn('只支持添加单个用户')
            return
        }
        person.forEach((item: IPersonConfig) => {
            personConfig.value.allPersonList.push(item)
            personDb.setData('allPersonList', item)
        })
    }
    // 添加已中奖人员
    function addAlreadyPersonList(personList: IPersonConfig[], prize: IPrizeConfig | null) {
        if (personList.length <= 0) {
            return
        }
        personList.forEach((person: IPersonConfig) => {
            let updatedItem: IPersonConfig | null = null
            personConfig.value.allPersonList.forEach((item: IPersonConfig) => {
                if (item.id === person.id && prize != null) {
                    item.isWin = true
                    // 确保数组已初始化
                    if (!Array.isArray(item.prizeName))
                        item.prizeName = []
                    if (!Array.isArray(item.prizeTime))
                        item.prizeTime = []
                    if (!Array.isArray(item.prizeId))
                        item.prizeId = []

                    item.prizeName.push(prize.name)
                    item.prizeTime.push(dayjs(new Date()).format('YYYY-MM-DD HH:mm:ss'))
                    item.prizeId.push(prize.id as string)
                    updatedItem = item
                }
            })
            if (updatedItem) {
                personConfig.value.alreadyPersonList.push(toRaw(updatedItem))
                personDb.updateData('allPersonList', toRaw(updatedItem))
                personDb.putData('alreadyPersonList', toRaw(updatedItem))
            }
        })
        // 触发数组的响应性更新
        personConfig.value.allPersonList = [...personConfig.value.allPersonList]
    }
    // 从已中奖移动到未中奖
    function moveAlreadyToNot(person: IPersonConfig) {
        if (person.id === undefined || person.id == null) {
            return
        }
        const alreadyPersonListLength = personConfig.value.alreadyPersonList.length
        for (let i = 0; i < personConfig.value.allPersonList.length; i++) {
            if (person.id === personConfig.value.allPersonList[i].id) {
                personConfig.value.allPersonList[i].isWin = false
                personConfig.value.allPersonList[i].prizeName = []
                personConfig.value.allPersonList[i].prizeTime = []
                personConfig.value.allPersonList[i].prizeId = []
                personDb.updateData('allPersonList', toRaw(personConfig.value.allPersonList[i]))
                break
            }
        }
        const alreadyPersonListRaw = toRaw(personConfig.value.alreadyPersonList)
        for (let i = 0; i < alreadyPersonListLength; i++) {
            personConfig.value.alreadyPersonList = alreadyPersonListRaw.filter((item: IPersonConfig) =>
                item.id !== person.id,
            )
        }
        personDb.deleteData('alreadyPersonList', person)
        personConfig.value.allPersonList = [...personConfig.value.allPersonList]
    }
    // 删除指定人员
    function deletePerson(person: IPersonConfig) {
        if (person.id !== undefined || person.id != null) {
            const allPersonListRaw = toRaw(personConfig.value.allPersonList)
            const alreadyPersonListRaw = toRaw(personConfig.value.alreadyPersonList)
            personConfig.value.allPersonList = allPersonListRaw.filter((item: IPersonConfig) => item.id !== person.id)
            personConfig.value.alreadyPersonList = alreadyPersonListRaw.filter((item: IPersonConfig) => item.id !== person.id)
            personDb.deleteData('allPersonList', person)
            personDb.deleteData('alreadyPersonList', person)
        }
    }
    // 删除所有人员
    function deleteAllPerson() {
        personConfig.value.allPersonList = []
        personConfig.value.alreadyPersonList = []
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }

    // 删除所有人员
    function resetPerson() {
        personConfig.value.allPersonList = []
        personConfig.value.alreadyPersonList = []
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }
    // 重置已中奖人员
    async function resetAlreadyPerson() {
        // 把已中奖人员合并到未中奖人员，要验证是否已存在
        personConfig.value.allPersonList.forEach((item: IPersonConfig) => {
            item.isWin = false
            item.prizeName = []
            item.prizeTime = []
            item.prizeId = []
        })
        personConfig.value.alreadyPersonList = []
        const allPersonListRaw = toRaw(personConfig.value.allPersonList).map((item: IPersonConfig) => toRaw(item))

        // await personDb.deleteAll('allPersonList')
        await personDb.setAllData('allPersonList', allPersonListRaw)
        await personDb.deleteAll('alreadyPersonList')
        personConfig.value.allPersonList = [...personConfig.value.allPersonList]
    }
    function setDefaultPersonList() {
        personConfig.value.allPersonList = defaultPersonList.map((item: any) => {
            item.uuid = uuidv4()
            return item
        })
        personConfig.value.alreadyPersonList = []
        personDb.setAllData('allPersonList', defaultPersonList)
        personDb.deleteAll('alreadyPersonList')
    }
    // 重置所有配置
    function reset() {
        personConfig.value = {
            allPersonList: [] as IPersonConfig[],
            alreadyPersonList: [] as IPersonConfig[],
        }
        personDb.deleteAll('allPersonList')
        personDb.deleteAll('alreadyPersonList')
    }
    return {
        personConfig,
        getPersonConfig,
        getAllPersonList,
        getNotThisPrizePersonList,
        getAlreadyPersonList,
        getAlreadyPersonDetail,
        getNotPersonList,
        addNotPersonList,
        addOnePerson,
        addAlreadyPersonList,
        moveAlreadyToNot,
        deletePerson,
        deleteAllPerson,
        resetPerson,
        resetAlreadyPerson,
        setDefaultPersonList,
        reset,
    }
})
