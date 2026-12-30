import type { StyleShader } from './style-shader'

// How far a light's trail reaches, and how many pieces it is drawn in.
const REACH = 0.4352
const PIECES = 48
// The current is divided into cells of two sizes, for thin and thick trails. Each
// cell sends out one light at a time.
const CELL_SIZES = [0.024, 0.05]

// Compositions: 0 is open water, 1 a whirlpool, 2 one long sweep, 3 a stream around
// stones, and 4 a spring that flows outwards.
export const CURRENTS_SHADER: StyleShader = {
	fragment: /* glsl */ `
vec3 draw(vec2 p, vec2 u) {
	float side = C == 0 ? ss(-1., .6, p.x + (s[4] - .5) * .6 * p.y) : ss(-1.2, .5, p.x * SIDE + (s[4] - .5) * .6 * p.y);
	float lane = ss(.32, .66, f3(p * 1.05 + s[3] * 60.));
	if (C > 0) lane = .35 + .65 * lane;
	vec3 ground = a * .1 + b * .1 * lane * side;
	// No light where the current turns too tightly to draw.
	if (C == 1) lane *= ss(.02, .2, length(p - hub()));
	if (C == 3) for (float i = 0.; i < 3.; i++) {
		vec3 o = stone(i);
		lane *= ss(o.z * 1.2, o.z * 1.8, length(p - o.xy));
	}
	if (C == 4) lane *= ss(.1, .34, length(p - hub()));
	float v = soft().r * mix(.1, 1.35, lane * lane) * mix(.25, 1., side);
	if (C > 0) v *= ss(.02, .3, lane);
	// The light belongs to places in the current, not to single threads. Faint
	// light sinks into the ground's colour, because dim gold turns brown.
	float f = field(p);
	vec3 light = mix(b * 1.3, deep(c, .45), ss(.32, .55, f));
	light = mix(light, d, ss(.6, .8, f) * .4);
	return ground + v * mix(b * 1.5, light, ss(.03, .28, v));
}
`,
	layer: {
		fragment: /* glsl */ `
in vec4 at;
flat in vec4 light;

vec4 fill() {
	float run = at.x, spread = max(at.z, .02), behind = light.x - run, width = light.z;
	// A trail squeezed thinner than a pixel grows fainter instead of dotted.
	float wide = length(vec2(width, 1. / (spread * R.y))), x = at.y / wide;
	x *= x;
	// Both ends fade over a long way, so threads surface and dissolve instead of
	// starting.
	float ends = ss(0., .13, behind) * ss(0., .16, run) * ss(${REACH}, ${REACH / 2}, run);
	float v = width / wide * (exp(-x) + .16 * exp(-x * .12)) * ends * exp(-behind / light.w) * light.y;
	return vec4(v * at.w * clamp(1.6 / spread, 0., 1.));
}
`,
		getSize: (picture) => picture,
		strips: {
			getCount: ({ height, width }) =>
				CELL_SIZES.reduce((count, size) => {
					const countAcross = (length: number) =>
						Math.ceil((length + REACH * 2) / size) + 1
					return count + countAcross(width / height) * countAcross(1)
				}, 0),
			vertexSource: /* glsl */ `
#define REACH ${REACH}
#define BEND .0272
// How far along the trail this point is, how far beside its middle, how much the
// current has spread out since, and how much light the stones let through.
out vec4 at;
// How far the light has come, how bright it is, and the width and fade of its trail.
flat out vec4 light;

vec2 fl(vec2 p) {
	float shape = field(p), lean = shape - .5, an = (shape * 1.9 + s[2] * 2.) * PI;
	if (C == 1 || C == 4) {
		vec2 z = p - hub();
		an = atan(z.y, z.x) + (C == 1 ? 1.87 * SIDE + lean * 1.1 : SIDE * (.25 + length(z) * .55) + lean * .9);
	}
	if (C == 2) an = (s[2] - .5) * 1.6 + lean * 1.5 + .55 * sin(p.x * 1.7 * SIDE + s[3] * 6.);
	if (C == 3) {
		// How water parts around round stones. The push stays below 1, so the
		// current never turns back, which would break the threads behind a stone.
		vec2 v = rot((s[2] - .5) * .5 + lean * .5) * vec2(1, 0);
		for (float i = 0.; i < 3.; i++) {
			vec3 o = stone(i);
			vec2 z = p - o.xy, m = z / max(length(z), 1e-4);
			float far = dot(z, z) / (o.z * o.z);
			v += .85 * far / (far * far + .35) * (vec2(1, 0) - 2. * m * m.x);
		}
		return normalize(v);
	}
	return vec2(cos(an), sin(an));
}

// A stone stops the light that would have come through it.
float open(vec2 q) {
	float k = 1.;
	if (C == 3) for (float i = 0.; i < 3.; i++) {
		vec3 o = stone(i);
		k *= ss(.7, 1.15, length(q - o.xy) / o.z);
	}
	return k;
}

void main() {
	setSeeds();
	gl_Position = vec4(2, 2, 2, 1);
	at = light = vec4(0);

	// Finds this strip's cell. Lights start beyond the edges and drift in.
	bool isThick = false;
	int id = gl_InstanceID;
	float size = ${CELL_SIZES[0]}, salt = 0., dens = .2, speed = .014, life = 46., width = .0011;
	vec2 span = vec2(R.x / R.y, 1) + REACH * 2.;
	ivec2 count = ivec2(ceil(span / size)) + 1;
	if (id >= count.x * count.y) {
		isThick = true;
		id -= count.x * count.y;
		size = ${CELL_SIZES[1].toFixed(2)}, salt = 37., dens = .24, speed = .02, life = 42., width = .0017;
		count = ivec2(ceil(span / size)) + 1;
	}
	vec2 g = floor(-.5 * span / size + salt) + vec2(id % count.x, id / count.x);

	// Its light fades away, and then another starts somewhere else in the cell.
	float clock = T / life + h2(g + 5.3) * 17., n = floor(clock), age = clock - n;
	if (h2(g + n * 3.7 + 1.9) > dens) return;
	vec2 middle = (g - salt + .3 + .4 * vec2(h2(g + n * 1.3 + 8.1), h2(g + n * 2.9 + 4.4))) * size;
	float power = (.3 + .7 * h2(g + n + 6.6)) * ss(1., .75, age) * (isThick ? .95 : .5);
	light = vec4(age * life * speed, power, width, isThick ? .2 : .15);

	// Follows both edges of the trail, which turn evenly from bend to bend.
	float run = min(light.x, REACH) * float(gl_VertexID / 2) / ${PIECES}.;
	float beside = min(5.5 * length(vec2(width, 1. / R.y)), size * .5);
	vec2 way = fl(middle), across = vec2(way.y, -way.x) * beside;
	vec2 l = middle - across, r = middle + across, wl = fl(l), wr = fl(r);
	float through = open(middle);
	for (float left = run; left > 0.; left -= BEND) {
		float part = min(left / BEND, 1.);
		vec2 nl = fl(l + wl * BEND), nr = fl(r + wr * BEND);
		l += BEND * part * (wl + (nl - wl) * part * .5);
		r += BEND * part * (wr + (nr - wr) * part * .5);
		wl = mix(wl, nl, part);
		wr = mix(wr, nr, part);
		through *= mix(1., open((l + r) * .5), part);
	}
	way = normalize(wl + wr);
	vec2 gap = r - l;
	bool isRight = gl_VertexID % 2 == 1;
	at = vec4(run, isRight ? beside : -beside, abs(gap.x * way.y - gap.y * way.x) / (2. * beside), through);
	gl_Position = vec4(((isRight ? r : l) * R.y - J) / R * 2., 0, 1);
}
`,
			verticesPerStrip: (PIECES + 1) * 2,
		},
	},
	shared: /* glsl */ `
// The shape of the current, which changes very slowly.
float field(vec2 p) {
	return f3(p * (.75 + s[0] * .5) + s[1] * 40. + T * .001);
}

// The middle of the whirlpool or the spring.
vec2 hub() {
	return C == 1 ? vec2(.28 * SIDE, (s[3] - .5) * .25) : vec2(-.3 * SIDE, (s[3] - .5) * .3 - .1);
}

// The middle and the size of a stone. They alternate between high and low, so
// they never crowd one side of the stream.
vec3 stone(float i) {
	float x = (i - 1.) * .52 + (h2(vec2(i, s[0] * 90.)) - .5) * .2;
	float y = (mod(i, 2.) - .5) * SIDE * (.36 + .3 * h2(vec2(i + 5., s[1] * 90.)));
	return vec3(x, y, mix(.09, .17, h2(vec2(i + 2., s[4] * 90.))));
}
`,
}
