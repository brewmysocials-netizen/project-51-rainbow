'use client';

import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Store } from '@/data/stores';
import { createPinIcon } from '@/app/components/storelocator/pinIcon';
import { cancelPendingView, showAllOutlets, showOutlet } from './homeMapView';
import styles from './SuratMapSection.module.css';

export interface MapSelection {
  id: string | null;
  request: number;
}

interface HomeMapInnerProps {
  stores: Store[];
  selection: MapSelection;
  onSelectOutlet: (id: string | null) => void;
}

export default function HomeMapInner({
  stores,
  selection,
  onSelectOutlet,
}: HomeMapInnerProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<string, L.Marker>>(new Map());
  const firstRunRef = useRef(true);

  const indiaBounds = useMemo(
    () =>
      L.latLngBounds(
        stores
          .filter((s) => s.country.toLowerCase() === 'india')
          .map((s) => [s.lat, s.lng] as [number, number])
      ),
    [stores]
  );

  // 1. Initialize Map with Google Maps roadmap tiles
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    // Default center: Surat central region
    const defaultCenter: [number, number] = [21.1702, 72.8311];
    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 12,
      zoomControl: true,
      scrollWheelZoom: false, // Prevent page scroll trapping
    });

    // Google Maps tile layer
    L.tileLayer('https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      subdomains: ['0', '1', '2', '3'],
      maxZoom: 20,
      attribution:
        '&copy; <a href="https://maps.google.com" target="_blank" rel="noopener noreferrer">Google Maps</a>',
    }).addTo(map);

    mapInstanceRef.current = map;
    firstRunRef.current = true;

    return () => {
      cancelPendingView();
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []); // Run once on mount

  // 2. Render Store Pins
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const currentMarkers = markersRef.current;
    currentMarkers.forEach((marker) => marker.remove());
    currentMarkers.clear();

    stores.forEach((store) => {
      const icon = createPinIcon(L, false);

      const popupHtml = `
        <div class="${styles.mapPopup}">
          <div class="${styles.mapPopupHeader}">
            <span class="${styles.popupBadge}">51 Rainbow</span>
            <span class="${styles.popupArea}">${store.area}</span>
          </div>
          <h4 class="${styles.popupTitle}">${store.name}</h4>
          <p class="${styles.popupAddress}">${store.address}</p>
          <div class="${styles.popupActions}">
            <a href="${store.googleMapsQueryUrl}" target="_blank" rel="noopener noreferrer" class="${styles.popupDirectionsBtn}">
              Directions on Google Maps ↗
            </a>
          </div>
        </div>
      `;

      const marker = L.marker([store.lat, store.lng], { icon })
        .addTo(map)
        .bindPopup(popupHtml, {
          closeButton: true,
          autoPan: false,
          offset: [0, 0],
          className: styles.homeCustomPopup,
        });

      marker.on('click', () => {
        onSelectOutlet(store.id);
      });

      currentMarkers.set(store.id, marker);
    });
  }, [stores, onSelectOutlet]);

  // 3. Single place that moves the map on initial load or tab/pin click
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const animate = !firstRunRef.current;
    firstRunRef.current = false;

    stores.forEach((store) => {
      const marker = markersRef.current.get(store.id);
      if (!marker) return;
      const isSelected = selection.id === store.id;
      marker.setIcon(createPinIcon(L, isSelected));
      marker.setZIndexOffset(isSelected ? 1000 : 0);
    });

    const marker = selection.id ? markersRef.current.get(selection.id) : undefined;
    if (marker) {
      showOutlet(map, marker, animate);
    } else if (indiaBounds.isValid()) {
      showAllOutlets(map, indiaBounds, animate);
    }
  }, [selection, stores, indiaBounds]);

  useEffect(() => cancelPendingView, []);

  return (
    <div className={styles.mapCanvasWrapper}>
      <div ref={mapContainerRef} className={styles.mapCanvas} id="home-store-map" />
    </div>
  );
}
