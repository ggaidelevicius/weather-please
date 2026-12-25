// One camera over a wall of live scenes, drawn with real motion blur.
import { CUE, FLIGHT, WALL } from './cues.js'

const GAP = 0.05
const TILES = WALL.flatMap((row, y) =>
	row.map((id, x) => ({
		id,
		x: x * (1 + GAP),
		y: -y * (9 / 16 + GAP),
	})),
)
const place = (id) => TILES.find((tile) => tile.id === id)
const STOPS = FLIGHT.map(([id]) => place(id))
const HOME = { x: 3.05 * (1 + GAP), y: -2.05 * (9 / 16 + GAP) }
const FOCAL = 1.7
const NEAR_LIMIT = 2.3
const PULL_SECONDS = 2
// Each scene starts to show this long before its cue, and takes this long.
const EARLY = 0.25
const DISSOLVE_SECONDS = 0.6

const clamp = (x) => Math.max(0, Math.min(1, x))
const mix = (a, b, k) => a + (b - a) * k
const glide = (x) => {
	const k = clamp(x)
	return k ** 3 / (k ** 3 + (1 - k) ** 3)
}

const smooth = (x) => {
	const k = clamp(x)
	return k * k * (3 - 2 * k)
}

// The stops on screen, each with its share of the picture.
const getStops = (t) => {
	const stop = Math.max(
		0,
		CUE.scenes.findLastIndex((at) => t >= at - EARLY),
	)
	const share =
		stop === 0 ? 1 : smooth((t - CUE.scenes[stop] + EARLY) / DISSOLVE_SECONDS)
	return [
		{ share: 1 - share, stop: stop - 1 },
		{ share, stop },
	].filter((view) => view.share > 0)
}

// Drifts back from each stop at one slow, steady pace, then draws back until
// the whole wall is in view.
const getCamera = (t, stop) => {
	const { x, y } = STOPS[stop]
	const zoom = 0.94 + 0.024 * (t - CUE.scenes[stop] + EARLY)
	const pull = glide((t - (CUE.pull - 0.3)) / PULL_SECONDS) ** 0.8
	const drift = t - CUE.pull - 1.6
	return {
		pitch: mix(0, 0.34 - 0.02 * drift, pull),
		pull,
		roll: mix(0, 0.08 - 0.008 * drift, pull),
		x: mix(x, HOME.x + 0.08 * drift, pull),
		y: mix(y, HOME.y + 0.02 * drift, pull),
		yaw: mix(0, -0.4 + 0.05 * drift, pull),
		zoom: Math.exp(mix(Math.log(zoom), Math.log(4.5 - 0.12 * drift), pull)),
	}
}

