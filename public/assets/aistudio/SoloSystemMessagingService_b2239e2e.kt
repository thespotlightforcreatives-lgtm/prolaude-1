package com.example.service

import android.util.Log
import com.example.util.NotificationHelper
import com.google.firebase.messaging.FirebaseMessaging
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

class SoloSystemMessagingService : FirebaseMessagingService() {

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        Log.d(TAG, "Refreshed FCM Registration Token: $token")
        
        // Auto-subscribe to default topic so broadcast campaigns in FCM console reach this device
        runCatching {
            FirebaseMessaging.getInstance().subscribeToTopic("all_hunters")
                .addOnCompleteListener { task ->
                    if (task.isSuccessful) {
                        Log.d(TAG, "Subscribed to 'all_hunters' topic successfully!")
                    } else {
                        Log.w(TAG, "Topic subscription skipped: ${task.exception?.message}")
                    }
                }
        }.onFailure { e ->
            Log.w(TAG, "FCM Topic subscription skipped: ${e.message}")
        }
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        Log.d(TAG, "FCM Remote Message Received from: ${remoteMessage.from}")

        val title = remoteMessage.notification?.title
            ?: remoteMessage.data["title"]
            ?: "【THE SYSTEM】"

        val body = remoteMessage.notification?.body
            ?: remoteMessage.data["body"]
            ?: "New System Message Received."

        // Show native Android status bar system notification
        NotificationHelper.showSystemNotification(applicationContext, title, body)
    }

    companion object {
        private const val TAG = "SoloSystemFCM"
    }
}
