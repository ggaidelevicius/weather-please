import {
	FINISH_SHADER,
	FULL_SCREEN_VERTEX_SHADER,
	SHADE_SHADER,
	TRACE_SHADER,
} from './black-hole-shaders'

export type BlackHoleRenderer = {
	dispose: () => void
	/** Returns null when the graphics context has been lost. */
	render: (time: number) => HTMLCanvasElement | null
}

export type BlackHoleView = {
	cameraDistance: number
	cameraHeight: number
	/** Where the hole sits, as fractions from the left and the bottom. */
	centerX: number
	centerY: number
	fieldOfView: number
	/** How far the disk leans, in radians. */
	roll: number
}

type Program = {
	getUniform: (name: string) => null | WebGLUniformLocation
	program: WebGLProgram
}

type Size = { height: number; width: number }

// Four crossings of the gas, each with a point of entry and one of exit.
const PATH_TEXTURE_COUNT = 8
const NOISE_TEXTURE_UNIT = 8
const EXPOSURE = 0.44

/** Throws when this device cannot run it. */
export function createBlackHoleRenderer({
	height,
	noise,
	noiseSize,
	view,
	width,
}: Size & {
	/** Tiling noise with four channels, `noiseSize` along each side. */
	noise: Uint8Array
	noiseSize: number
	view: BlackHoleView
}): BlackHoleRenderer {
	const canvas = document.createElement('canvas')
	canvas.width = width
	canvas.height = height
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		antialias: false,
		depth: false,
		preserveDrawingBuffer: true,
	})
	if (!gl) throw new Error('WebGL 2 is unavailable for the black hole')

	const dispose = () => {
		gl.getExtension('WEBGL_lose_context')?.loseContext()
	}

	try {
		const render = createRenderPasses({
			gl,
			noise,
			noiseSize,
			size: { height, width },
			view,
		})
		return {
			dispose,
			render: (time) => {
				if (gl.isContextLost()) return null
				render(time)
				return canvas
			},
		}
	} catch (error) {
		dispose()
		throw error
	}
}

function assertFramebufferComplete(gl: WebGL2RenderingContext): void {
	const status = gl.checkFramebufferStatus(gl.FRAMEBUFFER)
	if (status !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) {
		throw new Error(`Black hole render target is incomplete: ${status}`)
	}
}

function createLightTarget(
	gl: WebGL2RenderingContext,
	{ height, width }: Size,
): { framebuffer: WebGLFramebuffer; texture: WebGLTexture } {
	const texture = gl.createTexture()
	gl.bindTexture(gl.TEXTURE_2D, texture)
	gl.texImage2D(
		gl.TEXTURE_2D,
		0,
		gl.RGBA16F,
		width,
		height,
		0,
		gl.RGBA,
		gl.HALF_FLOAT,
		null,
	)
	gl.texParameteri(
		gl.TEXTURE_2D,
		gl.TEXTURE_MIN_FILTER,
		gl.LINEAR_MIPMAP_LINEAR,
	)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
	const framebuffer = gl.createFramebuffer()
	gl.bindFramebuffer(gl.FRAMEBUFFER, framebuffer)
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		texture,
		0,
	)
	assertFramebufferComplete(gl)
	return { framebuffer, texture }
}

function createNoiseTexture({
	gl,
	noise,
	noiseSize,
}: {
	gl: WebGL2RenderingContext
	noise: Uint8Array
	noiseSize: number
}): WebGLTexture {
	const texture = gl.createTexture()
	gl.bindTexture(gl.TEXTURE_3D, texture)
	gl.texImage3D(
		gl.TEXTURE_3D,
		0,
		gl.RGBA8,
		noiseSize,
		noiseSize,
		noiseSize,
		0,
		gl.RGBA,
		gl.UNSIGNED_BYTE,
		noise,
	)
	gl.texParameteri(gl.TEXTURE_3D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
	return texture
}

function createProgram(
	gl: WebGL2RenderingContext,
	fragmentSource: string,
): Program {
	const program = gl.createProgram()
	const shaders = (
		[
			[gl.VERTEX_SHADER, FULL_SCREEN_VERTEX_SHADER],
			[gl.FRAGMENT_SHADER, fragmentSource],
		] as const
	).map(([type, source]) => {
		const shader = gl.createShader(type)
		if (!shader) throw new Error('Unable to create a black hole shader')
		gl.shaderSource(shader, source)
		gl.compileShader(shader)
		gl.attachShader(program, shader)
		return shader
	})
	gl.bindAttribLocation(program, 0, 'p')
	gl.linkProgram(program)
	// Asking only after linking lets the browser compile in the background.
	if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
		const logs = shaders.map((shader) => gl.getShaderInfoLog(shader))
		throw new Error(
			['Unable to build a black hole shader', ...logs]
				.concat(gl.getProgramInfoLog(program) ?? '')
				.filter(Boolean)
				.join('\n'),
		)
	}
	const locations = new Map<string, null | WebGLUniformLocation>()
	return {
		getUniform: (name) => {
			let location = locations.get(name)
			if (location === undefined) {
				location = gl.getUniformLocation(program, name)
				locations.set(name, location)
			}
			return location
		},
		program,
	}
}

