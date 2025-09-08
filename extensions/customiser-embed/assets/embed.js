const APP_URL = window.APP_URL;
console.log("appurl:", APP_URL);

(function () {
  function insertButton() {
    const target = document.querySelector("form[action*='/cart/add']");
    if (!target) {
      setTimeout(insertButton, 200);
      return;
    }

    const button = document.createElement("button");
    button.type = "button";
    button.innerText = "Customise product";
    button.className = "open-customiser-btn";

    target.insertAdjacentElement("afterend", button);

    button.addEventListener("click", () => {
      window.Customiser.openPopup();
    });

    console.log("customiser button inserted");
  }

  if (document.readyState ==="loading") {
    document.addEventListener("DOMContentLoaded", insertButton);
  } else {
    insertButton();
  }
})();

window.Customiser = {
  // Make popup
  openPopup: function() {
    try {
      let modal = document.getElementById("customiser-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "customiser-modal";
  // Use Object.assign for cross-browser compatibility
        Object.assign(modal.style, {
          position: "fixed",
          top: "0",
          left: "0",
          width: "100%",
          height: "100%",
          background: "rgba(0,0,0,0.7)",
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          zIndex: 99999,
        });

        const container = document.createElement("div");
        Object.assign(container.style, {
          background: "white",
          width: "90%",
          height: "90%",
          borderRadius: "12px",
          overflow: "hidden",
          position: "relative",
        });

        const rootEl = document.getElementById("customiser-root");
        const productId = rootEl ? rootEl.dataset.productId : null;
        // Right now only use product ID
        const variantId = rootEl ? rootEl.dataset.variantId : null;

        // Track variant if user changes it
        const variantInput = document.querySelector("form[action*='/cart/add'] [name='id']");
        if (variantInput) {
          variantInput.addEventListener("change", () => {
            rootEl.dataset.variantId = variantInput.value;
          });
        }
        console.log("vid:", variantId);

        const iframe = document.createElement("iframe");
        iframe.src = `${APP_URL}/customiser?appUrl=${encodeURIComponent(APP_URL)}&id=${productId}`;
        Object.assign(iframe.style, {
          width: "100%",
          height: "100%",
          border: "none",
        });

        container.appendChild(iframe);
        modal.appendChild(container);
        document.body.appendChild(modal);

        // Close modal when clicking background
        modal.addEventListener("click", () => modal.remove());

        // Prevent closing when clicking inside iframe
        container.addEventListener("click", e => e.stopPropagation());
      }
    } catch (err) {
      console.error("Failed to open popup:", err);
    }
  },

  // New tab for now
  openWindow: function() {
    const rootEl = document.getElementById("customiser-root");
    const productId = rootEl ? rootEl.dataset.productId : null;

    window.open(
      `${APP_URL}/customiser?productId=${productId}&appUrl=${encodeURIComponent(APP_URL)}`,
      "Customiser",
      "width=800, height=600"
    );
  }
};
