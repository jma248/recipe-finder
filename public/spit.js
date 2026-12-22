// Revolve each photographed layer about the skewer. The other side shares the
// same roast texture. Keep the base and the metal skewer on the fixed axis.
function createRotisserie(canvas, photo, compact = false) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: true });
  if (!gl) return null;

  const program = gl.createProgram();
  function attach(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
  }
  attach(gl.VERTEX_SHADER, `
    attribute vec4 layer;
    attribute vec2 uv;
    varying vec2 coord;
    varying float light;
    uniform float angle;
    void main() {
      float a = layer.w + angle;
      float x = layer.x + layer.z * sin(a);
      float depth = layer.z * cos(a);
      gl_Position = vec4(x * 2.0 - 1.0, 1.0 - layer.y * 2.0, -depth, 1.);
      coord = uv;
      light = .96 + .12 * cos(a + .6) + .15 * pow(abs(sin(a)), 5.);
    }`);
  attach(gl.FRAGMENT_SHADER, `
    precision mediump float;
    uniform sampler2D roast;
    varying vec2 coord;
    varying float light;
    void main() {
      vec4 meat = texture2D(roast, coord);
      if (meat.a < .35) discard;
      gl_FragColor = vec4(meat.rgb * light, 1.);
    }`);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Rotisserie unavailable');
  gl.useProgram(program);

  const scan = document.createElement('canvas');
  const w = scan.width = compact ? 180 : 360;
  const h = scan.height = compact ? 270 : 540;
  const ctx = scan.getContext('2d');
  ctx.drawImage(photo, 0, 0, w, h);
  const pixels = ctx.getImageData(0, 0, w, h).data;
  const vertices = [], triangles = [];
  const sides = compact ? 44 : 80;
  for (let row = 0; row < h; row++) {
    const empty = x => pixels[4 * (row * w + x) + 3] < 150;
    let left = 0, right = w - 1;
    while (left < w / 2 && empty(left)) left++;
    while (right > w / 2 && empty(right)) right--;
    const center = (left + right) / (2 * w);
    const radius = (right - left) / (2 * w);
    for (let i = 0; i <= sides; i++) {
      const a = i * Math.PI * 2 / sides;
      const axis = .5;
      const metal = row < h * .03 || row > h * .972;
      const bias = metal ? 0 : center - axis;
      const r = radius + bias * Math.sin(a);
      vertices.push(metal ? center : axis, row / h, r, a,
        center + radius * .985 * Math.sin(a), row / h);
      if (i < sides && row < h - 1) {
        const k = row * (sides + 1) + i;
        triangles.push(k, k + 1, k + sides + 1, k + 1, k + sides + 2, k + sides + 1);
      }
    }
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(vertices), gl.STATIC_DRAW);
  for (const [name, size, offset] of [['layer', 4, 0], ['uv', 2, 16]]) {
    const location = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 24, offset);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(triangles), gl.STATIC_DRAW);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, photo);
  gl.enable(gl.DEPTH_TEST);
  const angle = gl.getUniformLocation(program, 'angle');
  canvas.width = compact ? 360 : 660;
  canvas.height = compact ? 540 : 990;
  gl.viewport(0, 0, canvas.width, canvas.height);
  canvas.addEventListener('webglcontextlost', () => { photo.hidden = false; });
  return rotation => {
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(angle, rotation);
    gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0);
  };
}
