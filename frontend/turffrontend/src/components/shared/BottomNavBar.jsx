
import { NavLink } from "react-router-dom";
import { House, CircleDot, Tickets, UserRound } from "lucide-react";

const navItems = [
    { label: "Home", path: "/", icon: House },
    { label: "Book Turf", path: "/book", icon: CircleDot },
    { label: "Bookings", path: "/bookings", icon: Tickets },
    { label: "Profile", path: "/profile", icon: UserRound },
];

export default function BottomNavbar() {
    return (
        <nav
            aria-label="Bottom navigation"
            className="fixed bottom-0 left-1/2 z-50 w-full -translate-x-1/2 border-t border-slate-200 bg-white/95 py-2 backdrop-blur-md shadow-[0_-6px_24px_rgba(15,23,42,0.06)]"
        >
            <div className="flex items-center justify-between">
                {navItems.map(({ label, path, icon: Icon }) => (
                    <NavLink
                        key={path}
                        to={path}
                        end={path === "/"}
                        className={({ isActive }) =>
                            `flex min-w-[65px] flex-col items-center justify-center gap-1 rounded-xl px-2 py-1 transition-colors ${isActive
                                ? "text-emerald-600"
                                : "text-slate-500 hover:text-slate-900"
                            }`
                        }
                    >
                        {({ isActive }) => (
                            <>
                                <Icon
                                    size={19}
                                    strokeWidth={isActive ? 2.3 : 1.8}
                                />

                                <span
                                    className={`text-[10px] ${isActive ? "font-semibold" : "font-medium"
                                        }`}
                                >
                                    {label}
                                </span>
                            </>
                        )}
                    </NavLink>
                ))}
            </div>
        </nav>
    );
}
