import '../styles/tailwind.css'
import type { AppProps } from 'next/app'

import { i18n } from '@lingui/core'
import { I18nProvider } from '@lingui/react'
import { Analytics } from '@vercel/analytics/react'
import Head from 'next/head'
import { Suspense } from 'react'

import { messages } from '../locales/en/messages'
import { useTemporal } from '../shared/hooks/use-temporal'

// I18nProvider renders nothing until a locale is active, so activation must
// happen before any page renders — not just on pages that use translations.
i18n.load({
	en: messages,
})
i18n.activate('en')

const App = ({ Component, pageProps }: Readonly<AppProps>) => {
	return (
		<I18nProvider i18n={i18n}>
			<Head>
				<title>New tab</title>
				<link href="/favicon.png" rel="icon" />
			</Head>
			<Suspense>
				<Page Component={Component} pageProps={pageProps} />
			</Suspense>
			{process.env.NEXT_PUBLIC_WEATHER_PLEASE_BUILD_TARGET !== 'extension' ? (
				<Analytics />
			) : null}
		</I18nProvider>
	)
}

const Page = ({
	Component,
	pageProps,
}: Readonly<Pick<AppProps, 'Component' | 'pageProps'>>) => {
	if (!useTemporal()) throw new Error('Temporal is unavailable')

	return <Component {...pageProps} />
}

export default App
