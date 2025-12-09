import React, { useEffect, useRef } from 'react';
import Logo from './Logo';

const Loader: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext("webgl");
    if (!gl) return;

    const vertexShaderSource = `
      attribute vec2 position;
      void main() {
          gl_Position = vec4(position, 0.0, 1.0);
      }
    `;

    const fragmentShaderSource = `
      precision highp float;
      uniform vec2 r;
      uniform float t;

      void main() {
          vec2 FC = gl_FragCoord.xy;
          vec2 p = (FC * 2.0 - r) / r.y;
          float a = atan(p.y, p.x);
          float l = length(p);
          vec3 c = vec3(0.0);

          for(float i = 0.0; i < 15.0; i++) {
              float m = sin(a * 10.0 + t * (2.0 + i * 0.5) - l * 20.0) * 0.05;
              c += vec3(2.0, i * 0.1, 1.0) * 0.0008 / abs(l - 0.5 - m + i * 0.015);
          }

          gl_FragColor = vec4(c, 1.0);
      }
    `;

    const createShader = (gl: WebGLRenderingContext, type: number, source: string) => {
        const shader = gl.createShader(type);
        if (!shader) return null;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
            console.error(gl.getShaderInfoLog(shader));
            return null;
        }
        return shader;
    };

    const program = gl.createProgram();
    if (!program) return;
    
    const vs = createShader(gl, gl.VERTEX_SHADER, vertexShaderSource);
    const fs = createShader(gl, gl.FRAGMENT_SHADER, fragmentShaderSource);
    
    if (!vs || !fs) return;

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    gl.useProgram(program);

    const quadBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1,  1, -1, -1, 1,
        1, -1,  1, 1,  -1, 1
    ]), gl.STATIC_DRAW);

    const positionLoc = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(positionLoc);
    gl.vertexAttribPointer(positionLoc, 2, gl.FLOAT, false, 0, 0);

    const resolutionLoc = gl.getUniformLocation(program, "r");
    const timeLoc = gl.getUniformLocation(program, "t");

    let animationId: number;
    const start = performance.now();

    const render = () => {
        const now = performance.now();
        const time = (now - start) * 0.001;
        
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);

        gl.uniform2f(resolutionLoc, canvas.width, canvas.height);
        gl.uniform1f(timeLoc, time);
        
        gl.drawArrays(gl.TRIANGLES, 0, 6);
        animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
        cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-black flex flex-col items-center justify-center">
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
        <div className="relative z-10 flex flex-col items-center animate-in fade-in zoom-in duration-500">
            <div className="mb-6 filter drop-shadow-[0_0_30px_rgba(34,211,238,0.6)]">
                <Logo size={120} animated />
            </div>
            <h1 className="text-6xl font-black text-white tracking-tighter mix-blend-overlay opacity-90">FLUX</h1>
            <div className="mt-8 flex gap-3 justify-center">
                 <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce"></div>
                 <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce delay-75"></div>
                 <div className="w-2 h-2 bg-cyan-400 rounded-full animate-bounce delay-150"></div>
            </div>
        </div>
    </div>
  );
};

export default Loader;