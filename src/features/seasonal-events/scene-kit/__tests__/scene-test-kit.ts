import { vi } from 'vitest'

export type AnimationFrames = ReturnType<typeof mockAnimationFrames>

const FRAME_MS = 16

/** Every 2D canvas shares one context, and WebGL is unavailable. */
export const mockCanvasContext = () => {
	const context = createContext()
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockImplementation(((
		type: string,
	) => (type === '2d' ? context : null)) as HTMLCanvasElement['getContext'])
	return context
}

export const mockAnimationFrames = () => {
	const pending = new Map<number, FrameRequestCallback>()
	let nextId = 0
	let now = 0
	vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
		nextId += 1
		pending.set(nextId, callback)
		return nextId
	})
	vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
		pending.delete(id)
	})
	const runFrame = (time: number) => {
		now = time
		if (vi.isMockFunction(performance.now)) {
			vi.mocked(performance.now).mockReturnValue(time)
		}
		for (const [id, callback] of [...pending]) {
			pending.delete(id)
			callback(time)
		}
	}
	return {
		pending,
		runFrame,
		runSeconds: (seconds: number) => {
			const end = now + seconds * 1000
			while (now < end) runFrame(now + FRAME_MS)
		},
	}
}

/** The time that tabs share when `performance.now` is zero. */
export const SHARED_START_SECONDS = 43_200

/** Keeps the Unix time in step with `performance.now`, starting at noon UTC. */
export const mockUnixTime = (startSeconds = SHARED_START_SECONDS) =>
	vi.spyOn(Temporal.Now, 'instant').mockImplementation(() =>
		Temporal.Instant.from('2026-01-01T00:00Z').add({
			milliseconds: Math.round(startSeconds * 1000 + performance.now()),
		}),
	)

export const mockMotionPreference = (isReducedMotion = false) => {
	const target = new EventTarget()
	const query = {
		addEventListener: target.addEventListener.bind(target),
		matches: isReducedMotion,
		removeEventListener: target.removeEventListener.bind(target),
	}
	vi.stubGlobal(
		'matchMedia',
		vi.fn(() => query),
	)
	return {
		setReducedMotion: (shouldReduceMotion: boolean) => {
			query.matches = shouldReduceMotion
			target.dispatchEvent(new Event('change'))
		},
	}
}

const createImageData = (
	size: ImageData | number,
	height = 0,
): Pick<ImageData, 'data' | 'height' | 'width'> => {
	const width = typeof size === 'number' ? size : size.width
	const rows = typeof size === 'number' ? height : size.height
	return {
		data: new Uint8ClampedArray(width * rows * 4),
		height: rows,
		width,
	}
}

const createContext = () => {
	const gradient = { addColorStop: () => {} }
	const canvas = document.createElement('canvas')
	return {
		arc: () => {},
		arcTo: () => {},
		beginPath: () => {},
		bezierCurveTo: () => {},
		canvas,
		clearRect: () => {},
		clip: () => {},
		closePath: () => {},
		createImageData,
		createLinearGradient: () => gradient,
		createPattern: () => null,
		createRadialGradient: () => gradient,
		drawImage: vi.fn(),
		ellipse: () => {},
		fill: () => {},
		fillRect: vi.fn(),
		getImageData: (_x: number, _y: number, width: number, height: number) =>
			createImageData(width, height),
		globalAlpha: 1,
		lineTo: () => {},
		moveTo: () => {},
		putImageData: () => {},
		quadraticCurveTo: () => {},
		rect: () => {},
		restore: () => {},
		rotate: () => {},
		roundRect: () => {},
		save: () => {},
		scale: () => {},
		setLineDash: () => {},
		setTransform: () => {},
		stroke: () => {},
		transform: () => {},
		translate: () => {},
	}
}
