// The soundtrack is one unbroken stretch of the song: its last two phrases of
// eight bars, from the kick that leads in to the final note. Every time below is
// in the song, taken from its own drum hits.
export const SONG = { from: 82.11, to: 122.4 }
// Before the song, its first beat swells up in reverse over a dark screen. It
// lasts one beat, rounded to whole frames.
export const LEAD = 38 / 60
// The last title stays up a little after the song has ended.
export const LENGTH = LEAD + SONG.to - SONG.from + 1.4

const at = (songTime) => LEAD + songTime - SONG.from
// Quick runs get equal time each, which matters more than landing on every hit.
const spread = (from, step, count) =>
	Array.from({ length: count }, (_, i) => at(from + i * step))

// oxlint-disable perfectionist/sort-objects -- these are in the order they happen
export const CUE = {
	// First phrase: the opening line, the logo, the calendar, and the layouts.
	open: [82.11, 82.455, 82.801].map(at),
	openAnswer: [83.605, 84.037, 84.346].map(at),
	earth: at(85.016),
	logo: at(85.657),
	logoWord: at(85.985),
	day: at(87.577),
	dayText: [at(88.2), at(88.87)],
	calendar: at(90.746),
	calendarText: [at(90.746), at(91.089)],
	layouts: spread(92.7, 0.95, 5),
	// Three scenes, each melting into the next, then all of them.
	scenes: spread(97.763, 1.48, 3),
	sceneText: at(97.763),
	sceneWords: [98.1, 99.4, 100.88].map(at),
	pull: at(102.2),
	// Second phrase: the music thins out, then the daily art starts on the drop.
	alert: at(104.938),
	alertOpens: at(105.588),
	alertText: at(105.9),
	art: spread(108.182, 1, 7),
	artText: [at(108.182), at(108.799)],
	end: at(115.278),
	endWord: at(115.647),
	endFacts: [115.968, 116.584, 117.27, 117.947].map(at),
	endAddress: at(118.615),
}
// oxlint-enable perfectionist/sort-objects

// The wall of scenes, by column and row. FLIGHT fills the screen one at a time,
// then the camera pulls back from the last, which is in the middle of the wall.
export const WALL = [
	[
		'lyrids',
		'earth-day',
		'eid-al-fitr',
		'halloween',
		'hanukkah',
		'perseids',
		'total-lunar-eclipse',
	],
	[
		'lunar-new-year',
		'autumn-equinox',
		'easter',
		'spring-equinox',
		'valentines-day',
		'new-years-day',
		'winter-solstice-south',
	],
	[
		'total-solar-eclipse',
		'eid-al-adha',
		'christmas-day',
		'fireworks',
		'diwali',
		'holi',
		'geminids',
	],
	[
		'orionids',
		'winter-solstice',
		'summer-solstice',
		'day-of-the-dead',
		'event-horizon-day',
		'christmas-day-south',
		'leonids',
	],
	[
		'new-years-eve',
		'eta-aquariids',
		'quadrantids',
		'summer-solstice-south',
		'autumn-equinox-south',
		'spring-equinox-south',
		'earth-day',
	],
]
export const FLIGHT = [
	['spring-equinox', 'spring.'],
	['christmas-day', 'Christmas.'],
	['fireworks', 'New Year’s.'],
]

// In alphabetical order, as on the website.
export const LAYOUTS = [
	['caption', 'Caption'],
	['clock', 'Clock'],
	['dock', 'Dock'],
	['soft-edge', 'Soft edge'],
	['tiles', 'Tiles'],
]

// A week of daily art, as the app draws it on those dates.
export const ART_WEEK = [
	['aperture', '2027-05-03'],
	['ink-in-water', '2027-07-05'],
	['aurora', '2027-05-06'],
	['silk', '2027-04-09'],
	['agate', '2027-08-03'],
	['nebula', '2027-05-17'],
	['cut-paper', '2027-04-11'],
]
