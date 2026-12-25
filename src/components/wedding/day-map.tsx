"use client";

import { useEffect, useRef, useState } from "react";
import type { AddressSuggestion } from "@/lib/domain/address";
import { badgeSize, clusterMoments, momentsInView, separateLabels } from "@/lib/domain/map-labels";
import { appleDirectionsTo, appleDirectionsUrl, googleDirectionsTo, googleDirectionsUrl, itineraryQuery } from "@/lib/domain/maps";
import "maplibre-gl/dist/maplibre-gl.css";

export type MapPlace = {
  label: string;
  address: string;
  latitude?: number | null;
  longitude?: number | null;
};

type Point = { label: string; longitude: number; latitude: number };
type Leg = { from: string; to: string; minutes: number };

async function geocodeAddress(address: string): Promise<AddressSuggestion | null> {
  try {
    const response = await fetch(`/api/address?q=${encodeURIComponent(address)}`, { signal: AbortSignal.timeout(9000) });
    if (!response.ok) return null;
    const body = (await response.json()) as { suggestions?: AddressSuggestion[] };
    return body.suggestions?.[0] ?? null;
  } catch {
    return null;
  }
}

const TILES =
  "https://data.geopf.fr/wmts?SERVICE=WMTS&REQUEST=GetTile&VERSION=1.0.0&LAYER=GEOGRAPHICALGRIDSYSTEMS.PLANIGNV2&STYLE=normal&TILEMATRIXSET=PM&FORMAT=image/png&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}";

