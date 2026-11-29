// Capture offers before hydration and tie them to the current app's manifest.
export const pwaInstallCapture = `
  window.addEventListener("beforeinstallprompt", function (event) {
    var manifest = document.querySelector('link[rel="manifest"]');
    if (!manifest || typeof event.prompt !== "function") return;
    event.preventDefault();
    window.turfOpsInstallOffer = { manifest: manifest.href, event: event };
  });
  window.addEventListener("appinstalled", function () {
    delete window.turfOpsInstallOffer;
  });
`;
