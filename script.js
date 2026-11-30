// =====================================
// VOLROT - EV CHARGING WEBSITE
// =====================================

const cities = {
  Ahmedabad: [23.0225, 72.5714],
  Rajkot: [22.3039, 70.8022],
  Surendranagar: [22.7271, 71.6486],
  Bhuj: [23.2419, 69.6669],
  Vadodara: [22.3072, 73.1812],
  Hyderabad: [17.3850, 78.4867],
  Surat: [21.1702, 72.8311],
  Jamnagar: [22.4707, 70.0577]
};

let map;
let stationMarkers = [];
let stationData = [];
let userMarker = null;

const $ = (id) => document.getElementById(id);

// =====================================
// MAP INITIALIZATION
// =====================================

function initializeMap() {
  const mapElement = $("map");

  if (!mapElement || typeof L === "undefined") return;

  map = L.map("map").setView(cities.Ahmedabad, 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  searchStations("Ahmedabad");

  setTimeout(() => map.invalidateSize(), 300);
}

// =====================================
// SEARCH CHARGING STATIONS
// =====================================

async function searchStations(city) {
  if (!map) return;

  const coordinates = cities[city] || cities.Ahmedabad;

  map.setView(coordinates, 12);

  const mapCity = $("mapCity");
  if (mapCity) mapCity.textContent = city;

  const stationList = $("stationList");

  if (stationList) {
    stationList.innerHTML =
      '<p class="loading">Finding charging stations...</p>';
  }

  clearMarkers();

  const query = `
    [out:json][timeout:25];
    (
      node["amenity"="charging_station"](around:25000,${coordinates[0]},${coordinates[1]});
      way["amenity"="charging_station"](around:25000,${coordinates[0]},${coordinates[1]});
      relation["amenity"="charging_station"](around:25000,${coordinates[0]},${coordinates[1]});
    );
    out center tags;
  `;

  try {
    const response = await fetch(
      "https://overpass-api.de/api/interpreter",
      {
        method: "POST",
        body: query
      }
    );

    if (!response.ok) {
      throw new Error("Station data unavailable");
    }

    const data = await response.json();

    stationData = data.elements.map((station, index) => {
      const lat = station.lat ?? station.center?.lat;
      const lon = station.lon ?? station.center?.lon;
      const tags = station.tags || {};

      return {
        id: station.id || index,
        name:
          tags.name ||
          tags.operator ||
          "EV Charging Station",
        operator: tags.operator || "Operator not listed",
        address:
          tags["addr:street"] ||
          tags["addr:city"] ||
          city,
        lat,
        lon,
        socket: tags.socket || "Details not available",
        website: tags.website || ""
      };
    }).filter(station =>
      Number.isFinite(station.lat) &&
      Number.isFinite(station.lon)
    );

    displayStations(stationData);

  } catch (error) {
    console.error(error);

    if (stationList) {
      stationList.innerHTML = `
        <p class="loading">
          Unable to load stations right now.
          Please try again later.
        </p>
      `;
    }
  }
}

// =====================================
// CLEAR OLD MAP MARKERS
// =====================================

function clearMarkers() {
  stationMarkers.forEach(marker => map.removeLayer(marker));
  stationMarkers = [];
}

// =====================================
// DISPLAY STATIONS
// =====================================

function displayStations(stations) {
  const stationList = $("stationList");

  clearMarkers();

  if (!stationList) return;

  if (stations.length === 0) {
    stationList.innerHTML = `
      <p class="loading">
        No charging stations found in this area.
      </p>
    `;
    return;
  }

  stationList.innerHTML = "";

  stations.forEach(station => {
    const marker = L.marker([station.lat, station.lon]).addTo(map);

    marker.bindPopup(`
      <b>${escapeHTML(station.name)}</b><br>
      ${escapeHTML(station.operator)}
    `);

    stationMarkers.push(marker);

    const card = document.createElement("div");
    card.className = "station-card";

    card.innerHTML = `
      <h3>${escapeHTML(station.name)}</h3>
      <p>📍 ${escapeHTML(station.address)}</p>
      <p>⚡ ${escapeHTML(station.operator)}</p>
      <button type="button" class="view-btn">VIEW ON MAP</button>
    `;

    card.querySelector("button").addEventListener("click", () => {
      map.setView([station.lat, station.lon], 16);
      marker.openPopup();
    });

    stationList.appendChild(card);
  });
}

// =====================================
// CITY SEARCH BUTTON
// =====================================

function findStations() {
  const city = $("citySelect")?.value || "Ahmedabad";
  searchStations(city);
}

// =====================================
// FILTER STATIONS
// =====================================

function filterStations() {
  const searchText =
    $("stationSearch")?.value.toLowerCase().trim() || "";

  const filtered = stationData.filter(station =>
    station.name.toLowerCase().includes(searchText) ||
    station.operator.toLowerCase().includes(searchText) ||
    station.address.toLowerCase().includes(searchText)
  );

  displayStations(filtered);
}

// =====================================
// GET CURRENT LOCATION
// =====================================

function getMyLocation() {
  if (!navigator.geolocation) {
    alert("Your browser does not support location.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      map.setView([lat, lon], 14);

      if (userMarker) {
        map.removeLayer(userMarker);
      }

      userMarker = L.marker([lat, lon])
        .addTo(map)
        .bindPopup("Your current location")
        .openPopup();

      // Find nearby stations from loaded city data
      const nearby = stationData
        .map(station => ({
          ...station,
          distance: getDistance(
            lat,
            lon,
            station.lat,
            station.lon
          )
        }))
        .sort((a, b) => a.distance - b.distance);

      if (nearby.length > 0) {
        displayStations(nearby);
      } else {
        alert("No loaded stations found. Search your city first.");
      }
    },

    () => {
      alert("Location permission denied. Please allow location access.");
    },

    { enableHighAccuracy: true, timeout: 15000 }
  );
}

// =====================================
// DISTANCE CALCULATION
// =====================================

function getDistance(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) ** 2;

  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// =====================================
// BOOKING SYSTEM
// =====================================

function setupBooking() {
  const form = $("bookingForm");
  if (!form) return;

  const dateInput = $("bookingDate");

  if (dateInput) {
    dateInput.min = new Date().toISOString().split("T")[0];
  }

  form.addEventListener("submit", event => {
    event.preventDefault();

    const booking = {
      id: Date.now(),
      name: $("customerName")?.value.trim(),
      email: $("customerEmail")?.value.trim().toLowerCase(),
      phone: $("customerPhone")?.value.trim(),
      city: $("bookingCity")?.value,
      date: $("bookingDate")?.value,
      time: $("bookingTime")?.value,
      createdAt: new Date().toISOString()
    };

    if (
      !booking.name ||
      !booking.email ||
      !booking.phone ||
      !booking.city ||
      !booking.date ||
      !booking.time
    ) {
      showBookingMessage("Please fill all fields.", false);
      return;
    }

    const bookings = JSON.parse(
      localStorage.getItem("volrot_bookings") || "[]"
    );

    bookings.push(booking);

    localStorage.setItem(
      "volrot_bookings",
      JSON.stringify(bookings)
    );

    showBookingMessage(
      "Booking request saved successfully!",
      true
    );

    form.reset();
    if (dateInput) {
      dateInput.min = new Date().toISOString().split("T")[0];
    }
  });
}

function showBookingMessage(message, success) {
  const box = $("bookingMessage");

  if (box) {
    box.textContent = message;
    box.style.color = success ? "#39ff88" : "#ff6464";
  } else {
    alert(message);
  }
}

// =====================================
// REVIEW SYSTEM
// =====================================

function setupReviews() {
  const form = $("reviewForm");
  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const review = {
      name: $("reviewName")?.value.trim(),
      rating: $("reviewRating")?.value,
      text: $("reviewText")?.value.trim(),
      email: localStorage.getItem("volrot_user") || "",
      date: new Date().toLocaleDateString()
    };

    if (!review.name || !review.rating || !review.text) {
      alert("Please fill all review fields.");
      return;
    }

    const reviews = JSON.parse(
      localStorage.getItem("volrot_reviews") || "[]"
    );

    reviews.unshift(review);

    localStorage.setItem(
      "volrot_reviews",
      JSON.stringify(reviews)
    );

    form.reset();
    renderReviews();
    alert("Thank you for your review!");
  });

  renderReviews();
}

