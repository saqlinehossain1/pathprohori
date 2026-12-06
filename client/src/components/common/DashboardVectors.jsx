import React from 'react';

/**
 * Professional, Minimalist Technical SVG Icons for PathProhori.
 * Designed with precision strokes, geometric harmony, and calm modern tones
 * inspired by high-end design systems (Linear / Stripe / Apple).
 */

// 1. Vehicle Transit Vector: Minimalist Corridors & Waypoints
export const VehicleTransitVector = ({ className = "w-20 h-16" }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="corridorLineGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#F43F5E" />
        <stop offset="100%" stopColor="#FB7185" stopOpacity="0.3" />
      </linearGradient>
    </defs>

    {/* Subtle route path line */}
    <path
      d="M15 60 C35 60 30 25 55 25 C75 25 70 55 88 55"
      stroke="url(#corridorLineGrad)"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path
      d="M15 60 C35 60 30 25 55 25 C75 25 70 55 88 55"
      stroke="#FDA4AF"
      strokeWidth="1"
      strokeDasharray="4 4"
      strokeOpacity="0.8"
    />

    {/* Origin Waypoint */}
    <circle cx="15" cy="60" r="5" fill="#FFFFFF" stroke="#E11D48" strokeWidth="2" />
    <circle cx="15" cy="60" r="2" fill="#E11D48" />

    {/* Live Vehicle Waypoint (Pulsing) */}
    <circle cx="55" cy="25" r="10" fill="#FFE4E6" fillOpacity="0.6" />
    <circle cx="55" cy="25" r="6" fill="#E11D48" />
    <circle cx="55" cy="25" r="2.5" fill="#FFFFFF" />

    {/* Destination Waypoint */}
    <circle cx="88" cy="55" r="5" fill="#FFFFFF" stroke="#10B981" strokeWidth="2" />
    <circle cx="88" cy="55" r="2" fill="#10B981" />
  </svg>
);

// 2. Hazard Radar Vector: Precision Concentric Telemetry Radar
export const HazardRadarVector = ({ className = "w-20 h-20" }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <radialGradient id="radarScanGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#F43F5E" stopOpacity="0.25" />
        <stop offset="80%" stopColor="#F43F5E" stopOpacity="0.05" />
        <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
      </radialGradient>
    </defs>

    {/* Concentric Calibration Rings */}
    <circle cx="50" cy="50" r="42" stroke="#F1F5F9" strokeWidth="1.5" />
    <circle cx="50" cy="50" r="32" stroke="#E2E8F0" strokeWidth="1.2" strokeDasharray="3 3" />
    <circle cx="50" cy="50" r="22" stroke="#FDA4AF" strokeWidth="1.5" strokeOpacity="0.5" />
    <circle cx="50" cy="50" r="12" stroke="#F43F5E" strokeWidth="1.5" strokeOpacity="0.7" />

    {/* Radar Sweep Cone */}
    <circle cx="50" cy="50" r="32" fill="url(#radarScanGrad)" />
    <path d="M50 50 L78 30 A32 32 0 0 0 50 18 Z" fill="#FB7185" fillOpacity="0.18" />

    {/* Crosshair Grids */}
    <line x1="50" y1="8" x2="50" y2="92" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="2 2" />
    <line x1="8" y1="50" x2="92" y2="50" stroke="#E2E8F0" strokeWidth="1" strokeDasharray="2 2" />

    {/* Center Telemetry Beacon */}
    <circle cx="50" cy="50" r="3.5" fill="#E11D48" />
    <circle cx="50" cy="50" r="1.5" fill="#FFFFFF" />

    {/* Detected Hazard Ping */}
    <circle cx="68" cy="34" r="5" fill="#FEE2E2" stroke="#E11D48" strokeWidth="1.5" />
    <circle cx="68" cy="34" r="2" fill="#E11D48" />
  </svg>
);

// 3. Satellite Telemetry Vector: Minimalist Orbit & Telemetry Signal
export const SatelliteTelemetryVector = ({ className = "w-20 h-20" }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="satOrbitGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0EA5E9" />
        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.2" />
      </linearGradient>
    </defs>

    {/* Elliptical Orbit Track */}
    <ellipse
      cx="50"
      cy="50"
      rx="42"
      ry="22"
      transform="rotate(-25 50 50)"
      stroke="url(#satOrbitGrad)"
      strokeWidth="1.5"
      strokeDasharray="4 4"
    />

    {/* Ground Pulse Rings */}
    <circle cx="50" cy="62" r="16" stroke="#E0F2FE" strokeWidth="1.2" />
    <circle cx="50" cy="62" r="8" stroke="#BAE6FD" strokeWidth="1.5" />
    <circle cx="50" cy="62" r="3" fill="#0284C7" />

    {/* Precision Satellite Node */}
    <g transform="translate(68, 22)">
      {/* Solar Wings */}
      <rect x="-10" y="-3" width="7" height="6" rx="1" fill="#0284C7" />
      <rect x="3" y="-3" width="7" height="6" rx="1" fill="#0284C7" />
      {/* Central Module */}
      <rect x="-3" y="-4" width="6" height="8" rx="1.5" fill="#FFFFFF" stroke="#0369A1" strokeWidth="1.5" />
      <circle cx="0" cy="0" r="1.5" fill="#10B981" />
    </g>

    {/* Downlink Transmission Rays */}
    <line x1="68" y1="28" x2="52" y2="58" stroke="#0EA5E9" strokeWidth="1.2" strokeDasharray="2 3" strokeOpacity="0.8" />
  </svg>
);

