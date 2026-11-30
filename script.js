// =====================================
// VOLROT - EV CHARGING NETWORK
// =====================================

// Apni business UPI ID yahan add karna
// Example: yourname@okaxis
const UPI_ID = "YOUR_UPI_ID";
const BUSINESS_NAME = "VOLROT";

// =====================================
// CITY LOCATIONS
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
let stationData = [];
let stationMarkers = [];
let userMarker = null;
let selectedStation = null;

// =====================================
// HELPER
// =====================================

const $ = id => document.getElementById(id);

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
// MAP INITIALIZATION
// =====================================

function initializeMap() {
  if (!$("map") || typeof L === "undefined") return;

  map = L.map("map").setView(cities.Ahmedabad, 12);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: "&copy; OpenStreetMap contributors"
  }).addTo(map);

  searchStations("Ahmedabad");

  setTimeout(() => map.invalidateSize(), 500);
}

// =====================================
// SEARCH REAL MAP DATA
// =====================================

async function searchStations(city) {
  if (!map) return;

  const coordinates = cities[city];

  if (!coordinates) return;

  $("mapCity").textContent = city;

  $("stationList").innerHTML =
    "<p>Loading real charging station locations...</p>";

  clearMarkers();

  const query = `
    [out:json][timeout:40];
    (
      node["amenity"="charging_station"]
      (around:30000,${coordinates[0]},${coordinates[1]});

      way["amenity"="charging_station"]
      (around:30000,${coordinates[0]},${coordinates[1]});

      relation["amenity"="charging_station"]
      (around:30000,${coordinates[0]},${coordinates[1]});
    );
    out center tags;
  `;

  const servers = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter"
  ];

  let data = null;

  for (const server of servers) {
    try {
      const response = await fetch(server, {
        method: "POST",
        body: query
      });

      if (!response.ok) continue;

      data = await response.json();
      break;

    } catch (error) {
      console.log("Trying another map server...");
    }
  }

  if (!data) {
    $("stationList").innerHTML =
      "<p>Station data is temporarily unavailable. Please try again.</p>";
    return;
  }

  stationData = data.elements.map(station => {
    const tags = station.tags || {};

    const lat = station.lat ?? station.center?.lat;
    const lon = station.lon ?? station.center?.lon;

    return {
      id: station.id,
      name: tags.name || tags.operator || "EV Charging Station",
      operator: tags.operator || "Not listed",
      street: tags["addr:street"] || "",
      area: tags["addr:suburb"] || tags["addr:neighbourhood"] || "",
      city: tags["addr:city"] || city,
      postcode: tags["addr:postcode"] || "",
      address: [
        tags["addr:housenumber"],
        tags["addr:street"],
        tags["addr:suburb"] || tags["addr:neighbourhood"],
        tags["addr:city"] || city,
        tags["addr:postcode"]
      ].filter(Boolean).join(", "),
      socket: tags.socket || "Not listed",
      openingHours: tags.opening_hours || "Not listed",
      website: tags.website || "",
      lat,
      lon
    };
  }).filter(station =>
    Number.isFinite(station.lat) &&
    Number.isFinite(station.lon)
  );

  map.setView(coordinates, 12);

  displayStations(stationData);
}

// =====================================
// CLEAR MAP MARKERS
// =====================================

function clearMarkers() {
  stationMarkers.forEach(marker => map.removeLayer(marker));
  stationMarkers = [];
}

// =====================================
// DISPLAY STATION LIST
// =====================================

function displayStations(stations) {
  const list = $("stationList");

  if (!list) return;

  clearMarkers();
  list.innerHTML = "";

  if (stations.length === 0) {
    list.innerHTML =
      "<p>No mapped charging stations found in this area.</p>";
    return;
  }

  stations.forEach(station => {

    const marker = L.marker([
      station.lat,
      station.lon
    ]).addTo(map);

    marker.bindPopup(`
      <b>${escapeHTML(station.name)}</b><br>
      ${escapeHTML(station.address || station.city)}
    `);

    stationMarkers.push(marker);

    const card = document.createElement("div");
    card.className = "station-card";

    card.innerHTML = `
      <h3>⚡ ${escapeHTML(station.name)}</h3>

      <p>📍 ${escapeHTML(
        station.address || station.city
      )}</p>

      <p>Operator: ${escapeHTML(station.operator)}</p>

      <button type="button" class="view-btn">
        View Location
      </button>

      <button type="button" class="book-station-btn">
        Book Now
      </button>
    `;

    card.querySelector(".view-btn").addEventListener("click", () => {
      showStationDetails(station);
    });

    card.querySelector(".book-station-btn").addEventListener("click", () => {
      selectStationForBooking(station);
    });

    list.appendChild(card);
  });
}

