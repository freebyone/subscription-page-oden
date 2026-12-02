import { Tabs } from '@mantine/core'
import { useClipboard } from '@mantine/hooks'
import { TSubscriptionPagePlatformKey } from '@remnawave/subscription-page-types'
import { type ReactNode, useState } from 'react'

import { useTranslation } from '@shared/hooks'
import { constructSubscriptionUrl } from '@shared/utils/construct-subscription-url'
import { TemplateEngine } from '@shared/utils/template-engine'

import { useAppConfig } from '@entities/app-config-store'
import { useSubscription } from '@entities/subscription-info-store'

interface IDownloadLink {
    label: string
    url: string
}

interface IPlatformInstructions {
    deepLinkTemplate?: string
    downloads: IDownloadLink[]
    label: string
}

interface IAppEntry {
    featured: boolean
    name: string
    platforms: Map<string, IPlatformInstructions>
}

interface IProps {
    openQr: (url: string) => void
    platform: TSubscriptionPagePlatformKey | undefined
}

interface IStepProps {
    children?: ReactNode
    number: number
    title: string
}

const SetupStep = ({ children, number, title }: IStepProps) => (
    <li className="step">
        <span aria-hidden="true" className="number">
            {number}
        </span>
        <h3>{title}</h3>
        {children}
    </li>
)

const appIcons = new Map([
    ['happ', '/assets/happ-logo.png'],
    ['incy', '/assets/incy-logo.png']
])

