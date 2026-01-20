import type { IPersonConfig, EmployeeType, PositionLevel } from '@/types/storeType'
import i18n from '@/locales/i18n'

// 员工类型翻译映射
const employeeTypeMap: Record<EmployeeType | string, string> = {
    full_time: 'person.fullTime',
    intern: 'person.intern',
    consultant: 'person.consultant',
    guest: 'person.guest',
}

// 职位等级翻译映射
const positionLevelMap: Record<PositionLevel | string, string> = {
    staff: 'person.staff',
    manager: 'person.manager',
    director: 'person.director',
    executive: 'person.executive',
}

interface IColumnsProps {
    handleDeletePerson: (row: IPersonConfig) => void
}
export function tableColumns(props: IColumnsProps) {
    return [
        {
            label: i18n.global.t('data.number'),
            props: 'uid',
        },
        {
            label: i18n.global.t('data.name'),
            props: 'name',
        },
        {
            label: i18n.global.t('data.department'),
            props: 'department',
        },
        {
            label: i18n.global.t('person.subDepartment'),
            props: 'subDepartment',
            formatValue(row: IPersonConfig) {
                return row.subDepartment || '-'
            },
        },
        {
            label: i18n.global.t('data.avatar'),
            props: 'avatar',
            formatValue(row: any) {
                return row.avatar ? `<img src="${row.avatar}" alt="avatar" style="width: 50px; height: 50px;"/>` : '-'
            },
        },
        {
            label: i18n.global.t('data.identity'),
            props: 'identity',
        },
        {
            label: i18n.global.t('person.employeeType'),
            props: 'employeeType',
            formatValue(row: IPersonConfig) {
                const key = employeeTypeMap[row.employeeType] || employeeTypeMap.full_time
                return i18n.global.t(key)
            },
        },
        {
            label: i18n.global.t('person.positionLevel'),
            props: 'positionLevel',
            formatValue(row: IPersonConfig) {
                const key = positionLevelMap[row.positionLevel || 'staff']
                return i18n.global.t(key)
            },
        },
        // {
        //     label: i18n.global.t('person.joinDate'),
        //     props: 'joinDate',
        //     formatValue(row: IPersonConfig) {
        //         return row.joinDate || '-'
        //     },
        // },
        {
            label: i18n.global.t('data.isWin'),
            props: 'isWin',
            formatValue(row: IPersonConfig) {
                return row.isWin ? i18n.global.t('data.yes') : i18n.global.t('data.no')
            },
        },
        {
            label: i18n.global.t('data.operation'),
            actions: [
                {
                    label: i18n.global.t('data.delete'),
                    type: 'btn-error',
                    onClick: (row: IPersonConfig) => {
                        props.handleDeletePerson(row)
                    },
                },

            ],
        },
    ]
}
