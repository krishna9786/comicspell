// src/app/sign-in/[[...sign-in]]/page.tsx
'use client';

import { useEffect, useRef } from 'react';
import { SignIn, useAuth } from '@clerk/nextjs';

interface Snowflake {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  speedX: number;
  swayOffset: number;
  swaySpeed: number;
  opacity: number;
  tintNeon: boolean;
}

export default function Page() {
  const { isLoaded, isSignedIn } = useAuth();
  const didRedirectRef = useRef(false);
  const spotlightRef = useRef<HTMLDivElement>(null);
  const snowCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      if (!spotlightRef.current) return;
      spotlightRef.current.style.setProperty('--x', `${e.clientX}px`);
      spotlightRef.current.style.setProperty('--y', `${e.clientY}px`);
    };

    window.addEventListener('pointermove', handlePointerMove);
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  useEffect(() => {
    const canvas = snowCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = 0;
    let height = 0;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let flakes: Snowflake[] = [];
    let animationFrameId: number;
    let time = 0;

    const createFlake = (randomY = true): Snowflake => {
      const depth = Math.random();
      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -12,
        radius: 0.9 + depth * 2.4,
        speedY: 0.45 + depth * 1.35,
        speedX: (Math.random() - 0.5) * 0.35,
        swayOffset: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + depth * 0.012,
        opacity: 0.14 + depth * 0.52,
        tintNeon: Math.random() < 0.08,
      };
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const targetCount = Math.min(130, Math.max(55, Math.floor((width * height) / 14000)));
      if (flakes.length === 0) {
        flakes = Array.from({ length: targetCount }, () => createFlake(true));
      } else if (flakes.length > targetCount) {
        flakes.length = targetCount;
      } else {
        while (flakes.length < targetCount) {
          flakes.push(createFlake(true));
        }
      }
    };

    const render = () => {
      time += 1;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];

        if (!prefersReducedMotion) {
          f.y += f.speedY;
          const wind = Math.sin(time * f.swaySpeed + f.swayOffset) * (0.28 + f.radius * 0.14);
          f.x += f.speedX + wind;

          if (f.y > height + 12) {
            flakes[i] = createFlake(false);
            continue;
          }
          if (f.x > width + 14) f.x = -14;
          if (f.x < -14) f.x = width + 14;
        }

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.radius, 0, Math.PI * 2);

        if (f.tintNeon) {
          ctx.fillStyle = `rgba(181, 255, 66, ${Math.min(f.opacity * 0.85, 0.55)})`;
          ctx.shadowColor = 'rgba(181, 255, 66, 0.45)';
          ctx.shadowBlur = 8;
        } else {
          ctx.fillStyle = `rgba(245, 245, 247, ${f.opacity})`;
          ctx.shadowColor = 'rgba(255, 255, 255, 0.25)';
          ctx.shadowBlur = f.radius > 2 ? 6 : 2;
        }

        ctx.fill();
      }

      ctx.shadowBlur = 0;

      if (!prefersReducedMotion) {
        animationFrameId = window.requestAnimationFrame(render);
      }
    };

    resize();
    render();
    window.addEventListener('resize', resize);

    return () => {
      window.cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    if (!isLoaded || !isSignedIn || didRedirectRef.current) return;
    didRedirectRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const redirectParam = params.get('redirect_url');
    let target = '/write-for-us';

    if (redirectParam) {
      try {
        const parsed = new URL(redirectParam, window.location.origin);
        if (parsed.origin === window.location.origin && !parsed.pathname.startsWith('/sign-in')) {
          target = `${parsed.pathname}${parsed.search}${parsed.hash}`;
        }
      } catch {
        if (redirectParam.startsWith('/') && !redirectParam.startsWith('/sign-in')) {
          target = redirectParam;
        }
      }
    }

    window.location.replace(target);
  }, [isLoaded, isSignedIn]);

  return (
    <div className="relative flex flex-col items-center justify-center min-h-[85vh] px-4 py-12 bg-[#020203] text-[#f5f5f7] overflow-hidden">
      {/* Subtle dark metallic + neon light ribbons */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="ribbon ribbon-1" />
        <div className="ribbon ribbon-2" />
        <div className="ribbon ribbon-3" />
      </div>

      {/* Pro snow-falling canvas */}
      <canvas
        ref={snowCanvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1]"
      />

      {/* Subtle film-grain overlay */}
      <div className="grain pointer-events-none fixed inset-0 z-[2]" />

      {/* Cursor-following spotlight with subtle neon tint */}
      <div
        ref={spotlightRef}
        className="spotlight pointer-events-none fixed inset-0 z-[3]"
      />

      <style jsx global>{`
        .ribbon {
          position: absolute;
          width: 160vw;
          height: 200px;
          left: -30vw;
          filter: blur(64px);
          opacity: 0.14;
          mix-blend-mode: screen;
          border-radius: 50%;
          animation: sweep 18s ease-in-out infinite alternate;
        }
        .ribbon-1 {
          top: 14%;
          background: linear-gradient(90deg, transparent, #71717a, rgba(181, 255, 66, 0.45), #27272a, transparent);
          transform: rotate(-14deg);
          animation-duration: 20s;
        }
        .ribbon-2 {
          top: 50%;
          height: 160px;
          background: linear-gradient(90deg, transparent, #52525b, #d4d4d8, rgba(181, 255, 66, 0.25), transparent);
          transform: rotate(10deg);
          opacity: 0.1;
          animation-duration: 24s;
          animation-direction: alternate-reverse;
        }
        .ribbon-3 {
          bottom: 10%;
          height: 150px;
          background: linear-gradient(90deg, transparent, rgba(181, 255, 66, 0.2), #18181b, transparent);
          transform: rotate(-6deg);
          opacity: 0.09;
          animation-duration: 28s;
        }
        @keyframes sweep {
          0% {
            transform: translateX(-8%) translateY(-4%) rotate(-14deg) scaleY(1);
          }
          50% {
            transform: translateX(6%) translateY(5%) rotate(-10deg) scaleY(1.2);
          }
          100% {
            transform: translateX(12%) translateY(-2%) rotate(-16deg) scaleY(0.95);
          }
        }
        .grain {
          opacity: 0.04;
          background-image: url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E");
        }
        .spotlight {
          background: radial-gradient(
            550px circle at var(--x, 50%) var(--y, 50%),
            rgba(181, 255, 66, 0.045),
            rgba(255, 255, 255, 0.03) 35%,
            transparent 65%
          );
          transition: background 0.1s ease;
        }
        @keyframes fadeUp {
          from {
            opacity: 0;
            transform: translateY(16px) scale(0.98);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }
        .auth-shell {
          animation: fadeUp 0.6s cubic-bezier(0.16, 1, 0.3, 1);
        }

        /* Clerk Overrides with Subtle Neon Accent */
        .cl-card {
          background: rgba(8, 8, 11, 0.88) !important;
          border: 1px solid rgba(181, 255, 66, 0.16) !important;
          border-radius: 20px !important;
          backdrop-filter: blur(24px) !important;
          -webkit-backdrop-filter: blur(24px) !important;
          box-shadow:
            0 0 0 1px rgba(255, 255, 255, 0.03) inset,
            0 0 36px rgba(181, 255, 66, 0.08),
            0 28px 70px rgba(0, 0, 0, 0.9) !important;
        }
        .cl-headerTitle {
          color: #f5f5f7 !important;
          font-weight: 600 !important;
          letter-spacing: -0.025em !important;
        }
        .cl-headerSubtitle,
        .cl-dividerText,
        .cl-footerActionText,
        .cl-identityPreviewText {
          color: #8e8e98 !important;
        }
        .cl-formFieldLabel {
          color: #c7c7d1 !important;
          font-size: 12.5px !important;
        }
        .cl-socialButtonsBlockButton {
          background: rgba(255, 255, 255, 0.025) !important;
          border: 1px solid rgba(255, 255, 255, 0.09) !important;
          border-radius: 10px !important;
          color: #f5f5f7 !important;
          transition: all 0.22s ease !important;
        }
        .cl-socialButtonsBlockButton:hover {
          background: #b5ff42 !important;
          border-color: #b5ff42 !important;
          color: #020203 !important;
          box-shadow: 0 0 20px rgba(181, 255, 66, 0.35) !important;
          transform: translateY(-1px);
        }
        .cl-socialButtonsBlockButton:hover .cl-socialButtonsBlockButtonText {
          color: #020203 !important;
        }
        .cl-socialButtonsBlockButtonText {
          color: #f5f5f7 !important;
          font-weight: 500 !important;
          transition: color 0.22s ease !important;
        }
        .cl-formFieldInput {
          background: rgba(0, 0, 0, 0.65) !important;
          border: 1px solid rgba(255, 255, 255, 0.09) !important;
          border-radius: 10px !important;
          color: #f5f5f7 !important;
        }
        .cl-formFieldInput:focus {
          border-color: rgba(181, 255, 66, 0.65) !important;
          box-shadow: 0 0 0 3px rgba(181, 255, 66, 0.14) !important;
        }
        .cl-formButtonPrimary {
          background: #f5f5f7 !important;
          color: #020203 !important;
          border-radius: 10px !important;
          font-weight: 600 !important;
          transition: all 0.2s ease !important;
        }
        .cl-formButtonPrimary:hover {
          background: #b5ff42 !important;
          box-shadow: 0 0 22px rgba(181, 255, 66, 0.4) !important;
          transform: translateY(-1px);
        }
        .cl-formButtonPrimary * {
          color: #020203 !important;
        }
        .cl-dividerLine {
          background: linear-gradient(to right, transparent, rgba(181, 255, 66, 0.35), transparent) !important;
          height: 1px !important;
        }
        .cl-footerActionLink {
          color: #b5ff42 !important;
          text-decoration: none !important;
          font-weight: 500 !important;
          text-shadow: 0 0 12px rgba(181, 255, 66, 0.35);
        }
        .cl-footerActionLink:hover {
          text-decoration: underline !important;
          text-underline-offset: 3px !important;
        }
        .cl-otpCodeFieldInput {
          color: #ffffff !important;
          caret-color: #b5ff42 !important;
          background: rgba(0, 0, 0, 0.65) !important;
          border-color: rgba(181, 255, 66, 0.35) !important;
        }
      `}</style>

      {/* Auth Container */}
      <div className="auth-shell relative z-10 flex flex-col items-center w-full max-w-[400px]">
        {!isLoaded ? (
          <p className="text-sm text-[#c7c7d1]">Loading...</p>
        ) : isSignedIn ? (
          <p className="text-sm text-[#c7c7d1]">Redirecting...</p>
        ) : (
          <SignIn
            path="/sign-in"
            routing="path"
            signUpUrl="/sign-up"
            fallbackRedirectUrl="/write-for-us"
            appearance={{
              variables: {
                colorPrimary: '#b5ff42',
                colorBackground: 'transparent',
                borderRadius: '0.75rem',
                fontFamily: 'inherit',
              },
              elements: {
                rootBox: 'w-full flex justify-center',
                card: 'w-full shadow-none',
                footer: 'bg-transparent border-t border-white/10',
              },
            }}
          />
        )}
      </div>
    </div>
  );
}
