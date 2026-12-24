package com.example.util

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class AlarmReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            AlarmScheduler.ACTION_QUEST_ALARM -> {
                val title = intent.getStringExtra("quest_title") ?: "Scheduled Quest"
                val type = intent.getStringExtra("alarm_type") ?: "START"
                val timeStr = intent.getStringExtra("quest_time") ?: ""
                val cue = intent.getStringExtra("quest_cue") ?: ""
                val actionStr = intent.getStringExtra("quest_action") ?: ""

                if (type == "5MIN_WARNING") {
                    val notifTitle = "⏰ 5-Min Task Alert: $title"
                    val notifBody = "Hunter, '$title' starts in 5 minutes${if (timeStr.isNotBlank()) " (at $timeStr)" else ""}! Cue: '$cue'. Action: '$actionStr'."
                    NotificationHelper.showSystemNotification(context, notifTitle, notifBody)
                } else {
                    val notifTitle = "⚡ Task Time: $title"
                    val notifBody = "It's time for '$title'! Execute your 2-minute micro action now: '$actionStr'."
                    NotificationHelper.showSystemNotification(context, notifTitle, notifBody)
                }
            }

            AlarmScheduler.ACTION_DAILY_DIGEST_6AM -> {
                val hour = java.util.Calendar.getInstance().get(java.util.Calendar.HOUR_OF_DAY)
                val (greeting, periodLabel, emoji) = when (hour) {
                    in 5..11 -> Triple("Good morning", "Morning", "🌅")
                    in 12..16 -> Triple("Good afternoon", "Afternoon", "☀️")
                    else -> Triple("Good evening", "Evening", "🌙")
                }
                val notifTitle = "$emoji Hunter $periodLabel Digest"
                val notifBody = "$greeting, Hunter! Your daily system quests are ready. Build your green streak, gain XP, and level up today!"
                NotificationHelper.showSystemNotification(context, notifTitle, notifBody)

                // Reschedule for 6:00 AM tomorrow
                AlarmScheduler.scheduleDailyDigest6AM(context)
            }
        }
    }
}
