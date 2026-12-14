import SportIcon from '../shared/SportIcon';

export default function SportSelection({ sports, handleSportChange, selectedSport }) {
    // const [selectedSport, setSelectedSport] = useState('cricket');

    

    return (
        <div className="p-4 ">
            <div className="flex items-center justify-between mb-2">
                <span className="font-headline-sm text-xs uppercase tracking-wider font-semibold text-on-surface-variant">
                    1. Choose Sport
                </span>

                <span className="text-[11px] text-primary font-medium flex items-center gap-1">
                    <span className="material-symbols-outlined text-[14px]">
                        sports
                    </span>
                    Gear Included
                </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
                {sports.map((sport) => {
                    const isSelected = selectedSport === sport._id;

                    return (
                        <button
                            key={sport._id}
                            id={`sport-${sport._id}`}
                            type="button"
                            onClick={() => handleSportChange(sport._id)}
                            aria-pressed={isSelected}
                            className={`sport-btn group relative p-3 rounded-xl text-left transition-all ${isSelected
                                    ? 'bg-emerald-50 border-2 border-emerald-600 text-slate-900 shadow-sm'
                                    : 'bg-white border border-slate-200 text-slate-700 shadow-xs hover:border-slate-300'
                                }`}
                        >
                            <div className="flex items-center justify-between mb-1.5">
                                <div
                                    className={`w-8 h-8 rounded-lg flex items-center justify-center ${isSelected
                                            ? 'bg-emerald-600/15 text-emerald-700'
                                            : 'bg-slate-100 text-slate-500 group-hover:text-slate-900'
                                        }`}
                                >
                                    <SportIcon icon={sport.icon} className="text-[20px]" />
                                </div>

                                <div
                                    className={`selected-badge w-5 h-5 rounded-full bg-emerald-600 items-center justify-center text-white check-pop ${isSelected ? 'flex' : 'hidden'
                                        }`}
                                >
                                    <span className="material-symbols-outlined text-[14px] font-bold">
                                        check
                                    </span>
                                </div>
                            </div>

                            <p className="font-headline-sm text-sm font-bold text-slate-900 tracking-wide">
                                {sport.name}
                            </p>

                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                                {sport.description}
                            </p>
                        </button>
                    );
                })}
            </div>
        </div>

    );
}