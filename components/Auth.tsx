
import React, { useState, useRef, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { RoundedBox, Float, Html, Environment, useCursor, Sparkles as SparklesDrei } from '@react-three/drei';
import * as THREE from 'three';
import { ArrowRight, Sparkles } from 'lucide-react';
import Logo from './Logo';
import NeonInput from './NeonInput';
import { loginUser, registerUser } from '../services/apiService';

// --- 3D Components (Kept for aesthetics) ---

const WarBot = ({ mode, focusedField, isMobile }: { mode: 'login' | 'register', focusedField: string | null, isMobile: boolean }) => {
  const groupRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const armLeftRef = useRef<THREE.Group>(null);
  const [sayingHi, setSayingHi] = useState(true);
  
  const { mouse } = useThree();

  useEffect(() => {
     const timer = setTimeout(() => setSayingHi(false), 4000);
     return () => clearTimeout(timer);
  }, []);

  useFrame((state) => {
    if (groupRef.current && headRef.current && armLeftRef.current) {
      const t = state.clock.getElapsedTime();
      groupRef.current.position.y = Math.sin(t * 1) * 0.05;
      const mouseX = mouse.x * 0.5;
      const mouseY = mouse.y * 0.2;
      const targetRotY = isMobile ? 0 : (mode === 'register' ? 0.3 : -0.3);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetRotY + mouseX * 0.5, 0.03);
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, -mouseY * 0.5, 0.03);
      headRef.current.rotation.y = THREE.MathUtils.lerp(headRef.current.rotation.y, mouseX, 0.1);
      headRef.current.rotation.x = THREE.MathUtils.lerp(headRef.current.rotation.x, -mouseY, 0.1);
      if (sayingHi) {
          armLeftRef.current.rotation.x = THREE.MathUtils.lerp(armLeftRef.current.rotation.x, -0.5, 0.1);
          armLeftRef.current.rotation.z = Math.sin(t * 12) * 0.3 + 2.5; 
      } else {
          armLeftRef.current.rotation.x = THREE.MathUtils.lerp(armLeftRef.current.rotation.x, 0, 0.05);
          armLeftRef.current.rotation.z = THREE.MathUtils.lerp(armLeftRef.current.rotation.z, 0.2, 0.05);
      }
    }
  });

  const armorMaterial = <meshStandardMaterial color="#2d3748" metalness={0.6} roughness={0.4} />;
  const plateMaterial = <meshStandardMaterial color="#1a202c" metalness={0.8} roughness={0.3} />;
  const glowMaterial = <meshBasicMaterial color="#ef4444" />;

  return (
    <group ref={groupRef} position={[0, -0.8, 0]} scale={1.4}>
       <Float speed={1.5} rotationIntensity={0.1} floatIntensity={0.1}>
        {sayingHi && (
            <Html position={[1.2, 2.2, 0]} center distanceFactor={10} zIndexRange={[100, 0]}>
                <div className="bg-red-500/10 backdrop-blur-md border border-red-500/50 text-red-100 px-4 py-1 rounded-sm font-mono text-xs whitespace-nowrap animate-in fade-in slide-in-from-bottom-2 tracking-widest">
                    SYSTEM ONLINE_
                </div>
            </Html>
        )}
        <group ref={headRef} position={[0, 1.3, 0]}>
            <RoundedBox args={[0.5, 0.45, 0.55]} radius={0.05}>{armorMaterial}</RoundedBox>
            <mesh position={[0, 0.05, 0.25]}><boxGeometry args={[0.4, 0.08, 0.1]} />{glowMaterial}</mesh>
            <mesh position={[0.2, 0.25, -0.1]}><cylinderGeometry args={[0.02, 0.02, 0.4]} /><meshStandardMaterial color="#718096" /></mesh>
            <pointLight position={[0, 0, 0.5]} color="red" distance={1} intensity={2} />
        </group>
        <mesh position={[0, 1.0, 0]}><cylinderGeometry args={[0.15, 0.2, 0.2]} /><meshStandardMaterial color="#171717" /></mesh>
        <group position={[0, 0.5, 0]}>
            <RoundedBox args={[0.8, 0.9, 0.6]} radius={0.1}>{plateMaterial}</RoundedBox>
            <RoundedBox args={[0.6, 0.5, 0.7]} radius={0.05} position={[0, 0.1, 0]}>{armorMaterial}</RoundedBox>
            <mesh position={[0, 0.2, 0.36]}><circleGeometry args={[0.12, 32]} /><meshBasicMaterial color="#fbbf24" transparent opacity={0.8} /></mesh>
        </group>
        <group position={[-0.6, 0.85, 0]}><RoundedBox args={[0.5, 0.5, 0.5]} radius={0.1}>{plateMaterial}</RoundedBox></group>
        <group position={[0.6, 0.85, 0]}><RoundedBox args={[0.5, 0.5, 0.5]} radius={0.1}>{plateMaterial}</RoundedBox></group>
        <group ref={armLeftRef} position={[0.65, 0.7, 0]}> 
             <group position={[0, -0.4, 0]}> 
                <RoundedBox args={[0.25, 0.7, 0.3]} radius={0.05}>{armorMaterial}</RoundedBox>
                <group position={[0, -0.4, 0]}><RoundedBox args={[0.2, 0.25, 0.25]} radius={0.05}>{plateMaterial}</RoundedBox></group>
             </group>
        </group>
      </Float>
    </group>
  );
};

