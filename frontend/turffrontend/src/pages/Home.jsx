import { useEffect, useState } from "react";
import HomeHeader from "../components/home/HomeHeader";
import MemberGreeting from "../components/home/MemberGreeting";
import ActiveSessionBanner from "../components/home/ActiveSessionBanner";
import HeroBooking from "../components/home/HeroBooking";
import CuratedArenas from "../components/home/CuratedArenas";
import PromoCarousel from "../components/home/PromoCarousel";
import LivePitchRadar from "../components/home/LivePitchRadar";
import LastPlayedBar from "../components/home/LastPlayedBar";
import VenueInfo from "../components/home/VenueInfo";
import { SnowfallOverlay, WinterBanner } from "../components/home/WinterOverlay";
import BuiltByZinth from "../components/shared/BuiltByZinth";
import { getBooking, getUser } from "../services/api.service";
import { useAuth } from "../services/auth.service";

function pickUserSessions(bookings) {
    if (!Array.isArray(bookings) || bookings.length === 0) {
        return { upcoming: null, lastPlayed: null };
    }

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const todayMs = startOfToday.getTime();

    const active = bookings.filter(
        (b) => b?.status && b.status.toLowerCase() !== "cancelled"
    );

    const upcomingList = active
        .filter((b) => new Date(b.date).getTime() >= todayMs)
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

    const pastList = active
        .filter((b) => new Date(b.date).getTime() < todayMs)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

    return {
        upcoming: upcomingList[0] ?? null,
        lastPlayed: pastList[0] ?? null,
    };
}

function HomePage() {
    const { isAuthenticated } = useAuth();
    return <HomeContent key={String(isAuthenticated)} isAuthenticated={isAuthenticated} />;
}

function HomeContent({ isAuthenticated }) {
    const [userName, setUserName] = useState("");
    const [upcomingBooking, setUpcomingBooking] = useState(null);
    const [lastBooking, setLastBooking] = useState(null);

    useEffect(() => {
        if (!isAuthenticated) return;

        let cancelled = false;

        Promise.allSettled([getUser(), getBooking()]).then(([userRes, bookingsRes]) => {
            if (cancelled) return;
            if (userRes.status === "fulfilled") {
                setUserName(userRes.value?.data?.name || "");
            }
            if (bookingsRes.status === "fulfilled") {
                const { upcoming, lastPlayed } = pickUserSessions(bookingsRes.value?.data);
                setUpcomingBooking(upcoming);
                setLastBooking(lastPlayed);
            }
        });

        return () => {
            cancelled = true;
        };
    }, [isAuthenticated]);

    return (
        <div className="relative w-full min-h-screen bg-[#0b0d0e]">
            <SnowfallOverlay />
            <HomeHeader />
            <MemberGreeting name={userName} />
            <WinterBanner />
            <ActiveSessionBanner booking={upcomingBooking} />
            <HeroBooking />
            <PromoCarousel />
            <CuratedArenas />
            <LivePitchRadar />
            <LastPlayedBar booking={lastBooking} />
            <VenueInfo />
            <div className="px-4 pt-6 pb-2">
                <BuiltByZinth />
            </div>
        </div>
    );
}

export default HomePage;