// =====================================
// SHOW STATION DETAILS
// =====================================

function showStationDetails(station) {
  selectedStation = station;

  map.setView([station.lat, station.lon], 17);

  const marker = stationMarkers.find(item => {
    const position = item.getLatLng();

    return (
      Math.abs(position.lat - station.lat) < 0.000001 &&
      Math.abs(position.lng - station.lon) < 0.000001
    );
  });

  if (marker) marker.openPopup();

  const details = $("stationDetails");

  if (details) {
    details.innerHTML = `
      <h2>${escapeHTML(station.name)}</h2>

      <p><b>📍 Address:</b>
      ${escapeHTML(station.address || "Full address not available")}</p>

      <p><b>City:</b> ${escapeHTML(station.city)}</p>

      <p><b>Operator:</b> ${escapeHTML(station.operator)}</p>

      <p><b>Charging connectors:</b>
      ${escapeHTML(station.socket)}</p>

      <p><b>Opening hours:</b>
      ${escapeHTML(station.openingHours)}</p>

      <a
        class="main-btn"
        href="https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lon}"
        target="_blank"
        rel="noopener"
      >
        Get Directions
      </a>

      <button type="button" class="main-btn" id="detailBookButton">
        Book This Station
      </button>
    `;

    $("detailBookButton").addEventListener("click", () => {
      selectStationForBooking(station);
    });
  }

  $("stationDetailsSection")?.scrollIntoView({
    behavior: "smooth"
  });
}

// =====================================
// SELECT STATION FOR BOOKING
// =====================================

function selectStationForBooking(station) {
  selectedStation = station;

  const citySelect = $("bookingCity");
  const stationSelect = $("bookingStation");

  if (citySelect) {
    citySelect.value = station.city;
  }

  if (stationSelect) {
    stationSelect.innerHTML = "";

    const option = document.createElement("option");
    option.value = station.id;
    option.textContent = station.name;
    stationSelect.appendChild(option);
  }

  $("booking")?.scrollIntoView({
    behavior: "smooth"
  });
}

// =====================================
// CITY SEARCH
// =====================================

function findStations() {
  const city = $("citySelect")?.value || "Ahmedabad";

  if ($("bookingCity")) {
    $("bookingCity").value = city;
  }

  searchStations(city);
}

// =====================================
// FILTER STATIONS
// =====================================

function filterStations() {
  const value = $("stationSearch")?.value.toLowerCase() || "";

  const filtered = stationData.filter(station =>
    station.name.toLowerCase().includes(value) ||
    station.address.toLowerCase().includes(value) ||
    station.operator.toLowerCase().includes(value)
  );

  displayStations(filtered);
}

// =====================================
// CURRENT LOCATION
// =====================================

function getMyLocation() {
  if (!navigator.geolocation) {
    alert("Location is not supported.");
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
        .bindPopup("Your Current Location")
        .openPopup();

      const nearby = stationData
        .map(station => ({
          ...station,
          distance: getDistance(
            lat, lon,
            station.lat, station.lon
          )
        }))
        .sort((a, b) => a.distance - b.distance);

      displayStations(nearby);

    },
    () => alert("Please allow location permission.")
  );
}

// =====================================
// DISTANCE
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

  return R * 2 * Math.atan2(
    Math.sqrt(a),
    Math.sqrt(1 - a)
  );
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

    const stationId = $("bookingStation")?.value;

    const station = stationData.find(item =>
      String(item.id) === String(stationId)
    );

    if (!station) {
      $("bookingMessage").textContent =
        "Please select a charging station from the station list.";
      return;
    }

    const amount = Number($("bookingAmount").value);

    if (!Number.isFinite(amount) || amount <= 0) {
      alert("Please enter a valid amount.");
      return;
    }

    const booking = {
      id: Date.now(),
      name: $("customerName").value.trim(),
      email: $("customerEmail").value.trim().toLowerCase(),
      phone: $("customerPhone").value.trim(),
      city: $("bookingCity").value,
      stationId: station.id,
      stationName: station.name,
      stationAddress: station.address,
      latitude: station.lat,
      longitude: station.lon,
      date: $("bookingDate").value,
      time: $("bookingTime").value,
      amount: amount,
      paymentStatus: "Pending",
      bookingStatus: "Request Received"
    };

    if (
      !booking.name ||
      !booking.email ||
      !booking.phone ||
      !booking.date ||
      !booking.time
    ) {
      alert("Please fill all booking details.");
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

    $("bookingMessage").textContent =
      "Booking request saved! Please complete payment setup.";

    $("paymentStatus").textContent =
      "Booking created. Payment is pending.";

    $("paymentAmount").textContent =
      "Booking Amount: ₹" + amount;

    generatePaymentQR(booking);

    $("payment").scrollIntoView({
      behavior: "smooth"
    });
  });
}

