import React from 'react';

interface LogoProps {
  size?: number;
  animated?: boolean;
  className?: string;
  showText?: boolean;
}

const Logo: React.FC<LogoProps> = ({ size = 40, animated = false, className = '', showText = false }) => {
  return (
    <div className={`inline-flex items-center gap-3 ${className}`}>
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        {/* Spinning Outer Ring */}
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={`absolute inset-0 w-full h-full text-flux-accent ${animated ? 'animate-[spin_8s_linear_infinite]' : ''}`}
        >
          <defs>
            <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>
          <path
            d="M50 5 L89 27.5 V72.5 L50 95 L11 72.5 V27.5 L50 5Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="opacity-80 drop-shadow-[0_0_8px_rgba(var(--accent-glow),0.8)]"
            filter="url(#glow)"
          />
          <path
            d="M50 15 L80 32 V68 L50 85 L20 68 V32 L50 15Z"
            stroke="currentColor"
            strokeWidth="1"
            strokeDasharray="6 4"
            className="opacity-40"
          />
          {/* Tech Nodes */}
          <circle cx="50" cy="5" r="2" fill="white" />
          <circle cx="89" cy="72.5" r="2" fill="white" />
          <circle cx="11" cy="72.5" r="2" fill="white" />
        </svg>

        {/* Static Inner F Mark */}
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full text-white"
          style={{ transform: 'scale(0.5)' }}
        >
           <path
             d="M30 20 H80 L70 40 H40 V50 H65 L60 65 H40 V90 H20 V20 Z"
             fill="currentColor"
             className="drop-shadow-lg"
           />
        </svg>
      </div>
      
      {showText && (
          <span className="font-bold tracking-tighter text-flux-text text-xl">FLUX</span>
      )}
    </div>
  );
};

export default Logo;