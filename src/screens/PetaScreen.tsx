import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FAVORITE_LOCATION_CATEGORIES,
  MAP_TILE_PROVIDERS,
  TRAVEL_MODE_OPTIONS,
} from '../data/luneaAssets';
import { moderateTextViaServer } from '../lib/eloraModeration';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import { primeWakeLockFromGesture, useWakeLock } from '../lib/useWakeLock';
import type { EloraFeatureCommandId } from '../types/eloraActions';
import type {
  FavoriteLocationCategory,
  FavoriteLocationPost,
  MapSettings,
  OpenSourceMapTileStyle,
  TravelMode,
  UserProfile,
} from '../types/lunea';

function MaterialIcon({
  name,
  size = 20,
  filled = false,
  className = '',
}: {
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`material-symbols-outlined ${filled ? 'material-symbols-filled' : ''} ${className}`}
      style={{ fontSize: `${size}px`, lineHeight: 1 }}
      aria-hidden="true"
    >
      {name}
    </span>
  );
}

interface NominatimSearchResult {
  id: string;
  title: string;
  address: string;
  lat: number;
  lng: number;
  type: string;
}

interface DrivingRouteStep {
  id: string;
  instruction: string;
  roadName: string;
  distanceMeters: number;
  durationSeconds: number;
  lat: number;
  lng: number;
}

interface DrivingRouteData {
  provider: 'osrm' | 'direct-fallback';
  travelMode?: TravelMode;
  distanceMeters: number;
  durationSeconds: number;
  coords: [number, number][];
  steps: DrivingRouteStep[];
}

interface NavigationTarget {
  title: string;
  address: string;
  lat: number;
  lng: number;
  category?: FavoriteLocationCategory;
}

type GpsPermissionState = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export interface EloraMapCommandPayload {
  id: number;
  title: string;
  address: string;
  lat: number;
  lng: number;
  travelMode?: TravelMode;
  startNavigation?: boolean;
}

interface PetaScreenProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  isGuestMode?: boolean;
  mapSettings: MapSettings;
  favoriteLocations: FavoriteLocationPost[];
  travelMode?: TravelMode;
  onChangeTravelMode?: (mode: TravelMode) => void;
  autoGpsOnMount?: boolean;
  onOpenGlobalSettings?: (section?: 'all' | 'bluetooth' | 'gps') => void;
  eloraMapCommand?: EloraMapCommandPayload | null;
  eloraFeatureCommand?: {
    id: number;
    feature: EloraFeatureCommandId;
    subTab?: string;
  } | null;
  onBack: () => void;
  onOpenAdminMapSettings?: () => void;
  onCreateFavoriteLocation: (
    loc: Omit<
      FavoriteLocationPost,
      'id' | 'likesCount' | 'isLiked' | 'isMine' | 'createdAtLabel'
    >
  ) => Promise<void> | void;
  onToggleFavoriteLocationLike: (locationId: string) => void;
  onDeleteFavoriteLocation: (locationId: string) => void;
  onShowToast: (msg: string) => void;
}

function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function formatDistanceLabel(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '—';
  if (meters < 1000) return `${Math.max(10, Math.round(meters))} m`;
  return `${(meters / 1000).toFixed(meters >= 10000 ? 0 : 1)} km`;
}

function formatDurationLabel(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '1 mnt';
  const totalMin = Math.max(1, Math.round(seconds / 60));
  if (totalMin < 60) return `${totalMin} mnt`;
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  return mins > 0 ? `${hrs} j ${mins} mnt` : `${hrs} jam`;
}

