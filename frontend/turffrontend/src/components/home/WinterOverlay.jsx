import { useEffect, useRef } from "react";

/**
 * Realistic multi-depth canvas snowfall with gentle wind drift.
 * Non-blocking (pointer-events-none) and respects prefers-reduced-motion.
 */
export function SnowfallOverlay() {
    const canvasRef = useRef(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const handleResize = () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        };
        window.addEventListener("resize", handleResize);

        const count = Math.min(95, Math.max(45, Math.floor(width / 12)));
        const flakes = Array.from({ length: count }, () => {
            const depth = Math.random(); // 0 = far, 1 = close
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                r: 1.1 + depth * 2.8,
                speedY: 0.45 + depth * 1.35,
                speedX: (Math.random() - 0.5) * 0.35,
                swayAmp: 0.3 + depth * 0.7,
                swayPhase: Math.random() * Math.PI * 2,
                opacity: 0.25 + depth * 0.6,
            };
        });

        let animId;
        let tick = 0;

        const draw = () => {
            ctx.clearRect(0, 0, width, height);
            tick += 0.015;

            for (const f of flakes) {
                if (!reducedMotion) {
                    f.y += f.speedY;
                    f.x += f.speedX + Math.sin(tick + f.swayPhase) * f.swayAmp * 0.4;

                    if (f.y > height + 8) {
                        f.y = -8;
                        f.x = Math.random() * width;
                    }
                    if (f.x > width + 8) f.x = -8;
                    if (f.x < -8) f.x = width + 8;
                }

                const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.4);
                grad.addColorStop(0, `rgba(255, 255, 255, ${f.opacity})`);
                grad.addColorStop(0.6, `rgba(224, 242, 254, ${f.opacity * 0.65})`);
                grad.addColorStop(1, "rgba(224, 242, 254, 0)");

                ctx.fillStyle = grad;
                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r * 1.4, 0, Math.PI * 2);
                ctx.fill();
            }

            if (!reducedMotion) {
                animId = requestAnimationFrame(draw);
            }
        };

        draw();

        return () => {
            window.removeEventListener("resize", handleResize);
            if (animId) cancelAnimationFrame(animId);
        };
    }, []);

    return (
        <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
            {/* Subtle icy frost glow at the top of the viewport */}
            <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-sky-200/[0.08] via-sky-300/[0.02] to-transparent" />
            <canvas ref={canvasRef} className="h-full w-full" />
        </div>
    );
}

/**
 * Organic snowdrift piled along the top edge of a card.
 * Place inside a `relative` card container.
 */
export function SnowCap({ variant = "wide", className = "" }) {
    const idSuffix = variant === "compact" ? "c" : "w";

    return (
        <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 -top-[5px] z-10 overflow-visible ${className}`}
        >
            <svg
                viewBox="0 0 400 22"
                preserveAspectRatio="none"
                className="block h-[16px] w-full drop-shadow-[0_3px_4px_rgba(0,0,0,0.45)]"
            >
                <defs>
                    <linearGradient id={`snowGrad-${idSuffix}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="65%" stopColor="#e0f2fe" />
                        <stop offset="100%" stopColor="#bae6fd" stopOpacity="0.92" />
                    </linearGradient>
                </defs>

                {variant === "compact" ? (
                    <path
                        d="M0,7 Q35,0 75,6 T160,5 T245,7 T330,4 T400,7 L400,11 Q360,17 315,12 T225,15 T140,12 T55,16 T0,11 Z"
                        fill={`url(#snowGrad-${idSuffix})`}
                    />
                ) : (
                    <path
                        d="M0,7 Q28,0 64,6 T136,5 T210,7 T285,3 T355,6 T400,5 L400,12 Q370,19 335,13 T260,17 T185,13 T110,18 T40,13 T0,12 Z"
                        fill={`url(#snowGrad-${idSuffix})`}
                    />
                )}

                {/* Tiny icicle accents */}
                <polygon points="48,13 51,13 49.5,20" fill="#bae6fd" opacity="0.75" />
                <polygon points="182,13 185,13 183.5,21" fill="#e0f2fe" opacity="0.7" />
                <polygon points="312,13 315,13 313.5,19" fill="#bae6fd" opacity="0.75" />
            </svg>
        </div>
    );
}

function SnowmanIllustration() {
    return (
        <svg
            viewBox="0 0 72 80"
            className="h-16 w-14 shrink-0 drop-shadow-[0_3px_8px_rgba(56,189,248,0.28)]"
            aria-hidden="true"
        >
            {/* Snowy mound under snowman */}
            <ellipse cx="36" cy="72" rx="28" ry="6" fill="#e0f2fe" opacity="0.9" />

            {/* Top hat */}
            <rect x="25" y="6" width="22" height="12" rx="2" fill="#1e293b" />
            <rect x="20" y="16" width="32" height="3.5" rx="1.5" fill="#334155" />
            <rect x="25" y="13" width="22" height="3" fill="#34d399" />
            {/* Snow on hat brim */}
            <path d="M21,16 Q28,13 36,15.5 T51,16" fill="none" stroke="#ffffff" strokeWidth="1.8" strokeLinecap="round" />

            {/* Head */}
            <circle cx="36" cy="28" r="10.5" fill="#f8fafc" />
            {/* Eyes */}
            <circle cx="32.5" cy="26" r="1.4" fill="#0f172a" />
            <circle cx="39.5" cy="26" r="1.4" fill="#0f172a" />
            {/* Carrot nose */}
            <polygon points="36,28 43.5,29.5 36,31" fill="#fb923c" />
            {/* Smile */}
            <path
                d="M32.5 32.5 Q36 35 39.5 32.5"
                fill="none"
                stroke="#0f172a"
                strokeWidth="1.3"
                strokeLinecap="round"
            />

            {/* Scarf */}
            <rect x="25.5" y="36.5" width="21" height="4.5" rx="2" fill="#34d399" />
            <rect x="38" y="39.5" width="4.5" height="9.5" rx="1.5" fill="#10b981" />

            {/* Body */}
            <circle cx="36" cy="54" r="15" fill="#e0f2fe" />
            {/* Buttons */}
            <circle cx="36" cy="49" r="1.5" fill="#0f172a" />
            <circle cx="36" cy="55" r="1.5" fill="#0f172a" />
            <circle cx="36" cy="61" r="1.5" fill="#0f172a" />

            {/* Stick arms */}
            <line x1="21.5" y1="50" x2="11" y2="42" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="50.5" y1="50" x2="61" y2="42" stroke="#94a3b8" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
    );
}

export function WinterBanner() {
    return (
        <section className="mx-5 mb-5 pt-1">
            <div className="relative flex items-center gap-3 rounded-xl border border-sky-200/20 bg-gradient-to-r from-sky-950/70 via-surface-container to-emerald-950/40 px-4 py-3 pt-4">
                <SnowCap variant="wide" />
                <SnowmanIllustration />
                <div className="min-w-0 flex-1">
                    <p className="font-['Space_Grotesk'] text-[10px] font-bold uppercase tracking-[0.18em] text-sky-300">
                        ❄ Winter Season • Crisp Night Matches
                    </p>
                    <p className="mt-0.5 font-['Hanken_Grotesk'] text-xs leading-relaxed text-slate-200">
                        Bundle up and hit the floodlit turf — evening &amp; night slots are open.
                    </p>
                </div>
            </div>
        </section>
    );
}
