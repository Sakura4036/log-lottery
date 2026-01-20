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

export interface IPersonConfig {
    id: number
    uid: string
    uuid: string
    name: string
    department: string
    identity: string
    avatar: string
    isWin: boolean
    x: number
    y: number
    createTime: string
    updateTime: string
    prizeName: string[]
    prizeId: string[]
    prizeTime: string[]
    // 新增：抽奖资格相关字段
    employeeType: EmployeeType      // 员工类型
    positionLevel?: PositionLevel   // 职位等级
    joinDate?: string               // 入职日期 YYYY-MM-DD
    subDepartment?: string          // 子部门/分公司
}
export interface Separate {
    id: string
    count: number
    isUsedCount: number
}
export interface IPrizeConfig {
    id: number | string
    name: string
    sort: number
    isAll: boolean
    count: number
    isUsedCount: number
    picture: {
        id: string
        name: string
        url: string | Blob | ArrayBuffer
    }
    separateCount: {
        enable: boolean
        countList: Separate[]
    }
    desc: string
    isShow: boolean
    isUsed: boolean
    frequency: number
    // 新增：奖项等级
    level: PrizeLevel
    // 新增：资格规则
    eligibilityRules?: {
        excludedEmployeeTypes?: EmployeeType[]
        excludedPositionLevels?: PositionLevel[]
        minJoinDate?: string
    }
}
export interface IMusic {
    id: string
    name: string
    url: string | Blob | ArrayBuffer
}

export interface IImage {
    id: string
    name: string
    url: string | Blob | ArrayBuffer
}

// 抽奖规则配置
export interface ILotteryRuleConfig {
    enableEmployeeTypeFilter: boolean      // 启用员工类型过滤
    enablePositionLevelFilter: boolean     // 启用职位等级过滤
    enableJoinDateFilter: boolean          // 启用入职日期过滤
    enableDepartmentLimit: boolean         // 启用部门比例限制
    departmentLimitPercent: number         // 部门比例上限（%）
    minJoinDate?: string                   // 最晚入职日期
    branchDepartmentName?: string          // 分公司名称（用于匹配）
}

// 全局配置扩展
export interface IGlobalConfig {
    rowCount: number
    isSHowPrizeList: boolean
    isShowAvatar: boolean
    topTitle: string
    language: string
    definiteTime: number | null
    winMusic: boolean
    theme: any
    musicList: IMusic[]
    imageList: IImage[]
    // 新增：抽奖规则配置
    lotteryRules?: ILotteryRuleConfig
}
