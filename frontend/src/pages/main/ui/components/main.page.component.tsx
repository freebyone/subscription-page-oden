import { useClipboard } from '@mantine/hooks'
import { TSubscriptionPagePlatformKey } from '@remnawave/subscription-page-types'
import { AppChooserWidget } from '@widgets/main'
import { useRef, useState } from 'react'
import { renderSVG } from 'uqr'

import { useTranslation } from '@shared/hooks'
import { LanguagePicker } from '@shared/ui/language-picker/language-picker.shared'
import { formatDate } from '@shared/utils/config-parser'
import { constructSubscriptionUrl } from '@shared/utils/construct-subscription-url'

import { useAppConfig, useAppConfigStoreActions } from '@entities/app-config-store'
import { useSubscription } from '@entities/subscription-info-store'

import './subscription-page.css'

interface IMainPageComponentProps {
    platform: TSubscriptionPagePlatformKey | undefined
}

export const MainPageComponent = ({ platform }: IMainPageComponentProps) => {
    const { brandingSettings, baseSettings, locales, uiConfig } = useAppConfig()
    const { user } = useSubscription()
    const { t, currentLang, baseTranslations } = useTranslation()
    const { setLanguage } = useAppConfigStoreActions()
    const [theme, setTheme] = useState<'dark' | 'light'>('dark')
    const [qrImage, setQrImage] = useState('')
    const qrDialog = useRef<HTMLDialogElement>(null)
    const clipboard = useClipboard({ timeout: 2_000 })
    const subscriptionUrl = constructSubscriptionUrl(window.location.href, user.shortUuid)
    const active = user.userStatus === 'ACTIVE'

    const openQr = (url: string) => {
        setQrImage(
            'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(renderSVG(url, { border: 4 }))
        )
        qrDialog.current?.showModal()
    }

    return (
        <div className="oden-page" data-theme={theme}>
            <div className="shell">
                <header className="topbar">
                    <div className="brand">
                        <img
                            alt=""
                            className="brand-mark"
                            height={38}
                            src="/assets/oden-logo.jpg"
                            width={38}
                        />
                        {brandingSettings.title}
                    </div>
                    <div className="header-actions">
                        {locales.length > 1 && (
                            <LanguagePicker
                                currentLang={currentLang}
                                locales={locales}
                                onLanguageChange={setLanguage}
                            />
                        )}
                        <div className="header-tools">
                            <a
                                className="button"
                                href={brandingSettings.supportUrl}
                                rel="noopener noreferrer"
                                target="_blank"
                            >
                                {t({ ru: 'Поддержка', en: 'Support' })}
                            </a>
                            <label className="theme-switch">
                                <input
                                    aria-label={t({ ru: 'Светлая тема', en: 'Light theme' })}
                                    checked={theme === 'light'}
                                    onChange={(event) =>
                                        setTheme(event.currentTarget.checked ? 'light' : 'dark')
                                    }
                                    role="switch"
                                    type="checkbox"
                                />
                                <span aria-hidden="true" className="theme-track">
                                    <span>☾</span>
                                    <span>☀</span>
                                </span>
                            </label>
                        </div>
                    </div>
                </header>

                <div className="hero">
                    <h1>{t({ ru: 'Ваша подписка', en: 'Your subscription' })}</h1>
                    <p>
                        {t({
                            ru: 'Подключите VPN на телефоне, компьютере или телевизоре.',
                            en: 'Set up the VPN on your phone, computer, or TV.'
                        })}
                    </p>
                </div>

                <div className="dashboard">
                    <div className="sidebar">
                        <section aria-labelledby="subscription-heading" className="card">
                            <div className="card-head">
                                <h2 id="subscription-heading">
                                    {t({ ru: 'Подписка', en: 'Subscription' })}
                                </h2>
                                <span className={active ? 'status' : 'status inactive'}>
                                    {t(
                                        active ? baseTranslations.active : baseTranslations.inactive
                                    )}
                                </span>
                            </div>
                            {uiConfig.subscriptionInfoBlockType !== 'hidden' && (
                                <dl>
                                    <div>
                                        <dt>{t(baseTranslations.name)}</dt>
                                        <dd>{user.username}</dd>
                                    </div>
                                    <div>
                                        <dt>{t(baseTranslations.expires)}</dt>
                                        <dd>
                                            {formatDate(
                                                user.expiresAt,
                                                currentLang,
                                                baseTranslations
                                            )}
                                        </dd>
                                    </div>
                                </dl>
                            )}
                        </section>
                        {!baseSettings.hideGetLinkButton && (
                            <section aria-labelledby="share-heading" className="card share">
                                <h2 id="share-heading">
                                    {t({ ru: 'Другое устройство', en: 'Another device' })}
                                </h2>
                                <p className="secondary">
                                    {t({
                                        ru: 'Скопируйте ссылку или отсканируйте QR-код на другом устройстве.',
                                        en: 'Copy the link or scan the QR code on another device.'
                                    })}
                                </p>
                                <input
                                    aria-label={t(baseTranslations.getLink)}
                                    readOnly
                                    value={subscriptionUrl}
                                />
                                <div className="actions">
                                    <button
                                        className="button"
                                        onClick={() => clipboard.copy(subscriptionUrl)}
                                        type="button"
                                    >
                                        {t(baseTranslations.copyLink)}
                                    </button>
                                    <button
                                        className="button"
                                        onClick={() => openQr(subscriptionUrl)}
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
                            </section>
                        )}
                    </div>

                    <AppChooserWidget openQr={openQr} platform={platform} />
                </div>
            </div>

            {!baseSettings.hideGetLinkButton && (
                <dialog aria-labelledby="qr-title" ref={qrDialog}>
                    <h2 id="qr-title">
                        {t({ ru: 'QR-код подписки', en: 'Subscription QR code' })}
                    </h2>
                    {qrImage && (
                        <img
                            alt={t(baseTranslations.scanQrCode)}
                            className="qr-image"
                            height={208}
                            src={qrImage}
                            width={208}
                        />
                    )}
                    <p>{t(baseTranslations.scanQrCodeDescription)}</p>
                    <form method="dialog">
                        <button className="button" type="submit">
                            {t({ ru: 'Закрыть', en: 'Close' })}
                        </button>
                    </form>
                </dialog>
            )}
        </div>
    )
}
