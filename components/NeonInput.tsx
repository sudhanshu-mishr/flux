
import React from 'react';

interface NeonInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
}

const NeonInput: React.FC<NeonInputProps> = ({ containerClassName = '', className = '', ...props }) => {
  return (
    <div className={`neon-poda ${containerClassName}`}>
       <div className="neon-glow"></div>
       <div className="neon-darkBorderBg"></div>
       <div className="neon-darkBorderBg"></div>
       <div className="neon-darkBorderBg"></div>

       <div className="neon-white"></div>

       <div className="neon-border"></div>

       <div className="relative z-10 w-full">
          <input 
            className={`neon-input !w-full ${className}`} 
            {...props} 
          />
       </div>
    </div>
  );
};

export default NeonInput;