const VERTEX = `#version 300 es
uniform vec2 at; uniform vec3 cam; uniform mat3 turn;
out vec2 uv;
void main(){
	vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1);
	uv = q;
	vec3 v = turn * vec3(at + (q - .5) * vec2(1., .5625) - cam.xy, 0.);
	float depth = ${FOCAL} * cam.z - v.z;
	gl_Position = vec4(2. * ${FOCAL} * v.x, 2. * ${FOCAL} * v.y * 16. / 9., 0., depth);
}`
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D scene; uniform float gain, corner, share;
in vec2 uv; out vec4 o;
void main(){
	vec2 p = (uv - .5) * vec2(1., .5625), b = vec2(.5, .28125) - corner;
	vec2 q = abs(p) - b;
	float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - corner;
	float w = length(vec2(dFdx(d), dFdy(d)));
	float inside = corner > 0. ? smoothstep(.75, -.75, d / w) : 1.;
	vec3 k = pow(texture(scene, vec2(uv.x, 1. - uv.y)).rgb, vec3(2.2)) * gain;
	k += vec3(.012) * smoothstep(-.004 - w, -w, d) * min(corner * 60., 1.);
	o = vec4(k * inside * share, 1.);
}`
const SCREEN = `#version 300 es
out vec2 uv; void main(){ uv = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(uv * 2. - 1., 0., 1.); }`
const FINISH = `#version 300 es
precision highp float; uniform sampler2D sum; in vec2 uv; out vec4 o;
void main(){
	vec3 k = pow(texture(sum, uv).rgb, vec3(1. / 2.2));
	float n = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
	o = vec4(k + (n - .5) / 255., 1.);
}`

export const createWall = ({ canvas, load }) => {
	const gl = canvas.getContext('webgl2', {
		alpha: false,
		preserveDrawingBuffer: true,
	})
	gl.getExtension('EXT_color_buffer_float')
	const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic')
	const build = (vertex, fragment) => {
		const program = gl.createProgram()
		for (const [type, source] of [
			[gl.VERTEX_SHADER, vertex],
			[gl.FRAGMENT_SHADER, fragment],
		]) {
			const shader = gl.createShader(type)
			gl.shaderSource(shader, source)
			gl.compileShader(shader)
			if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
				throw new Error(gl.getShaderInfoLog(shader))
			gl.attachShader(program, shader)
		}
		gl.linkProgram(program)
		return program
	}
	const draw = build(VERTEX, FRAGMENT)
	const finish = build(SCREEN, FINISH)
	const at = Object.fromEntries(
		['at', 'cam', 'turn', 'gain', 'corner', 'share'].map((name) => [
			name,
			gl.getUniformLocation(draw, name),
		]),
	)
	const { height, width } = canvas
	const sum = gl.createTexture()
	gl.bindTexture(gl.TEXTURE_2D, sum)
	gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, width, height)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
	const target = gl.createFramebuffer()
	gl.bindFramebuffer(gl.FRAMEBUFFER, target)
	gl.framebufferTexture2D(
		gl.FRAMEBUFFER,
		gl.COLOR_ATTACHMENT0,
		gl.TEXTURE_2D,
		sum,
		0,
	)
	gl.bindVertexArray(gl.createVertexArray())
	const textures = new Map()

	const getTurn = ({ pitch, roll, yaw }) => {
		const [cp, sp, cy, sy, cr, sr] = [pitch, yaw, roll].flatMap((angle) => [
			Math.cos(angle),
			Math.sin(angle),
		])
		// Roll, then pitch, then yaw, stored by column.
		const rows = [
			[cr * cy - sr * sp * sy, -sr * cp, cr * sy + sr * sp * cy],
			[sr * cy + cr * sp * sy, cr * cp, sr * sy - cr * sp * cy],
			[-cp * sy, sp, cp * cy],
		]
		return [0, 1, 2].flatMap((c) => rows.map((row) => row[c]))
	}
	const isVisible = (tile, camera) => {
		const turn = getTurn(camera)
		const points = [-0.5, 0.5].flatMap((px) =>
			[-0.29, 0.29].map((py) => {
				const vx = tile.x + px - camera.x
				const vy = tile.y + py - camera.y
				const depth = FOCAL * camera.zoom - (turn[2] * vx + turn[5] * vy)
				return [
					(2 * FOCAL * (turn[0] * vx + turn[3] * vy)) / depth,
					(2 * FOCAL * (turn[1] * vx + turn[4] * vy) * 16) / 9 / depth,
				]
			}),
		)
		return [0, 1].every(
			(axis) =>
				Math.min(...points.map((point) => point[axis])) < 1.25 &&
				Math.max(...points.map((point) => point[axis])) > -1.25,
		)
	}

	return async (t) => {
		gl.bindFramebuffer(gl.FRAMEBUFFER, target)
		gl.viewport(0, 0, width, height)
		gl.clearColor(0, 0, 0, 1)
		gl.clear(gl.COLOR_BUFFER_BIT)
		// Views add up as light, so a dissolve never dips in brightness.
		for (const view of getStops(t)) await addView({ t, ...view })
		gl.bindFramebuffer(gl.FRAMEBUFFER, null)
		gl.useProgram(finish)
		gl.bindTexture(gl.TEXTURE_2D, sum)
		gl.drawArrays(gl.TRIANGLES, 0, 3)
		gl.finish()
	}

	async function addView({ share, stop, t }) {
		const camera = getCamera(t, stop)
		const tiles = TILES.filter((tile) => isVisible(tile, camera))
		const images = await Promise.all(
			tiles.map(({ id }) => load({ id, isNear: camera.zoom < NEAR_LIMIT, t })),
		)
		gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false)
		for (const [i, image] of images.entries()) {
			const key = `${i}`
			if (!textures.has(key)) textures.set(key, gl.createTexture())
			gl.bindTexture(gl.TEXTURE_2D, textures.get(key))
			gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image)
			gl.generateMipmap(gl.TEXTURE_2D)
			for (const [name, value] of [
				[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR],
				[gl.TEXTURE_MAG_FILTER, gl.LINEAR],
				[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
				[gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
				[anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8],
			])
				gl.texParameteri(gl.TEXTURE_2D, name, value)
			image.close()
		}
		gl.useProgram(draw)
		gl.enable(gl.BLEND)
		gl.blendFunc(gl.ONE, gl.ONE)
		// The shutter stays open for half of each frame.
		const before = getCamera(t - 1 / 240, stop)
		const after = getCamera(t + 1 / 240, stop)
		const speed =
			Math.hypot(after.x - before.x, after.y - before.y) / camera.zoom +
			Math.abs(Math.log(after.zoom / before.zoom))
		const samples = Math.max(1, Math.min(96, Math.ceil(speed * 1400)))
		gl.uniform1f(at.share, share / samples)
		for (let k = 0; k < samples; k++) {
			const time = t + ((k + 0.5) / samples - 0.5) / 120
			const view = getCamera(time, stop)
			gl.uniform3f(at.cam, view.x, view.y, view.zoom)
			gl.uniformMatrix3fv(at.turn, false, getTurn(view))
			const away = clamp((view.zoom - 1.0) / 0.25)
			gl.uniform1f(at.corner, 0.022 * away)
			for (const [i, tile] of tiles.entries()) {
				const wallGain =
					1.15 / (1 + 0.1 * Math.hypot(tile.x - HOME.x, tile.y - HOME.y) ** 2)
				gl.uniform2f(at.at, tile.x, tile.y)
				gl.uniform1f(at.gain, mix(1, wallGain, view.pull))
				gl.bindTexture(gl.TEXTURE_2D, textures.get(`${i}`))
				gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
			}
		}
		gl.disable(gl.BLEND)
	}
}
