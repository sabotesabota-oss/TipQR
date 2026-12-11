/* ==========================================================
   TipQR
   Native Service
   Abstração para recursos de dispositivo (Capacitor no APK
   com fallback automático para APIs Web no PWA).
========================================================== */

const NativeService = {

    isNative() {

        return Boolean(
            window.TipQR?.Config?.NETWORK?.IS_NATIVE ||
            window.Capacitor?.isNativePlatform?.() ||
            window.location.protocol === "capacitor:"
        );

    },

    plugins() {

        return window.Capacitor?.Plugins || {};

    },

    async vibrate(pattern = 30) {

        const { Haptics } = this.plugins();

        if (Haptics && typeof Haptics.vibrate === "function") {

            try {

                const duration = Array.isArray(pattern) ? pattern[0] || 60 : Number(pattern) || 30;

                await Haptics.vibrate({ duration });

                return true;

            }

            catch {}

        }

        if ("vibrate" in navigator) {

            try {

                navigator.vibrate(pattern);

                return true;

            }

            catch {}

        }

        return false;

    },

    async share({ title = "TipQR", text = "", url = "" }) {

        const { Share } = this.plugins();

        if (Share && typeof Share.share === "function") {

            try {

                await Share.share({ title, text, url });

                return true;

            }

            catch {

                return false;

            }

        }

        if (navigator.share) {

            try {

                await navigator.share({ title, text, url });

                return true;

            }

            catch {

                return false;

            }

        }

        return false;

    },

    async savePngDataUrl(dataUrl, filename = "tipqr-qrcode.png") {

        const { Filesystem, Share } = this.plugins();

        if (this.isNative() && Filesystem && typeof Filesystem.writeFile === "function") {

            const base64 = String(dataUrl || "").split(",")[1] || "";

            const res = await Filesystem.writeFile({

                path: filename,
                data: base64,
                directory: "CACHE"

            });

            if (Share && typeof Share.share === "function" && res?.uri) {

                await Share.share({

                    title: "QR Code TipQR",
                    url: res.uri

                });

                return true;

            }

            return Boolean(res?.uri);

        }

        const link = document.createElement("a");

        link.href = dataUrl;

        link.download = filename;

        link.click();

        return true;

    },

    async canRequestNotificationPermission() {

        const { LocalNotifications } = this.plugins();

        if (LocalNotifications && typeof LocalNotifications.checkPermissions === "function") {

            try {

                const status = await LocalNotifications.checkPermissions();

                return status?.display === "prompt" || status?.display === "prompt-with-rationale";

            }

            catch {

                return false;

            }

        }

        return "Notification" in window && Notification.permission === "default";

    },

    async requestNotificationPermission() {

        const { LocalNotifications } = this.plugins();

        if (LocalNotifications && typeof LocalNotifications.requestPermissions === "function") {

            try {

                const res = await LocalNotifications.requestPermissions();

                return res?.display === "granted" ? "granted" : "denied";

            }

            catch {

                return "denied";

            }

        }

        if ("Notification" in window) {

            try {

                return await Notification.requestPermission();

            }

            catch {}

        }

        return "denied";

    },

    async notify({ title, body, tag = "tipqr", icon = "assets/logo/icon-192.png" }) {

        const { LocalNotifications } = this.plugins();

        if (LocalNotifications && typeof LocalNotifications.schedule === "function") {

            try {

                const status = await LocalNotifications.checkPermissions();

                if (status?.display === "granted") {

                    await LocalNotifications.schedule({

                        notifications: [{

                            id: Math.floor(Date.now() % 2147483647),
                            title,
                            body

                        }]

                    });

                    return true;

                }

            }

            catch {}

        }

        if ("Notification" in window && Notification.permission === "granted") {

            try {

                new Notification(title, { body, icon, tag });

                return true;

            }

            catch {}

        }

        return false;

    }

};

export default NativeService;
