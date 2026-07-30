import React from 'react';

interface TerminalIconProps {
  status: 'AVAILABLE' | 'OCCUPIED';
  hasUser?: boolean;
  isTimeUp?: boolean;
}

export function TerminalIcon({ status, hasUser, isTimeUp }: TerminalIconProps) {
  const isOccupied = status === 'OCCUPIED';
  
  // Flash effect class for time up
  const flashClass = isTimeUp ? "animate-pulse" : "";

  return (
    <div className={`relative w-12 h-12 drop-shadow-sm ${flashClass}`}>
      {/* Base Monitor */}
      <svg width="100%" height="100%" viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
        {/* Monitor Frame (glossy blue, or red if time up) */}
        <rect x="4" y="8" width="56" height="42" rx="4" fill={isTimeUp ? "#DC2626" : "#4B86B4"} stroke={isTimeUp ? "#991B1B" : "#336699"} strokeWidth="1"/>
        <rect x="6" y="10" width="52" height="38" rx="3" fill={isTimeUp ? "#EF4444" : "#6FA3CC"}/>
        
        {/* Screen (darker/inner) */}
        <rect x="8" y="12" width="48" height="30" rx="2" fill={isTimeUp ? "#B91C1C" : "#5087B3"}/>
        
        {/* Screen Glare (top arc) */}
        <path d="M 8 12 L 56 12 C 45 22 25 22 8 20 Z" fill={isTimeUp ? "#FCA5A5" : "#9FC5E8"} opacity="0.4"/>
        
        {/* Bottom bezel highlights */}
        <path d="M 6 42 L 58 42 L 58 48 C 58 49.65 56.65 51 55 51 L 9 51 C 7.35 51 6 49.65 6 48 Z" fill="#5B93C4"/>
        
        {/* White power indicator dots as in original image */}
        <circle cx="12" cy="46" r="1.5" fill="#FFFFFF" opacity="0.8"/>
        <circle cx="16" cy="46" r="1.5" fill="#FFFFFF" opacity="0.8"/>
        <circle cx="20" cy="46" r="1.5" fill="#FFFFFF" opacity="0.8"/>
        
        {/* Base Neck */}
        <rect x="28" y="51" width="8" height="5" fill="#B0B0B0"/>
        
        {/* Base Bottom */}
        <path d="M 22 56 L 42 56 L 46 60 L 18 60 Z" fill="#E0E0E0"/>
        <path d="M 18 60 L 46 60 L 46 62 L 18 62 Z" fill="#B0B0B0"/>
      </svg>

      {/* Overlays for OCCUPIED */}
      {isOccupied && (
        <>
          {/* Clock Bubble - Top Left */}
          <div className="absolute -top-3 -left-3 z-10">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-sm">
              <path d="M 2 7 C 2 4.238 4.238 2 7 2 L 17 2 C 19.761 2 22 4.238 22 7 L 22 17 C 22 19.761 19.761 22 17 22 L 12 22 L 4 25 L 5.5 19.5 C 3.4 18 2 15.6 2 13 Z" fill="#FFFFFF" stroke="#4B86B4" strokeWidth="1"/>
              {/* Clock face */}
              <circle cx="12" cy="11" r="5" fill="none" stroke="#4B86B4" strokeWidth="1.5"/>
              <path d="M 12 8 L 12 11 L 14.5 12.5" fill="none" stroke="#4B86B4" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </div>
        </>
      )}

      {/* User Person Overlay */}
      {hasUser && (
        <div className="absolute -bottom-1 right-0 z-10">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-md">
            {/* Shoulders / Shirt */}
            <path d="M 4 32 C 4 22 28 22 28 32 Z" fill="#C13D3A" stroke="#FFFFFF" strokeWidth="1.5"/>
            {/* Neck */}
            <rect x="13" y="16" width="6" height="6" fill="#E5B99F"/>
            {/* Face */}
            <circle cx="16" cy="13" r="6" fill="#F4D0B4"/>
            {/* Hair */}
            <path d="M 9 13 C 9 4 23 4 23 13 C 23 11 18 8 16 8 C 14 8 9 11 9 13 Z" fill="#8B664B"/>
          </svg>
        </div>
      )}
    </div>
  );
}
