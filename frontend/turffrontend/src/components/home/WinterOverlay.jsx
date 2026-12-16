import { useEffect, useRef } from "react";
import { Snowflake } from "lucide-react";
import { startSnow } from "./snowfall";

export function SnowfallOverlay() {
    const canvas = useRef(null);
    useEffect(() => startSnow(canvas.current), []);
    return (
        <canvas ref={canvas} aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-30 h-full w-full" />
    );
}

export function SnowCap({ variant = "wide", className = "" }) {
    return (
        <canvas aria-hidden="true" data-snow={variant}
            className={`pointer-events-none absolute left-0 -top-4 z-10 h-6 w-full drop-shadow-[0_2px_2px_#00192d77] ${className}`} />
    );
}

export function WinterBanner() {
    return (
        <section className="relative mx-5 mb-6 mt-2">
            <SnowCap />
            <div className="relative isolate flex min-h-28 items-center overflow-hidden rounded-2xl border border-sky-200/20 bg-[radial-gradient(ellipse_at_bottom_left,#508ca5_0%,#174158_32%,#0b2335_68%,#101f2b)]">
                <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_22%_100%,#eefaff_0%,#94c8e6_9%,transparent_10%)]" />
                <img src="/winter-striker.webp" alt="" width="132" height="132"
                    className="ml-1 mt-2 -mb-1 w-[34%] max-w-[132px] shrink-0 self-end drop-shadow-[0_0_14px_#93ddff42]" />
                <div className="py-4 pl-3 pr-3 sm:pl-6">
                    <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-200">
                        <Snowflake size={14} aria-hidden="true" /> Winter season
                    </p>
                    <h2 className="mt-1 font-['Space_Grotesk'] text-lg font-bold leading-tight tracking-tight text-white sm:text-2xl">
                        Cold nights, big games
                    </h2>
                    <p className="mt-1 text-xs leading-4 text-sky-100/85">Play under the floodlights.</p>
                </div>
            </div>
        </section>
    );
}
