import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Stars, Text, Html, CameraControls } from '@react-three/drei';
import { PLANET_DATA } from '../constants';
import * as THREE from 'three';
import { Volume2, VolumeX, X, ArrowLeft, Info } from 'lucide-react';

interface PlanetProps {
  data: typeof PLANET_DATA[0];
  isPaused: boolean;
  isSelected: boolean;
  onSelect: (pos: THREE.Vector3) => void;
}

const Planet = ({ data, isPaused, isSelected, onSelect }: PlanetProps) => {
  const meshRef = useRef<THREE.Mesh>(null);
  const orbitRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((state) => {
    if (orbitRef.current && !isPaused) {
      orbitRef.current.rotation.y += data.speed * 0.005;
    }
    // Rotate the planet itself even when paused, looks nice
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.005;
    }
  });

  const handleClick = (e: any) => {
    e.stopPropagation();
    if (meshRef.current) {
        // Calculate world position
        const vec = new THREE.Vector3();
        meshRef.current.getWorldPosition(vec);
        onSelect(vec);
    }
  };

  return (
    <group ref={orbitRef}>
      <mesh 
        position={[data.distance, 0, 0]} 
        ref={meshRef}
        onClick={handleClick}
        onPointerOver={() => setHovered(true)}
        onPointerOut={() => setHovered(false)}
      >
        <sphereGeometry args={[data.radius, 32, 32]} />
        <meshStandardMaterial 
            color={data.color} 
            roughness={0.7} 
            emissive={isSelected || hovered ? data.color : '#000000'}
            emissiveIntensity={isSelected ? 0.5 : hovered ? 0.2 : 0}
        />
        
        {/* Label only visible when not selected (avoids clutter) */}
        {!isSelected && (
            <Html distanceFactor={12}>
                <div 
                    className={`text-xs font-mono select-none pointer-events-none transform translate-y-6 transition-opacity duration-300 ${hovered ? 'opacity-100 text-white' : 'opacity-40 text-white/50'}`}
                >
                    {data.name}
                </div>
            </Html>
        )}
      </mesh>
      
      {/* Orbit Line */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[data.distance - 0.02, data.distance + 0.02, 64]} />
        <meshBasicMaterial color="#ffffff" opacity={isSelected ? 0.05 : 0.1} transparent side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
};

const Sun = () => {
    return (
        <mesh>
            <sphereGeometry args={[2.5, 32, 32]} />
            <meshStandardMaterial emissive="#FDB813" emissiveIntensity={2} color="#FDB813" />
            <pointLight distance={100} intensity={2} color="white" />
        </mesh>
    )
}

