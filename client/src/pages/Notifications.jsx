import React, { useState, useEffect } from 'react';
import { useNotifications } from '../context/NotificationContext';
import { AuthContext } from '../context/AuthContext';
import API from '../api/axiosConfig';
import {
  Siren,
  Bell,
  MapPin,
  ExternalLink,
  Clock,
  User,
  CheckCheck,
  AlertTriangle,
  ShieldCheck,
  PhoneCall,
  Navigation,
  CheckCircle2,
  Filter,
  Radio,
  Share2,
  HardDrive,
  Lock,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import EvidenceLockerViewer from '../components/emergency/EvidenceLockerViewer';

const translateLocation = (str) => {
  if (!str) return '';
  let result = str
    .replace(/বসুন্ধরা আবাসিক এলাকা/g, 'Bashundhara Residential Area')
    .replace(/বসুন্ধরা/g, 'Bashundhara R/A')
    .replace(/আবাসিক এলাকা/g, 'Residential Area')
    .replace(/ব্লক/g, 'Block')
    .replace(/রোড/g, 'Road')
    .replace(/সেক্টর/g, 'Sector')
    .replace(/ঢাকা/g, 'Dhaka')
    .replace(/কুড়িল/g, 'Kuril')
    .replace(/উত্তরা/g, 'Uttara')
    .replace(/ধানমন্ডি/g, 'Dhanmondi')
    .replace(/গুলশান/g, 'Gulshan')
    .replace(/বনানী/g, 'Banani')
    .replace(/মিরপুর/g, 'Mirpur')
    .replace(/মোহাম্মদপুর/g, 'Mohammadpur')
    .replace(/তেজগাঁও/g, 'Tejgaon')
    .replace(/মহাখালী/g, 'Mohakhali');

  return result.replace(/[\u0980-\u09FF]+/g, '').trim();
};

const LocationName = ({ lat, lng, address }) => {
  // If address is actually a vehicle descriptor (e.g. "Taxi -> Dest: Bashundhara"), do not treat it as physical location
  const isTransitDescriptor = address && (
    address.includes('-> Dest:') ||
    address.includes('->') ||
    address.toLowerCase().includes('metro') ||
    address.toLowerCase().includes('cng')
  );
  const initialValidAddress = isTransitDescriptor ? '' : address;

  const [locationName, setLocationName] = useState(initialValidAddress || '');
  const [loading, setLoading] = useState(!initialValidAddress);

  useEffect(() => {
    if (initialValidAddress && initialValidAddress.length > 4) {
      setLocationName(initialValidAddress);
      setLoading(false);
      return;
    }

    if (typeof lat !== 'number' || typeof lng !== 'number' || isNaN(lat) || isNaN(lng)) {
      setLoading(false);
      return;
    }

    let isMounted = true;

    const fetchWithTimeout = async (url, timeoutMs = 3000) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { 'Accept-Language': 'en' },
        });
        clearTimeout(timer);
        return res;
      } catch (err) {
        clearTimeout(timer);
        throw err;
      }
    };

    const fetchLocationName = async () => {
      try {
        // 1. Primary: Nominatim OpenStreetMap (High accuracy place & street names)
        try {
          const nomRes = await fetchWithTimeout(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&accept-language=en`,
            3000
          );
          if (nomRes.ok) {
            const data = await nomRes.json();
            const addr = data.address || {};
            const road = translateLocation(addr.road || addr.pedestrian || data.name || '');
            const quarter = translateLocation(addr.quarter || addr.suburb || addr.neighbourhood || '');
            const area = translateLocation(addr.suburb || addr.residential || addr.district || '');
            const city = translateLocation(addr.city || addr.town || addr.county || '') || 'Dhaka';

            const rawParts = [road, quarter, area, city].filter(Boolean);
            const allTokens = rawParts
              .flatMap((part) => part.split(','))
              .map((t) => t.trim())
              .filter(Boolean);

            const uniqueTokens = [];
            const seen = new Set();
            for (const token of allTokens) {
              const normalized = token.toLowerCase();
              if (!seen.has(normalized)) {
                seen.add(normalized);
                uniqueTokens.push(token);
              }
            }

            const formattedAddress = uniqueTokens.join(', ');
            if (isMounted && formattedAddress && formattedAddress.length > 3) {
              setLocationName(formattedAddress);
              return;
            }
          }
        } catch (_) {}

        // 2. Backup: BigDataCloud Reverse Geocoding
        try {
          const bdcRes = await fetchWithTimeout(
            `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`,
            2500
          );
          if (bdcRes.ok) {
            const bdcData = await bdcRes.json();
            if (isMounted && bdcData) {
              const locality = bdcData.locality || bdcData.city || '';
              const country = bdcData.countryName || 'Bangladesh';
              const informative = (bdcData.localityInfo?.informative || [])
                .map((i) => i.name)
                .filter((n) => n && n !== 'Asia' && n !== 'Indian subcontinent' && !n.includes('/') && n !== country);

              const specificArea = informative.length > 0 ? informative.slice(0, 2).join(', ') : locality;
              const fullName = [specificArea, bdcData.city || country].filter(Boolean).join(', ');
              if (fullName && fullName.length > 3) {
                setLocationName(fullName);
                return;
              }
            }
          }
        } catch (_) {}

        // 3. Fallback: Photon Komoot
        try {
          const res = await fetchWithTimeout(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`, 2500);
          if (res.ok) {
            const data = await res.json();
            const prop = data?.features?.[0]?.properties;
            if (isMounted && prop) {
              const buildingOrPlace = prop.name || '';
              const street = prop.street ? (prop.housenumber ? `House ${prop.housenumber}, ${prop.street}` : prop.street) : '';
              const locality = translateLocation(prop.locality);
              const district = translateLocation(prop.district);
              const city = translateLocation(prop.city) || 'Dhaka';

              const rawParts = [buildingOrPlace, street, locality, district, city].filter(Boolean);
              const exactAddress = rawParts.join(', ');
              if (exactAddress) {
                setLocationName(exactAddress);
                return;
              }
            }
          }
        } catch (_) {}
      } catch (e) {
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchLocationName();
    return () => {
      isMounted = false;
    };
  }, [lat, lng, address]);

  if (loading) {
    return <span className="text-slate-400 font-medium animate-pulse">Resolving place name...</span>;
  }

  if (locationName) {
    return <span className="text-slate-900 font-extrabold text-sm">{locationName}</span>;
  }

  return (
    <span className="text-slate-700 font-bold">
      {typeof lat === 'number' && typeof lng === 'number'
        ? `Location near ${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`
        : 'GPS Location Telemetry'}
    </span>
  );
};