function formatArrivalClock(durationSeconds: number): string {
  const arrival = new Date(Date.now() + Math.max(60, durationSeconds) * 1000);
  return arrival.toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function createPinDivIcon(colorHex: string, active: boolean, labelText?: string): L.DivIcon {
  const size = active ? 38 : 30;
  const ring = active
    ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2px solid ${colorHex};opacity:0.45;"></span>`
    : '';
  const tag = labelText
    ? `<span style="margin-top:3px;white-space:nowrap;background:rgba(15,23,42,0.88);color:#fff;font-size:11px;font-weight:600;padding:2px 7px;border-radius:8px;box-shadow:0 2px 6px rgba(0,0,0,0.28);max-width:160px;overflow:hidden;text-overflow:ellipsis;">${escapeHtml(labelText)}</span>`
    : '';
  return L.divIcon({
    className: 'lunea-custom-map-pin',
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    html: `
      <div style="display:flex;flex-direction:column;align-items:center;transform:translateY(-2px);">
        <div style="position:relative;width:${size}px;height:${size}px;display:flex;align-items:center;justify-content:center;">
          ${ring}
          <svg viewBox="0 0 24 24" width="${size}" height="${size}" style="filter:drop-shadow(0 3px 6px rgba(15,23,42,0.38));">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z" fill="${colorHex}" stroke="#ffffff" stroke-width="1.8"/>
            <circle cx="12" cy="9" r="3" fill="#ffffff"/>
          </svg>
        </div>
        ${tag}
      </div>
    `,
  });
}

function createUserGpsDivIcon(headingDeg: number | null, showBeam = false): L.DivIcon {
  const rotation = typeof headingDeg === 'number' && Number.isFinite(headingDeg) ? headingDeg : 0;
  const beamHtml = showBeam
    ? `<div style="position:absolute;top:-16px;left:50%;transform:translateX(-50%);width:42px;height:36px;background:linear-gradient(180deg,rgba(56,189,248,0.48) 0%,rgba(56,189,248,0) 100%);clip-path:polygon(50% 100%,8% 0%,92% 0%);pointer-events:none;"></div>`
    : '';
  return L.divIcon({
    className: 'lunea-gps-puck',
    iconSize: [44, 44],
    iconAnchor: [22, 22],
    html: `
      <div style="position:relative;width:44px;height:44px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:4px;border-radius:9999px;background:rgba(37,99,235,0.22);"></span>
        <div class="lunea-compass-rotator" style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;transform:rotate(${rotation}deg);transition:transform 110ms linear;">
          ${beamHtml}
          <div style="width:24px;height:24px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(37,99,235,0.65);display:flex;align-items:center;justify-content:center;">
            <svg viewBox="0 0 24 24" width="14" height="14">
              <path d="M12 2l6.5 16-6.5-4-6.5 4z" fill="#ffffff"/>
            </svg>
          </div>
        </div>
      </div>
    `,
  });
}

function getCardinalDirectionLabel(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['Utara', 'Timur Laut', 'Timur', 'Tenggara', 'Selatan', 'Barat Daya', 'Barat', 'Barat Laut'];
  return dirs[Math.round(normalized / 45) % 8];
}

function calculateBearingDeg(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const phi1 = toRad(lat1);
  const phi2 = toRad(lat2);
  const dLambda = toRad(lng2 - lng1);
  const y = Math.sin(dLambda) * Math.cos(phi2);
  const x =
    Math.cos(phi1) * Math.sin(phi2) -
    Math.sin(phi1) * Math.cos(phi2) * Math.cos(dLambda);
  return (toDeg(Math.atan2(y, x)) + 360) % 360;
}

function getManeuverIcon(instruction: string): string {
  const lower = instruction.toLowerCase();
  if (lower.includes('tiba')) return 'flag';
  if (lower.includes('putar balik')) return 'u_turn_left';
  if (lower.includes('bundaran')) return 'roundabout_right';
  if (lower.includes('kiri')) return 'turn_left';
  if (lower.includes('kanan')) return 'turn_right';
  return 'navigation';
}

function minDistanceToRouteMeters(
  lat: number,
  lng: number,
  coords: [number, number][]
): number {
  if (coords.length === 0) return Infinity;
  let minD = Infinity;
  const stride = coords.length > 250 ? 3 : 1;
  for (let i = 0; i < coords.length; i += stride) {
    const d = haversineMeters(lat, lng, coords[i][0], coords[i][1]);
    if (d < minD) minD = d;
  }
  const last = coords[coords.length - 1];
  const dLast = haversineMeters(lat, lng, last[0], last[1]);
  return Math.min(minD, dLast);
}

export function PetaScreen({
  currentUser,
  isAdmin,
  isGuestMode = false,
  mapSettings,
  favoriteLocations,
  travelMode,
  onChangeTravelMode,
  autoGpsOnMount = true,
  onOpenGlobalSettings,
  eloraMapCommand,
  eloraFeatureCommand,
  onBack,
  onOpenAdminMapSettings,
  onCreateFavoriteLocation,
  onToggleFavoriteLocationLike,
  onDeleteFavoriteLocation,
  onShowToast,
}: PetaScreenProps) {
  const [activeTileStyle, setActiveTileStyle] = useState<OpenSourceMapTileStyle>(
    mapSettings.tileStyle
  );
  const [activeTravelMode, setActiveTravelMode] = useState<TravelMode>(
    travelMode ?? mapSettings.defaultTravelMode ?? 'car'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | FavoriteLocationCategory>('Semua');
  const [sortMode, setSortMode] = useState<'terbaru' | 'populer' | 'terdekat'>('terbaru');
  const [osmResults, setOsmResults] = useState<NominatimSearchResult[]>([]);
  const [isSearchingOsm, setIsSearchingOsm] = useState(false);

  const [gpsCoords, setGpsCoords] = useState<{
    lat: number;
    lng: number;
    speedKmh: number;
    heading: number | null;
    accuracyM: number;
  } | null>(null);
  const [gpsStatus, setGpsStatus] = useState<GpsPermissionState>('idle');
  const [gpsErrorDetail, setGpsErrorDetail] = useState<string>('');
  const [compassHeading, setCompassHeading] = useState<number | null>(null);
  const [compassStatus, setCompassStatus] = useState<
    'idle' | 'active' | 'needs_permission' | 'unavailable'
  >('idle');

  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [pickedPoint, setPickedPoint] = useState<{
    lat: number;
    lng: number;
    title: string;
    address: string;
  } | null>(null);
  const [previewSpotPhoto, setPreviewSpotPhoto] = useState<{ src: string; title: string } | null>(
    null
  );

  // Composer modal state for posting a public Favorite Location
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<FavoriteLocationCategory>('Tempat Tenang');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftAddress, setDraftAddress] = useState('');
  const [draftLat, setDraftLat] = useState<number>(mapSettings.defaultCenterLat);
  const [draftLng, setDraftLng] = useState<number>(mapSettings.defaultCenterLng);
  const [draftImageDataUrl, setDraftImageDataUrl] = useState<string>('');
  const [isUploadingPhoto, setIsUploadingPhoto] = useState(false);
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [isPostingFavorite, setIsPostingFavorite] = useState(false);
  const [composerError, setComposerError] = useState<string>('');

  // Full-Screen Driving Navigation State
  const [navTarget, setNavTarget] = useState<NavigationTarget | null>(null);
  const [isDrivingNavOpen, setIsDrivingNavOpen] = useState(false);
  const [navRoute, setNavRoute] = useState<DrivingRouteData | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [followUserInNav, setFollowUserInNav] = useState(true);
  const [isNavVehicleMoving, setIsNavVehicleMoving] = useState(false);
  const [navVoiceMuted, setNavVoiceMuted] = useState(!mapSettings.voiceGuidanceEnabled);
  const [hasArrivedNotice, setHasArrivedNotice] = useState(false);

  // Always keep device screen on with no screen timeout during driving navigation or active GPS tracking
  useWakeLock(isDrivingNavOpen || Boolean(navTarget) || gpsStatus === 'granted');

  const exploreMapElRef = useRef<HTMLDivElement | null>(null);
  const exploreMapRef = useRef<L.Map | null>(null);
  const exploreTileRef = useRef<L.TileLayer | null>(null);
  const exploreMarkersLayerRef = useRef<L.LayerGroup | null>(null);
  const exploreGpsLayerRef = useRef<L.LayerGroup | null>(null);
  const hasUserInteractedExploreRef = useRef(false);

  const navMapElRef = useRef<HTMLDivElement | null>(null);
  const navMapRef = useRef<L.Map | null>(null);
  const navTileRef = useRef<L.TileLayer | null>(null);
  const navRouteLayerRef = useRef<L.LayerGroup | null>(null);
  const navUserLayerRef = useRef<L.LayerGroup | null>(null);
  const navShellRef = useRef<HTMLDivElement | null>(null);

  const watchIdRef = useRef<number | null>(null);
  const gpsCoordsRef = useRef<typeof gpsCoords>(null);
  const gpsStatusRef = useRef<GpsPermissionState>('idle');
  const gpsRequestSeqRef = useRef<number>(0);
  const lastGpsSampleRef = useRef<{ lat: number; lng: number; timeMs: number } | null>(null);
  const lastGpsFixAtRef = useRef<number>(0);
  const lastMovingSampleAtRef = useRef<number>(0);
  const lastAutoZoomAppliedRef = useRef<number | null>(null);
  const zoomAnimUntilRef = useRef<number>(0);
  const compassHeadingRef = useRef<number | null>(null);
  const smoothedCompassRef = useRef<number | null>(null);
  const compassListenerAttachedRef = useRef(false);
  const lastRoutedOriginRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastRouteFetchAtRef = useRef<number>(0);
  const usedFallbackOriginRef = useRef<boolean>(false);
  const isLoadingRouteRef = useRef<boolean>(false);
  const hasArrivedRef = useRef<boolean>(false);
  const lastSpokenStepRef = useRef<string>('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const lastEloraMapCmdIdRef = useRef<number>(0);
  const lastEloraFeatureCmdIdRef = useRef<number>(0);

  const adminNavTileStyle: OpenSourceMapTileStyle = MAP_TILE_PROVIDERS[mapSettings.tileStyle]
    ? mapSettings.tileStyle
    : 'carto_voyager';

  const activeTravelModeMeta = useMemo(
    () =>
      TRAVEL_MODE_OPTIONS.find((opt) => opt.id === activeTravelMode) ||
      TRAVEL_MODE_OPTIONS[0],
    [activeTravelMode]
  );

  useEffect(() => {
    gpsCoordsRef.current = gpsCoords;
  }, [gpsCoords]);

  useEffect(() => {
    gpsStatusRef.current = gpsStatus;
  }, [gpsStatus]);

  useEffect(() => {
    compassHeadingRef.current = compassHeading;
  }, [compassHeading]);

  useEffect(() => {
    if (travelMode) {
      setActiveTravelMode(travelMode);
    } else if (mapSettings.defaultTravelMode) {
      setActiveTravelMode(mapSettings.defaultTravelMode);
    }
  }, [mapSettings.defaultTravelMode, travelMode]);

  useEffect(() => {
    setActiveTileStyle(mapSettings.tileStyle);
  }, [mapSettings.tileStyle]);

  useEffect(() => {
    setNavVoiceMuted(!mapSettings.voiceGuidanceEnabled);
  }, [mapSettings.voiceGuidanceEnabled]);

  const handleOrientationReading = useCallback((evt: DeviceOrientationEvent) => {
    const iosEvt = evt as DeviceOrientationEvent & { webkitCompassHeading?: number };
    let heading: number | null = null;
    if (typeof iosEvt.webkitCompassHeading === 'number' && Number.isFinite(iosEvt.webkitCompassHeading)) {
      heading = iosEvt.webkitCompassHeading;
    } else if (typeof evt.alpha === 'number' && Number.isFinite(evt.alpha)) {
      // Standard alpha is counter-clockwise; convert to clockwise compass azimuth (0 = North)
      const screenAngle =
        typeof window !== 'undefined' && window.screen?.orientation?.angle
          ? window.screen.orientation.angle
          : 0;
      heading = (360 - evt.alpha + screenAngle) % 360;
    }
    if (heading === null) return;
    const normalized = ((heading % 360) + 360) % 360;

    // Shortest-arc low-pass smoothing to remove magnetic sensor jitter
    const prev = smoothedCompassRef.current;
    let smoothed = normalized;
    if (prev !== null) {
      const delta = ((normalized - prev + 540) % 360) - 180;
      smoothed = ((prev + delta * 0.35) % 360 + 360) % 360;
    }
    smoothedCompassRef.current = smoothed;
    setCompassHeading(Math.round(smoothed));
    setCompassStatus('active');
  }, []);

  const attachCompassListeners = useCallback(() => {
    if (typeof window === 'undefined' || compassListenerAttachedRef.current) return;
    if (!('DeviceOrientationEvent' in window)) {
      setCompassStatus('unavailable');
      return;
    }
    window.addEventListener('deviceorientationabsolute', handleOrientationReading as EventListener, true);
    window.addEventListener('deviceorientation', handleOrientationReading as EventListener, true);
    compassListenerAttachedRef.current = true;
  }, [handleOrientationReading]);

  const requestDeviceCompass = useCallback(async () => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setCompassStatus('unavailable');
      return false;
    }
    const OrientationCtor = window.DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof OrientationCtor?.requestPermission === 'function') {
      try {
        const perm = await OrientationCtor.requestPermission();
        if (perm === 'granted') {
          attachCompassListeners();
          return true;
        }
        setCompassStatus('needs_permission');
        return false;
      } catch {
        setCompassStatus('needs_permission');
        return false;
      }
    }
    attachCompassListeners();
    return true;
  }, [attachCompassListeners]);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopGpsWatch();
      if (compassListenerAttachedRef.current && typeof window !== 'undefined') {
        window.removeEventListener(
          'deviceorientationabsolute',
          handleOrientationReading as EventListener,
          true
        );
        window.removeEventListener(
          'deviceorientation',
          handleOrientationReading as EventListener,
          true
        );
        compassListenerAttachedRef.current = false;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech cleanup
        }
      }
    };
  }, [handleOrientationReading, stopGpsWatch]);

  const speakIndonesianGuidance = useCallback(
    (text: string) => {
      if (navVoiceMuted || !mapSettings.voiceGuidanceEnabled) return;
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
      if (!text || lastSpokenStepRef.current === text) return;
      lastSpokenStepRef.current = text;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        utter.lang = 'id-ID';
        utter.rate = 0.96;
        utter.pitch = 1.04;
        window.speechSynthesis.speak(utter);
      } catch {
        // Ignore TTS failure on restricted browsers
      }
    },
    [mapSettings.voiceGuidanceEnabled, navVoiceMuted]
  );

  const applyLivePosition = useCallback(
    (coords: GeolocationCoordinates) => {
      const nowMs = Date.now();
      lastGpsFixAtRef.current = nowMs;
      const prevSample = lastGpsSampleRef.current;
      let computedSpeedKmh = 0;
      let computedHeading: number | null = null;
      const hasSensorSpeed =
        typeof coords.speed === 'number' && Number.isFinite(coords.speed) && coords.speed >= 0;
      const sensorSpeedKmh = hasSensorSpeed ? Math.round((coords.speed as number) * 3.6) : 0;

      if (prevSample) {
        const dtSec = (nowMs - prevSample.timeMs) / 1000;
        const movedM = haversineMeters(
          prevSample.lat,
          prevSample.lng,
          coords.latitude,
          coords.longitude
        );
        const minJitterM = hasSensorSpeed
          ? Math.max(6, Math.min((coords.accuracy || 12) * 0.45, 14))
          : Math.max(3, Math.min((coords.accuracy || 10) * 0.3, 8));
        if (dtSec >= 0.8 && dtSec <= 20 && movedM >= minJitterM) {
          computedSpeedKmh = Math.round((movedM / dtSec) * 3.6);
          computedHeading = calculateBearingDeg(
            prevSample.lat,
            prevSample.lng,
            coords.latitude,
            coords.longitude
          );
          lastGpsSampleRef.current = {
            lat: coords.latitude,
            lng: coords.longitude,
            timeMs: nowMs,
          };
        } else if (dtSec >= 6.0) {
          lastGpsSampleRef.current = {
            lat: coords.latitude,
            lng: coords.longitude,
            timeMs: nowMs,
          };
        }
      } else {
        lastGpsSampleRef.current = {
          lat: coords.latitude,
          lng: coords.longitude,
          timeMs: nowMs,
        };
      }

      const finalSpeedKmh = hasSensorSpeed
        ? sensorSpeedKmh > 0
          ? sensorSpeedKmh
          : computedSpeedKmh
        : computedSpeedKmh;

      if (finalSpeedKmh >= activeTravelModeMeta.speedThresholdKmh) {
        lastMovingSampleAtRef.current = nowMs;
        setIsNavVehicleMoving(true);
      } else if (
        lastMovingSampleAtRef.current === 0 ||
        nowMs - lastMovingSampleAtRef.current >= 2000
      ) {
        setIsNavVehicleMoving(false);
      }

      setGpsCoords({
        lat: coords.latitude,
        lng: coords.longitude,
        speedKmh: finalSpeedKmh,
        heading:
          typeof coords.heading === 'number' && Number.isFinite(coords.heading)
            ? coords.heading
            : computedHeading,
        accuracyM: Math.round(coords.accuracy || 0),
      });
      setGpsStatus('granted');
      setGpsErrorDetail('');
    },
    [activeTravelModeMeta.speedThresholdKmh]
  );

  // Stationary watchdog: when a vehicle stops, browsers often throttle GPS callbacks—decay speed to 0 so the map zooms out smoothly
  useEffect(() => {
    if (!isDrivingNavOpen) {
      setIsNavVehicleMoving(false);
      return;
    }
    const timer = window.setInterval(() => {
      const nowMs = Date.now();
      if (
        lastGpsFixAtRef.current > 0 &&
        nowMs - lastGpsFixAtRef.current >= 3800 &&
        gpsCoordsRef.current &&
        gpsCoordsRef.current.speedKmh > 0
      ) {
        setGpsCoords((prev) => (prev ? { ...prev, speedKmh: 0 } : prev));
        setIsNavVehicleMoving(false);
      } else if (
        lastMovingSampleAtRef.current > 0 &&
        nowMs - lastMovingSampleAtRef.current >= 2200 &&
        (!gpsCoordsRef.current || gpsCoordsRef.current.speedKmh < activeTravelModeMeta.speedThresholdKmh)
      ) {
        setIsNavVehicleMoving(false);
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeTravelModeMeta.speedThresholdKmh, isDrivingNavOpen]);

  const startContinuousGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (livePos) => {
        applyLivePosition(livePos.coords);
      },
      (watchErr) => {
        if (watchErr.code === watchErr.PERMISSION_DENIED) {
          stopGpsWatch();
          setGpsStatus('denied');
          setGpsErrorDetail(
            'Izin GPS ditolak oleh perangkat. Aktifkan izin lokasi di pengaturan browser/perangkat.'
          );
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 1500,
        timeout: 15000,
      }
    );
  }, [applyLivePosition, stopGpsWatch]);

  const requestDeviceGps = useCallback(
    (centerExploreMap = false) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        setGpsStatus('unavailable');
        setGpsErrorDetail('Perangkat atau browser ini tidak mendukung layanan GPS.');
        return Promise.resolve<{ lat: number; lng: number } | null>(null);
      }

      if (centerExploreMap && gpsCoordsRef.current && exploreMapRef.current) {
        hasUserInteractedExploreRef.current = true;
        exploreMapRef.current.flyTo(
          [gpsCoordsRef.current.lat, gpsCoordsRef.current.lng],
          15,
          { duration: 0.6 }
        );
      }

      const seq = ++gpsRequestSeqRef.current;
      if (!gpsCoordsRef.current) {
        setGpsStatus('requesting');
      }
      setGpsErrorDetail('');

      return new Promise<{ lat: number; lng: number } | null>((resolve) => {
        let settled = false;
        const finish = (val: { lat: number; lng: number } | null) => {
          if (settled) return;
          settled = true;
          resolve(val);
        };

        const handleSuccess = (position: GeolocationPosition) => {
          const { latitude, longitude } = position.coords;
          applyLivePosition(position.coords);

          if (centerExploreMap && exploreMapRef.current) {
            hasUserInteractedExploreRef.current = true;
            exploreMapRef.current.flyTo([latitude, longitude], 15, { duration: 0.7 });
          }

          startContinuousGpsWatch();
          finish({ lat: latitude, lng: longitude });
        };

        const handleFinalError = (err: GeolocationPositionError) => {
          if (seq !== gpsRequestSeqRef.current && gpsCoordsRef.current) {
            finish({ lat: gpsCoordsRef.current.lat, lng: gpsCoordsRef.current.lng });
            return;
          }
          if (err.code === err.PERMISSION_DENIED) {
            stopGpsWatch();
            setGpsStatus('denied');
            setGpsErrorDetail(
              'Akses GPS ditolak oleh browser/perangkat. Klik ikon gembok/lokasi di bilah alamat browser atau buka Pengaturan Global untuk mengizinkan lokasi.'
            );
          } else if (!gpsCoordsRef.current) {
            if (err.code === err.POSITION_UNAVAILABLE) {
              setGpsStatus('unavailable');
              setGpsErrorDetail(
                'Sinyal GPS belum ditemukan. Pastikan layanan Lokasi/GPS pada perangkat aktif.'
              );
            } else {
              setGpsStatus('unavailable');
              setGpsErrorDetail(
                'Sinyal GPS lambat merespons. Coba nyalakan ulang GPS perangkat atau tekan Coba Lagi.'
              );
            }
          }
          finish(
            gpsCoordsRef.current
              ? { lat: gpsCoordsRef.current.lat, lng: gpsCoordsRef.current.lng }
              : null
          );
        };

        // Always invoke getCurrentPosition directly inside user gesture so browser prompt can appear
        navigator.geolocation.getCurrentPosition(
          handleSuccess,
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              handleFinalError(err);
              return;
            }
            // Fast fallback to network/Wi-Fi accuracy when high-accuracy satellite times out indoors
            navigator.geolocation.getCurrentPosition(handleSuccess, handleFinalError, {
              enableHighAccuracy: false,
              maximumAge: 60000,
              timeout: 9000,
            });
          },
          {
            enableHighAccuracy: true,
            maximumAge: 10000,
            timeout: 8000,
          }
        );
      });
    },
    [applyLivePosition, startContinuousGpsWatch, stopGpsWatch]
  );

  // Automatically activate device GPS & compass sensor when Peta screen opens, and recover on permission/focus changes
  useEffect(() => {
    if (!mapSettings.enabled) return;
    if (autoGpsOnMount) {
      void requestDeviceGps(true);
    }

    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      const OrientationCtor = window.DeviceOrientationEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (typeof OrientationCtor?.requestPermission === 'function') {
        setCompassStatus((prev) => (prev === 'active' ? prev : 'needs_permission'));
      } else {
        attachCompassListeners();
      }
    }

    let permStatus: PermissionStatus | null = null;
    let active = true;
    const handlePermChange = () => {
      if (!active || !permStatus) return;
      if (permStatus.state === 'granted') {
        void requestDeviceGps(true);
      } else if (permStatus.state === 'denied') {
        stopGpsWatch();
        setGpsStatus('denied');
        setGpsErrorDetail(
          'Izin GPS perangkat belum diaktifkan. Izinkan lokasi pada browser atau Pengaturan Global.'
        );
      }
    };

    const recheckPermissionOnResume = () => {
      if (!active || (document.visibilityState && document.visibilityState === 'hidden')) return;
      if (gpsStatusRef.current === 'denied' || gpsStatusRef.current === 'unavailable') {
        if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
          navigator.permissions
            .query({ name: 'geolocation' })
            .then((status) => {
              if (active && status.state === 'granted') {
                void requestDeviceGps(true);
              }
            })
            .catch(() => {});
        }
      }
    };

    window.addEventListener('focus', recheckPermissionOnResume);
    document.addEventListener('visibilitychange', recheckPermissionOnResume);

    if (typeof navigator !== 'undefined' && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: 'geolocation' })
        .then((status) => {
          if (!active) return;
          permStatus = status;
          status.addEventListener('change', handlePermChange);
        })
        .catch(() => {});
    }

    return () => {
      active = false;
      window.removeEventListener('focus', recheckPermissionOnResume);
      document.removeEventListener('visibilitychange', recheckPermissionOnResume);
      if (permStatus) {
        permStatus.removeEventListener('change', handlePermChange);
      }
    };
  }, [
    attachCompassListeners,
    autoGpsOnMount,
    mapSettings.enabled,
    requestDeviceGps,
    stopGpsWatch,
  ]);

  const reverseGeocodeCoords = useCallback(async (lat: number, lng: number) => {
    setIsResolvingAddress(true);
    try {
      const res = await fetch(`/api/map/reverse?lat=${lat}&lng=${lng}`);
      if (res.ok) {
        const data = (await res.json()) as { address?: string; title?: string };
        if (data.address) {
          setDraftAddress(data.address);
          setDraftTitle((prev) => prev || data.title || '');
          return data.address;
        }
      }
    } catch {
      // Fallback below
    } finally {
      setIsResolvingAddress(false);
    }
    const fallback = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
    setDraftAddress((prev) => prev || fallback);
    return fallback;
  }, []);

  // Initialize main Explore Leaflet map once when enabled
  useEffect(() => {
    if (!mapSettings.enabled || !exploreMapElRef.current || exploreMapRef.current) return;

    const map = L.map(exploreMapElRef.current, {
      center: [mapSettings.defaultCenterLat, mapSettings.defaultCenterLng],
      zoom: mapSettings.defaultZoom,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    const provider = MAP_TILE_PROVIDERS[activeTileStyle] || MAP_TILE_PROVIDERS.carto_voyager;
    const tile = L.tileLayer(provider.urlTemplate, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);
    const gpsLayer = L.layerGroup().addTo(map);

    map.on('dragstart zoomstart', () => {
      hasUserInteractedExploreRef.current = true;
    });

    map.on('click', (evt: L.LeafletMouseEvent) => {
      hasUserInteractedExploreRef.current = true;
      const { lat, lng } = evt.latlng;
      setSelectedSpotId(null);
      setPickedPoint({
        lat,
        lng,
        title: 'Titik Pilihan di Peta',
        address: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
      });
      void fetch(`/api/map/reverse?lat=${lat}&lng=${lng}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { address?: string; title?: string } | null) => {
          if (!data) return;
          setPickedPoint((prev) =>
            prev && Math.abs(prev.lat - lat) < 0.0001
              ? {
                  ...prev,
                  title: data.title || prev.title,
                  address: data.address || prev.address,
                }
              : prev
          );
        })
        .catch(() => {});
    });

    exploreMapRef.current = map;
    exploreTileRef.current = tile;
    exploreMarkersLayerRef.current = markersLayer;
    exploreGpsLayerRef.current = gpsLayer;

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && exploreMapElRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
      });
      resizeObserver.observe(exploreMapElRef.current);
    }

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize({ pan: false });
    }, 180);

    return () => {
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      map.remove();
      exploreMapRef.current = null;
      exploreTileRef.current = null;
      exploreMarkersLayerRef.current = null;
      exploreGpsLayerRef.current = null;
    };
  }, [mapSettings.enabled]);

  // Apply updated Admin default center only if user hasn't panned or locked GPS yet
  useEffect(() => {
    const map = exploreMapRef.current;
    if (!map || hasUserInteractedExploreRef.current || gpsCoordsRef.current) return;
    map.setView(
      [mapSettings.defaultCenterLat, mapSettings.defaultCenterLng],
      mapSettings.defaultZoom
    );
  }, [mapSettings.defaultCenterLat, mapSettings.defaultCenterLng, mapSettings.defaultZoom]);

  // Swap tile layer dynamically on explore map when tile style changes
  useEffect(() => {
    const map = exploreMapRef.current;
    if (!map) return;
    if (exploreTileRef.current) {
      map.removeLayer(exploreTileRef.current);
    }
    const provider = MAP_TILE_PROVIDERS[activeTileStyle] || MAP_TILE_PROVIDERS.carto_voyager;
    exploreTileRef.current = L.tileLayer(provider.urlTemplate, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);
  }, [activeTileStyle]);

  const filteredFavorites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const refLat = gpsCoords?.lat ?? mapSettings.defaultCenterLat;
    const refLng = gpsCoords?.lng ?? mapSettings.defaultCenterLng;

    const items = favoriteLocations
      .filter((loc) => {
        if (selectedCategory !== 'Semua' && loc.category !== selectedCategory) return false;
        if (!q) return true;
        return (
          loc.title.toLowerCase().includes(q) ||
          loc.address.toLowerCase().includes(q) ||
          loc.description.toLowerCase().includes(q) ||
          loc.authorName.toLowerCase().includes(q) ||
          loc.category.toLowerCase().includes(q)
        );
      })
      .map((loc) => ({
        ...loc,
        distanceMeters: haversineMeters(refLat, refLng, loc.lat, loc.lng),
      }));

    if (sortMode === 'populer') {
      items.sort((a, b) => b.likesCount - a.likesCount);
    } else if (sortMode === 'terdekat') {
      items.sort((a, b) => a.distanceMeters - b.distanceMeters);
    }
    return items;
  }, [
    favoriteLocations,
    gpsCoords?.lat,
    gpsCoords?.lng,
    mapSettings.defaultCenterLat,
    mapSettings.defaultCenterLng,
    searchQuery,
    selectedCategory,
    sortMode,
  ]);

  // Render markers on explore map (without GPS flicker)
  useEffect(() => {
    const layer = exploreMarkersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    filteredFavorites.forEach((loc) => {
      const catMeta = FAVORITE_LOCATION_CATEGORIES.find((c) => c.id === loc.category);
      const color = catMeta?.accentHex || '#2563EB';
      const isActive = selectedSpotId === loc.id;
      const marker = L.marker([loc.lat, loc.lng], {
        icon: createPinDivIcon(color, isActive, isActive ? loc.title : undefined),
      });
      marker.on('click', () => {
        hasUserInteractedExploreRef.current = true;
        setSelectedSpotId(loc.id);
        setPickedPoint(null);
        exploreMapRef.current?.panTo([loc.lat, loc.lng]);
      });
      marker.addTo(layer);
    });

    osmResults.forEach((place) => {
      const isActive = selectedSpotId === `osm-${place.id}`;
      const marker = L.marker([place.lat, place.lng], {
        icon: createPinDivIcon('#D97706', isActive, isActive ? place.title : undefined),
      });
      marker.on('click', () => {
        hasUserInteractedExploreRef.current = true;
        setSelectedSpotId(`osm-${place.id}`);
        setPickedPoint({
          lat: place.lat,
          lng: place.lng,
          title: place.title,
          address: place.address,
        });
        exploreMapRef.current?.panTo([place.lat, place.lng]);
      });
      marker.addTo(layer);
    });

    if (pickedPoint && !selectedSpotId?.startsWith('osm-')) {
      L.marker([pickedPoint.lat, pickedPoint.lng], {
        icon: createPinDivIcon('#0F766E', true, pickedPoint.title),
      }).addTo(layer);
    }
  }, [filteredFavorites, osmResults, pickedPoint, selectedSpotId]);

  // Render live GPS puck + accuracy ring separately on explore map
  useEffect(() => {
    const gpsLayer = exploreGpsLayerRef.current;
    if (!gpsLayer) return;
    gpsLayer.clearLayers();
    if (!gpsCoords) return;

    if (gpsCoords.accuracyM > 0) {
      L.circle([gpsCoords.lat, gpsCoords.lng], {
        radius: Math.min(Math.max(gpsCoords.accuracyM, 15), 350),
        color: '#2563EB',
        weight: 1,
        opacity: 0.35,
        fillColor: '#3B82F6',
        fillOpacity: 0.12,
        interactive: false,
      }).addTo(gpsLayer);
    }

    const activeHeading = compassHeading ?? gpsCoords.heading ?? 0;
    L.marker([gpsCoords.lat, gpsCoords.lng], {
      icon: createUserGpsDivIcon(activeHeading, compassHeading !== null),
      interactive: false,
    }).addTo(gpsLayer);
  }, [gpsCoords]);

  // Rotate Explore & Navigation GPS straight-ahead pointers smoothly with live device compass sensor
  const effectiveCompassHeading = useMemo(
    () => compassHeading ?? gpsCoords?.heading ?? null,
    [compassHeading, gpsCoords?.heading]
  );

  useEffect(() => {
    if (effectiveCompassHeading === null) return;
    const applyRotation = (container: HTMLDivElement | null) => {
      const rotator = container?.querySelector('.lunea-compass-rotator') as HTMLElement | null;
      if (rotator) {
        rotator.style.transform = `rotate(${effectiveCompassHeading}deg)`;
      }
    };
    applyRotation(exploreMapElRef.current);
    applyRotation(navMapElRef.current);
  }, [effectiveCompassHeading]);

  const handleSearchOsm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setOsmResults([]);
      return;
    }
    setIsSearchingOsm(true);
    try {
      const res = await fetch(`/api/map/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) {
        onShowToast('Pencarian lokasi gratis OpenStreetMap sedang sibuk.');
        return;
      }
      const data = (await res.json()) as { results?: NominatimSearchResult[] };
      const list = Array.isArray(data.results) ? data.results : [];
      setOsmResults(list);
      if (list.length > 0 && exploreMapRef.current) {
        exploreMapRef.current.flyTo([list[0].lat, list[0].lng], 14, { duration: 0.7 });
      }
    } catch {
      onShowToast('Gagal terhubung ke pencarian lokasi OpenStreetMap.');
    } finally {
      setIsSearchingOsm(false);
    }
  };

  const fetchDrivingRoute = useCallback(
    async (
      originLat: number,
      originLng: number,
      target: NavigationTarget,
      isFallbackOrigin = false,
      modeOverride?: TravelMode
    ) => {
      const modeToUse = modeOverride ?? activeTravelMode;
      if (isLoadingRouteRef.current) return;
      isLoadingRouteRef.current = true;
      lastRouteFetchAtRef.current = Date.now();
      setIsLoadingRoute(true);
      try {
        const res = await fetch(
          `/api/map/route?fromLat=${originLat}&fromLng=${originLng}&toLat=${target.lat}&toLng=${target.lng}&mode=${encodeURIComponent(modeToUse)}`
        );
        if (!res.ok) return;
        const data = (await res.json()) as DrivingRouteData;
        if (Array.isArray(data.coords) && data.coords.length > 0) {
          setNavRoute(data);
          lastRoutedOriginRef.current = { lat: originLat, lng: originLng };
          usedFallbackOriginRef.current = isFallbackOrigin;
          if (data.steps?.[0]?.instruction) {
            speakIndonesianGuidance(data.steps[0].instruction);
          }
        }
      } catch {
        // Non-fatal
      } finally {
        isLoadingRouteRef.current = false;
        setIsLoadingRoute(false);
      }
    },
    [activeTravelMode, speakIndonesianGuidance]
  );

  const handleSelectTravelMode = useCallback(
    (nextMode: TravelMode) => {
      setActiveTravelMode(nextMode);
      onChangeTravelMode?.(nextMode);
      if (isDrivingNavOpen && navTarget) {
        const originLat = gpsCoordsRef.current?.lat ?? mapSettings.defaultCenterLat;
        const originLng = gpsCoordsRef.current?.lng ?? mapSettings.defaultCenterLng;
        const isFallback = !gpsCoordsRef.current;
        isLoadingRouteRef.current = false;
        void fetchDrivingRoute(originLat, originLng, navTarget, isFallback, nextMode);
      }
    },
    [
      fetchDrivingRoute,
      isDrivingNavOpen,
      mapSettings.defaultCenterLat,
      mapSettings.defaultCenterLng,
      navTarget,
      onChangeTravelMode,
    ]
  );

  const handleStartDrivingNavigation = useCallback(
    async (target: NavigationTarget, modeOverride?: TravelMode) => {
      if (!mapSettings.enableDrivingNavigation) {
        onShowToast('Fitur navigasi berkendara sedang dinonaktifkan oleh Admin.');
        return;
      }
      primeWakeLockFromGesture();
      const modeForRoute = modeOverride ?? activeTravelMode;
      if (modeOverride && modeOverride !== activeTravelMode) {
        setActiveTravelMode(modeOverride);
        onChangeTravelMode?.(modeOverride);
      }

      setNavTarget(target);
      setNavRoute(null);
      hasArrivedRef.current = false;
      setHasArrivedNotice(false);
      setFollowUserInNav(true);
      lastSpokenStepRef.current = '';
      lastRouteFetchAtRef.current = 0;
      usedFallbackOriginRef.current = false;
      setIsDrivingNavOpen(true);

      // CRITICAL: Request GPS & Compass BEFORE requestFullscreen() so user-gesture & permission prompts are not blocked
      void requestDeviceCompass();
      const gpsFixPromise = requestDeviceGps(false);

      try {
        if (navShellRef.current?.requestFullscreen) {
          await navShellRef.current.requestFullscreen();
        } else if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
          await document.documentElement.requestFullscreen();
        }
      } catch {
        // Fullscreen CSS overlay covers viewport cleanly either way
      }
      primeWakeLockFromGesture();

      const livePos = await gpsFixPromise;
      const hasGpsOrigin = Boolean(livePos || gpsCoordsRef.current);
      const originLat = livePos?.lat ?? gpsCoordsRef.current?.lat ?? mapSettings.defaultCenterLat;
      const originLng = livePos?.lng ?? gpsCoordsRef.current?.lng ?? mapSettings.defaultCenterLng;
      await fetchDrivingRoute(originLat, originLng, target, !hasGpsOrigin, modeForRoute);
    },
    [
      activeTravelMode,
      fetchDrivingRoute,
      mapSettings.defaultCenterLat,
      mapSettings.defaultCenterLng,
      mapSettings.enableDrivingNavigation,
      onChangeTravelMode,
      onShowToast,
      requestDeviceCompass,
      requestDeviceGps,
    ]
  );

  const handleExitDrivingNavigation = useCallback(() => {
    setIsDrivingNavOpen(false);
    setNavTarget(null);
    setNavRoute(null);
    hasArrivedRef.current = false;
    setHasArrivedNotice(false);
    usedFallbackOriginRef.current = false;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
    try {
      if (document.fullscreenElement && document.exitFullscreen) {
        void document.exitFullscreen();
      }
    } catch {
      // Ignore
    }
    window.setTimeout(() => {
      exploreMapRef.current?.invalidateSize({ pan: false });
    }, 120);
  }, []);

  // Initialize Full-Screen Driving Navigation Leaflet map using Admin's selected tile style
  useEffect(() => {
    if (!isDrivingNavOpen || !navMapElRef.current || navMapRef.current) return;

    const currentGps = gpsCoordsRef.current;
    const initialCenter: [number, number] = currentGps
      ? [currentGps.lat, currentGps.lng]
      : navTarget
        ? [navTarget.lat, navTarget.lng]
        : [mapSettings.defaultCenterLat, mapSettings.defaultCenterLng];

    const map = L.map(navMapElRef.current, {
      center: initialCenter,
      zoom:
        currentGps && currentGps.speedKmh >= activeTravelModeMeta.speedThresholdKmh
          ? activeTravelModeMeta.movingZoom
          : activeTravelModeMeta.baseZoom,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      zoomControl: false,
    });
    lastAutoZoomAppliedRef.current = null;

    const provider = MAP_TILE_PROVIDERS[adminNavTileStyle] || MAP_TILE_PROVIDERS.carto_voyager;
    navTileRef.current = L.tileLayer(provider.urlTemplate, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);

    navRouteLayerRef.current = L.layerGroup().addTo(map);
    navUserLayerRef.current = L.layerGroup().addTo(map);
    navMapRef.current = map;

    map.on('dragstart', () => {
      setFollowUserInNav(false);
    });

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined' && navMapElRef.current) {
      resizeObserver = new ResizeObserver(() => {
        map.invalidateSize({ pan: false });
      });
      resizeObserver.observe(navMapElRef.current);
    }

    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize({ pan: false });
    }, 150);

    return () => {
      window.clearTimeout(resizeTimer);
      resizeObserver?.disconnect();
      map.remove();
      navMapRef.current = null;
      navTileRef.current = null;
      navRouteLayerRef.current = null;
      navUserLayerRef.current = null;
      lastAutoZoomAppliedRef.current = null;
    };
  }, [isDrivingNavOpen]);

  // Dynamically sync Navigation map tiles whenever Admin changes mapSettings.tileStyle
  useEffect(() => {
    const map = navMapRef.current;
    if (!isDrivingNavOpen || !map) return;
    if (navTileRef.current) {
      map.removeLayer(navTileRef.current);
    }
    const provider = MAP_TILE_PROVIDERS[adminNavTileStyle] || MAP_TILE_PROVIDERS.carto_voyager;
    navTileRef.current = L.tileLayer(provider.urlTemplate, {
      attribution: provider.attribution,
      maxZoom: provider.maxZoom,
    }).addTo(map);
  }, [adminNavTileStyle, isDrivingNavOpen]);

  // Draw Driving Navigation route polyline and destination marker without GPS flicker
  useEffect(() => {
    if (!isDrivingNavOpen || !navMapRef.current || !navRouteLayerRef.current || !navTarget) return;

    const layer = navRouteLayerRef.current;
    layer.clearLayers();

    if (navRoute && navRoute.coords.length > 1) {
      L.polyline(navRoute.coords, {
        color: adminNavTileStyle === 'carto_dark' ? '#0284C7' : '#0369A1',
        weight: 10,
        opacity: 0.48,
        lineJoin: 'round',
      }).addTo(layer);

      L.polyline(navRoute.coords, {
        color: adminNavTileStyle === 'carto_dark' ? '#38BDF8' : '#0EA5E9',
        weight: 5,
        opacity: 0.98,
        lineJoin: 'round',
      }).addTo(layer);

      if (!gpsCoordsRef.current) {
        const bounds = L.latLngBounds(navRoute.coords);
        navMapRef.current.fitBounds(bounds, { padding: [70, 70] });
      }
    }

    L.marker([navTarget.lat, navTarget.lng], {
      icon: createPinDivIcon('#DC2626', true, navTarget.title),
    }).addTo(layer);
  }, [adminNavTileStyle, isDrivingNavOpen, navRoute, navTarget]);

  // Update Driving Navigation live GPS puck, arrival state, and smart off-route rerouting
  useEffect(() => {
    if (!isDrivingNavOpen || !navMapRef.current || !navUserLayerRef.current || !navTarget) return;

    const userLayer = navUserLayerRef.current;
    userLayer.clearLayers();

    if (!gpsCoords) return;

    if (gpsCoords.accuracyM > 0) {
      L.circle([gpsCoords.lat, gpsCoords.lng], {
        radius: Math.min(Math.max(gpsCoords.accuracyM, 12), 250),
        color: '#2563EB',
        weight: 1,
        opacity: 0.35,
        fillColor: '#3B82F6',
        fillOpacity: 0.14,
        interactive: false,
      }).addTo(userLayer);
    }

    const activeHeading = compassHeadingRef.current ?? gpsCoords.heading ?? 0;
    L.marker([gpsCoords.lat, gpsCoords.lng], {
      icon: createUserGpsDivIcon(activeHeading, true),
      interactive: false,
    }).addTo(userLayer);

    if (followUserInNav) {
      const provider = MAP_TILE_PROVIDERS[adminNavTileStyle] || MAP_TILE_PROVIDERS.carto_voyager;
      const desiredZoom = isNavVehicleMoving
        ? Math.min(
            gpsCoords.speedKmh >= 70
              ? Math.max(17.25, activeTravelModeMeta.movingZoom - 0.5)
              : activeTravelModeMeta.movingZoom,
            provider.maxZoom
          )
        : Math.min(activeTravelModeMeta.baseZoom, provider.maxZoom);

      if (lastAutoZoomAppliedRef.current !== desiredZoom) {
        lastAutoZoomAppliedRef.current = desiredZoom;
        zoomAnimUntilRef.current = Date.now() + 900;
        navMapRef.current.flyTo([gpsCoords.lat, gpsCoords.lng], desiredZoom, {
          duration: 0.75,
          easeLinearity: 0.35,
        });
      } else if (Date.now() >= zoomAnimUntilRef.current) {
        navMapRef.current.panTo([gpsCoords.lat, gpsCoords.lng], {
          animate: true,
          duration: 0.4,
        });
      }
    }

    const distToDest = haversineMeters(gpsCoords.lat, gpsCoords.lng, navTarget.lat, navTarget.lng);
    if (distToDest <= 35 && !hasArrivedRef.current) {
      hasArrivedRef.current = true;
      setHasArrivedNotice(true);
      speakIndonesianGuidance(`Anda telah tiba di ${navTarget.title}`);
      return;
    }

    // If initial route used map default center while GPS was pending, reroute immediately from real GPS
    if (usedFallbackOriginRef.current && !isLoadingRouteRef.current) {
      void fetchDrivingRoute(gpsCoords.lat, gpsCoords.lng, navTarget, false);
      return;
    }

    // Re-route only when actually off-route (> 65m from path) with 10s cooldown
    if (
      !hasArrivedRef.current &&
      !isLoadingRouteRef.current &&
      navRoute &&
      navRoute.coords.length > 1 &&
      Date.now() - lastRouteFetchAtRef.current >= 10000
    ) {
      const offRouteMeters = minDistanceToRouteMeters(gpsCoords.lat, gpsCoords.lng, navRoute.coords);
      if (offRouteMeters > 65) {
        void fetchDrivingRoute(gpsCoords.lat, gpsCoords.lng, navTarget, false);
      }
    }
  }, [
    activeTravelModeMeta,
    adminNavTileStyle,
    fetchDrivingRoute,
    followUserInNav,
    gpsCoords,
    isDrivingNavOpen,
    isNavVehicleMoving,
    navRoute,
    navTarget,
    speakIndonesianGuidance,
  ]);

  const activeNavStepInfo = useMemo(() => {
    if (!navRoute || navRoute.steps.length === 0) return null;
    if (!gpsCoords || navRoute.steps.length === 1) {
      return {
        step: navRoute.steps[0],
        distanceToManeuverMeters: navRoute.steps[0].distanceMeters,
      };
    }

    let closestIdx = 0;
    let closestDist = Infinity;
    navRoute.steps.forEach((step, idx) => {
      const d = haversineMeters(gpsCoords.lat, gpsCoords.lng, step.lat, step.lng);
      if (d < closestDist) {
        closestDist = d;
        closestIdx = idx;
      }
    });

    const nextIdx = Math.min(navRoute.steps.length - 1, closestIdx + (closestDist < 30 ? 1 : 0));
    const step = navRoute.steps[nextIdx];
    const distToNext = haversineMeters(gpsCoords.lat, gpsCoords.lng, step.lat, step.lng);
    return {
      step,
      distanceToManeuverMeters: nextIdx === closestIdx ? step.distanceMeters : Math.round(distToNext),
    };
  }, [gpsCoords, navRoute]);

  useEffect(() => {
    if (!isDrivingNavOpen || hasArrivedNotice) return;
    if (activeNavStepInfo?.step?.instruction) {
      speakIndonesianGuidance(activeNavStepInfo.step.instruction);
    }
  }, [activeNavStepInfo?.step?.instruction, hasArrivedNotice, isDrivingNavOpen, speakIndonesianGuidance]);

  const liveRemainingDistanceMeters = useMemo(() => {
    if (!navTarget) return 0;
    if (gpsCoords) {
      const straight = haversineMeters(gpsCoords.lat, gpsCoords.lng, navTarget.lat, navTarget.lng);
      if (!navRoute) return straight;
      return Math.max(straight, Math.min(navRoute.distanceMeters, straight * 1.25));
    }
    return navRoute?.distanceMeters ?? 0;
  }, [gpsCoords, navRoute, navTarget]);

  const liveRemainingDurationSeconds = useMemo(() => {
    if (!navRoute || navRoute.distanceMeters <= 0) {
      return Math.max(60, Math.round(liveRemainingDistanceMeters / 9.5));
    }
    const ratio = Math.min(1.2, Math.max(0.02, liveRemainingDistanceMeters / navRoute.distanceMeters));
    return Math.max(30, Math.round(navRoute.durationSeconds * ratio));
  }, [liveRemainingDistanceMeters, navRoute]);

  const openComposerWithCoords = useCallback(
    async (lat: number, lng: number, prefillTitle?: string, prefillAddr?: string) => {
      if (!mapSettings.allowPublicFavorites) {
        onShowToast('Posting lokasi favorit publik sedang dinonaktifkan oleh Admin.');
        return;
      }
      setComposerError('');
      setDraftLat(lat);
      setDraftLng(lng);
      setDraftTitle(prefillTitle || '');
      setDraftAddress(prefillAddr || '');
      setDraftDescription('');
      setDraftImageDataUrl('');
      setIsComposerOpen(true);
      if (!prefillAddr) {
        await reverseGeocodeCoords(lat, lng);
      }
    },
    [mapSettings.allowPublicFavorites, onShowToast, reverseGeocodeCoords]
  );

  // Execute incoming Elora destination coordinate / navigation command
  useEffect(() => {
    if (!eloraMapCommand || eloraMapCommand.id === lastEloraMapCmdIdRef.current) return;
    lastEloraMapCmdIdRef.current = eloraMapCommand.id;

    hasUserInteractedExploreRef.current = true;
    const matchedFav = favoriteLocations.find(
      (f) =>
        Math.abs(f.lat - eloraMapCommand.lat) < 0.00015 &&
        Math.abs(f.lng - eloraMapCommand.lng) < 0.00015
    );
    if (matchedFav) {
      setSelectedSpotId(matchedFav.id);
      setPickedPoint(null);
    } else {
      setSelectedSpotId(null);
      setPickedPoint({
        lat: eloraMapCommand.lat,
        lng: eloraMapCommand.lng,
        title: eloraMapCommand.title,
        address: eloraMapCommand.address,
      });
    }

    if (exploreMapRef.current) {
      exploreMapRef.current.flyTo([eloraMapCommand.lat, eloraMapCommand.lng], 15, {
        duration: 0.7,
      });
    }

    if (eloraMapCommand.travelMode) {
      setActiveTravelMode(eloraMapCommand.travelMode);
      onChangeTravelMode?.(eloraMapCommand.travelMode);
    }

    if (eloraMapCommand.startNavigation) {
      void handleStartDrivingNavigation(
        {
          title: eloraMapCommand.title,
          address: eloraMapCommand.address,
          lat: eloraMapCommand.lat,
          lng: eloraMapCommand.lng,
        },
        eloraMapCommand.travelMode
      );
    }
  }, [
    eloraMapCommand,
    favoriteLocations,
    handleStartDrivingNavigation,
    onChangeTravelMode,
  ]);

  // Execute incoming Elora Peta feature triggers (GPS, Kompas, Posting Lokasi)
  useEffect(() => {
    if (!eloraFeatureCommand || eloraFeatureCommand.id === lastEloraFeatureCmdIdRef.current) {
      return;
    }
    lastEloraFeatureCmdIdRef.current = eloraFeatureCommand.id;

    if (eloraFeatureCommand.feature === 'activate_gps') {
      void requestDeviceCompass();
      void requestDeviceGps(true);
    } else if (eloraFeatureCommand.feature === 'activate_compass') {
      void requestDeviceCompass();
    } else if (eloraFeatureCommand.feature === 'open_favorite_composer') {
      const center = exploreMapRef.current?.getCenter();
      const lat =
        pickedPoint?.lat ??
        gpsCoordsRef.current?.lat ??
        center?.lat ??
        mapSettings.defaultCenterLat;
      const lng =
        pickedPoint?.lng ??
        gpsCoordsRef.current?.lng ??
        center?.lng ??
        mapSettings.defaultCenterLng;
      void openComposerWithCoords(lat, lng, pickedPoint?.title, pickedPoint?.address);
    }
  }, [
    eloraFeatureCommand,
    mapSettings.defaultCenterLat,
    mapSettings.defaultCenterLng,
    openComposerWithCoords,
    pickedPoint,
    requestDeviceCompass,
    requestDeviceGps,
  ]);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setComposerError('');
    setIsUploadingPhoto(true);
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setDraftImageDataUrl(dataUrl);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Gagal memproses foto lokasi.');
    } finally {
      setIsUploadingPhoto(false);
    }
  };

  const handleSubmitFavoriteLocation = async (e: React.FormEvent) => {
    e.preventDefault();
    setComposerError('');
    const title = draftTitle.trim();
    const desc = draftDescription.trim();
    const addr = draftAddress.trim() || `${draftLat.toFixed(5)}, ${draftLng.toFixed(5)}`;
    if (!title) {
      setComposerError('Nama lokasi favorit wajib diisi.');
      return;
    }
    if (!desc) {
      setComposerError('Ceritakan singkat mengapa lokasi ini nyaman atau layak dikunjungi.');
      return;
    }

    setIsPostingFavorite(true);
    try {
      const modCheck = await moderateTextViaServer(`${title} ${desc} ${addr}`, 'map_location');
      if (!modCheck.allowed) {
        setComposerError(modCheck.reason || 'Konten lokasi perlu disesuaikan agar tetap ramah dan aman.');
        return;
      }

      await onCreateFavoriteLocation({
        authorId: currentUser.uid || 'guest',
        authorName: currentUser.displayName || 'Sahabat Lunea',
        title,
        category: draftCategory,
        description: desc,
        address: addr,
        lat: draftLat,
        lng: draftLng,
        imageDataUrl: draftImageDataUrl || undefined,
      });

      setIsComposerOpen(false);
      onShowToast('Lokasi favorit berhasil dibagikan ke peta publik!');
      if (exploreMapRef.current) {
        exploreMapRef.current.flyTo([draftLat, draftLng], 15, { duration: 0.7 });
      }
    } finally {
      setIsPostingFavorite(false);
    }
  };

  const selectedFavorite = useMemo(
    () => favoriteLocations.find((loc) => loc.id === selectedSpotId) || null,
    [favoriteLocations, selectedSpotId]
  );

  if (!mapSettings.enabled) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-gutter-md px-4 py-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-light-outline-variant bg-light-surface-container text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface-container dark:text-dark-on-surface"
            aria-label="Kembali"
          >
            <MaterialIcon name="arrow_back" size={20} />
          </button>
          <div>
            <h1 className="font-heading text-heading-md font-bold text-light-on-surface dark:text-dark-on-surface">
              Peta Lunea Open-Source
            </h1>
          </div>
        </div>
        <div className="rounded-3xl border border-light-outline-variant bg-light-surface-container-low p-6 text-center dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
          <MaterialIcon name="map" size={42} className="mx-auto mb-3 text-light-primary dark:text-dark-primary" />
          <h2 className="font-heading text-heading-sm font-bold text-light-on-surface dark:text-dark-on-surface">
            Fitur Peta Sedang Dinonaktifkan
          </h2>
          <p className="mt-2 font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Admin sedang menonaktifkan sementara fitur Peta Open-Source Lunea.
          </p>
          {isAdmin && onOpenAdminMapSettings && (
            <button
              type="button"
              onClick={onOpenAdminMapSettings}
              className="mt-4 inline-flex h-11 items-center gap-2 rounded-xl bg-light-primary px-5 font-body text-label-lg font-bold text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary"
            >
              <MaterialIcon name="tune" size={18} />
              <span>Buka Pengaturan Peta Admin</span>
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-3 px-2.5 pb-24 pt-2.5 sm:gap-4 sm:px-4 md:px-6 md:pb-10">
      {/* Header Bar */}
      <header className="flex items-center justify-between gap-2 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 px-3 py-2.5 shadow-card backdrop-blur-md dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95 sm:px-4 sm:py-3">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-light-outline-variant bg-light-surface text-light-on-surface transition-colors hover:bg-light-surface-container dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface"
            aria-label="Kembali"
          >
            <MaterialIcon name="arrow_back" size={20} />
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <MaterialIcon name="favorite" filled size={18} className="shrink-0 text-rose-500" />
              <h1 className="truncate font-heading text-title-md font-bold text-light-on-surface dark:text-dark-on-surface sm:text-heading-sm md:text-heading-md">
                Peta Hati Lunea
              </h1>
            </div>
            <p className="hidden font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant lg:block">
              Peta open-source gratis (OpenStreetMap), lokasi favorit publik &amp; navigasi berkendara
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => {
              void requestDeviceCompass();
              void requestDeviceGps(true);
            }}
            aria-label={
              gpsStatus === 'requesting'
                ? 'Mengaktifkan GPS'
                : gpsStatus === 'granted'
                  ? compassStatus === 'active'
                    ? 'GPS & Kompas Aktif'
                    : 'GPS Aktif'
                  : 'Aktifkan GPS & Kompas'
            }
            title={
              gpsStatus === 'requesting'
                ? 'Mengaktifkan GPS...'
                : gpsStatus === 'granted'
                  ? compassStatus === 'active'
                    ? 'GPS & Kompas Aktif'
                    : 'GPS Aktif'
                  : 'Aktifkan GPS & Kompas'
            }
            className={`inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border font-body text-label-md font-bold transition-colors md:w-auto md:px-3.5 ${
              gpsStatus === 'granted'
                ? 'border-sky-500/60 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-200'
                : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface'
            }`}
          >
            <MaterialIcon
              name={
                gpsStatus === 'requesting'
                  ? 'gps_not_fixed'
                  : gpsStatus === 'granted'
                    ? 'my_location'
                    : 'gps_fixed'
              }
              size={19}
              className={gpsStatus === 'granted' ? 'text-sky-600 dark:text-sky-300' : ''}
            />
            <span className="hidden whitespace-nowrap md:inline">
              {gpsStatus === 'requesting'
                ? 'GPS...'
                : gpsStatus === 'granted'
                  ? compassStatus === 'active'
                    ? 'GPS & Kompas'
                    : 'GPS Aktif'
                  : 'GPS & Kompas'}
            </span>
          </button>

          {mapSettings.allowPublicFavorites && (
            <button
              type="button"
              onClick={async () => {
                const center = exploreMapRef.current?.getCenter();
                const lat = pickedPoint?.lat ?? gpsCoords?.lat ?? center?.lat ?? mapSettings.defaultCenterLat;
                const lng = pickedPoint?.lng ?? gpsCoords?.lng ?? center?.lng ?? mapSettings.defaultCenterLng;
                await openComposerWithCoords(lat, lng, pickedPoint?.title, pickedPoint?.address);
              }}
              aria-label="Posting Lokasi Favorit"
              title="Posting Lokasi Favorit"
              className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl bg-light-primary font-body text-label-md font-bold text-light-on-primary shadow-sm transition-transform active:scale-[0.98] dark:bg-dark-primary dark:text-dark-on-primary md:w-auto md:px-3.5"
            >
              <MaterialIcon name="add_location_alt" size={19} />
              <span className="hidden whitespace-nowrap md:inline">Posting Lokasi</span>
            </button>
          )}

          {isAdmin && onOpenAdminMapSettings && (
            <button
              type="button"
              onClick={onOpenAdminMapSettings}
              aria-label="Pengaturan Peta Admin"
              title="Pengaturan Peta Admin"
              className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-50 font-body text-label-md font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200 lg:w-auto lg:px-3"
            >
              <MaterialIcon name="tune" size={19} />
              <span className="hidden whitespace-nowrap lg:inline">Atur Peta</span>
            </button>
          )}

          {onOpenGlobalSettings && (
            <button
              type="button"
              onClick={() => onOpenGlobalSettings('gps')}
              aria-label="Pengaturan Global, GPS & Bluetooth"
              title="Pengaturan Global, GPS & Bluetooth"
              className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-light-outline-variant bg-light-surface font-body text-label-md font-bold text-light-on-surface hover:border-sky-500 dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface lg:w-auto lg:px-3"
            >
              <MaterialIcon name="settings_suggest" size={19} className="text-sky-600 dark:text-sky-300" />
              <span className="hidden whitespace-nowrap lg:inline">Global &amp; BT</span>
            </button>
          )}
        </div>
      </header>

      {isGuestMode && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-sky-300/60 bg-sky-50/90 px-4 py-2.5 text-body-xs text-sky-900 dark:border-sky-800/60 dark:bg-sky-950/40 dark:text-sky-100">
          <MaterialIcon name="info" size={18} className="shrink-0 text-sky-600 dark:text-sky-300" />
          <span>
            Mode tamu aktif: Anda dapat mencari tempat, menggunakan navigasi berkendara, dan menandai lokasi favorit langsung dari sini.
          </span>
        </div>
      )}

      {/* Search + Filters */}
      <section className="flex flex-col gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 p-3 shadow-sm dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95 sm:gap-3 sm:p-3.5">
        <form onSubmit={(e) => void handleSearchOsm(e)} className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <MaterialIcon
                name="search"
                size={20}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-light-on-surface-variant dark:text-dark-on-surface-variant"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  const next = e.target.value;
                  setSearchQuery(next);
                  if (!next.trim()) {
                    setOsmResults([]);
                  }
                }}
                placeholder="Cari lokasi, tempat, atau alamat..."
                className="h-11 w-full rounded-xl border border-light-outline-variant bg-light-surface pl-10 pr-3 font-body text-body-md text-light-on-surface outline-none focus:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface"
              />
            </div>
            <button
              type="submit"
              disabled={isSearchingOsm}
              aria-label={isSearchingOsm ? 'Mencari di peta' : 'Cari di Peta'}
              title="Cari di Peta"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-sky-600 font-body text-label-md font-bold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 sm:w-auto sm:px-4"
            >
              <MaterialIcon name={isSearchingOsm ? 'hourglass_top' : 'travel_explore'} size={19} />
              <span className="hidden whitespace-nowrap sm:inline">
                {isSearchingOsm ? 'Mencari...' : 'Cari di Peta'}
              </span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <select
              aria-label="Gaya Tampilan Peta"
              value={activeTileStyle}
              onChange={(e) => setActiveTileStyle(e.target.value as OpenSourceMapTileStyle)}
              className="h-10 min-w-0 flex-1 rounded-xl border border-light-outline-variant bg-light-surface px-2.5 font-body text-label-md font-medium text-light-on-surface outline-none dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface sm:h-11 sm:flex-none sm:px-3"
            >
              {Object.values(MAP_TILE_PROVIDERS).map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </select>

            <div className="flex shrink-0 items-center gap-1 rounded-xl border border-light-outline-variant bg-light-surface p-1 dark:border-dark-outline-variant dark:bg-dark-surface sm:hidden">
              {(
                [
                  { id: 'terbaru', label: 'Terbaru', icon: 'schedule' },
                  { id: 'terdekat', label: 'Terdekat', icon: 'near_me' },
                  { id: 'populer', label: 'Populer', icon: 'favorite' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={`Urutkan ${opt.label}`}
                  title={`Urutkan ${opt.label}`}
                  onClick={() => {
                    setSortMode(opt.id);
                    if (opt.id === 'terdekat' && !gpsCoords) {
                      void requestDeviceGps(false);
                    }
                  }}
                  className={`flex h-8 w-9 items-center justify-center rounded-lg transition-colors ${
                    sortMode === opt.id
                      ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  <MaterialIcon name={opt.icon} size={17} />
                </button>
              ))}
            </div>
          </div>
        </form>

        {/* Category Filter Buttons & Desktop Sort */}
        <div className="flex items-center justify-between gap-2">
          <div className="no-scrollbar flex flex-1 items-center gap-1.5 overflow-x-auto sm:flex-wrap">
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              aria-label={`Semua kategori (${favoriteLocations.length})`}
              title={`Semua (${favoriteLocations.length})`}
              className={`inline-flex h-10 w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border font-body text-label-md font-bold transition-colors sm:w-auto sm:px-3 ${
                selectedCategory === 'Semua'
                  ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant bg-light-surface text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface'
              }`}
            >
              <MaterialIcon name="layers" size={18} />
              <span className="hidden sm:inline">Semua ({favoriteLocations.length})</span>
            </button>

            {FAVORITE_LOCATION_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  aria-label={cat.label}
                  title={cat.label}
                  className={`inline-flex h-10 w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border font-body text-label-md font-medium transition-colors sm:w-auto sm:px-3 ${
                    active
                      ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface-variant'
                  }`}
                >
                  <MaterialIcon name={cat.icon} size={18} />
                  <span className="hidden sm:inline">{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="hidden shrink-0 items-center gap-1 rounded-xl border border-light-outline-variant bg-light-surface p-1 dark:border-dark-outline-variant dark:bg-dark-surface sm:flex">
            {(
              [
                { id: 'terbaru', label: 'Terbaru' },
                { id: 'terdekat', label: 'Terdekat' },
                { id: 'populer', label: 'Populer' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSortMode(opt.id);
                  if (opt.id === 'terdekat' && !gpsCoords) {
                    void requestDeviceGps(false);
                  }
                }}
                className={`h-8 whitespace-nowrap rounded-lg px-2.5 font-body text-label-sm font-bold transition-colors ${
                  sortMode === opt.id
                    ? 'bg-light-primary text-light-on-primary dark:bg-dark-primary dark:text-dark-on-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Split View: Interactive Map + Public Spots & Search Results */}
      <div className="grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-12">
        {/* Map Viewport */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="relative isolate z-0 h-[46vh] min-h-[300px] w-full overflow-hidden rounded-2xl border border-light-outline-variant bg-slate-200 shadow-card dark:border-dark-outline-variant dark:bg-slate-800 sm:h-[52vh] sm:rounded-3xl lg:h-[62vh]">
            <div ref={exploreMapElRef} className="h-full w-full" />

            {/* Top Floating Map Hint (Desktop/Tablet) & Compact GPS Status */}
            <div className="pointer-events-none absolute left-2.5 right-2.5 top-2.5 z-[1050] flex items-center justify-end gap-2 sm:left-3 sm:right-3 sm:top-3 sm:justify-between">
              <div className="pointer-events-auto hidden items-center gap-2 rounded-xl bg-slate-900/80 px-3 py-1.5 text-label-sm font-medium text-white backdrop-blur-md sm:inline-flex">
                <MaterialIcon name="touch_app" size={16} className="text-sky-300" />
                <span>Ketuk peta untuk memilih titik tujuan atau posting lokasi favorit</span>
              </div>
              {gpsStatus === 'granted' && gpsCoords ? (
                <button
                  type="button"
                  onClick={() => void requestDeviceGps(true)}
                  aria-label={`GPS Aktif (±${gpsCoords.accuracyM || 15} m)`}
                  className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl bg-emerald-600/90 px-2.5 text-label-sm font-bold text-white shadow-md backdrop-blur-md sm:px-3"
                >
                  <MaterialIcon name="my_location" size={15} />
                  <span className="tabular-nums sm:hidden">±{gpsCoords.accuracyM || 15}m</span>
                  <span className="hidden tabular-nums sm:inline">GPS Aktif (±{gpsCoords.accuracyM || 15} m)</span>
                </button>
              ) : gpsStatus !== 'requesting' ? (
                <button
                  type="button"
                  onClick={() => void requestDeviceGps(true)}
                  aria-label="Aktifkan GPS"
                  className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-600 px-2.5 text-label-sm font-bold text-white shadow-md sm:px-3"
                >
                  <MaterialIcon name="location_off" size={16} />
                  <span className="sm:hidden">GPS</span>
                  <span className="hidden sm:inline">Aktifkan GPS</span>
                </button>
              ) : (
                <div className="pointer-events-auto inline-flex h-9 items-center gap-1.5 rounded-xl bg-sky-700/90 px-2.5 text-label-sm font-bold text-white shadow-md backdrop-blur-md sm:px-3">
                  <MaterialIcon name="gps_not_fixed" size={15} />
                  <span className="sm:hidden">GPS...</span>
                  <span className="hidden sm:inline">Mencari GPS...</span>
                </div>
              )}
            </div>

            {/* Selected Location Quick Floating Action Card */}
            {(selectedFavorite || pickedPoint) && (
              <div className="absolute bottom-2.5 left-2.5 right-2.5 z-[1050] rounded-2xl border border-light-outline-variant bg-light-surface/95 p-2.5 shadow-xl backdrop-blur-md dark:border-dark-outline-variant dark:bg-dark-surface/95 sm:bottom-3 sm:left-3 sm:right-14 sm:p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    {selectedFavorite?.imageDataUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setPreviewSpotPhoto({
                            src: selectedFavorite.imageDataUrl!,
                            title: selectedFavorite.title,
                          })
                        }
                        className="h-11 w-11 shrink-0 overflow-hidden rounded-xl border border-light-outline-variant dark:border-dark-outline-variant sm:h-12 sm:w-12"
                        aria-label={`Perbesar foto ${selectedFavorite.title}`}
                      >
                        <img
                          src={selectedFavorite.imageDataUrl}
                          alt={selectedFavorite.title}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    )}
                    <div className="min-w-0">
                      <p className="truncate font-heading text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface sm:text-title-sm">
                        {selectedFavorite ? selectedFavorite.title : pickedPoint?.title}
                      </p>
                      <p className="mt-0.5 line-clamp-1 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {selectedFavorite ? selectedFavorite.address : pickedPoint?.address}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpotId(null);
                      setPickedPoint(null);
                    }}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-light-on-surface-variant hover:bg-light-surface-container dark:text-dark-on-surface-variant"
                    aria-label="Tutup detail pin"
                  >
                    <MaterialIcon name="close" size={18} />
                  </button>
                </div>

                {/* Driving / Travel Mode Quick Selector */}
                <div className="mt-2 grid grid-cols-4 gap-1.5 sm:mt-2.5 sm:flex sm:flex-wrap sm:items-center">
                  <span className="mr-1 hidden font-body text-label-sm font-bold text-light-on-surface-variant dark:text-dark-on-surface-variant sm:inline">
                    Jenis Berkendara:
                  </span>
                  {TRAVEL_MODE_OPTIONS.map((modeOpt) => {
                    const selected = activeTravelMode === modeOpt.id;
                    return (
                      <button
                        key={modeOpt.id}
                        type="button"
                        onClick={() => handleSelectTravelMode(modeOpt.id)}
                        aria-label={`Mode ${modeOpt.label}`}
                        title={modeOpt.label}
                        className={`inline-flex h-10 items-center justify-center gap-1 rounded-xl border px-2 font-body text-label-sm font-bold transition-colors sm:h-8 sm:rounded-lg sm:px-2.5 ${
                          selected
                            ? 'border-sky-600 bg-sky-600 text-white'
                            : 'border-light-outline-variant bg-light-surface-container-low text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface'
                        }`}
                      >
                        <MaterialIcon name={modeOpt.icon} size={18} />
                        <span className="hidden whitespace-nowrap sm:inline">{modeOpt.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-2 flex items-center gap-2">
                  {mapSettings.enableDrivingNavigation && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleStartDrivingNavigation(
                          selectedFavorite
                            ? {
                                title: selectedFavorite.title,
                                address: selectedFavorite.address,
                                lat: selectedFavorite.lat,
                                lng: selectedFavorite.lng,
                                category: selectedFavorite.category,
                              }
                            : {
                                title: pickedPoint!.title,
                                address: pickedPoint!.address,
                                lat: pickedPoint!.lat,
                                lng: pickedPoint!.lng,
                              }
                        )
                      }
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-600 px-3 font-body text-label-md font-bold text-white shadow-sm hover:bg-sky-700 sm:flex-none sm:px-3.5"
                    >
                      <MaterialIcon name={activeTravelModeMeta.icon} size={18} />
                      <span className="sm:hidden">Navigasi</span>
                      <span className="hidden sm:inline">
                        Navigasi {activeTravelModeMeta.shortLabel} (Layar Penuh)
                      </span>
                    </button>
                  )}

                  {!selectedFavorite && pickedPoint && mapSettings.allowPublicFavorites && (
                    <button
                      type="button"
                      onClick={() =>
                        void openComposerWithCoords(
                          pickedPoint.lat,
                          pickedPoint.lng,
                          pickedPoint.title !== 'Titik Pilihan di Peta' ? pickedPoint.title : '',
                          pickedPoint.address
                        )
                      }
                      aria-label="Jadikan Lokasi Favorit Publik"
                      title="Jadikan Lokasi Favorit Publik"
                      className="inline-flex h-10 w-11 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-light-primary font-body text-label-md font-bold text-light-primary dark:border-dark-primary dark:text-dark-primary sm:w-auto sm:px-3"
                    >
                      <MaterialIcon name="add_location_alt" size={18} />
                      <span className="hidden sm:inline">Simpan Favorit</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {gpsErrorDetail && (
            <div className="flex items-center justify-between gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-50 px-3 py-2.5 text-body-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-100 sm:px-4 sm:py-3">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <MaterialIcon name="warning" size={18} className="shrink-0 text-amber-600" />
                <p className="line-clamp-2 font-semibold sm:line-clamp-none">{gpsErrorDetail}</p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {onOpenGlobalSettings && (
                  <button
                    type="button"
                    onClick={() => onOpenGlobalSettings('gps')}
                    aria-label="Pengaturan GPS"
                    title="Pengaturan GPS"
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl border border-amber-600/40 bg-white/80 text-label-sm font-bold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100 sm:w-auto sm:px-3"
                  >
                    <MaterialIcon name="settings_suggest" size={18} />
                    <span className="hidden whitespace-nowrap sm:inline">Pengaturan GPS</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => void requestDeviceGps(true)}
                  aria-label="Coba Lagi GPS"
                  title="Coba Lagi"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-amber-600 text-label-sm font-bold text-white sm:w-auto sm:px-3"
                >
                  <MaterialIcon name="refresh" size={18} />
                  <span className="hidden whitespace-nowrap sm:inline">Coba Lagi</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Public Favorite Locations + OSM Search Results Panel */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {osmResults.length > 0 && (
            <section className="rounded-2xl border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-800/60 dark:bg-amber-950/30">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h2 className="flex min-w-0 items-center gap-1.5 font-heading text-title-sm font-bold text-amber-950 dark:text-amber-100">
                  <MaterialIcon name="public" size={18} className="shrink-0" />
                  <span className="truncate sm:hidden">Hasil Peta ({osmResults.length})</span>
                  <span className="hidden truncate sm:inline">Hasil OpenStreetMap ({osmResults.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setOsmResults([])}
                  aria-label="Bersihkan hasil pencarian"
                  title="Bersihkan"
                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-amber-800 hover:bg-amber-200/50 dark:text-amber-200 sm:w-auto sm:px-2.5 sm:text-label-sm sm:font-bold"
                >
                  <MaterialIcon name="close" size={18} className="sm:hidden" />
                  <span className="hidden sm:inline">Bersihkan</span>
                </button>
              </div>
              <div className="flex max-h-56 flex-col gap-2 overflow-y-auto pr-1">
                {osmResults.map((place) => (
                  <div
                    key={place.id}
                    className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-white/95 p-2.5 dark:border-amber-900 dark:bg-dark-surface"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedSpotId(`osm-${place.id}`);
                        setPickedPoint({
                          lat: place.lat,
                          lng: place.lng,
                          title: place.title,
                          address: place.address,
                        });
                        exploreMapRef.current?.flyTo([place.lat, place.lng], 16, { duration: 0.7 });
                      }}
                      className="text-left"
                    >
                      <p className="truncate font-heading text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                        {place.title}
                      </p>
                      <p className="line-clamp-2 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {place.address}
                      </p>
                    </button>
                    <div className="flex items-center gap-2">
                      {mapSettings.enableDrivingNavigation && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleStartDrivingNavigation({
                              title: place.title,
                              address: place.address,
                              lat: place.lat,
                              lng: place.lng,
                            })
                          }
                          aria-label={`Mulai Navigasi ke ${place.title}`}
                          className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-600 px-3 text-label-sm font-bold text-white"
                        >
                          <MaterialIcon name={activeTravelModeMeta.icon} size={17} />
                          <span className="sm:hidden">Navigasi</span>
                          <span className="hidden sm:inline">Mulai Navigasi</span>
                        </button>
                      )}
                      {mapSettings.allowPublicFavorites && (
                        <button
                          type="button"
                          onClick={() =>
                            void openComposerWithCoords(place.lat, place.lng, place.title, place.address)
                          }
                          aria-label={`Simpan ${place.title} sebagai lokasi favorit`}
                          title="Posting Favorit"
                          className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-light-outline-variant text-label-sm font-bold text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface sm:w-auto sm:px-3"
                        >
                          <MaterialIcon name="bookmark_add" size={18} />
                          <span className="hidden sm:inline">Posting Favorit</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Community Favorite Locations List */}
          <section className="flex flex-col gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 p-3 dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95 sm:p-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="truncate font-heading text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                Lokasi Favorit ({filteredFavorites.length})
              </h2>
              <span className="shrink-0 font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {selectedCategory !== 'Semua' ? `${selectedCategory} · ` : ''}
                {sortMode === 'terdekat' ? 'Terdekat' : sortMode === 'populer' ? 'Populer' : 'Terbaru'}
              </span>
            </div>

            {filteredFavorites.length === 0 ? (
              <div className="rounded-xl border border-dashed border-light-outline-variant p-6 text-center dark:border-dark-outline-variant">
                <MaterialIcon name="location_searching" size={32} className="mx-auto mb-2 text-light-on-surface-variant dark:text-dark-on-surface-variant" />
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Belum ada lokasi favorit yang cocok dengan filter pencarianmu.
                </p>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5 lg:max-h-[54vh] lg:overflow-y-auto lg:pr-1">
                {filteredFavorites.map((loc) => {
                  const catMeta = FAVORITE_LOCATION_CATEGORIES.find((c) => c.id === loc.category);
                  const isActive = selectedSpotId === loc.id;
                  const canDelete = isAdmin || loc.isMine || loc.authorId === currentUser.uid;
                  return (
                    <article
                      key={loc.id}
                      className={`rounded-2xl border p-3 transition-colors ${
                        isActive
                          ? 'border-light-primary bg-light-primary-container/25 dark:border-dark-primary dark:bg-dark-primary-container/20'
                          : 'border-light-outline-variant bg-light-surface dark:border-dark-outline-variant dark:bg-dark-surface'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedSpotId(loc.id);
                            setPickedPoint(null);
                            exploreMapRef.current?.flyTo([loc.lat, loc.lng], 16, { duration: 0.7 });
                          }}
                          className="min-w-0 flex-1 text-left"
                        >
                          <div className="flex items-center gap-1.5 text-label-sm">
                            <span
                              className="inline-flex items-center gap-1 font-bold"
                              style={{ color: catMeta?.accentHex || '#2563EB' }}
                            >
                              <MaterialIcon name={catMeta?.icon || 'place'} size={14} />
                              <span>{loc.category}</span>
                            </span>
                            <span className="text-light-on-surface-variant/60 dark:text-dark-on-surface-variant/60" aria-hidden="true">
                              ·
                            </span>
                            <span className="font-body tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {formatDistanceLabel(loc.distanceMeters)}
                            </span>
                          </div>
                          <h3 className="mt-1 truncate font-heading text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                            {loc.title}
                          </h3>
                          <p className="mt-0.5 line-clamp-1 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {loc.address}
                          </p>
                        </button>

                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => onDeleteFavoriteLocation(loc.id)}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-950/40"
                            aria-label={`Hapus ${loc.title}`}
                          >
                            <MaterialIcon name="delete_outline" size={18} />
                          </button>
                        )}
                      </div>

                      {loc.imageDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewSpotPhoto({
                              src: loc.imageDataUrl!,
                              title: loc.title,
                            })
                          }
                          className="group relative mt-2 block w-full overflow-hidden rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60"
                          aria-label={`Lihat foto ${loc.title} ukuran penuh`}
                        >
                          <img
                            src={loc.imageDataUrl}
                            alt={loc.title}
                            className="h-32 w-full object-cover transition-transform duration-300 group-hover:scale-[1.02] sm:h-36"
                          />
                          <span className="absolute bottom-2 right-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs">
                            <MaterialIcon name="fullscreen" size={18} />
                          </span>
                        </button>
                      )}

                      <p className="mt-2 line-clamp-2 font-body text-body-xs text-light-on-surface dark:text-dark-on-surface sm:line-clamp-none sm:text-body-sm">
                        {loc.description}
                      </p>

                      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-light-outline-variant/60 pt-2 dark:border-dark-outline-variant/60">
                        <span className="min-w-0 truncate font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {loc.authorName} · {loc.createdAtLabel}
                        </span>
                        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteLocationLike(loc.id)}
                            aria-label={`Sukai ${loc.title} (${loc.likesCount})`}
                            className={`inline-flex h-10 items-center gap-1 rounded-xl border px-2.5 font-body text-label-sm font-bold tabular-nums transition-colors ${
                              loc.isLiked
                                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'border-light-outline-variant text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            <MaterialIcon name="favorite" filled={Boolean(loc.isLiked)} size={16} />
                            <span>{loc.likesCount}</span>
                          </button>

                          {mapSettings.enableDrivingNavigation && (
                            <button
                              type="button"
                              onClick={() =>
                                void handleStartDrivingNavigation({
                                  title: loc.title,
                                  address: loc.address,
                                  lat: loc.lat,
                                  lng: loc.lng,
                                  category: loc.category,
                                })
                              }
                              aria-label={`Navigasi ke ${loc.title}`}
                              title="Mulai Navigasi"
                              className="inline-flex h-10 w-10 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-600 font-body text-label-sm font-bold text-white hover:bg-sky-700 sm:w-auto sm:px-3"
                            >
                              <MaterialIcon name={activeTravelModeMeta.icon} size={18} />
                              <span className="hidden sm:inline">Navigasi</span>
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* Modal Posting Lokasi Favorit Publik */}
      {isComposerOpen && (
        <div
          className="fixed inset-0 z-[1200] flex items-end justify-center bg-slate-950/60 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Posting Lokasi Favorit Publik"
        >
          <form
            onSubmit={(e) => void handleSubmitFavoriteLocation(e)}
            className="flex max-h-[92vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-t-3xl border border-light-outline-variant bg-light-surface p-4 shadow-2xl dark:border-dark-outline-variant dark:bg-dark-surface sm:rounded-3xl sm:p-5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="truncate font-heading text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface sm:text-heading-sm">
                  Posting Lokasi Favorit
                </h2>
                <p className="line-clamp-2 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {mapSettings.moderationNotice}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-light-outline-variant text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface"
                aria-label="Tutup form lokasi favorit"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-xs dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
              <span className="min-w-0 truncate font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {draftLat.toFixed(5)}, {draftLng.toFixed(5)}
              </span>
              <button
                type="button"
                onClick={async () => {
                  const pos = await requestDeviceGps(false);
                  if (pos) {
                    setDraftLat(pos.lat);
                    setDraftLng(pos.lng);
                    await reverseGeocodeCoords(pos.lat, pos.lng);
                  }
                }}
                aria-label="Pakai GPS Sekarang"
                title="Pakai GPS Sekarang"
                className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-sky-600 px-3 font-bold text-white"
              >
                <MaterialIcon name="my_location" size={16} />
                <span className="sm:hidden">GPS</span>
                <span className="hidden sm:inline">Pakai GPS Sekarang</span>
              </button>
            </div>

            <label className="flex flex-col gap-1">
              <span className="font-body text-label-md font-bold text-light-on-surface dark:text-dark-on-surface">
                Nama Tempat / Spot Favorit
              </span>
              <input
                type="text"
                required
                maxLength={90}
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                placeholder="Misal: Taman Teduh Senja Menteng"
                className="h-11 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 font-body text-body-md text-light-on-surface outline-none focus:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-label-md font-bold text-light-on-surface dark:text-dark-on-surface">
                Kategori Lokasi
              </span>
              <select
                value={draftCategory}
                onChange={(e) => setDraftCategory(e.target.value as FavoriteLocationCategory)}
                className="h-11 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 font-body text-body-md text-light-on-surface outline-none dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface"
              >
                {FAVORITE_LOCATION_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="flex items-center justify-between font-body text-label-md font-bold text-light-on-surface dark:text-dark-on-surface">
                <span>Alamat Singkat</span>
                {isResolvingAddress && <span className="text-label-sm font-normal text-sky-600">Mengambil alamat OSM...</span>}
              </span>
              <input
                type="text"
                maxLength={220}
                value={draftAddress}
                onChange={(e) => setDraftAddress(e.target.value)}
                placeholder="Alamat jalan / kawasan"
                className="h-11 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 font-body text-body-md text-light-on-surface outline-none focus:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="font-body text-label-md font-bold text-light-on-surface dark:text-dark-on-surface">
                Cerita / Kenapa Tempat Ini Nyaman?
              </span>
              <textarea
                required
                rows={3}
                maxLength={320}
                value={draftDescription}
                onChange={(e) => setDraftDescription(e.target.value)}
                placeholder="Misal: Suasana sejuk, cocok untuk melepas penat, ramah untuk membawa anabul..."
                className="rounded-xl border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-md text-light-on-surface outline-none focus:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface-container-low dark:text-dark-on-surface"
              />
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handlePhotoUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingPhoto}
                onClick={() => photoInputRef.current?.click()}
                aria-label={
                  isUploadingPhoto
                    ? 'Memproses Foto'
                    : draftImageDataUrl
                      ? 'Ganti Foto Lokasi'
                      : 'Upload Foto Lokasi'
                }
                className="inline-flex h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-light-primary/50 bg-light-primary-container/25 px-3.5 font-body text-label-md font-bold text-light-primary disabled:opacity-60 dark:border-dark-primary/50 dark:bg-dark-primary-container/25 dark:text-dark-primary"
              >
                <MaterialIcon name="add_a_photo" size={18} />
                <span className="sm:hidden">
                  {isUploadingPhoto
                    ? 'Proses...'
                    : draftImageDataUrl
                      ? 'Ganti Foto'
                      : 'Upload Foto'}
                </span>
                <span className="hidden sm:inline">
                  {isUploadingPhoto
                    ? 'Memproses Foto...'
                    : draftImageDataUrl
                      ? 'Ganti Foto Lokasi'
                      : 'Upload Foto Lokasi (Publik)'}
                </span>
              </button>
              {draftImageDataUrl && (
                <button
                  type="button"
                  onClick={() => setDraftImageDataUrl('')}
                  className="inline-flex h-10 items-center gap-1 rounded-xl px-2 text-label-sm font-bold text-rose-600"
                >
                  <MaterialIcon name="delete_outline" size={17} />
                  <span>Hapus</span>
                </button>
              )}
            </div>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Lokasi dan foto yang kamu bagikan akan tampil secara publik di Peta Lunea.
            </p>

            {draftImageDataUrl && (
              <img
                src={draftImageDataUrl}
                alt="Pratinjau foto lokasi"
                className="h-36 w-full rounded-2xl object-cover"
              />
            )}

            {composerError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-body-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-200">
                {composerError}
              </p>
            )}

            <button
              type="submit"
              disabled={isPostingFavorite}
              className="mt-1 inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-light-primary px-5 font-body text-label-lg font-bold text-light-on-primary shadow-md disabled:opacity-60 dark:bg-dark-primary dark:text-dark-on-primary"
            >
              <MaterialIcon name="send" size={18} />
              <span className="sm:hidden">{isPostingFavorite ? 'Memposting...' : 'Bagikan Lokasi'}</span>
              <span className="hidden sm:inline">{isPostingFavorite ? 'Memposting...' : 'Bagikan ke Peta Publik'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Full-Screen Driving Navigation Overlay */}
      {isDrivingNavOpen && navTarget && (
        <div
          ref={navShellRef}
          className="fixed inset-0 z-[1300] flex flex-col bg-slate-950 text-white"
          role="dialog"
          aria-modal="true"
          aria-label="Navigasi Berkendara Layar Penuh"
        >
          {/* Top Turn-by-Turn Maneuver HUD */}
          <div className="z-[1100] flex flex-col gap-2 bg-slate-900/95 px-3 pb-3 pt-2.5 shadow-xl backdrop-blur-md sm:px-4 sm:pt-3">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                {(() => {
                  const instructionText =
                    activeNavStepInfo?.step.instruction ||
                    (isLoadingRoute
                      ? 'Menghitung rute berkendara terbaik...'
                      : `Menuju ${navTarget.title}`);
                  const maneuverIcon = hasArrivedNotice ? 'flag' : getManeuverIcon(instructionText);
                  const isStraightAheadPointer = !hasArrivedNotice && maneuverIcon === 'navigation';
                  const targetBearingDeg =
                    gpsCoords && navTarget
                      ? calculateBearingDeg(
                          gpsCoords.lat,
                          gpsCoords.lng,
                          activeNavStepInfo?.step.lat ?? navTarget.lat,
                          activeNavStepInfo?.step.lng ?? navTarget.lng
                        )
                      : null;
                  const pointerRotateDeg = isStraightAheadPointer
                    ? effectiveCompassHeading !== null && targetBearingDeg !== null
                      ? ((targetBearingDeg - effectiveCompassHeading + 360) % 360)
                      : effectiveCompassHeading ?? 0
                    : 0;
                  return (
                    <div
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md sm:h-12 sm:w-12"
                      title={
                        effectiveCompassHeading !== null
                          ? `Petunjuk arah mengikuti sensor kompas (${effectiveCompassHeading}°)`
                          : 'Petunjuk arah navigasi'
                      }
                    >
                      <span
                        className="inline-flex transition-transform duration-150 ease-linear"
                        style={
                          isStraightAheadPointer
                            ? { transform: `rotate(${pointerRotateDeg}deg)` }
                            : undefined
                        }
                      >
                        <MaterialIcon name={maneuverIcon} size={26} />
                      </span>
                    </div>
                  );
                })()}
                <div className="min-w-0">
                  <p className="truncate font-heading text-title-sm font-bold leading-snug text-white sm:text-heading-sm">
                    {hasArrivedNotice
                      ? `Anda tiba di ${navTarget.title}`
                      : activeNavStepInfo?.step.instruction ||
                        (isLoadingRoute ? 'Menghitung rute berkendara terbaik...' : `Menuju ${navTarget.title}`)}
                  </p>
                  <p className="truncate font-body text-body-xs text-slate-300">
                    {navTarget.title}
                    {activeNavStepInfo && activeNavStepInfo.distanceToManeuverMeters > 0
                      ? ` · ${formatDistanceLabel(activeNavStepInfo.distanceToManeuverMeters)}`
                      : ''}
                    {effectiveCompassHeading !== null
                      ? ` · ${effectiveCompassHeading}° ${getCardinalDirectionLabel(effectiveCompassHeading)}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {mapSettings.voiceGuidanceEnabled && (
                  <button
                    type="button"
                    onClick={() => setNavVoiceMuted((prev) => !prev)}
                    className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-white"
                    aria-label={navVoiceMuted ? 'Aktifkan suara navigasi' : 'Bisukan suara navigasi'}
                  >
                    <MaterialIcon name={navVoiceMuted ? 'volume_off' : 'volume_up'} size={20} />
                  </button>
                )}

                <button
                  type="button"
                  onClick={handleExitDrivingNavigation}
                  className="inline-flex h-11 w-11 items-center justify-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-600 font-body text-label-md font-bold text-white shadow-md transition-colors hover:bg-sky-500 sm:w-auto sm:px-3.5"
                  aria-label="Keluar dari navigasi ke Map"
                  title="Keluar ke Map"
                >
                  <MaterialIcon name="map" size={19} />
                  <span className="hidden sm:inline">Map</span>
                </button>
              </div>
            </div>

            {/* Live Travel Mode Selector inside Navigation HUD */}
            <div className="grid grid-cols-4 gap-1.5 sm:flex sm:flex-wrap sm:items-center">
              {TRAVEL_MODE_OPTIONS.map((modeOpt) => {
                const selected = activeTravelMode === modeOpt.id;
                return (
                  <button
                    key={modeOpt.id}
                    type="button"
                    onClick={() => handleSelectTravelMode(modeOpt.id)}
                    aria-label={`Mode ${modeOpt.label}`}
                    title={modeOpt.label}
                    className={`inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border px-2 font-body text-label-sm font-bold transition-colors sm:h-9 sm:px-3 ${
                      selected
                        ? 'border-sky-400 bg-sky-600 text-white shadow-sm'
                        : 'border-slate-700 bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <MaterialIcon name={modeOpt.icon} size={18} />
                    <span className="hidden whitespace-nowrap sm:inline">{modeOpt.shortLabel}</span>
                  </button>
                );
              })}
            </div>

            {/* Device GPS & Compass Sensor Permission Prompt / Status Bar */}
            {(gpsStatus !== 'granted' || compassStatus === 'needs_permission') && (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-500/50 bg-amber-950/75 px-3 py-2 text-body-xs text-amber-100">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <MaterialIcon
                    name={gpsStatus === 'granted' ? 'explore' : gpsStatus === 'requesting' ? 'gps_not_fixed' : 'location_off'}
                    size={18}
                    className="shrink-0 text-amber-300"
                  />
                  <span className="line-clamp-2 sm:line-clamp-none">
                    {gpsStatus !== 'granted'
                      ? gpsStatus === 'requesting'
                        ? 'Mengaktifkan GPS & sensor kompas perangkat...'
                        : gpsErrorDetail ||
                          'Izinkan GPS & kompas agar arah navigasi mengikuti sensor perangkat.'
                      : 'Aktifkan kompas perangkat agar panah mengikuti arahmu.'}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {gpsStatus !== 'granted' && (
                    <button
                      type="button"
                      onClick={async () => {
                        void requestDeviceCompass();
                        const pos = await requestDeviceGps(false);
                        if (pos && navTarget) {
                          await fetchDrivingRoute(pos.lat, pos.lng, navTarget, false);
                        }
                      }}
                      aria-label={gpsStatus === 'requesting' ? 'Menunggu GPS' : 'Aktifkan GPS & Kompas'}
                      title="Aktifkan GPS & Kompas"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-amber-500 font-bold text-slate-950 sm:h-9 sm:w-auto sm:rounded-lg sm:px-3"
                    >
                      <MaterialIcon name={gpsStatus === 'requesting' ? 'gps_not_fixed' : 'my_location'} size={18} />
                      <span className="hidden sm:inline">
                        {gpsStatus === 'requesting' ? 'Menunggu GPS...' : 'Aktifkan GPS & Kompas'}
                      </span>
                    </button>
                  )}
                  {compassStatus === 'needs_permission' && gpsStatus === 'granted' && (
                    <button
                      type="button"
                      onClick={() => void requestDeviceCompass()}
                      aria-label="Aktifkan Kompas"
                      title="Aktifkan Kompas"
                      className="inline-flex h-10 w-10 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sky-500 font-bold text-slate-950 sm:h-9 sm:w-auto sm:rounded-lg sm:px-3"
                    >
                      <MaterialIcon name="explore" size={18} />
                      <span className="hidden sm:inline">Aktifkan Kompas</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Full-Screen Live Driving Map Canvas */}
          <div className="relative isolate z-0 flex-1 bg-slate-900">
            <div ref={navMapElRef} className="h-full w-full" />

            {/* Top-right Navigation Compass Rose & Dynamic Moving/Stopped Zoom Status */}
            <div className="pointer-events-none absolute right-3 top-3 z-[1050] flex flex-col items-end gap-2 sm:right-4 sm:top-4">
              <button
                type="button"
                onClick={async () => {
                  const ok = await requestDeviceCompass();
                  if (!ok) {
                    onShowToast('Sensor kompas perangkat belum diizinkan atau tidak tersedia.');
                  }
                }}
                aria-label={
                  effectiveCompassHeading !== null
                    ? `Kompas Navigasi ${effectiveCompassHeading} derajat ${getCardinalDirectionLabel(effectiveCompassHeading)}`
                    : 'Aktifkan Kompas Navigasi'
                }
                title="Ketuk untuk kalibrasi/aktifkan kompas perangkat"
                className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-slate-700/90 bg-slate-900/92 px-2.5 py-2 text-left text-white shadow-xl backdrop-blur-md transition-colors hover:border-sky-400/60"
              >
                {/* Precision Circular Navigation Compass Rose */}
                <div className="relative flex h-14 w-14 shrink-0 items-center justify-center sm:h-16 sm:w-16">
                  {/* Fixed Top Lubber Heading Triangle */}
                  <span
                    className="absolute -top-0.5 left-1/2 z-10 h-0 w-0 -translate-x-1/2 border-x-[5px] border-t-[7px] border-x-transparent border-t-sky-400"
                    aria-hidden="true"
                  />
                  <svg
                    viewBox="0 0 100 100"
                    className="h-full w-full transition-transform duration-150 ease-linear"
                    style={{
                      transform: `rotate(${-(effectiveCompassHeading ?? 0)}deg)`,
                    }}
                    aria-hidden="true"
                  >
                    {/* Outer compass ring */}
                    <circle
                      cx="50"
                      cy="50"
                      r="45"
                      fill="#0F172A"
                      stroke="#334155"
                      strokeWidth="2.5"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r="36"
                      fill="none"
                      stroke="#1E293B"
                      strokeWidth="1"
                      strokeDasharray="2 4"
                    />
                    {/* Ordinal tick marks */}
                    <line x1="50" y1="6" x2="50" y2="12" stroke="#F43F5E" strokeWidth="2.5" />
                    <line x1="94" y1="50" x2="88" y2="50" stroke="#94A3B8" strokeWidth="2" />
                    <line x1="50" y1="94" x2="50" y2="88" stroke="#94A3B8" strokeWidth="2" />
                    <line x1="6" y1="50" x2="12" y2="50" stroke="#94A3B8" strokeWidth="2" />
                    {/* Cardinal Letters (U = Utara / North) */}
                    <text
                      x="50"
                      y="24"
                      textAnchor="middle"
                      fill="#FB7185"
                      fontSize="13"
                      fontWeight="800"
                    >
                      U
                    </text>
                    <text
                      x="80"
                      y="54"
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="11"
                      fontWeight="700"
                    >
                      T
                    </text>
                    <text
                      x="50"
                      y="83"
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="11"
                      fontWeight="700"
                    >
                      S
                    </text>
                    <text
                      x="20"
                      y="54"
                      textAnchor="middle"
                      fill="#CBD5E1"
                      fontSize="11"
                      fontWeight="700"
                    >
                      B
                    </text>
                    {/* Magnetic Needle: Red points North (U), White points South (S) */}
                    <polygon points="50,27 55,50 45,50" fill="#F43F5E" />
                    <polygon points="50,73 55,50 45,50" fill="#E2E8F0" />
                    <circle cx="50" cy="50" r="4" fill="#38BDF8" stroke="#0F172A" strokeWidth="1.5" />
                  </svg>
                </div>

                <div className="min-w-[74px] leading-tight">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-sky-300">
                    Kompas
                  </p>
                  <p className="mt-0.5 font-heading text-label-md font-extrabold tabular-nums text-white">
                    {effectiveCompassHeading !== null
                      ? `${effectiveCompassHeading}° ${getCardinalDirectionLabel(effectiveCompassHeading)}`
                      : 'Siaga'}
                  </p>
                  <p className="mt-0.5 text-[10px] font-medium text-slate-300">
                    {compassStatus === 'active'
                      ? 'Sensor Aktif'
                      : compassStatus === 'needs_permission'
                        ? 'Ketuk Aktifkan'
                        : 'Arah GPS'}
                  </p>
                </div>
              </button>

              {followUserInNav && (
                <div
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 text-[11px] font-bold shadow-md backdrop-blur-md ${
                    isNavVehicleMoving
                      ? 'border-emerald-500/50 bg-emerald-950/90 text-emerald-200'
                      : 'border-slate-600/80 bg-slate-900/90 text-slate-200'
                  }`}
                >
                  <MaterialIcon
                    name={isNavVehicleMoving ? 'zoom_in' : 'zoom_out'}
                    size={14}
                    className={isNavVehicleMoving ? 'text-emerald-400' : 'text-sky-400'}
                  />
                  <span>
                    {isNavVehicleMoving
                      ? `Jalan · Zoom In (${gpsCoords?.speedKmh ?? 0} km/j)`
                      : 'Berhenti · Zoom Out'}
                  </span>
                </div>
              )}
            </div>

            {/* Floating Recenter & Speedometer */}
            <div className="pointer-events-none absolute bottom-4 left-4 right-4 z-[1050] flex items-end justify-between">
              {mapSettings.showSpeedometer ? (
                <div className="pointer-events-auto flex h-16 min-w-[74px] flex-col items-center justify-center rounded-2xl border border-slate-700 bg-slate-900/90 px-3 shadow-lg backdrop-blur-md">
                  <span className="font-heading text-heading-md font-extrabold leading-none tabular-nums text-white">
                    {gpsCoords ? gpsCoords.speedKmh : 0}
                  </span>
                  <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    km/j
                  </span>
                </div>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => {
                  setFollowUserInNav(true);
                  lastAutoZoomAppliedRef.current = null;
                  void requestDeviceCompass();
                  if (gpsCoords && navMapRef.current) {
                    const targetZ = isNavVehicleMoving
                      ? activeTravelModeMeta.movingZoom
                      : activeTravelModeMeta.baseZoom;
                    lastAutoZoomAppliedRef.current = targetZ;
                    navMapRef.current.flyTo([gpsCoords.lat, gpsCoords.lng], targetZ, { duration: 0.6 });
                  } else {
                    void requestDeviceGps(false);
                  }
                }}
                aria-label="Pusatkan GPS"
                title="Pusatkan GPS"
                className="pointer-events-auto inline-flex h-12 w-12 items-center justify-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 font-body text-label-md font-bold text-white shadow-lg backdrop-blur-md sm:w-auto sm:px-4"
              >
                <MaterialIcon
                  name="my_location"
                  size={20}
                  className={followUserInNav ? 'text-sky-400' : 'text-slate-300'}
                />
                <span className="hidden whitespace-nowrap sm:inline">Pusatkan GPS</span>
              </button>
            </div>
          </div>

          {/* Bottom Driving Telemetry & Exit Controls */}
          <div className="z-[1100] flex items-center justify-between gap-2.5 border-t border-slate-800 bg-slate-900/95 px-3 py-2.5 backdrop-blur-md sm:gap-3 sm:px-4 sm:py-3">
            <div className="flex min-w-0 items-center gap-3 tabular-nums sm:gap-4">
              <div className="min-w-0">
                <p className="font-heading text-title-md font-extrabold text-emerald-400 sm:text-heading-sm">
                  {formatDurationLabel(liveRemainingDurationSeconds)}
                </p>
                <p className="truncate font-body text-body-xs text-slate-400">
                  Tiba ± {formatArrivalClock(liveRemainingDurationSeconds)}
                </p>
              </div>
              <div className="h-8 w-px shrink-0 bg-slate-800" />
              <div className="min-w-0">
                <p className="font-heading text-title-sm font-bold text-white">
                  {formatDistanceLabel(liveRemainingDistanceMeters)}
                </p>
                <p className="truncate font-body text-body-xs text-slate-400">
                  {MAP_TILE_PROVIDERS[adminNavTileStyle].label}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={handleExitDrivingNavigation}
                aria-label="Kembali ke Map"
                title="Kembali ke Map"
                className="inline-flex h-11 w-11 items-center justify-center gap-2 rounded-2xl border border-slate-600 bg-slate-800 font-body text-label-lg font-bold text-white shadow-lg transition-colors hover:bg-slate-700 sm:h-12 sm:w-auto sm:px-4"
              >
                <MaterialIcon name="map" size={20} className="text-sky-400" />
                <span className="hidden sm:inline">Map</span>
              </button>
              <button
                type="button"
                onClick={handleExitDrivingNavigation}
                aria-label="Akhiri Navigasi"
                title="Akhiri Navigasi"
                className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-2xl bg-rose-600 px-3.5 font-body text-label-md font-bold text-white shadow-lg transition-colors hover:bg-rose-700 sm:h-12 sm:gap-2 sm:px-5 sm:text-label-lg"
              >
                <MaterialIcon name="close" size={20} />
                <span className="sm:hidden">Akhiri</span>
                <span className="hidden sm:inline">Akhiri Navigasi</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Spot Photo Lightbox */}
      {previewSpotPhoto && (
        <div
          className="fixed inset-0 z-[1400] flex flex-col items-center justify-center bg-black/95 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau foto lokasi"
          onClick={() => setPreviewSpotPhoto(null)}
        >
          <div className="flex w-full max-w-4xl items-center justify-between gap-4 pb-3">
            <p className="truncate font-heading text-title-md font-bold text-white">
              {previewSpotPhoto.title}
            </p>
            <button
              type="button"
              aria-label="Tutup foto lokasi"
              onClick={() => setPreviewSpotPhoto(null)}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
            >
              <MaterialIcon name="close" size={22} />
            </button>
          </div>
          <div
            className="flex max-h-[82vh] w-full max-w-4xl items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={previewSpotPhoto.src}
              alt={previewSpotPhoto.title}
              className="max-h-[80vh] w-auto max-w-full rounded-2xl object-contain shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
