'use client';

export function AIPulseAvatar() {
  return (
    <div className="relative flex items-center justify-center w-10 h-10 shrink-0">
      <div className="absolute inset-0 rounded-full bg-teal-400/20 animate-ping [animation-duration:3s]" />
      <div className="absolute inset-0 rounded-full bg-teal-500/10 animate-pulse [animation-duration:2s]" />
      <div className="relative w-8 h-8 rounded-full bg-gradient-to-br from-teal-400 to-indigo-600 flex items-center justify-center shadow-lg shadow-teal-500/40">
        <span className="text-white text-[10px] font-bold tracking-tighter">AI</span>
      </div>
    </div>
  );
}
