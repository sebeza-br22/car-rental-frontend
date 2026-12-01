// Shared car data: admin and customer pages use the same localStorage list.
const defaultCars = [
 { id:"corolla", name:"Toyota Corolla", image:"images/car1.jpg", price:40, description:"Reliable, comfortable and fuel-efficient. The Toyota Corolla is a great choice for city driving and long journeys.", transmission:"Automatic", seats:"5 Seats", fuel:"Petrol", category:"Economy", available:true },
 { id:"bmw", name:"BMW 3 Series", image:"images/car2.jpg", price:60, description:"A stylish and comfortable car with excellent performance. The BMW 3 Series is perfect for both city driving and longer journeys.", transmission:"Automatic", seats:"5 Seats", fuel:"Petrol", category:"Luxury", available:true },
 { id:"rav4", name:"Toyota RAV4", image:"images/car3.jpg", price:55, description:"A spacious and reliable SUV that provides comfort and versatility for city driving and family trips.", transmission:"Automatic", seats:"5 Seats", fuel:"Petrol", category:"SUV", available:true }
];

let cars = JSON.parse(localStorage.getItem("carRentCars") || "null");
if (!Array.isArray(cars) || !cars.length) {
 cars = defaultCars;
 localStorage.setItem("carRentCars", JSON.stringify(cars));
}
// Older car records with no availability field remain available by default.
cars.forEach(car => { if (typeof car.available !== "boolean") car.available = true; });
localStorage.setItem("carRentCars", JSON.stringify(cars));

const getCarsNow = () => JSON.parse(localStorage.getItem("carRentCars") || "[]");
const urlParams = new URLSearchParams(window.location.search);
const selectedCar = urlParams.get("car");

// Customer Cars page
const carContainer = document.querySelector(".car-container");
if (carContainer) {
 const searchInput = document.getElementById("carSearch");
 const typeSelect = document.getElementById("carType");
 const noResults = document.getElementById("noResults");

 function displayCars() {
  const currentCars = getCarsNow();
  const term = searchInput ? searchInput.value.trim().toLowerCase() : "";
  const type = typeSelect ? typeSelect.value.toLowerCase() : "all";
  const params = new URLSearchParams(window.location.search);
  const searchPickup = params.get("pickupDate") || "";
  const searchReturn = params.get("returnDate") || "";
  const location = params.get("location") || "";
  const filtered = currentCars.filter(car => {
   const matchesText = car.name.toLowerCase().includes(term) &&
    (type === "all" || (car.category || "").toLowerCase() === type);
   const datesAvailable = !searchPickup || !searchReturn ||
    (car.available !== false && !carRentHasDateConflict(car.id, searchPickup, searchReturn, null));
   return matchesText && datesAvailable;
  });

  carContainer.innerHTML = "";
  filtered.forEach(car => {
   const available = car.available !== false;
   const availability = carRentAvailabilitySummary(car);
   const card = document.createElement("div");
   card.className = "car-card";
   card.dataset.category = (car.category || "").toLowerCase();
   card.innerHTML = `
    <img src="${car.image}" alt="">
    <div class="car-info">
     <h3></h3><p></p>
     <p class="availability-status" style="font-weight:bold;color:${availability.color}"></p>
     <p class="next-available" style="font-size:13px;color:#555;margin-top:4px;"></p>
     <div class="car-bottom"><strong></strong><button type="button">View Details</button></div>
    </div>`;
   card.querySelector("img").alt = car.name;
   card.querySelector("h3").textContent = car.name;
   card.querySelector(".car-info p").textContent = `${car.transmission || ""} · ${car.seats || ""} · ${car.fuel || ""}`;
   card.querySelector(".availability-status").textContent = availability.label;
   card.querySelector(".next-available").textContent = availability.nextDate && availability.nextDate !== carRentDateToISO(carRentStartOfToday()) ? `Next available: ${carRentFormatDate(availability.nextDate)}` : (car.available === false ? "Re-enable this car with the admin to rent it." : "Select dates to check availability.");
   card.querySelector(".car-bottom strong").textContent = `$${Number(car.price)}/day`;
   const button = card.querySelector("button");
   button.textContent = "View Details";
   button.disabled = false;
   button.style.opacity = "1";
   button.style.cursor = "pointer";
   button.addEventListener("click", () => {
    const params = new URLSearchParams(window.location.search);
    const next = new URLSearchParams({ car: car.id });
    ["pickupDate", "returnDate", "location"].forEach(key => {
     if (params.get(key)) next.set(key, params.get(key));
    });
    window.location.href = "car-details.html?" + next.toString();
   });
   carContainer.appendChild(card);
  });
  if (noResults) {
   noResults.style.display = filtered.length ? "none" : "block";
   if (!filtered.length && searchPickup && searchReturn) {
    noResults.textContent = "No cars are available for those dates. Try different dates or choose a car without date filters.";
   } else if (!filtered.length) {
    noResults.textContent = "Sorry, this car is not available.";
   }
  }
  const tripDetails = document.getElementById("tripDetails");
  if (tripDetails) {
   tripDetails.textContent = searchPickup && searchReturn
    ? `Pickup: ${carRentFormatDate(searchPickup)} · Return: ${carRentFormatDate(searchReturn)}${location ? " · Location: " + location : ""}. Select a car below to continue.`
    : "Choose your pickup and return dates on the home page to check availability.";
  }
 }
 if (searchInput) searchInput.addEventListener("input", displayCars);
 if (typeSelect) typeSelect.addEventListener("change", displayCars);
 displayCars();
}

