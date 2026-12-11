/* ==========================================================
   TipQR — Push Notification Helper (FCM)
   Envia push apenas se FCM_SERVER_KEY estiver configurada
   nas variáveis de ambiente da Netlify e o perfil tiver fcmToken.
========================================================== */

export async function sendPushIfConfigured(profile, { title, body, data = {} }) {

    const serverKey = process.env.FCM_SERVER_KEY;

    const token = profile?.fcmToken;

    if (!serverKey || !token) return false;

    try {

        const res = await fetch("https://fcm.googleapis.com/fcm/send", {

            method: "POST",
            headers: {

                "Content-Type": "application/json",
                "Authorization": `key=${serverKey}`

            },
            body: JSON.stringify({

                to: token,
                notification: {

                    title,
                    body,
                    sound: "default"

                },
                data

            })

        });

        return res.ok;

    }

    catch (error) {

        console.warn("FCM push falhou:", error?.message || error);

        return false;

    }

}
