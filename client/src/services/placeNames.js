// Names a point the person picked on the map, down to the building or street.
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

export const describePlace = async (lat, lng) => {
  const dedupeParts = (parts) => {
    const tokens = parts
      .filter(Boolean)
      .flatMap((part) => String(part).split(','))
      .map((t) => translateLocation(t.trim()) || t.trim())
      .filter(Boolean);

    const unique = [];
    const seen = new Set();
    for (const token of tokens) {
      const key = token.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(token);
      }
    }
    return unique.join(', ');
  };

  // 1. Primary: Nominatim zoom=18 (exact building / POI / street level)
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=en`,
      { headers: { 'Accept-Language': 'en' } }
    );
    if (response.ok) {
      const data = await response.json();
      const addr = data.address || {};
      const poi = data.name || '';
      const street = [addr.house_number, addr.road || addr.pedestrian].filter(Boolean).join(' ');
      const quarter = addr.quarter || addr.neighbourhood || '';
      const area = addr.suburb || addr.residential || addr.city_district || '';
      const city = addr.city || addr.town || addr.county || 'Dhaka';

      const formatted = dedupeParts([poi, street, quarter, area, city]);
      if (formatted && formatted.length > 3) return formatted;
    }
  } catch (err) {
    console.warn('[MapPicker Nominatim Warning]', err.message);
  }

  // 2. Fallback: Photon Komoot (exact POI / street / locality)
  try {
    const photonRes = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`);
    if (photonRes.ok) {
      const pData = await photonRes.json();
      const prop = pData?.features?.[0]?.properties;
      if (prop) {
        const street = prop.street
          ? prop.housenumber
            ? `House ${prop.housenumber}, ${prop.street}`
            : prop.street
          : '';
        const formatted = dedupeParts([
          prop.name,
          street,
          prop.locality || prop.district,
          prop.city || 'Dhaka',
        ]);
        if (formatted && formatted.length > 3) return formatted;
      }
    }
  } catch (_) {}

  // 3. Backup: BigDataCloud
  try {
    const bdcRes = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`
    );
    if (bdcRes.ok) {
      const bdcData = await bdcRes.json();
      const locality = bdcData.locality || bdcData.city || '';
      const country = bdcData.countryName || 'Bangladesh';
      const informative = (bdcData.localityInfo?.informative || [])
        .map((i) => i.name)
        .filter((n) => n && n !== 'Asia' && n !== 'Indian subcontinent' && !n.includes('/') && n !== country);

      const specificArea = informative.length > 0 ? informative.slice(0, 2).join(', ') : locality;
      const fullName = [specificArea, bdcData.city || country].filter(Boolean).join(', ');
      if (fullName) return fullName;
    }
  } catch (_) {}

  return `${lat.toFixed(4)}° N, ${lng.toFixed(4)}° E`;
};
