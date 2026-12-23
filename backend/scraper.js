// ============================================================
// scraper.js — Google Places API search for local business leads
// ============================================================

const axios = require('axios');
const { v4: uuidv4 } = require('uuid');

const API_KEY = process.env.GOOGLE_PLACES_API_KEY;
const SEARCH_URL = 'https://places.googleapis.com/v1/places:searchText';
const FIELDS = [
  'places.displayName', 'places.formattedAddress',
  'places.nationalPhoneNumber', 'places.websiteUri', 'nextPageToken',
].join(',');
const MAX_PAGES = 3;           // 20 results per page; Google caps a search at 60
const PAGINATION_DELAY = 2000; // short pause before asking for the next page

async function scrapeLeads(businessType, city, state) {
  if (!API_KEY) {
    console.warn('[scraper] No GOOGLE_PLACES_API_KEY set — returning demo data');
    return generateDemoLeads(businessType, city, state);
  }

  const query = `${businessType} in ${city} ${state}`;
  console.log(`[scraper] Searching Places API: "${query}"`);

  try {
    const places = await textSearch(query);
    return places.map((place) => buildLead({
      name: place.displayName?.text,
      phone: place.nationalPhoneNumber,
      address: place.formattedAddress,
      website: place.websiteUri,
      businessType, city, state,
    }));
  } catch (err) {
    throw new Error(`Google Places search failed: ${err.message}`);
  }
}

async function textSearch(query) {
  const results = [];
  let pageToken;

  for (let page = 0; page < MAX_PAGES; page++) {
    if (pageToken) await sleep(PAGINATION_DELAY);

    try {
      const { data } = await axios.post(
        SEARCH_URL,
        { textQuery: query, includePureServiceAreaBusinesses: true, pageToken },
        { headers: { 'X-Goog-Api-Key': API_KEY, 'X-Goog-FieldMask': FIELDS } }
      );
      results.push(...(data.places || []));
      pageToken = data.nextPageToken;
    } catch (err) {
      const reason = err.response?.data?.error?.message || err.message;
      if (page === 0) throw new Error(reason);
      // Don't discard pages we already fetched — return what we have.
      console.warn(`[scraper] Stopping pagination at page ${page}: ${reason}`);
      break;
    }

    if (!pageToken) break;
  }

  return results;
}

function buildLead({ name, phone, address, website, businessType, city, state }) {
  return {
    id: uuidv4(),
    businessName: name || 'Unknown Business',
    phone: phone || 'N/A',
    address: address || `${city}, ${state}`,
    city, state,
    website: website || null,
    websiteMissing: !website,
    niche: businessType,
    notes: '',
    status: 'New',
    emailGenerated: false,
    dateAdded: new Date().toISOString(),
  };
}

function generateDemoLeads(businessType, city, state) {
  const firstNames = ['Premier','Elite','Reliable','Quick','City','Metro','Ace','Pro','Star','AllStar','Affordable','Hometown','Express','First Choice','Superior'];
  const suffixes = ['Services','Solutions','Co','LLC','Group','Pros','& Sons','Inc'];
  const count = 8 + Math.floor(Math.random() * 5);
  const leads = [];

  for (let i = 0; i < count; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const suffix = suffixes[Math.floor(Math.random() * suffixes.length)];
    const nicheTitle = capitalize(businessType);
    const name = `${firstName} ${nicheTitle} ${suffix}`;
    const hasWebsite = Math.random() > 0.6;
    const website = hasWebsite ? `https://www.${firstName.toLowerCase()}${nicheTitle.toLowerCase()}.com` : null;

    leads.push(buildLead({
      name, phone: randomPhone(),
      address: `${100 + Math.floor(Math.random() * 9000)} Main St, ${city}, ${state}`,
      website, businessType, city, state,
    }));
  }
  return leads;
}

function capitalize(str) { return str.charAt(0).toUpperCase() + str.slice(1); }
function randomPhone() {
  const a = 200 + Math.floor(Math.random() * 800);
  const b = 200 + Math.floor(Math.random() * 800);
  const c = 1000 + Math.floor(Math.random() * 9000);
  return `(${a}) ${b}-${c}`;
}
function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

module.exports = { scrapeLeads };