import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Clock, Copy, Megaphone, Tag, Trophy } from "lucide-react";
import toast from "react-hot-toast";
import { fetchPromotions } from "../../services/api.service";

/** Light-friendly rich card palette kept distinct over the light canvas. */
const THEMES = {
    emerald: { from: "#065f46", to: "#0f766e", accent: "#6ee7b7", ctaText: "#052e16", ring: "rgba(5,150,105,.25)" },
    amber: { from: "#92400e", to: "#78350f", accent: "#fde68a", ctaText: "#451a03", ring: "rgba(217,119,6,.25)" },
    sky: { from: "#0369a1", to: "#0c4a6e", accent: "#bae6fd", ctaText: "#082f49", ring: "rgba(2,132,199,.25)" },
    rose: { from: "#9f1239", to: "#881337", accent: "#fecdd3", ctaText: "#4c0519", ring: "rgba(225,29,72,.25)" },
    violet: { from: "#5b21b6", to: "#4c1d95", accent: "#ddd6fe", ctaText: "#2e1065", ring: "rgba(124,58,237,.25)" },
};

const TYPE_META = {
    offer: { icon: Tag, label: "Offer" },
    announcement: { icon: Megaphone, label: "News" },
    event: { icon: Trophy, label: "Event" },
};

const AUTO_ADVANCE_MS = 5000;

/** "Ends today" / "Ends in 3 days" when the promo closes within a week. */
function endsLabel(endsAt) {
    if (!endsAt) return null;
    const ms = new Date(endsAt).getTime() - Date.now();
    if (ms < 0) return null;
    const days = Math.floor(ms / 86_400_000);
    if (days === 0) return "Ends today";
    if (days === 1) return "Ends tomorrow";
    if (days <= 7) return `Ends in ${days} days`;
    return null;
}

/** In-app paths stay in the SPA; a coupon rides along to checkout. */
function ctaTarget(promo) {
    const link = promo.cta_link;
    if (!link) return null;
    if (link.startsWith("/")) {
        if (promo.coupon_code && link.startsWith("/book") && !link.includes("coupon=")) {
            const sep = link.includes("?") ? "&" : "?";
            return { internal: true, to: `${link}${sep}coupon=${encodeURIComponent(promo.coupon_code)}` };
        }
        return { internal: true, to: link };
    }
    return { internal: false, to: link };
}

