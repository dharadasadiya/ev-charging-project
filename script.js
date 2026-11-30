// ===================================
// VOLROT - EV CHARGING NETWORK
// ===================================

// CITY LOCATIONS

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


// ===================================
// MAP INITIALIZATION
// ===================================

let map = L.map('map').setView(cities.Ahmedabad, 12);

L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap contributors'
}).addTo(map);

let markers = L.layerGroup().addTo(map);

let stations = [];

let currentCity = "Ahmedabad";

let userMarker = null;


// ===================================
// GET REAL EV CHARGING STATIONS
// ===================================

async function findStations() {

    const city = document.getElementById("citySelect").value;

    currentCity = city;

    const coordinates = cities[city];

    map.setView(coordinates, 12);

    markers.clearLayers();

    const stationList = document.getElementById("stationList");

    stationList.innerHTML = "<p>Searching real charging locations...</p>";

    const query = `
    [out:json][timeout:25];

    (
      node["amenity"="charging_station"]
      (around:15000,${coordinates[0]},${coordinates[1]});

      way["amenity"="charging_station"]
      (around:15000,${coordinates[0]},${coordinates[1]});

      relation["amenity"="charging_station"]
      (around:15000,${coordinates[0]},${coordinates[1]});
    );

    out center tags;
    `;

    const url = "https://overpass-api.de/api/interpreter";

    try {

        const response = await fetch(url, {
            method: "POST",
            body: query
        });

        if (!response.ok) {
            throw new Error("Map service unavailable");
        }

        const data = await response.json();

        stations = data.elements.map(item => {

            const tags = item.tags || {};

            return {

                id: item.id,

                name: tags.name || tags.operator || "EV Charging Station",

                operator: tags.operator || "Not specified",

                address:
                    tags["addr:street"] ||
                    tags["addr:suburb"] ||
                    tags["addr:city"] ||
                    city,

                lat: item.lat || item.center?.lat,

                lng: item.lon || item.center?.lon,

                availability: "Unknown"

            };

        }).filter(s => s.lat && s.lng);

        showStations();

    }

    catch (error) {

        console.error(error);

        stationList.innerHTML = `
            <p>Charging station data is temporarily unavailable.
            Please try again later.</p>
        `;

    }

}


// ===================================
// SHOW STATIONS ON MAP
// ===================================

function showStations() {

    markers.clearLayers();

    const stationList = document.getElementById("stationList");

    stationList.innerHTML = "";

    if (stations.length === 0) {

        stationList.innerHTML = `
            <p>No mapped charging stations found.
            Try another city.</p>
        `;

        return;

    }

    stations.forEach((station, index) => {

        const marker = L.marker([
            station.lat,
            station.lng
        ]).addTo(markers);

        marker.bindPopup(`
            <h3>${escapeHTML(station.name)}</h3>

            <p>Operator: ${escapeHTML(station.operator)}</p>

            <p>Address: ${escapeHTML(station.address)}</p>

            <p>Status: Availability unknown</p>

            <button onclick="bookStation(${index})">
                Book Request
            </button>
        `);

        const card = document.createElement("div");

        card.className = "feature-card";

        card.innerHTML = `

            <h3>⚡ ${escapeHTML(station.name)}</h3>

            <p>${escapeHTML(station.address)}</p>

            <p>Operator: ${escapeHTML(station.operator)}</p>

            <p>Status: Unknown</p>

            <button onclick="focusStation(${index})">
                View on Map
            </button>

            <button onclick="bookStation(${index})">
                Book Now
            </button>

        `;

        stationList.appendChild(card);

    });

}


// ===================================
// FOCUS STATION
// ===================================

function focusStation(index) {

    const station = stations[index];

    map.setView([
        station.lat,
        station.lng
    ], 17);

    markers.eachLayer(marker => {

        const position = marker.getLatLng();

        if (
            position.lat === station.lat &&
            position.lng === station.lng
        ) {

            marker.openPopup();

        }

    });

}


// ===================================
// SEARCH CITY STATIONS
// ===================================

document.getElementById("citySelect")
.addEventListener("change", findStations);


// ===================================
// SEARCH STATION BY NAME
// ===================================

document.getElementById("stationSearch")
.addEventListener("input", function () {

    const search = this.value.toLowerCase();

    const filtered = stations.filter(station =>

        station.name.toLowerCase().includes(search) ||

        station.address.toLowerCase().includes(search) ||

        station.operator.toLowerCase().includes(search)

    );

    const originalStations = stations;

    stations = filtered;

    showStations();

    stations = originalStations;

});


// ===================================
// USER CURRENT LOCATION
// ===================================

function getMyLocation() {

    if (!navigator.geolocation) {

        alert("Location is not supported by your browser.");

        return;

    }

    navigator.geolocation.getCurrentPosition(

        function (position) {

            const lat = position.coords.latitude;

            const lng = position.coords.longitude;

            map.setView([lat, lng], 14);

            if (userMarker) {

                map.removeLayer(userMarker);

            }

            userMarker = L.marker([lat, lng]).addTo(map);

            userMarker.bindPopup("📍 Your Current Location").openPopup();

            findNearbyStations(lat, lng);

        },

        function () {

            alert("Please allow location permission.");

        },

        {
            enableHighAccuracy: true,
            timeout: 15000
        }

    );

}


