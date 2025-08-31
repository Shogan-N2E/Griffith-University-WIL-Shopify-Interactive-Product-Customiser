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
    let modal = document.getElementById("customiser-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "customiser-modal";
      modal.style = `
        position: fixed;
        top: 0;
        left: 100;
        width: 100%;
        height: 100%;
        background: rgba(0,0,0,0.7);
        display: flex;
        justify-content: center;
        align-items: center;
        z-index: 99999;
      `;
      modal.innerHTML = `
        <div style="background: white; width: 90%; height: 90%; position: relative; border-radius: 12px; overflow: hidden;">
          <iframe src="${APP_URL}/customiser" style="width: 100%; height: 100%; border: none;"></iframe>
        </div>
      `;
      document.body.appendChild(modal);

      // Click background to close
      modal.addEventListener("click", () => {
        modal.remove();
      });

      // Prevent closing when clicking inside the iframe
      modal.querySelector("div").addEventListener("click", e => e.stopPropagation());
    }
  // New tab for now
  //window.open(`${APP_URL}/customiser`, "Customiser", "width=800, height=600");
  }
};
