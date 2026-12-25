export type ShaderCanvas = {
	dispose: () => void
	/** Returns null when the graphics context has been lost. */
	render: (params: {
		height: number
		/** Below one, the picture blends into the one already there. */
		opacity?: number
		uniforms: Readonly<Record<string, number | readonly number[]>>
		width: number
	}) => HTMLCanvasElement | null
	setTexture: (source: TexImageSource) => void
}

const VERTEX_SOURCE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'
const WEBGL2_VERTEX_SOURCE =
	'#version 300 es\nin vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/** Runs one fragment shader over a canvas. Null when WebGL is unavailable. */
export function createShaderCanvas({
	fragmentSource,
	hasAlpha = false,
	isWebGl2 = false,
	textureWrap = 'clamp',
}: {
	fragmentSource: string
	hasAlpha?: boolean
	/** For shaders that start with `#version 300 es`. */
	isWebGl2?: boolean
	textureWrap?: 'clamp' | 'repeat-x'
}): null | ShaderCanvas {
	const canvas = document.createElement('canvas')
	canvas.width = 16
	canvas.height = 16
	const attributes: WebGLContextAttributes = {
		alpha: hasAlpha,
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
	const locations = new Map<string, null | WebGLUniformLocation>()

	const setUniform = (name: string, value: number | readonly number[]) => {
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

	return {
		dispose: () => gl.getExtension('WEBGL_lose_context')?.loseContext(),
		render: ({ height, opacity = 1, uniforms, width }) => {
			if (gl.isContextLost()) return null
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width
				canvas.height = height
			}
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
