import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  FAVORITE_LOCATION_CATEGORIES,
  MAP_TILE_PROVIDERS,
} from '../data/luneaAssets';
import { moderateTextViaServer } from '../lib/eloraModeration';
import { compressImageFileToDataUrl } from '../lib/imageUpload';
import type {
  FavoriteLocationCategory,
  FavoriteLocationPost,
  MapSettings,
  OpenSourceMapTileStyle,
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

interface PetaScreenProps {
  currentUser: UserProfile;
  isAdmin: boolean;
  isGuestMode?: boolean;
  mapSettings: MapSettings;
  favoriteLocations: FavoriteLocationPost[];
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

function createUserGpsDivIcon(headingDeg: number | null): L.DivIcon {
  const rotation = typeof headingDeg === 'number' && Number.isFinite(headingDeg) ? headingDeg : 0;
  return L.divIcon({
    className: 'lunea-gps-puck',
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    html: `
      <div style="position:relative;width:34px;height:34px;display:flex;align-items:center;justify-content:center;">
        <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(37,99,235,0.24);"></span>
        <div style="width:22px;height:22px;border-radius:9999px;background:#2563EB;border:3px solid #ffffff;box-shadow:0 2px 8px rgba(37,99,235,0.55);display:flex;align-items:center;justify-content:center;transform:rotate(${rotation}deg);">
          <svg viewBox="0 0 24 24" width="12" height="12">
            <path d="M12 3l6 14-6-3.5L6 17z" fill="#ffffff"/>
          </svg>
        </div>
      </div>
    `,
  });
}

function getManeuverIcon(instruction: string): string {
  const lower = instruction.toLowerCase();
  if (lower.includes('tiba')) return 'flag';
  if (lower.includes('putar balik')) return 'u_turn_left';
  if (lower.includes('bundaran')) return 'roundabout_right';
  if (lower.includes('kiri')) return 'turn_left';
  if (lower.includes('kanan')) return 'turn_right';
  return 'straight';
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

  const [selectedSpotId, setSelectedSpotId] = useState<string | null>(null);
  const [pickedPoint, setPickedPoint] = useState<{
    lat: number;
    lng: number;
    title: string;
    address: string;
  } | null>(null);

  // Composer modal state for posting a public Favorite Location
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftCategory, setDraftCategory] = useState<FavoriteLocationCategory>('Tempat Tenang');
  const [draftDescription, setDraftDescription] = useState('');
  const [draftAddress, setDraftAddress] = useState('');
  const [draftLat, setDraftLat] = useState<number>(mapSettings.defaultCenterLat);
  const [draftLng, setDraftLng] = useState<number>(mapSettings.defaultCenterLng);
  const [draftImageDataUrl, setDraftImageDataUrl] = useState<string>('');
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  const [isPostingFavorite, setIsPostingFavorite] = useState(false);
  const [composerError, setComposerError] = useState<string>('');

  // Full-Screen Driving Navigation State
  const [navTarget, setNavTarget] = useState<NavigationTarget | null>(null);
  const [isDrivingNavOpen, setIsDrivingNavOpen] = useState(false);
  const [navRoute, setNavRoute] = useState<DrivingRouteData | null>(null);
  const [isLoadingRoute, setIsLoadingRoute] = useState(false);
  const [followUserInNav, setFollowUserInNav] = useState(true);
  const [navVoiceMuted, setNavVoiceMuted] = useState(!mapSettings.voiceGuidanceEnabled);
  const [hasArrivedNotice, setHasArrivedNotice] = useState(false);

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
  const lastRoutedOriginRef = useRef<{ lat: number; lng: number } | null>(null);
  const lastRouteFetchAtRef = useRef<number>(0);
  const usedFallbackOriginRef = useRef<boolean>(false);
  const isLoadingRouteRef = useRef<boolean>(false);
  const hasArrivedRef = useRef<boolean>(false);
  const lastSpokenStepRef = useRef<string>('');
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const adminNavTileStyle: OpenSourceMapTileStyle = MAP_TILE_PROVIDERS[mapSettings.tileStyle]
    ? mapSettings.tileStyle
    : 'carto_voyager';

  useEffect(() => {
    gpsCoordsRef.current = gpsCoords;
  }, [gpsCoords]);

  useEffect(() => {
    setActiveTileStyle(mapSettings.tileStyle);
  }, [mapSettings.tileStyle]);

  useEffect(() => {
    setNavVoiceMuted(!mapSettings.voiceGuidanceEnabled);
  }, [mapSettings.voiceGuidanceEnabled]);

  const stopGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null && typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      stopGpsWatch();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore speech cleanup
        }
      }
    };
  }, [stopGpsWatch]);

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

  const startContinuousGpsWatch = useCallback(() => {
    if (watchIdRef.current !== null || typeof navigator === 'undefined' || !navigator.geolocation) {
      return;
    }
    watchIdRef.current = navigator.geolocation.watchPosition(
      (livePos) => {
        const c = livePos.coords;
        const liveSpeedKmh =
          typeof c.speed === 'number' && Number.isFinite(c.speed) && c.speed >= 0
            ? Math.round(c.speed * 3.6)
            : 0;
        setGpsCoords({
          lat: c.latitude,
          lng: c.longitude,
          speedKmh: liveSpeedKmh,
          heading:
            typeof c.heading === 'number' && Number.isFinite(c.heading) ? c.heading : null,
          accuracyM: Math.round(c.accuracy || 0),
        });
        setGpsStatus('granted');
        setGpsErrorDetail('');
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
        maximumAge: 2000,
        timeout: 15000,
      }
    );
  }, [stopGpsWatch]);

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

      setGpsStatus('requesting');
      setGpsErrorDetail('');

      return new Promise<{ lat: number; lng: number } | null>((resolve) => {
        const handleSuccess = (position: GeolocationPosition) => {
          const { latitude, longitude, speed, heading, accuracy } = position.coords;
          const speedKmh =
            typeof speed === 'number' && Number.isFinite(speed) && speed >= 0
              ? Math.round(speed * 3.6)
              : 0;
          setGpsCoords({
            lat: latitude,
            lng: longitude,
            speedKmh,
            heading: typeof heading === 'number' && Number.isFinite(heading) ? heading : null,
            accuracyM: Math.round(accuracy || 0),
          });
          setGpsStatus('granted');
          setGpsErrorDetail('');

          if (centerExploreMap && exploreMapRef.current) {
            hasUserInteractedExploreRef.current = true;
            exploreMapRef.current.flyTo([latitude, longitude], 15, { duration: 0.7 });
          }

          startContinuousGpsWatch();
          resolve({ lat: latitude, lng: longitude });
        };

        const handleFinalError = (err: GeolocationPositionError) => {
          if (err.code === err.PERMISSION_DENIED) {
            setGpsStatus('denied');
            setGpsErrorDetail(
              'Akses GPS ditolak. Izinkan akses lokasi perangkat di pengaturan browser agar peta & navigasi akurat.'
            );
          } else if (err.code === err.POSITION_UNAVAILABLE) {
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
          resolve(gpsCoordsRef.current ? { lat: gpsCoordsRef.current.lat, lng: gpsCoordsRef.current.lng } : null);
        };

        navigator.geolocation.getCurrentPosition(
          handleSuccess,
          (err) => {
            if (err.code === err.PERMISSION_DENIED) {
              handleFinalError(err);
              return;
            }
            // Fallback to Wi-Fi / network location when high-accuracy GPS times out indoors
            navigator.geolocation.getCurrentPosition(handleSuccess, handleFinalError, {
              enableHighAccuracy: false,
              maximumAge: 30000,
              timeout: 10000,
            });
          },
          {
            enableHighAccuracy: true,
            maximumAge: 3000,
            timeout: 10000,
          }
        );
      });
    },
    [startContinuousGpsWatch]
  );

  // Automatically activate device GPS when Peta screen opens and watch permission changes
  useEffect(() => {
    if (!mapSettings.enabled) return;
    void requestDeviceGps(true);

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
          'Izin GPS perangkat belum diaktifkan. Izinkan lokasi pada browser untuk melacak posisimu.'
        );
      }
    };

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
      if (permStatus) {
        permStatus.removeEventListener('change', handlePermChange);
      }
    };
  }, [mapSettings.enabled, requestDeviceGps, stopGpsWatch]);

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

    L.marker([gpsCoords.lat, gpsCoords.lng], {
      icon: createUserGpsDivIcon(gpsCoords.heading),
      interactive: false,
    }).addTo(gpsLayer);
  }, [gpsCoords]);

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
    async (originLat: number, originLng: number, target: NavigationTarget, isFallbackOrigin = false) => {
      if (isLoadingRouteRef.current) return;
      isLoadingRouteRef.current = true;
      lastRouteFetchAtRef.current = Date.now();
      setIsLoadingRoute(true);
      try {
        const res = await fetch(
          `/api/map/route?fromLat=${originLat}&fromLng=${originLng}&toLat=${target.lat}&toLng=${target.lng}`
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
    [speakIndonesianGuidance]
  );

  const handleStartDrivingNavigation = async (target: NavigationTarget) => {
    if (!mapSettings.enableDrivingNavigation) {
      onShowToast('Fitur navigasi berkendara sedang dinonaktifkan oleh Admin.');
      return;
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

    // Attempt native Fullscreen API safely inside iframe/mobile browsers
    try {
      if (navShellRef.current?.requestFullscreen) {
        await navShellRef.current.requestFullscreen();
      } else if (document.documentElement.requestFullscreen && !document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      }
    } catch {
      // Fullscreen CSS overlay covers viewport cleanly either way
    }

    const livePos = await requestDeviceGps(false);
    const hasGpsOrigin = Boolean(livePos || gpsCoordsRef.current);
    const originLat = livePos?.lat ?? gpsCoordsRef.current?.lat ?? mapSettings.defaultCenterLat;
    const originLng = livePos?.lng ?? gpsCoordsRef.current?.lng ?? mapSettings.defaultCenterLng;
    await fetchDrivingRoute(originLat, originLng, target, !hasGpsOrigin);
  };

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
      zoom: 16,
      zoomControl: false,
    });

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

    L.marker([gpsCoords.lat, gpsCoords.lng], {
      icon: createUserGpsDivIcon(gpsCoords.heading),
      interactive: false,
    }).addTo(userLayer);

    if (followUserInNav) {
      navMapRef.current.panTo([gpsCoords.lat, gpsCoords.lng], { animate: true });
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
    fetchDrivingRoute,
    followUserInNav,
    gpsCoords,
    isDrivingNavOpen,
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

  const openComposerWithCoords = async (lat: number, lng: number, prefillTitle?: string, prefillAddr?: string) => {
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
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const dataUrl = await compressImageFileToDataUrl(file);
      setDraftImageDataUrl(dataUrl);
    } catch (err) {
      setComposerError(err instanceof Error ? err.message : 'Gagal memproses foto lokasi.');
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
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 pb-24 pt-3 md:px-6 md:pb-10">
      {/* Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 px-4 py-3 shadow-card backdrop-blur-md dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-light-outline-variant bg-light-surface text-light-on-surface transition-colors hover:bg-light-surface-container dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface"
            aria-label="Kembali"
          >
            <MaterialIcon name="arrow_back" size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <MaterialIcon name="favorite" filled size={18} className="text-rose-500" />
              <h1 className="font-heading text-heading-sm font-bold text-light-on-surface dark:text-dark-on-surface md:text-heading-md">
                Peta Hati Lunea
              </h1>
            </div>
            <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Peta open-source gratis (OpenStreetMap), lokasi favorit publik &amp; navigasi berkendara
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void requestDeviceGps(true)}
            className={`inline-flex h-11 items-center gap-2 rounded-xl border px-3.5 font-body text-label-md font-bold transition-colors ${
              gpsStatus === 'granted'
                ? 'border-sky-500/60 bg-sky-50 text-sky-800 dark:border-sky-700 dark:bg-sky-950/50 dark:text-sky-200'
                : 'border-light-outline-variant bg-light-surface text-light-on-surface hover:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface'
            }`}
          >
            <MaterialIcon
              name={gpsStatus === 'granted' ? 'my_location' : 'gps_fixed'}
              size={18}
              className={gpsStatus === 'granted' ? 'text-sky-600 dark:text-sky-300' : ''}
            />
            <span>
              {gpsStatus === 'requesting'
                ? 'Mengaktifkan GPS...'
                : gpsStatus === 'granted'
                  ? 'GPS Aktif'
                  : 'Aktifkan GPS'}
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
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-light-primary px-4 font-body text-label-md font-bold text-light-on-primary shadow-sm transition-transform active:scale-[0.98] dark:bg-dark-primary dark:text-dark-on-primary"
            >
              <MaterialIcon name="add_location_alt" size={18} />
              <span>Posting Lokasi Favorit</span>
            </button>
          )}

          {isAdmin && onOpenAdminMapSettings && (
            <button
              type="button"
              onClick={onOpenAdminMapSettings}
              className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-amber-500/40 bg-amber-50 px-3 font-body text-label-md font-bold text-amber-800 dark:bg-amber-950/40 dark:text-amber-200"
            >
              <MaterialIcon name="tune" size={18} />
              <span className="hidden sm:inline">Pengaturan Peta</span>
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
      <section className="flex flex-col gap-3 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 p-3.5 shadow-sm dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95">
        <form onSubmit={(e) => void handleSearchOsm(e)} className="flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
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
              placeholder="Cari lokasi publik, taman, kafe, atau alamat tujuan..."
              className="h-11 w-full rounded-xl border border-light-outline-variant bg-light-surface pl-10 pr-3 font-body text-body-md text-light-on-surface outline-none focus:border-light-primary dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              disabled={isSearchingOsm}
              className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-sky-600 px-4 font-body text-label-md font-bold text-white transition-colors hover:bg-sky-700 disabled:opacity-60 sm:flex-none"
            >
              <MaterialIcon name="travel_explore" size={18} />
              <span>{isSearchingOsm ? 'Mencari...' : 'Cari di Peta'}</span>
            </button>
            <select
              aria-label="Gaya Tampilan Peta"
              value={activeTileStyle}
              onChange={(e) => setActiveTileStyle(e.target.value as OpenSourceMapTileStyle)}
              className="h-11 rounded-xl border border-light-outline-variant bg-light-surface px-3 font-body text-label-md font-medium text-light-on-surface outline-none dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface"
            >
              {Object.values(MAP_TILE_PROVIDERS).map((provider) => (
                <option key={provider.id} value={provider.id}>
                  {provider.label}
                </option>
              ))}
            </select>
          </div>
        </form>

        {/* Category Filter Buttons & Distance Sort */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('Semua')}
              className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 font-body text-label-md font-bold transition-colors ${
                selectedCategory === 'Semua'
                  ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant bg-light-surface text-light-on-surface dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface'
              }`}
            >
              <MaterialIcon name="layers" size={16} />
              <span>Semua ({favoriteLocations.length})</span>
            </button>

            {FAVORITE_LOCATION_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`inline-flex h-10 items-center gap-1.5 rounded-xl border px-3 font-body text-label-md font-medium transition-colors ${
                    active
                      ? 'border-light-primary bg-light-primary text-light-on-primary dark:border-dark-primary dark:bg-dark-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant bg-light-surface text-light-on-surface-variant dark:border-dark-outline-variant dark:bg-dark-surface dark:text-dark-on-surface-variant'
                  }`}
                >
                  <MaterialIcon name={cat.icon} size={16} />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-light-outline-variant bg-light-surface p-1 dark:border-dark-outline-variant dark:bg-dark-surface">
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
                className={`h-8 rounded-lg px-2.5 font-body text-label-sm font-bold transition-colors ${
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
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Map Viewport */}
        <div className="flex flex-col gap-3 lg:col-span-7">
          <div className="relative isolate z-0 h-[50vh] min-h-[340px] w-full overflow-hidden rounded-3xl border border-light-outline-variant bg-slate-200 shadow-card dark:border-dark-outline-variant dark:bg-slate-800 lg:h-[62vh]">
            <div ref={exploreMapElRef} className="h-full w-full" />

            {/* Top Floating Map Hint & GPS Status */}
            <div className="pointer-events-none absolute left-3 right-3 top-3 z-[1050] flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto inline-flex items-center gap-2 rounded-xl bg-slate-900/80 px-3 py-1.5 text-label-sm font-medium text-white backdrop-blur-md">
                <MaterialIcon name="touch_app" size={16} className="text-sky-300" />
                <span>Ketuk peta untuk memilih titik tujuan atau posting lokasi favorit</span>
              </div>
              {gpsStatus === 'granted' && gpsCoords ? (
                <button
                  type="button"
                  onClick={() => void requestDeviceGps(true)}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-emerald-600/90 px-3 py-1.5 text-label-sm font-bold text-white shadow-md backdrop-blur-md"
                >
                  <MaterialIcon name="my_location" size={15} />
                  <span className="tabular-nums">GPS Aktif (±{gpsCoords.accuracyM || 15} m)</span>
                </button>
              ) : gpsStatus !== 'requesting' ? (
                <button
                  type="button"
                  onClick={() => void requestDeviceGps(true)}
                  className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-1.5 text-label-sm font-bold text-white shadow-md"
                >
                  <MaterialIcon name="location_off" size={16} />
                  <span>Aktifkan GPS</span>
                </button>
              ) : (
                <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-xl bg-sky-700/90 px-3 py-1.5 text-label-sm font-bold text-white shadow-md backdrop-blur-md">
                  <MaterialIcon name="gps_not_fixed" size={15} />
                  <span>Mencari GPS...</span>
                </div>
              )}
            </div>

            {/* Selected Location Quick Floating Action Card */}
            {(selectedFavorite || pickedPoint) && (
              <div className="absolute bottom-3 left-3 right-14 z-[1050] rounded-2xl border border-light-outline-variant bg-light-surface/95 p-3 shadow-xl backdrop-blur-md dark:border-dark-outline-variant dark:bg-dark-surface/95">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-heading text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                      {selectedFavorite ? selectedFavorite.title : pickedPoint?.title}
                    </p>
                    <p className="mt-0.5 line-clamp-1 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {selectedFavorite ? selectedFavorite.address : pickedPoint?.address}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSpotId(null);
                      setPickedPoint(null);
                    }}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-light-on-surface-variant hover:bg-light-surface-container dark:text-dark-on-surface-variant"
                    aria-label="Tutup detail pin"
                  >
                    <MaterialIcon name="close" size={18} />
                  </button>
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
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
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-sky-600 px-3.5 font-body text-label-md font-bold text-white shadow-sm hover:bg-sky-700"
                    >
                      <MaterialIcon name="directions_car" size={18} />
                      <span>Navigasi Berkendara (Layar Penuh)</span>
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
                      className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-light-primary px-3 font-body text-label-md font-bold text-light-primary dark:border-dark-primary dark:text-dark-primary"
                    >
                      <MaterialIcon name="add_location_alt" size={18} />
                      <span>Jadikan Lokasi Favorit Publik</span>
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {gpsErrorDetail && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-400/50 bg-amber-50 px-4 py-3 text-body-xs text-amber-950 dark:border-amber-700/50 dark:bg-amber-950/40 dark:text-amber-100">
              <MaterialIcon name="warning" size={18} className="mt-0.5 shrink-0 text-amber-600" />
              <div className="flex-1">
                <p className="font-semibold">{gpsErrorDetail}</p>
              </div>
              <button
                type="button"
                onClick={() => void requestDeviceGps(true)}
                className="shrink-0 rounded-lg bg-amber-600 px-3 py-1.5 text-label-sm font-bold text-white"
              >
                Coba Lagi
              </button>
            </div>
          )}
        </div>

        {/* Public Favorite Locations + OSM Search Results Panel */}
        <div className="flex flex-col gap-3 lg:col-span-5">
          {osmResults.length > 0 && (
            <section className="rounded-2xl border border-amber-300/60 bg-amber-50/70 p-3 dark:border-amber-800/60 dark:bg-amber-950/30">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="flex items-center gap-1.5 font-heading text-title-sm font-bold text-amber-950 dark:text-amber-100">
                  <MaterialIcon name="public" size={18} />
                  <span>Hasil Pencarian OpenStreetMap ({osmResults.length})</span>
                </h2>
                <button
                  type="button"
                  onClick={() => setOsmResults([])}
                  className="text-label-sm font-bold text-amber-800 underline dark:text-amber-200"
                >
                  Bersihkan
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
                      <p className="font-heading text-label-lg font-bold text-light-on-surface dark:text-dark-on-surface">
                        {place.title}
                      </p>
                      <p className="line-clamp-2 font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {place.address}
                      </p>
                    </button>
                    <div className="flex flex-wrap items-center gap-2">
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
                          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-600 px-3 text-label-sm font-bold text-white"
                        >
                          <MaterialIcon name="directions_car" size={16} />
                          <span>Mulai Navigasi</span>
                        </button>
                      )}
                      {mapSettings.allowPublicFavorites && (
                        <button
                          type="button"
                          onClick={() =>
                            void openComposerWithCoords(place.lat, place.lng, place.title, place.address)
                          }
                          className="inline-flex h-9 items-center gap-1 rounded-lg border border-light-outline-variant px-2.5 text-label-sm font-bold text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface"
                        >
                          <MaterialIcon name="bookmark_add" size={16} />
                          <span>Posting Favorit</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Community Favorite Locations List */}
          <section className="flex flex-col gap-2.5 rounded-2xl border border-light-outline-variant bg-light-surface-container-low/95 p-3.5 dark:border-dark-outline-variant dark:bg-dark-surface-container-low/95">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                Lokasi Favorit Publik ({filteredFavorites.length})
              </h2>
              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {sortMode === 'terdekat' ? 'Urut Terdekat' : sortMode === 'populer' ? 'Urut Populer' : 'Terbaru'}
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
              <div className="flex max-h-[54vh] flex-col gap-2.5 overflow-y-auto pr-1">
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
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className="inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-bold text-white"
                              style={{ backgroundColor: catMeta?.accentHex || '#2563EB' }}
                            >
                              <MaterialIcon name={catMeta?.icon || 'place'} size={12} />
                              <span>{loc.category}</span>
                            </span>
                            <span className="font-body text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                              {formatDistanceLabel(loc.distanceMeters)}
                            </span>
                          </div>
                          <h3 className="mt-1.5 font-heading text-title-sm font-bold text-light-on-surface dark:text-dark-on-surface">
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
                        <img
                          src={loc.imageDataUrl}
                          alt={loc.title}
                          className="mt-2 h-32 w-full rounded-xl object-cover"
                        />
                      )}

                      <p className="mt-2 font-body text-body-sm text-light-on-surface dark:text-dark-on-surface">
                        {loc.description}
                      </p>

                      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-light-outline-variant/60 pt-2 dark:border-dark-outline-variant/60">
                        <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Oleh {loc.authorName} · {loc.createdAtLabel}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onToggleFavoriteLocationLike(loc.id)}
                            className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 font-body text-label-sm font-bold tabular-nums transition-colors ${
                              loc.isLiked
                                ? 'border-rose-400 bg-rose-50 text-rose-600 dark:border-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                                : 'border-light-outline-variant text-light-on-surface-variant dark:border-dark-outline-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            <MaterialIcon name="favorite" filled={Boolean(loc.isLiked)} size={15} />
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
                              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-sky-600 px-3 font-body text-label-sm font-bold text-white hover:bg-sky-700"
                            >
                              <MaterialIcon name="directions_car" size={16} />
                              <span>Navigasi</span>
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
            className="flex max-h-[92vh] w-full max-w-lg flex-col gap-3 overflow-y-auto rounded-t-3xl border border-light-outline-variant bg-light-surface p-5 shadow-2xl dark:border-dark-outline-variant dark:bg-dark-surface sm:rounded-3xl"
          >
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="font-heading text-heading-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  Posting Lokasi Favorit Publik
                </h2>
                <p className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {mapSettings.moderationNotice}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsComposerOpen(false)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-light-outline-variant text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface"
                aria-label="Tutup form lokasi favorit"
              >
                <MaterialIcon name="close" size={20} />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-body-xs dark:border-dark-outline-variant dark:bg-dark-surface-container-low">
              <span className="font-mono tabular-nums text-light-on-surface dark:text-dark-on-surface">
                Koordinat: {draftLat.toFixed(5)}, {draftLng.toFixed(5)}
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
                className="inline-flex items-center gap-1 rounded-lg bg-sky-600 px-2.5 py-1.5 font-bold text-white"
              >
                <MaterialIcon name="my_location" size={14} />
                <span>Pakai GPS Sekarang</span>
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
                onClick={() => photoInputRef.current?.click()}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-light-outline-variant px-3 font-body text-label-md font-bold text-light-on-surface dark:border-dark-outline-variant dark:text-dark-on-surface"
              >
                <MaterialIcon name="add_a_photo" size={18} />
                <span>{draftImageDataUrl ? 'Ganti Foto Lokasi' : 'Tambah Foto (Opsional)'}</span>
              </button>
              {draftImageDataUrl && (
                <button
                  type="button"
                  onClick={() => setDraftImageDataUrl('')}
                  className="text-label-sm font-bold text-rose-600"
                >
                  Hapus Foto
                </button>
              )}
            </div>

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
              className="mt-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-light-primary px-5 font-body text-label-lg font-bold text-light-on-primary shadow-md disabled:opacity-60 dark:bg-dark-primary dark:text-dark-on-primary"
            >
              <MaterialIcon name="send" size={18} />
              <span>{isPostingFavorite ? 'Memposting...' : 'Bagikan ke Peta Publik'}</span>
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
          <div className="z-[1100] flex flex-col gap-2 bg-slate-900/95 px-4 pb-3 pt-3 shadow-xl backdrop-blur-md">
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-md">
                  <MaterialIcon
                    name={
                      hasArrivedNotice
                        ? 'flag'
                        : getManeuverIcon(activeNavStepInfo?.step.instruction || 'Lanjutkan perjalanan')
                    }
                    size={28}
                  />
                </div>
                <div className="min-w-0">
                  <p className="font-heading text-heading-sm font-bold leading-snug text-white">
                    {hasArrivedNotice
                      ? `Anda tiba di ${navTarget.title}`
                      : activeNavStepInfo?.step.instruction ||
                        (isLoadingRoute ? 'Menghitung rute berkendara terbaik...' : `Menuju ${navTarget.title}`)}
                  </p>
                  <p className="truncate font-body text-body-xs text-slate-300">
                    Tujuan: {navTarget.title}
                    {activeNavStepInfo && activeNavStepInfo.distanceToManeuverMeters > 0
                      ? ` · Manuver dalam ${formatDistanceLabel(activeNavStepInfo.distanceToManeuverMeters)}`
                      : ''}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-2">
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
                  className="inline-flex h-11 items-center gap-1.5 rounded-xl border border-sky-400/50 bg-sky-600 px-3.5 font-body text-label-md font-bold text-white shadow-md transition-colors hover:bg-sky-500"
                  aria-label="Keluar dari navigasi ke Map"
                >
                  <MaterialIcon name="map" size={18} />
                  <span>Map</span>
                </button>
              </div>
            </div>

            {/* Device GPS Permission Prompt / Status Bar */}
            {gpsStatus !== 'granted' && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-500/50 bg-amber-950/75 px-3 py-2 text-body-xs text-amber-100">
                <div className="flex items-center gap-2">
                  <MaterialIcon
                    name={gpsStatus === 'requesting' ? 'gps_not_fixed' : 'location_off'}
                    size={18}
                    className="text-amber-300"
                  />
                  <span>
                    {gpsStatus === 'requesting'
                      ? 'Mengaktifkan GPS perangkat untuk melacak posisi berkendara...'
                      : gpsErrorDetail ||
                        'Izinkan akses GPS perangkat agar rute navigasi mengikuti perjalananmu secara real-time.'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const pos = await requestDeviceGps(false);
                    if (pos && navTarget) {
                      await fetchDrivingRoute(pos.lat, pos.lng, navTarget, false);
                    }
                  }}
                  className="h-9 shrink-0 rounded-lg bg-amber-500 px-3 font-bold text-slate-950"
                >
                  {gpsStatus === 'requesting' ? 'Menunggu GPS...' : 'Aktifkan GPS'}
                </button>
              </div>
            )}
          </div>

          {/* Full-Screen Live Driving Map Canvas */}
          <div className="relative isolate z-0 flex-1 bg-slate-900">
            <div ref={navMapElRef} className="h-full w-full" />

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
                  if (gpsCoords && navMapRef.current) {
                    navMapRef.current.flyTo([gpsCoords.lat, gpsCoords.lng], 17, { duration: 0.5 });
                  } else {
                    void requestDeviceGps(false);
                  }
                }}
                className="pointer-events-auto inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-700 bg-slate-900/90 px-4 font-body text-label-md font-bold text-white shadow-lg backdrop-blur-md"
              >
                <MaterialIcon
                  name="my_location"
                  size={20}
                  className={followUserInNav ? 'text-sky-400' : 'text-slate-300'}
                />
                <span>Pusatkan GPS</span>
              </button>
            </div>
          </div>

          {/* Bottom Driving Telemetry & Exit Controls */}
          <div className="z-[1100] flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-900/95 px-4 py-3 backdrop-blur-md">
            <div className="flex items-center gap-4 tabular-nums">
              <div>
                <p className="font-heading text-heading-sm font-extrabold text-emerald-400">
                  {formatDurationLabel(liveRemainingDurationSeconds)}
                </p>
                <p className="font-body text-body-xs text-slate-400">
                  Tiba ± {formatArrivalClock(liveRemainingDurationSeconds)}
                </p>
              </div>
              <div className="h-8 w-px bg-slate-800" />
              <div>
                <p className="font-heading text-title-sm font-bold text-white">
                  {formatDistanceLabel(liveRemainingDistanceMeters)}
                </p>
                <p className="font-body text-body-xs text-slate-400">
                  {MAP_TILE_PROVIDERS[adminNavTileStyle].label}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExitDrivingNavigation}
                className="inline-flex h-12 items-center gap-2 rounded-2xl border border-slate-600 bg-slate-800 px-4 font-body text-label-lg font-bold text-white shadow-lg transition-colors hover:bg-slate-700"
              >
                <MaterialIcon name="map" size={20} className="text-sky-400" />
                <span>Map</span>
              </button>
              <button
                type="button"
                onClick={handleExitDrivingNavigation}
                className="inline-flex h-12 items-center gap-2 rounded-2xl bg-rose-600 px-5 font-body text-label-lg font-bold text-white shadow-lg transition-colors hover:bg-rose-700"
              >
                <MaterialIcon name="close" size={20} />
                <span>Akhiri Navigasi</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