function createRenderPasses({
	gl,
	noise,
	noiseSize,
	size,
	view,
}: {
	gl: WebGL2RenderingContext
	noise: Uint8Array
	noiseSize: number
	size: Size
	view: BlackHoleView
}): (time: number) => void {
	if (
		!gl.getExtension('EXT_color_buffer_float') ||
		gl.getParameter(gl.MAX_DRAW_BUFFERS) < PATH_TEXTURE_COUNT ||
		gl.getParameter(gl.MAX_COLOR_ATTACHMENTS) < PATH_TEXTURE_COUNT
	) {
		throw new Error('Float render targets are unavailable for the black hole')
	}
	const { height, width } = size
	const trace = createProgram(gl, TRACE_SHADER)
	const shade = createProgram(gl, SHADE_SHADER)
	const finish = createProgram(gl, FINISH_SHADER)

	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
	gl.bufferData(
		gl.ARRAY_BUFFER,
		new Float32Array([-1, -1, 3, -1, -1, 3]),
		gl.STATIC_DRAW,
	)
	gl.enableVertexAttribArray(0)
	gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
	gl.viewport(0, 0, width, height)

	const noiseTexture = createNoiseTexture({ gl, noise, noiseSize })
	// Light paths never change, so they are traced once.
	const paths = traceLightPaths({ gl, size, trace, view })
	const light = createLightTarget(gl, size)

	gl.useProgram(shade.program)
	paths.forEach((_, index) =>
		gl.uniform1i(shade.getUniform(`T${index}`), index),
	)
	gl.uniform1i(shade.getUniform('N'), NOISE_TEXTURE_UNIT)
	gl.useProgram(finish.program)
	gl.uniform1i(finish.getUniform('C'), 0)
	gl.uniform2f(finish.getUniform('r'), width, height)
	gl.uniform1f(finish.getUniform('gain'), EXPOSURE)

	return (time) => {
		gl.bindFramebuffer(gl.FRAMEBUFFER, light.framebuffer)
		gl.useProgram(shade.program)
		paths.forEach((texture, index) => {
			gl.activeTexture(gl.TEXTURE0 + index)
			gl.bindTexture(gl.TEXTURE_2D, texture)
		})
		gl.activeTexture(gl.TEXTURE0 + NOISE_TEXTURE_UNIT)
		gl.bindTexture(gl.TEXTURE_3D, noiseTexture)
		gl.uniform1f(shade.getUniform('t'), time)
		gl.drawArrays(gl.TRIANGLES, 0, 3)

		gl.bindFramebuffer(gl.FRAMEBUFFER, null)
		gl.activeTexture(gl.TEXTURE0)
		gl.bindTexture(gl.TEXTURE_2D, light.texture)
		gl.generateMipmap(gl.TEXTURE_2D)
		gl.useProgram(finish.program)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
	}
}

function traceLightPaths({
	gl,
	size: { height, width },
	trace,
	view,
}: {
	gl: WebGL2RenderingContext
	size: Size
	trace: Program
	view: BlackHoleView
}): WebGLTexture[] {
	gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer())
	const attachments: number[] = []
	const paths: WebGLTexture[] = []
	for (let index = 0; index < PATH_TEXTURE_COUNT; index += 1) {
		const attachment = gl.COLOR_ATTACHMENT0 + index
		const texture = gl.createTexture()
		gl.bindTexture(gl.TEXTURE_2D, texture)
		gl.texImage2D(
			gl.TEXTURE_2D,
			0,
			gl.RGBA32F,
			width,
			height,
			0,
			gl.RGBA,
			gl.FLOAT,
			null,
		)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
		gl.framebufferTexture2D(
			gl.FRAMEBUFFER,
			attachment,
			gl.TEXTURE_2D,
			texture,
			0,
		)
		attachments.push(attachment)
		paths.push(texture)
	}
	gl.drawBuffers(attachments)
	assertFramebufferComplete(gl)
	gl.useProgram(trace.program)
	gl.uniform2f(trace.getUniform('r'), width, height)
	gl.uniform4f(
		trace.getUniform('view'),
		view.centerX,
		view.centerY,
		view.fieldOfView,
		view.cameraDistance,
	)
	gl.uniform2f(
		trace.getUniform('roll'),
		Math.cos(view.roll),
		Math.sin(view.roll),
	)
	gl.uniform1f(trace.getUniform('camY'), view.cameraHeight)
	gl.drawArrays(gl.TRIANGLES, 0, 3)
	return paths
}