const BackgroundRobots = () => {
    return (
        <group>
             <SparklesDrei position={[0, 0, -5]} scale={[15, 5, 5]} color="#cbd5e1" count={50} size={2} speed={0.5} opacity={0.5} />
        </group>
    )
}

const GridFloor = () => {
    return (
        <group position={[0, -2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <gridHelper args={[60, 60, 0xef4444, 0x1e293b]} position={[0, 0.01, 0]} />
            <mesh rotation={[-Math.PI/2,0,0]} position={[0, -0.1, 0]}><planeGeometry args={[60, 60]} /><meshBasicMaterial color="#0f172a" transparent opacity={0.9} /></mesh>
        </group>
    )
}

const BotContainer = ({ isRegister, focusedField }: { isRegister: boolean, focusedField: string | null }) => {
  const groupRef = useRef<THREE.Group>(null);
  const { viewport } = useThree();
  const isMobile = viewport.width < 10; 

  useFrame((state, delta) => {
    if (groupRef.current) {
      let targetX = isMobile ? 0 : (isRegister ? -3.5 : 3.5);
      let targetY = isMobile ? 1.5 : 0;
      groupRef.current.position.x = THREE.MathUtils.lerp(groupRef.current.position.x, targetX, delta * 2);
      groupRef.current.position.y = THREE.MathUtils.lerp(groupRef.current.position.y, targetY, delta * 2);
    }
  });

  return (
    <group ref={groupRef} position={[2.5, 0, 0]}> 
        <WarBot mode={isRegister ? 'register' : 'login'} focusedField={focusedField} isMobile={isMobile} />
    </group>
  );
};

const Auth: React.FC<{ onLogin: () => void }> = ({ onLogin }) => {
  const [isRegister, setIsRegister] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  
  // Form State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    setLoading(true);
    setError(null);
    try {
      await loginUser(email, password);
      onLogin(); // Trigger app state update
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    setError(null);
    try {
      await registerUser(email, password, username);
      onLogin(); // Trigger app state update
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full h-full md:h-screen bg-[#0b0c15] relative overflow-hidden font-sans flex items-center justify-center text-white selection:bg-red-500/30">
      
      {/* Background 3D Scene */}
      <div className="absolute inset-0 z-0">
         <Canvas gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.2 }} camera={{ position: [0, 0, 9], fov: 40 }}>
            <color attach="background" args={['#0b0c15']} />
            <fog attach="fog" args={['#0b0c15', 5, 25]} />
            <ambientLight intensity={0.4} />
            <pointLight position={[10, 10, 10]} color="#f87171" intensity={1} /> 
            <pointLight position={[-10, 5, -5]} color="#60a5fa" intensity={2} />
            <spotLight position={[0, 10, 0]} angle={0.5} penumbra={1} intensity={1} color="#ffffff" castShadow />
            <Environment preset="night" />
            <BotContainer isRegister={isRegister} focusedField={focusedField} />
            <BackgroundRobots />
            <GridFloor />
         </Canvas>
      </div>

      <div className="absolute inset-0 z-0 bg-[radial-gradient(circle_at_center,transparent_0%,rgba(0,0,0,0.6)_100%)] pointer-events-none"></div>

      <div className="relative z-10 w-full h-full md:h-auto md:min-h-[600px] md:w-[500px] bg-slate-900/30 backdrop-blur-xl md:rounded-[2rem] border border-white/10 md:shadow-[0_0_60px_rgba(0,0,0,0.5)] overflow-hidden flex flex-col">
          
          {/* LOGIN Section */}
          <div className={`
              absolute inset-0 w-full h-full p-8 md:p-10 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
              ${isRegister ? 'translate-x-[-100%] opacity-0 pointer-events-none' : 'translate-x-0 opacity-100'}
          `}>
              <div className="mb-6 pt-12 md:pt-0 text-center">
                  <div className="flex justify-center mb-6">
                     <Logo size={48} animated />
                  </div>
                  <h1 className="text-3xl font-bold text-white tracking-tighter mb-2">Welcome Back</h1>
                  <p className="text-slate-400 text-sm font-light">Login to your account.</p>
              </div>

              <div className="space-y-6">
                  <NeonInput 
                      type="email" 
                      placeholder="Email" 
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      onFocus={() => setFocusedField('email')}
                  />
                  <NeonInput 
                      type="password" 
                      placeholder="Password" 
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField('password')}
                  />

                  {error && <div className="text-red-400 text-xs text-center">{error}</div>}

                  <button 
                    onClick={handleLogin}
                    disabled={loading}
                    className="group relative w-full bg-cyan-600/80 hover:bg-cyan-500/90 backdrop-blur-sm border border-cyan-500/50 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.5)] transform hover:-translate-y-0.5 disabled:opacity-50"
                  >
                      <span className="relative flex items-center justify-center gap-3 font-mono tracking-widest z-10">
                          {loading ? 'Processing...' : 'Login'} <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                      </span>
                  </button>
                  
                  <div className="text-center mt-4">
                      <button onClick={() => setIsRegister(true)} className="text-slate-400 text-sm hover:text-white transition-colors">
                          Don't have an account? <span className="text-cyan-400 font-bold">Sign up</span>
                      </button>
                  </div>
              </div>
          </div>

          {/* REGISTER Section */}
          <div className={`
              absolute inset-0 w-full h-full p-8 md:p-10 flex flex-col justify-center transition-all duration-700 ease-[cubic-bezier(0.23,1,0.32,1)]
              ${isRegister ? 'translate-x-0 opacity-100' : 'translate-x-[100%] opacity-0 pointer-events-none' }
          `}>
              <div className="mb-4 pt-12 md:pt-0 text-center">
                   <div className="flex justify-center mb-6">
                     <Logo size={48} className="text-red-500" animated />
                   </div>
                  <h1 className="text-3xl font-bold text-white tracking-tighter mb-2">Create Account</h1>
              </div>

              <div className="space-y-4">
                  <NeonInput type="text" placeholder="Username" value={username} onChange={(e) => setUsername(e.target.value)} onFocus={() => setFocusedField('text')} />
                  <NeonInput type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} onFocus={() => setFocusedField('email')} />
                  <NeonInput type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} onFocus={() => setFocusedField('password')} />

                  {error && <div className="text-red-400 text-xs text-center">{error}</div>}

                  <button 
                    onClick={handleRegister}
                    disabled={loading}
                    className="group relative w-full mt-2 bg-red-600/80 hover:bg-red-500/90 backdrop-blur-sm border border-red-500/50 text-white font-bold py-4 px-6 rounded-xl transition-all shadow-[0_0_20px_rgba(239,68,68,0.3)] hover:shadow-[0_0_30px_rgba(239,68,68,0.5)] transform hover:-translate-y-0.5 disabled:opacity-50"
                  >
                      <span className="relative flex items-center justify-center gap-3 font-mono tracking-widest z-10">
                          {loading ? 'Initializing...' : 'Register'} <Sparkles size={18} className="group-hover:rotate-12 transition-transform" />
                      </span>
                  </button>

                  <div className="text-center mt-4">
                      <button onClick={() => setIsRegister(false)} className="text-slate-400 text-sm hover:text-white transition-colors">
                          Already have an account? <span className="text-red-400 font-bold">Login</span>
                      </button>
                  </div>
              </div>
          </div>
      </div>
      
      <div className="hidden md:flex absolute bottom-6 left-0 w-full text-center flex-col items-center gap-2 text-slate-500/50 font-mono pointer-events-none">
          <div className="text-[10px] tracking-[0.2em]">FLUX DEFENSE NETWORK // V3.1</div>
      </div>
    </div>
  );
};

export default Auth;
