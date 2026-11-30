/* =====================================
   VOLROT - EV CHARGING WEBSITE
   ===================================== */

// IMPORTANT:
// Apni UPI ID milne ke baad yahan add karna.
// Example: yourname@okaxis
const UPI_ID = "";

const CITY_DATA = {
    Ahmedabad: { lat: 23.0225, lng: 72.5714 },
    Rajkot: { lat: 22.3039, lng: 70.8022 },
    Surendranagar: { lat: 22.7270, lng: 71.6480 },
    Bhuj: { lat: 23.2420, lng: 69.6669 },
    Vadodara: { lat: 22.3072, lng: 73.1812 },
    Hyderabad: { lat: 17.3850, lng: 78.4867 },
    Surat: { lat: 21.1702, lng: 72.8311 },
    Jamnagar: { lat: 22.4707, lng: 70.0577 }
};

let map;
let markers = [];
let allStations = [];
let selectedStation = null;

const $ = id => document.getElementById(id);


// =====================================
// MAP INITIALIZATION
// =====================================

function initializeMap() {

    if (!document.getElementById("map")) return;

    map = L.map("map").setView(
        [23.0225, 72.5714],
        7
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19
        }
    ).addTo(map);

    loadStations("Ahmedabad");
}


// =====================================
// LOAD CHARGING STATIONS
// =====================================

async function loadStations(city) {

    if (!CITY_DATA[city]) return;

    const location = CITY_DATA[city];

    map.setView(
        [location.lat, location.lng],
        11
    );

    showStatus("Loading charging stations...");

    clearMarkers();

    allStations = [];
    selectedStation = null;

    const query = `
        [out:json][timeout:25];
        (
          node["amenity"="charging_station"]
          (around:30000,${location.lat},${location.lng});

          way["amenity"="charging_station"]
          (around:30000,${location.lat},${location.lng});

          node["man_made"="charging_station"]
          (around:30000,${location.lat},${location.lng});
        );
        out center tags;
    `;

    try {

        const response = await fetch(
            "https://overpass-api.de/api/interpreter",
            {
                method: "POST",
                body: "data=" + encodeURIComponent(query)
            }
        );

        if (!response.ok) {
            throw new Error("Server error");
        }

        const data = await response.json();

        allStations = data.elements.map(station => {

            const lat = station.lat || station.center?.lat;
            const lng = station.lon || station.center?.lon;

            if (!lat || !lng) return null;

            return {
                id: station.id,
                name:
                    station.tags?.name ||
                    "EV Charging Station",

                operator:
                    station.tags?.operator ||
                    "Operator information unavailable",

                address:
                    station.tags?.["addr:street"] ||
                    station.tags?.["addr:full"] ||
                    "Address not available",

                lat,
                lng,

                city,

                socket:
                    station.tags?.["socket:type2"] ||
                    station.tags?.["socket:ccs"] ||
                    "Check connector details"
            };

        }).filter(Boolean);

        displayStations(allStations);

        showStatus(
            allStations.length
                ? `${allStations.length} mapped stations found.`
                : "No mapped charging stations found in this area."
        );

    } catch (error) {

        console.error(error);

        showStatus(
            "Stations load nahi ho paaye. Please try again."
        );

        displayStations([]);

    }
}


// =====================================
// CLEAR OLD MAP MARKERS
// =====================================

function clearMarkers() {

    markers.forEach(marker => {
        map.removeLayer(marker);
    });

    markers = [];

}


// =====================================
// DISPLAY STATIONS ON MAP
// =====================================

function displayStations(stations) {

    const stationList = $("stationList");

    if (!stationList) return;

    stationList.innerHTML = "";

    stations.forEach((station, index) => {

        const marker = L.marker([
            station.lat,
            station.lng
        ]).addTo(map);

        marker.bindPopup(`
            <b>${escapeHTML(station.name)}</b>
            <br>
            ${escapeHTML(station.address)}
            <br>
            <button onclick="selectStation(${index})">
                View Station
            </button>
        `);

        markers.push(marker);

        const card = document.createElement("div");

        card.className = "station-card";

        card.innerHTML = `
            <h3>${escapeHTML(station.name)}</h3>

            <p>📍 ${escapeHTML(station.address)}</p>

            <p>🏙️ ${escapeHTML(station.city)}</p>

            <button type="button" class="view-station-btn">
                View Details
            </button>
        `;

        card.querySelector("button").addEventListener(
            "click",
            () => {
                selectStation(index);
            }
        );

        stationList.appendChild(card);

    });

    if ($("stationHeading")) {
        $("stationHeading").textContent =
            `Charging Stations (${stations.length})`;
    }

}