// Car details page
if (document.getElementById("carName")) {
 let car = getCarsNow().find(item => item.id === selectedCar);
 const rentButton = document.getElementById("rentButton");
 const info = document.querySelector(".car-details-info");

 if (car) {
  document.getElementById("carImage").src = car.image;
  document.getElementById("carImage").alt = car.name;
  document.getElementById("carName").textContent = car.name;
  document.getElementById("carPrice").textContent = `$${Number(car.price)}/day`;
  document.getElementById("carDescription").textContent = car.description || "";
  document.getElementById("carTransmission").textContent = car.transmission || "Not specified";
  document.getElementById("carSeats").textContent = car.seats || "Not specified";
  document.getElementById("carFuel").textContent = car.fuel || "Not specified";
  document.getElementById("carCategory").textContent = car.category || "Other";

  let status = document.getElementById("carAvailability");
  if (!status && info) {
   status = document.createElement("p");
   status.id = "carAvailability";
   status.style.fontWeight = "bold";
   document.getElementById("carPrice").insertAdjacentElement("afterend", status);
  }
  if (status) {
   const availability = carRentAvailabilitySummary(car);
   status.textContent = availability.label;
   status.style.color = availability.color;
  }

  if (rentButton) {
   // The calendar controls date-specific availability. Only an admin-disabled car is blocked globally.
   rentButton.disabled = car.available === false;
   rentButton.textContent = car.available === false ? "Disabled by Admin" : "Select Dates to Rent";
   rentButton.style.opacity = rentButton.disabled ? "0.6" : "1";
   rentButton.style.cursor = rentButton.disabled ? "not-allowed" : "pointer";
  }
 } else {
  document.getElementById("carName").textContent = "Car not found";
  if (rentButton) {
   rentButton.disabled = true;
   rentButton.textContent = "Car Not Found";
  }
 }
}

