import type { ShaderLayer } from '../../seasonal-events/scene-kit/shader'

export type StyleShader = {
	/** Defines `draw`, which returns the colour of one pixel. */
	fragment: string
	/** Drawn first, for `draw` to read. */
	layer?: Pick<ShaderLayer, 'getSize' | 'strips'> & {
		/** Defines `fill`, which returns one pixel of the layer. */
		fragment: string
	}
	/** Functions that every part of the style uses. */
	shared?: string
}

const SMALLEST_SOFT_HEIGHT = 640

/**
 * The size of a layer that holds only gradual changes, which look the same when
 * they are drawn smaller and stretched. Small pictures keep every pixel.
 */
export const getSoftSize: ShaderLayer['getSize'] = ({ height, width }) => {
	const softHeight = Math.min(
		height,
		Math.max(SMALLEST_SOFT_HEIGHT, Math.round(height / 2)),
	)
	return {
		height: softHeight,
		width: Math.round((width * softHeight) / height),
	}
}
