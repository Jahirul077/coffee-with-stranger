"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import type { GeoPoint, Locale, PublicCafe, UserProfile } from "@/types/coffee";
import { getText } from "@/lib/i18n";
import { localizedArea, localizedName } from "@/lib/localize";

interface LeafletMapInnerProps {
  locale: Locale;
  myLocation: GeoPoint;
  myPhotoUrl?: string;
  radiusKm: number;
  matchedPeer: UserProfile | null;
  cafes: PublicCafe[];
  selectedCafeId?: string;
  onSelectCafe?: (cafeId: string) => void;
}

function escapeAttr(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function makeAvatarMarkerIcon(
  photoUrl: string,
  borderColor: string,
  label: string,
  pulse?: boolean
) {
  const safeUrl = escapeAttr(photoUrl);
  const safeLabel = escapeAttr(label);
  return L.divIcon({
    className: "coffee-pin-wrapper",
    iconSize: [56, 68],
    iconAnchor: [28, 44],
    popupAnchor: [0, -40],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;position:relative;">
        ${pulse ? `<span style="position:absolute;top:-4px;width:54px;height:54px;border-radius:9999px;background:${borderColor};opacity:0.26;animation:radar-ping 2.2s ease-out infinite;"></span>` : ""}
        <div style="position:relative;width:46px;height:46px;border-radius:9999px;border:3px solid ${borderColor};overflow:hidden;background:#0d1117;box-shadow:0 6px 18px rgba(0,0,0,0.34);">
          <img src="${safeUrl}" alt="${safeLabel}" style="width:100%;height:100%;object-fit:cover;" />
        </div>
        <span style="margin-top:3px;background:#0d1117;color:#ffffff;font-size:10px;font-weight:700;padding:1.5px 8px;border-radius:9999px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.32);">${safeLabel}</span>
      </div>
    `,
  });
}

function makeCafeMarkerIcon(selected: boolean) {
  return L.divIcon({
    className: "coffee-pin-wrapper",
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="width:32px;height:32px;border-radius:9999px;display:flex;align-items:center;justify-content:center;background:${selected ? "#0f9f6e" : "#e0522b"};border:2.5px solid #ffffff;color:#ffffff;font-size:14px;box-shadow:0 4px 12px rgba(0,0,0,0.32);">
        ☕
      </div>
    `,
  });
}

export function LeafletMapInner({
  locale,
  myLocation,
  myPhotoUrl,
  radiusKm,
  matchedPeer,
  cafes,
  selectedCafeId,
  onSelectCafe,
}: LeafletMapInnerProps) {
  const t = getText(locale);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const fittedKeyRef = useRef<string>("");

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [myLocation.lat, myLocation.lng],
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: "&copy; OpenStreetMap",
    }).addTo(map);

    L.control.zoom({ position: "bottomright" }).addTo(map);

    layerGroupRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const timer = setTimeout(() => map.invalidateSize(), 200);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const myLatLng: L.LatLngExpression = [myLocation.lat, myLocation.lng];

    if (!matchedPeer) {
      L.circle(myLatLng, {
        radius: radiusKm * 1000,
        color: "#e0522b",
        weight: 2,
        dashArray: "6, 6",
        fillColor: "#e0522b",
        fillOpacity: 0.08,
      }).addTo(group);

      L.circleMarker(myLatLng, {
        radius: 10,
        color: "#ffffff",
        weight: 3,
        fillColor: "#0f9f6e",
        fillOpacity: 1,
      })
        .bindPopup(
          `<strong>${escapeAttr(t.map.you)}</strong><br/>${escapeAttr(t.map.approximateZone)}`
        )
        .addTo(group);

      cafes.forEach((cafe) => {
        const marker = L.marker([cafe.location.lat, cafe.location.lng], {
          icon: makeCafeMarkerIcon(false),
        });
        marker.bindPopup(
          `<div style="font-size:12px;"><strong>${escapeAttr(cafe.name)}</strong><br/><span>${escapeAttr(cafe.area)} • ★ ${cafe.rating}</span></div>`
        );
        marker.addTo(group);
      });

      const key = `privacy_${radiusKm}`;
      if (fittedKeyRef.current !== key) {
        fittedKeyRef.current = key;
        const circle = L.circle(myLatLng, { radius: radiusKm * 1000 });
        map.fitBounds(circle.getBounds(), { padding: [30, 30], maxZoom: 15 });
      }
      return;
    }

    const peerLatLng: L.LatLngExpression = [
      matchedPeer.location.lat,
      matchedPeer.location.lng,
    ];
    const selectedCafe = cafes.find((c) => c.id === selectedCafeId);

    if (selectedCafe) {
      const cafeLatLng: L.LatLngExpression = [
        selectedCafe.location.lat,
        selectedCafe.location.lng,
      ];
      L.polyline([myLatLng, cafeLatLng], {
        color: "#0f9f6e",
        weight: 3.5,
        dashArray: "7, 7",
        opacity: 0.9,
      }).addTo(group);
      L.polyline([peerLatLng, cafeLatLng], {
        color: "#e0522b",
        weight: 3.5,
        dashArray: "7, 7",
        opacity: 0.9,
      }).addTo(group);
    } else {
      L.polyline([myLatLng, peerLatLng], {
        color: "#e0522b",
        weight: 3.5,
        dashArray: "8, 8",
        opacity: 0.85,
      }).addTo(group);
    }

    cafes.forEach((cafe) => {
      const isSelected = cafe.id === selectedCafeId;
      const marker = L.marker([cafe.location.lat, cafe.location.lng], {
        icon: makeCafeMarkerIcon(isSelected),
      });
      marker.on("click", () => onSelectCafe?.(cafe.id));
      marker.bindPopup(
        `<div style="font-size:12px;"><strong>${escapeAttr(cafe.name)}</strong><br/>${escapeAttr(cafe.area)} • ★ ${cafe.rating}<br/><span style="color:#0f9f6e;">${escapeAttr(cafe.tag)}</span></div>`
      );
      marker.addTo(group);
    });

    L.marker(myLatLng, {
      icon: makeAvatarMarkerIcon(
        myPhotoUrl || "/images/coffee-table.jpg",
        "#0f9f6e",
        t.map.you,
        true
      ),
    })
      .bindPopup(`<strong>${escapeAttr(t.map.you)}</strong>`)
      .addTo(group);

    const peerDisplayName = localizedName(matchedPeer, locale);
    const peerArea = localizedArea(matchedPeer, locale);

    L.marker(peerLatLng, {
      icon: makeAvatarMarkerIcon(
        matchedPeer.photos[0]?.url || "/images/peer-rafi.jpg",
        "#e0522b",
        peerDisplayName.split(" ")[0],
        true
      ),
    })
      .bindPopup(
        `<strong>${escapeAttr(peerDisplayName)}</strong><br/>${escapeAttr(peerArea)}`
      )
      .addTo(group);

    const fitKey = `match_${matchedPeer.id}_${selectedCafeId || "direct"}`;
    if (fittedKeyRef.current !== fitKey) {
      fittedKeyRef.current = fitKey;
      const boundsPoints: L.LatLngExpression[] = [myLatLng, peerLatLng];
      if (selectedCafe) {
        boundsPoints.push([selectedCafe.location.lat, selectedCafe.location.lng]);
      }
      map.fitBounds(L.latLngBounds(boundsPoints), {
        padding: [65, 65],
        maxZoom: 16,
      });
    }
  }, [myLocation, myPhotoUrl, radiusKm, matchedPeer, cafes, selectedCafeId, t, locale, onSelectCafe]);

  return (
    <div
      ref={containerRef}
      className="h-full w-full"
      aria-label="Live location map"
    />
  );
}
