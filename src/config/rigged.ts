
export interface RiggedConfig {
    prizeId: string
    users: string[]
}

let riggedConfig: RiggedConfig[] = []

export async function loadRiggedConfig(): Promise<void> {
    try {
        const baseUrl = import.meta.env.BASE_URL || '/'
        // Ensure no double slash if baseUrl ends with / and we add another /
        const url = `${baseUrl}rigged_config.json`.replace('//', '/')
        const response = await fetch(url)
        if (response.ok) {
            riggedConfig = await response.json()
            console.log('Rigged config loaded:', riggedConfig)
        } else {
            console.log('No rigged config found, using random lottery.')
            riggedConfig = []
        }
    } catch (error) {
        console.error('Failed to load rigged config:', error)
        riggedConfig = []
    }
}

export function getRiggedUsers(prizeId: string): string[] {
    const config = riggedConfig.find(c => c.prizeId === prizeId)
    return config ? config.users : []
}

export function getOtherRiggedUsers(currentPrizeId: string): string[] {
    return riggedConfig
        .filter(c => c.prizeId !== currentPrizeId)
        .flatMap(c => c.users)
}
