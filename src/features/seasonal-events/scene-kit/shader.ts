export type ShaderCanvas = {
	canvas: HTMLCanvasElement
	dispose: () => void
	/** Returns null when the graphics context has been lost. */
	render: (params: {
		height: number
		/** Below one, the picture blends into the one already there. */
		opacity?: number
		uniforms: ShaderUniforms
		width: number
	}) => HTMLCanvasElement | null
	setTexture: (source: TexImageSource) => void
}

/**
 * A picture that is drawn before the main one, which reads it as the sampler
 * `layer`. Its channels are 16-bit floats, so it can also hold numbers that are
 * not colours. The uniform `L` is its size.
 */
export type ShaderLayer = {
	fragmentSource: string
	getSize: (picture: Size) => Size
	/** Adds up many thin strips of triangles instead of filling the layer. */
	strips?: {
		getCount: (picture: Size) => number
		/** Places a point from `gl_InstanceID` and `gl_VertexID`. */
		vertexSource: string
		verticesPerStrip: number
	}
}

type ShaderUniforms = Readonly<Record<string, number | readonly number[]>>

type Size = { height: number; width: number }

const VERTEX_SOURCE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const WEBGL2_VERTEX_SOURCE =
	'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/** Runs one fragment shader over a canvas. Null when WebGL is unavailable. */
export function createShaderCanvas({
	fragmentSource,
	grain,
	hasAlpha = false,
	isWebGl2 = false,
	layer,
	textureWrap = 'clamp',
}: {
	fragmentSource: string
	/** A tile that the shader reads as the sampler `grain`. Needs `isWebGl2`. */
	grain?: HTMLCanvasElement
	hasAlpha?: boolean
	/** For shaders that start with `#version 300 es`. */
	isWebGl2?: boolean
	/** Needs `isWebGl2`. */
	layer?: ShaderLayer
	textureWrap?: 'clamp' | 'repeat-x'
}): null | ShaderCanvas {
	const canvas = document.createElement('canvas')
	canvas.width = 16
	canvas.height = 16
	const attributes: WebGLContextAttributes = {
		alpha: hasAlpha,
		// The picture fills the canvas, so there are no edges to smooth.
		antialias: false,
		preserveDrawingBuffer: true,
	}
	const gl = isWebGl2
		? canvas.getContext('webgl2', attributes)
		: canvas.getContext('webgl', attributes)
	if (!gl) return null

	const program = createProgram({
		fragmentSource,
		gl,
		vertexSource: isWebGl2 ? WEBGL2_VERTEX_SOURCE : VERTEX_SOURCE,
	})
	gl.useProgram(program)
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	)
	gl.enableVertexAttribArray(0)
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
	gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
	gl.texParameteri(
		gl.TEXTURE_2D,
		gl.TEXTURE_WRAP_S,
		textureWrap === 'repeat-x' ? gl.REPEAT : gl.CLAMP_TO_EDGE,
	)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
	const setUniform = createUniformSetter({ gl, program })
	if (grain) {
		gl.activeTexture(gl.TEXTURE1)
		gl.bindTexture(gl.TEXTURE_2D, gl.createTexture())
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, grain)
		gl.uniform1i(gl.getUniformLocation(program, 'grain'), 1)
		gl.activeTexture(gl.TEXTURE0)
	}
	const layerRenderer =
		layer && gl instanceof WebGL2RenderingContext
			? createLayerRenderer({ gl, layer })
			: null
	if (layer && !layerRenderer) return null

	return {
		canvas,
		dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
		render: ({ height, opacity = 1, uniforms, width }) => {
			if (gl.isContextLost()) return null
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width
				canvas.height = height
			}
			layerRenderer?.render({ height, uniforms, width })
			gl.useProgram(program)
			gl.viewport(0, 0, width, height)
			for (const [name, value] of Object.entries(uniforms)) {
				setUniform(name, value)
			}
			if (opacity < 1) {
				gl.enable(gl.BLEND)
				gl.blendColor(0, 0, 0, opacity)
				gl.blendFunc(gl.CONSTANT_ALPHA, gl.ONE_MINUS_CONSTANT_ALPHA)
			} else gl.disable(gl.BLEND)
			gl.drawArrays(gl.TRIANGLES, 0, 3)
			return canvas
		},
		setTexture: (source) => {
			gl.texImage2D(
				gl.TEXTURE_2D,
				0,
				gl.RGBA,
				gl.RGBA,
				gl.UNSIGNED_BYTE,
				source,
			)
		},
	}
}