export const Notifications = () => {
  const { notifications, unreadCount, markAsRead, markAllAsRead, markAsResolved } = useNotifications();
  const { user } = React.useContext(AuthContext);
  const [activeFilter, setActiveFilter] = useState('ALL');
  const [resolvingId, setResolvingId] = useState(null);
  const [markingAllRead, setMarkingAllRead] = useState(false);
  const [expandedEvidenceId, setExpandedEvidenceId] = useState(null);

  const filteredNotifications = notifications.filter((notif) => {
    if (activeFilter === 'UNREAD') return notif.status !== 'RESOLVED';
    if (activeFilter === 'RESOLVED') return notif.status === 'RESOLVED';
    return true;
  });

  const activeCount = notifications.filter((notif) => notif.status !== 'RESOLVED').length;
  const resolvedCount = notifications.filter((notif) => notif.status === 'RESOLVED').length;

  const resolveAlert = async (notification) => {
    const alertId = notification.emergencyId || notification.id;
    setResolvingId(String(alertId));
    try {
      if (notification.type === 'WARNING' || notification.notificationType === 'FEELING_UNSAFE') {
        try {
          await API.put(`/notifications/${notification.id}/resolve`);
        } catch {
          await API.put(`/emergency/${alertId}/resolve`);
        }
      } else {
        try {
          await API.put(`/emergency/${alertId}/resolve`);
        } catch {
          await API.put(`/notifications/${notification.id}/resolve`);
        }
      }
      markAsResolved(notification.id);
    } catch (error) {
      console.error('Failed to resolve emergency alert:', error);
    } finally {
      setResolvingId(null);
    }
  };

  const handleMarkAllAsRead = () => {
    setMarkingAllRead(true);
    markAllAsRead();
    setMarkingAllRead(false);
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Just now';
    const date = new Date(dateString);
    return isNaN(date.getTime())
      ? dateString
      : date.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
  };

  return (
    <div className="w-full min-w-0 max-w-4xl mx-auto space-y-4 pb-4 animate-page-enter">
      {/* Slim Mobile-First Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-200/70 min-w-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center shrink-0 shadow-2xs">
            <Siren className="w-4 h-4 animate-pulse" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <h1 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight font-display truncate">
              Alerts
            </h1>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-200 text-[10px] font-black text-slate-700 whitespace-nowrap shrink-0">
              {notifications.length}
            </span>
          </div>
        </div>

        {notifications.length > 0 && unreadCount > 0 && (
          <button
            type="button"
            onClick={handleMarkAllAsRead}
            disabled={markingAllRead}
            title="Mark all notifications as read"
            className="h-9 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-full transition-all shadow-2xs active:scale-95 flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden sm:inline">{markingAllRead ? 'Marking...' : 'Mark All Read'}</span>
          </button>
        )}
      </div>

      {/* Responsive 3-Column Segmented Filter Pills (Never overflows or clips) */}
      <div className="grid grid-cols-3 gap-1 p-1 bg-white/90 border border-slate-200/90 rounded-full text-[11px] sm:text-xs shadow-2xs w-full">
        <button
          type="button"
          onClick={() => setActiveFilter('ALL')}
          className={`py-2 px-1.5 sm:px-3 rounded-full font-bold transition-all duration-200 cursor-pointer active:scale-95 whitespace-nowrap text-center truncate font-display ${
            activeFilter === 'ALL'
              ? 'bg-slate-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All ({notifications.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('UNREAD')}
          className={`py-2 px-1.5 sm:px-3 rounded-full font-bold transition-all duration-200 cursor-pointer flex items-center justify-center gap-1 active:scale-95 whitespace-nowrap truncate font-display ${
            activeFilter === 'UNREAD'
              ? 'bg-rose-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse shrink-0" />
          <span className="truncate">Active ({activeCount})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveFilter('RESOLVED')}
          className={`py-2 px-1.5 sm:px-3 rounded-full font-bold transition-all duration-200 cursor-pointer active:scale-95 whitespace-nowrap text-center truncate font-display ${
            activeFilter === 'RESOLVED'
              ? 'bg-emerald-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Resolved ({resolvedCount})
        </button>
      </div>

      {/* Smoothly Transitioning Tab Content */}
      <div key={activeFilter} className="animate-fade-up w-full min-w-0">
        {filteredNotifications.length === 0 ? (
          <div className="bento-container p-8 sm:p-10 text-center space-y-3 shadow-card border border-white/80 w-full">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 mx-auto flex items-center justify-center border border-emerald-200/80 shadow-2xs">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div className="space-y-1 max-w-xs mx-auto">
              <h2 className="text-base font-extrabold text-slate-900 font-display">
                {activeFilter === 'RESOLVED'
                  ? 'No Resolved Alerts'
                  : activeFilter === 'UNREAD'
                  ? 'No Active SOS Signals'
                  : 'All Commuters Safe'}
              </h2>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                {activeFilter === 'RESOLVED'
                  ? 'Resolved alerts will appear here.'
                  : activeFilter === 'UNREAD'
                  ? 'No active distress signals right now.'
                  : 'Live SOS and safety alerts will appear here.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-3 w-full min-w-0">
            {filteredNotifications.map((notif) => {
              const isUnread = !notif.read;
              const lat = notif.location?.latitude ?? notif.location?.lat ?? notif.latitude;
              const lng = notif.location?.longitude ?? notif.location?.lng ?? notif.longitude;
              const hasCoords = typeof lat === 'number' && typeof lng === 'number' && !isNaN(lat) && !isNaN(lng);
              const mapUrl = hasCoords ? `https://www.google.com/maps?q=${lat},${lng}` : '#';

              const commuterName = notif.user?.name || 'Commuter';
              const commuterPhone = notif.user?.phone || '';
              const isResolved = notif.status === 'RESOLVED';
              const isSilentDuress =
                !isResolved &&
                (notif.alertType === 'SILENT_DURESS' ||
                  notif.type === 'SILENT_DURESS' ||
                  notif.severity === 'CRITICAL');
              const isUnsafeWarning =
                !isResolved &&
                (notif.alertType === 'FEELING_UNSAFE' || notif.type === 'FEELING_UNSAFE');

              return (
                <div
                  key={notif.id}
                  className={`w-full min-w-0 p-3.5 sm:p-4 rounded-2xl border transition-all duration-200 relative overflow-hidden ${
                    isSilentDuress
                      ? 'bg-gradient-to-br from-slate-950 via-rose-950 to-slate-950 text-white border-2 border-rose-500 shadow-[0_12px_35px_-5px_rgba(225,29,72,0.45)] ring-2 ring-rose-500/30'
                      : !isResolved
                      ? 'bento-container border-rose-300 shadow-card bg-white/95'
                      : 'bento-container border-white/90 shadow-2xs bg-white/80'
                  }`}
                >
                  {isUnread && !isResolved && (
                    <div className={`absolute top-0 left-0 bottom-0 w-1.5 ${isSilentDuress ? 'bg-rose-500 animate-pulse' : 'bg-rose-600'}`} />
                  )}

                  <div className="space-y-2.5 min-w-0">
                    {/* Top Status & Timestamp */}
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider whitespace-nowrap shrink-0 ${
                            isSilentDuress
                              ? 'bg-rose-600 text-white border border-rose-400/50 animate-pulse shadow-sm'
                              : !isResolved
                              ? isUnsafeWarning
                                ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                : 'bg-rose-600 text-white'
                              : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {!isResolved ? (
                            isUnsafeWarning ? (
                              <AlertTriangle className="w-3 h-3 text-amber-700" />
                            ) : (
                              <Siren className="w-3 h-3 text-white" />
                            )
                          ) : (
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          )}
                          <span>
                            {isSilentDuress
                              ? 'CRITICAL · SILENT DURESS'
                              : !isResolved
                              ? isUnsafeWarning
                                ? 'UNSAFE'
                                : 'ACTIVE SOS'
                              : 'RESOLVED'}
                          </span>
                        </span>

                        {isSilentDuress && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-500/20 border border-rose-400/40 text-[9px] font-black text-rose-200 uppercase tracking-wider whitespace-nowrap">
                            Covert Escalation
                          </span>
                        )}

                        {isUnread && !isResolved && !isSilentDuress && (
                          <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" title="Unread" />
                        )}
                      </div>

                      <div className={`flex items-center gap-1 text-[10px] sm:text-[11px] font-medium whitespace-nowrap shrink-0 ${isSilentDuress ? 'text-rose-200/90' : 'text-slate-500'}`}>
                        <Clock className={`w-3 h-3 shrink-0 ${isSilentDuress ? 'text-rose-300' : 'text-slate-400'}`} />
                        <span>{formatDate(notif.timestamp)}</span>
                      </div>
                    </div>

                    {/* Urgent Police Dispatch Banner for Silent Duress */}
                    {isSilentDuress && (
                      <div className="px-3 py-2 rounded-xl bg-rose-600/25 border border-rose-500/50 flex items-center gap-2 text-[11px] font-extrabold text-rose-100">
                        <AlertTriangle className="w-4 h-4 text-rose-300 shrink-0 animate-bounce" />
                        <span>Silent Duress PIN used under coercion. Contact police (999) immediately!</span>
                      </div>
                    )}

                    {/* Commuter + Message */}
                    <div className="flex items-start gap-2.5 min-w-0">
                      {notif.user?.avatarUrl ? (
                        <img
                          src={notif.user.avatarUrl}
                          alt={commuterName}
                          className={`w-9 h-9 rounded-full object-cover border shrink-0 ${isSilentDuress ? 'border-rose-400' : 'border-slate-200'}`}
                        />
                      ) : (
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isSilentDuress ? 'bg-rose-600 text-white' : 'bg-slate-900 text-white'}`}>
                          <User className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className={`font-extrabold text-xs sm:text-sm truncate font-display ${isSilentDuress ? 'text-white' : 'text-slate-900'}`}>
                            {commuterName}
                          </p>
                          {commuterPhone && (
                            <span className={`text-[11px] font-mono truncate ${isSilentDuress ? 'text-rose-200' : 'text-slate-500'}`}>
                              {commuterPhone}
                            </span>
                          )}
                        </div>
                        <p className={`text-xs font-medium leading-snug mt-0.5 break-words ${isSilentDuress ? 'text-rose-100/90' : 'text-slate-600'}`}>
                          {notif.message || 'Emergency trigger initiated by commuter.'}
                        </p>
                      </div>
                    </div>

                    {/* Compact Location Strip */}
                    <div
                      className={`px-3 py-2 rounded-xl border flex items-center gap-2 text-xs min-w-0 overflow-hidden ${
                        isSilentDuress
                          ? 'bg-slate-900/80 border-rose-500/35 text-white'
                          : 'bg-slate-50/90 border-slate-200/80 text-slate-800'
                      }`}
                    >
                      <MapPin className={`w-3.5 h-3.5 shrink-0 ${isSilentDuress ? 'text-rose-400' : 'text-rose-600'}`} />
                      <div className={`min-w-0 flex-1 font-semibold truncate ${isSilentDuress ? 'text-white [&_span]:text-white' : 'text-slate-800'}`}>
                        {notif.location?.source === 'LAST_KNOWN' ? (
                          <span title={notif.location.address}>{notif.location.address}</span>
                        ) : hasCoords ? (
                          <LocationName lat={lat} lng={lng} address={notif.location?.address} />
                        ) : (
                          <span className="text-slate-400 font-normal">Location unavailable</span>
                        )}
                      </div>
                    </div>

                    {/* Icon-First Action Bar */}
                    <div className="pt-1 flex flex-wrap items-center gap-1.5 text-xs min-w-0">
                      {(notif.trackingToken || notif.trackingUrl) && !isResolved && (
                        <a
                          href={notif.trackingToken ? `/track/${notif.trackingToken}` : notif.trackingUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open Live Tracking Map"
                          className="btn-glossy h-9 px-3 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer whitespace-nowrap"
                        >
                          <Radio className="w-3.5 h-3.5 text-white animate-pulse shrink-0" />
                          <span>Track</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          const emergencyId = String(notif.emergencyId || notif.id);
                          setExpandedEvidenceId(expandedEvidenceId === emergencyId ? null : emergencyId);
                        }}
                        title="Evidence Locker"
                        aria-label="Evidence Locker"
                        className={`h-9 px-2.5 sm:px-3 border rounded-full text-xs font-bold transition-colors flex items-center gap-1 shadow-2xs cursor-pointer whitespace-nowrap ${
                          isSilentDuress
                            ? 'bg-slate-900 hover:bg-slate-800 text-white border-rose-500/40'
                            : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                        }`}
                      >
                        <HardDrive className={`w-3.5 h-3.5 shrink-0 ${isSilentDuress ? 'text-rose-300' : 'text-slate-600'}`} />
                        <span className="hidden sm:inline">Evidence</span>
                        {expandedEvidenceId === String(notif.emergencyId || notif.id) ? (
                          <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                        )}
                      </button>

                      {!isResolved && (
                        <a
                          href="tel:999"
                          title="Call National Emergency 999"
                          aria-label="Call 999"
                          className={`h-9 px-2.5 border rounded-full text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap ${
                            isSilentDuress
                              ? 'bg-white text-rose-700 border-white hover:bg-rose-50 shadow-sm'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border-rose-200'
                          }`}
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                          <span>999</span>
                        </a>
                      )}

                      {commuterPhone && !isResolved && (
                        <a
                          href={`tel:${commuterPhone}`}
                          title={`Call ${commuterName}`}
                          aria-label={`Call ${commuterName}`}
                          className={`h-9 w-9 sm:w-auto sm:px-3 border rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-2xs whitespace-nowrap ${
                            isSilentDuress
                              ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700'
                              : 'bg-white hover:bg-slate-50 text-slate-800 border-slate-200'
                          }`}
                        >
                          <PhoneCall className={`w-3.5 h-3.5 shrink-0 ${isSilentDuress ? 'text-rose-300' : 'text-slate-600'}`} />
                          <span className="hidden sm:inline">Call</span>
                        </a>
                      )}

                      {hasCoords && (
                        <a
                          href={mapUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Open in Google Maps"
                          aria-label="Open in Google Maps"
                          className={`h-9 w-9 sm:w-auto sm:px-3 border rounded-full text-xs font-bold transition-colors flex items-center justify-center gap-1 shadow-2xs whitespace-nowrap ${
                            isSilentDuress
                              ? 'bg-slate-900 hover:bg-slate-800 text-white border-slate-700'
                              : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                          }`}
                        >
                          <Navigation className={`w-3.5 h-3.5 shrink-0 ${isSilentDuress ? 'text-rose-300' : 'text-slate-500'}`} />
                          <span className="hidden sm:inline">Map</span>
                        </a>
                      )}

                      {!isResolved && user && (
                        <button
                          type="button"
                          onClick={() => resolveAlert(notif)}
                          disabled={resolvingId === String(notif.emergencyId || notif.id)}
                          title="Mark Alert Resolved"
                          className={`h-9 px-3 rounded-full text-xs font-bold transition-colors flex items-center gap-1.5 shadow-2xs cursor-pointer ml-auto whitespace-nowrap ${
                            isSilentDuress
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-slate-900 hover:bg-slate-800 text-white'
                          }`}
                        >
                          <CheckCircle2 className={`w-3.5 h-3.5 shrink-0 ${isSilentDuress ? 'text-white' : 'text-emerald-400'}`} />
                          <span>{resolvingId === String(notif.emergencyId || notif.id) ? '...' : 'Resolve'}</span>
                        </button>
                      )}
                    </div>

                    {/* Expandable Evidence Locker Section */}
                    {expandedEvidenceId === String(notif.emergencyId || notif.id) && (
                      <div className="pt-3 mt-2 border-t border-slate-200 min-w-0 overflow-hidden">
                        <EvidenceLockerViewer
                          emergencyId={notif.emergencyId || notif.id}
                          isLive={!isResolved}
                        />
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
