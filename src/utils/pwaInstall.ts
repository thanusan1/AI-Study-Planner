export const PWA_INSTALL_REQUEST_EVENT = "pwa-install-request";

export const requestPwaInstall = () => {
  window.dispatchEvent(new Event(PWA_INSTALL_REQUEST_EVENT));
};
