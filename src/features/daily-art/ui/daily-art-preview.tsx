import { useEffect, useRef } from 'react'

import type { DailyArt } from '../model/daily-art'

const PREVIEW_WIDTH = 384
const PREVIEW_HEIGHT = 240
const REPAINT_DELAY_MS = 120

export const DailyArtPreview = ({
	composition,
	day,
	id,
	vividness,
}: Readonly<DailyArt & { vividness: number }>) => {
	const canvasRef = useRef<HTMLCanvasElement>(null)
	const hasPaintedRef = useRef(false)

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const controller = new AbortController()

		const paint = async () => {
			if (hasPaintedRef.current) {
				// Waits for the slider to rest, so dragging it stays smooth.
				await new Promise((resolve) => setTimeout(resolve, REPAINT_DELAY_MS))
				if (controller.signal.aborted) return
			}
			hasPaintedRef.current = true
			try {
				const { paintDailyArtPreview } =
					await import('../render/paint-daily-art-preview')
				await paintDailyArtPreview({
					art: { composition, day, id },
					canvas,
					signal: controller.signal,
					vividness,
				})
			} catch (error) {
				console.error('Failed to load daily art previews', error)
			}
		}

		void paint()

		return () => controller.abort()
	}, [composition, day, id, vividness])

	return (
		<canvas
			aria-hidden="true"
			className="block size-full"
			height={PREVIEW_HEIGHT}
			ref={canvasRef}
			width={PREVIEW_WIDTH}
		/>
	)
}
