import React from 'react';

export default function AmbientBackground() {
  return (
    <div
      className="fixed inset-0 z-[-1] overflow-hidden pointer-events-none rg-luxury-canvas"
      aria-hidden="true"
    >
      <div className="absolute -top-36 -left-36 w-[38rem] h-[38rem] rounded-full bg-white/70 blur-3xl" />
      <div className="absolute top-[18%] -right-32 w-[30rem] h-[30rem] rounded-full bg-[#D4AF37]/[0.09] blur-3xl" />
      <div className="absolute bottom-[-8rem] left-[22%] w-[36rem] h-[28rem] rounded-full bg-[#C5A059]/[0.08] blur-3xl" />
    </div>
  );
}