function PromoSlide({ promo }) {
    const theme = THEMES[promo.theme] ?? THEMES.emerald;
    const meta = TYPE_META[promo.type] ?? TYPE_META.offer;
    const Icon = meta.icon;
    const [copied, setCopied] = useState(false);
    const cta = ctaTarget(promo);
    const ends = endsLabel(promo.ends_at);

    async function copyCode() {
        try {
            await navigator.clipboard.writeText(promo.coupon_code);
            setCopied(true);
            toast.success(`Code ${promo.coupon_code} copied`);
            setTimeout(() => setCopied(false), 1800);
        } catch {
            toast(`Use code ${promo.coupon_code} at checkout`);
        }
    }

    const ctaClass =
        "inline-flex h-9 items-center gap-1.5 rounded-lg px-3.5 font-['Space_Grotesk'] text-[11px] font-bold uppercase tracking-wider transition active:scale-[0.98]";
    const ctaStyle = { background: theme.accent, color: theme.ctaText };

    return (
        <article
            className="relative flex h-full min-h-[176px] w-full overflow-hidden rounded-2xl border shadow-md shadow-slate-900/10"
            style={{
                borderColor: theme.ring,
                background: `linear-gradient(135deg, ${theme.from} 0%, ${theme.to} 100%)`,
            }}
        >
            {promo.image && (
                <>
                    <img
                        src={promo.image}
                        alt=""
                        className="absolute inset-0 h-full w-full object-cover"
                        loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/15" />
                </>
            )}

            {/* Soft glow in the corner for image-less banners */}
            {!promo.image && (
                <div
                    className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full blur-3xl"
                    style={{ background: theme.accent, opacity: 0.18 }}
                />
            )}

            <div className="relative flex w-full flex-col gap-1.5 p-4">
                <div className="flex items-center gap-2">
                    <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-['Space_Grotesk'] text-[9.5px] font-bold uppercase tracking-[0.15em]"
                        style={{ background: `${theme.accent}22`, color: theme.accent }}
                    >
                        <Icon size={11} strokeWidth={2.4} />
                        {promo.badge || meta.label}
                    </span>
                    {ends && (
                        <span className="ml-auto inline-flex items-center gap-1 font-['Hanken_Grotesk'] text-[10.5px] text-white/60">
                            <Clock size={11} /> {ends}
                        </span>
                    )}
                </div>

                <h3 className="font-['Space_Grotesk'] text-[19px] font-bold leading-tight tracking-tight text-white">
                    {promo.title}
                </h3>
                {promo.description && (
                    <p className="line-clamp-2 font-['Hanken_Grotesk'] text-[12px] leading-relaxed text-white/70">
                        {promo.description}
                    </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
                    {promo.coupon_code && (
                        <button
                            type="button"
                            onClick={copyCode}
                            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed bg-black/25 px-3 font-mono text-[12px] font-bold tracking-wider transition active:scale-[0.98]"
                            style={{ borderColor: theme.accent, color: theme.accent }}
                            aria-label={`Copy coupon code ${promo.coupon_code}`}
                        >
                            {promo.coupon_code}
                            {copied ? <Check size={13} /> : <Copy size={13} className="opacity-70" />}
                        </button>
                    )}
                    {cta &&
                        (cta.internal ? (
                            <Link to={cta.to} className={ctaClass} style={ctaStyle}>
                                {promo.cta_label || "Learn more"} <ArrowRight size={13} strokeWidth={2.4} />
                            </Link>
                        ) : (
                            <a
                                href={cta.to}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={ctaClass}
                                style={ctaStyle}
                            >
                                {promo.cta_label || "Learn more"} <ArrowRight size={13} strokeWidth={2.4} />
                            </a>
                        ))}
                </div>
            </div>
        </article>
    );
}

/**
 * Home-screen banner carousel fed by Admin → Promotions.
 * Renders nothing when the venue has no live promotions.
 */
export default function PromoCarousel() {
    const [promos, setPromos] = useState([]);
    const [index, setIndex] = useState(0);
    const trackRef = useRef(null);
    const pausedRef = useRef(false);

    useEffect(() => {
        let cancelled = false;
        fetchPromotions()
            .then((res) => {
                if (!cancelled) setPromos(res.data?.promotions ?? []);
            })
            .catch(() => {
                /* banners are optional — stay hidden */
            });
        return () => {
            cancelled = true;
        };
    }, []);

    // Track which slide is centred as the user swipes.
    function onScroll() {
        const el = trackRef.current;
        if (!el) return;
        const i = Math.round(el.scrollLeft / el.clientWidth);
        if (i !== index) setIndex(i);
    }

    function goTo(i) {
        const el = trackRef.current;
        if (!el) return;
        setIndex(i);
        el.scrollTo({ left: i * el.clientWidth, behavior: "smooth" });
    }

    // Auto-advance; pauses while the user is touching / hovering.
    useEffect(() => {
        if (promos.length < 2) return;
        const id = setInterval(() => {
            if (pausedRef.current || document.hidden) return;
            const el = trackRef.current;
            if (!el) return;
            const current = Math.round(el.scrollLeft / el.clientWidth);
            goTo((current + 1) % promos.length);
        }, AUTO_ADVANCE_MS);
        return () => clearInterval(id);
    }, [promos.length]);

    if (promos.length === 0) return null;

    const pause = () => (pausedRef.current = true);
    const resume = () => (pausedRef.current = false);

    return (
        <section className="mb-6 px-5" aria-label="Offers and announcements">
            <div className="mb-3 flex items-center justify-between">
                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-slate-600">
                    Offers & Updates
                </span>
                {promos.length > 1 && (
                    <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                        {index + 1} / {promos.length}
                    </span>
                )}
            </div>

            <div
                ref={trackRef}
                onScroll={onScroll}
                onTouchStart={pause}
                onTouchEnd={resume}
                onMouseEnter={pause}
                onMouseLeave={resume}
                className="flex snap-x snap-mandatory gap-0 overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            >
                {promos.map((p) => (
                    <div key={p._id} className="w-full shrink-0 snap-start snap-always px-0.5">
                        <PromoSlide promo={p} />
                    </div>
                ))}
            </div>

            {promos.length > 1 && (
                <div className="mt-3 flex justify-center gap-1.5">
                    {promos.map((p, i) => (
                        <button
                            key={p._id}
                            type="button"
                            aria-label={`Show promotion ${i + 1}`}
                            onClick={() => goTo(i)}
                            className={`h-1.5 rounded-full transition-all ${
                                i === index ? "w-5 bg-emerald-600" : "w-1.5 bg-slate-300"
                            }`}
                        />
                    ))}
                </div>
            )}
        </section>
    );
}
