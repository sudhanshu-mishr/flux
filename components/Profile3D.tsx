
import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Float, Html, OrbitControls, Text, Sparkles, Icosahedron, Box, Cylinder, Ring, MeshDistortMaterial } from '@react-three/drei';
import * as THREE from 'three';
import { User } from '../types';
import { MapPin, Link as LinkIcon, Terminal, Activity, Code2, Cpu, Hash, Edit3, Share2, Camera, X, Trash2, Upload, Save, Globe, Scan, Shield, Zap, Radio, Check, Users, UserPlus } from 'lucide-react';
import NeonInput from './NeonInput';
import { updateUserProfile, getFollowers, getFollowing, followUser, unfollowUser } from '../services/apiService';

// --- 3D SUB-COMPONENTS ---

const ScanLaser = () => {
    const ref = useRef<THREE.Mesh>(null);
    useFrame((state) => {
        if (ref.current) {
            ref.current.position.y = Math.sin(state.clock.elapsedTime * 2) * 1.2;
            ref.current.scale.x = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.1;
            ref.current.scale.z = 1 + Math.sin(state.clock.elapsedTime * 10) * 0.1;
        }
    });
    return (
        <mesh ref={ref} rotation={[0, 0, 0]}>
            <cylinderGeometry args={[1.5, 1.5, 0.02, 32, 1, true]} />
            <meshBasicMaterial color="#ef4444" transparent opacity={0.3} side={THREE.DoubleSide} />
        </mesh>
    );
};

const HoloBase = () => {
    const group = useRef<THREE.Group>(null);
    useFrame((state) => {
        if (group.current) {
            group.current.rotation.y = -state.clock.elapsedTime * 0.2;
        }
    });

    return (
        <group ref={group} position={[0, -1.5, 0]}>
            {/* Tech Rings */}
            <mesh rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[1.6, 1.8, 64]} />
                <meshBasicMaterial color="#0ea5e9" transparent opacity={0.2} side={THREE.DoubleSide} />
            </mesh>
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
                <ringGeometry args={[0.5, 2.5, 32]} />
                <meshBasicMaterial color="#0ea5e9" wireframe transparent opacity={0.05} />
            </mesh>
            
            {/* Rotating Pylons */}
            {[0, 1, 2, 3].map((i) => (
                <mesh key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, 0.2, 0]}>
                    <boxGeometry args={[0.2, 0.4, 3.8]} />
                    <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.1} />
                </mesh>
            ))}
        </group>
    );
};

const DataParticles = () => {
    const count = 100;
    const mesh = useRef<THREE.InstancedMesh>(null);
    const dummy = new THREE.Object3D();
    const particles = useRef<{ pos: THREE.Vector3, vel: number }[]>([]);

    useEffect(() => {
        for (let i = 0; i < count; i++) {
            const r = 3 + Math.random() * 2;
            const theta = Math.random() * Math.PI * 2;
            particles.current.push({
                pos: new THREE.Vector3(Math.cos(theta) * r, (Math.random() - 0.5) * 10, Math.sin(theta) * r),
                vel: Math.random() * 0.05 + 0.02
            });
        }
    }, []);

    useFrame(() => {
        if (!mesh.current) return;
        particles.current.forEach((particle, i) => {
            particle.pos.y += particle.vel;
            if (particle.pos.y > 5) particle.pos.y = -5;
            dummy.position.copy(particle.pos);
            dummy.scale.setScalar(Math.random() > 0.9 ? 1.5 : 1); // Glitch effect
            dummy.updateMatrix();
            mesh.current!.setMatrixAt(i, dummy.matrix);
        });
        mesh.current.instanceMatrix.needsUpdate = true;
    });

    return (
        <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
            <boxGeometry args={[0.05, 0.2, 0.05]} />
            <meshBasicMaterial color="#0ea5e9" transparent opacity={0.6} />
        </instancedMesh>
    );
};

