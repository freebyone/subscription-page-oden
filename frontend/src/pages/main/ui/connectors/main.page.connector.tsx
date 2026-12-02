import { useOs } from '@mantine/hooks'
import { TSubscriptionPagePlatformKey } from '@remnawave/subscription-page-types'

import { LoadingScreen } from '@shared/ui'

import { useAppConfig, useIsConfigLoaded } from '@entities/app-config-store'
import { useSubscriptionInfoStoreInfo } from '@entities/subscription-info-store'

import { MainPageComponent } from '../components/main.page.component'

function osToPlatform(os: string): TSubscriptionPagePlatformKey | undefined {
    switch (os) {
        case 'android':
            return 'android'
        case 'ios':
            return 'ios'
        case 'linux':
            return 'linux'
        case 'macos':
            return 'macos'
        case 'windows':
            return 'windows'
        default:
            return undefined
    }
}

export const MainPageConnector = () => {
    const { subscription } = useSubscriptionInfoStoreInfo()
    const config = useAppConfig()
    const os = useOs({ getValueInEffect: false })

    const isConfigLoaded = useIsConfigLoaded()

    if (!isConfigLoaded || !subscription || !config) return <LoadingScreen height="100vh" />

    return <MainPageComponent platform={osToPlatform(os)} />
}
