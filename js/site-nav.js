/* Shared CarRent navigation and account menu across public pages. */
(function () {
  const currentUser = () => {
    try { return JSON.parse(localStorage.getItem("carRentCurrentUser") || "null"); }
    catch (error) { return null; }
  };
  const menu = document.querySelector("[data-account-menu], #accountMenu");
  const toggle = document.querySelector("[data-menu-toggle], #menuButton");
  if (!menu || !toggle) return;
  const loginLink = menu.querySelector("[data-menu-login], #registerMenuLink[href='login.html']");
  const registerLink = menu.querySelector("[data-menu-register], #registerMenuLink[href='register.html']");
  const logoutButton = menu.querySelector("[data-menu-logout], #menuAuthButton");
  function render() {
    const loggedIn = Boolean(currentUser());
    if (loginLink) loginLink.hidden = loggedIn;
    if (registerLink) registerLink.hidden = loggedIn;
    if (logoutButton) {
      logoutButton.hidden = !loggedIn;
      logoutButton.textContent = "Logout";
    }
  }
  function close() { menu.hidden = true; toggle.setAttribute("aria-expanded", "false"); }
  toggle.addEventListener("click", function (event) {
    event.stopPropagation();
    menu.hidden = !menu.hidden;
    toggle.setAttribute("aria-expanded", String(!menu.hidden));
  });
  document.addEventListener("click", function (event) {
    if (!menu.contains(event.target) && !toggle.contains(event.target)) close();
  });
  document.addEventListener("keydown", function (event) { if (event.key === "Escape") close(); });
  if (logoutButton) logoutButton.addEventListener("click", function () {
    localStorage.removeItem("carRentCurrentUser");
    close();
    window.location.href = "index.html";
  });
  render();
})();