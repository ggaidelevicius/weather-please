import type { ShaderLayer } from '../../seasonal-events/scene-kit/shader'
import type { StyleShader } from './style-shader'

import { DailyArtId } from '../model/daily-art'
import { AGATE_SHADER } from './agate'
import { APERTURE_SHADER } from './aperture'
import { AURORA_SHADER } from './aurora'
import { CONTOURS_SHADER } from './contours'
import { CURRENTS_SHADER } from './currents'
import { INK_SHADER } from './ink'
import { NEBULA_SHADER } from './nebula'
import { PAPER_SHADER } from './paper'
import { SILK_SHADER } from './silk'

const SHADERS: Record<DailyArtId, StyleShader> = {
	[DailyArtId.Agate]: AGATE_SHADER,
	[DailyArtId.Aperture]: APERTURE_SHADER,
	[DailyArtId.Aurora]: AURORA_SHADER,
	[DailyArtId.Contours]: CONTOURS_SHADER,
	[DailyArtId.Currents]: CURRENTS_SHADER,
	[DailyArtId.CutPaper]: PAPER_SHADER,
	[DailyArtId.InkInWater]: INK_SHADER,
	[DailyArtId.Nebula]: NEBULA_SHADER,
	[DailyArtId.Silk]: SILK_SHADER,
}

type DailyArtShader = {
	fragmentSource: string
	layer?: ShaderLayer
}

/** The whole shader for one composition of a style. */
export const getDailyArtShader = ({
	composition,
	id,
}: Readonly<{ composition: number; id: DailyArtId }>): DailyArtShader => {
	const { fragment, layer, shared = '' } = SHADERS[id]
	const start = `${SHADER_VERSION}#define C ${composition}\n${SHARED_SHADER}`

	return {
		fragmentSource: `${start}${PICTURE_SHADER}${shared}${fragment}`,
		layer: layer && {
			fragmentSource: `${start}${LAYER_SHADER}${shared}${layer.fragment}`,
			getSize: layer.getSize,
			strips: layer.strips && {
				...layer.strips,
				vertexSource: `${start}${shared}${layer.strips.vertexSource}`,
			},
		},
	}
}

const SHADER_VERSION = '#version 300 es\n'

// Each style's file defines `draw`, which returns the colour at `p`: centred,
// with the height of the screen as one unit. `s` holds the day's eight random
// numbers, `a` to `d` its colours from dark to light, and `T` the seconds. `V` runs
// from dark at -1 to vivid at 1, and leaves the picture alone at 0. `C` is the
// composition, fixed when the shader is compiled, so the others cost nothing.
const SHARED_SHADER = /* glsl */ `precision highp float;
#define PI 3.14159265
// Leans a picture left on some days and right on others.
#define SIDE (s[6] < .5 ? -1. : 1.)
uniform vec2 R, J;
uniform float T, V;
uniform vec4 s0, s1;
uniform vec3 a, b, c, d;
float s[8];

void setSeeds() {
	s = float[8](s0.x, s0.y, s0.z, s0.w, s1.x, s1.y, s1.z, s1.w);
}

float h2(vec2 p) {
	vec3 q = fract(vec3(p.xyx) * .1031);
	q += dot(q, q.yzx + 33.33);
	return fract((q.x + q.y) * q.z);
}

float no(vec2 p) {
	vec2 i = floor(p), f = fract(p);
	f = f * f * f * (f * (f * 6. - 15.) + 10.);
	return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
}

mat2 rot(float t) {
	float k = cos(t), l = sin(t);
	return mat2(k, -l, l, k);
}

// Layered noise: five layers, or three where less detail is enough.
float fb(vec2 p) {
	float v = 0., w = .5;
	for (int i = 0; i < 5; i++) {
		v += w * no(p);
		p = rot(.6) * p * 2.03 + 11.7;
		w *= .5;
	}
	return v / .97;
}

float f3(vec2 p) {
	float v = 0., w = .55;
	for (int i = 0; i < 3; i++) {
		v += w * no(p);
		p = rot(.6) * p * 2.03 + 11.7;
		w *= .5;
	}
	return v / .96;
}

float ss(float x, float y, float v) {
	return smoothstep(x, y, v);
}

// The smaller of two distances, with a soft join of width k between them.
float join(float x, float y, float k) {
	float h = clamp(.5 + .5 * (y - x) / k, 0., 1.);
	return mix(y, x, h) - k * h * (1. - h);
}

float stars(vec2 p, float dens, float size) {
	vec2 g = floor(p), f = fract(p) - .5;
	float r = h2(g + 3.1);
	if (r > dens) return 0.;
	vec2 q = vec2(h2(g + 7.7), h2(g + 1.3)) - .5;
	float m = h2(g + 9.2);
	return pow(m, 4.) * exp(-dot(f - q * .7, f - q * .7) / (size * size)) * (.8 + .2 * sin(T * .7 + r * 90.));
}

// Deepens a colour as it falls into shade, where it would otherwise turn grey.
vec3 deep(vec3 k, float shade) {
	float m = max(max(k.r, k.g), k.b);
	return m * pow(k / m, vec3(1. + shade));
}

`

