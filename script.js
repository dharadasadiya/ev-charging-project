```javascript
// =====================================
// GREENCHARGE EV CHARGING WEBSITE
// =====================================

// INITIAL CHARGING STATIONS

const initialStations = [
    {
        id: 1,
        name: "GreenCharge Ahmedabad",
        city: "Ahmedabad",
        address: "SG Highway",
        type: "DC Fast Charger",
        count: 5,
        price: 15,
        status: "Available"
    },
    {
        id: 2,
        name: "GreenCharge Vadodara",
        city: "Vadodara",
        address: "Alkapuri",
        type: "CCS2",
        count: 4,
        price: 16,
        status: "Available"
    },
    {
        id: 3,
        name: "GreenCharge Hyderabad",
        city: "Hyderabad",
        address: "Hitech City",
        type: "DC Fast Charger",
        count: 3,
        price: 18,
        status: "Busy"
    },
    {
        id: 4,
        name: "GreenCharge Kutch",
        city: "Kutch",
        address: "Bhuj",
        type: "AC",
        count: 2,
        price: 14,
        status: "Available"
    },
    {
        id: 5,
        name: "GreenCharge Rajkot",
        city: "Rajkot",
        address: "Kalawad Road",
        type: "CCS2",
        count: 4,
        price: 15,
        status: "Available"
    },
    {
        id: 6,
        name: "GreenCharge Surat",
        city: "Surat",
        address: "Adajan",
        type: "DC Fast Charger",
        count: 5,
        price: 17,
        status: "Available"
    },
    {
        id: 7,
        name: "GreenCharge Gandhinagar",
        city: "Gandhinagar",
        address: "Infocity",
        type: "CCS2",
        count: 3,
        price: 16,
        status: "Available"
    },
    {
        id: 8,
        name: "GreenCharge Anand",
        city: "Anand",
        address: "Vallabh Vidyanagar",
        type: "AC",
        count: 2,
        price: 14,
        status: "Busy"
    },
    {
        id: 9,
        name: "GreenCharge Surendranagar",
        city: "Surendranagar",
        address: "Wadhwan Road",
        type: "AC",
        count: 2,
        price: 14,
        status: "Available"
    }
];


// =====================================
// LOCAL STORAGE
// =====================================

function getData(key, fallback = []) {
    try {
        const value = JSON.parse(localStorage.getItem(key));
        return value === null ? fallback : value;
    } catch {
        return fallback;
    }
}

function saveData(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

if (!localStorage.getItem("gc_stations")) {
    saveData("gc_stations", initialStations);
}


// =====================================
// GET CHARGING STATIONS
// =====================================

function getStations() {
    return getData("gc_stations");
}


// =====================================
// SEARCH STATIONS
// =====================================

function searchStations() {

    const searchInput = document
        .getElementById("searchCity");

    if (!searchInput) return;

    const search = searchInput.value
        .toLowerCase()
        .trim();

    const stations = getStations();

    const filtered = stations.filter(station =>
        station.city.toLowerCase().includes(search) ||
        station.name.toLowerCase().includes(search)
    );

    displayStations(filtered);
}


// =====================================
// DISPLAY STATIONS
// =====================================

function displayStations(list = getStations()) {

    const container = document
        .getElementById("stationContainer");

    if (!container) return;

    if (list.length === 0) {
        container.innerHTML = "<p>No charging stations found.</p>";
        return;
    }

    container.innerHTML = list.map(station => {

        const statusClass =
            station.status === "Available"
                ? "available"
                : station.status === "Busy"
                    ? "busy"
                    : "offline";

        return `
        <div class="card">

            <h3>${escapeHTML(station.name)}</h3>

            <p>📍 ${escapeHTML(station.city)}</p>

            <p>${escapeHTML(station.address)}</p>

            <p>⚡ ${escapeHTML(station.type)}</p>

            <p>🔌 ${station.count} Chargers</p>

            <p>💰 ₹${station.price}/kWh</p>

            <p class="${statusClass}">
                ${escapeHTML(station.status)}
            </p>

            <button class="btn"
                onclick="bookStation(${station.id})">
                Book Now
            </button>

        </div>
        `;
    }).join("");
}


// =====================================
// HTML SECURITY
// =====================================

function escapeHTML(value) {

    return String(value ?? "").replace(
        /[&<>"']/g,
        character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[character]
    );
}


// =====================================
// BOOKING SYSTEM
// =====================================

function bookStation(id) {

    const stations = getStations();

    const station = stations.find(s => s.id === id);

    if (!station) {
        alert("Station not found!");
        return;
    }

    if (station.status !== "Available" ||
        Number(station.count) <= 0) {

        alert("Charging station is not available!");
        return;
    }

    const name = prompt("Enter your name:");

    if (!name || !name.trim()) return;

    const date = prompt(
        "Enter booking date and time:"
    );

    if (!date || !date.trim()) return;

    const bookings = getData("gc_bookings");

    bookings.push({

        id: Date.now(),

        name: name.trim(),

        station: station.name,

        city: station.city,

        date: date.trim(),

        status: "Pending"

    });

    saveData("gc_bookings", bookings);

    alert("Your booking request has been submitted!");
}


// =====================================
// REVIEW RATING SYSTEM
// =====================================

let selectedRating = 0;

function initializeRating() {

    const stars = document.querySelectorAll(
        "#rating span"
    );

    stars.forEach(star => {

        star.addEventListener("click", function () {

            selectedRating = Number(
                this.dataset.value
            );

            updateStars();

        });

    });

}

function updateStars() {

    document.querySelectorAll("#rating span")
        .forEach(star => {

            const value = Number(star.dataset.value);

            star.style.color =
                value <= selectedRating
                    ? "orange"
                    : "#aaa";

        });

}


// =====================================
// SUBMIT REVIEW
// =====================================

function initializeReviewForm() {

    const form = document.getElementById("reviewForm");

    if (!form) return;

    form.addEventListener("submit", function(event) {

        event.preventDefault();

        const name = document
            .getElementById("userName").value.trim();

        const station = document
            .getElementById("reviewStation").value;

        const reviewText = document
            .getElementById("reviewText").value.trim();

        if (!selectedRating) {
            alert("Please select a star rating!");
            return;
        }

        if (!station || !name || !reviewText) {
            alert("Please fill all fields!");
            return;
        }

        const reviews = getData("gc_reviews");

        reviews.push({

            id: Date.now(),

            name: name,

            station: station,

            rating: selectedRating,

            text: reviewText,

            approved: false

        });

        saveData("gc_reviews", reviews);

        alert(
            "Thank you! Your review is waiting for admin approval."
        );

        form.reset();

        selectedRating = 0;

        updateStars();

    });

}


// =====================================
// DISPLAY APPROVED REVIEWS
// =====================================

function displayReviews() {

    const container = document
        .getElementById("reviewContainer");

    if (!container) return;

    const reviews = getData("gc_reviews");

    const approved = reviews.filter(
        review => review.approved === true
    );

    if (approved.length === 0) {

        container.innerHTML =
            "<p>No approved reviews yet.</p>";

        return;
    }

    container.innerHTML = approved.map(review => `

        <div class="card">

            <h3>${escapeHTML(review.name)}</h3>

            <p style="color:orange">
                ${"★".repeat(review.rating)}
                ${"☆".repeat(5 - review.rating)}
            </p>

            <p>${escapeHTML(review.station)}</p>

            <p>${escapeHTML(review.text)}</p>

        </div>

    `).join("");

}


// =====================================
// REVIEW STATION DROPDOWN
// =====================================

function updateReviewStations() {

    const select = document
        .getElementById("reviewStation");

    if (!select) return;

    const stations = getStations();

    select.innerHTML =
        '<option value="">Select Charging Station</option>';

    stations.forEach(station => {

        const option = document.createElement("option");

        option.value = station.name;

        option.textContent = station.name;

        select.appendChild(option);

    });

}


// =====================================
// AUTO REFRESH DATA
// =====================================

function refreshWebsite() {

    displayStations();

    displayReviews();

    updateReviewStations();

}


// =====================================
// INITIALIZE WEBSITE
// =====================================

document.addEventListener("DOMContentLoaded", function() {

    const searchInput = document
        .getElementById("searchCity");

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            searchStations
        );

    }

    initializeRating();

    initializeReviewForm();

    refreshWebsite();

    // Refresh data from LocalStorage periodically.
    setInterval(refreshWebsite, 5000);

});
```