// 4. Privacy Auto-Purge Vector: Cryptographic Shield & 48h Track
export const PrivacyVaultVector = ({ className = "w-20 h-20" }) => (
  <svg viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    <defs>
      <linearGradient id="vaultGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#6366F1" />
        <stop offset="100%" stopColor="#4338CA" />
      </linearGradient>
    </defs>

    {/* Outer Circular Purge Timer Ring (48h Dial) */}
    <circle cx="50" cy="50" r="40" stroke="#EEF2FF" strokeWidth="2" />
    <path
      d="M50 10 A40 40 0 1 1 15 68"
      stroke="#6366F1"
      strokeWidth="2.5"
      strokeLinecap="round"
    />

    {/* Sleek Minimalist Shield Core */}
    <path
      d="M50 26 C58 26 66 30 66 40 C66 52 56 62 50 66 C44 62 34 52 34 40 C34 30 42 26 50 26 Z"
      fill="#F5F3FF"
      stroke="url(#vaultGrad)"
      strokeWidth="2"
      strokeLinejoin="round"
    />

    {/* Minimal Keyhole Symbol */}
    <circle cx="50" cy="42" r="3.5" fill="#4F46E5" />
    <path d="M48 45 L52 45 L51 52 L49 52 Z" fill="#4F46E5" />

    {/* 48h Indicator Dot */}
    <circle cx="50" cy="10" r="3" fill="#10B981" />
  </svg>
);

// 5. Voice SOS & Duress Vector: Precision Acoustic Waves
export const VoiceDuressVector = ({ className = "w-20 h-16" }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Sound Wave Bars */}
    <rect x="18" y="32" width="3" height="16" rx="1.5" fill="#E2E8F0" />
    <rect x="26" y="24" width="3" height="32" rx="1.5" fill="#BAE6FD" />
    <rect x="34" y="16" width="3" height="48" rx="1.5" fill="#38BDF8" />
    <rect x="42" y="22" width="3" height="36" rx="1.5" fill="#0284C7" />

    {/* Central Mic Capsule Node */}
    <rect x="48" y="26" width="10" height="18" rx="5" fill="#FFFFFF" stroke="#0284C7" strokeWidth="2" />
    <path d="M45 35 C45 42 61 42 61 35" stroke="#0284C7" strokeWidth="2" strokeLinecap="round" />
    <line x1="53" y1="42" x2="53" y2="48" stroke="#0284C7" strokeWidth="2" />

    {/* Waveform continuation */}
    <rect x="65" y="20" width="3" height="40" rx="1.5" fill="#0284C7" />
    <rect x="73" y="14" width="3" height="52" rx="1.5" fill="#38BDF8" />
    <rect x="81" y="26" width="3" height="28" rx="1.5" fill="#BAE6FD" />
    <rect x="89" y="34" width="3" height="12" rx="1.5" fill="#E2E8F0" />
  </svg>
);

// 6. Guardian Shield Vector: Interconnected Safety Nodes
export const GuardianShieldVector = ({ className = "w-20 h-16" }) => (
  <svg viewBox="0 0 100 80" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
    {/* Concentric Protection Halo */}
    <circle cx="50" cy="40" r="30" stroke="#ECFDF5" strokeWidth="1.5" />
    <circle cx="50" cy="40" r="22" stroke="#D1FAE5" strokeWidth="1.5" strokeDasharray="3 3" />

    {/* Sleek Protection Crest */}
    <path
      d="M50 18 C58 18 64 22 64 32 C64 44 55 54 50 58 C45 54 36 44 36 32 C36 22 42 18 50 18 Z"
      fill="#ECFDF5"
      stroke="#059669"
      strokeWidth="2"
      strokeLinejoin="round"
    />

    {/* Synced Node Checkmark */}
    <path
      d="M44 38 L48 42 L56 34"
      stroke="#059669"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />

    {/* Left & Right Connected Guardian Nodes */}
    <circle cx="22" cy="40" r="4" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
    <circle cx="22" cy="40" r="1.5" fill="#10B981" />
    <line x1="26" y1="40" x2="36" y2="40" stroke="#A7F3D0" strokeWidth="1.5" strokeDasharray="2 2" />

    <circle cx="78" cy="40" r="4" fill="#FFFFFF" stroke="#059669" strokeWidth="1.5" />
    <circle cx="78" cy="40" r="1.5" fill="#10B981" />
    <line x1="64" y1="40" x2="74" y2="40" stroke="#A7F3D0" strokeWidth="1.5" strokeDasharray="2 2" />
  </svg>
);
