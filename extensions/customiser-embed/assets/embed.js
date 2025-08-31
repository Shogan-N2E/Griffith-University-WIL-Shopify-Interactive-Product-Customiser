const APP_URL = window.APP_URL;

(function () {
  const button = document.createElement("button");
  button.innerText = "Customise product";
  button.className = "open-customiser-btn";

  const target = document.querySelector("form[action*='/cart/add']");
  if (target) target.insertAdjacentElement("afterend", button);

  button.addEventListener("click", () => {
    window.Customiser.openPopup();
  });
})();

window.Customiser = {
  // Make popup
  openPopup: function() {
  // New tab for now
  window.open(`${APP_URL}/customiser`, "Customiser", "width=800, height=600");
  }
};