const AvatarCore = ({ imageUrl, isScanning }: { imageUrl: string, isScanning: boolean }) => {
    const shieldRef = useRef<THREE.Mesh>(null);
    const ringRef = useRef<THREE.Mesh>(null);

    useFrame((state) => {
        if (shieldRef.current) {
            shieldRef.current.rotation.y = state.clock.elapsedTime * 0.1;
            shieldRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.5) * 0.1;
        }
        if (ringRef.current) {
            ringRef.current.rotation.x = state.clock.elapsedTime * 0.5;
            ringRef.current.rotation.y = state.clock.elapsedTime * 0.3;
        }
    });

    return (
        <group>
            {/* Wireframe Shield */}
            <mesh ref={shieldRef}>
                <Icosahedron args={[1.2, 1]} />
                <meshBasicMaterial color={isScanning ? "#ef4444" : "#0ea5e9"} wireframe transparent opacity={0.15} />
            </mesh>

            {/* Inner Energy Field */}
            <mesh>
                 <sphereGeometry args={[1.05, 32, 32]} />
                 <MeshDistortMaterial color={isScanning ? "#450a0a" : "#082f49"} speed={2} distort={0.2} transparent opacity={0.2} />
            </mesh>

            {/* Mechanical Ring */}
            <mesh ref={ringRef}>
                <torusGeometry args={[1.4, 0.02, 16, 100]} />
                <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0} />
            </mesh>

            {isScanning && <ScanLaser />}

            {/* HTML Avatar Overlay */}
            <Html transform position={[0, 0, 0]} style={{ pointerEvents: 'none' }} occlude zIndexRange={[0, 10]}>
                <div className={`relative w-40 h-40 rounded-full overflow-hidden border-4 ${isScanning ? 'border-red-500 shadow-[0_0_50px_rgba(239,68,68,0.5)]' : 'border-cyan-500 shadow-[0_0_50px_rgba(6,182,212,0.5)]'} bg-black transition-all duration-500`}>
                    <img src={imageUrl} className="w-full h-full object-cover opacity-90" alt="Avatar" />
                    {/* CRT Scanline Effect */}
                    <div className="absolute inset-0 bg-[linear-gradient(transparent_50%,rgba(0,0,0,0.5)_50%)] bg-[length:100%_4px] pointer-events-none z-10 opacity-50"></div>
                    {/* Glitch Overlay */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent via-cyan-500/10 to-transparent translate-y-[-100%] animate-[scan_2s_linear_infinite] pointer-events-none z-20"></div>
                </div>
                {/* Floating Label */}
                <div className={`mt-4 text-center font-mono text-[10px] tracking-[0.3em] font-bold ${isScanning ? 'text-red-500 animate-pulse' : 'text-cyan-500'}`}>
                    {isScanning ? 'SYSTEM_SCAN_IN_PROGRESS' : 'IDENTITY_CONFIRMED'}
                </div>
            </Html>
        </group>
    );
};

const StatBar = ({ label, value, max, color, position, onClick }: any) => {
    return (
        <Html position={position} transform zIndexRange={[0, 0]}>
            <div 
                className="w-48 bg-slate-900/80 backdrop-blur-md border border-slate-700 p-3 rounded-sm cursor-pointer hover:border-cyan-500 hover:scale-105 transition-all group"
                onClick={onClick}
            >
                <div className="flex justify-between text-[10px] font-mono text-slate-400 mb-1 uppercase tracking-wider group-hover:text-cyan-300">
                    <span>{label}</span>
                    <span style={{ color }}>{value}</span>
                </div>
                <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full rounded-full" style={{ width: `${Math.min((value / max) * 100, 100)}%`, backgroundColor: color }}></div>
                </div>
            </div>
        </Html>
    );
};

// --- MAIN COMPONENT ---

