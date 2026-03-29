import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";

const TIMEZONE_OPTIONS = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Phoenix",
  "America/Toronto",
  "America/Vancouver",
  "America/Mexico_City",
  "America/Bogota",
  "America/Lima",
  "America/Sao_Paulo",
  "America/Buenos_Aires",
  "Europe/Dublin",
  "Europe/London",
  "Europe/Lisbon",
  "Europe/Madrid",
  "Europe/Paris",
  "Europe/Amsterdam",
  "Europe/Brussels",
  "Europe/Berlin",
  "Europe/Zurich",
  "Europe/Rome",
  "Europe/Stockholm",
  "Europe/Warsaw",
  "Europe/Athens",
  "Europe/Helsinki",
  "Europe/Istanbul",
  "Europe/Moscow",
  "Africa/Cairo",
  "Africa/Johannesburg",
  "Africa/Nairobi",
  "Asia/Jerusalem",
  "Asia/Dubai",
  "Asia/Karachi",
  "Asia/Kolkata",
  "Asia/Dhaka",
  "Asia/Bangkok",
  "Asia/Jakarta",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Manila",
  "Asia/Hong_Kong",
  "Asia/Shanghai",
  "Asia/Taipei",
  "Asia/Seoul",
  "Asia/Tokyo",
  "Australia/Perth",
  "Australia/Brisbane",
  "Australia/Sydney",
  "Australia/Melbourne",
  "Pacific/Auckland",
  "Pacific/Fiji",
  "Pacific/Honolulu",
];

export default function TimezoneSelect({ value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const filteredTimezones = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) {
      return TIMEZONE_OPTIONS;
    }

    return TIMEZONE_OPTIONS.filter((timezone) =>
      timezone.toLowerCase().includes(query)
    );
  }, [search]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    function handleClickOutside(event) {
      if (!containerRef.current?.contains(event.target)) {
        setIsOpen(false);
        setSearch("");
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsOpen(false);
        setSearch("");
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 0);
    }
  }, [isOpen]);

  function handleSelect(timezone) {
    onChange(timezone);
    setIsOpen(false);
    setSearch("");
  }

  return (
    <div className="relative w-full max-w-md" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        className="flex h-12 w-full items-center justify-between rounded-2xl border border-slate-200 bg-white/85 px-4 text-left text-sm font-medium text-slate-700 shadow-sm transition-[transform,border-color,background-color] duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:bg-white focus:border-[rgba(49,88,255,0.4)] focus:outline-none focus:ring-2 focus:ring-[rgba(49,88,255,0.1)]"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
      >
        <span className="truncate">{value}</span>
        <ChevronDown
          className={[
            "h-4 w-4 shrink-0 text-slate-400 transition-transform",
            isOpen ? "rotate-180" : "",
          ].join(" ")}
        />
      </button>

      {isOpen ? (
        <div className="modal-transition app-panel-strong absolute left-0 right-0 top-full z-20 mt-2 rounded-[28px] p-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search timezone"
              className="app-input h-11 rounded-2xl bg-slate-50 pl-9 pr-3"
            />
          </div>

          <div className="mt-2 max-h-72 overflow-y-auto pr-1">
            {filteredTimezones.length > 0 ? (
              <ul className="space-y-1" role="listbox">
                {filteredTimezones.map((timezone) => {
                  const isSelected = timezone === value;

                  return (
                    <li key={timezone}>
                      <button
                        type="button"
                        onClick={() => handleSelect(timezone)}
                        className={[
                          "flex w-full items-center justify-between rounded-2xl px-3 py-2.5 text-left text-sm font-medium transition-[transform,background-color,color] duration-200",
                          isSelected
                            ? "bg-slate-950 text-white"
                            : "text-slate-700 hover:bg-slate-50",
                        ].join(" ")}
                        role="option"
                        aria-selected={isSelected}
                      >
                        <span className="truncate">{timezone}</span>
                        {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-3 py-4 text-sm text-slate-500">
                No timezones match your search.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