// =====================================
// SELECT STATION
// =====================================

function selectStation(index) {

    const station = allStations[index];

    if (!station) return;

    selectedStation = station;

    map.setView(
        [station.lat, station.lng],
        16
    );

    markers[index]?.openPopup();

    const details = $("stationDetails");

    if (details) {

        details.innerHTML = `
            <h3>${escapeHTML(station.name)}</h3>

            <p><b>City:</b> ${escapeHTML(station.city)}</p>

            <p><b>Address:</b> ${escapeHTML(station.address)}</p>

            <p><b>Operator:</b> ${escapeHTML(station.operator)}</p>

            <p><b>Connector:</b> ${escapeHTML(station.socket)}</p>

            <a
                href="https://www.google.com/maps/dir/?api=1&destination=${station.lat},${station.lng}"
                target="_blank"
                rel="noopener"
            >
                Get Directions
            </a>
        `;

    }

    if ($("bookingCity")) {
        $("bookingCity").value = station.city;
    }

    updateBookingStations();

    if ($("bookingStation")) {
        $("bookingStation").value = station.name;
    }

}


// =====================================
// CITY SELECT
// =====================================

if ($("citySelect")) {

    $("citySelect").addEventListener("change", event => {

        const city = event.target.value;

        if (CITY_DATA[city]) {
            loadStations(city);
        }

    });

}


// =====================================
// SEARCH CITY
// =====================================

if ($("searchCity")) {

    $("searchCity").addEventListener("input", event => {

        const search = event.target.value.toLowerCase();

        const city = Object.keys(CITY_DATA).find(
            name => name.toLowerCase() === search
        );

        if (city && $("citySelect")) {

            $("citySelect").value = city;

            loadStations(city);

        }

    });

}


// =====================================
// SEARCH STATIONS
// =====================================

if ($("stationSearch")) {

    $("stationSearch").addEventListener("input", event => {

        const search = event.target.value.toLowerCase();

        const filtered = allStations.filter(station =>
            station.name.toLowerCase().includes(search) ||
            station.address.toLowerCase().includes(search)
        );

        displayStations(filtered);

    });

}


// =====================================
// CURRENT LOCATION
// =====================================

if ($("locateMe")) {

    $("locateMe").addEventListener("click", () => {

        if (!navigator.geolocation) {

            alert("Your browser does not support location.");

            return;

        }

        navigator.geolocation.getCurrentPosition(

            position => {

                const lat = position.coords.latitude;
                const lng = position.coords.longitude;

                map.setView([lat, lng], 14);

                L.marker([lat, lng])
                    .addTo(map)
                    .bindPopup("Your Current Location")
                    .openPopup();

                const nearby = allStations
                    .map(station => ({
                        ...station,
                        distance: getDistance(
                            lat,
                            lng,
                            station.lat,
                            station.lng
                        )
                    }))
                    .sort((a, b) => a.distance - b.distance);

                if (nearby.length) {

                    showStatus(
                        `Nearest mapped station: ${nearby[0].name} (${nearby[0].distance.toFixed(1)} km away)`
                    );

                } else {

                    showStatus(
                        "No mapped stations found in the selected city."
                    );

                }

            },

            () => {
                alert(
                    "Location permission nahi mili. Browser settings mein location allow karein."
                );
            }

        );

    });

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

    return R * 2 * Math.atan2(
        Math.sqrt(a),
        Math.sqrt(1 - a)
    );

}


// =====================================
// BOOKING CITY AND STATION
// =====================================

function updateBookingStations() {

    const city = $("bookingCity")?.value;
    const stationSelect = $("bookingStation");

    if (!stationSelect) return;

    stationSelect.innerHTML =
        '<option value="">Select Station</option>';

    allStations
        .filter(station => station.city === city)
        .forEach(station => {

            const option = document.createElement("option");

            option.value = station.name;
            option.textContent = station.name;

            stationSelect.appendChild(option);

        });

}


if ($("bookingCity")) {

    $("bookingCity").addEventListener(
        "change",
        updateBookingStations
    );

}


// =====================================
// BOOKING FORM
// =====================================

