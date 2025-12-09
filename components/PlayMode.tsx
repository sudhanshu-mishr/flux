import React, { useEffect, useRef, useState } from 'react';
import { Camera, RefreshCw, MessageCircle, X, Send, Sparkles, AlertTriangle, Sliders, Smile } from 'lucide-react';
import { GoogleGenAI, Chat } from "@google/genai";
import { STICKERS } from '../constants';

interface Point {
  x: number;
  y: number;
  vx: number;
  vy: number;
  relX: number; // Relative position from sphere center
  relY: number; // Relative position from sphere center
  color: string;
  size: number;
}

interface Star {
  x: number;
  y: number;
  size: number;
  opacity: number;
  speed: number;
  depth: number; // 0 (far) to 1 (close)
}

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const PlayMode: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const motionCanvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const streamRef = useRef<MediaStream | null>(null);
  
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isRateLimited, setIsRateLimited] = useState(false);

  // Chat State
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([{
    role: 'model',
    text: "Hey! I'm Luna. ✨ Type a short word (max 2) to see magic."
  }]);
  const [inputMessage, setInputMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showStickers, setShowStickers] = useState(false);
  
  const chatSessionRef = useRef<Chat | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Particle System State
  const particlesRef = useRef<Point[]>([]);
  const starsRef = useRef<Star[]>([]);
  const numParticles = 1200;
  
  // Physics Controls
  const [shatterIntensity, setShatterIntensity] = useState(1.5);
  const shatterIntensityRef = useRef(1.5);
  const [showSettings, setShowSettings] = useState(false);

  // Motion detection state
  const prevFrameRef = useRef<Uint8ClampedArray | null>(null);
  const shatterStateRef = useRef<number>(0); 
  
  // Target tracking for the sphere center
  const targetCenterRef = useRef<{x: number, y: number}>({ x: 0, y: 0 });

  // Gesture/Text Recognition State
  const gestureIntervalRef = useRef<any>(null);
  const activeGestureRef = useRef<string | null>(null);
  const textTargetsRef = useRef<{x: number, y: number}[]>([]);
  const rateLimitEndRef = useRef<number>(0);
  const customTextTimerRef = useRef<any>(null);
  const isCustomTextActiveRef = useRef<boolean>(false);

  useEffect(() => {
    // Set initial target center to screen center
    targetCenterRef.current = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    
    initParticles();
    initStars();
    
    // Start animation immediately (Ambient Mode)
    animate();
    
    // Initialize Gemini Chat
    if (process.env.API_KEY) {
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        chatSessionRef.current = ai.chats.create({
          model: 'gemini-2.5-flash-lite',
          config: {
            systemInstruction: "You are Luna, a cool, minimal, and aesthetic AI companion. You speak in short, lowercase sentences. You like tech, space, and chill vibes. Use emojis sparingly but effectively.",
          },
        });
      } catch (e) {
        console.error("Failed to init chat", e);
      }
    }

    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (gestureIntervalRef.current) clearInterval(gestureIntervalRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (customTextTimerRef.current) clearTimeout(customTextTimerRef.current);
    };
  }, []);

  useEffect(() => {
    shatterIntensityRef.current = shatterIntensity;
  }, [shatterIntensity]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isChatOpen]);

  const initParticles = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const particles: Point[] = [];
    // Crystal Blue Palette with a hint of purple
    const colors = ['#a5f3fc', '#67e8f9', '#22d3ee', '#06b6d4', '#e0f2fe', '#c084fc'];

    const sphereRadius = Math.min(width, height) * 0.15;

    for (let i = 0; i < numParticles; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos((Math.random() * 2) - 1);
      
      // Calculate relative position from (0,0)
      const relX = sphereRadius * Math.sin(phi) * Math.cos(theta);
      const relY = sphereRadius * Math.sin(phi) * Math.sin(theta);
      
      // Initial position spread randomly for ambient mode
      const x = Math.random() * width;
      const y = Math.random() * height;

      particles.push({
        x,
        y,
        vx: (Math.random() - 0.5) * 0.5,
        vy: (Math.random() - 0.5) * 0.5,
        relX,
        relY,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 2 + 1
      });
    }
    particlesRef.current = particles;
  };

  const initStars = () => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const stars: Star[] = [];
    for (let i = 0; i < 300; i++) {
      const depth = Math.random(); // 0 to 1, where 1 is closest
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.pow(depth, 2) * 2 + 0.5, // Non-linear size scaling for depth perception
        opacity: 0.1 + depth * 0.7, // Closer stars are brighter
        speed: (Math.random() * 0.5 + 0.1) * (depth + 0.2), // Closer stars move faster
        depth
      });
    }
    starsRef.current = stars;
  };

  const createTextTargets = (text: string) => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = 'black';
    ctx.fillRect(0, 0, width, height);
    
    ctx.fillStyle = 'white';
    
    // Adjust font size based on text length
    const fontSize = text.length > 5 ? 150 : 300;
    ctx.font = `bold ${fontSize}px sans-serif`; 
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, width / 2, height / 2);

    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    
    const validPoints: {x: number, y: number}[] = [];
    // Sampling pixels where text is drawn
    for(let i = 0; i < data.length; i += 4 * 6) { // Stride to reduce density
        if (data[i] > 100) { // Check red channel for white text
            const index = i / 4;
            const x = index % width;
            const y = Math.floor(index / width);
            validPoints.push({x, y});
        }
    }

    // Map particles to points
    const targets = [];
    if (validPoints.length > 0) {
        for(let i = 0; i < numParticles; i++) {
            targets.push(validPoints[i % validPoints.length]);
        }
    } else {
         // Fallback to center if something failed
         for(let i = 0; i < numParticles; i++) {
             targets.push({x: width/2, y: height/2});
         }
    }
    textTargetsRef.current = targets;
  };

  const detectGesture = async () => {
    // Skip if custom text (from chat) is currently being displayed
    if (isCustomTextActiveRef.current) return;

    // Check for active cooldown (due to previous errors)
    if (Date.now() < rateLimitEndRef.current) {
        if (!isRateLimited) setIsRateLimited(true);
        return;
    }
    if (isRateLimited) setIsRateLimited(false);

    // Safety checks
    if (!videoRef.current || !process.env.API_KEY || videoRef.current.readyState < 2) return;

    // Optimization: Skip gesture check if user is moving vigorously (shattering crystals)
    if (shatterStateRef.current > 0.6) return;

    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    // Use lower quality (0.5) to reduce payload size and speed up transmission
    const base64Data = canvas.toDataURL('image/jpeg', 0.5).split(',')[1];

    try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-lite',
            contents: {
                parts: [
                    { inlineData: { mimeType: 'image/jpeg', data: base64Data } },
                    { text: "Analyze the hand gesture. Return 'THUMBS_UP' for thumbs up, 'OPEN_PALM' for open hand/palm. Else 'NONE'." }
                ]
            }
        });

        const gesture = response.text?.trim().toUpperCase();
        
        if (gesture?.includes('THUMBS_UP')) {
            if (activeGestureRef.current !== 'THUMBS_UP') {
                createTextTargets('Hi');
                activeGestureRef.current = 'THUMBS_UP';
            }
        } else if (gesture?.includes('OPEN_PALM')) {
            if (activeGestureRef.current !== 'OPEN_PALM') {
                createTextTargets('Bye');
                activeGestureRef.current = 'OPEN_PALM';
            }
        } else {
            activeGestureRef.current = null;
        }

    } catch (e: any) {
        let isQuotaError = false;
        const msg = e.message || e.toString();
        if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) isQuotaError = true;
        if (e.error && (e.error.code === 429 || e.error.status === 'RESOURCE_EXHAUSTED')) isQuotaError = true;
        if (e.status === 429) isQuotaError = true;

        if (isQuotaError) {
             console.warn("Gesture API rate limit hit. Pausing detection for 60s.");
             rateLimitEndRef.current = Date.now() + 60000;
             setIsRateLimited(true);
        } else {
             console.warn("Gesture API error. Pausing detection for 10s.", e);
             rateLimitEndRef.current = Date.now() + 10000;
        }
    }
  };

  const startCamera = async () => {
    if (isLoading) return;
    setIsLoading(true);
    setError(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      
      if (!videoRef.current) {
        stream.getTracks().forEach(track => track.stop());
        return;
      }

      streamRef.current = stream;
      videoRef.current.srcObject = stream;
      await videoRef.current.play();
      
      setPermissionGranted(true);
      
      // Start gesture detection loop 
      // 5000ms (5s) to avoid rate limits
      gestureIntervalRef.current = setInterval(detectGesture, 5000);

    } catch (err: any) {
      console.error(err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
         setError("Camera permission denied. Please allow camera access to play.");
      } else {
         setError("Failed to access camera. " + (err.message || "Unknown error"));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !chatSessionRef.current) return;
    
    const newMessage = inputMessage;
    
    // Check if message is 1-2 words for particle effect
    const wordCount = newMessage.trim().split(/\s+/).length;
    if (wordCount <= 2) {
        isCustomTextActiveRef.current = true;
        activeGestureRef.current = 'CHAT_TEXT'; // Override gesture indicator
        createTextTargets(newMessage.toUpperCase());
        
        if (customTextTimerRef.current) clearTimeout(customTextTimerRef.current);
        customTextTimerRef.current = setTimeout(() => {
            isCustomTextActiveRef.current = false;
            activeGestureRef.current = null;
        }, 8000); // Show text for 8 seconds
    }

    setInputMessage('');
    setMessages(prev => [...prev, { role: 'user', text: newMessage }]);
    setIsTyping(true);
    setShowStickers(false);

    try {
      const result = await chatSessionRef.current.sendMessage({ message: newMessage });
      const response = result.text;
      setMessages(prev => [...prev, { role: 'model', text: response }]);
    } catch (e: any) {
      console.error("Chat error", e);
      
      let errorMessage = "Lost connection to the stars... try again?";
      
      // Check for quota limits
      const msg = e.message || e.toString();
      if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
         errorMessage = "I need a moment to recharge my crystals. (Rate Limit Exceeded - Please wait)";
      } else if (msg.includes('503') || msg.includes('UNAVAILABLE')) {
         errorMessage = "The connection is a bit static. Try again in a moment.";
      }

      setMessages(prev => [...prev, { role: 'model', text: errorMessage }]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleSticker = (sticker: string) => {
    setInputMessage(prev => prev + sticker);
  };

  const detectMotion = (ctx: CanvasRenderingContext2D, width: number, height: number): { x: number, y: number, strength: number } | null => {
    if (!videoRef.current || videoRef.current.readyState < 2) return null;
    
    // Draw current video frame to canvas
    ctx.drawImage(videoRef.current, 0, 0, width, height);
    
    const imageData = ctx.getImageData(0, 0, width, height);
    const data = imageData.data;
    const length = data.length;

    let motionX = 0;
    let motionY = 0;
    let totalMotion = 0;

    // Compare with previous frame
    if (prevFrameRef.current) {
      // Step by 4 (pixels) for performance optimization
      for (let i = 0; i < length; i += 4 * 8) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        
        const pr = prevFrameRef.current[i];
        const pg = prevFrameRef.current[i + 1];
        const pb = prevFrameRef.current[i + 2];

        const diff = Math.abs(r - pr) + Math.abs(g - pg) + Math.abs(b - pb);
        
        if (diff > 50) { // Motion threshold
           const pixelIndex = i / 4;
           const x = pixelIndex % width;
           const y = Math.floor(pixelIndex / width);
           
           motionX += x;
           motionY += y;
           totalMotion++;
        }
      }
    }

    prevFrameRef.current = new Uint8ClampedArray(data);

    if (totalMotion > 10) {
      return {
        x: motionX / totalMotion,
        y: motionY / totalMotion,
        strength: totalMotion
      };
    }
    return null;
  };

  const drawCrystal = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) => {
    ctx.save();
    // Glow effect
    ctx.shadowBlur = 8;
    ctx.shadowColor = color;

    // Diamond/Crystal shape
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.8, y);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size * 0.8, y);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
    
    ctx.restore();

    // Inner highlight
    ctx.fillStyle = "rgba(255,255,255,0.6)";
    ctx.beginPath();
    ctx.moveTo(x, y - size * 0.6);
    ctx.lineTo(x + size * 0.3, y);
    ctx.lineTo(x, y + size * 0.6);
    ctx.lineTo(x - size * 0.3, y);
    ctx.fill();
  };

  const animate = () => {
    if (!canvasRef.current) return;

    const ctx = canvasRef.current.getContext('2d');
    const motionCtx = motionCanvasRef.current ? motionCanvasRef.current.getContext('2d') : null;
    
    if (!ctx) return;

    const width = canvasRef.current.width = window.innerWidth;
    const height = canvasRef.current.height = window.innerHeight;
    
    // --- Motion Detection Logic (Only if camera active) ---
    let motion = null;
    if (motionCtx && videoRef.current && videoRef.current.readyState >= 2) {
        const mWidth = 320;
        const mHeight = 240;
        motionCanvasRef.current!.width = mWidth;
        motionCanvasRef.current!.height = mHeight;
        motion = detectMotion(motionCtx, mWidth, mHeight);
    }
    
    // Update Sphere Center Target
    let targetX = width / 2;
    let targetY = height / 2;

    if (motion) {
      // Map motion coordinates (video space) to screen space (canvas space)
      // Mirror X axis because webcam acts like a mirror
      const mWidth = 320;
      const mHeight = 240;
      targetX = width - (motion.x / mWidth) * width;
      targetY = (motion.y / mHeight) * height;

      // Update shatter state based on motion strength
      const strength = Math.min(motion.strength / 200, 1); 
      if (strength > 0.3) {
        shatterStateRef.current = Math.min(shatterStateRef.current + 0.1, 1);
      } else {
        shatterStateRef.current = Math.max(shatterStateRef.current - 0.05, 0);
      }
    } else {
      // No motion, slowly reform
      shatterStateRef.current = Math.max(shatterStateRef.current - 0.05, 0);
    }

    // Smoothly move the actual center towards the target center
    targetCenterRef.current.x += (targetX - targetCenterRef.current.x) * 0.1;
    targetCenterRef.current.y += (targetY - targetCenterRef.current.y) * 0.1;

    // --- Background Rendering ---
    const time = Date.now() * 0.0005;

    // Deep space background
    ctx.fillStyle = '#020617'; 
    ctx.fillRect(0, 0, width, height);

    // Subtle drifting nebulae
    const gradient1 = ctx.createRadialGradient(
      width * 0.3 + Math.sin(time * 0.5) * 50, height * 0.4 + Math.cos(time * 0.3) * 50, 0,
      width * 0.3 + Math.sin(time * 0.5) * 50, height * 0.4 + Math.cos(time * 0.3) * 50, width * 0.8
    );
    gradient1.addColorStop(0, 'rgba(6, 182, 212, 0.08)'); // Cyan
    gradient1.addColorStop(1, 'transparent');
    ctx.fillStyle = gradient1;
    ctx.fillRect(0, 0, width, height);

    // Calculate Parallax Offset
    const parallaxX = (width * 0.5 - targetCenterRef.current.x) * 0.1;
    const parallaxY = (height * 0.5 - targetCenterRef.current.y) * 0.1;

    // Draw Stars
    ctx.fillStyle = '#e2e8f0';
    starsRef.current.forEach(star => {
      // Continuous vertical scroll
      star.y -= star.speed;
      
      // Wrap around logic
      if (star.y < -10) {
        star.y = height + 10;
        star.x = Math.random() * width;
      }

      // Apply Parallax effect
      const drawX = star.x + (parallaxX * star.depth);
      const drawY = star.y + (parallaxY * star.depth);

      // Twinkle effect
      const twinkle = Math.sin(time * (3 + star.depth * 5) + star.x) * 0.3 * star.depth;
      ctx.globalAlpha = Math.max(0, Math.min(1, star.opacity + twinkle));
      
      ctx.beginPath();
      ctx.arc(drawX, drawY, star.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    // --- Particle Physics & Rendering ---
    const centerX = targetCenterRef.current.x;
    const centerY = targetCenterRef.current.y;
    const isShattering = shatterStateRef.current > 0.1;
    const isGestureActive = (activeGestureRef.current === 'THUMBS_UP' || activeGestureRef.current === 'OPEN_PALM' || activeGestureRef.current === 'CHAT_TEXT');
    
    // Physics constants
    const explosionForce = 2.0 * shatterIntensityRef.current; 

    // Check if we are in "Interactive Mode" (camera active) or "Ambient Mode"
    const isInteractive = !!(videoRef.current && videoRef.current.srcObject);
    const hasTextTarget = isGestureActive && textTargetsRef.current.length > 0;

    particlesRef.current.forEach((p, i) => {
      if (hasTextTarget) {
           // GESTURE / TEXT MODE (Overrides Ambient)
          const target = textTargetsRef.current[i % textTargetsRef.current.length];
          const dx = target.x - p.x;
          const dy = target.y - p.y;
          p.vx += dx * 0.05;
          p.vy += dy * 0.05;
          p.vx *= 0.8;
          p.vy *= 0.8;
          p.x += p.vx;
          p.y += p.vy;
      } else if (!isInteractive) {
          // AMBIENT MODE: Random drifting
          p.x += p.vx * 2;
          p.y += p.vy * 2;

          // Wrap around screen
          if (p.x < 0) p.x = width;
          if (p.x > width) p.x = 0;
          if (p.y < 0) p.y = height;
          if (p.y > height) p.y = 0;
          
          // Gently drift towards relative position to prep for transition, but mostly random
          p.vx += (Math.random() - 0.5) * 0.02;
          p.vy += (Math.random() - 0.5) * 0.02;
          
          // Clamp velocity
          p.vx = Math.max(Math.min(p.vx, 1), -1);
          p.vy = Math.max(Math.min(p.vy, 1), -1);

      } else {
        // SPHERE / SHATTER MODE
        const homeX = centerX + p.relX;
        const homeY = centerY + p.relY;

        if (isShattering) {
            const dx = p.x - centerX;
            const dy = p.y - centerY;
            const dist = Math.sqrt(dx * dx + dy * dy) || 1;
            const force = (explosionForce * shatterStateRef.current * 10) / dist;
            p.vx += (dx / dist) * force;
            p.vy += (dy / dist) * force;
            p.vx += (Math.random() - 0.5) * 0.5;
            p.vy += (Math.random() - 0.5) * 0.5;
        } else {
            const dx = homeX - p.x;
            const dy = homeY - p.y;
            p.vx += dx * 0.05;
            p.vy += dy * 0.05;
        }
        
        p.vx *= 0.92;
        p.vy *= 0.92;
        p.x += p.vx;
        p.y += p.vy;
      }

      drawCrystal(ctx, p.x, p.y, p.size, p.color);
    });

    requestRef.current = requestAnimationFrame(animate);
  };

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      {/* Hidden Video & Motion Canvas */}
      <video ref={videoRef} className="hidden" playsInline muted />
      <canvas ref={motionCanvasRef} className="hidden" />

      {/* Main Display Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 z-0 block" />

      {/* Overlay for Ambient Mode */}
      {!permissionGranted && (
          <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/30 backdrop-blur-[2px]">
               <h1 className="text-4xl md:text-6xl font-thin text-white mb-8 tracking-[0.2em] animate-in fade-in slide-in-from-bottom-8 duration-1000">LABS</h1>
               
               <button 
                onClick={startCamera}
                disabled={isLoading}
                className="group relative flex items-center gap-3 bg-white/5 hover:bg-white/10 backdrop-blur-xl border border-white/20 text-white px-8 py-4 rounded-full transition-all hover:scale-105 active:scale-95 disabled:opacity-50 overflow-hidden shadow-[0_0_30px_rgba(34,211,238,0.2)]"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-1000"></div>
                {isLoading ? <RefreshCw className="animate-spin" size={24} /> : <Camera size={24} className="text-cyan-400" />}
                <span className="text-lg font-light tracking-wider">{isLoading ? 'INITIALIZING...' : 'START FLUX'}</span>
              </button>
              
              <p className="mt-6 text-white/40 text-sm font-light tracking-wide max-w-md text-center">
                  Enable camera to interact with the particle field using hand gestures.
              </p>
          </div>
      )}

      {/* Settings Overlay (Only visible when active) */}
      {permissionGranted && showSettings && (
        <div className="absolute top-20 left-6 z-30 bg-black/40 backdrop-blur-md border border-white/10 p-4 rounded-xl w-64 animate-in slide-in-from-left-4 fade-in">
           <div className="flex justify-between items-center mb-4">
              <h3 className="text-white text-sm font-medium">Flux Engine</h3>
              <button onClick={() => setShowSettings(false)} className="text-white/50 hover:text-white"><X size={16}/></button>
           </div>
           
           <div className="space-y-4">
               <div>
                   <label className="text-xs text-white/60 mb-1 block">Shatter Intensity</label>
                   <input 
                    type="range" 
                    min="0.5" 
                    max="5" 
                    step="0.1"
                    value={shatterIntensity}
                    onChange={(e) => setShatterIntensity(parseFloat(e.target.value))}
                    className="w-full h-1 bg-white/20 rounded-lg appearance-none cursor-pointer [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:rounded-full"
                   />
                   <div className="flex justify-between text-[10px] text-white/40 mt-1">
                       <span>Subtle</span>
                       <span>Explosive</span>
                   </div>
               </div>
           </div>
        </div>
      )}

      {/* Controls (Top Left) */}
      <div className="absolute top-6 left-6 z-20 flex gap-4">
        {permissionGranted && (
            <button 
                onClick={() => setShowSettings(!showSettings)}
                className={`p-3 rounded-full backdrop-blur-md border transition-all ${showSettings ? 'bg-cyan-500/20 border-cyan-500 text-cyan-400' : 'bg-white/5 border-white/10 text-white hover:bg-white/10'}`}
            >
                <Sliders size={20} />
            </button>
        )}
      </div>

      {/* Gesture Indicator */}
      {permissionGranted && (
          <div className="absolute top-6 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
              <div className={`px-4 py-1.5 rounded-full backdrop-blur-md border flex items-center gap-2 transition-all duration-500 ${activeGestureRef.current ? 'bg-cyan-500/10 border-cyan-500/50 text-cyan-400' : 'bg-black/20 border-white/5 text-white/30'}`}>
                  <Sparkles size={14} className={activeGestureRef.current ? 'animate-pulse' : ''} />
                  <span className="text-xs font-mono uppercase tracking-widest">
                      {isRateLimited ? 'Cooling Down' : activeGestureRef.current === 'CHAT_TEXT' ? 'TEXT MODE' : activeGestureRef.current || 'Scanning'}
                  </span>
              </div>
          </div>
      )}

      {/* Error Toast */}
      {error && (
        <div className="absolute top-20 left-6 z-30 bg-red-500/10 backdrop-blur-md border border-red-500/20 text-red-400 px-4 py-3 rounded-xl flex items-center gap-3 max-w-sm">
            <AlertTriangle size={18} />
            <p className="text-sm">{error}</p>
        </div>
      )}

      {/* Chat Interface */}
      <div className={`absolute right-6 z-20 transition-all duration-500 ease-out flex flex-col items-end ${isChatOpen ? 'bottom-24 top-24' : 'bottom-6'}`}>
        {!isChatOpen && (
          <button 
            onClick={() => setIsChatOpen(true)}
            className="w-14 h-14 bg-gradient-to-tr from-cyan-500 to-blue-600 rounded-full flex items-center justify-center text-white shadow-lg hover:scale-110 transition-transform group"
          >
            <MessageCircle className="group-hover:rotate-12 transition-transform" />
          </button>
        )}

        {isChatOpen && (
          <div className="w-80 h-full flex flex-col bg-gray-900/80 backdrop-blur-xl border border-white/10 rounded-3xl shadow-2xl overflow-hidden animate-in slide-in-from-bottom-10 fade-in">
            {/* Chat Header */}
            <div className="p-4 border-b border-white/5 flex justify-between items-center bg-white/5">
              <div className="flex items-center gap-3">
                <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 p-0.5">
                        <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Luna&backgroundColor=b6e3f4" className="rounded-full bg-black" alt="AI" />
                    </div>
                    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 border-2 border-gray-900 rounded-full"></div>
                </div>
                <div>
                  <h3 className="text-white font-medium text-sm">Luna</h3>
                  <p className="text-xs text-white/50">Online</p>
                </div>
              </div>
              <button onClick={() => setIsChatOpen(false)} className="text-white/50 hover:text-white p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={18} />
              </button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin scrollbar-thumb-white/10 scrollbar-track-transparent">
              {messages.map((msg, idx) => (
                <div key={idx} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] p-3 rounded-2xl text-sm leading-relaxed ${
                    msg.role === 'user' 
                      ? 'bg-cyan-600 text-white rounded-tr-sm' 
                      : 'bg-white/10 text-gray-200 rounded-tl-sm'
                  }`}>
                    {msg.text}
                  </div>
                </div>
              ))}
              {isTyping && (
                 <div className="flex justify-start">
                    <div className="bg-white/10 px-4 py-3 rounded-2xl rounded-tl-sm flex gap-1">
                        <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '0ms'}}></div>
                        <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '150ms'}}></div>
                        <div className="w-2 h-2 bg-white/40 rounded-full animate-bounce" style={{ animationDelay: '300ms'}}></div>
                    </div>
                 </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-4 bg-white/5 border-t border-white/5 relative">
              {showStickers && (
                  <div className="absolute bottom-full left-0 right-0 bg-gray-800/90 backdrop-blur-xl border-t border-white/10 p-4 grid grid-cols-6 gap-2 h-40 overflow-y-auto animate-in slide-in-from-bottom-2">
                      {STICKERS.map(s => (
                          <button key={s} onClick={() => handleSticker(s)} className="text-xl hover:scale-125 transition-transform p-1">
                              {s}
                          </button>
                      ))}
                  </div>
              )}
              
              <div className="flex gap-2 items-center bg-black/40 rounded-full px-4 py-2 border border-white/10 focus-within:border-cyan-500/50 transition-colors">
                <button 
                    onClick={() => setShowStickers(!showStickers)}
                    className={`text-white/50 hover:text-cyan-400 transition-colors ${showStickers ? 'text-cyan-400' : ''}`}
                >
                    <Smile size={20} />
                </button>
                <input 
                  type="text" 
                  value={inputMessage}
                  onChange={(e) => setInputMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  placeholder="Say something..."
                  className="bg-transparent border-none focus:ring-0 text-white text-sm w-full placeholder-white/30"
                />
                <button 
                  onClick={handleSendMessage}
                  disabled={!inputMessage.trim()}
                  className="text-cyan-400 disabled:opacity-30 hover:scale-110 transition-transform"
                >
                  <Send size={18} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default PlayMode;