/** Null when the graphics card cannot draw to 16-bit floats. */
function createLayerRenderer({
	gl,
	layer: { fragmentSource, getSize, strips },
}: {
	gl: WebGL2RenderingContext
	layer: ShaderLayer
}) {
	if (
		!gl.getExtension('EXT_color_buffer_float') &&
		!gl.getExtension('EXT_color_buffer_half_float')
	) {
		return null
	}
	const program = createProgram({
		fragmentSource,
		gl,
		vertexSource: strips?.vertexSource ?? WEBGL2_VERTEX_SOURCE,
	})
	const setUniform = createUniformSetter({ gl, program })
	const texture = gl.createTexture()
	const framebuffer = gl.createFramebuffer()
	gl.bindTexture(gl.TEXTURE_2D, texture)
	for (const [name, value] of [
		[gl.TEXTURE_MIN_FILTER, gl.LINEAR],
		[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
		[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
		[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
	]) {
		gl.texParameteri(gl.TEXTURE_2D, name, value)
	}
	let size: Size = { height: 0, width: 0 }

	const resize = (nextSize: Size) => {
		if (nextSize.height === size.height && nextSize.width === size.width) return
		size = nextSize
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGBA16F,
			size.width,
			size.height,
			0,
			gl.RGBA,
			gl.HALF_FLOAT,
			null,
		)
		gl.framebufferTexture2D(
			gl.FRAMEBUFFER,
			gl.COLOR_ATTACHMENT0,
			gl.TEXTURE_2D,
			texture,
			0,
		)
	}

	return {
		render: ({
			height,
			uniforms,
			width,
		}: Size & { uniforms: ShaderUniforms }) => {
			gl.useProgram(program)
			gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
			resize(getSize({ height, width }))
			gl.viewport(0, 0, size.width, size.height)
			for (const [name, value] of Object.entries(uniforms)) {
				setUniform(name, value)
			}
			setUniform('L', [size.width, size.height])
			gl.clearColor(0, 0, 0, 0)
			gl.clear(gl.COLOR_BUFFER_BIT)
			if (strips) {
				gl.enable(gl.BLEND)
				gl.blendFunc(gl.ONE, gl.ONE)
				gl.drawArraysInstanced(
					gl.TRIANGLE_STRIP,
					0,
					strips.verticesPerStrip,
					strips.getCount({ height, width }),
				)
			} else {
				gl.disable(gl.BLEND)
				gl.drawArrays(gl.TRIANGLES, 0, 3)
			}
			gl.bindFramebuffer(gl.FRAMEBUFFER, null)
		},
	}
}

function createProgram({
	fragmentSource,
	gl,
	vertexSource,
}: {
	fragmentSource: string
	gl: WebGL2RenderingContext | WebGLRenderingContext
	vertexSource: string
}): WebGLProgram {
	const program = gl.createProgram()
	for (const [type, source] of [
		[gl.VERTEX_SHADER, vertexSource],
		[gl.FRAGMENT_SHADER, fragmentSource],
	] as const) {
		const shader = gl.createShader(type)
		if (!shader) throw new Error('Unable to create seasonal scene shader')
		gl.shaderSource(shader, source)
		gl.compileShader(shader)
		gl.attachShader(program, shader)
	}
	gl.bindAttribLocation(program, 0, 'p')
	gl.linkProgram(program)
	if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
		throw new Error(
			`Unable to link seasonal scene shader: ${gl.getProgramInfoLog(program)}`,
		)
	}
	return program
}

function createUniformSetter({
	gl,
	program,
}: {
	gl: WebGL2RenderingContext | WebGLRenderingContext
	program: WebGLProgram
}) {
	const locations = new Map<string, null | WebGLUniformLocation>()

	return (name: string, value: number | readonly number[]) => {
		let location = locations.get(name)
		if (location === undefined) {
			location = gl.getUniformLocation(program, name)
			locations.set(name, location)
		}
		if (typeof value === 'number') gl.uniform1f(location, value)
		else if (value.length === 2) gl.uniform2f(location, value[0], value[1])
		else if (value.length === 3) {
			gl.uniform3f(location, value[0], value[1], value[2])
		} else gl.uniform4f(location, value[0], value[1], value[2], value[3])
	}
}
