import React, { useState, useRef, useEffect } from 'react';
import { Clan, ClanChatMsg } from '../types';
import { Users, Hash, ArrowRight, Plus, X, Search, Shield, Info, Calendar, Send, MessageSquare, ChevronLeft, LogOut, CheckCircle, Megaphone, AlertCircle, Camera, Settings, Trash2, Edit3, Upload } from 'lucide-react';
import NeonInput from './NeonInput';
import { getClanMessages, sendClanMessage } from '../services/apiService';

// --- Warp Animation Component ---
const WarpSpeed: React.FC<{ onComplete: () => void }> = ({ onComplete }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        let width = canvas.width = window.innerWidth;
        let height = canvas.height = window.innerHeight;

        const stars: { x: number, y: number, z: number }[] = [];
        const numStars = 800;
        let speed = 0.5;
        let animationFrame: number;
        const startTime = Date.now();

        // Init stars
        for (let i = 0; i < numStars; i++) {
            stars.push({
                x: Math.random() * width - width / 2,
                y: Math.random() * height - height / 2,
                z: Math.random() * width
            });
        }

        const animate = () => {
            const elapsed = Date.now() - startTime;

            // Accelerate
            if (elapsed < 1500) {
                speed += 0.5;
            }

            ctx.fillStyle = `rgba(0, 0, 0, ${elapsed > 2000 ? 0.2 : 0.8})`;
            ctx.fillRect(0, 0, width, height);

            ctx.translate(width / 2, height / 2);

            stars.forEach(star => {
                star.z -= speed;
                if (star.z <= 0) {
                    star.z = width;
                    star.x = Math.random() * width - width / 2;
                    star.y = Math.random() * height - height / 2;
                }

                const sx = (star.x / star.z) * width;
                const sy = (star.y / star.z) * height;

                const size = (1 - star.z / width) * 4;
                const alpha = (1 - star.z / width);

                ctx.beginPath();
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
                ctx.arc(sx, sy, size, 0, Math.PI * 2);
                ctx.fill();

                // Trail effect
                if (speed > 10) {
                    const prevZ = star.z + speed * 2;
                    const psx = (star.x / prevZ) * width;
                    const psy = (star.y / prevZ) * height;
                    ctx.strokeStyle = `rgba(56, 189, 248, ${alpha * 0.5})`;
                    ctx.lineWidth = size * 0.5;
                    ctx.beginPath();
                    ctx.moveTo(psx, psy);
                    ctx.lineTo(sx, sy);
                    ctx.stroke();
                }
            });

            ctx.translate(-width / 2, -height / 2);

            if (elapsed < 2500) {
                animationFrame = requestAnimationFrame(animate);
            } else {
                onComplete();
            }
        };

        animate();

        return () => cancelAnimationFrame(animationFrame);
    }, [onComplete]);

    return (
        <div className="fixed inset-0 z-[100] bg-black">
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                <h1 className="text-4xl md:text-8xl font-black text-white tracking-tighter animate-in zoom-in duration-1000 mix-blend-overlay">INITIATING UPLINK...</h1>
            </div>
        </div>
    );
};

