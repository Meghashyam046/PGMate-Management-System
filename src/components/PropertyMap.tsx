import React, { useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useAdvancedMarkerRef,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Minus, Plus, Compass } from 'lucide-react';
import type { PropertyLocation } from '../types';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;

const LiveGoogleMapInner: React.FC<{ location: PropertyLocation }> = ({ location }) => {
  const [infoOpen, setInfoOpen] = useState(true);
  const [markerRef, marker] = useAdvancedMarkerRef();
  const center = { lat: location.lat, lng: location.lng };

  return (
    <div className="h-[420px] w-full overflow-hidden rounded-xl border border-slate-200">
      <GoogleMap
        mapId="DEMO_MAP_ID"
        defaultCenter={center}
        center={center}
        defaultZoom={15}
        gestureHandling="greedy"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      >
        <AdvancedMarker
          ref={markerRef}
          position={center}
          title={location.propertyName}
          onClick={() => setInfoOpen(true)}
        >
          <Pin background="#dc2626" borderColor="#991b1b" glyphColor="#ffffff" scale={1.2} />
        </AdvancedMarker>

        {infoOpen && marker && (
          <InfoWindow anchor={marker} maxWidth={260} onCloseClick={() => setInfoOpen(false)}>
            <div className="p-1 text-slate-900">
              <p className="text-sm font-bold">{location.propertyName}</p>
              <p className="mt-0.5 text-xs text-slate-600">{location.addressLine}</p>
              <p className="text-xs text-slate-500">{location.city}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </div>
  );
};

const SampleInteractiveMap: React.FC<{ location: PropertyLocation }> = ({ location }) => {
  const [zoom, setZoom] = useState(15);
  const [pinSelected, setPinSelected] = useState(true);

  const googleMapsExternalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${location.lat},${location.lng}`
  )}`;

  const scaleFactor = 1 + (zoom - 15) * 0.14;

  return (
    <div className="relative h-[420px] w-full overflow-hidden rounded-xl border border-slate-200 bg-[#e8edf5]">
      {/* Stylized Sample Street Map Canvas */}
      <svg
        viewBox="0 0 900 460"
        className="h-full w-full select-none transition-transform duration-200"
        style={{ transform: `scale(${scaleFactor})` }}
        aria-label="Sample Google Maps interactive property view"
      >
        {/* Park / Green Zones */}
        <rect x="0" y="0" width="900" height="460" fill="#eef2f6" />
        <rect x="40" y="45" width="180" height="120" rx="12" fill="#d1fae5" />
        <rect x="650" y="290" width="190" height="130" rx="14" fill="#d1fae5" />

        {/* Urban City Blocks */}
        <rect x="260" y="45" width="150" height="95" rx="8" fill="#e2e8f0" />
        <rect x="450" y="45" width="160" height="95" rx="8" fill="#e2e8f0" />
        <rect x="650" y="45" width="190" height="110" rx="8" fill="#e2e8f0" />
        <rect x="40" y="200" width="180" height="120" rx="8" fill="#e2e8f0" />
        <rect x="260" y="185" width="150" height="115" rx="8" fill="#dbeafe" />
        <rect x="450" y="185" width="160" height="115" rx="8" fill="#e2e8f0" />
        <rect x="260" y="340" width="350" height="90" rx="8" fill="#e2e8f0" />

        {/* Major & Secondary Roads */}
        <path d="M 0 165 L 900 165" stroke="#ffffff" strokeWidth="18" />
        <path d="M 0 165 L 900 165" stroke="#fcd34d" strokeWidth="3" strokeDasharray="10 8" />
        <path d="M 0 320 L 900 320" stroke="#ffffff" strokeWidth="14" />
        <path d="M 240 0 L 240 460" stroke="#ffffff" strokeWidth="16" />
        <path d="M 430 0 L 430 460" stroke="#ffffff" strokeWidth="12" />
        <path d="M 630 0 L 630 460" stroke="#ffffff" strokeWidth="16" />

        {/* Road Labels */}
        <text x="480" y="169" fill="#475569" fontSize="11" fontWeight="600">
          {location.addressLine}
        </text>
        <text x="642" y="120" fill="#64748b" fontSize="10" fontWeight="500">
          Main Avenue
        </text>
      </svg>

      {/* Top Left Mode Indicator */}
      <div className="absolute left-4 top-4 rounded-lg border border-slate-200 bg-white/95 px-3 py-2 shadow-sm">
        <p className="text-xs font-semibold text-slate-900">Sample Map View</p>
        <p className="font-mono text-[11px] text-slate-500 tabular-nums">
          {location.lat.toFixed(4)}, {location.lng.toFixed(4)}
        </p>
      </div>

      {/* Interactive Property Marker Pin */}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        {pinSelected && (
          <div className="mb-2 w-60 -translate-x-[38%] rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">{location.propertyName}</p>
              <button
                type="button"
                onClick={() => setPinSelected(false)}
                className="text-xs text-slate-400 hover:text-slate-700"
              >
                ×
              </button>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">{location.addressLine}</p>
            <p className="text-xs text-slate-500">{location.city}</p>
            <a
              href={googleMapsExternalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
            >
              <span>Open in Google Maps</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        )}

        <button
          type="button"
          onClick={() => setPinSelected((prev) => !prev)}
          className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white bg-red-600 text-white shadow-lg transition-transform hover:scale-110"
          aria-label="Toggle property info"
        >
          <MapPin className="h-5 w-5" />
        </button>
      </div>

      {/* Zoom Controls */}
      <div className="absolute bottom-4 right-4 flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm">
        <button
          type="button"
          onClick={() => setZoom((z) => Math.min(18, z + 1))}
          className="border-b border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
          aria-label="Zoom in"
        >
          <Plus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setZoom((z) => Math.max(13, z - 1))}
          className="p-2 text-slate-700 hover:bg-slate-50"
          aria-label="Zoom out"
        >
          <Minus className="h-4 w-4" />
        </button>
      </div>

      {/* Bottom Left External Directions Link */}
      <a
        href={googleMapsExternalUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="absolute bottom-4 left-4 inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
      >
        <Compass className="h-3.5 w-3.5" />
        <span>Open Directions in Google Maps</span>
      </a>
    </div>
  );
};

export const PropertyMap: React.FC<{ location: PropertyLocation }> = ({ location }) => {
  if (MAPS_API_KEY && MAPS_API_KEY.trim()) {
    return (
      <APIProvider apiKey={MAPS_API_KEY.trim()} libraries={['marker']}>
        <LiveGoogleMapInner location={location} />
      </APIProvider>
    );
  }

  return <SampleInteractiveMap location={location} />;
};
