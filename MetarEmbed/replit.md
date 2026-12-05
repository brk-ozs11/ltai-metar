# METAR Weather Widget - Antalya International Airport

## Project Overview
A real-time METAR (Meteorological Aerodrome Report) weather widget for Antalya International Airport (ICAO: LTAI) designed for Notion embedding. Features a compact, visually appealing interface with compass visualization, runway diagram, and precise data formatting matching aviation standards.

## Current State
- **Status**: Production-ready, fully functional
- **Live Server**: Running on port 5000
- **Last Updated**: October 26, 2025
- **Notion Compatible**: Optimized for 680px max width

## Features
### Data Display
- Real-time METAR weather data from AVWX API
- Dynamic weather icons based on current conditions
- Temperature display in Celsius
- Flight category badge (VFR/MVFR/IFR/LIFR) with color coding
- Visibility formatted as "10 km+" or "X.X km"
- Cloud ceiling with comma separators (e.g., "2,500 ft")
- Sunrise time with emoji formatting "☀️  HH:MM"
- Atmospheric pressure in hPa
- Relative humidity percentage with RH suffix
- Auto-refresh every 15 minutes

### Visual Design
- Dark/Light mode toggle with localStorage persistence
- Interactive compass with tick marks and degree labels (33, 30, 6, 12, 15, 18, 24, 30)
- Runway diagram showing 36/8L/18 configuration
- Blue wind arrow (same in both themes) that rotates based on wind direction
- Compact two-column layout optimized for Notion embedding
- Rounded wind info label displaying direction and speed

## Project Architecture

### Backend (Node.js + Express)
**File**: `index.js`
- Express server on port 5000 (0.0.0.0 binding)
- `/weatherdata` API endpoint combining:
  - AVWX API for METAR data (LTAI)
  - Sunrise-Sunset.org API for Antalya sunrise times
- Server-side API key management (AVWX_API_KEY in Replit Secrets)
- CORS enabled for browser/Notion iframe access

**Key Functions**:
- `calculateRelativeHumidity()`: Magnus-Tetens formula with 0-100 clamping
- `convertUTCtoIstanbul()`: UTC to Europe/Istanbul timezone conversion
- `formatVisibility()`: "10 km+" for ≥9999m, "X.X km" otherwise
- `formatCeiling()`: Multiplies altitude by 100, adds comma separators

### Frontend (HTML/CSS/JavaScript)
**Files**: `public/index.html`, `public/style.css`, `public/script.js`

**HTML Structure**:
- Widget container with theme toggle button
- Title: "METAR Antalya International Airport"
- Left column: Weather icon, temperature, flight category badge, visibility, ceiling, sunrise, pressure, humidity
- Right column: Compass with SVG tick marks, degree labels, runway diagram, rotating wind arrow, wind info label
- Footer: Last update timestamp

