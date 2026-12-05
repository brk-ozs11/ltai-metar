/* --- AYARLAR --- */
const ENABLE_SNOW = false; // Karı kapatmak için burayı 'false' yapın. (Örn: const ENABLE_SNOW = false;)
/* ---------------- */

document.addEventListener("DOMContentLoaded", () => {
  // --- KAR EFEKTİ KONTROLÜ (YENİ EKLENDİ) ---
  const snowContainer = document.querySelector('.snow-container');
  if (snowContainer) {
    if (ENABLE_SNOW) {
      snowContainer.style.display = 'block'; // Karı göster
    } else {
      snowContainer.style.display = 'none';  // Karı gizle
    }
  }
  // -------------------------------------------

  // --- 0. GLOBAL DEĞİŞKENLER VE SABİTLER ---
  let currentIcao = "LTAI";
  let updateInterval;

  // Element referansları
  const widgetContainer = document.getElementById("widgetContainer");
  const sizeSelect = document.getElementById("sizeSelector");
  const airportSelect = document.getElementById("airportSelector");
  const otherAirportInput = document.getElementById("otherAirportInput");
  const widgetTitle = document.getElementById("widgetTitle");
  const iconContainer = document.getElementById("weatherIcon");
  const rawMetarEl = document.getElementById("rawMetar");
  const tempEl = document.getElementById("temperature");
  const descEl = document.getElementById("weatherDescription");
  const visEl = document.getElementById("visibility");
  const visBulletEl = document.getElementById("visibilityBullet");
  const cloudsContainerEl = document.getElementById("cloudLayersContainer");
  const sunIconEl = document.getElementById("sunIcon");
  const sunTimeEl = document.getElementById("sunTime");
  const pressureEl = document.getElementById("pressure");
  const humidityEl = document.getElementById("humidity");
  const flightCatEl = document.getElementById("flightCategory");
  const windArrowEl = document.getElementById("windArrow");
  const windTextEl = document.getElementById("windText");
  const lastUpdateEl = document.getElementById("lastUpdate");

  // Pist elementleri
  const runwayContainerEl = document.getElementById("runwayContainer");
  const runwayLabel1El = document.getElementById("runwayLabel1");
  const runwayLabel2El = document.getElementById("runwayLabel2");

  // --- 1. TEMA DEĞİŞTİRİCİ ---
  const themeToggle = document.getElementById("themeToggle");
  const toggleIcon = document.querySelector(".toggle-icon");

  function setTheme(theme) {
    if (theme === "dark") {
      document.body.classList.add("dark-mode");
      toggleIcon.textContent = "☀️";
      localStorage.setItem("theme", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      toggleIcon.textContent = "🌙";
      localStorage.setItem("theme", "light");
    }
  }

  const savedTheme = localStorage.getItem("theme") || "light";
  setTheme(savedTheme);

  themeToggle.addEventListener("click", () => {
    const newTheme = document.body.classList.contains("dark-mode")
      ? "light"
      : "dark";
    setTheme(newTheme);
  });

  // --- 1.B. BOYUT AYARI ---
  const savedSize = localStorage.getItem("widgetSize") || "1.0";
  widgetContainer.style.transform = `scale(${savedSize})`;
  sizeSelect.value = savedSize;

  sizeSelect.addEventListener("change", () => {
    const newScale = sizeSelect.value;
    widgetContainer.style.transform = `scale(${newScale})`;
    localStorage.setItem("widgetSize", newScale);
  });

  // --- 2. YARDIMCI FONKSİYONLAR ---

  function translateWeatherCodes(conditions, clouds) {
    const codeMap = {
      TS: "Thunderstorm",
      RA: "Rain",
      SN: "Snow",
      DZ: "Drizzle",
      FG: "Fog",
      BR: "Mist",
      HZ: "Haze",
      SH: "Showers",
      BC: "Patches",
      DR: "Drifting",
      BL: "Blowing",
      FZ: "Freezing",
      MI: "Shallow",
      PR: "Partial",
      VC: "Vicinity",
    };
    if (conditions && conditions.length > 0) {
      let descriptions = [];
      conditions.forEach((cond) => {
        let desc = "";
        let code = (cond.repr || "").toUpperCase();
        if (code.startsWith("-")) desc += "Light ";
        if (code.startsWith("+")) desc += "Heavy ";
        code = code.replace(/[-+]/, "");
        for (let i = 0; i < code.length; i += 2) {
          const chunk = code.substring(i, i + 2);
          if (codeMap[chunk]) {
            desc += codeMap[chunk] + " ";
          }
        }
        descriptions.push(desc.trim());
      });
      const nonEmptyDescriptions = descriptions.filter((d) => d.length > 0);
      if (nonEmptyDescriptions.length > 0) {
        return nonEmptyDescriptions
          .join(", ")
          .toLowerCase()
          .replace(/\b(\w)/g, (s) => s.toUpperCase());
      }
    }
    if (clouds && clouds.length > 0) {
      if (clouds.some((c) => c.type === "OVC")) return "Overcast";
      if (clouds.some((c) => c.type === "BKN")) return "Broken";
      if (clouds.some((c) => c.type === "SCT")) return "Scattered";
      if (clouds.some((c) => c.type === "FEW")) return "Few";
    }
    return "Clear Sky";
  }

  function getWeatherIconCode(clouds, conditions, isNight) {
    if (conditions && conditions.length > 0) {
      const conditionCodes = conditions.map((c) => c.repr || c).join(" ");
      if (conditionCodes.includes("TS")) return "tsra";
      if (conditionCodes.includes("RA")) return "ra";
      if (conditionCodes.includes("DZ")) return "dz";
      if (conditionCodes.includes("SN")) return "sn";
      if (conditionCodes.includes("FG") || conditionCodes.includes("BR"))
        return "fg";
      if (conditionCodes.includes("HZ")) return "hz";
    }
    if (clouds && clouds.length > 0) {
      if (clouds.some((c) => c.type === "OVC")) return "ovc";
      if (clouds.some((c) => c.type === "BKN")) return "bkn";
      if (clouds.some((c) => c.type === "SCT")) return "sct";
      if (clouds.some((c) => c.type === "FEW")) return "sct";
    }
    if (isNight) {
      return "clear-night";
    } else {
      return "clear-day";
    }
  }

  function setWeatherIcon(code) {
    let html = "";
    let className = "weather-icon-stack";
    switch (code) {
      case "tsra":
        className += " condition-tsra";
        html =
          '<i class="bi bi-cloud-rain-heavy-fill icon-base"></i><i class="bi bi-lightning-charge-fill icon-overlay-flash"></i>';
        break;
      case "ra":
        className += " condition-ra";
        html = '<i class="bi bi-cloud-rain-heavy-fill icon-base"></i>';
        break;
      case "dz":
        className += " condition-dz";
        html = '<i class="bi bi-cloud-drizzle-fill icon-base"></i>';
        break;
      case "sn":
        className += " condition-sn";
        html = '<i class="bi bi-cloud-snow-fill icon-base"></i>';
        break;
      case "fg":
      case "hz":
        className += " condition-fg";
        html = '<i class="bi bi-cloud-fog-fill icon-base"></i>';
        break;
      case "ovc":
      case "bkn":
        className += " condition-bkn";
        html = '<i class="bi bi-clouds-fill icon-base"></i>';
        break;
      case "sct":
        className += " condition-sct";
        html = '<i class="bi bi-cloud-fill icon-base"></i>';
        break;
      case "clear-night":
        className += " condition-clear-night";
        html = '<i class="bi bi-moon-fill icon-base"></i>';
        break;
      case "clear-day":
        className += " condition-clear-day";
        html = '<i class="bi bi-brightness-high-fill icon-base"></i>';
        break;
      case "loading":
      default:
        html = '<i class="bi bi-question-circle"></i>';
        break;
    }
    iconContainer.className = className;
    iconContainer.innerHTML = html;
  }

  // --- 3. ANA WIDGET GÜNCELLEME MANTIĞI ---
  function updateWeatherDisplay(data) {
    const icaoCode = data.icao || currentIcao;
    widgetTitle.textContent = data.airportName || `METAR ${icaoCode}`;
    rawMetarEl.textContent = data.rawMetar || "---";

    const tempText =
      data.temperature !== null && !isNaN(data.temperature)
        ? Math.round(data.temperature)
        : "--";
    tempEl.textContent = tempText;

    descEl.textContent = translateWeatherCodes(data.conditions, data.clouds);

    visEl.textContent = data.visibility || "-- km+";
    let visColor = "green";
    if (data.visibility && data.visibility.includes("km")) {
      const visKm = parseFloat(data.visibility.replace(" km+", ""));
      if (visKm < 1.6) visColor = "purple";
      else if (visKm < 5) visColor = "red";
      else if (visKm < 8) visColor = "blue";
    } else if (data.visibility && data.visibility.includes("m")) {
      visColor = "purple";
    }
    visBulletEl.className = `bullet ${visColor}`;

    cloudsContainerEl.innerHTML = "";
    if (data.clouds && data.clouds.length > 0) {
      data.clouds.forEach((cloud) => {
        const feet = (cloud.altitude || 0) * 100;
        let bulletColor = "green";
        if (cloud.type === "BKN" || cloud.type === "OVC") {
          if (feet < 500) bulletColor = "purple";
          else if (feet < 1000) bulletColor = "red";
          else if (feet < 3000) bulletColor = "blue";
        }
        const cloudItem = document.createElement("div");
        cloudItem.className = "data-item";
        cloudItem.innerHTML = `<span class="bullet ${bulletColor}"></span><span>${cloud.repr} (${feet.toLocaleString("en-US")} ft)</span>`;
        cloudsContainerEl.appendChild(cloudItem);
      });
    } else {
      const cloudItem = document.createElement("div");
      cloudItem.className = "data-item";
      cloudItem.innerHTML =
        '<span class="bullet green"></span><span>Clear Sky</span>';
      cloudsContainerEl.appendChild(cloudItem);
    }

    const sunData = data.sunrise || "--- --:--";
    const sunParts = sunData.split(" ");
    const sunTime =
      sunParts.length > 1 ? sunParts[sunParts.length - 1] : sunData;
    const sunIcon = sunParts.length > 1 ? sunParts[0] : "";
    sunTimeEl.textContent = sunTime;

    const isNight = sunIcon.includes("☀️");

    if (isNight) {
      sunIconEl.className = "bi bi-sunrise-fill";
    } else {
      sunIconEl.className = "bi bi-sunset-fill";
    }

    pressureEl.textContent = data.pressure || "---- hPa";
    humidityEl.textContent = data.humidity || "--% RH";
    flightCatEl.textContent = data.flightRules || "---";
    flightCatEl.className = `flight-category-badge ${data.flightRules || "---"}`;

    const windDir = data.windDirection || 0;
    const windSpd = data.windSpeed || 0;
    windArrowEl.style.transform = `rotate(${windDir + 180}deg)`;
    const windSpeedKt = Math.round(windSpd);
    windTextEl.textContent = `${String(windDir).padStart(3, "0")}° ${windSpeedKt} kt`;

    const iconCode = getWeatherIconCode(data.clouds, data.conditions, isNight);
    setWeatherIcon(iconCode);

    // ***********************************************
    // GÜNCELLENEN BÖLÜM BURASI
    // ***********************************************
    if (data.runway) {
      const heading = data.runway.heading || 0;
      runwayContainerEl.style.transform = `rotate(${heading}deg)`;

      // GÜNCELLENDİ: Etiket ataması TERSİNE ÇEVRİLDİ (Sizin istediğiniz gibi)
      // Top label (label1) -> ident2 (örn: "21" veya "34R")
      // Bottom label (label2) -> ident1 (örn: "03" veya "16L")
      runwayLabel1El.textContent = data.runway.label2 || "??";
      runwayLabel2El.textContent = data.runway.label1 || "??";
    }
    // ***********************************************
    // GÜNCELLEME BİTTİ
    // ***********************************************

    const now = new Date();
    const timeString = now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false,
    });
    lastUpdateEl.textContent = timeString;
  }

  // --- 4. VERİ ÇEKME ---
  async function fetchWeatherData(icao) {
    widgetTitle.textContent = `Loading ${icao}...`;
    setWeatherIcon("loading");

    if (updateInterval) {
      clearInterval(updateInterval);
    }

    try {
      const response = await fetch(`/weatherdata?icao=${icao}`);
      if (!response.ok) {
        throw new Error(`HTTP hatası! Durum: ${response.status}`);
      }
      const data = await response.json();

      currentIcao = data.icao || icao;

      updateWeatherDisplay(data);

      updateInterval = setInterval(
        () => {
          fetchWeatherData(currentIcao);
        },
        15 * 60 * 1000,
      );
    } catch (error) {
      console.error("Veri çekme HATASI:", error);
      widgetTitle.textContent = `Error fetching ${icao}`;
      tempEl.textContent = "E";

      airportSelect.value = currentIcao;
      if (!airportSelect.value) {
        airportSelect.value = "other";
      }
    }
  }

  // --- 5. OLAY DİNLEYİCİLER VE BAŞLANGIÇ ---
  airportSelect.addEventListener("change", () => {
    const selectedValue = airportSelect.value;
    if (selectedValue === "other") {
      otherAirportInput.classList.remove("hidden");
      otherAirportInput.focus();
    } else {
      otherAirportInput.classList.add("hidden");
      fetchWeatherData(selectedValue);
    }
  });

  otherAirportInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      const newIcao = otherAirportInput.value.toUpperCase().trim();
      if (newIcao.length === 4) {
        airportSelect.value = "other";
        otherAirportInput.value = "";
        otherAirportInput.classList.add("hidden");
        fetchWeatherData(newIcao);
      } else {
        alert("Please enter a valid 4-letter ICAO code.");
      }
    }
  });

  fetchWeatherData(currentIcao);
});