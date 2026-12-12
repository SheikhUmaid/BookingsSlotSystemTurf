import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useSports } from "../../hooks/useSports";
import SportIcon from "../shared/SportIcon";
import { SnowCap } from "./WinterOverlay";

const SPORT_IMAGES = {
    sports_cricket:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuD-ixRWa64aBLRX50PA03BpkaBzX7KTtVzJuJY9LnI9RU7jUifnf_mlf_KsFfsGc5wztUPs62Qa6tsDhkbyui8OmEDJBbqn6Urh1Ueqf8iaiBmpPhNJojnLedewXEeObif0qgbBhHwlK6JOEsfonmTb-5FyqYF-6hYUH8dWA4w3YcpQdUsKtCmZ91OWorNb8g9LhPvtXYSR9z23xYBy5HPDOVWWw0hr2dP_79MWvpX0nm_EuRQTD_LZAA",
    sports_soccer:
        "https://lh3.googleusercontent.com/aida-public/AB6AXuD52RbJc0wj_ndHUQRnsOg1h2iqXjin-K_6WnFsVEXE_lHwgcFc-n-hmgZhJEeKqPKDGQVxd4Xh3YD7k0p6_Nt2RS6kAsShWMWSqD9wIuzUKZF6NybX-OdU5GNk_FCbyUpS2aRT0F3vlxMzyCKw_UFcRKkeGczgqQ_SKiFvSkbxCFCh_7tujCUIvCDfRrbWj9CRsIzl7gi-YO8aeX1PzrhjdgGcrEf0QeXCDTz8XZ-OHn1R2lNU-o3x-w",
};

const FALLBACK_SPORTS = [
    {
        _id: "cricket",
        name: "Box Cricket",
        description: "Floodlit cage with high-tension netting",
        icon: "sports_cricket",
    },
    {
        _id: "football",
        name: "5v5 Football",
        description: "All-weather 4G turf ready for kickoff",
        icon: "sports_soccer",
    },
];

function SportCard({ sport }) {
    const imgUrl = SPORT_IMAGES[sport.icon] || SPORT_IMAGES.sports_soccer;

    return (
        <Link
            to="/book"
            className="relative flex flex-col rounded-xl border border-sky-200/20 bg-surface-container transition hover:border-emerald-400/30"
        >
            <SnowCap variant="compact" />
            {/* Image zone */}
            <div className="relative h-24 w-full overflow-hidden rounded-t-xl">
                <img
                    src={imgUrl}
                    alt={sport.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-surface-container via-transparent to-transparent" />
            </div>

            {/* Card body */}
            <div className="flex flex-1 flex-col justify-between p-3">
                <div>
                    <div className="mb-1 flex items-center gap-1.5">
                        <SportIcon icon={sport.icon} className="text-[15px] text-emerald-400" />
                        <span className="truncate font-['Space_Grotesk'] text-[11px] font-bold uppercase tracking-wider text-white">
                            {sport.name}
                        </span>
                    </div>

                    {sport.description && (
                        <p className="mb-2.5 line-clamp-2 font-['Hanken_Grotesk'] text-[11px] leading-relaxed text-on-surface-variant">
                            {sport.description}
                        </p>
                    )}
                </div>

                <div className="flex items-center justify-between pt-1">
                    <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                        Book Slot
                    </span>
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-400/10 text-emerald-400">
                        <ArrowRight size={13} strokeWidth={2.2} />
                    </span>
                </div>
            </div>
        </Link>
    );
}

export default function CuratedArenas() {
    const { sports, loading } = useSports();
    const list = Array.isArray(sports) && sports.length > 0 ? sports : FALLBACK_SPORTS;

    return (
        <section className="px-5 mb-6">
            {/* Section header */}
            <div className="mb-3 flex items-center justify-between">
                <span className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-widest text-[#bccac0]">
                    Sports & Services
                </span>
                <Link
                    to="/book"
                    className="font-['Space_Grotesk'] text-[11px] font-semibold uppercase tracking-wider text-emerald-400 hover:underline"
                >
                    Book Now
                </Link>
            </div>

            {loading ? (
                <div className="grid grid-cols-2 gap-3">
                    {[0, 1].map((i) => (
                        <div
                            key={i}
                            className="h-44 animate-pulse rounded-xl border border-white/[0.06] bg-surface-container"
                        />
                    ))}
                </div>
            ) : (
                <div className="grid grid-cols-2 gap-3">
                    {list.map((sport) => (
                        <SportCard key={sport._id} sport={sport} />
                    ))}
                </div>
            )}
        </section>
    );
}