// ===================================
// FIND NEARBY STATIONS
// ===================================

async function findNearbyStations(lat, lng) {

    const query = `
    [out:json][timeout:25];

    node["amenity"="charging_station"]
    (around:10000,${lat},${lng});

    out tags;
    `;

    try {

        const response = await fetch(
            "https://overpass-api.de/api/interpreter",
            {
                method: "POST",
                body: query
            }
        );

        const data = await response.json();

        stations = data.elements.map(item => ({

            id: item.id,

            name: item.tags?.name || "EV Charging Station",

            operator: item.tags?.operator || "Not specified",

            address: item.tags?.["addr:street"] || "Address not listed",

            lat: item.lat,

            lng: item.lon,

            availability: "Unknown"

        })).filter(s => s.lat && s.lng);

        showStations();

    }

    catch (error) {

        alert("Nearby station data could not be loaded.");

    }

}


// ===================================
// BOOKING SYSTEM
// ===================================

function bookStation(index) {

    const station = stations[index];

    if (!station) return;

    document.getElementById("bookingCity").value =
        currentCity;

    document.getElementById("booking")
    .scrollIntoView({ behavior: "smooth" });

    document.getElementById("customerName").focus();

    alert(
        "Selected station: " + station.name +
        "\nPlease complete the booking form."
    );

    localStorage.setItem(
        "volrot_selected_station",
        JSON.stringify(station)
    );

}


// ===================================
// SUBMIT BOOKING
// ===================================

document.getElementById("bookingForm")
.addEventListener("submit", function (event) {

    event.preventDefault();

    const booking = {

        id: Date.now(),

        name: document.getElementById("customerName").value,

        email: document.getElementById("customerEmail").value,

        phone: document.getElementById("customerPhone").value,

        city: document.getElementById("bookingCity").value,

        date: document.getElementById("bookingDate").value,

        time: document.getElementById("bookingTime").value,

        station: JSON.parse(
            localStorage.getItem("volrot_selected_station") || "null"
        )?.name || "Station not selected",

        status: "Pending"

    };

    let bookings = JSON.parse(
        localStorage.getItem("volrot_bookings") || "[]"
    );

    bookings.push(booking);

    localStorage.setItem(
        "volrot_bookings",
        JSON.stringify(bookings)
    );

    document.getElementById("bookingMessage").innerHTML = `
        <p style="color:green;text-align:center">
            Booking request submitted successfully!
        </p>
    `;

    this.reset();

});


// ===================================
// EMERGENCY LOCATION SHARING
// ===================================

function shareLocation() {

    if (!navigator.geolocation) {

        alert("Location not supported.");

        return;

    }

    navigator.geolocation.getCurrentPosition(

        function (position) {

            const lat = position.coords.latitude;

            const lng = position.coords.longitude;

            const link =
            `https://www.google.com/maps?q=${lat},${lng}`;

            if (navigator.share) {

                navigator.share({

                    title: "My Emergency Location",

                    text: "I need assistance. Here is my location:",

                    url: link

                });

            }

            else {

                navigator.clipboard.writeText(link)

                .then(() => {

                    alert("Location link copied!");

                })

                .catch(() => {

                    prompt("Copy your location link:", link);

                });

            }

        },

        function () {

            alert("Please enable location permission.");

        }

    );

}


// ===================================
// CUSTOMER REVIEWS
// ===================================

function loadReviews() {

    const reviews = JSON.parse(
        localStorage.getItem("volrot_reviews") || "[]"
    );

    const reviewList = document.getElementById("reviewList");

    reviewList.innerHTML = "";

    if (reviews.length === 0) {

        reviewList.innerHTML =
        "<p>No reviews yet. Be the first!</p>";

        return;

    }

    reviews.forEach(review => {

        const div = document.createElement("div");

        div.className = "feature-card";

        div.innerHTML = `

            <h3>${escapeHTML(review.name)}</h3>

            <p style="color:orange">
                ${"★".repeat(review.rating)}
            </p>

            <p>${escapeHTML(review.text)}</p>

        `;

        reviewList.appendChild(div);

    });

}


// ===================================
// SUBMIT REVIEW
// ===================================

document.getElementById("reviewForm")
.addEventListener("submit", function (event) {

    event.preventDefault();

    const review = {

        name: document.getElementById("reviewName").value,

        rating: Number(
            document.getElementById("reviewRating").value
        ),

        text: document.getElementById("reviewText").value

    };

    let reviews = JSON.parse(
        localStorage.getItem("volrot_reviews") || "[]"
    );

    reviews.unshift(review);

    localStorage.setItem(
        "volrot_reviews",
        JSON.stringify(reviews)
    );

    this.reset();

    loadReviews();

    alert("Thank you for your review!");

});


// ===================================
// HTML SECURITY HELPER
// ===================================

function escapeHTML(value) {

    return String(value).replace(/[&<>"']/g, char => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    }[char]));

}


// ===================================
// LOCATION BUTTONS
// ===================================

document.getElementById("heroLocate")
.addEventListener("click", getMyLocation);


// ===================================
// INITIAL WEBSITE LOAD
// ===================================

document.addEventListener("DOMContentLoaded", function () {

    document.getElementById("year").textContent =
        new Date().getFullYear();

    loadReviews();

    findStations();

});
