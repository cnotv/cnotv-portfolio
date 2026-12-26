/** Bows the sheet towards the viewer around its horizontal middle, most of all half way. */
export const BEND_VERTEX_SHADER = `
uniform float share;
varying vec2 vUv;
varying float vLight;

void main() {
  vUv = uv;
  float bend = sin(share * 3.14159265);
  float upright = uv.y * 2.0 - 1.0;
  vec3 bent = position;
  bent.z += bend * (0.5 * cos(upright * 1.45) - 0.22);
  bent.y *= 1.0 - bend * 0.1;
  bent.x *= 1.0 + bend * 0.1 * cos(upright * 1.5);
  bent.x += bend * 0.05 * sin(upright * 2.0);
  vLight = mix(1.0, 0.62 + 0.42 * cos(upright * 1.2), bend);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(bent, 1.0);
}`

/** Pulls the next image in from the side, its middle ahead of its edges and its colours trailing. */
export const BEND_FRAGMENT_SHADER = `
uniform sampler2D before;
uniform sampler2D after;
uniform float share;
uniform float direction;
uniform float colorSplit;
varying vec2 vUv;
varying float vLight;

// Reads both images, laid side by side: the next one is a whole image further along.
vec3 pull(float across) {
  vec3 leaving = texture2D(before, vec2(across, vUv.y)).rgb;
  vec3 arriving = texture2D(after, vec2(across - direction, vUv.y)).rgb;
  float isArriving = direction > 0.0 ? step(1.0, across) : 1.0 - step(0.0, across);
  return mix(leaving, arriving, isArriving);
}

void main() {
  float moved = share * share * share * (share * (share * 6.0 - 15.0) + 10.0);
  float bend = sin(share * 3.14159265);
  float upright = vUv.y - 0.5;
  float lead = (0.25 - upright * upright) * bend * moved * (1.0 - moved) * 2.2;
  float across = vUv.x + direction * (moved + lead);
  float split = direction * bend * bend * colorSplit;
  vec3 color = vec3(pull(across - split).r, pull(across).g, pull(across + split).b);
  gl_FragColor = vec4(color * vLight, 1.0);
  #include <colorspace_fragment>
}`
