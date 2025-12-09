
import React, { useState, useEffect } from 'react';
import { NavTab, Theme, User } from './types';
import { THEMES } from './constants';
import Feed from './components/Feed';
import Clans from './components/Clans';
import RelaxMode from './components/RelaxMode';
import PlayMode from './components/PlayMode';
import KtaiChat from './components/KtaiChat';
import Messages from './components/Messages';
import Auth from './components/Auth';
import Loader from './components/Loader';
import Logo from './components/Logo';
import Profile3D from './components/Profile3D';
import Notifications from './components/Notifications';
import { Home, Briefcase, Users, Moon, Zap, User as UserIcon, LogOut, Palette, Bot, MessageSquareText, Trophy, Star } from 'lucide-react';
import { getCurrentUser, logoutUser } from './services/apiService';

const App: React.FC = () => {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>(NavTab.FEED);
  const [currentTheme, setCurrentTheme] = useState<Theme>(THEMES[0]);
  const [showThemeMenu, setShowThemeMenu] = useState(false);

  // Gamification State
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [xpParticles, setXpParticles] = useState<{ id: number, x: number, y: number, amount: number, label: string }[]>([]);

  // Initialize Auth from API/LocalToken
  useEffect(() => {
    const checkAuth = async () => {
      // Show loader
      await new Promise(r => setTimeout(r, 1000));

      const userData = getCurrentUser();
      setUser(userData);
      setIsLoading(false);
    };
    checkAuth();
  }, []);

  // Apply Theme Variables
  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--bg-primary', currentTheme.colors.bgPrimary);
    root.style.setProperty('--bg-secondary', currentTheme.colors.bgSecondary);
    root.style.setProperty('--text-primary', currentTheme.colors.textPrimary);
    root.style.setProperty('--text-secondary', currentTheme.colors.textSecondary);
    root.style.setProperty('--accent-color', currentTheme.colors.accent);
    root.style.setProperty('--border-color', currentTheme.colors.border);
    root.style.setProperty('--accent-glow', currentTheme.colors.glow);
    root.style.setProperty('--nav-bg', currentTheme.colors.navBg);
  }, [currentTheme]);

  const handleLogout = () => {
    logoutUser();
    setUser(null);
  };

  const handleXPAction = (amount: number, label: string) => {
    if (!user) return;

    // Add particle
    const newParticle = {
      id: Date.now(),
      x: window.innerWidth / 2 + (Math.random() - 0.5) * 100,
      y: window.innerHeight / 2,
      amount,
      label
    };
    setXpParticles(prev => [...prev, newParticle]);
    setTimeout(() => {
      setXpParticles(prev => prev.filter(p => p.id !== newParticle.id));
    }, 1000);

    // Calculate Level Up
    const currentLevel = user.level || 1;
    const currentXP = user.xp || 0;
    const nextLevelXP = currentLevel * 1000;

    const newXP = currentXP + amount;

    let updatedUser = { ...user, xp: newXP };

    if (newXP >= nextLevelXP) {
      updatedUser.level = currentLevel + 1;
      updatedUser.xp = newXP - nextLevelXP; // Rollover or keep cumulative? Keeping cumulative for simplicity but resetting progress bar visual
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 3000);
    }

    setUser(updatedUser);
  };

  const renderContent = () => {
    if (!user) return null;

    // Wrap in a div with key for transition, but basic React key diffing handles re-renders
    // Using a simple wrapper for fade effect on mount of new component
    return (
      <div key={activeTab} className="h-full animate-enter">
        {(() => {
          switch (activeTab) {
            case NavTab.FEED:
              return <Feed type="social" currentUser={user} onNavigate={setActiveTab} onUpdateUser={setUser} onXPAction={handleXPAction} />;
            case NavTab.WORK:
              return <Feed type="work" currentUser={user} onNavigate={setActiveTab} onUpdateUser={setUser} onXPAction={handleXPAction} />;
            case NavTab.CLANS:
              return <Clans />;
            case NavTab.MESSAGES:
              return <Messages />;
            case NavTab.RELAX:
              return <RelaxMode />;
            case NavTab.PLAY:
              return <PlayMode />;
            case NavTab.KTAI:
              return <KtaiChat />;
            case NavTab.PROFILE:
              return <Profile3D currentUser={user} onUpdateUser={setUser} />;
            default:
              return <Feed type="social" currentUser={user} onNavigate={setActiveTab} onUpdateUser={setUser} />;
          }
        })()}
      </div>
    );
  };

  const NavItem = ({ tab, icon: Icon, label }: { tab: NavTab, icon: any, label: string }) => (
    <button
      onClick={() => setActiveTab(tab)}
      className={`group relative flex-shrink-0 flex items-center justify-center p-3 md:p-4 rounded-2xl md:rounded-3xl transition-all duration-300
        ${activeTab === tab
          ? 'text-flux-accent bg-flux-accent/10 shadow-[0_0_15px_rgba(var(--accent-color),0.2)]'
          : 'text-flux-muted hover:text-flux-text hover:bg-white/5'}`}
    >
      <Icon size={22} className={`md:w-6 md:h-6 transition-transform duration-300 ${activeTab === tab ? 'scale-110 drop-shadow-[0_0_8px_var(--accent-glow)] animate-pulse-slow' : 'group-hover:scale-110'}`} />

      {/* Tooltip for desktop */}
      <span className="hidden md:block absolute left-16 bg-flux-surface border border-flux-border px-3 py-1 rounded-lg text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-50 pointer-events-none shadow-xl">
        {label}
      </span>

      {/* Active Indicator */}
      {activeTab === tab && (
        <span className="absolute bottom-1 md:bottom-auto md:left-1 w-1 h-1 md:w-1 md:h-8 bg-flux-accent rounded-full shadow-[0_0_10px_var(--accent-glow)]"></span>
      )}
    </button>
  );

  // Layout Logic
  const shouldMainScroll = [NavTab.FEED, NavTab.WORK, NavTab.CLANS].includes(activeTab);
  const isImmersiveMode = [NavTab.RELAX, NavTab.PLAY, NavTab.PROFILE].includes(activeTab);

  if (isLoading) {
    return <Loader />;
  }

  if (!user) {
    return <Auth onLogin={() => {
      // Refresh auth state after login attempt
      const u = getCurrentUser();
      setUser(u);
    }} />;
  }

  // Calculate XP Progress
  const currentLevelXP = (user.level || 1) * 1000;
  const prevLevelXP = ((user.level || 1) - 1) * 1000;
  const progressPercent = Math.min(100, Math.max(0, ((user.xp || 0) - prevLevelXP) / (currentLevelXP - prevLevelXP) * 100));

  return (
    <div className="flex flex-col md:flex-row h-[100dvh] w-full bg-flux-bg text-flux-text transition-colors duration-700 relative overflow-hidden">

      {/* Background Ambience */}
      <div className="fixed inset-0 pointer-events-none opacity-40 z-0">
        <div className="absolute top-[-10%] left-[-10%] w-[50%] h-[50%] bg-flux-accent/10 rounded-full blur-[120px] animate-blob mix-blend-screen"></div>
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-purple-500/10 rounded-full blur-[120px] animate-blob animation-delay-2000 mix-blend-screen"></div>
      </div>

      {/* Desktop Sidebar / Mobile "Liquid" Nav */}
      <nav className="
        fixed md:relative bottom-4 left-4 right-4 md:inset-0 md:w-24 md:h-screen
        z-50 flex md:flex-col justify-between items-center 
        md:py-8 pointer-events-none md:pointer-events-auto
      ">
        {/* Navigation Container */}
        <div className="
            liquid-nav w-full md:w-full md:h-auto 
            rounded-[1.5rem] md:rounded-r-[2rem] md:rounded-l-none
            flex md:flex-col md:justify-center items-center 
            p-1.5 md:py-6 md:gap-4
            shadow-2xl
            overflow-x-auto md:overflow-visible scrollbar-none
            pointer-events-auto
        ">
          <div className="hidden md:flex items-center justify-center w-full mb-8">
            <Logo size={48} animated />
          </div>

          <div className="flex md:flex-col gap-1 md:gap-4 px-1 md:px-0 w-full justify-between md:justify-start">
            <NavItem tab={NavTab.FEED} icon={Home} label="Flux Feed" />
            <NavItem tab={NavTab.WORK} icon={Briefcase} label="Workspace" />
            <NavItem tab={NavTab.CLANS} icon={Users} label="Clans" />
            <NavItem tab={NavTab.MESSAGES} icon={MessageSquareText} label="Messages" />
            <div className="h-6 w-px md:h-px md:w-12 bg-flux-border mx-1 md:mx-0 my-auto md:my-2 opacity-50 flex-shrink-0"></div>
            <NavItem tab={NavTab.KTAI} icon={Bot} label="Ktai AI" />
            <NavItem tab={NavTab.RELAX} icon={Moon} label="Zen Mode" />
            <NavItem tab={NavTab.PLAY} icon={Zap} label="Labs" />
            <div className="hidden md:block h-px w-12 bg-flux-border my-2 opacity-50 flex-shrink-0"></div>
            <NavItem tab={NavTab.PROFILE} icon={UserIcon} label="Profile" />
          </div>
        </div>
      </nav>

      {/* Top Bar (Mobile/Desktop) */}
      <div className="absolute top-0 left-0 right-0 p-4 md:p-6 flex justify-between items-center z-40 pointer-events-none">
        <div className="md:hidden pointer-events-auto backdrop-blur-md rounded-full pr-4 py-1 flex items-center gap-2">
          <Logo size={28} />
          <span className="font-bold tracking-tighter italic text-flux-text text-lg">Flux</span>
        </div>

        <div className="ml-auto pointer-events-auto relative flex gap-3 items-center">

          {/* XP Widget */}
          <div className="hidden md:flex items-center gap-3 bg-flux-surface/80 border border-flux-border rounded-full px-4 py-1.5 mr-2 shadow-lg backdrop-blur-md">
            <div className="flex flex-col items-end">
              <span className="text-[10px] font-bold text-flux-accent uppercase tracking-widest leading-none">Level {user.level || 1}</span>
              <span className="text-[10px] text-flux-muted leading-none mt-1">{Math.floor(user.xp || 0)} XP</span>
            </div>
            <div className="w-8 h-8 rounded-full bg-flux-bg border border-flux-accent flex items-center justify-center relative">
              <Trophy size={14} className="text-flux-accent" />
              <svg className="absolute inset-0 w-full h-full -rotate-90">
                <circle cx="16" cy="16" r="15" fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth="2" />
                <circle cx="16" cy="16" r="15" fill="none" stroke="var(--accent-color)" strokeWidth="2" strokeDasharray="94" strokeDashoffset={94 - (94 * progressPercent) / 100} className="transition-all duration-1000" />
              </svg>
            </div>
          </div>

          <Notifications />

          <button
            onClick={() => setShowThemeMenu(!showThemeMenu)}
            className="p-3 rounded-full bg-flux-surface border border-flux-border hover:bg-flux-border transition-all shadow-lg hover:shadow-flux-glow/50 text-flux-text"
          >
            <Palette size={20} />
          </button>

          <button
            onClick={handleLogout}
            className="p-3 rounded-full bg-flux-surface border border-flux-border hover:bg-red-500/20 hover:text-red-400 transition-all shadow-lg text-flux-text"
            title="Logout"
          >
            <LogOut size={20} />
          </button>

          {/* Theme Menu Dropdown */}
          {showThemeMenu && (
            <div className="absolute top-14 right-0 w-56 liquid-nav rounded-2xl p-2 animate-in fade-in slide-in-from-top-4 duration-200">
              <div className="text-xs font-bold text-flux-muted uppercase tracking-wider px-3 py-2">Select Theme</div>
              {THEMES.map(theme => (
                <button
                  key={theme.id}
                  onClick={() => {
                    setCurrentTheme(theme);
                    setShowThemeMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-sm flex items-center gap-3 transition-colors ${currentTheme.id === theme.id ? 'bg-flux-accent/20 text-flux-accent' : 'text-flux-text hover:bg-white/5'}`}
                >
                  <div className="w-4 h-4 rounded-full border border-white/20" style={{ background: theme.colors.bgPrimary }}></div>
                  {theme.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <main
        className={`
          flex-1 h-full relative z-10 scroll-smooth
          ${shouldMainScroll ? 'overflow-y-auto' : 'overflow-hidden'}
          ${isImmersiveMode ? 'pt-0 pb-0' : 'pt-16 md:pt-0 pb-28 md:pb-0'} 
        `}
      >
        {renderContent()}
      </main>

      {/* Gamification Overlays */}
      {showLevelUp && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center pointer-events-none">
          <div className="relative bg-black/80 backdrop-blur-xl border border-flux-accent p-8 rounded-3xl flex flex-col items-center animate-in zoom-in fade-in duration-500 shadow-[0_0_50px_rgba(var(--accent-glow),0.5)]">
            <div className="absolute inset-0 bg-flux-accent/10 animate-pulse rounded-3xl"></div>
            <Trophy size={64} className="text-flux-accent mb-4 drop-shadow-[0_0_20px_var(--accent-color)] animate-bounce" />
            <h2 className="text-4xl font-black text-white italic tracking-tighter mb-2 glitch-text" data-text="LEVEL UP">LEVEL UP</h2>
            <div className="text-xl font-mono text-flux-muted">LEVEL {user.level} UNLOCKED</div>
            <div className="mt-4 flex gap-2">
              <Star className="text-yellow-400 fill-yellow-400 animate-spin" size={20} />
              <Star className="text-yellow-400 fill-yellow-400 animate-spin delay-100" size={20} />
              <Star className="text-yellow-400 fill-yellow-400 animate-spin delay-200" size={20} />
            </div>
          </div>
        </div>
      )}

      {/* Floating XP Particles */}
      {xpParticles.map(p => (
        <div
          key={p.id}
          className="fixed z-[100] pointer-events-none text-flux-accent font-bold text-sm flex items-center gap-1 animate-float-up"
          style={{ left: p.x, top: p.y }}
        >
          <Zap size={14} className="fill-flux-accent" /> +{p.amount} XP <span className="text-[10px] opacity-70 ml-1 uppercase">{p.label}</span>
        </div>
      ))}

    </div>
  );
};

export default App;
