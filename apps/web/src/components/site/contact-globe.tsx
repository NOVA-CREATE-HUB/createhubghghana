"use client";

import { geoGraticule10, geoOrthographic, geoPath, type GeoPermissibleObjects } from "d3-geo";
import { useEffect, useMemo, useState } from "react";
import { feature, mesh } from "topojson-client";
import type { FeatureCollection, Geometry } from "geojson";

type Topology = Parameters<typeof feature>[0];

/* Wireframe globe for the contact page. It turns once to bring Bibiani to the front, then
   stays still (under 3s, so no pause control is needed); reduced motion shows the end state.
   Country outlines: Natural Earth 1:110m via world-atlas, loaded after first paint. */

const SIZE = 440;
const BIBIANI: [number, number] = [-2.32, 6.46];
const END: [number, number, number] = [-BIBIANI[0], -BIBIANI[1] - 8, 0];
const START_LON = END[0] + 110;
const DURATION = 2600;
const GHANA_ID = "288";

type Land = { borders: GeoPermissibleObjects; ghana: GeoPermissibleObjects | null; land: GeoPermissibleObjects };

const ease = (t: number) => 1 - Math.pow(1 - t, 3);

export function ContactGlobe({ label }: { label: string }) {
  const [rot, setRot] = useState<[number, number, number]>([START_LON, END[1], 0]);
  const [geo, setGeo] = useState<Land | null>(null);

  useEffect(() => {
    let alive = true;
    import("world-atlas/countries-110m.json").then((m) => {
      if (!alive) return;
      const topo = m.default as unknown as Topology;
      const all = feature(topo, topo.objects.countries) as unknown as FeatureCollection<Geometry>;
      setGeo({
        land: all,
        borders: mesh(topo, topo.objects.countries as Parameters<typeof mesh>[1], (a, b) => a !== b),
        ghana: all.features.find((f) => String(f.id) === GHANA_ID) ?? null,
      });
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const id = requestAnimationFrame(() => setRot(END));
      return () => cancelAnimationFrame(id);
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / DURATION);
      setRot(t < 1 ? [START_LON + (END[0] - START_LON) * ease(t), END[1], 0] : END);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const { path, pin, graticule } = useMemo(() => {
    const projection = geoOrthographic()
      .scale(SIZE / 2 - 4)
      .translate([SIZE / 2, SIZE / 2])
      .rotate(rot)
      .clipAngle(90);
    const p = geoPath(projection);
    return { path: p, pin: projection(BIBIANI), graticule: p(geoGraticule10()) ?? "" };
  }, [rot]);

  const settled = rot[0] === END[0];

  return (
    <figure className="cg" aria-label={`Globe showing ${label}`}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-hidden="true">
        <circle cx={SIZE / 2} cy={SIZE / 2} r={SIZE / 2 - 4} className="cg-sphere" />
        <path d={graticule} className="cg-grat" />
        {geo ? (
          <>
            <path d={path(geo.land) ?? ""} className="cg-land" />
            <path d={path(geo.borders) ?? ""} className="cg-border" />
            {geo.ghana ? <path d={path(geo.ghana) ?? ""} className="cg-ghana" /> : null}
          </>
        ) : null}
        {pin ? (
          <g transform={`translate(${pin[0]} ${pin[1]})`} className={settled ? "cg-pin is-on" : "cg-pin"}>
            <circle r="14" className="cg-pulse" />
            <circle r="5" className="cg-dot" />
          </g>
        ) : null}
      </svg>
      <figcaption
        className={settled ? "cg-tag is-on" : "cg-tag"}
        style={pin ? { left: `${(pin[0] / SIZE) * 100}%`, top: `${(pin[1] / SIZE) * 100}%` } : undefined}>
        <span aria-hidden="true" />
        {label}
      </figcaption>
    </figure>
  );
}
