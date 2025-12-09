
import React, { useState } from 'react';
import { Bell, Heart, MessageSquare, UserPlus, Zap } from 'lucide-react';

const Notifications: React.FC = () => {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<Array<{ id: number, type: string, user: string, text: string, time: string, read: boolean }>>([]);

    const unreadCount = notifications.filter(n => !n.read).length;

    const handleOpen = () => {
        setIsOpen(!isOpen);
        if (!isOpen) {
            // Mark all as read after a delay
            setTimeout(() => {
                setNotifications(prev => prev.map(n => ({ ...n, read: true })));
            }, 2000);
        }
    };

    const getIcon = (type: string) => {
        switch (type) {
            case 'like': return <Heart size={14} className="fill-red-500 text-red-500" />;
            case 'comment': return <MessageSquare size={14} className="fill-blue-400 text-blue-400" />;
            case 'follow': return <UserPlus size={14} className="text-green-400" />;
            case 'system': return <Zap size={14} className="fill-yellow-400 text-yellow-400" />;
            default: return <Bell size={14} />;
        }
    };

    return (
        <div className="relative">
            <button
                onClick={handleOpen}
                className="p-3 rounded-full bg-flux-surface border border-flux-border hover:bg-flux-border transition-all shadow-lg text-flux-text relative"
            >
                <Bell size={20} />
                {unreadCount > 0 && (
                    <span className="absolute top-0 right-0 w-3 h-3 bg-red-500 rounded-full border-2 border-flux-bg animate-pulse"></span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)}></div>
                    <div className="absolute top-14 right-0 w-80 md:w-96 bg-flux-surface/90 backdrop-blur-xl border border-flux-border rounded-2xl shadow-2xl overflow-hidden z-50 animate-in slide-in-from-top-2 fade-in">
                        <div className="p-4 border-b border-flux-border flex justify-between items-center bg-white/5">
                            <h3 className="font-bold text-flux-text text-sm">Notifications</h3>
                            <button className="text-[10px] text-flux-accent hover:underline">Mark all read</button>
                        </div>
                        <div className="max-h-[400px] overflow-y-auto">
                            {notifications.map(n => (
                                <div key={n.id} className={`p-4 border-b border-flux-border/50 hover:bg-white/5 transition-colors flex gap-3 ${!n.read ? 'bg-flux-accent/5' : ''}`}>
                                    <div className="w-8 h-8 rounded-full bg-flux-bg border border-flux-border flex items-center justify-center flex-shrink-0">
                                        {getIcon(n.type)}
                                    </div>
                                    <div>
                                        <p className="text-sm text-flux-text leading-tight">
                                            <span className="font-bold">{n.user}</span> {n.text}
                                        </p>
                                        <p className="text-xs text-flux-muted mt-1">{n.time}</p>
                                    </div>
                                    {!n.read && <div className="w-2 h-2 bg-flux-accent rounded-full mt-1.5 flex-shrink-0"></div>}
                                </div>
                            ))}
                        </div>
                    </div>
                </>
            )}
        </div>
    );
};

export default Notifications;
