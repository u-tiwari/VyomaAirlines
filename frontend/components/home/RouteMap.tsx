'use client';

import React, { useState, useEffect, useRef } from 'react';
import { ComposableMap, Geographies, Geography, Marker } from 'react-simple-maps';
import { useTheme } from '@/lib/contexts/ThemeContext';

const geoUrl = "https://unpkg.com/world-atlas@2.0.2/countries-110m.json";

interface Airport {
  id: string;
  name: string;
  coordinates: [number, number];
  isDomestic: boolean;
}

const airports: Airport[] = [
  { id: 'DEL', name: 'Delhi',     coordinates: [77.1025, 28.7041], isDomestic: true },
  { id: 'BOM', name: 'Mumbai',    coordinates: [72.8777, 19.0760], isDomestic: true },
  { id: 'BLR', name: 'Bangalore', coordinates: [77.5946, 12.9716], isDomestic: true },
  { id: 'MAA', name: 'Chennai',   coordinates: [80.2707, 13.0827], isDomestic: true },
  { id: 'CCU', name: 'Kolkata',   coordinates: [88.3639, 22.5726], isDomestic: true },
  { id: 'HYD', name: 'Hyderabad', coordinates: [78.4867, 17.3850], isDomestic: true },
  { id: 'AMD', name: 'Ahmedabad', coordinates: [72.5714, 23.0225], isDomestic: true },
  { id: 'COK', name: 'Kochi',     coordinates: [76.2711,  9.9312], isDomestic: true },
  { id: 'GOI', name: 'Goa',       coordinates: [73.8313, 15.3808], isDomestic: true },
  { id: 'JAI', name: 'Jaipur',    coordinates: [75.7873, 26.9124], isDomestic: true },
  { id: 'LKO', name: 'Lucknow',   coordinates: [80.9462, 26.8467], isDomestic: true },
  { id: 'DXB', name: 'Dubai',     coordinates: [55.2708, 25.2048], isDomestic: false },
  { id: 'SIN', name: 'Singapore', coordinates: [103.819,  1.3521], isDomestic: false },
  { id: 'LHR', name: 'London',    coordinates: [-0.1276, 51.5072], isDomestic: false },
  { id: 'DOH', name: 'Doha',      coordinates: [51.5310, 25.2854], isDomestic: false },
  { id: 'FRA', name: 'Frankfurt', coordinates: [8.6821,  50.1109], isDomestic: false },
];

const routes = [
  { from: 'DEL', to: 'BOM' }, { from: 'DEL', to: 'BLR' },
  { from: 'DEL', to: 'MAA' }, { from: 'DEL', to: 'CCU' },
  { from: 'DEL', to: 'LKO' }, { from: 'DEL', to: 'JAI' },
  { from: 'BOM', to: 'BLR' }, { from: 'BOM', to: 'GOI' },
  { from: 'BOM', to: 'AMD' }, { from: 'BOM', to: 'HYD' },
  { from: 'BLR', to: 'HYD' }, { from: 'BLR', to: 'MAA' },
  { from: 'BLR', to: 'COK' }, { from: 'DEL', to: 'AMD' },
  // International
  { from: 'MAA', to: 'SIN' }, { from: 'COK', to: 'DXB' },
  { from: 'DEL', to: 'DXB' }, { from: 'DEL', to: 'LHR' },
  { from: 'BOM', to: 'LHR' }, { from: 'DEL', to: 'FRA' },
  { from: 'BOM', to: 'DOH' }, { from: 'BLR', to: 'SIN' },
];

// Convert lat/lon to SVG x,y in the Mercator projection used by ComposableMap
// center=[78,22] scale=900, viewport 100x460 (will be scaled by SVG viewBox)
function projectPoint(lon: number, lat: number, svgW: number, svgH: number) {
  // Mercator: x = (lon - center_lon) * scale + svgW/2
  //           y = -(lat - center_lat) * scale * mercatorFactor + svgH/2
  const centerLon = 78, centerLat = 22, scale = 900;
  const rad = Math.PI / 180;
  const centerY = Math.log(Math.tan((45 + centerLat / 2) * rad));
  const ptY = Math.log(Math.tan((45 + lat / 2) * rad));
  const x = (lon - centerLon) * (scale / 180) * Math.PI + svgW / 2;
  const y = -(ptY - centerY) * (scale / 180) * Math.PI * (180 / Math.PI) * (Math.PI / 180) * (scale / 1) + svgH / 2;
  // Simpler direct approach — we'll use the same projection react-simple-maps uses
  return { x, y };
}

