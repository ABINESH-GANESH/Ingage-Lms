import React from 'react';

/**
 * Chamfered Octagon Clip-Path
 * An 8-sided geometric polygon created by clipping all four corners of a rectangle at 45-degree angles (18px chamfer).
 */
export const CHAMFER_OCTAGON_CLIP =
  'polygon(18px 0%, calc(100% - 18px) 0%, 100% 18px, 100% calc(100% - 18px), calc(100% - 18px) 100%, 18px 100%, 0% calc(100% - 18px), 0% 18px)';

/**
 * Cyber-Glassmorphic Beveled Metallic Corner Brackets & Specular Edge Highlight
 */
export const ChamferCornerBrackets: React.FC = () => (
  <>
    {/* Top-Left Chamfer Metallic Accent */}
    <svg
      className="absolute top-1.5 left-1.5 w-5 h-5 text-purple-300/80 pointer-events-none transition-colors group-hover:text-purple-200"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M1 11V6L6 1H11" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="6" cy="6" r="1" fill="currentColor" />
    </svg>

    {/* Top-Right Chamfer HUD Accent */}
    <svg
      className="absolute top-1.5 right-1.5 w-5 h-5 text-purple-400/50 pointer-events-none transition-colors group-hover:text-purple-300"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M9 1H14L19 6V11" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>

    {/* Bottom-Left Chamfer HUD Accent */}
    <svg
      className="absolute bottom-1.5 left-1.5 w-5 h-5 text-indigo-400/50 pointer-events-none transition-colors group-hover:text-indigo-300"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M1 9V14L6 19H11" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>

    {/* Bottom-Right Chamfer Metallic Accent */}
    <svg
      className="absolute bottom-1.5 right-1.5 w-5 h-5 text-cyan-300/80 pointer-events-none transition-colors group-hover:text-cyan-200"
      viewBox="0 0 20 20"
      fill="none"
    >
      <path d="M19 9V14L14 19H9" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="14" cy="14" r="1" fill="currentColor" />
    </svg>

    {/* Top Specular Edge Highlight */}
    <div className="absolute top-0 inset-x-8 h-[1px] bg-gradient-to-r from-transparent via-purple-400/50 to-transparent pointer-events-none" />
  </>
);

export default ChamferCornerBrackets;
