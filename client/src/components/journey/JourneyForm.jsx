import React, { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import Input from '../common/Input';
import Button from '../common/Button';
import Modal from '../common/Modal';
import LocationMapPickerModal from '../common/LocationMapPickerModal';
import uploadApi from '../../api/uploadApi';
import {
  Bus,
  Car,
  Bike,
  ShieldAlert,
  Camera,
  MapPin,
  Locate,
  Loader2,
  X,
  CheckCircle2,
  Clock,
  Hash,
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';

const createPickerSpotIcon = () => L.divIcon({
  className: 'journey-picker-pin',
  html: '<div style="background-color:#e11d48;width:30px;height:30px;border-radius:50%;border:3px solid white;box-shadow:0 4px 12px rgba(225,29,72,.5);display:flex;align-items:center;justify-content:center"><div style="width:9px;height:9px;background-color:white;border-radius:50%"></div></div>',
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

const MapPickerClickHandler = ({ onSelect }) => {
  useMapEvents({
    click(event) {
      onSelect({ lat: event.latlng.lat, lng: event.latlng.lng });
    },
  });
  return null;
};

const reverseGeocode = async (lat, lng) => {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en&zoom=18&addressdetails=1`
    );
    const data = await response.json();
    const address = data?.address;
    const poi = data?.name || '';
    const street = [address?.house_number, address?.road || address?.pedestrian].filter(Boolean).join(' ');
    const area = address?.quarter || address?.neighbourhood || address?.suburb || address?.village || address?.town || address?.city_district;
    const city = address?.city || address?.town || address?.county || address?.state;
    const rawParts = [poi, street, area, city].filter(Boolean);
    const unique = [];
    const seen = new Set();
    for (const part of rawParts) {
      const key = String(part).trim().toLowerCase();
      if (key && !seen.has(key)) {
        seen.add(key);
        unique.push(String(part).trim());
      }
    }
    if (unique.length) return unique.join(', ');
    return data?.display_name?.split(',').slice(0, 3).join(', ').trim();
  } catch (error) {
    console.error('Reverse geocode failed:', error);
    return null;
  }
};

export const JourneyForm = ({
  formData,
  setFormData,
  onSubmit,
  loading,
}) => {
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');

  // Start Location Search State
  const [startQuery, setStartQuery] = useState(formData.startingLocation || '');
  const [startSuggestions, setStartSuggestions] = useState([]);
  const [searchingStart, setSearchingStart] = useState(false);
  const [showStartDropdown, setShowStartDropdown] = useState(false);

  // Destination Location Search State
  const [destQuery, setDestQuery] = useState(formData.destination || '');
  const [destSuggestions, setDestSuggestions] = useState([]);
  const [searchingDest, setSearchingDest] = useState(false);
  const [showDestDropdown, setShowDestDropdown] = useState(false);

  // GPS Locating State
  const [locatingGPS, setLocatingGPS] = useState(false);
  const [mapPicker, setMapPicker] = useState(null);
  const [pickerCoords, setPickerCoords] = useState(null);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);

  const startRef = useRef(null);
  const destRef = useRef(null);

  const openMapPicker = (target) => {
    const existingCoords = target === 'start' ? formData.startCoords : formData.destinationCoords;
    setPickerCoords(existingCoords || { lat: 23.8103, lng: 90.4125 });
    setMapPicker(target);
  };

  const handleConfirmMapPicker = ({ lat, lng, address }) => {
    if (!mapPicker) return;
    const isStart = mapPicker === 'start';
    const fieldName = isStart ? 'startingLocation' : 'destination';
    const coordsName = isStart ? 'startCoords' : 'destinationCoords';
    setFormData((prev) => ({
      ...prev,
      [fieldName]: address,
      [coordsName]: { lat, lng },
    }));
    if (isStart) setStartQuery(address);
    else setDestQuery(address);
    setMapPicker(null);
  };

  // Vehicle Options (Short labels for clean 5-icon mobile strip)
  const vehicleOptions = [
    { label: 'CNG', value: 'CNG Auto', icon: Bus },
    { label: 'Rickshaw', value: 'Rickshaw', icon: Bike },
    { label: 'Bus', value: 'Bus / Local Shuttle', icon: Bus },
    { label: 'Ride', value: 'Uber / Pathao Car', icon: Car },
    { label: 'Car', value: 'Taxi / Private Car', icon: Car },
  ];

  // Debounced search for Start location
  useEffect(() => {
    if (!startQuery || startQuery.length < 3) {
      setStartSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingStart(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(startQuery)}&countrycodes=bd&limit=5`
        );
        const data = await res.json();
        setStartSuggestions(data || []);
      } catch (err) {
        console.error('Start location search failed:', err);
      } finally {
        setSearchingStart(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [startQuery]);

  // Debounced search for Destination location
  useEffect(() => {
    if (!destQuery || destQuery.length < 3) {
      setDestSuggestions([]);
      return;
    }
    const timer = setTimeout(async () => {
      setSearchingDest(true);
      try {
        const res = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(destQuery)}&countrycodes=bd&limit=5`
        );
        const data = await res.json();
        setDestSuggestions(data || []);
      } catch (err) {
        console.error('Destination location search failed:', err);
      } finally {
        setSearchingDest(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [destQuery]);

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (startRef.current && !startRef.current.contains(e.target)) {
        setShowStartDropdown(false);
      }
      if (destRef.current && !destRef.current.contains(e.target)) {
        setShowDestDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle Photo Upload (Optional)
  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPhoto(true);
    setPhotoError('');
    try {
      const url = await uploadApi.uploadImage(file);
      setFormData((prev) => ({ ...prev, photoUrl: url }));
    } catch (err) {
      console.error('Photo upload error:', err);
      setPhotoError(err.message || 'Image upload failed. Please try again.');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = () => {
    setFormData((prev) => ({ ...prev, photoUrl: '' }));
  };

  // Get Current GPS Location for Start Point
  const handleUseGPSLocation = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser.');
      return;
    }

    setLocatingGPS(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;

        setFormData((prev) => ({
          ...prev,
          startingLocation: `Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
          startCoords: { lat, lng },
        }));
        setStartQuery(`Current Location (${lat.toFixed(4)}, ${lng.toFixed(4)})`);
        setLocatingGPS(false);

        // Reverse geocode to get human readable address
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`
          );
          const data = await res.json();
          if (data && data.display_name) {
            const shortName = data.display_name.split(',').slice(0, 3).join(',');
            setFormData((prev) => ({
              ...prev,
              startingLocation: shortName,
            }));
            setStartQuery(shortName);
          }
        } catch (err) {
          console.error('Reverse geocode failed:', err);
        }
      },
      (err) => {
        console.error('GPS error:', err);
        alert('Could not acquire GPS position. Please type your starting location.');
        setLocatingGPS(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const selectStartPlace = (item) => {
    const shortName = item.display_name.split(',').slice(0, 3).join(',');
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);

    setFormData((prev) => ({
      ...prev,
      startingLocation: shortName,
      startCoords: { lat, lng },
    }));
    setStartQuery(shortName);
    setShowStartDropdown(false);
  };

  const selectDestPlace = (item) => {
    const shortName = item.display_name.split(',').slice(0, 3).join(',');
    const lat = parseFloat(item.lat);
    const lng = parseFloat(item.lon);

    setFormData((prev) => ({
      ...prev,
      destination: shortName,
      destinationCoords: { lat, lng },
    }));
    setDestQuery(shortName);
    setShowDestDropdown(false);
  };

  return (
    <form onSubmit={onSubmit} className="space-y-4">
      {/* Compact 5-Icon Transport Type Selector */}
      <div className="grid grid-cols-5 gap-1.5 sm:gap-2.5">
        {vehicleOptions.map((v) => {
          const Icon = v.icon;
          const isSelected = formData.vehicleType === v.value;
          return (
            <button
              type="button"
              key={v.value}
              title={v.value}
              aria-label={v.value}
              onClick={() => setFormData((prev) => ({ ...prev, vehicleType: v.value }))}
              className={`py-2.5 px-1 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center gap-1 transition-all duration-150 cursor-pointer relative active:scale-95 ${
                isSelected
                  ? 'bg-slate-950 text-white border-slate-900 shadow-md ring-2 ring-rose-500/60'
                  : 'bg-white/90 text-slate-700 border-slate-200/90 shadow-2xs hover:bg-slate-50 hover:border-slate-300'
              }`}
            >
              {isSelected && (
                <span className="w-1.5 h-1.5 rounded-full bg-rose-400 absolute top-1.5 right-1.5 animate-pulse" />
              )}
              <Icon className={`w-4 h-4 sm:w-5 sm:h-5 transition-transform ${isSelected ? 'text-rose-400 scale-110' : 'text-slate-500'}`} />
              <span className="text-[10px] sm:text-[11px] truncate tracking-tight font-display w-full text-center">
                {v.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Starting & Destination Locations */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="relative space-y-1" ref={startRef}>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider font-display flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
              <span>Start</span>
              <span className="text-rose-500">*</span>
            </label>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={handleUseGPSLocation}
                disabled={locatingGPS}
                className="text-[10px] font-extrabold text-emerald-700 hover:text-emerald-800 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200/90 flex items-center gap-1 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                title="Use current GPS location"
              >
                {locatingGPS ? (
                  <Loader2 className="w-3 h-3 animate-spin text-emerald-600" />
                ) : (
                  <Locate className="w-3 h-3 text-emerald-600" />
                )}
                <span>GPS</span>
              </button>
              <button
                type="button"
                onClick={() => openMapPicker('start')}
                className="text-[10px] font-extrabold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-1 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
                title="Pick starting point on map"
                aria-label="Pick starting point on map"
              >
                <MapPin className="w-3 h-3 text-slate-600" />
                <span>Map</span>
              </button>
            </div>
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-emerald-600 absolute left-3.5 top-3 z-10" />
            <input
              type="text"
              placeholder="Search place name e.g. BRAC University, Farmgate..."
              value={startQuery}
              onChange={(e) => {
                setStartQuery(e.target.value);
                setFormData((prev) => ({ ...prev, startingLocation: e.target.value }));
                setShowStartDropdown(true);
              }}
              onFocus={() => setShowStartDropdown(true)}
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-500/20 shadow-2xs transition-all"
            />
          </div>

          {/* Start Search Suggestions Dropdown */}
          {showStartDropdown && (startSuggestions.length > 0 || searchingStart) && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden max-h-56 overflow-y-auto custom-scrollbar">
              {searchingStart && (
                <div className="p-3 text-xs text-slate-500 font-semibold flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                  Searching map places...
                </div>
              )}
              {startSuggestions.map((item, idx) => (
                <button
                  type="button"
                  key={item.place_id || idx}
                  onClick={() => selectStartPlace(item)}
                  className="w-full text-left p-3 hover:bg-rose-50/60 border-b border-slate-100 last:border-0 transition-all flex items-start gap-2 text-xs"
                >
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-slate-900 block font-display">
                      {item.display_name.split(',')[0]}
                    </span>
                    <span className="text-[10px] text-slate-500 line-clamp-1">
                      {item.display_name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Destination Location with Interactive Map Search */}
        <div className="relative space-y-1" ref={destRef}>
          <div className="flex items-center justify-between gap-2">
            <label className="text-[11px] font-extrabold text-slate-800 uppercase tracking-wider font-display flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
              <span>Destination</span>
              <span className="text-rose-500">*</span>
            </label>
            <button
              type="button"
              onClick={() => openMapPicker('destination')}
              className="text-[10px] font-extrabold text-slate-700 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-full border border-slate-200 flex items-center gap-1 cursor-pointer transition-all active:scale-95 whitespace-nowrap"
              title="Pick destination on map"
              aria-label="Pick destination on map"
            >
              <MapPin className="w-3 h-3 text-slate-600" />
              <span>Map</span>
            </button>
          </div>

          <div className="relative">
            <MapPin className="w-4 h-4 text-rose-600 absolute left-3.5 top-3 z-10" />
            <input
              type="text"
              placeholder="Search place name e.g. Gulshan 2 Circle, Dhanmondi..."
              value={destQuery}
              onChange={(e) => {
                setDestQuery(e.target.value);
                setFormData((prev) => ({ ...prev, destination: e.target.value }));
                setShowDestDropdown(true);
              }}
              onFocus={() => setShowDestDropdown(true)}
              required
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-rose-600 focus:ring-2 focus:ring-rose-500/20 shadow-2xs transition-all"
            />
          </div>

          {/* Destination Search Suggestions Dropdown */}
          {showDestDropdown && (destSuggestions.length > 0 || searchingDest) && (
            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl z-50 overflow-hidden max-h-56 overflow-y-auto custom-scrollbar">
              {searchingDest && (
                <div className="p-3 text-xs text-slate-500 font-semibold flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-rose-500" />
                  Searching map places...
                </div>
              )}
              {destSuggestions.map((item, idx) => (
                <button
                  type="button"
                  key={item.place_id || idx}
                  onClick={() => selectDestPlace(item)}
                  className="w-full text-left p-3 hover:bg-rose-50/60 border-b border-slate-100 last:border-0 transition-all flex items-start gap-2 text-xs"
                >
                  <MapPin className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-extrabold text-slate-900 block font-display">
                      {item.display_name.split(',')[0]}
                    </span>
                    <span className="text-[10px] text-slate-500 line-clamp-1">
                      {item.display_name}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Journey location picker */}
      <LocationMapPickerModal
        isOpen={Boolean(mapPicker)}
        onClose={() => setMapPicker(null)}
        initialCoords={pickerCoords}
        onConfirm={handleConfirmMapPicker}
        title={mapPicker === 'start' ? 'Select Starting Location' : 'Select Destination Location'}
        subtitle={
          mapPicker === 'start'
            ? 'Pan or drag map to place center pin at your starting origin point.'
            : 'Pan or drag map to place center pin at your destination arrival point.'
        }
      />

      {/* Compact 2-Column Essential Row: Number Plate & ETA */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
        <div className="space-y-1">
          <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider font-display flex items-center gap-1">
            <Hash className="w-3 h-3 text-slate-400" />
            <span>Plate</span>
          </label>
          <input
            type="text"
            name="numberPlate"
            placeholder="Dhaka Metro-GA..."
            value={formData.numberPlate || ''}
            onChange={(e) => setFormData((prev) => ({ ...prev, numberPlate: e.target.value }))}
            className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900 shadow-2xs"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[11px] font-extrabold text-slate-700 uppercase tracking-wider font-display flex items-center gap-1">
            <Clock className="w-3 h-3 text-slate-400" />
            <span>ETA (Mins) *</span>
          </label>
          <input
            type="number"
            name="estimatedTimeMinutes"
            value={formData.estimatedTimeMinutes || 30}
            onChange={(e) => setFormData((prev) => ({ ...prev, estimatedTimeMinutes: parseInt(e.target.value) || 30 }))}
            min="5"
            max="300"
            required
            className="w-full px-3 py-2.5 rounded-xl bg-white border border-slate-300 text-xs font-semibold text-slate-900 focus:outline-none focus:border-slate-900 shadow-2xs"
          />
        </div>
      </div>

      {/* Compact Icon-First Action Strip: Photo Upload + Optional Details Toggle */}
      <div className="flex flex-wrap items-center gap-2">
        {formData.photoUrl ? (
          <div className="relative inline-flex items-center gap-2 p-1.5 pr-3 rounded-full bg-emerald-50 border border-emerald-200">
            <img
              src={formData.photoUrl}
              alt="Vehicle"
              className="w-7 h-7 rounded-full object-cover border border-emerald-300"
            />
            <span className="text-[11px] font-bold text-emerald-800 flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
              Photo Attached
            </span>
            <button
              type="button"
              onClick={handleRemovePhoto}
              className="p-1 bg-rose-600 text-white rounded-full hover:bg-rose-700 cursor-pointer"
              title="Remove Photo"
              aria-label="Remove Photo"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        ) : (
          <label
            title="Attach vehicle or number plate photo (optional)"
            className="cursor-pointer h-10 px-3.5 bg-slate-50 hover:bg-slate-100 text-slate-800 border border-slate-200 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95"
          >
            {uploadingPhoto ? (
              <Loader2 className="w-4 h-4 animate-spin text-rose-600" />
            ) : (
              <Camera className="w-4 h-4 text-rose-600" />
            )}
            <span>{uploadingPhoto ? 'Uploading...' : 'Vehicle Photo'}</span>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              disabled={uploadingPhoto}
              className="hidden"
            />
          </label>
        )}

        <button
          type="button"
          onClick={() => setShowOptionalDetails((prev) => !prev)}
          title="Add vehicle color or driver description (optional)"
          className="h-10 px-3.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-full text-xs font-bold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
          <span>More Details</span>
          {showOptionalDetails ? (
            <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
          ) : (
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          )}
        </button>
      </div>

      {photoError && (
        <p className="text-xs text-rose-600 font-semibold">{photoError}</p>
      )}

      {/* Expandable Optional Vehicle Color & Driver Description */}
      {showOptionalDetails && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50/80 border border-slate-200/80 animate-fade-up">
          <Input
            label="Vehicle Color (Optional)"
            name="vehicleColor"
            placeholder="e.g. Green / Yellow / Black"
            value={formData.vehicleColor || ''}
            onChange={(e) => setFormData((prev) => ({ ...prev, vehicleColor: e.target.value }))}
          />
          <Input
            label="Driver Notes (Optional)"
            name="driverDescription"
            placeholder="e.g. Driver wearing blue shirt"
            value={formData.driverDescription || ''}
            onChange={(e) => setFormData((prev) => ({ ...prev, driverDescription: e.target.value }))}
          />
        </div>
      )}

      {/* Start Live Monitoring Action Button */}
      <Button
        type="submit"
        variant="brand"
        loading={loading}
        className="btn-glossy w-full h-12 rounded-full text-sm font-black shadow-lg shadow-rose-600/25 cursor-pointer tracking-tight"
      >
        <ShieldAlert className="w-4 h-4 mr-2" />
        <span>Start Safe Journey</span>
      </Button>
    </form>
  );
};

export default JourneyForm;
