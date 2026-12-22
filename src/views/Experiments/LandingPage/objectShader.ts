export const OBJECT_VERTEX_SHADER = `
varying vec3 vFacing;
varying vec3 vFromCamera;

void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  vFacing = normalMatrix * normal;
  vFromCamera = seen.xyz;
  gl_Position = projectionMatrix * seen;
}`

/** Smooth white plaster. The light stays with the viewer, so faces brighten and dim as an object turns. */
export const OBJECT_FRAGMENT_SHADER = `
uniform float brightness;
varying vec3 vFacing;
varying vec3 vFromCamera;

void main() {
  vec3 facing = normalize(vFacing);
  vec3 toLight = normalize(vec3(0.35, 0.45, 0.85));
  // Plaster lets light in, so its shaded side never goes dark
  float light = mix(0.34, 1.0, pow(0.5 + 0.5 * dot(facing, toLight), 1.2));
  float polish = pow(max(0.0, dot(reflect(normalize(vFromCamera), facing), toLight)), 12.0) * 0.08;
  gl_FragColor = vec4(vec3((light + polish) * brightness), 1.0);
  #include <colorspace_fragment>
}`