const Clans: React.FC = () => {
    const [clans, setClans] = useState<Clan[]>([]);
    const [selectedClanId, setSelectedClanId] = useState<string | null>(null);

    // Modals & UI State
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [isJoining, setIsJoining] = useState(false);
    const [dashboardTab, setDashboardTab] = useState<'overview' | 'members' | 'chat'>('overview');

    // File Inputs Refs
    const avatarInputRef = useRef<HTMLInputElement>(null);
    const bannerInputRef = useRef<HTMLInputElement>(null);
    const chatBottomRef = useRef<HTMLDivElement>(null);

    // Edit Clan State
    const [editName, setEditName] = useState('');
    const [editDesc, setEditDesc] = useState('');
    const [editTag, setEditTag] = useState('');

    // Create Clan Form State
    const [newClanName, setNewClanName] = useState('');
    const [newClanTag, setNewClanTag] = useState('');
    const [newClanDesc, setNewClanDesc] = useState('');

    // Announcement Form State
    const [announcementTitle, setAnnouncementTitle] = useState('');
    const [announcementContent, setAnnouncementContent] = useState('');

    // Chat State
    const [chatInput, setChatInput] = useState('');
    const [chatMessages, setChatMessages] = useState<ClanChatMsg[]>([]);

    const selectedClan = clans.find(c => c.id === selectedClanId);
    const isLeader = selectedClan?.membersList.find(m => m.id === 'me')?.role === 'leader';

    // Load chat messages when entering chat tab or selecting clan
    useEffect(() => {
        if (selectedClanId && dashboardTab === 'chat') {
            getClanMessages(selectedClanId).then(msgs => {
                setChatMessages(msgs);
                // Scroll to bottom
                setTimeout(() => {
                    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
                }, 100);
            });
        }
    }, [selectedClanId, dashboardTab]);

    // --- ACTIONS ---

    const handleJoinClan = (e: React.MouseEvent, clanId: string) => {
        e.stopPropagation();
        setIsJoining(true);

        setTimeout(() => {
            setClans(prev => prev.map(c => {
                if (c.id === clanId) {
                    const alreadyMember = c.membersList.some(m => m.id === 'me');
                    let newMembersList = c.membersList;
                    if (!alreadyMember) {
                        newMembersList = [...c.membersList, {
                            id: 'me',
                            name: 'You',
                            avatar: 'https://picsum.photos/150/150?random=99',
                            role: 'member',
                            status: 'online'
                        }];
                    }
                    return {
                        ...c,
                        joined: true,
                        members: c.members + (alreadyMember ? 0 : 1),
                        membersList: newMembersList
                    };
                }
                return c;
            }));

            if (selectedClanId) setSelectedClanId(selectedClanId);
            setIsJoining(false);
        }, 2500);
    };

    const handleLeaveClan = () => {
        if (!selectedClanId) return;
        if (!window.confirm("Are you sure you want to disconnect from this faction?")) return;

        setClans(prev => prev.map(c => {
            if (c.id === selectedClanId) {
                return {
                    ...c,
                    joined: false,
                    members: Math.max(0, c.members - 1),
                    membersList: c.membersList.filter(m => m.id !== 'me')
                };
            }
            return c;
        }));
        setSelectedClanId(null);
    };

    const handleCreateClan = () => {
        if (!newClanName || !newClanTag) return;

        const newClan: Clan = {
            id: `c-${Date.now()}`,
            name: newClanName,
            tag: newClanTag.toUpperCase(),
            description: newClanDesc || 'A new clan for developers.',
            members: 1,
            image: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=1000&auto=format&fit=crop',
            banner: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2000&auto=format&fit=crop',
            membersList: [
                { id: 'me', name: 'You', avatar: 'https://picsum.photos/150/150?random=99', role: 'leader', status: 'online' }
            ],
            announcements: [],
            joined: true
        };

        setClans([newClan, ...clans]);
        setShowCreateModal(false);
        setSelectedClanId(newClan.id);

        // Reset Form
        setNewClanName('');
        setNewClanTag('');
        setNewClanDesc('');
    };

    const handlePostAnnouncement = () => {
        if (!selectedClanId || !announcementTitle.trim() || !announcementContent.trim()) return;

        const newAnnouncement = {
            id: `a-${Date.now()}`,
            title: announcementTitle,
            content: announcementContent,
            author: 'You',
            timestamp: 'Just now'
        };

        setClans(prev => prev.map(c => {
            if (c.id === selectedClanId) {
                return {
                    ...c,
                    announcements: [newAnnouncement, ...c.announcements]
                };
            }
            return c;
        }));

        setAnnouncementTitle('');
        setAnnouncementContent('');
    };

    const handleSendMessage = async () => {
        if (!chatInput.trim() || !selectedClanId) return;
        const newMsg: ClanChatMsg = {
            id: Date.now().toString(),
            userId: 'me',
            userName: 'You',
            avatar: 'https://picsum.photos/150/150?random=99',
            message: chatInput,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };

        // Optimistic update
        setChatMessages([...chatMessages, newMsg]);
        setChatInput('');

        // Save to API (Persist)
        await sendClanMessage(selectedClanId, newMsg);

        // Scroll to bottom
        setTimeout(() => {
            chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
    };

    // --- ADMIN FEATURES ---

    const handleImageUpdate = (e: React.ChangeEvent<HTMLInputElement>, type: 'avatar' | 'banner') => {
        if (!selectedClanId || !e.target.files?.[0]) return;
        const file = e.target.files[0];

        const reader = new FileReader();
        reader.onloadend = () => {
            setClans(prev => prev.map(c => {
                if (c.id === selectedClanId) {
                    return {
                        ...c,
                        [type === 'avatar' ? 'image' : 'banner']: reader.result as string
                    };
                }
                return c;
            }));
        };
        reader.readAsDataURL(file);
    };

    const openSettings = () => {
        if (!selectedClan) return;
        setEditName(selectedClan.name);
        setEditTag(selectedClan.tag);
        setEditDesc(selectedClan.description);
        setShowSettingsModal(true);
    };

    const saveSettings = () => {
        if (!selectedClanId) return;
        setClans(prev => prev.map(c => {
            if (c.id === selectedClanId) {
                return {
                    ...c,
                    name: editName,
                    tag: editTag,
                    description: editDesc
                };
            }
            return c;
        }));
        setShowSettingsModal(false);
    };

    const handleKickMember = (memberId: string) => {
        if (!selectedClanId) return;
        if (!window.confirm("Are you sure you want to expel this member?")) return;

        setClans(prev => prev.map(c => {
            if (c.id === selectedClanId) {
                return {
                    ...c,
                    members: Math.max(0, c.members - 1),
                    membersList: c.membersList.filter(m => m.id !== memberId)
                };
            }
            return c;
        }));
    };

    if (isJoining) {
        return <WarpSpeed onComplete={() => { setIsJoining(false); }} />;
    }

    // --- CLAN DASHBOARD VIEW ---
    if (selectedClan) {
        return (
            <div className="relative w-full h-full bg-flux-bg overflow-hidden flex flex-col">
                {/* Header / Banner */}
                <div className="relative h-48 md:h-64 w-full flex-shrink-0 group/banner">
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-flux-bg z-10"></div>
                    <img src={selectedClan.banner} className="w-full h-full object-cover opacity-60 transition-opacity" alt="Banner" />

                    {/* Banner Edit (Admin) */}
                    {isLeader && (
                        <div className="absolute top-4 right-4 z-30 opacity-0 group-hover/banner:opacity-100 transition-opacity">
                            <button
                                onClick={() => bannerInputRef.current?.click()}
                                className="bg-black/60 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur-md border border-white/10"
                                title="Change Banner"
                            >
                                <Camera size={20} />
                            </button>
                            <input type="file" ref={bannerInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpdate(e, 'banner')} />
                        </div>
                    )}

                    <div className="absolute bottom-0 left-0 w-full p-6 z-20 flex items-end justify-between">
                        <div className="flex items-end gap-6">
                            <div className="relative group/avatar">
                                <div className="w-24 h-24 md:w-32 md:h-32 rounded-3xl border-4 border-flux-bg bg-flux-surface shadow-2xl overflow-hidden relative">
                                    <img src={selectedClan.image} className="w-full h-full object-cover" alt="Logo" />
                                </div>
                                {/* Avatar Edit (Admin) */}
                                {isLeader && (
                                    <div className="absolute inset-0 flex items-center justify-center bg-black/50 opacity-0 group-hover/avatar:opacity-100 transition-opacity rounded-3xl cursor-pointer" onClick={() => avatarInputRef.current?.click()}>
                                        <Camera size={24} className="text-white" />
                                        <input type="file" ref={avatarInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpdate(e, 'avatar')} />
                                    </div>
                                )}
                            </div>

                            <div className="mb-2">
                                <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight">{selectedClan.name}</h1>
                                <div className="flex items-center gap-3 mt-2">
                                    <span className="bg-flux-accent/20 text-flux-accent px-2 py-0.5 rounded text-xs font-mono border border-flux-accent/30 tracking-wider flex items-center gap-1">
                                        <Hash size={12} /> {selectedClan.tag}
                                    </span>
                                    <span className="text-flux-muted text-sm flex items-center gap-1">
                                        <Users size={14} /> {selectedClan.members.toLocaleString()} Members
                                    </span>
                                </div>
                            </div>
                        </div>
                        <div className="flex gap-3 mb-2">
                            {isLeader && (
                                <button
                                    onClick={openSettings}
                                    className="bg-flux-surface/50 hover:bg-flux-surface text-white border border-white/10 p-3 rounded-xl backdrop-blur-md transition-colors"
                                    title="Clan Settings"
                                >
                                    <Settings size={18} />
                                </button>
                            )}
                            <button
                                onClick={() => setSelectedClanId(null)}
                                className="bg-flux-surface/50 hover:bg-flux-surface text-white border border-white/10 px-4 py-2 rounded-xl backdrop-blur-md transition-colors flex items-center gap-2"
                            >
                                <ChevronLeft size={18} /> Back
                            </button>
                            {selectedClan.joined ? (
                                <button
                                    onClick={handleLeaveClan}
                                    className="bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 px-4 py-2 rounded-xl backdrop-blur-md transition-colors flex items-center gap-2"
                                >
                                    <LogOut size={18} /> Leave
                                </button>
                            ) : (
                                <button
                                    onClick={(e) => handleJoinClan(e, selectedClan.id)}
                                    className="bg-flux-accent hover:bg-flux-accent/80 text-white px-6 py-2 rounded-xl shadow-[0_0_20px_rgba(56,189,248,0.3)] transition-all font-bold flex items-center gap-2"
                                >
                                    <Plus size={18} /> Join Clan
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* Navigation Tabs */}
                <div className="flex border-b border-flux-border px-6 sticky top-0 bg-flux-bg/95 backdrop-blur z-30">
                    {(['overview', 'members', 'chat'] as const).map(tab => (
                        <button
                            key={tab}
                            onClick={() => setDashboardTab(tab)}
                            className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${dashboardTab === tab ? 'border-flux-accent text-flux-accent' : 'border-transparent text-flux-muted hover:text-white'}`}
                        >
                            {tab.charAt(0).toUpperCase() + tab.slice(1)}
                        </button>
                    ))}
                </div>

                {/* Tab Content */}
                <div className="flex-1 overflow-y-auto p-6 scrollbar-thin scrollbar-thumb-flux-border">
                    <div className="max-w-5xl mx-auto">
                        {dashboardTab === 'overview' && (
                            <div className="grid md:grid-cols-3 gap-8 animate-in fade-in slide-in-from-bottom-4">
                                <div className="md:col-span-2 space-y-8">
                                    <div className="bg-flux-surface/30 border border-flux-border rounded-2xl p-6">
                                        <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2"><Info size={18} className="text-flux-accent" /> About</h3>
                                        <p className="text-flux-muted leading-relaxed whitespace-pre-wrap">{selectedClan.description}</p>
                                    </div>

                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <h3 className="text-lg font-bold text-white flex items-center gap-2"><Shield size={18} className="text-purple-400" /> Announcements</h3>
                                        </div>

                                        {/* Admin Announcement Creator */}
                                        {isLeader && (
                                            <div className="bg-flux-surface/20 border border-flux-accent/20 rounded-2xl p-4 mb-4">
                                                <div className="flex items-center gap-2 mb-4 text-xs font-mono text-flux-accent uppercase tracking-wider">
                                                    <Megaphone size={14} /> New Announcement
                                                </div>
                                                <input
                                                    className="w-full bg-flux-bg/50 border border-flux-border rounded-xl px-4 py-2 text-white mb-3 focus:border-flux-accent outline-none"
                                                    placeholder="Title"
                                                    value={announcementTitle}
                                                    onChange={(e) => setAnnouncementTitle(e.target.value)}
                                                />
                                                <textarea
                                                    className="w-full bg-flux-bg/50 border border-flux-border rounded-xl px-4 py-2 text-white mb-3 focus:border-flux-accent outline-none min-h-[80px]"
                                                    placeholder="Message to clan..."
                                                    value={announcementContent}
                                                    onChange={(e) => setAnnouncementContent(e.target.value)}
                                                />
                                                <div className="flex justify-end">
                                                    <button
                                                        onClick={handlePostAnnouncement}
                                                        disabled={!announcementTitle || !announcementContent}
                                                        className="bg-flux-accent text-white px-4 py-1.5 rounded-lg text-sm font-bold disabled:opacity-50 hover:bg-flux-accent/80 transition-colors"
                                                    >
                                                        Post
                                                    </button>
                                                </div>
                                            </div>
                                        )}

                                        {selectedClan.announcements?.length > 0 ? (
                                            selectedClan.announcements.map(ann => (
                                                <div key={ann.id} className="bg-flux-surface/30 border border-flux-border rounded-2xl p-5 hover:border-flux-border/80 transition-colors">
                                                    <div className="flex justify-between items-start mb-2">
                                                        <h4 className="font-bold text-white">{ann.title}</h4>
                                                        <span className="text-xs text-flux-muted">{ann.timestamp}</span>
                                                    </div>
                                                    <p className="text-sm text-flux-muted mb-3 whitespace-pre-wrap">{ann.content}</p>
                                                    <div className="text-xs text-flux-accent font-mono flex items-center gap-2">
                                                        <Shield size={12} /> Posted by {ann.author}
                                                    </div>
                                                </div>
                                            ))
                                        ) : (
                                            <div className="text-flux-muted text-sm italic p-8 text-center border border-dashed border-flux-border rounded-xl flex flex-col items-center gap-2">
                                                <AlertCircle size={24} className="opacity-50" />
                                                No announcements yet.
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="space-y-6">
                                    <div className="bg-flux-surface/30 border border-flux-border rounded-2xl p-6">
                                        <h3 className="text-sm font-bold text-flux-muted uppercase tracking-wider mb-4">Clan Stats</h3>
                                        <div className="space-y-4">
                                            <div className="flex justify-between items-center">
                                                <span className="text-sm text-flux-muted">Created</span>
                                                <span className="text-white font-mono text-sm">Oct 2023</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-sm text-flux-muted">Activity</span>
                                                <span className="text-green-400 font-mono text-sm">High</span>
                                            </div>
                                            <div className="flex justify-between items-center">
                                                <span className="text-sm text-flux-muted">Region</span>
                                                <span className="text-white font-mono text-sm">Global</span>
                                            </div>
                                            {isLeader && (
                                                <div className="pt-4 border-t border-flux-border/50">
                                                    <div className="text-xs text-flux-accent font-mono uppercase tracking-widest mb-1">Your Role</div>
                                                    <div className="text-white font-bold">Clan Leader</div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {dashboardTab === 'members' && (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in slide-in-from-bottom-4">
                                {selectedClan.membersList?.map(member => (
                                    <div key={member.id} className="bg-flux-surface/30 border border-flux-border rounded-xl p-4 flex items-center justify-between hover:bg-flux-surface/50 transition-colors group">
                                        <div className="flex items-center gap-4">
                                            <div className="relative">
                                                <img src={member.avatar} className="w-12 h-12 rounded-full object-cover" alt={member.name} />
                                                <div className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-flux-surface ${member.status === 'online' ? 'bg-green-500' : member.status === 'coding' ? 'bg-purple-500' : 'bg-slate-500'}`}></div>
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-white group-hover:text-flux-accent transition-colors">
                                                    {member.name} {member.id === 'me' && '(You)'}
                                                </h4>
                                                <div className="flex items-center gap-2">
                                                    <span className={`text-[10px] uppercase font-bold px-1.5 py-0.5 rounded ${member.role === 'leader' ? 'bg-yellow-500/20 text-yellow-400' : member.role === 'elder' ? 'bg-purple-500/20 text-purple-400' : 'bg-slate-700 text-slate-300'}`}>
                                                        {member.role}
                                                    </span>
                                                    <span className="text-xs text-flux-muted capitalize">{member.status}</span>
                                                </div>
                                            </div>
                                        </div>

                                        {isLeader && member.id !== 'me' && (
                                            <button
                                                onClick={() => handleKickMember(member.id)}
                                                className="opacity-0 group-hover:opacity-100 text-red-500 hover:bg-red-500/10 p-2 rounded-full transition-all"
                                                title="Kick Member"
                                            >
                                                <Trash2 size={16} />
                                            </button>
                                        )}
                                    </div>
                                ))}
                                {/* Fake members filler */}
                                {Array.from({ length: 3 }).map((_, i) => (
                                    <div key={i} className="bg-flux-surface/10 border border-flux-border/50 rounded-xl p-4 flex items-center gap-4 opacity-60">
                                        <div className="w-12 h-12 rounded-full bg-flux-border/50"></div>
                                        <div className="space-y-2">
                                            <div className="w-24 h-4 bg-flux-border/50 rounded"></div>
                                            <div className="w-16 h-3 bg-flux-border/50 rounded"></div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}

                        {dashboardTab === 'chat' && (
                            <div className="flex flex-col h-[500px] bg-flux-surface/30 border border-flux-border rounded-2xl overflow-hidden animate-in fade-in slide-in-from-bottom-4">
                                {selectedClan.joined ? (
                                    <>
                                        <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                            {chatMessages.map(msg => (
                                                <div key={msg.id} className={`flex gap-3 ${msg.userId === 'me' ? 'flex-row-reverse' : ''}`}>
                                                    <img src={msg.avatar} className="w-8 h-8 rounded-full" alt="av" />
                                                    <div className={`max-w-[70%] p-3 rounded-2xl text-sm ${msg.userId === 'me' ? 'bg-flux-accent text-white rounded-tr-sm' : 'bg-flux-surface border border-flux-border text-flux-text rounded-tl-sm'}`}>
                                                        <div className={`text-xs mb-1 font-bold ${msg.userId === 'me' ? 'text-white/70 text-right' : 'text-flux-accent'}`}>{msg.userName}</div>
                                                        {msg.message}
                                                        <div className={`text-[10px] mt-1 opacity-50 ${msg.userId === 'me' ? 'text-right' : ''}`}>{msg.timestamp}</div>
                                                    </div>
                                                </div>
                                            ))}
                                            <div ref={chatBottomRef} />
                                        </div>
                                        <div className="p-4 bg-flux-bg/50 border-t border-flux-border flex gap-3">
                                            <input
                                                type="text"
                                                value={chatInput}
                                                onChange={(e) => setChatInput(e.target.value)}
                                                onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                                placeholder="Message clan..."
                                                className="flex-1 bg-flux-surface border-none focus:ring-1 focus:ring-flux-accent rounded-xl px-4 py-2 text-white placeholder-flux-muted"
                                            />
                                            <button onClick={handleSendMessage} className="p-2 bg-flux-accent text-white rounded-xl hover:opacity-90"><Send size={20} /></button>
                                        </div>
                                    </>
                                ) : (
                                    <div className="flex-1 flex flex-col items-center justify-center text-flux-muted p-8 text-center">
                                        <Shield size={48} className="mb-4 opacity-20" />
                                        <h3 className="text-xl font-bold text-white mb-2">Members Only</h3>
                                        <p className="mb-6">Join this clan to access the private frequency.</p>
                                        <button onClick={(e) => handleJoinClan(e, selectedClan.id)} className="bg-flux-accent text-white px-6 py-2 rounded-xl font-bold">Join Now</button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* SETTINGS MODAL */}
                {showSettingsModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
                        <div className="w-full max-w-md bg-flux-surface border border-flux-border rounded-3xl p-6 relative">
                            <button onClick={() => setShowSettingsModal(false)} className="absolute top-4 right-4 text-flux-muted hover:text-white"><X size={20} /></button>
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <Settings size={20} className="text-flux-accent" /> Clan Settings
                            </h2>
                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-mono text-flux-muted mb-1 block uppercase">Clan Name</label>
                                    <input value={editName} onChange={(e) => setEditName(e.target.value)} className="w-full bg-flux-bg border border-flux-border rounded-xl px-4 py-2 text-white focus:border-flux-accent outline-none" />
                                </div>
                                <div>
                                    <label className="text-xs font-mono text-flux-muted mb-1 block uppercase">Clan Tag</label>
                                    <input value={editTag} onChange={(e) => setEditTag(e.target.value.toUpperCase().slice(0, 4))} className="w-full bg-flux-bg border border-flux-border rounded-xl px-4 py-2 text-white focus:border-flux-accent outline-none font-mono" />
                                </div>
                                <div>
                                    <label className="text-xs font-mono text-flux-muted mb-1 block uppercase">Description</label>
                                    <textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} className="w-full bg-flux-bg border border-flux-border rounded-xl px-4 py-2 text-white focus:border-flux-accent outline-none min-h-[100px] resize-none" />
                                </div>
                            </div>
                            <div className="mt-6 flex justify-end gap-3">
                                <button onClick={() => setShowSettingsModal(false)} className="px-4 py-2 text-flux-muted hover:text-white text-sm">Cancel</button>
                                <button onClick={saveSettings} className="px-6 py-2 bg-flux-accent text-white rounded-xl font-bold shadow-lg hover:shadow-flux-glow/50">Save Changes</button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    // --- MAIN LIST VIEW ---
    return (
        <div className="relative w-full h-full flex flex-col">
            {/* Blurred Crystal Background */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute top-[10%] left-[5%] w-64 h-64 bg-flux-accent/20 rounded-[3rem] rotate-45 blur-[80px] animate-blob"></div>
                <div className="absolute top-[40%] right-[10%] w-72 h-72 bg-purple-500/20 rounded-[4rem] -rotate-12 blur-[100px] animate-blob animation-delay-2000"></div>
                <div className="absolute bottom-[10%] left-[20%] w-48 h-48 bg-flux-surface rounded-[2rem] rotate-12 blur-[60px] opacity-30"></div>
            </div>

            <div className="relative z-10 w-full max-w-7xl mx-auto p-6 md:p-12 pb-24 md:pb-12 flex-1 overflow-y-auto">
                <div className="flex flex-col md:flex-row justify-between items-end mb-12 gap-6">
                    <div>
                        <h1 className="text-4xl md:text-5xl font-black text-flux-text mb-3 tracking-tight">
                            NEURAL CLANS
                        </h1>
                        <p className="text-flux-muted text-lg font-light max-w-xl">Find your tribe. Build together. Conquer code. Join a faction to unlock exclusive channels and events.</p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="group flex items-center gap-2 bg-flux-surface hover:bg-flux-accent hover:text-white border border-flux-border hover:border-flux-accent text-flux-text px-6 py-3 rounded-full transition-all shadow-lg shadow-black/20"
                    >
                        <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
                        <span className="font-bold tracking-wide">Create Clan</span>
                    </button>
                </div>

                {/* Search / Filter Bar */}
                <div className="flex items-center gap-4 mb-8">
                    <div className="relative flex-1 max-w-md">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-flux-muted" size={18} />
                        <input
                            type="text"
                            placeholder="Search clans by tag or name..."
                            className="w-full bg-flux-surface/50 border border-flux-border rounded-2xl py-3 pl-12 pr-4 text-flux-text focus:outline-none focus:border-flux-accent focus:ring-1 focus:ring-flux-accent transition-all placeholder-flux-muted/50"
                        />
                    </div>
                    <div className="flex gap-2">
                        <button className="px-4 py-2 rounded-xl bg-flux-accent/10 border border-flux-accent/30 text-flux-accent text-sm font-bold">Trending</button>
                        <button className="px-4 py-2 rounded-xl bg-flux-surface border border-flux-border text-flux-muted text-sm hover:text-flux-text hover:border-flux-text/30 transition-colors">Newest</button>
                    </div>
                </div>

                {/* Clan Grid */}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {clans.map(clan => (
                        <div
                            key={clan.id}
                            onClick={() => setSelectedClanId(clan.id)}
                            className="group relative bg-flux-surface/40 backdrop-blur-md rounded-[2rem] border border-flux-border overflow-hidden hover:border-flux-accent/50 transition-all duration-300 hover:-translate-y-1 shadow-lg hover:shadow-flux-glow/20 cursor-pointer flex flex-col h-full"
                        >
                            <div className="h-40 bg-flux-bg relative overflow-hidden">
                                <div className="absolute inset-0 bg-gradient-to-t from-flux-surface/90 to-transparent z-10" />
                                <img src={clan.image} alt={clan.name} className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-700" />
                                <div className="absolute top-4 right-4 z-20">
                                    <div className="bg-black/50 backdrop-blur-md border border-white/10 rounded-full px-3 py-1 flex items-center gap-1 text-xs text-white font-mono">
                                        <Users size={12} /> {clan.members.toLocaleString()}
                                    </div>
                                </div>
                                {clan.joined && (
                                    <div className="absolute top-4 left-4 z-20 bg-green-500 text-white text-[10px] font-bold px-2 py-1 rounded-md flex items-center gap-1 shadow-lg">
                                        <CheckCircle size={10} /> JOINED
                                    </div>
                                )}
                            </div>

                            <div className="p-6 flex-1 flex flex-col">
                                <div className="flex justify-between items-start mb-2">
                                    <h3 className="text-2xl font-bold text-flux-text group-hover:text-flux-accent transition-colors">{clan.name}</h3>
                                </div>
                                <div className="flex items-center gap-2 mb-4">
                                    <span className="text-xs font-mono text-flux-accent bg-flux-accent/10 px-2 py-0.5 rounded border border-flux-accent/20">#{clan.tag}</span>
                                </div>
                                <p className="text-flux-muted text-sm mb-6 leading-relaxed line-clamp-2 flex-1">{clan.description}</p>

                                <div className="flex items-center justify-between pt-4 border-t border-flux-border/50">
                                    <div className="flex -space-x-2">
                                        {clan.membersList?.slice(0, 3).map((m, i) => (
                                            <img key={i} src={m.avatar} className="w-8 h-8 rounded-full border-2 border-flux-surface" alt="member" />
                                        ))}
                                        {clan.members > 3 && (
                                            <div className="w-8 h-8 rounded-full border-2 border-flux-surface bg-flux-bg flex items-center justify-center text-[10px] text-flux-muted font-bold">
                                                +{clan.members - 3}
                                            </div>
                                        )}
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); setSelectedClanId(clan.id); }}
                                        className="text-flux-text hover:text-flux-accent text-sm font-medium flex items-center gap-1 group/btn"
                                    >
                                        Enter <ArrowRight size={16} className="group-hover/btn:translate-x-1 transition-transform" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* CREATE CLAN MODAL */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="w-full max-w-lg bg-[#0b0c15] border border-flux-border rounded-3xl p-8 relative shadow-2xl">
                        <button onClick={() => setShowCreateModal(false)} className="absolute top-6 right-6 text-flux-muted hover:text-white"><X size={24} /></button>

                        <h2 className="text-2xl font-bold text-white mb-2">Initialize New Clan</h2>
                        <p className="text-flux-muted text-sm mb-8">Establish a new faction within the Flux network.</p>

                        <div className="space-y-6">
                            <div>
                                <label className="text-xs font-mono text-flux-muted mb-2 block uppercase">Clan Designation (Name)</label>
                                <NeonInput value={newClanName} onChange={(e) => setNewClanName(e.target.value)} placeholder="e.g. Binary Bandits" />
                            </div>
                            <div>
                                <label className="text-xs font-mono text-flux-muted mb-2 block uppercase">Tag (4 chars max)</label>
                                <div className="flex items-center gap-2">
                                    <span className="text-flux-muted text-lg">#</span>
                                    <NeonInput value={newClanTag} onChange={(e) => setNewClanTag(e.target.value.toUpperCase().slice(0, 4))} placeholder="CODE" className="uppercase font-mono tracking-widest" />
                                </div>
                            </div>
                            <div>
                                <label className="text-xs font-mono text-flux-muted mb-2 block uppercase">Manifesto (Description)</label>
                                <textarea
                                    value={newClanDesc}
                                    onChange={(e) => setNewClanDesc(e.target.value)}
                                    className="w-full bg-black/50 border border-flux-border rounded-xl p-4 text-white focus:border-flux-accent focus:ring-0 transition-colors h-32 resize-none"
                                    placeholder="What is your clan about?"
                                />
                            </div>
                        </div>

                        <div className="mt-8 flex gap-4">
                            <button onClick={() => setShowCreateModal(false)} className="flex-1 py-3 rounded-xl border border-flux-border text-flux-muted hover:text-white font-medium">Cancel</button>
                            <button
                                onClick={handleCreateClan}
                                disabled={!newClanName || !newClanTag}
                                className="flex-1 py-3 rounded-xl bg-flux-accent text-white font-bold shadow-[0_0_20px_rgba(56,189,248,0.3)] hover:shadow-[0_0_30px_rgba(56,189,248,0.5)] transition-all disabled:opacity-50 disabled:shadow-none"
                            >
                                Create Faction
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Clans;