// =====================================
// UPI QR PAYMENT
// =====================================

function generatePaymentQR(booking) {
  const container = $("qrContainer");

  if (!container) return;

  container.innerHTML = "";

  if (
    !UPI_ID ||
    UPI_ID === "YOUR_UPI_ID" ||
    !UPI_ID.includes("@")
  ) {
    $("paymentStatus").textContent =
      "UPI ID is not configured yet. Add your business UPI ID in script.js to create your payment QR.";

    return;
  }

  const upiLink =
    "upi://pay?pa=" + encodeURIComponent(UPI_ID) +
    "&pn=" + encodeURIComponent(BUSINESS_NAME) +
    "&am=" + encodeURIComponent(booking.amount.toFixed(2)) +
    "&cu=INR" +
    "&tn=" + encodeURIComponent(
      "VOLROT Booking " + booking.id
    );

  if (typeof QRCode === "undefined") {
    $("paymentStatus").textContent =
      "QR service is unavailable. Please try again.";
    return;
  }

  new QRCode(container, {
    text: upiLink,
    width: 220,
    height: 220
  });

  $("paymentStatus").textContent =
    "Scan this QR using your UPI app. Payment verification is not automatic.";
}

// =====================================
// REVIEWS
// =====================================

function setupReviews() {
  const form = $("reviewForm");

  if (!form) return;

  form.addEventListener("submit", event => {
    event.preventDefault();

    const review = {
      name: $("reviewName").value.trim(),
      rating: $("reviewRating").value,
      text: $("reviewText").value.trim(),
      date: new Date().toLocaleDateString(),
      email: localStorage.getItem("volrot_user") || ""
    };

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
// DISPLAY REVIEWS
// =====================================

function renderReviews() {
  const list = $("reviewList");

  if (!list) return;

  const reviews = JSON.parse(
    localStorage.getItem("volrot_reviews") || "[]"
  );

  list.innerHTML = "";

  if (reviews.length === 0) {
    list.innerHTML = "<p>No reviews yet.</p>";
    return;
  }

  reviews.forEach(review => {
    const card = document.createElement("div");

    card.className = "review-card";

    card.innerHTML = `
      <h3>${escapeHTML(review.name)}</h3>
      <p class="rating">${"★".repeat(Number(review.rating) || 0)}</p>
      <p>${escapeHTML(review.text)}</p>
      <small>${escapeHTML(review.date)}</small>
    `;

    list.appendChild(card);
  });
}

// =====================================
// SHARE LOCATION
// =====================================

function shareLocation() {
  if (!navigator.geolocation) {
    alert("Location is not supported.");
    return;
  }

  navigator.geolocation.getCurrentPosition(position => {
    const link =
      "https://www.google.com/maps?q=" +
      position.coords.latitude + "," +
      position.coords.longitude;

    if (navigator.share) {
      navigator.share({
        title: "My Location",
        url: link
      }).catch(() => {});
    } else {
      navigator.clipboard.writeText(link)
        .then(() => alert("Location link copied!"))
        .catch(() => alert(link));
    }
  });
}

// =====================================
// START WEBSITE
// =====================================

document.addEventListener("DOMContentLoaded", () => {

  initializeMap();

  setupBooking();

  setupReviews();

  $("stationSearch")?.addEventListener(
    "input",
    filterStations
  );

  $("bookingCity")?.addEventListener("change", event => {
    const city = event.target.value;

    if ($("citySelect")) {
      $("citySelect").value = city;
    }

    searchStations(city);
  });

});

// HTML BUTTON FUNCTIONS
window.findStations = findStations;
window.getMyLocation = getMyLocation;
window.shareLocation = shareLocation;
