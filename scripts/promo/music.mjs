import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'

// Cuts the soundtrack: node scripts/promo/music.mjs "path/to/song.wav"
import { WORK } from './app.mjs'
import { LEAD, LENGTH, SONG } from './cues.js'
const [song] = process.argv.slice(2)
if (!song) {
	console.error('Usage: node scripts/promo/music.mjs "path/to/song.wav"')
	process.exit(1)
}
mkdirSync(WORK, { recursive: true })
const songLength = SONG.to - SONG.from
const run = (command, args) => {
	const { status } = spawnSync(command, args, { stdio: 'inherit' })
	if (status) process.exit(status)
}
const ffmpeg = (...args) =>
	run('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...args])

// The lead-in is the first beat in a hall that rings for over ten seconds, fully
// wet and played backwards. It uses the tail from well after the beat stops,
// which has no edges left in it. Just before the first kick it drops to silence,
// so the kick hits harder.
const BEAT = 0.629
const AFTER = 0.32
const DUCK = 0.005
const SILENCE = 0.005
const SPACE = '05_Large Halls/00_Hall 3 10M MKH 11s'
const beat = `${WORK}/beat.wav`
const tail = `${WORK}/beat-reverb.wav`
ffmpeg(
	'-i',
	song,
	'-af',
	`atrim=${SONG.from}:${SONG.from + BEAT},asetpts=PTS-STARTPTS,afade=t=in:d=0.002,afade=t=out:st=${BEAT - 0.04}:d=0.04`,
	'-ar',
	'48000',
	'-c:a',
	'pcm_f32le',
	beat,
)
run('swift', [
	new URL('reverb.swift', import.meta.url).pathname,
	beat,
	tail,
	SPACE,
])
const filters = [
	`[0:a]aresample=48000,atrim=${SONG.from}:${SONG.to},asetpts=PTS-STARTPTS,afade=t=in:d=0.002,afade=t=out:st=${songLength - 1.4}:d=1.4,volume=1.6dB,adelay=${Math.round(LEAD * 48000)}S:all=1[song]`,
	`[1:a]atrim=${BEAT + AFTER}:${BEAT + AFTER + LEAD},asetpts=PTS-STARTPTS,areverse,highpass=f=180,treble=g=6:f=800:w=0.5,lowpass=f=5000,afade=t=in:d=${LEAD}:curve=hsin,afade=t=out:st=${LEAD - SILENCE - DUCK}:d=${DUCK}:curve=hsin,volume=9.6dB[swell]`,
	`[song][swell]amix=inputs=2:normalize=0:duration=longest,alimiter=limit=0.87:level=false:latency=true,apad=whole_dur=${LENGTH}[out]`,
]
ffmpeg(
	'-i',
	song,
	'-i',
	tail,
	'-filter_complex',
	filters.join(';'),
	'-map',
	'[out]',
	'-ar',
	'48000',
	'-c:a',
	'pcm_s24le',
	`${WORK}/music.wav`,
)
