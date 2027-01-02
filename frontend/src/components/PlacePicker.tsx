"use client";

import { Fragment, useEffect, useId, useRef, useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { busyPlaces, findPlace, placeLabel, searchPlaces, type CampusPlace } from "@/data/campusPlaces";

interface PlacePickerProps {
  selected: CampusPlace | null;
  onPick: (place: CampusPlace) => void;
  /** Put busy indoor places first, for meeting someone you don't know. */
  meeting?: boolean;
}

/** A button that opens a searchable list of campus buildings, by name or by York's code. */
export function PlacePicker({ selected, onPick, meeting = false }: PlacePickerProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const activeRef = useRef<HTMLLIElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const found = searchPlaces(query);
  const suggesting = meeting && !query.trim();
  const options = suggesting ? [...busyPlaces, ...found.filter((place) => !busyPlaces.includes(place))] : found;

  useEffect(() => {
    if (open) activeRef.current?.scrollIntoView({ block: "nearest" });
  }, [open, active]);

  // In a dialog on a phone the list can open below the edge
  useEffect(() => {
    if (open) panelRef.current?.scrollIntoView({ block: "nearest" });
  }, [open]);

  // The dialogs around this close on Escape too, and they listen on the document. Get there first, and close only the list
  useEffect(() => {
    if (!open) return;
    const onEscape = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      setOpen(false);
      setQuery("");
      setActive(0);
      buttonRef.current?.focus();
    };
    window.addEventListener("keydown", onEscape, true);
    return () => window.removeEventListener("keydown", onEscape, true);
  }, [open]);

  const close = () => {
    setOpen(false);
    setQuery("");
    setActive(0);
    buttonRef.current?.focus();
  };

  const pick = (place: CampusPlace) => {
    onPick(place);
    close();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(options.length - 1, i + step)));
    } else if (e.key === "Enter") {
      // Never send the form from the search box
      e.preventDefault();
      if (options[active]) pick(options[active]);
    }
  };

  return (
    <div>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        className="w-full justify-between bg-white border-gray-200 hover:bg-gray-100 hover:border-primary/50 font-normal"
      >
        <span className="flex items-center gap-2 min-w-0">
          <MapPin className="w-4 h-4 text-primary" />
          <span className="truncate text-gray-700">{selected ? placeLabel(selected) : "Choose a building"}</span>
        </span>
        <ChevronDown className={cn("w-4 h-4 text-gray-500 transition-transform", open && "rotate-180")} />
      </Button>

      {open && (
        <div
          ref={panelRef}
          className="mt-2 overflow-hidden rounded-xl border border-gray-200 bg-white"
          onKeyDown={handleKeyDown}
        >
          <div className="border-b border-gray-200 p-2">
            <Input
              autoFocus
              role="combobox"
              aria-expanded
              aria-controls={listId}
              aria-activedescendant={options[active] ? `${listId}-${active}` : undefined}
              aria-label="Search buildings"
              placeholder="Name or code, like VH"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setActive(0);
              }}
              className="border-gray-200 bg-white"
            />
          </div>
          <ul id={listId} role="listbox" aria-label="Buildings" className="max-h-56 overflow-y-auto">
            {options.map((place, i) => (
              <Fragment key={place.name}>
                {suggesting && (i === 0 || i === busyPlaces.length) && (
                  <li role="presentation" className="px-4 pb-1 pt-3 text-xs font-medium text-gray-500">
                    {i === 0 ? "Busy indoor places, good for meeting" : "All other places"}
                  </li>
                )}
                <li
                  id={`${listId}-${i}`}
                  ref={i === active ? activeRef : undefined}
                  role="option"
                  aria-selected={place === selected}
                  onClick={() => pick(place)}
                  onMouseMove={() => setActive(i)}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-center justify-between gap-3 px-4 py-2 text-sm text-gray-700",
                    i === active && "bg-gray-100",
                    place === selected && "font-medium text-primary"
                  )}
                >
                  <span>{place.name}</span>
                  {place.code && <span className="text-xs font-normal text-gray-500">{place.code}</span>}
                </li>
              </Fragment>
            ))}
            {options.length === 0 && (
              <li role="presentation" className="px-4 py-3 text-sm text-gray-500">
                No building with that name or code
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}

/** As long as the back end allows for a gig's details and a listing's meeting place. */
const MAX_LENGTH = 200;

interface PlaceFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  meeting?: boolean;
}

/** The building list with a text box under it, for a room number or a place that isn't in the list. */
export function PlaceField({ id, value, onChange, placeholder, meeting }: PlaceFieldProps) {
  const selected = findPlace(value);

  const handlePick = (place: CampusPlace) => {
    if (place === selected) return;
    // Keep details typed before the building. Details of another building, like its room number, go with it
    const details = selected ? "" : value.trim();
    onChange((details ? `${placeLabel(place)}, ${details}` : placeLabel(place)).slice(0, MAX_LENGTH));
  };

  return (
    <div className="space-y-2">
      <PlacePicker selected={selected} onPick={handlePick} meeting={meeting} />
      <Input
        id={id}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        maxLength={MAX_LENGTH}
        className="border-gray-200 bg-white"
      />
    </div>
  );
}
