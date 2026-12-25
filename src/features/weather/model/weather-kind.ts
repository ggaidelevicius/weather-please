export type WeatherKind =
	| 'clear'
	| 'cloudy'
	| 'drizzle'
	| 'fair'
	| 'fog'
	| 'partly-cloudy'
	| 'rain'
	| 'showers'
	| 'snow'
	| 'storm'

export const getWeatherKind = (code: number): WeatherKind =>
	KIND_BY_CODE[code] ?? 'fair'

const KIND_BY_CODE: Record<number, WeatherKind> = {
	0: 'clear',
	1: 'fair',
	2: 'partly-cloudy',
	3: 'cloudy',
	45: 'fair', // the forecast reports fog far too often, so tiles also treat it as mainly clear
	48: 'fog',
	51: 'drizzle',
	53: 'drizzle',
	55: 'drizzle',
	56: 'drizzle',
	57: 'drizzle',
	61: 'showers',
	63: 'rain',
	65: 'rain',
	66: 'showers',
	67: 'rain',
	71: 'snow',
	73: 'snow',
	75: 'snow',
	77: 'snow',
	80: 'showers',
	81: 'rain',
	82: 'rain',
	85: 'snow',
	86: 'snow',
	95: 'storm',
	96: 'storm',
	99: 'storm',
}
