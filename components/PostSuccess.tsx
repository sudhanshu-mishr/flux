
import React, { useEffect, useState } from 'react';
import { Check, Send, Wifi, Database, Lock, ArrowRight } from 'lucide-react';
import Logo from './Logo';

interface PostSuccessProps {
  onComplete: () => void;
}

const PostSuccess: React.FC<PostSuccessProps> = ({ onComplete }) => {
  const [progress, setProgress] = useState(0);
  const [step, setStep] = useState(0);

  const steps = [
    { text: "ENCRYPTING DATA...", icon: Lock },
    { text: "ESTABLISHING UPLINK...", icon: Wifi },
    { text: "SYNCING TO NODE...", icon: Database },
    { text: "TRANSMISSION COMPLETE", icon: Check },
  ];

  useEffect(() => {
    // Progress Bar Animation
    const interval = setInterval(() => {
      setProgress(prev => {
        if (prev >= 100) return 100;
        return prev + 2;
      });
    }, 30);

    // Step Animation
    const stepInterval = setInterval(() => {
      setStep(prev => {
        if (prev >= 3) return 3;
        return prev + 1;
      });
    }, 800);

    // Auto close
    const timeout = setTimeout(() => {
      onComplete();
    }, 4000);

    return () => {
      clearInterval(interval);
      clearInterval(stepInterval);
      clearTimeout(timeout);
    };
  }, [onComplete]);

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-xl flex flex-col items-center justify-center p-6 animate-in fade-in duration-300">
      <div className="w-full max-w-md relative">
        {/* Background Grid */}
        <div className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(0,255,255,0.05)_1px,transparent_1px),linear-gradient(90deg,rgba(0,255,255,0.05)_1px,transparent_1px)] bg-[size:20px_20px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]"></div>

        <div className="flex flex-col items-center mb-12">
           <div className="mb-6 relative">
             <div className="absolute inset-0 bg-flux-accent/20 blur-xl rounded-full animate-pulse"></div>
             <Logo size={64} animated />
           </div>
           <h2 className="text-3xl font-black tracking-tighter text-white mb-1">FLUX NETWORK</h2>
           <p className="text-flux-accent text-xs font-mono tracking-[0.3em] uppercase">Secure Data Uplink</p>
        </div>

        {/* Status Steps */}
        <div className="space-y-4 mb-8">
            {steps.map((s, idx) => (
                <div 
                    key={idx} 
                    className={`flex items-center gap-4 transition-all duration-500 ${idx <= step ? 'opacity-100 translate-x-0' : 'opacity-20 -translate-x-4'}`}
                >
                    <div className={`p-2 rounded-full ${idx < step ? 'bg-green-500 text-black' : idx === step ? 'bg-flux-accent text-black animate-pulse' : 'bg-white/10 text-white'}`}>
                        <s.icon size={16} />
                    </div>
                    <span className={`font-mono text-sm ${idx === step ? 'text-flux-accent font-bold' : 'text-slate-400'}`}>
                        {s.text}
                    </span>
                    {idx < step && <Check size={14} className="text-green-500 ml-auto" />}
                </div>
            ))}
        </div>

        {/* Progress Bar */}
        <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-4">
            <div 
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-flux-accent to-purple-500 transition-all duration-100 ease-out"
                style={{ width: `${progress}%` }}
            ></div>
        </div>
        <div className="flex justify-between text-xs font-mono text-flux-muted">
            <span>PACKET_LOSS: 0%</span>
            <span>{Math.round(progress)}%</span>
        </div>

        {/* Redirecting Text */}
        {step === 3 && (
            <div className="mt-8 text-center animate-in slide-in-from-bottom-4 fade-in">
                 <p className="text-white/60 text-sm flex items-center justify-center gap-2">
                     Redirecting to feed <ArrowRight size={14} className="animate-bounce-x" />
                 </p>
            </div>
        )}
      </div>
    </div>
  );
};

export default PostSuccess;
