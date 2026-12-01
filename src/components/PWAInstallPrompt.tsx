import React, { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { PWA_INSTALL_REQUEST_EVENT } from "../utils/pwaInstall";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export const PWAInstallPrompt: React.FC = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);

  const handleInstall = useCallback(async () => {
    if (isInstalled) {
      toast.info("ZicZo AI is already installed.");
      return;
    }

    if (!deferredPrompt) {
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
      toast.info(
        isIos
          ? "To install, tap Share, then choose Add to Home Screen."
          : "To install, open your browser menu and choose Install app or Add to Home Screen.",
      );
      return;
    }

    try {
      await deferredPrompt.prompt();
      const { outcome } = await deferredPrompt.userChoice;
      if (outcome === "accepted") setIsInstalled(true);
      setDeferredPrompt(null);
    } catch (error) {
      console.error("Failed to start app installation:", error);
      toast.error("Unable to start installation. Please try again.");
    }
  }, [deferredPrompt, isInstalled]);

  useEffect(() => {
    setIsInstalled(window.matchMedia("(display-mode: standalone)").matches);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  useEffect(() => {
    window.addEventListener(PWA_INSTALL_REQUEST_EVENT, handleInstall);
    return () =>
      window.removeEventListener(PWA_INSTALL_REQUEST_EVENT, handleInstall);
  }, [handleInstall]);

  return null;
};
