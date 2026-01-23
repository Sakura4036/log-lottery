import type { IPersonConfig, IPrizeConfig, ILotteryRuleConfig, PrizeLevel, EmployeeType, PositionLevel } from '@/types/storeType'

/**
 * 随机获取数组中的n个元素
 */
function getRandomElements<T>(arr: T[], n: number): T[] {
    const result = [...arr]
    const count = Math.min(n, result.length)
    for (let i = 0; i < count; i++) {
        const j = Math.floor(Math.random() * (result.length - i)) + i
        ;[result[i], result[j]] = [result[j], result[i]]
    }
    return result.slice(0, count)
}

/**
 * 抽奖资格规则处理
 */
export function useLotteryEligibility() {
    /**
     * 根据资格规则过滤参与者
     * @param participants - 参与者列表
     * @param prize - 当前奖项
     * @param globalRules - 全局规则配置
     * @returns 过滤后的参与者列表
     */
    function filterEligibleParticipants(
        participants: IPersonConfig[],
        prize: IPrizeConfig,
        globalRules?: ILotteryRuleConfig,
    ): IPersonConfig[] {
        // 获取实际使用的规则：如果奖项没有指定规则，则使用基于奖项等级的默认规则
        const prizeRules = prize.eligibilityRules
        const hasCustomEmployeeTypes = prizeRules?.excludedEmployeeTypes && prizeRules.excludedEmployeeTypes.length > 0
        const hasCustomPositionLevels = prizeRules?.excludedPositionLevels && prizeRules.excludedPositionLevels.length > 0
        
        // 如果没有自定义规则，使用默认规则
        const defaultRules = getDefaultEligibilityRules(prize.level)
        const effectiveEmployeeTypes: EmployeeType[] = hasCustomEmployeeTypes 
            ? prizeRules!.excludedEmployeeTypes! 
            : defaultRules.excludedEmployeeTypes as EmployeeType[]
        const effectivePositionLevels: PositionLevel[] = hasCustomPositionLevels 
            ? prizeRules!.excludedPositionLevels! 
            : defaultRules.excludedPositionLevels as PositionLevel[]

        return participants.filter((person) => {
            // 0. 特等奖和一等奖，分公司人员排除 (硬性规则)
            const isSpecialOrFirst = prize.level === 'special' || prize.level === 'first'
            if (isSpecialOrFirst && globalRules?.branchDepartmentName) {
                const isBranchPerson = person.subDepartment === globalRules.branchDepartmentName || person.department === globalRules.branchDepartmentName
                if (isBranchPerson) {
                    return false
                }
            }

            // 1. 员工类型过滤
            if (globalRules?.enableEmployeeTypeFilter && effectiveEmployeeTypes.length > 0) {
                if (effectiveEmployeeTypes.includes(person.employeeType)) {
                    return false
                }
            }

            // 2. 职位等级过滤
            if (globalRules?.enablePositionLevelFilter && effectivePositionLevels.length > 0) {
                if (effectivePositionLevels.includes(person.positionLevel!)) {
                    return false
                }
            }

            // 3. 入职日期过滤（规则3：指定日期之后入职不参与）
            // 优先使用奖项自带的规则，如果没有则使用全局规则
            const effectiveMinJoinDate = prizeRules?.minJoinDate || (globalRules?.enableJoinDateFilter ? globalRules.minJoinDate : null)
            if (effectiveMinJoinDate && person.joinDate) {
                if (person.joinDate >= effectiveMinJoinDate) {
                    return false
                }
            }

            return true
        })
    }

    /**
     * 计算部门中奖比例并过滤（规则4：分公司比例不超过指定百分比）
     * @param candidates - 候选人列表
     * @param allWinners - 所有已中奖人员列表
     * @param allParticipants - 所有参与者列表（用于计算部门总人数）
     * @param department - 需要限制的部门名称
     * @param maxPercent - 最大百分比
     * @returns 过滤后的候选人列表
     */
    function filterByDepartmentLimit(
        candidates: IPersonConfig[],
        allWinners: IPersonConfig[],
        allParticipants: IPersonConfig[],
        department: string,
        maxPercent: number,
    ): IPersonConfig[] {
        // 统计该部门已中奖人数
        const departmentWinners = allWinners.filter(
            w => w.subDepartment === department || w.department === department,
        )
        const currentCount = departmentWinners.length

        // 统计该部门总人数
        const departmentTotal = allParticipants.filter(
            p => p.subDepartment === department || p.department === department,
        ).length

        // 如果该部门没有人，或者比例限制为0，则该部门全员排除
        if (departmentTotal === 0 || maxPercent <= 0) {
            return candidates.filter(
                p => p.subDepartment !== department && p.department !== department,
            )
        }

        // 修改比例计算逻辑：(分公司已中奖人数 / 分公司总人数) * 100
        const currentPercent = (currentCount / departmentTotal) * 100
        if (currentPercent >= maxPercent) {
            return candidates.filter(
                p => p.subDepartment !== department && p.department !== department,
            )
        }

        // 限制该部门候选人数量
        const departmentCandidates = candidates.filter(
            p => p.subDepartment === department || p.department === department,
        )
        const maxWinners = Math.floor(departmentTotal * (maxPercent / 100))
        const allowedCount = Math.max(0, maxWinners - currentCount)

        if (departmentCandidates.length > allowedCount) {
            const nonDepartmentCandidates = candidates.filter(
                p => p.subDepartment !== department && p.department !== department,
            )
            // 随机保留允许数量的该部门候选人
            const keptDepartmentCandidates = getRandomElements(
                departmentCandidates,
                allowedCount,
            )
            return [...nonDepartmentCandidates, ...keptDepartmentCandidates]
        }

        return candidates
    }

    /**
     * 获取奖项的默认资格规则
     * 默认规则：
     * - 三等奖：实习生、顾问不参与
     * - 二等奖：实习生、顾问、嘉宾不参与
     * - 一等奖：实习生、顾问、嘉宾不参与，负责人不参与
     * - 特等奖：实习生、顾问、嘉宾不参与，负责人不参与
     * @param prizeLevel - 奖项等级
     * @returns 默认的资格规则
     */
    function getDefaultEligibilityRules(prizeLevel: PrizeLevel) {
        // 特等奖：实习生、顾问、嘉宾不参与，高管、负责人不参与
        if (prizeLevel === 'special') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const, 'guest' as const],
                excludedPositionLevels: ['director' as const, 'executive' as const],
            }
        }
        // 一等奖：实习生、顾问、嘉宾不参与，高管、负责人不参与
        if (prizeLevel === 'first') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const, 'guest' as const],
                excludedPositionLevels: ['director' as const, 'executive' as const],
            }
        }
        // 二等奖：实习生、顾问、嘉宾不参与
        if (prizeLevel === 'second') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const, 'guest' as const],
                excludedPositionLevels: [],
            }
        }
        // 三等奖：实习生、顾问不参与
        if (prizeLevel === 'third') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const],
                excludedPositionLevels: [],
            }
        }
        // 其他奖项：无默认限制
        return {
            excludedEmployeeTypes: [],
            excludedPositionLevels: [],
        }
    }

    return {
        filterEligibleParticipants,
        filterByDepartmentLimit,
        getDefaultEligibilityRules,
    }
}