const RelaxMode: React.FC = () => {
  const [muted, setMuted] = useState(true);
  const [selectedPlanetName, setSelectedPlanetName] = useState<string | null>(null);
  
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cameraControlsRef = useRef<CameraControls>(null);

  const selectedPlanetData = PLANET_DATA.find(p => p.name === selectedPlanetName);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current.src = "";
        audioRef.current = null;
      }
    };
  }, []);

  const toggleAudio = async () => {
    if (!audioRef.current) {
      audioRef.current = new Audio('https://cdn.pixabay.com/audio/2022/05/27/audio_1808fbf07a.mp3');
      audioRef.current.loop = true;
      audioRef.current.volume = 0.3;
    }

    if (muted) {
      try {
        await audioRef.current.play();
        setMuted(false);
      } catch (e) {
        console.error("Audio play failed", e);
      }
    } else {
      audioRef.current.pause();
      setMuted(true);
    }
  };

  const handlePlanetSelect = (planetName: string, position: THREE.Vector3, radius: number) => {
    setSelectedPlanetName(planetName);
    
    // Zoom into planet
    // Position camera slightly offset from the planet
    const offset = radius * 4;
    if (cameraControlsRef.current) {
        cameraControlsRef.current.setLookAt(
            position.x + offset, position.y + (offset * 0.5), position.z + offset, // Camera Position
            position.x, position.y, position.z, // Look At Target
            true // Smooth transition
        );
    }
  };

  const handleReset = () => {
      setSelectedPlanetName(null);
      if (cameraControlsRef.current) {
          // Reset to initial view
          cameraControlsRef.current.setLookAt(0, 20, 25, 0, 0, 0, true);
      }
  };

  return (
    <div className="w-full h-full relative bg-black">
      <Canvas>
        <ambientLight intensity={0.2} />
        <Stars radius={100} depth={50} count={5000} factor={4} saturation={0} fade speed={1} />
        <Sun />
        
        {PLANET_DATA.map((planet) => (
          <Planet 
            key={planet.name} 
            data={planet} 
            isPaused={!!selectedPlanetName}
            isSelected={selectedPlanetName === planet.name}
            onSelect={(pos) => handlePlanetSelect(planet.name, pos, planet.radius)}
          />
        ))}
        
        <CameraControls 
            ref={cameraControlsRef} 
            maxDistance={80} 
            minDistance={2} 
            enabled={true} // Always enabled to allow looking around
        />
      </Canvas>

      {/* Audio Toggle */}
      <div className="absolute top-6 right-6 z-10 flex gap-4">
        <button 
          onClick={toggleAudio}
          className="p-3 bg-white/10 backdrop-blur-md rounded-full text-white hover:bg-white/20 transition-all border border-white/10"
        >
          {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {/* Main Title - fades out when planet selected */}
      <div className={`absolute bottom-8 left-8 z-10 max-w-sm pointer-events-none transition-opacity duration-500 ${selectedPlanetName ? 'opacity-0' : 'opacity-100'}`}>
        <h2 className="text-4xl font-thin text-white mb-2 tracking-widest">BREATHE</h2>
        <p className="text-white/60 font-mono text-sm">
          Select a planet to explore its history.
        </p>
      </div>

      {/* Planet Info Overlay */}
      {selectedPlanetName && selectedPlanetData && (
          <div className="absolute right-0 top-0 bottom-0 w-full md:w-1/3 bg-black/60 backdrop-blur-xl border-l border-white/10 p-8 flex flex-col z-20 animate-in slide-in-from-right duration-500 shadow-2xl">
              <button 
                onClick={handleReset}
                className="self-start mb-8 p-2 rounded-full hover:bg-white/10 text-white/70 hover:text-white transition-colors flex items-center gap-2"
              >
                  <ArrowLeft size={20} /> <span className="text-sm font-medium">Return to Orbit</span>
              </button>

              <div className="flex-1 overflow-y-auto">
                  <div className="text-6xl font-thin text-white mb-2 tracking-tighter">
                    {selectedPlanetData.name.toUpperCase()}
                  </div>
                  <div className="w-16 h-1 bg-gradient-to-r from-flux-accent to-transparent mb-8"></div>

                  <div className="space-y-8">
                      <div>
                          <div className="flex items-center gap-2 text-flux-accent mb-2 font-mono text-xs uppercase tracking-widest">
                              <Info size={14} /> Description
                          </div>
                          <p className="text-lg text-white/90 leading-relaxed font-light">
                              {selectedPlanetData.description}
                          </p>
                      </div>

                      <div className="bg-white/5 rounded-xl p-6 border border-white/5">
                          <div className="grid grid-cols-2 gap-4">
                             <div>
                                 <div className="text-xs text-white/40 uppercase mb-1">Avg Temp</div>
                                 <div className="text-xl text-white">{selectedPlanetData.temp}</div>
                             </div>
                             <div>
                                 <div className="text-xs text-white/40 uppercase mb-1">Orbit Radius</div>
                                 <div className="text-xl text-white">{selectedPlanetData.radius}x Earth</div>
                             </div>
                          </div>
                      </div>

                      <div>
                          <div className="flex items-center gap-2 text-purple-400 mb-2 font-mono text-xs uppercase tracking-widest">
                              History & Mythology
                          </div>
                          <p className="text-sm text-white/60 leading-relaxed">
                              {selectedPlanetData.history}
                          </p>
                      </div>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};

export default RelaxMode;