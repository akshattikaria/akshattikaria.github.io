// Hero motion: light beam, stars and the pause button. The page reads fully without this file.
(() => {
  const root = document.documentElement;
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('canvas');
  const hold = hero.querySelector('.hold');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let playing = !calm, visible = true, mx = 0, lean = 0, clock = 0, last = 0, frame = 0;

  if (!calm) {
    hold.hidden = false;
    hold.onclick = () => {
      playing = !playing;
      root.classList.toggle('still', !playing);
      hold.textContent = playing ? 'Pause motion' : 'Play motion';
      start();
    };
    if (matchMedia('(hover: hover)').matches) {
      hero.addEventListener('pointermove', e => {
        if (!playing) return;
        mx = e.clientX / innerWidth * 2 - 1;
        root.style.setProperty('--mx', mx.toFixed(3));
        root.style.setProperty('--my', (e.clientY / innerHeight * 2 - 1).toFixed(3));
      }, { passive: true });
    }
  }

  const gl = canvas.getContext('webgl', { premultipliedAlpha: true });
  let uSize, uTime, uLean;
  if (gl) {
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const prog = gl.createProgram();
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));
    gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
      precision highp float;
      #else
      precision mediump float;
      #endif
      uniform vec2 size; uniform float time, lean;
      float hash(vec2 p){ p = fract(p * vec2(123.34, 345.45)); p += dot(p, p + 34.345); return fract(p.x * p.y); }
      void main(){
        vec2 q = gl_FragCoord.xy / size;
        // beam from above the page
        vec2 d = vec2((q.x - .5) * size.x / size.y, 1.12 - q.y);
        float a = atan(d.x, d.y) - lean * .12, l = length(d);
        float w = .5 + .5 * sin(a * 19. + time * .35);
        w *= .75 + .25 * sin(a * 31. - time * .5);
        w += .35 * (.5 + .5 * sin(a * 8. - time * .2));
        float beam = clamp((w * .36 + .42) * smoothstep(.74, .05, abs(a)) * exp(-l * 1.3) * 2., 0., 1.);
        beam *= mix(.62, 1., smoothstep(.86, 1., q.y));  // softer behind the words
        vec3 col = mix(vec3(.45, .54, 1.), vec3(.99, .90, .74), clamp(beam * 1.7, 0., 1.)) * beam * .68;
        float alpha = beam * .68;
        // small stars, thinning out towards the floor
        vec2 g = gl_FragCoord.xy / 26., cell = floor(g);
        float r = hash(cell);
        if (r > .90) {
          vec2 c = vec2(hash(cell + 7.1), hash(cell + 3.7)) * .7 + .15;
          float s = smoothstep(.055, .0, length(fract(g) - c)) * smoothstep(.25, .8, q.y);
          s *= .45 + .35 * sin(time * (.6 + r) + r * 90.);
          col += vec3(.97, .92, .82) * s; alpha = max(alpha, s);
        }
        gl_FragColor = vec4(col, alpha);
      }`));
    gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(prog, 'a');
    gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    uSize = gl.getUniformLocation(prog, 'size'); uTime = gl.getUniformLocation(prog, 'time'); uLean = gl.getUniformLocation(prog, 'lean');
  }

  const paint = () => {
    if (!gl) return;
    gl.uniform2f(uSize, canvas.width, canvas.height); gl.uniform1f(uTime, clock); gl.uniform1f(uLean, lean);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const resize = () => {
    if (!gl) return;
    canvas.width = Math.min(1400, canvas.clientWidth); canvas.height = canvas.clientHeight * canvas.width / canvas.clientWidth;
    gl.viewport(0, 0, canvas.width, canvas.height); paint();
  };
  const step = t => {
    if (!playing || !visible) { frame = 0; return; }
    clock += Math.min(.05, (t - last) / 1000); last = t; lean += (mx - lean) * .04;
    paint(); frame = requestAnimationFrame(step);
  };
  const start = () => { if (!frame && playing && visible) { last = performance.now(); frame = requestAnimationFrame(step); } };

  new IntersectionObserver(e => { visible = e[0].isIntersecting; root.classList.toggle('away', !visible); start(); }).observe(hero);
  addEventListener('resize', resize);
  resize(); start();
})();
