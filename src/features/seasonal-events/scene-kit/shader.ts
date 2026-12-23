export type ShaderCanvas = {
	dispose: () => void
	/** Returns null when the graphics context has been lost. */
	render: (params: {
		height: number
		uniforms: Readonly<Record<string, number | readonly number[]>>
		width: number
	}) => HTMLCanvasElement | null
	setTexture: (source: TexImageSource) => void
}

const VERTEX_SOURCE = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'

/** Runs one fragment shader over a canvas. Null when WebGL is unavailable. */
export function createShaderCanvas({
	fragmentSource,
	hasAlpha = false,
	textureWrap = 'clamp',
}: {
	fragmentSource: string
	hasAlpha?: boolean
	textureWrap?: 'clamp' | 'repeat-x'
}): null | ShaderCanvas {
	const canvas = document.createElement('canvas')
	canvas.width = 16
	canvas.height = 16
	const gl = canvas.getContext('webgl', {
		alpha: hasAlpha,
		preserveDrawingBuffer: true,
	})
	if (!gl) return null

	const program = createProgram({ fragmentSource, gl })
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
		render: ({ height, uniforms, width }) => {
			if (gl.isContextLost()) return null
			if (canvas.width !== width || canvas.height !== height) {
				canvas.width = width
				canvas.height = height
			}
			gl.viewport(0, 0, width, height)
			for (const [name, value] of Object.entries(uniforms)) {
				setUniform(name, value)
			}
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
}: {
	fragmentSource: string
	gl: WebGLRenderingContext
}): WebGLProgram {
	const program = gl.createProgram()
	for (const [type, source] of [
		[gl.VERTEX_SHADER, VERTEX_SOURCE],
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
