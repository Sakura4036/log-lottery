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
            if (globalRules?.enableJoinDateFilter && globalRules.minJoinDate && person.joinDate) {
                if (person.joinDate > globalRules.minJoinDate) {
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
     * @param department - 需要限制的部门名称
     * @param maxPercent - 最大百分比
     * @returns 过滤后的候选人列表
     */
    function filterByDepartmentLimit(
        candidates: IPersonConfig[],
        allWinners: IPersonConfig[],
        department: string,
        maxPercent: number,
    ): IPersonConfig[] {
        // 统计该部门已中奖人数
        const departmentWinners = allWinners.filter(
            w => w.subDepartment === department || w.department === department,
        )
        const currentCount = departmentWinners.length
        const totalCount = allWinners.length

        // 如果还没有任何人中奖，不限制
        if (totalCount === 0)
            return candidates

        const maxCount = Math.floor(totalCount * (maxPercent / 100))

        // 如果已达上限，移除该部门候选人
        if (currentCount >= maxCount) {
            return candidates.filter(
                p => p.subDepartment !== department && p.department !== department,
            )
        }

        // 限制该部门候选人数量
        const departmentCandidates = candidates.filter(
            p => p.subDepartment === department || p.department === department,
        )
        const allowedCount = Math.max(0, maxCount - currentCount)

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
        // 特等奖：实习生、顾问、嘉宾不参与，负责人不参与
        if (prizeLevel === 'special') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const, 'guest' as const],
                excludedPositionLevels: ['director' as const],
            }
        }
        // 一等奖：实习生、顾问、嘉宾不参与，负责人不参与
        if (prizeLevel === 'first') {
            return {
                excludedEmployeeTypes: ['intern' as const, 'consultant' as const, 'guest' as const],
                excludedPositionLevels: ['director' as const],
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
