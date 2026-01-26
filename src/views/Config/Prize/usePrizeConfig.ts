import type { Ref } from 'vue'
import type { EmployeeType, IPrizeConfig, PositionLevel, PrizeLevel } from '@/types/storeType'
import localforage from 'localforage'
import { cloneDeep } from 'lodash-es'
import { storeToRefs } from 'pinia'
import { inject, onMounted, ref, watch } from 'vue'
import { useToast } from 'vue-toast-notification'
import * as XLSX from 'xlsx'
import { loadingKey } from '@/components/Loading'
import i18n from '@/locales/i18n'
import useStore from '@/store'
import { readFileBinary, readLocalFileAsArraybuffer } from '@/utils/file'
import ImportExcelWorker from './importExcel.worker?worker'

// Excel header mappings
const headerMappingEn = {
    'Prize ID': 'id',
    'Prize Name': 'name',
    'Winner Count': 'count',
    'Prize Level': 'level',
    'Full Participation': 'isAll',
    'Excluded Employee Types': 'excludedEmployeeTypes',
    'Excluded Position Levels': 'excludedPositionLevels',
}

const headerMappingZhCn = {
    '奖项ID': 'id',
    '奖项名称': 'name',
    '中奖人数': 'count',
    '奖项等级': 'level',
    '全员参与': 'isAll',
    '排除员工类型': 'excludedEmployeeTypes',
    '排除职位等级': 'excludedPositionLevels',
}

