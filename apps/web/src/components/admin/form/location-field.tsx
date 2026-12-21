"use client";

import { useId, useRef, useState, type KeyboardEvent, type MouseEvent } from "react";
import { GHANA_PATH, GHANA_VIEWBOX, project } from "@/components/site/tour-map/ghana-geo";
import { FieldError, NumberInput, SelectInput } from "../fields";
import { Btn } from "../ui";
import { GHANA_TOWNS } from "./ghana-towns";

/** Inverse of the site map's Mercator projection, derived from `project` itself. */
const ORIGIN = project(0, 0);
const SCALE = (project(0, 1).x - ORIGIN.x) / (Math.PI / 180);

function unproject(x: number, y: number): { lat: number; lng: number } {
  const lng = ((x - ORIGIN.x) / SCALE) * (180 / Math.PI);
  const lat = (2 * Math.atan(Math.exp((ORIGIN.y - y) / SCALE)) - Math.PI / 2) * (180 / Math.PI);
  return { lat, lng };
}

const round = (n: number) => Math.round(n * 10000) / 10000;
const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

type Value = { lat: number | null; lng: number | null; town: string; region: string };

/**
 * Where a tour stop is: pick a town to drop the pin, click the map to move it,
 * nudge it with the arrow keys, or type exact coordinates.
 */
export function LocationField({
  label,
  help,
  value,
  onValue,
  errors,
  readOnly,
}: {
  label: string;
  help?: string;
  value: Value;
  onValue: (patch: Partial<Value>) => void;
  errors: { lat?: string; lng?: string };
  readOnly?: boolean;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const hintId = useId();
  const [town, setTown] = useState("");
  const hasPin = value.lat !== null && value.lng !== null;
  const pin = hasPin ? project(value.lat as number, value.lng as number) : null;

  const place = (lat: number, lng: number) => onValue({ lat: round(clamp(lat, 4, 12)), lng: round(clamp(lng, -4, 2)) });

  const onClick = (event: MouseEvent<SVGSVGElement>) => {
    if (readOnly || !svgRef.current) return;
    const matrix = svgRef.current.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
    const { lat, lng } = unproject(point.x, point.y);
    place(lat, lng);
  };

  const onKey = (event: KeyboardEvent<SVGSVGElement>) => {
    if (readOnly) return;
    const step = event.shiftKey ? 0.1 : 0.01;
    const lat = value.lat ?? 7.9;
    const lng = value.lng ?? -1.0;
    const moves: Record<string, [number, number]> = {
      ArrowUp: [step, 0],
      ArrowDown: [-step, 0],
      ArrowLeft: [0, -step],
      ArrowRight: [0, step],
    };
    const move = moves[event.key];
    if (!move) return;
    event.preventDefault();
    place(lat + move[0], lng + move[1]);
  };

  const useTown = () => {
    const found = GHANA_TOWNS.find((t) => t.name === town);
    if (!found) return;
    onValue({ lat: found.lat, lng: found.lng, town: value.town || found.name, region: value.region || found.region });
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="font-semibold">
        {label} <span className="font-normal text-muted">(required to publish)</span>
      </legend>
      {help ? <p className="-mt-1 text-step--1 text-muted">{help}</p> : null}
      <div className="grid gap-4 md:grid-cols-[minmax(0,15rem)_1fr]">
        <div className="relative mx-auto w-full max-w-[15rem]">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${GHANA_VIEWBOX.width} ${GHANA_VIEWBOX.height}`}
            role="application"
            aria-label="Map of Ghana. Click to place the school, or use the arrow keys to move the pin. Hold Shift to move further."
            aria-describedby={hintId}
            tabIndex={readOnly ? -1 : 0}
            onClick={onClick}
            onKeyDown={onKey}
            className="w-full cursor-crosshair rounded-panel border border-line bg-surface"
          >
            <path d={GHANA_PATH} fill="var(--color-mist)" stroke="var(--color-night)" strokeWidth="2" />
            {pin ? (
              <g transform={`translate(${pin.x} ${pin.y})`}>
                <circle r="22" fill="var(--color-sika)" stroke="var(--color-night)" strokeWidth="6" />
              </g>
            ) : null}
          </svg>
          <p id={hintId} className="mt-1 text-center text-step--1 text-muted" aria-live="polite">
            {hasPin ? `Pin at ${value.lat}, ${value.lng}` : "No pin yet"}
          </p>
        </div>
        <div className="flex flex-col gap-3">
          {readOnly ? null : (
            <div className="flex flex-wrap items-end gap-2">
              <SelectInput
                label="Find a town"
                help="Drops the pin on the town centre. Then click the map to move it to the school."
                className="min-w-[12rem] flex-1"
                value={town}
                onValue={setTown}
                options={GHANA_TOWNS.map((t) => ({ value: t.name, label: `${t.name}, ${t.region}` }))}
                emptyLabel="Choose a town"
              />
              <Btn onClick={useTown} disabled={!town}>
                Place pin
              </Btn>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3">
            <NumberInput
              label="Latitude"
              help="Between 4 and 12"
              value={value.lat}
              onNumber={(lat) => onValue({ lat })}
              readOnly={readOnly}
              error={errors.lat}
            />
            <NumberInput
              label="Longitude"
              help="Between -4 and 2"
              value={value.lng}
              onNumber={(lng) => onValue({ lng })}
              readOnly={readOnly}
              error={errors.lng}
            />
          </div>
          {errors.lat && errors.lat === errors.lng ? <FieldError message={errors.lat} /> : null}
        </div>
      </div>
    </fieldset>
  );
}
