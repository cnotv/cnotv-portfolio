export const OBJECT_VERTEX_SHADER = `
varying vec3 vFacing;
varying vec3 vFromCamera;

void main() {
  vec4 seen = modelViewMatrix * vec4(position, 1.0);
  vFacing = normalMatrix * normal;
  vFromCamera = seen.xyz;
  gl_Position = projectionMatrix * seen;
}`

/** White plaster. The light stays with the viewer, so faces brighten and dim as an object turns. */
export const OBJECT_FRAGMENT_SHADER = `
uniform float brightness;
uniform float shade;
uniform float footShadow;
uniform float radius;
varying vec3 vFacing;
varying vec3 vFromCamera;

void main() {
  vec3 facing = normalize(vFacing);
  vec3 toLight = normalize(vec3(0.35, 0.45, 0.85));
  float light = mix(shade, 1.0, pow(0.5 + 0.5 * dot(facing, toLight), 1.2));
  float polish = pow(max(0.0, dot(reflect(normalize(vFromCamera), facing), toLight)), 12.0) * 0.08;
  float height = smoothstep(-radius * 0.7, radius * 0.5, vFromCamera.y);
  float grounded = mix(1.0 - footShadow, 1.0, height);
  gl_FragColor = vec4(vec3((light + polish) * grounded * brightness), 1.0);
  #include <colorspace_fragment>
}`
