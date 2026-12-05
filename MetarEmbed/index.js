// GÖNDERDİĞİNİZ SUNUCU KODUNUN DÜZELTİLMİŞ HALİ
// (server.js, index.js, veya app.js)

const express = require('express');
const fetch = require('node-fetch'); 
const cors = require('cors');
const app = express();

app.use(cors());
app.use(express.static('public')); 

// --- Yardımcı Fonksiyonlar (Değişiklik yok) ---
function calculateRelativeHumidity(tempC, dewpointC) {
if (tempC === null || dewpointC === null || isNaN(tempC) || isNaN(dewpointC)) {
return null;
}
const a = 17.27;
const b = 237.7;
const alphaDew = (a * dewpointC) / (b + dewpointC);
const alphaTemp = (a * tempC) / (b + tempC);
const rh = 100 * (Math.exp(alphaDew) / Math.exp(alphaTemp));
return Math.max(0, Math.min(100, Math.round(rh)));
}
function convertUTCtoIstanbul(utcTimeString) {
if (!utcTimeString) return '--:--'; 
  const utcDate = new Date(utcTimeString);
const istanbulTime = new Date(utcDate.toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
const hours = String(istanbulTime.getHours()).padStart(2, '0');
const minutes = String(istanbulTime.getMinutes()).padStart(2, '0');
return `${hours}:${minutes}`;
}
function formatVisibility(visibilityMeters) {
if (!visibilityMeters || visibilityMeters >= 9999) {
return '10 km+';
}
  if (visibilityMeters < 1000) {
    return `${visibilityMeters} m`;
  }
const km = visibilityMeters / 1000;
return `${km.toFixed(1)} km`;
}
function formatCeiling(clouds) {
if (!clouds || clouds.length === 0) {
return 'N/A';
}
for (let cloud of clouds) {
if (cloud.type === 'BKN' || cloud.type === 'OVC') {
const altitudeFeet = cloud.altitude * 100;
return `${altitudeFeet.toLocaleString('en-US')} ft`;
}
}
return 'N/A';
}
// --- Bitiş Yardımcı Fonksiyonlar ---


// GÜNCELLENDİ: Bu fonksiyon artık METAR ve PİST verilerini BİRLİKTE çekecek
app.get('/weatherdata', async (req, res) => {
try {
    const icao = req.query.icao || 'LTAI'; 
    const apiKey = process.env.AVWX_API_KEY; 
if (!apiKey) {
return res.status(500).json({ error: 'API key not configured' });
}

    const apiHeaders = { 'Authorization': `TOKEN ${apiKey}` };

    // YENİ: İki API isteğini aynı anda yap
    const [metarResponse, stationResponse] = await Promise.all([
      fetch(`https://avwx.rest/api/metar/${icao}`, { headers: apiHeaders }),
      fetch(`https://avwx.rest/api/station/${icao}`, { headers: apiHeaders }) // Pist bilgisi için
    ]);

if (!metarResponse.ok) {
throw new Error(`METAR API error: ${metarResponse.status} for ${icao}`);
}
    if (!stationResponse.ok) {
      console.warn(`Station API error: ${stationResponse.status} for ${icao}`);
      // Pist bilgisi alınamasa bile devam et
    }

const metarData = await metarResponse.json();
    const stationData = stationResponse.ok ? await stationResponse.json() : { runways: [] };

    // --- Pist Bilgilerini İşle ---
    let primaryRunway = null;
    if (stationData.runways && stationData.runways.length > 0) {
      // Genellikle ilk pist veya en uzun olan ana pisttir. İlkini alalım.
      primaryRunway = stationData.runways[0];
    }

    // Pist verisini frontend'e göndermek için hazırla
    const runwayData = {
      heading: primaryRunway ? (primaryRunway.bearing1 || 0) : 0, // Örn: 160.3
      label1: primaryRunway ? primaryRunway.ident1 : '??', // Örn: "16"
      label2: primaryRunway ? primaryRunway.ident2 : '??'  // Örn: "34"
    };

    // --- METAR ve Güneş Bilgilerini İşle ---
    const lat = stationData.latitude || 36.8987; // Dinamik enlem
    const lng = stationData.longitude || 30.8005; // Dinamik boylam

const sunriseResponse = await fetch(`https://api.sunrise-sunset.org/json?lat=${lat}&lng=${lng}&formatted=0&date=today`);
const sunriseData = sunriseResponse.ok ? await sunriseResponse.json() : { results: {} };

const temperature = metarData.temperature?.value ?? null;
const dewpoint = metarData.dewpoint?.value ?? null;
const relativeHumidity = calculateRelativeHumidity(temperature, dewpoint);

    const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Istanbul' }));
    const sunriseUTC = sunriseData.results?.sunrise;
    const sunsetUTC = sunriseData.results?.sunset;
    const sunriseDate = sunriseUTC ? new Date(new Date(sunriseUTC).toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })) : null;
    const sunsetDate = sunsetUTC ? new Date(new Date(sunsetUTC).toLocaleString('en-US', { timeZone: 'Europe/Istanbul' })) : null;

    let sunriseFormatted = '☀️ --:--'; 
    if (sunriseDate && sunsetDate) {
      if (now < sunriseDate || now > sunsetDate) {
        sunriseFormatted = `☀️ ${convertUTCtoIstanbul(sunriseUTC)}`;
      } else {
        sunriseFormatted = `🌙 ${convertUTCtoIstanbul(sunsetUTC)}`;
      }
    }

const windDirection = metarData.wind_direction?.value || 0;
const windSpeed = metarData.wind_speed?.value || 0;
const visibilityMeters = metarData.visibility?.value || 0;
const altimeterHpa = metarData.altimeter?.value || 0;
const flightRules = metarData.flight_rules || 'UNKNOWN';

const visibilityFormatted = formatVisibility(visibilityMeters);
const ceilingFormatted = formatCeiling(metarData.clouds);
const pressureFormatted = `${Math.round(altimeterHpa)} hPa`;
const humidityFormatted = relativeHumidity !== null ? `${relativeHumidity}% RH` : 'N/A';

const weatherData = {
      icao: metarData.station?.icao || icao,
      airportName: stationData.name || `METAR ${icao}`, // stationData'dan tam adı al

temperature,
dewpoint,
relativeHumidity,
windDirection,
windSpeed,
visibility: visibilityFormatted,
pressure: pressureFormatted,
humidity: humidityFormatted,
ceiling: ceilingFormatted,
sunrise: sunriseFormatted,
altimeter: altimeterHpa,
flightRules,
clouds: metarData.clouds || [],
rawMetar: metarData.raw || '',
conditions: metarData.wx_codes || [],

      runway: runwayData // YENİ: Pist bilgisi eklendi
};

res.json(weatherData);
} catch (error) {
console.error('Error fetching weather data:', error);
res.status(500).json({ error: 'Failed to fetch weather data' });
}
});

if (require.main === module) {
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sunucu ${PORT} portunda çalışıyor...`);
  });
}

module.exports = app;