// Styles that draw a layer first define `fill`, which returns one pixel of it.
// `place` tells which part of the picture that pixel lies under.
const LAYER_SHADER = /* glsl */ `
uniform vec2 L;
out vec4 o;

vec2 place() {
	return ((gl_FragCoord.xy / L - .5) * R + J) / R.y;
}

vec4 fill();

void main() {
	setSeeds();
	o = fill();
}
`

const PICTURE_SHADER = /* glsl */ `
uniform sampler2D layer, grain;
// How strong the film grain is, and how many pixels wide each grain.
uniform vec2 G;
out vec4 o;

// Reads a layer that lies under the whole picture.
vec4 soft() {
	return texture(layer, gl_FragCoord.xy / R);
}

// A one-pixel blend where d crosses zero, so no edge is ever jagged. Noise can
// jump between two pixels, and the upper limit keeps that from drawing dots.
float ed(float d) {
	return smoothstep(-.8, .8, d / clamp(length(vec2(dFdx(d), dFdy(d))), 1e-6, 6. / R.y));
}

// Dims bright areas far more than dark ones, and settles the shadows into the
// app's plain background, #1a1b1e, which is lighter than most of them.
vec3 darken(vec3 k) {
	float l = max(dot(k, vec3(.2126, .7152, .0722)), 1e-5), n = -V;
	float g = l * mix(1., .55, n);
	g /= 1. + n * 42. * g;
	k = mix(vec3(g), k * g / l, 1. - .2 * n);
	return mix(k, vec3(.0066, .0072, .009), n * .75 * exp(-g * 120.));
}

// Deepens the shadows and lifts the highlights.
vec3 contrast(vec3 k) {
	float l = dot(k, vec3(.2126, .7152, .0722));
	return k * clamp(pow(max(l, 1e-4) / .03, V * .24), .6, 1.6);
}

vec3 draw(vec2 p, vec2 u);

void main() {
	setSeeds();
	vec2 g = gl_FragCoord.xy + J, u = g / R, p = (g - .5 * R) / R.y;
	vec3 k = max(draw(p, u), 0.);
	k = max(mix(vec3(dot(k, vec3(.2126, .7152, .0722))), k, 1.16), 0.);
	if (V < 0.) k = darken(k);
	if (V > 0.) k = contrast(k);
	k = k / (1. + k * .35);
	k = pow(k, vec3(1. / 2.2));
	// Hides the steps between dark shades.
	k += (h2(gl_FragCoord.xy + 17.) - .5) * .01;
	if (G.x > 0.) k = mix(clamp(k, 0., 1.), texture(grain, gl_FragCoord.xy / (G.y * 160.)).rgb, G.x);
	o = vec4(k, 1);
}
`