export default function RouteMap() {
  const { theme } = useTheme();
  const isLight = theme === 'light';
  const [hoveredAirport, setHoveredAirport] = useState<string | null>(null);
  const [activeRoute, setActiveRoute] = useState(0);
  const [mapProjection, setMapProjection] = useState<((c: [number,number]) => [number,number]) | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);

  // Rotate through highlighted routes
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveRoute(r => (r + 1) % routes.length);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  // Theme colors
  const mapBg         = isLight ? '#f3ede0'        : '#050911';
  const indiaBg       = isLight ? '#e0d6c2'        : '#0f1e32';
  const indiaStroke   = isLight ? 'rgba(150,100,40,0.3)' : 'rgba(100,150,255,0.35)';
  const otherBg       = isLight ? '#ebe4d4'        : '#080d18';
  const otherStroke   = isLight ? 'rgba(150,100,40,0.06)' : 'rgba(255,255,255,0.04)';
  const domColor      = isLight ? '#d97706'        : '#f97316';
  const intlColor     = isLight ? '#059669'        : '#34d399';
  const dotDom        = isLight ? '#d97706'        : '#fb923c';
  const dotIntl       = isLight ? '#059669'        : '#34d399';
  const labelColor    = isLight ? 'rgba(80,50,10,0.85)' : 'rgba(200,220,255,0.9)';

  // Shared map SVG dimensions (these must match ComposableMap's internal viewBox)
  const SVG_W = 800, SVG_H = 460;

  const getCoords = (id: string): [number, number] | null => {
    const a = airports.find(x => x.id === id);
    if (!a) return null;
    // react-simple-maps geoMercator with center=[78,22] scale=900 produces these offsets
    // We'll approximate via simple mercator
    const lon = a.coordinates[0], lat = a.coordinates[1];
    const rad = Math.PI / 180;
    const cLon = 78, cLat = 22, sc = 900;
    const toMercY = (la: number) => Math.log(Math.tan((45 + la / 2) * rad));
    const x = (lon - cLon) * sc * rad + SVG_W / 2;
    const y = -(toMercY(lat) - toMercY(cLat)) * sc + SVG_H / 2;
    return [x, y];
  };

  return (
    <div style={{
      width: '100%',
      background: mapBg,
      borderRadius: '20px',
      border: `1px solid ${isLight ? 'rgba(150,100,40,0.15)' : 'rgba(100,150,255,0.18)'}`,
      overflow: 'hidden',
      position: 'relative',
      boxShadow: isLight
        ? '0 12px 40px rgba(120,80,20,0.12)'
        : '0 20px 60px rgba(0,0,0,0.6)',
      transition: 'background 0.5s, border-color 0.5s',
    }}>
      {/* Header */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '14px 20px',
        borderBottom: `1px solid ${isLight ? 'rgba(150,100,40,0.1)' : 'rgba(100,150,255,0.12)'}`,
        background: isLight ? 'rgba(255,252,240,0.7)' : 'rgba(8,12,24,0.7)',
        backdropFilter: 'blur(10px)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{
            width: '7px', height: '7px', borderRadius: '50%',
            background: '#22c55e', display: 'inline-block',
            animation: 'mapPulse 2s ease-in-out infinite',
          }} />
          <span style={{
            fontSize: '11px', fontWeight: 700, letterSpacing: '0.12em',
            color: isLight ? '#7a5c3a' : 'rgba(180,210,255,0.85)',
            fontFamily: 'var(--font-dm-sans)',
            textTransform: 'uppercase',
          }}>
            Live Route Network
          </span>
        </div>
        <div style={{ display: 'flex', gap: '16px' }}>
          {[
            { color: domColor, label: 'Domestic' },
            { color: intlColor, label: 'International', dashed: true },
          ].map(({ color, label, dashed }) => (
            <div key={label} style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
              <svg width="18" height="6" viewBox="0 0 18 6">
                <line x1="0" y1="3" x2="18" y2="3"
                  stroke={color} strokeWidth="2"
                  strokeLinecap="round"
                  strokeDasharray={dashed ? '2 3' : '0'}
                />
              </svg>
              <span style={{ fontSize: '10px', color: isLight ? '#9a7a4a' : 'rgba(180,210,255,0.6)', fontFamily: 'var(--font-dm-sans)' }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* SVG overlay for route lines — sits on top of the map */}
      <div style={{ position: 'relative' }}>
        <ComposableMap
          projection="geoMercator"
          projectionConfig={{ scale: 900, center: [78, 22] }}
          style={{ width: '100%', height: '460px', display: 'block' }}
          width={SVG_W}
          height={SVG_H}
        >
          <defs>
            {/* Flow gradient for animated routes */}
            <linearGradient id="flowDom" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={domColor} stopOpacity="0"/>
              <stop offset="40%" stopColor={domColor} stopOpacity="0.9"/>
              <stop offset="100%" stopColor={domColor} stopOpacity="0.3"/>
            </linearGradient>
            <linearGradient id="flowIntl" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={intlColor} stopOpacity="0"/>
              <stop offset="40%" stopColor={intlColor} stopOpacity="0.9"/>
              <stop offset="100%" stopColor={intlColor} stopOpacity="0.3"/>
            </linearGradient>
          </defs>

          <Geographies geography={geoUrl}>
            {({ geographies }) =>
              geographies.map((geo) => {
                const isIndia = geo.id === '356';
                return (
                  <Geography
                    key={geo.rsmKey}
                    geography={geo}
                    fill={isIndia ? indiaBg : otherBg}
                    stroke={isIndia ? indiaStroke : otherStroke}
                    strokeWidth={isIndia ? 1 : 0.3}
                    style={{
                      default: { outline: 'none' },
                      hover: { fill: isIndia ? (isLight ? '#d4c9b0' : '#162a40') : otherBg, outline: 'none', transition: 'fill 0.3s' },
                      pressed: { outline: 'none' },
                    }}
                  />
                );
              })
            }
          </Geographies>

          {/* Draw ALL routes as always-visible soft lines + animated highlight */}
          {routes.map((route, i) => {
            const from = airports.find(a => a.id === route.from);
            const to = airports.find(a => a.id === route.to);
            if (!from || !to) return null;
            const isIntl = !from.isDomestic || !to.isDomestic;
            const isActive = activeRoute === i;
            const routeColor = isIntl ? intlColor : domColor;
            const fc = getCoords(route.from);
            const tc = getCoords(route.to);
            if (!fc || !tc) return null;

            // Compute a midpoint for a subtle curve logic
            const dx = tc[0] - fc[0], dy = tc[1] - fc[1];
            const curveFactor = isIntl ? 0.15 : 0.08;
            const mx = (fc[0] + tc[0]) / 2 - dy * curveFactor;
            const my = (fc[1] + tc[1]) / 2 + dx * curveFactor;

            return (
              <g key={`route-${i}`}>
                {/* Always-on soft base line */}
                <path
                  d={`M ${fc[0]} ${fc[1]} Q ${mx} ${my} ${tc[0]} ${tc[1]}`}
                  fill="none"
                  stroke={routeColor}
                  strokeWidth={isLight ? 1.5 : 0.7}
                  strokeLinecap="round"
                  strokeDasharray={isIntl ? '2 4' : '0'}
                  opacity={isLight ? 0.4 : 0.22}
                  transform=""

                />
                {/* Active highlighted line */}
                {isActive && (
                  <path
                    d={`M ${fc[0]} ${fc[1]} Q ${mx} ${my} ${tc[0]} ${tc[1]}`}
                    fill="none"
                    stroke={routeColor}
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeDasharray={isIntl ? '3 5' : '0'}
                    opacity={0.9}
                    className="route-highlight"
                  />
                )}
              </g>
            );
          })}

          {/* Airport markers */}
          {airports.map((airport) => {
            const isHovered = hoveredAirport === airport.id;
            const dotColor = airport.isDomestic ? dotDom : dotIntl;
            return (
              <Marker
                key={airport.id}
                coordinates={airport.coordinates}
                onMouseEnter={() => setHoveredAirport(airport.id)}
                onMouseLeave={() => setHoveredAirport(null)}
              >
                {/* Pulse ring */}
                <circle r={isHovered ? 12 : 8} fill={dotColor} opacity={isHovered ? 0.18 : 0.1}
                  style={{ transition: 'r 0.2s' }} />
                {/* Secondary ring */}
                <circle r={isHovered ? 7 : 5} fill="none" stroke={dotColor} strokeWidth={0.8}
                  opacity={isHovered ? 0.5 : 0.2} style={{ transition: 'r 0.2s' }} />
                {/* Core dot */}
                <circle r={isHovered ? 4 : 2.8} fill={dotColor} stroke={mapBg} strokeWidth={1.2}
                  style={{ transition: 'r 0.2s', filter: isHovered ? `drop-shadow(0 0 4px ${dotColor})` : 'none' }} />
                {/* Label */}
                <text
                  textAnchor="middle"
                  y={-10}
                  style={{
                    fontFamily: 'var(--font-dm-sans, DM Sans, sans-serif)',
                    fill: isHovered ? dotColor : labelColor,
                    fontSize: isHovered ? '9px' : '7px',
                    fontWeight: 700,
                    pointerEvents: 'none',
                    transition: 'fill 0.2s, font-size 0.2s',
                    letterSpacing: '0.06em',
                  }}
                >
                  {airport.id}
                </text>
              </Marker>
            );
          })}
        </ComposableMap>

        {/* SVG overlay for the flowing particle animations on ALL routes */}
        <svg
          style={{ position: 'absolute', inset: 0, pointerEvents: 'none', width: '100%', height: '100%' }}
          viewBox={`0 0 ${SVG_W} ${SVG_H}`}
          preserveAspectRatio="none"
        >
          <defs>
            {/* Animated flow particles — one per route, staggered */}
            {routes.map((route, i) => {
              const from = airports.find(a => a.id === route.from);
              const to   = airports.find(a => a.id === route.to);
              if (!from || !to) return null;
              const fc = getCoords(route.from);
              const tc = getCoords(route.to);
              if (!fc || !tc) return null;
              
              const isIntl = !from.isDomestic || !to.isDomestic;
              const color = isIntl ? intlColor : domColor;
              const id = `flow-${i}`;
              return (
                <linearGradient key={id} id={id} gradientUnits="userSpaceOnUse"
                  x1={fc[0]} y1={fc[1]}
                  x2={tc[0]} y2={tc[1]}>
                  <stop offset="0%"   stopColor={color} stopOpacity="0"/>
                  <stop offset="50%"  stopColor={color} stopOpacity="0.8"/>
                  <stop offset="100%" stopColor={color} stopOpacity="0"/>
                </linearGradient>
              );
            })}
          </defs>
          {/* These lines are invisible, just used to carry the particle animation */}
          {routes.map((route, i) => {
            const from = airports.find(a => a.id === route.from);
            const to   = airports.find(a => a.id === route.to);
            if (!from || !to) return null;
            const fc = getCoords(route.from);
            const tc = getCoords(route.to);
            if (!fc || !tc) return null;
            
            const isIntl = !from.isDomestic || !to.isDomestic;
            const color = isIntl ? intlColor : domColor;
            const isActive = activeRoute === i;
            return (
              <line
                key={`flow-line-${i}`}
                x1={fc[0]} y1={fc[1]}
                x2={tc[0]} y2={tc[1]}
                stroke={color}
                strokeWidth={isActive ? 3 : 1.5}
                strokeLinecap="round"
                strokeDasharray="4 200"
                opacity={isActive ? 0.9 : 0.35}
                className={isActive ? 'flow-active' : 'flow-idle'}
                style={{ animationDelay: `${i * 0.4}s` }}
              />
            );
          })}
        </svg>
      </div>

      <style jsx>{`
        .route-highlight {
          animation: routePulse 2.8s ease-in-out;
        }
        .flow-idle {
          animation: flowMove 4s linear infinite;
        }
        .flow-active {
          animation: flowMoveActive 1.4s linear infinite;
        }
        @keyframes routePulse {
          0%   { opacity: 0; }
          10%  { opacity: 0.95; }
          80%  { opacity: 0.85; }
          100% { opacity: 0; }
        }
        @keyframes flowMove {
          0%   { stroke-dashoffset: 200; opacity: 0.15; }
          50%  { opacity: 0.4; }
          100% { stroke-dashoffset: 0;   opacity: 0.15; }
        }
        @keyframes flowMoveActive {
          0%   { stroke-dashoffset: 200; }
          100% { stroke-dashoffset: 0;   }
        }
        @keyframes mapPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50%       { opacity: 0.4; transform: scale(1.6); }
        }
      `}</style>
    </div>
  );
}
