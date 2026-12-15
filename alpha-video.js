/* iPhone／Safari 不支援透明 WebM：改播「左半顏色、右半透明度」的 MP4，用 WebGL 即時合成到畫布上。
 * createAlphaView(video) 回傳取代影片顯示的 canvas；無法使用 WebGL 時回傳 null。 */
window.needsAlphaView = navigator.vendor.startsWith("Apple") || new URLSearchParams(location.search).has("ios");

window.createAlphaView = (video) => {
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl", { alpha: true, premultipliedAlpha: true, antialias: false });
  if (!gl) return null;

  const setup = () => {
    const program = gl.createProgram();
    const add = (type, source) => {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    };
    add(gl.VERTEX_SHADER, `attribute vec2 p; varying vec2 uv;
      void main() { uv = vec2(p.x, 1. - p.y); gl_Position = vec4(p * 2. - 1., 0., 1.); }`);
    // 取樣避開左右兩半的交界，避免邊緣混色
    add(gl.FRAGMENT_SHADER, `precision mediump float; varying highp vec2 uv; uniform sampler2D t; uniform float px;
      void main() {
        float x = clamp(uv.x * .5, px, .5 - px);
        float a = texture2D(t, vec2(x + .5, uv.y)).r;
        gl_FragColor = vec4(texture2D(t, vec2(x, uv.y)).rgb * a, a);
      }`);
    gl.linkProgram(program);
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const p = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(p);
    gl.vertexAttribPointer(p, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    return gl.getUniformLocation(program, "px");
  };
  let px = setup();
  let drawn = -1;
  // 手機切到背景再回來時，繪圖資源可能被系統收回
  canvas.addEventListener("webglcontextlost", (e) => e.preventDefault());
  canvas.addEventListener("webglcontextrestored", () => { px = setup(); drawn = -1; });
  video.addEventListener("loadstart", () => { drawn = -1; });

  canvas.draw = () => {
    if (video.readyState < 2 || video.currentTime === drawn || gl.isContextLost()) return;
    drawn = video.currentTime;
    const w = video.videoWidth / 2;
    const h = video.videoHeight;
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    gl.viewport(0, 0, w, h);
    gl.uniform1f(px, .5 / video.videoWidth);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, video);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const loop = () => { canvas.draw(); requestAnimationFrame(loop); };
  loop();

  video.classList.add("source");
  canvas.className = "view transparent";
  video.after(canvas);
  return canvas;
};