// Rental dates use a pickup-inclusive, return-exclusive interval (the return day can be used by the next renter).
function carRentReadBookings() {
 try { const value = JSON.parse(localStorage.getItem("carRentBookings") || "[]"); return Array.isArray(value) ? value : []; }
 catch (_) { return []; }
}
function carRentHasDateConflict(carId, pickupDate, returnDate, excludeReference) {
 if (!carId || !pickupDate || !returnDate) return false;
 return carRentReadBookings().some(booking => {
  if (!booking || booking.paymentStatus !== "Paid" || booking.reference === excludeReference) return false;
  const sameCar = booking.carId ? booking.carId === carId : booking.selectedCar === (getCarsNow().find(c => c.id === carId) || {}).name;
  return sameCar && booking.pickupDate && booking.returnDate && pickupDate < booking.returnDate && returnDate > booking.pickupDate;
 });
}
function carRentDateToISO(date) {
 const y = date.getFullYear(); const m = String(date.getMonth()+1).padStart(2,"0"); const d = String(date.getDate()).padStart(2,"0");
 return `${y}-${m}-${d}`;
}
function carRentStartOfToday() { const d = new Date(); d.setHours(0,0,0,0); return d; }
function carRentFormatDate(iso) {
 if (!iso) return "";
 return new Date(iso + "T00:00:00").toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"});
}
function carRentNextAvailableDate(carId, fromDate) {
 const car = getCarsNow().find(item => item.id === carId);
 if (!car || car.available === false) return null;
 const cursor = new Date(fromDate || carRentStartOfToday()); cursor.setHours(0,0,0,0);
 for (let i=0;i<730;i++) {
  const start = carRentDateToISO(cursor);
  const next = new Date(cursor); next.setDate(next.getDate()+1);
  const end = carRentDateToISO(next);
  if (!carRentHasDateConflict(carId,start,end,null)) return start;
  cursor.setDate(cursor.getDate()+1);
 }
 return null;
}
function carRentAvailabilitySummary(car) {
 if (!car) return {label:"Car not found", color:"#b42318", nextDate:null};
 if (car.available === false) return {label:"Unavailable — disabled by admin", color:"#b42318", nextDate:null};
 const today = carRentDateToISO(carRentStartOfToday());
 const nextDate = carRentNextAvailableDate(car.id, today);
 if (!nextDate) return {label:"No availability found in the next 2 years", color:"#b42318", nextDate:null};
 if (nextDate === today) return {label:"Available today", color:"#16803c", nextDate};
 return {label:`Booked today · Next available ${carRentFormatDate(nextDate)}`, color:"#9a6700", nextDate};
}