const Profile3D: React.FC<{ currentUser: User, onUpdateUser: (u: User) => void }> = ({ currentUser, onUpdateUser }) => {
    const [profileData, setProfileData] = useState(currentUser);
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [isScanning, setIsScanning] = useState(false);
    const [skillsString, setSkillsString] = useState(currentUser.skills?.join(', ') || '');
    const [copiedShare, setCopiedShare] = useState(false);
    
    // Follow System Modal State
    const [showFollowModal, setShowFollowModal] = useState<'followers' | 'following' | null>(null);
    const [modalList, setModalList] = useState<User[]>([]);
    const [isLoadingList, setIsLoadingList] = useState(false);

    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        setProfileData(currentUser);
        setSkillsString(currentUser.skills?.join(', ') || '');
    }, [currentUser]);

    // Simulate scan effect on load
    useEffect(() => {
        setIsScanning(true);
        const timer = setTimeout(() => setIsScanning(false), 2000);
        return () => clearTimeout(timer);
    }, []);

    // Handle Follow Modal Opening
    const openFollowModal = async (type: 'followers' | 'following') => {
        setShowFollowModal(type);
        setIsLoadingList(true);
        try {
            const list = type === 'followers' 
                ? await getFollowers(currentUser.id)
                : await getFollowing(currentUser.id);
            setModalList(list);
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoadingList(false);
        }
    };

    const handleFollowToggle = async (targetUser: User) => {
        try {
            let updatedList = [...modalList];
            const idx = updatedList.findIndex(u => u.id === targetUser.id);
            
            if (targetUser.isFollowing) {
                // Unfollow
                await unfollowUser(targetUser.id);
                // Update local list state
                if (idx !== -1) updatedList[idx] = { ...updatedList[idx], isFollowing: false };
                // If viewing "Following", remove them from list or just mark as unfollowed? 
                // Let's keep them but show "Follow" button for UX clarity during this session
                
                // Update currentUser profile stats
                onUpdateUser({ ...currentUser, following: Math.max(0, currentUser.following - 1) });
            } else {
                // Follow
                await followUser(targetUser.id);
                if (idx !== -1) updatedList[idx] = { ...updatedList[idx], isFollowing: true };
                onUpdateUser({ ...currentUser, following: currentUser.following + 1 });
            }
            setModalList(updatedList);
        } catch (e) {
            console.error(e);
        }
    };

    const handleSkillsChange = (val: string) => {
        setSkillsString(val);
        const arr = val.split(',').map(s => s.trim().toUpperCase()).filter(s => s.length > 0);
        setProfileData(prev => ({ ...prev, skills: arr }));
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                const newAvatar = reader.result as string;
                setProfileData(prev => ({
                    ...prev,
                    avatar: newAvatar
                }));
                // Auto-save the avatar update
                updateUserProfile({ ...profileData, avatar: newAvatar }).then(updated => {
                    onUpdateUser(updated);
                });
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSave = async () => {
        setIsSaving(true);
        // Scanning effect during save
        setIsScanning(true); 
        try {
            const updated = await updateUserProfile(profileData);
            onUpdateUser(updated);
            setTimeout(() => {
                setIsEditing(false);
                setIsScanning(false);
            }, 1000);
        } catch (e) {
            console.error(e);
            setIsSaving(false);
            setIsScanning(false);
        }
    };

    const handleShare = async () => {
        const url = `https://flux.dev/user/${profileData.handle}`;
        if (navigator.share) {
            try {
                await navigator.share({
                    title: `Flux Profile: ${profileData.name}`,
                    text: `Check out ${profileData.name}'s profile on Flux!`,
                    url: url
                });
                return;
            } catch (e) {
                // Fallback
            }
        }
        navigator.clipboard.writeText(url);
        setCopiedShare(true);
        setTimeout(() => setCopiedShare(false), 2000);
    };

    return (
        <div className="w-full h-full relative bg-[#050505] overflow-hidden text-cyan-500 font-mono selection:bg-cyan-500/30 selection:text-white">
            
            {/* BACKGROUND GRID (CSS) */}
            <div className="absolute inset-0 pointer-events-none opacity-20" 
                 style={{ 
                     backgroundImage: 'linear-gradient(rgba(6,182,212,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(6,182,212,0.1) 1px, transparent 1px)', 
                     backgroundSize: '40px 40px',
                     maskImage: 'radial-gradient(circle, black, transparent 80%)'
                 }}>
            </div>

            {/* --- HUD INTERFACE --- */}
            <div className="absolute inset-0 pointer-events-none p-4 md:p-10 flex flex-col justify-between z-40">
                
                {/* Header */}
                <div className="flex justify-between items-start animate-in slide-in-from-top-10 duration-500">
                    <div>
                        <div className="flex items-center gap-2 text-xs mb-1 opacity-60">
                            <Shield size={12} /> SECURE CONNECTION ESTABLISHED
                        </div>
                        <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter mb-2 uppercase glitch-text">
                            {profileData.name}
                        </h1>
                        <div className="flex items-center gap-4 pointer-events-auto">
                            <span className="bg-cyan-950/50 border border-cyan-500/30 px-3 py-1 text-xs rounded-sm text-cyan-300">
                                CLASSIFICATION: {profileData.role.toUpperCase()}
                            </span>
                            <span className="flex items-center gap-2 text-xs text-slate-400">
                                <Terminal size={12} /> UID: {profileData.handle}
                            </span>
                        </div>
                    </div>
                    
                    <div className="text-right hidden md:block">
                        <div className="text-[10px] text-red-500 animate-pulse tracking-[0.3em] mb-1">LIVE DATA FEED</div>
                        <div className="flex flex-col items-end gap-1 text-[10px] text-cyan-600">
                            <span>LAT: 34.0522 N</span>
                            <span>LNG: 118.2437 W</span>
                            <span>ENC: AES-256</span>
                        </div>
                    </div>
                </div>

                {/* Center Crosshair (Decoration) */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] border border-cyan-500/5 rounded-full pointer-events-none hidden md:block">
                     <div className="absolute top-0 left-1/2 -translate-x-1/2 w-1 h-2 bg-cyan-500/20"></div>
                     <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1 h-2 bg-cyan-500/20"></div>
                     <div className="absolute left-0 top-1/2 -translate-y-1/2 w-2 h-1 bg-cyan-500/20"></div>
                     <div className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-1 bg-cyan-500/20"></div>
                </div>

                {/* Bottom Stats & Actions */}
                <div className="flex flex-col md:flex-row items-end justify-between gap-8 animate-in slide-in-from-bottom-10 duration-500 pb-20 md:pb-0">
                    
                    {/* Bio Terminal */}
                    <div className="w-full md:max-w-lg pointer-events-auto relative group">
                        {/* Decorative Brackets */}
                        <div className="absolute -top-2 -left-2 w-4 h-4 border-t-2 border-l-2 border-cyan-500 transition-all group-hover:w-full group-hover:h-full"></div>
                        <div className="absolute -bottom-2 -right-2 w-4 h-4 border-b-2 border-r-2 border-cyan-500 transition-all group-hover:w-full group-hover:h-full"></div>
                        
                        <div className="bg-slate-950/80 backdrop-blur-md border border-slate-800 p-6 relative z-10">
                            <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2">
                                <span className="text-xs font-bold text-cyan-400 flex items-center gap-2"><Hash size={12}/> BIO_LOG_V2.1</span>
                                <div className="flex gap-1">
                                    <div className="w-2 h-2 bg-cyan-500 rounded-full"></div>
                                    <div className="w-2 h-2 bg-slate-700 rounded-full"></div>
                                    <div className="w-2 h-2 bg-slate-700 rounded-full"></div>
                                </div>
                            </div>
                            <p className="text-sm text-slate-300 leading-relaxed font-light mb-4 whitespace-pre-wrap">
                                {profileData.bio || "No bio data available in system logs."}
                            </p>
                            
                            <div className="grid grid-cols-2 gap-4 text-xs">
                                <div className="flex items-center gap-2 text-slate-500">
                                    <MapPin size={12} className="text-cyan-600" />
                                    {profileData.location || "UNMAPPED_SECTOR"}
                                </div>
                                <div className="flex items-center gap-2 text-slate-500">
                                    <Globe size={12} className="text-cyan-600" />
                                    <a href={`https://${profileData.website}`} target="_blank" rel="noreferrer" className="hover:text-cyan-400 transition-colors">
                                        {profileData.website || "NO_UPLINK"}
                                    </a>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-4 pointer-events-auto">
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            className="bg-slate-800/80 hover:bg-slate-700 text-white p-3 rounded-sm border border-slate-600 hover:border-cyan-400 transition-all"
                            title="Change Profile Picture"
                        >
                            <Camera size={20} />
                        </button>
                        
                        <button 
                            onClick={() => setIsEditing(true)}
                            className="bg-cyan-500 text-black px-6 py-3 font-bold text-sm hover:bg-white hover:scale-105 transition-all flex items-center gap-2 clip-path-polygon shadow-[0_0_20px_rgba(6,182,212,0.4)]"
                            style={{ clipPath: 'polygon(10% 0, 100% 0, 100% 70%, 90% 100%, 0 100%, 0 30%)' }}
                        >
                            <Edit3 size={16} /> CONFIGURE_SYSTEM
                        </button>
                        
                        <button 
                            onClick={handleShare}
                            className="hidden md:flex bg-transparent border border-cyan-500/50 text-cyan-500 px-6 py-3 font-bold text-sm hover:bg-cyan-500/10 hover:border-cyan-400 transition-all items-center gap-2"
                            style={{ clipPath: 'polygon(10% 0, 100% 0, 100% 70%, 90% 100%, 0 100%, 0 30%)' }}
                        >
                            {copiedShare ? <Check size={16} /> : <Share2 size={16} />} 
                            {copiedShare ? 'COPIED' : 'SHARE_NET_ID'}
                        </button>
                    </div>
                </div>
            </div>

            {/* --- FOLLOW LIST MODAL --- */}
            {showFollowModal && (
                 <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg animate-in fade-in duration-200">
                     <div className="w-full max-w-lg bg-[#0a0a0a] border border-cyan-900 rounded-sm relative shadow-[0_0_100px_rgba(6,182,212,0.1)] flex flex-col max-h-[80vh]">
                         <div className="bg-cyan-950/30 border-b border-cyan-900 p-3 flex justify-between items-center">
                            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-bold tracking-widest uppercase">
                                <Users size={14} />
                                {showFollowModal} DATABASE
                            </div>
                            <button onClick={() => setShowFollowModal(null)} className="text-cyan-700 hover:text-red-500 transition-colors"><X size={18}/></button>
                        </div>
                        
                        <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
                            {isLoadingList ? (
                                <div className="p-8 text-center text-cyan-800 animate-pulse font-mono text-sm">LOADING_DATA_PACKETS...</div>
                            ) : modalList.length > 0 ? (
                                modalList.map(user => (
                                    <div key={user.id} className="flex items-center justify-between p-3 border-b border-white/5 hover:bg-white/5 transition-colors group">
                                        <div className="flex items-center gap-3">
                                            <img src={user.avatar} className="w-10 h-10 rounded-full border border-slate-700" alt={user.name} />
                                            <div>
                                                <div className="text-white font-bold text-sm">{user.name}</div>
                                                <div className="text-slate-500 text-xs">@{user.handle}</div>
                                            </div>
                                        </div>
                                        <button 
                                            onClick={() => handleFollowToggle(user)}
                                            className={`px-3 py-1 text-[10px] font-bold border rounded-sm transition-all uppercase tracking-wider ${user.isFollowing ? 'border-red-900/50 text-red-700 hover:bg-red-900/20' : 'bg-cyan-900/20 border-cyan-500/50 text-cyan-400 hover:bg-cyan-500/20'}`}
                                        >
                                            {user.isFollowing ? 'UNLINK' : 'LINK'}
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="p-8 text-center text-slate-600 font-mono text-xs">NO_ENTRIES_FOUND</div>
                            )}
                        </div>
                     </div>
                 </div>
            )}

            {/* --- EDIT TERMINAL MODAL --- */}
            {isEditing && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-lg animate-in fade-in duration-200">
                    <div className="w-full max-w-2xl bg-[#0a0a0a] border border-cyan-900 rounded-sm relative shadow-[0_0_100px_rgba(6,182,212,0.1)] flex flex-col max-h-[95vh] overflow-hidden">
                        
                        {/* Terminal Header */}
                        <div className="bg-cyan-950/30 border-b border-cyan-900 p-3 flex justify-between items-center">
                            <div className="flex items-center gap-2 text-cyan-400 text-xs font-mono font-bold tracking-widest">
                                <Terminal size={14} />
                                SYSTEM_CONFIGURATION_MODE
                            </div>
                            <button onClick={() => setIsEditing(false)} className="text-cyan-700 hover:text-red-500 transition-colors"><X size={18}/></button>
                        </div>

                        {/* Scan Line Animation */}
                        <div className="w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent absolute top-10 left-0 animate-scan pointer-events-none opacity-50"></div>

                        <div className="p-8 overflow-y-auto custom-scrollbar space-y-8 relative">
                            {/* Avatar Config */}
                            <div className="flex items-start gap-6 border-b border-white/5 pb-8">
                                <div className="relative group w-32 h-32 flex-shrink-0">
                                    <div className="absolute -inset-1 bg-gradient-to-r from-cyan-500 to-blue-500 rounded-full opacity-75 blur group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
                                    <div className="relative w-full h-full rounded-full overflow-hidden border-2 border-black bg-black">
                                        <img src={profileData.avatar} className="w-full h-full object-cover" alt="Current" />
                                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-2">
                                            <button onClick={() => fileInputRef.current?.click()} className="text-cyan-400 hover:scale-110 transition-transform"><Upload size={20} /></button>
                                            <button onClick={() => setProfileData({...profileData, avatar: `https://api.dicebear.com/7.x/bottts/svg?seed=${profileData.id}`})} className="text-red-400 hover:scale-110 transition-transform"><Trash2 size={20} /></button>
                                        </div>
                                    </div>
                                    {/* Used shared file input ref */}
                                </div>
                                <div className="flex-1 space-y-2">
                                    <h3 className="text-white font-bold text-lg">Visual Identifier</h3>
                                    <p className="text-xs text-slate-500 mb-4">Upload a new neural projection or generate a synthetic avatar.</p>
                                    <div className="text-[10px] text-cyan-600 font-mono">STATUS: OPTIMAL</div>
                                </div>
                            </div>

                            {/* Form Fields */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Display Designation</label>
                                        <div className="bg-black border border-slate-800 p-2 rounded-sm focus-within:border-cyan-500 transition-colors">
                                            <input className="bg-transparent w-full text-white text-sm outline-none font-mono" value={profileData.name} onChange={(e) => setProfileData({...profileData, name: e.target.value})} />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Network Handle</label>
                                        <div className="bg-black border border-slate-800 p-2 rounded-sm focus-within:border-cyan-500 transition-colors flex items-center gap-2">
                                            <span className="text-slate-600">@</span>
                                            <input className="bg-transparent w-full text-white text-sm outline-none font-mono" value={profileData.handle} onChange={(e) => setProfileData({...profileData, handle: e.target.value})} />
                                        </div>
                                    </div>
                                </div>
                                <div className="space-y-4">
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Functional Role</label>
                                        <div className="bg-black border border-slate-800 p-2 rounded-sm focus-within:border-cyan-500 transition-colors">
                                            <input className="bg-transparent w-full text-white text-sm outline-none font-mono" value={profileData.role} onChange={(e) => setProfileData({...profileData, role: e.target.value})} />
                                        </div>
                                    </div>
                                    <div className="space-y-1">
                                        <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Base Sector</label>
                                        <div className="bg-black border border-slate-800 p-2 rounded-sm focus-within:border-cyan-500 transition-colors flex items-center gap-2">
                                            <MapPin size={12} className="text-slate-600" />
                                            <input className="bg-transparent w-full text-white text-sm outline-none font-mono" value={profileData.location || ''} onChange={(e) => setProfileData({...profileData, location: e.target.value})} />
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Installed Modules (Skills)</label>
                                <div className="bg-black border border-slate-800 p-2 rounded-sm focus-within:border-cyan-500 transition-colors flex items-center gap-2">
                                    <Cpu size={14} className="text-slate-600" />
                                    <input className="bg-transparent w-full text-white text-sm outline-none font-mono uppercase" value={skillsString} onChange={(e) => handleSkillsChange(e.target.value)} placeholder="REACT, THREE.JS, RUST" />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="text-[10px] text-cyan-500 tracking-widest uppercase">Data Log (Bio)</label>
                                <textarea 
                                    className="w-full bg-black border border-slate-800 p-3 rounded-sm text-white text-sm font-mono outline-none focus:border-cyan-500 transition-colors min-h-[100px] resize-none"
                                    value={profileData.bio} 
                                    onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
                                />
                            </div>
                        </div>

                        {/* Terminal Footer */}
                        <div className="p-6 border-t border-cyan-900 bg-black/50 flex justify-between items-center">
                            <div className="text-[10px] text-slate-500 font-mono">
                                MEMORY USAGE: 43%
                            </div>
                            <div className="flex gap-4">
                                <button onClick={() => setIsEditing(false)} className="text-xs text-slate-400 hover:text-white px-4 py-2 uppercase tracking-wider">Abort</button>
                                <button 
                                    onClick={handleSave}
                                    disabled={isSaving}
                                    className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold uppercase tracking-wider px-6 py-2 rounded-sm flex items-center gap-2 shadow-[0_0_15px_rgba(8,145,178,0.4)] disabled:opacity-50"
                                >
                                    {isSaving ? <Scan size={14} className="animate-spin" /> : <Save size={14} />} 
                                    {isSaving ? 'OVERWRITING...' : 'COMMIT CHANGES'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Hidden File Input used by both HUD button and Modal button */}
            <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" className="hidden" />

            {/* --- 3D CANVAS --- */}
            <Canvas camera={{ position: [0, 0, 8], fov: 40 }}>
                <fog attach="fog" args={['#050505', 5, 20]} />
                <ambientLight intensity={0.5} />
                <pointLight position={[10, 5, 10]} color="#0ea5e9" intensity={2} />
                <pointLight position={[-10, -5, -10]} color="#ef4444" intensity={1} />
                <spotLight position={[0, 10, 0]} angle={0.5} penumbra={1} intensity={1} color="white" />

                <group position={[0, 0.5, 0]}>
                    <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
                        <AvatarCore imageUrl={profileData.avatar} isScanning={isScanning} />
                        <HoloBase />
                    </Float>
                </group>

                <DataParticles />

                {/* Floating Stats Bars in 3D Space */}
                <StatBar 
                    label="FOLLOWERS" 
                    value={profileData.followers} 
                    max={2000} 
                    color="#0ea5e9" 
                    position={[-3, 1, 0]} 
                    onClick={() => openFollowModal('followers')}
                />
                <StatBar 
                    label="FOLLOWING" 
                    value={profileData.following} 
                    max={1000} 
                    color="#a855f7" 
                    position={[3, 1, 0]} 
                    onClick={() => openFollowModal('following')}
                />
                <StatBar label="UPTIME" value={98} max={100} color="#22c55e" position={[-3, -1, 0]} />
                <StatBar label="CODEBASE" value={8450} max={10000} color="#f59e0b" position={[3, -1, 0]} />

                <OrbitControls 
                    enableZoom={false} 
                    enablePan={false} 
                    minPolarAngle={Math.PI / 2.5} 
                    maxPolarAngle={Math.PI / 1.8}
                    maxAzimuthAngle={Math.PI / 4}
                    minAzimuthAngle={-Math.PI / 4}
                />
            </Canvas>
        </div>
    );
};

export default Profile3D;
