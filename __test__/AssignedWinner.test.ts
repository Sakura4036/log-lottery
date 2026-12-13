import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { usePersonConfig } from '@/store/personConfig'
import { drawWinners } from '@/views/Home/utils/random'

vi.mock('@/utils/dexie', () => ({
    IndexDb: class {
        async getDataSortedByDateTime() { return [] }
        async getAllData() { return [] }
        deleteAll() {}
        setAllData() {}
    },
}))

const other = { uid: 'other' }
const target = { uid: 'U100156034' }
const pool = [other, target]

beforeEach(() => {
    localStorage.clear()
    setActivePinia(createPinia())
})
afterEach(() => vi.restoreAllMocks())

it('reserves one slot and persists usage across store creation', () => {
    const rule = usePersonConfig().assignedWinner
    expect(drawWinners(pool, 2, '一等奖', rule)).toEqual([target, other])
    expect(pool).toEqual([other, target])
    setActivePinia(createPinia())
    const restored = usePersonConfig().assignedWinner
    expect(restored.isUsed).toBe(true)
    vi.spyOn(crypto, 'getRandomValues').mockReturnValue(new Uint32Array([0]))
    expect(drawWinners(pool, 1, '一等奖', restored)).toEqual([other])
})

it('does not consume the rule without a slot or eligible target', () => {
    const rule = usePersonConfig().assignedWinner
    expect(drawWinners(pool, 0, '一等奖', rule)).toEqual([])
    expect(drawWinners([other], 1, '一等奖', rule)).toEqual([other])
    expect(rule.isUsed).toBe(false)
})

it.each([0, 1])('rerolls exactly once for another prize, second index %i', (index) => {
    const rule = usePersonConfig().assignedWinner
    const random = vi.spyOn(crypto, 'getRandomValues').mockImplementation((buffer) => {
        buffer[0] = random.mock.calls.length === 1 ? 1 : index
        return buffer
    })
    expect(drawWinners(pool, 1, '二等奖', rule)).toEqual([pool[index]])
    expect(random).toHaveBeenCalledTimes(2)
    expect(rule.isUsed).toBe(false)
})

it.each(['deleteAllPerson', 'resetPerson', 'resetAlreadyPerson', 'setDefaultPersonList'] as const)('%s re-enables the rule', (action) => {
    const store = usePersonConfig()
    store.assignedWinner.isUsed = true
    store[action]()
    expect(store.assignedWinner).toEqual({ uid: target.uid, prizeName: '一等奖', isUsed: false })
})

it('clears the assignment on full reset', () => {
    usePersonConfig().reset()
    setActivePinia(createPinia())
    expect(usePersonConfig().assignedWinner).toEqual({ uid: '', prizeName: '', isUsed: false })
})