// =====================================
// SHOW REVIEWS
// =====================================

function renderReviews() {
  const reviewList = $("reviewList");
  if (!reviewList) return;

  const reviews = JSON.parse(
    localStorage.getItem("volrot_reviews") || "[]"
  );

  reviewList.innerHTML = "";

  if (reviews.length === 0) {
    reviewList.innerHTML = "<p>No reviews yet. Be the first!</p>";
    return;
  }

  reviews.forEach(review => {
    const card = document.createElement("div");
    card.className = "review-card";

    card.innerHTML = `
      <h3>${escapeHTML(review.name)}</h3>
      <p class="rating">${"★".repeat(Number(review.rating) || 0)}</p>
      <p>${escapeHTML(review.text)}</p>
      <small>${escapeHTML(review.date || "")}</small>
    `;

    reviewList.appendChild(card);
  });
}

// =====================================
// SHARE LOCATION
// =====================================

function shareLocation() {
  if (!navigator.geolocation) {
    alert("Location is not supported by your browser.");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    position => {
      const lat = position.coords.latitude;
      const lon = position.coords.longitude;

      const link =
        `https://www.google.com/maps?q=${lat},${lon}`;

      if (navigator.share) {
        navigator.share({
          title: "My Location",
          text: "Here is my current location.",
          url: link
        }).catch(() => {});
      } else if (navigator.clipboard) {
        navigator.clipboard.writeText(link)
          .then(() => alert("Location link copied!"))
          .catch(() => alert(link));
      } else {
        alert(link);
      }
    },

    () => alert("Please allow location permission.")
  );
}

// =====================================
// SAFE HTML TEXT
// =====================================

function escapeHTML(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// =====================================
// START WEBSITE
// =====================================

document.addEventListener("DOMContentLoaded", () => {
  initializeMap();
  setupBooking();
  setupReviews();

  const searchInput = $("stationSearch");

  if (searchInput) {
    searchInput.addEventListener("input", filterStations);
  }
});

// Make inline HTML buttons work
window.findStations = findStations;
window.getMyLocation = getMyLocation;
window.shareLocation = shareLocation;