// Interactive availability calendar on Car Details.
const calendarRoot = document.getElementById("availabilityCalendar");
if (calendarRoot && selectedCar) {
 const currentCar = getCarsNow().find(item => item.id === selectedCar);
 if (currentCar) {
  const monthLabel = document.getElementById("calendarMonth");
  const grid = document.getElementById("calendarGrid");
  const summary = document.getElementById("selectedDateSummary");
  const message = document.getElementById("calendarMessage");
  const rentButton = document.getElementById("rentButton");
  const dayNames = ["Mon","Tue","Wed","Thu","Fri","Sat","Sun"];
  let shownMonth = new Date(); shownMonth.setDate(1); shownMonth.setHours(0,0,0,0);
  const params = new URLSearchParams(window.location.search);
  let pickup = params.get("pickupDate") || "";
  let returnDate = params.get("returnDate") || "";
  if (pickup) shownMonth = new Date(Number(pickup.slice(0,4)), Number(pickup.slice(5,7))-1, 1);
  const fmt = value => value ? new Date(value + "T00:00:00").toLocaleDateString() : "not selected";
  const dayIsBooked = iso => carRentHasDateConflict(selectedCar, iso, isoNextDay(iso), null);
  function isoNextDay(iso) { const d = new Date(iso + "T00:00:00"); d.setDate(d.getDate()+1); return carRentDateToISO(d); }
  function intervalIsAvailable(start, end) {
   const latest = getCarsNow().find(item => item.id === selectedCar);
   if (!latest || latest.available === false || end <= start) return false;
   return !carRentHasDateConflict(selectedCar, start, end, null);
  }
  function renderCalendar() {
   monthLabel.textContent = shownMonth.toLocaleDateString(undefined,{month:"long",year:"numeric"});
   grid.innerHTML = "";
   dayNames.forEach(name => { const el=document.createElement("div"); el.textContent=name; el.style.cssText="text-align:center;font-size:12px;font-weight:700;padding:5px 0;"; grid.appendChild(el); });
   const offset = (shownMonth.getDay()+6)%7;
   for (let i=0;i<offset;i++) { const blank=document.createElement("span"); grid.appendChild(blank); }
   const days = new Date(shownMonth.getFullYear(),shownMonth.getMonth()+1,0).getDate();
   const today = carRentStartOfToday();
   for (let n=1;n<=days;n++) {
    const date = new Date(shownMonth.getFullYear(),shownMonth.getMonth(),n); date.setHours(0,0,0,0);
    const iso = carRentDateToISO(date);
    const btn=document.createElement("button"); btn.type="button"; btn.textContent=String(n);
    btn.style.cssText="min-width:0;width:100%;padding:8px 0;border:1px solid #ddd;border-radius:7px;background:#fff;color:#222;";
    const booked = dayIsBooked(iso);
    const picked = iso===pickup || iso===returnDate || (pickup && returnDate && iso>pickup && iso<returnDate);
    const inPast = date < today;
    if (booked || inPast || currentCar.available === false) {
     btn.disabled=true; btn.style.background="#e5e7eb"; btn.style.color="#9ca3af"; btn.style.cursor="not-allowed"; btn.title= inPast ? "Past date" : (currentCar.available === false ? "Disabled by admin" : "Booked" );
    } else if (picked) { btn.style.background="#dbeafe"; btn.style.borderColor="#2563eb"; btn.style.color="#1d4ed8"; }
    btn.addEventListener("click", () => {
     if (!pickup || (pickup && returnDate)) { pickup=iso; returnDate=""; message.textContent="Now choose a return date after your pickup date."; }
     else if (iso <= pickup) { pickup=iso; returnDate=""; message.textContent="Pickup date updated. Choose a later return date."; }
     else if (intervalIsAvailable(pickup,iso)) { returnDate=iso; message.textContent="These dates are available. Click Rent Now to continue."; }
     else { message.textContent="Those dates overlap an existing paid booking. Please choose different dates."; }
     updateSelection(); renderCalendar();
    });
    grid.appendChild(btn);
   }
   document.getElementById("calendarPrev").disabled = shownMonth.getFullYear()===today.getFullYear() && shownMonth.getMonth()===today.getMonth();
  }
  function updateSelection() {
   summary.textContent = `Pickup: ${fmt(pickup)} · Return: ${fmt(returnDate)}`;
   rentButton.disabled = currentCar.available === false || !pickup || !returnDate || !intervalIsAvailable(pickup,returnDate);
   rentButton.style.opacity = rentButton.disabled ? "0.65" : "1";
   rentButton.style.cursor = rentButton.disabled ? "not-allowed" : "pointer";
   if (currentCar.available === false) message.textContent="This car has been disabled by the admin. It cannot be rented until the admin re-enables it.";
  }
  document.getElementById("calendarPrev").addEventListener("click",()=>{ shownMonth=new Date(shownMonth.getFullYear(),shownMonth.getMonth()-1,1); renderCalendar(); });
  document.getElementById("calendarNext").addEventListener("click",()=>{ shownMonth=new Date(shownMonth.getFullYear(),shownMonth.getMonth()+1,1); renderCalendar(); });
  if (rentButton) {
   rentButton.addEventListener("click", function(event) {
    event.preventDefault();
    const latest=getCarsNow().find(item=>item.id===selectedCar);
    if (!latest || latest.available===false || !pickup || !returnDate || !intervalIsAvailable(pickup,returnDate)) {
     message.textContent="Please select an available pickup and return date."; return;
    }
    const bookingParams = new URLSearchParams({car:selectedCar, pickupDate:pickup, returnDate:returnDate});
    if (params.get("location")) bookingParams.set("location", params.get("location"));
    const bookingUrl = "booking.html?" + bookingParams.toString();
    const currentUser = JSON.parse(localStorage.getItem("carRentCurrentUser") || "null");
    if (!currentUser) {
     localStorage.setItem("carRentReturnTo", bookingUrl);
     alert("Please login or create an account before booking. Your selected car and dates will be saved.");
     window.location.href="login.html";
     return;
    }
    window.location.href=bookingUrl;
   });
  }
  updateSelection(); renderCalendar();
 }
}

// Booking page: display the chosen car and block unavailable cars.
const bookingCarInput = document.getElementById("selectedCar");
if (bookingCarInput) {
 const bookingCarId = new URLSearchParams(window.location.search).get("car");
 const bookingCar = getCarsNow().find(car => car.id === bookingCarId);
 if (!bookingCar) {
  bookingCarInput.value = "No car selected";
 } else {
  bookingCarInput.value = bookingCar.name;
  if (bookingCar.available === false) {
   alert("This car is currently unavailable. Please choose another car.");
   window.location.href = "cars.html";
  }
 }
}

// This helper can also be called by booking.html immediately before saving.
function isCarCurrentlyAvailable(carId) {
 const car = getCarsNow().find(item => item.id === carId);
 return Boolean(car && car.available !== false);
}