export function usePrizeConfig({ importFileRef }: { importFileRef?: Ref<HTMLInputElement> } = {}) {
    const toast = useToast()
    const loading = inject(loadingKey)
    const baseUrl = import.meta.env.BASE_URL.replace('./', '/')
    const worker: Worker | null = new ImportExcelWorker()
    const imageDbStore = localforage.createInstance({
        name: 'imgStore',
    })
    const prizeConfig = useStore().prizeConfig
    const globalConfig = useStore().globalConfig
    const { getPrizeConfig: localPrizeList, getCurrentPrize: currentPrize } = storeToRefs(prizeConfig)

    const { getImageList: localImageList } = storeToRefs(globalConfig)
    const imgList = ref<any[]>([])

    const prizeList = ref(cloneDeep(localPrizeList.value))
    const selectedPrize = ref<IPrizeConfig | null>()

    function selectPrize(item: IPrizeConfig) {
        selectedPrize.value = item
        selectedPrize.value.isUsedCount = 0
        selectedPrize.value.isUsed = false

        if (selectedPrize.value.separateCount.countList.length > 1) {
            return
        }
        selectedPrize.value.separateCount = {
            enable: true,
            countList: [
                {
                    id: '0',
                    count: item.count,
                    isUsedCount: 0,
                },
            ],
        }
    }

    function changePrizeStatus(item: IPrizeConfig) {
        item.isUsed ? item.isUsedCount = 0 : item.isUsedCount = item.count
        item.separateCount.countList = []
        item.isUsed = !item.isUsed
    }

    function changePrizePerson(item: IPrizeConfig) {
        let indexPrize = -1
        for (let i = 0; i < prizeList.value.length; i++) {
            if (prizeList.value[i].id === item.id) {
                indexPrize = i
                break
            }
        }
        if (indexPrize > -1) {
            prizeList.value[indexPrize].separateCount.countList = []
            prizeList.value[indexPrize].isUsed ? prizeList.value[indexPrize].isUsedCount = prizeList.value[indexPrize].count : prizeList.value[indexPrize].isUsedCount = 0
        }
    }
    function submitData(value: any) {
        selectedPrize.value!.separateCount.countList = value
        selectedPrize.value = null
    }

    async function getImageDbStore() {
        const keys = await imageDbStore.keys()
        if (keys.length > 0) {
            imageDbStore.iterate((value, key) => {
                imgList.value.push({
                    key,
                    value,
                })
            })
        }
    }

    function delItem(item: IPrizeConfig) {
        const index = prizeList.value.findIndex(p => p.id === item.id)
        if (index > -1) {
            prizeList.value.splice(index, 1)
            toast.success(i18n.global.t('error.deleteSuccess'))
        }
    }
    // 奖项等级权重映射（用于排序）
    const prizeLevelOrder: Record<PrizeLevel, number> = {
        special: 1,
        first: 2,
        second: 3,
        third: 4,
        other: 5,
    }

    function sortByLevelAsc() {
        prizeList.value.sort((a, b) => prizeLevelOrder[a.level] - prizeLevelOrder[b.level])
        toast.success(i18n.global.t('error.success'))
    }

    function sortByLevelDesc() {
        prizeList.value.sort((a, b) => prizeLevelOrder[b.level] - prizeLevelOrder[a.level])
        toast.success(i18n.global.t('error.success'))
    }

    function addPrize() {
        const defaultPrizeCOnfig: IPrizeConfig = {
            id: new Date().getTime().toString(),
            name: i18n.global.t('data.prizeName'),
            sort: 0,
            isAll: false,
            count: 1,
            isUsedCount: 0,
            picture: {
                id: '',
                name: '',
                url: '',
            },
            separateCount: {
                enable: false,
                countList: [],
            },
            desc: '',
            isUsed: false,
            isShow: true,
            frequency: 1,
            level: 'other' as PrizeLevel,
            eligibilityRules: {
                excludedEmployeeTypes: [],
                excludedPositionLevels: [],
            },
        }
        prizeList.value.push(defaultPrizeCOnfig)
        toast.success(i18n.global.t('error.success'))
    }
    function resetDefault() {
        prizeConfig.resetDefault()
        prizeList.value = cloneDeep(localPrizeList.value)
        toast.success(i18n.global.t('error.success'))
    }
    async function delAll() {
        prizeList.value = []
        toast.success(i18n.global.t('error.success'))
    }

    // === Import/Export functions ===

    async function getPrizeTemplateContent() {
        const locale = i18n.global.locale.value
        if (locale === 'zhCn') {
            return await readLocalFileAsArraybuffer(`${baseUrl}prizeTemplate-zhCn.xlsx`)
        }
        else {
            return await readLocalFileAsArraybuffer(`${baseUrl}prizeTemplate-en.xlsx`)
        }
    }

    function sendWorkerMessage(message: any) {
        if (worker) {
            worker.postMessage(message)
        }
    }

    async function startWorker(data: string) {
        loading?.show()
        sendWorkerMessage({ type: 'start', data, templateData: await getPrizeTemplateContent() })
    }

    function parseImportedRow(row: Record<string, any>): IPrizeConfig {
        const locale = i18n.global.locale.value
        const mapping = locale === 'zhCn' ? headerMappingZhCn : headerMappingEn

        const getValue = (key: string) => {
            for (const [header, field] of Object.entries(mapping)) {
                if (field === key && row[header] !== undefined) {
                    return row[header]
                }
            }
            return undefined
        }

        const name = getValue('name') || i18n.global.t('data.prizeName')
        const count = Number(getValue('count')) || 1
        const level = (getValue('level') || 'other') as PrizeLevel
        const isAllValue = getValue('isAll')
        const isAll = isAllValue === true || isAllValue === 'true' || isAllValue === '是' || isAllValue === 'yes'

        const excludedEmployeeTypesStr = getValue('excludedEmployeeTypes') || ''
        const excludedPositionLevelsStr = getValue('excludedPositionLevels') || ''

        const excludedEmployeeTypes: EmployeeType[] = excludedEmployeeTypesStr
            ? excludedEmployeeTypesStr.split(',').map((s: string) => s.trim()).filter(Boolean)
            : []
        const excludedPositionLevels: PositionLevel[] = excludedPositionLevelsStr
            ? excludedPositionLevelsStr.split(',').map((s: string) => s.trim()).filter(Boolean)
            : []

        return {
            id: getValue('id') || new Date().getTime().toString() + Math.random().toString(36).substr(2, 9),
            name,
            sort: 0,
            isAll,
            count,
            isUsedCount: 0,
            picture: { id: '', name: '', url: '' },
            separateCount: { enable: false, countList: [] },
            desc: '',
            isUsed: false,
            isShow: true,
            frequency: 1,
            level,
            eligibilityRules: {
                excludedEmployeeTypes,
                excludedPositionLevels,
            },
        }
    }

    async function handleImportFile(e: Event) {
        if (worker) {
            worker.onmessage = (event) => {
                if (event.data.type === 'done') {
                    const importedData = event.data.data as Record<string, any>[]
                    const parsedPrizes = importedData.map(parseImportedRow)
                    prizeList.value = parsedPrizes
                    toast.success(i18n.global.t('error.importSuccess'))
                    clearFileInput()
                }
                if (event.data.type === 'error') {
                    if (event.data.message === 'not right template') {
                        toast.error(i18n.global.t('error.excelFileError'))
                    }
                    else {
                        toast.error(event.data.message || i18n.global.t('error.importFail'))
                    }
                }
                loading?.hide()
            }
        }
        const file = ((e.target as HTMLInputElement).files as FileList)[0]
        if (!file)
            return
        const dataBinary = await readFileBinary(file)
        startWorker(dataBinary)
    }

    function clearFileInput() {
        if (importFileRef?.value) {
            importFileRef.value.value = ''
        }
    }

    function downloadTemplate() {
        const templateFileName = i18n.global.t('data.prizeXlsxName')
        const fileUrl = `${baseUrl}${templateFileName}`
        fetch(fileUrl)
            .then(res => res.blob())
            .then((blob) => {
                const url = window.URL.createObjectURL(blob)
                const a = document.createElement('a')
                a.href = url
                a.download = templateFileName
                a.click()
                toast.success(i18n.global.t('error.downloadSuccess'))
            })
    }

    function exportData() {
        const locale = i18n.global.locale.value
        const isZhCn = locale === 'zhCn'

        const data = prizeList.value.map((prize) => {
            const excludedEmployeeTypes = prize.eligibilityRules?.excludedEmployeeTypes?.join(',') || ''
            const excludedPositionLevels = prize.eligibilityRules?.excludedPositionLevels?.join(',') || ''
            const isAllStr = isZhCn ? (prize.isAll ? '是' : '否') : prize.isAll

            if (isZhCn) {
                return {
                    '奖项ID': prize.id,
                    '奖项名称': prize.name,
                    '中奖人数': prize.count,
                    '奖项等级': prize.level,
                    '全员参与': isAllStr,
                    '排除员工类型': excludedEmployeeTypes,
                    '排除职位等级': excludedPositionLevels,
                }
            }
            else {
                return {
                    'Prize ID': prize.id,
                    'Prize Name': prize.name,
                    'Winner Count': prize.count,
                    'Prize Level': prize.level,
                    'Full Participation': isAllStr,
                    'Excluded Employee Types': excludedEmployeeTypes,
                    'Excluded Position Levels': excludedPositionLevels,
                }
            }
        })

        if (data.length > 0) {
            const ws = XLSX.utils.json_to_sheet(data)
            const wb = XLSX.utils.book_new()
            XLSX.utils.book_append_sheet(wb, ws, 'Sheet1')
            XLSX.writeFile(wb, isZhCn ? '奖项配置.xlsx' : 'prize_config.xlsx')
            toast.success(i18n.global.t('error.success'))
        }
    }

    onMounted(() => {
        getImageDbStore()
    })
    watch(() => prizeList.value, (val: IPrizeConfig[]) => {
        prizeConfig.setPrizeConfig(val)
    }, { deep: true })

    return {
        addPrize,
        resetDefault,
        delAll,
        delItem,
        prizeList,
        currentPrize,
        selectedPrize,
        submitData,
        changePrizePerson,
        changePrizeStatus,
        selectPrize,
        localImageList,
        // Import/Export
        handleImportFile,
        downloadTemplate,
        exportData,
        sortByLevelAsc,
        sortByLevelDesc,
    }
}