if ($("bookingForm")) {

    $("bookingForm").addEventListener("submit", event => {

        event.preventDefault();

        const name = $("customerName").value.trim();
        const email = $("customerEmail").value.trim();
        const phone = $("customerPhone").value.trim();
        const city = $("bookingCity").value;
        const station = $("bookingStation").value;
        const date = $("bookingDate").value;
        const time = $("bookingTime").value;
        const vehicle = $("vehicleModel").value.trim();
        const amount = $("bookingAmount").value;

        if (
            !name || !email || !phone ||
            !city || !station || !date ||
            !time || !vehicle
        ) {

            showBookingMessage(
                "Please fill all booking details.",
                "error"
            );

            return;

        }

        if (!/^[0-9]{10}$/.test(phone)) {

            showBookingMessage(
                "Please enter a valid 10-digit mobile number.",
                "error"
            );

            return;

        }

        if (Number(amount) <= 0) {

            showBookingMessage(
                "Please enter a valid booking amount.",
                "error"
            );

            return;

        }

        const booking = {

            id: Date.now(),

            name,
            email,
            phone,
            city,
            station,
            date,
            time,
            vehicle,
            amount,

            status: "Booking Request Received",

            createdAt: new Date().toLocaleString()

        };

        const bookings = JSON.parse(
            localStorage.getItem("volrotBookings") || "[]"
        );

        bookings.push(booking);

        localStorage.setItem(
            "volrotBookings",
            JSON.stringify(bookings)
        );

        showBookingMessage(
            "Your booking request has been saved successfully!",
            "success"
        );

        generatePaymentQR(amount, booking.id);

        displayBookingHistory();

        $("bookingForm").reset();

    });

}


// =====================================
// PAYMENT QR CODE
// =====================================

function generatePaymentQR(amount, bookingId) {

    const container = $("qrContainer");

    if (!container) return;

    container.innerHTML = "";

    if (!UPI_ID) {

        container.innerHTML = `
            <p>Payment QR abhi available nahi hai.</p>
            <p>Owner ko apni valid UPI ID add karni hogi.</p>
        `;

        if ($("paymentStatus")) {
            $("paymentStatus").textContent =
                "Booking request saved. Payment not completed.";
        }

        return;

    }

    if (typeof QRCode === "undefined") {

        container.textContent =
            "QR code library load nahi hui. Please internet check karein.";

        return;

    }

    const upiLink =
        `upi://pay?pa=${encodeURIComponent(UPI_ID)}` +
        `&pn=${encodeURIComponent("VOLROT")}` +
        `&am=${encodeURIComponent(amount)}` +
        `&cu=INR` +
        `&tn=${encodeURIComponent("VOLROT Booking " + bookingId)}`;

    new QRCode(container, {
        text: upiLink,
        width: 200,
        height: 200
    });

    if ($("paymentStatus")) {
        $("paymentStatus").textContent =
            "QR scan karke payment karein. Payment verification abhi automatic nahi hai.";
    }

}


// =====================================
// BOOKING HISTORY
// =====================================

function displayBookingHistory() {

    const history = $("bookingHistory");

    if (!history) return;

    const bookings = JSON.parse(
        localStorage.getItem("volrotBookings") || "[]"
    );

    history.innerHTML = "";

    bookings.slice().reverse().forEach(booking => {

        const item = document.createElement("div");

        item.className = "booking-card";

        item.innerHTML = `
            <h3>${escapeHTML(booking.station)}</h3>

            <p>Name: ${escapeHTML(booking.name)}</p>

            <p>City: ${escapeHTML(booking.city)}</p>

            <p>Date: ${escapeHTML(booking.date)}</p>

            <p>Time: ${escapeHTML(booking.time)}</p>

            <p>Amount: ₹${escapeHTML(booking.amount)}</p>

            <p>Status: ${escapeHTML(booking.status)}</p>
        `;

        history.appendChild(item);

    });

}


// =====================================
// HELPER FUNCTIONS
// =====================================

function showStatus(message) {

    if ($("mapStatus")) {
        $("mapStatus").textContent = message;
    }

}


function showBookingMessage(message, type) {

    const element = $("bookingMessage");

    if (!element) return;

    element.textContent = message;

    element.className = type;

}


function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]
    );

}


// =====================================
// INITIAL START
// =====================================

document.addEventListener("DOMContentLoaded", () => {

    initializeMap();

    displayBookingHistory();

    updateBookingStations();

    if ($("bookingDate")) {

        $("bookingDate").min =
            new Date().toISOString().split("T")[0];

    }

});
