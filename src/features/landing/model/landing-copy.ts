// Shared by the landing page and its Markdown version at /index.md.
export const HERO_COPY = {
	description:
		'Your local forecast and calendar on every new tab. Free and open source, with no accounts, ads, or tracking.',
	headline: ['Everything you need from a new tab.', 'Nothing you don’t.'],
} as const

export const CLOSING_COPY = {
	description:
		'Add Weather Please to Chrome for free and see your forecast and calendar on every new tab.',
	title: 'Get Weather Please',
} as const

export type FeatureSceneId =
	| 'alerts'
	| 'art'
	| 'calendar'
	| 'detail'
	| 'layouts'
	| 'occasions'
	| 'privacy'

export const FEATURE_SCENE_COPY = [
	{
		description:
			'Put your forecast beside the time, in a dock, or into a sentence. Or keep it down the side with your calendar.',
		id: 'layouts',
		label: 'Layouts',
		title: 'Five layouts to choose from',
	},
	{
		description:
			'Nine styles of art, drawn fresh each day. Pick the ones you like, and choose how vivid they look.',
		id: 'art',
		label: 'Daily art',
		title: 'A new background every day',
	},
	{
		description:
			'Holidays, meteor showers, solstices, eclipses, and more each have their own. You can turn any of them off.',
		id: 'occasions',
		label: 'Special occasions',
		title: 'A background for every occasion',
	},
	{
		description:
			'See upcoming events alongside your forecast. Connect your Outlook accounts and the Google Calendar for your Chrome profile.',
		hasGoogleApiDisclosure: true,
		id: 'calendar',
		label: 'Calendar',
		title: 'All your calendars in one place',
	},
	{
		description:
			'When extreme UV, heavy rain, or strong wind is on the way, an alert appears in the corner of your new tab.',
		id: 'alerts',
		label: 'Alerts',
		title: 'A heads-up before it hits',
	},
	{
		description:
			'Scroll down on any new tab for the next 24 hours of temperature, rain, wind, sun, and air quality.',
		id: 'detail',
		label: 'Hourly detail',
		title: 'Every hour, one scroll away',
	},
	{
		description:
			'Your location and calendar data go straight from your browser to the weather and calendar providers.',
		id: 'privacy',
		label: 'Privacy',
		title: 'Private by design',
	},
] as const satisfies ReadonlyArray<{
	description: string
	hasGoogleApiDisclosure?: boolean
	id: FeatureSceneId
	label: string
	title: string
}>
