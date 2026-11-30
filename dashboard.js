// =====================================
// VOLROT USER DASHBOARD
// =====================================

document.addEventListener("DOMContentLoaded", function () {

    const currentUser = JSON.parse(
        localStorage.getItem("volrotCurrentUser") || "null"
    );

    // Check login
    if (!currentUser) {
        alert("Please login first!");
        window.location.href = "login.html";
        return;
    }

    // Display profile
    document.getElementById("userName").textContent =
        currentUser.name || "Not available";

    document.getElementById("userEmail").textContent =
        currentUser.email || "Not available";

    document.getElementById("userPhone").textContent =
        currentUser.phone || "Not available";


    // =====================================
    // DISPLAY USER BOOKINGS
    // =====================================

    function displayMyBookings() {

        const bookingContainer =
            document.getElementById("myBookings");

        const noBookings =
            document.getElementById("noBookings");

        const allBookings = JSON.parse(
            localStorage.getItem("volrotBookings") || "[]"
        );

        // Only show bookings of logged-in user
        const myBookings = allBookings.filter(
            booking =>
                booking.email?.toLowerCase() ===
                currentUser.email.toLowerCase()
        );

        bookingContainer.innerHTML = "";

        if (myBookings.length === 0) {

            noBookings.style.display = "block";

            return;

        }

        noBookings.style.display = "none";

        myBookings.slice().reverse().forEach(booking => {

            const card = document.createElement("div");

            card.className = "booking-card";

            const details = [
                ["Station", booking.station],
                ["City", booking.city],
                ["Date", booking.date],
                ["Time", booking.time],
                ["Vehicle", booking.vehicle],
                ["Amount", "₹" + booking.amount],
                ["Status", booking.status],
                ["Booking ID", booking.id]
            ];

            const heading = document.createElement("h3");
            heading.textContent = booking.station || "EV Booking";

            card.appendChild(heading);

            details.forEach(([label, value]) => {

                const paragraph = document.createElement("p");

                paragraph.textContent =
                    label + ": " + (value || "Not available");

                card.appendChild(paragraph);

            });

            bookingContainer.appendChild(card);

        });

    }

    displayMyBookings();


    // =====================================
    // LOGOUT
    // =====================================

    const logoutButton =
        document.getElementById("logoutBtn");

    if (logoutButton) {

        logoutButton.addEventListener("click", function () {

            localStorage.removeItem("volrotCurrentUser");

            alert("You have been logged out.");

            window.location.href = "login.html";

        });

    }

});