**CSS Styling**:
- CSS variables for theme switching (light/dark)
- Blue gradient background
- White/dark card with rounded corners
- Compact two-column grid (max-width: 680px)
- Compass with cardinal (N/E/S/W) and degree labels
- SVG tick marks around compass perimeter
- Blue wind arrow (#3498db) in both themes
- Pill-shaped wind info label
- Responsive design for mobile

**JavaScript Logic**:
- Theme toggle with localStorage persistence
- `fetchWeatherData()`: Calls `/weatherdata` endpoint
- `updateWeatherDisplay()`: Updates UI with formatted data
- `getWeatherIcon()`: Weather emoji selection logic
- Auto-refresh: 15-minute interval

## Data Formatting Specifications
Based on user requirements and reference images:
- **Visibility**: "10 km+" (for ≥9999m) or "X.X km"
- **Ceiling**: "X,XXX ft" with comma thousands separator
- **Sunrise**: "☀️  HH:MM" (two spaces between emoji and time)
- **Pressure**: "XXXX hPa"
- **Humidity**: "XX% RH"
- **Wind**: "XXX° XX kt" (zero-padded degrees)

## Technical Stack
- **Runtime**: Node.js 20
- **Framework**: Express.js
- **HTTP Client**: node-fetch@2 (CommonJS)
- **CORS**: cors middleware
- **Frontend**: Vanilla HTML/CSS/JavaScript

## API Integration

### AVWX API
- **Endpoint**: `https://avwx.rest/api/metar/LTAI`
- **Authentication**: TOKEN header with AVWX_API_KEY
- **Data**: Temperature, dewpoint, wind (direction/speed), visibility (meters), clouds (altitude in hundreds of feet), altimeter (hPa), flight_rules

### Sunrise-Sunset API
- **Endpoint**: `https://api.sunrise-sunset.org/json`
- **Parameters**: lat=36.8987, lng=30.8005, formatted=0
- **Data**: Sunrise time (UTC, converted to Istanbul timezone)

## Environment Variables
- `AVWX_API_KEY`: AVWX weather service API key (stored in Replit Secrets)
- `SESSION_SECRET`: Session secret (not currently used)

## Deployment
- **Workflow**: Server workflow runs `node index.js`
- **Port**: 5000 (bound to 0.0.0.0)
- **Notion Embedding**: Use `/embed` command with Replit URL

## File Structure
```
/
├── index.js                 # Backend Express server
├── package.json             # Node.js dependencies
├── public/                  # Frontend static files
│   ├── index.html          # Widget HTML with compass SVG
│   ├── style.css           # Theming and responsive design
│   └── script.js           # Client-side data fetching and display
├── replit.md               # Project documentation
└── attached_assets/        # User-provided reference images
```

## Recent Changes (October 25-26, 2025)
1. **Initial Setup**: Node.js Express server with AVWX and sunrise API integration
2. **Pressure Fix**: Removed incorrect inHg conversion (AVWX returns hPa directly)
3. **Humidity Fix**: Implemented Magnus-Tetens formula with null handling and [0,100] clamping
4. **Dark/Light Mode**: Added theme toggle with localStorage persistence
5. **Compass Redesign**: Added SVG tick marks and degree labels matching reference image
6. **Wind Arrow**: Changed to blue (#3498db) in both light and dark modes
7. **Data Formatting**: 
   - Visibility: "10 km+" for ≥9999m
   - Ceiling: Multiply by 100, add comma separators
   - Sunrise: "☀️  HH:MM" with double spacing
8. **Layout Optimization**: Compact spacing (680px max width) for Notion embedding
9. **Runway Diagram**: Updated to show 36/8L/18 configuration

## User Preferences
- **Turkish-speaking user**: Communicate in Turkish
- **Exact design matching**: Reference images must be followed precisely
- **Notion compatibility**: Widget must fit within Notion's embed constraints
- **Data format precision**: Exact formatting (commas, spacing, units) is critical
- **Theme consistency**: Wind arrow color must be blue in both themes

## Usage for Notion Embedding
1. Copy the Replit deployment URL
2. In Notion, type `/embed`
3. Paste the URL
4. Widget will display in 680px-wide iframe
5. Users can toggle dark/light mode with button in top-right corner

## Notes
- Auto-refresh every 15 minutes
- Server-side API calls for security (API key never exposed)
- Flight category colors: VFR=green (#27ae60), MVFR=blue (#3498db), IFR=red (#e74c3c), LIFR=magenta (#9b59b6)
- Wind arrow rotates dynamically (transform: rotate)
- Weather icons: ☀️ clear, ⛅ scattered, ☁️ broken/overcast, 🌧️ rain, 🌨️ snow, ⛈️ thunderstorm, 🌫️ fog
- Compass degree labels positioned at: 33, 30 (NE/NW), 6 (E), 12 (SE), 15 (S), 18 (SW), 24 (W), 30 (NW)
- METAR visibility value 9999m = "10 km or more" in aviation standards