export function DayMap({ places, fill = false }: { places: MapPlace[]; fill?: boolean }) {
  const node = useRef<HTMLDivElement>(null);
  const [points, setPoints] = useState<Point[]>([]);
  const [legs, setLegs] = useState<Leg[]>([]);
  const [ready, setReady] = useState(false);
  const [moments, setMoments] = useState<string[] | null>(null);
  const key = places.map((place) => `${place.label}|${place.address}|${place.latitude ?? ""}|${place.longitude ?? ""}`).join("\n");
  const placesRef = useRef(places);
  placesRef.current = places;

  useEffect(() => {
    let cancel = false;
    const timer = window.setTimeout(() => {
      if (cancel) return;
      setReady(true);
    }, 7000);
    void (async () => {
      const resolved: Point[] = [];
      for (const place of placesRef.current) {
        const address = place.address.trim();
        const latitude = place.latitude;
        const longitude = place.longitude;
        const placed =
          typeof latitude === "number" &&
          typeof longitude === "number" &&
          Number.isFinite(latitude) &&
          Number.isFinite(longitude) &&
          !(Math.abs(latitude) < 0.000001 && Math.abs(longitude) < 0.000001);
        if (placed) {
          resolved.push({ label: place.label, longitude, latitude });
          continue;
        }
        if (address.length < 3) continue;
        const first = await geocodeAddress(address);
        if (!first) continue;
        resolved.push({ label: place.label, longitude: first.longitude, latitude: first.latitude });
      }
      const nextLegs: Leg[] = [];
      for (let index = 1; index < resolved.length; index += 1) {
        const from = resolved[index - 1];
        const to = resolved[index];
        if (!from || !to) continue;
        const response = await fetch(`/api/itineraire?start=${from.longitude},${from.latitude}&end=${to.longitude},${to.latitude}`, {
          signal: AbortSignal.timeout(4000),
        });
        if (!response.ok) continue;
        const body = (await response.json()) as { minutes?: number | null };
        if (typeof body.minutes === "number") nextLegs.push({ from: from.label, to: to.label, minutes: body.minutes });
      }
      if (cancel) return;
      setPoints(resolved);
      setLegs(nextLegs);
      setReady(true);
    })().catch(() => {
      if (cancel) return;
      setPoints([]);
      setLegs([]);
      setReady(true);
    });
    return () => {
      cancel = true;
      window.clearTimeout(timer);
    };
  }, [key]);

  useEffect(() => {
    if (!node.current || points.length === 0) return;
    let map: { remove: () => void } | null = null;
    let cancel = false;
    let frame = 0;
    void import("maplibre-gl").then((maplibre) => {
      if (cancel || !node.current) return;
      node.current.style.position = "relative";
      node.current.style.width = "100%";
      node.current.style.height = `${node.current.parentElement?.clientHeight || node.current.clientHeight || 420}px`;
      maplibre.setWorkerUrl(`${window.location.origin}/maplibre-gl-worker.mjs`);
      const created = new maplibre.Map({
        container: node.current,
        style: {
          version: 8,
          sources: {
            ign: { type: "raster", tiles: [TILES], tileSize: 256, attribution: "© IGN" },
          },
          layers: [{ id: "ign", type: "raster", source: "ign" }],
        },
        center: [points[0]!.longitude, points[0]!.latitude],
        zoom: 13,
      });
      const bounds = new maplibre.LngLatBounds();
      for (const point of points) bounds.extend([point.longitude, point.latitude]);
      const markers: { remove: () => void; getElement: () => HTMLElement; getOffset: () => { x: number; y: number } | [number, number]; setOffset: (offset: [number, number]) => void }[] = [];
      const spread = () => {
        for (const marker of markers) marker.remove();
        markers.length = 0;
        const canvas = created.getContainer();
        const width = canvas.clientWidth;
        const height = canvas.clientHeight;
        if (width < 32 || height < 32) return;
        const attribution = canvas.querySelector(".maplibregl-ctrl-bottom-right") ?? canvas.querySelector(".maplibregl-ctrl-attrib");
        const attributionHeight = attribution?.getBoundingClientRect().height ?? 24;
        const bottomInset = Math.ceil(attributionHeight + 16);
        const labelFrame = { width, height, bottomInset, edge: 8 };
        const groups = clusterMoments(
          momentsInView(
            points.map((point) => {
              const projected = created.project([point.longitude, point.latitude]);
              return { x: projected.x, y: projected.y, label: point.label };
            }),
            { width, height },
          ),
        );
        const boxes = groups.map((group) => {
          const text = group.labels.length > 1 ? `${group.labels.length} moments` : (group.labels[0] ?? "");
          const size = badgeSize(text, labelFrame);
          return { x: group.x, y: group.y, w: size.w, h: size.h };
        });
        const offsets = separateLabels(boxes, labelFrame, 8);
        groups.forEach((group, index) => {
          const text = group.labels.length > 1 ? `${group.labels.length} moments` : (group.labels[0] ?? "");
          const size = boxes[index];
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = text;
          button.className = "rounded-full bg-ink px-2 py-1 text-center text-xs font-medium leading-4 text-ivory shadow";
          button.style.width = `${size?.w ?? 72}px`;
          button.style.whiteSpace = "normal";
          if (group.labels.length > 1) {
            button.setAttribute("aria-expanded", "false");
            button.setAttribute("aria-label", `${text}. ${group.labels.join(", ")}`);
            button.addEventListener("click", (event) => {
              event.preventDefault();
              event.stopPropagation();
              setMoments(group.labels);
            });
          }
          const lngLat = created.unproject([group.x, group.y]);
          const offset = offsets[index] ?? { x: 0, y: 0 };
          const marker = new maplibre.Marker({ element: button, anchor: "center" }).setLngLat(lngLat).setOffset([offset.x, offset.y]).addTo(created);
          markers.push(marker);
        });
        const container = canvas.getBoundingClientRect();
        const measured = markers.map((marker) => {
          const rect = marker.getElement().getBoundingClientRect();
          return {
            x: rect.left - container.left + rect.width / 2,
            y: rect.top - container.top + rect.height / 2,
            w: rect.width,
            h: rect.height,
          };
        });
        const fitted = separateLabels(measured, { width: container.width, height: container.height, bottomInset, edge: 8 }, 8);
        markers.forEach((marker, index) => {
          const extra = fitted[index];
          if (!extra || (extra.x === 0 && extra.y === 0)) return;
          const current = marker.getOffset();
          const x = Array.isArray(current) ? current[0] : current.x;
          const y = Array.isArray(current) ? current[1] : current.y;
          marker.setOffset([x + extra.x, y + extra.y]);
        });
      };
      const schedule = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(spread);
      };
      if (fill) {
        const pinFor = (point: Point) => {
          const pin = document.createElement("div");
          pin.setAttribute("aria-label", point.label);
          pin.title = point.label;
          pin.style.width = "22px";
          pin.style.height = "22px";
          const shape = document.createElement("div");
          shape.style.width = "22px";
          shape.style.height = "22px";
          shape.style.borderRadius = "50% 50% 50% 0";
          shape.style.transform = "rotate(-45deg)";
          shape.style.background = "#1c1b19";
          shape.style.border = "2px solid #f7f3ec";
          shape.style.boxShadow = "0 8px 16px rgba(28, 27, 25, 0.18)";
          pin.appendChild(shape);
          new maplibre.Marker({ element: pin, anchor: "center" }).setLngLat([point.longitude, point.latitude]).addTo(created);
        };
        for (const point of points) pinFor(point);
        const placePins = () => {
          if (cancel || !node.current) return;
          created.resize();
          const height = node.current.clientHeight || 480;
          const padding = { top: 88, bottom: Math.round(height * 0.5), left: 36, right: 36 };
          if (points.length === 1 && points[0]) {
            created.easeTo({ center: [points[0].longitude, points[0].latitude], zoom: 16, padding, duration: 0 });
            return;
          }
          created.fitBounds(bounds, { padding, maxZoom: 15 });
        };
        if (node.current) node.current.dataset.pins = String(points.length);
        created.once("load", placePins);
      } else if (points.length > 1) {
        created.fitBounds(bounds, { padding: { top: 48, bottom: 72, left: 28, right: 28 }, maxZoom: 15 });
      }
      if (!fill) {
        created.on("move", schedule);
        created.once("idle", spread);
      }
      map = created;
    });
    return () => {
      cancel = true;
      cancelAnimationFrame(frame);
      map?.remove();
    };
  }, [fill, points]);

  const named = places.filter((place) => place.address.trim().length >= 3 || typeof place.latitude === "number");
  if (fill && (points.length === 0 || !ready)) {
    return (
      <div className="flex h-full flex-col bg-mist px-5 pt-16 text-ink" data-places={places.length}>
        <p className="text-sm text-muted">{ready ? "La carte n'a pas pu être chargée." : "Recherche du lieu…"}</p>
        <ul className="mt-4 grid gap-3">
          {named.map((place) => (
            <li key={`${place.label}-${place.address}`}>
              <p className="font-medium text-ink">{place.label}</p>
              <p className="text-sm text-ink">{place.address}</p>
              <a className="mt-1 inline-flex min-h-11 items-center text-ink underline" href={appleDirectionsTo(itineraryQuery({ step: place.label, address: place.address }))} target="_blank" rel="noreferrer">
                Itinéraire
              </a>
            </li>
          ))}
        </ul>
        {named.length === 0 ? <p className="mt-4 text-sm text-muted">Ajoutez une adresse pour afficher la carte.</p> : null}
      </div>
    );
  }
  if (!fill && named.length === 0) {
    return <p className="px-5 pt-16 text-sm text-muted">Ajoutez une adresse pour afficher la carte et les temps de trajet.</p>;
  }
  if (fill) {
    return <div ref={node} className="h-full w-full bg-mist" data-places={places.length} />;
  }
  return (
    <div className="grid gap-3">
      <div ref={node} className="h-72 w-full overflow-hidden rounded-2xl bg-mist" />
      {moments && moments.length > 1 ? (
        <ul className="grid gap-1 rounded-2xl border border-line bg-paper px-4 py-3 text-sm" aria-label="Moments à ce repère">
          {moments.map((label) => (
            <li key={label}>{label}</li>
          ))}
        </ul>
      ) : null}
      {ready && points.length === 0 ? <p className="text-sm text-muted">Ces adresses n&apos;ont pas été trouvées.</p> : null}
      <ul className="grid gap-2">
        {places.filter((place) => place.address.trim().length > 2 || typeof place.latitude === "number").map((place, index, list) => {
          const point =
            typeof place.latitude === "number" && typeof place.longitude === "number"
              ? { latitude: place.latitude, longitude: place.longitude }
              : null;
          const previous = list[index - 1];
          const previousPoint =
            previous && typeof previous.latitude === "number" && typeof previous.longitude === "number"
              ? { latitude: previous.latitude, longitude: previous.longitude }
              : null;
          const google = previous
            ? googleDirectionsUrl(previousPoint ? `${previousPoint.latitude},${previousPoint.longitude}` : previous.address, point ? `${point.latitude},${point.longitude}` : place.address)
            : googleDirectionsTo(place.address, point);
          const plans = previous
            ? appleDirectionsUrl(previousPoint ? `${previousPoint.latitude},${previousPoint.longitude}` : previous.address, point ? `${point.latitude},${point.longitude}` : place.address)
            : appleDirectionsTo(place.address, point);
          return (
            <li key={`${place.label}-${place.address}`} className="flex min-w-0 flex-wrap items-center gap-2 text-sm">
              <span className="min-w-0 font-medium">{place.label}</span>
              <a className="inline-flex min-h-11 items-center rounded-full border border-line px-3" href={plans} target="_blank" rel="noreferrer">
                Itinéraire
              </a>
              <a className="inline-flex min-h-11 items-center text-muted underline" href={google} target="_blank" rel="noreferrer">
                Google Maps
              </a>
            </li>
          );
        })}
      </ul>
      {legs.length > 0 ? (
        <ul className="grid gap-1 text-sm text-muted">
          {legs.map((leg) => (
            <li key={`${leg.from}-${leg.to}`}>
              {leg.from} → {leg.to} · {leg.minutes} min en voiture
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