export const AppChooserWidget = ({ openQr, platform }: IProps) => {
    const { t, baseTranslations } = useTranslation()
    const { baseSettings, platforms } = useAppConfig()
    const { user } = useSubscription()
    const clipboard = useClipboard({ timeout: 2_000 })
    const [selectedApp, setSelectedApp] = useState<string | null>(null)
    const [selectedPlatform, setSelectedPlatform] = useState<string | undefined>(platform)

    const subscriptionUrl = constructSubscriptionUrl(window.location.href, user.shortUuid)
    const appsByName = new Map<string, IAppEntry>()

    for (const [platformKey, platformConfig] of Object.entries(platforms)) {
        if (!platformConfig) continue

        for (const app of platformConfig.apps) {
            const appKey = app.name.trim().toLowerCase()
            let entry = appsByName.get(appKey)
            if (!entry) {
                entry = { name: app.name, featured: false, platforms: new Map() }
                appsByName.set(appKey, entry)
            }

            entry.featured ||= app.featured
            const buttons = app.blocks.flatMap((block) => block.buttons)
            const downloads = new Map<string, IDownloadLink>()
            for (const button of buttons) {
                if (button.type === 'external' && !downloads.has(button.link)) {
                    downloads.set(button.link, { label: t(button.text), url: button.link })
                }
            }

            entry.platforms.set(platformKey, {
                deepLinkTemplate: buttons.find((button) => button.type === 'subscriptionLink')
                    ?.link,
                downloads: [...downloads.values()],
                label: t(platformConfig.displayName)
            })
        }
    }

    const visibleApps = [...appsByName].filter(([key, app]) => appIcons.has(key) || app.featured)
    const apps = visibleApps.length > 0 ? visibleApps : [...appsByName]
    if (apps.length === 0) return null

    const [appKey, app] =
        apps.find(([key]) => key === selectedApp) ??
        apps.find(
            ([key, entry]) => appIcons.has(key) && platform && entry.platforms.has(platform)
        ) ??
        apps.find(([key]) => appIcons.has(key)) ??
        apps[0]!

    const installedPlatform =
        (selectedPlatform && app.platforms.has(selectedPlatform) && selectedPlatform) ||
        (platform && app.platforms.has(platform) && platform) ||
        app.platforms.keys().next().value!
    const instructions = app.platforms.get(installedPlatform)!
    const deepLink = instructions.deepLinkTemplate
        ? TemplateEngine.formatWithMetaInfo(instructions.deepLinkTemplate, {
              username: user.username,
              subscriptionUrl
          })
        : undefined
    const canOpenApp = Boolean(deepLink && deepLink !== 'unknown' && !deepLink.includes('{{'))
    const canCopyLink = !baseSettings.hideGetLinkButton
    const isTv = installedPlatform === 'androidTV' || installedPlatform === 'appleTV'
    const manualLink = deepLink?.startsWith('happ://crypt') ? deepLink : subscriptionUrl

    return (
        <section aria-labelledby="guide-heading" className="card guide">
            <h2 id="guide-heading">{t({ ru: 'Как подключиться', en: 'How to connect' })}</h2>
            <Tabs
                classNames={{ tabLabel: 'client-label' }}
                onChange={(value) => {
                    clipboard.reset()
                    setSelectedApp(value)
                }}
                unstyled
                value={appKey}
            >
                <ol className="steps">
                    <SetupStep
                        number={1}
                        title={t({ ru: 'Выберите приложение', en: 'Choose an app' })}
                    >
                        <Tabs.List
                            aria-label={t({ ru: 'Выбор приложения', en: 'App selection' })}
                            className="client-tabs"
                        >
                            {apps.map(([key, entry]) => {
                                const icon = appIcons.get(key)
                                return (
                                    <Tabs.Tab className="client-tab" key={key} value={key}>
                                        {icon && (
                                            <img
                                                alt=""
                                                className="client-mark"
                                                height={28}
                                                src={icon}
                                                width={28}
                                            />
                                        )}
                                        {entry.name}
                                    </Tabs.Tab>
                                )
                            })}
                        </Tabs.List>
                    </SetupStep>
                </ol>

                <Tabs.Panel value={appKey}>
                    <ol className="steps" start={2}>
                        <SetupStep
                            number={2}
                            title={t({ ru: `Установите ${app.name}`, en: `Install ${app.name}` })}
                        >
                            <div
                                aria-label={t({ ru: 'Устройство', en: 'Device' })}
                                className="platforms"
                                role="group"
                            >
                                {[...app.platforms].map(([key, item]) => (
                                    <button
                                        aria-pressed={key === installedPlatform}
                                        className="platform"
                                        key={key}
                                        onClick={() => {
                                            clipboard.reset()
                                            setSelectedPlatform(key)
                                        }}
                                        type="button"
                                    >
                                        {item.label}
                                    </button>
                                ))}
                            </div>
                            <div className="downloads">
                                {instructions.downloads.map((download) => (
                                    <a
                                        className="button"
                                        href={download.url}
                                        key={download.url}
                                        rel="noopener noreferrer"
                                        target="_blank"
                                    >
                                        {download.label}
                                    </a>
                                ))}
                            </div>
                            <span className="install-note">
                                {isTv
                                    ? t({
                                          ru: `Найдите ${app.name} в магазине на телевизоре и установите приложение.`,
                                          en: `Find ${app.name} in your TV's store and install the app.`
                                      })
                                    : instructions.downloads.length > 0
                                      ? t({
                                            ru: 'Откройте магазин или установщик. После установки вернитесь на эту страницу.',
                                            en: 'Open the store or installer. Return to this page after installation.'
                                        })
                                      : t({
                                            ru: `Установите ${app.name} на выбранное устройство или перейдите к следующему шагу.`,
                                            en: `Install ${app.name} on this device or continue to the next step.`
                                        })}
                            </span>
                        </SetupStep>

                        <SetupStep
                            number={3}
                            title={t({ ru: 'Добавьте подписку', en: 'Add your subscription' })}
                        >
                            {canOpenApp && (
                                <>
                                    <p>
                                        {isTv
                                            ? t({
                                                  ru: 'Если страница открыта на телевизоре, нажмите кнопку импорта.',
                                                  en: 'If this page is open on the TV, press the import button.'
                                              })
                                            : t({
                                                  ru: `После установки нажмите кнопку и подтвердите открытие ${app.name} в браузере.`,
                                                  en: `After installing the app, press the button and allow your browser to open ${app.name}.`
                                              })}
                                    </p>
                                    <a className="button primary" href={deepLink}>
                                        {t({
                                            ru: `Добавить в ${app.name}`,
                                            en: `Add to ${app.name}`
                                        })}
                                    </a>
                                </>
                            )}

                            {canCopyLink && (
                                <details
                                    className="fallback"
                                    key={appKey + installedPlatform}
                                    open={!canOpenApp}
                                >
                                    <summary>
                                        {canOpenApp
                                            ? t({
                                                  ru: 'Приложение не открылось?',
                                                  en: 'App did not open?'
                                              })
                                            : t({ ru: 'Добавить вручную', en: 'Add manually' })}
                                    </summary>
                                    <p>
                                        {isTv
                                            ? t({
                                                  ru: 'Скопируйте ссылку и добавьте подписку по URL в приложении на телевизоре.',
                                                  en: 'Copy the link and add it by URL in the TV app.'
                                              })
                                            : t({
                                                  ru: `Скопируйте ссылку. В ${app.name} нажмите «+» и выберите импорт из буфера обмена.`,
                                                  en: `Copy the link. In ${app.name}, tap “+” and choose to import from the clipboard.`
                                              })}
                                    </p>
                                    <div className="actions">
                                        <button
                                            className="button"
                                            onClick={() => clipboard.copy(manualLink)}
                                            type="button"
                                        >
                                            {t(baseTranslations.copyLink)}
                                        </button>
                                        <button
                                            className="button"
                                            onClick={() => openQr(manualLink)}
                                            type="button"
                                        >
                                            {t({ ru: 'Показать QR', en: 'Show QR code' })}
                                        </button>
                                    </div>
                                    <div className="feedback" role="status">
                                        {clipboard.copied && t(baseTranslations.linkCopied)}
                                        {clipboard.error &&
                                            t({
                                                ru: 'Выделите ссылку и скопируйте её вручную.',
                                                en: 'Select the link and copy it manually.'
                                            })}
                                    </div>
                                    {clipboard.error && (
                                        <input
                                            aria-label={t(baseTranslations.getLink)}
                                            className="manual-link"
                                            readOnly
                                            value={manualLink}
                                        />
                                    )}
                                </details>
                            )}
                            {!canOpenApp && !canCopyLink && (
                                <p>
                                    {t({
                                        ru: 'Импорт на этом устройстве недоступен. Выберите другое устройство или приложение.',
                                        en: 'Import is unavailable on this device. Choose a different device or app.'
                                    })}
                                </p>
                            )}
                        </SetupStep>

                        <SetupStep number={4} title={t({ ru: 'Подключитесь', en: 'Connect' })}>
                            <p>
                                {t({
                                    ru: `В ${app.name} выберите сервер из подписки и нажмите кнопку подключения. Разрешите создание VPN-подключения, если устройство об этом попросит.`,
                                    en: `In ${app.name}, select a server from your subscription and press Connect. Allow the device to add a VPN connection if prompted.`
                                })}
                            </p>
                        </SetupStep>
                    </ol>
                </Tabs.Panel>
            </Tabs>
        </section>
    )
}
