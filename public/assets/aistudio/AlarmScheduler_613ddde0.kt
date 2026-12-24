package com.example.util

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.os.Build
import com.example.data.QuestEntity
import java.util.Calendar

object AlarmScheduler {

    const val ACTION_QUEST_ALARM = "com.example.ACTION_QUEST_ALARM"
    const val ACTION_DAILY_DIGEST_6AM = "com.example.ACTION_DAILY_DIGEST_6AM"

    fun scheduleQuestAlarms(context: Context, quest: QuestEntity) {
        if (quest.isCompleted) {
            cancelQuestAlarms(context, quest.id)
            return
        }

        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val timeParts = quest.scheduledTime.split(":")
        if (timeParts.size != 2) return

        val hour = timeParts[0].trim().toIntOrNull() ?: return
        val minute = timeParts[1].trim().toIntOrNull() ?: return

        val cal = Calendar.getInstance()
        if (quest.scheduledDate.isNotBlank()) {
            val dateParts = quest.scheduledDate.split("-")
            if (dateParts.size == 3) {
                val y = dateParts[0].trim().toIntOrNull() ?: cal.get(Calendar.YEAR)
                val m = (dateParts[1].trim().toIntOrNull() ?: (cal.get(Calendar.MONTH) + 1)) - 1
                val d = dateParts[2].trim().toIntOrNull() ?: cal.get(Calendar.DAY_OF_MONTH)
                cal.set(y, m, d, hour, minute, 0)
                cal.set(Calendar.MILLISECOND, 0)
            }
        } else {
            cal.set(Calendar.HOUR_OF_DAY, hour)
            cal.set(Calendar.MINUTE, minute)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
            if (cal.timeInMillis <= System.currentTimeMillis()) {
                cal.add(Calendar.DAY_OF_YEAR, 1)
            }
        }

        val targetTimeMillis = cal.timeInMillis
        val now = System.currentTimeMillis()

        // 1. Exact Start Time Alarm
        if (targetTimeMillis > now) {
            val intentStart = Intent(context, AlarmReceiver::class.java).apply {
                action = ACTION_QUEST_ALARM
                putExtra("quest_id", quest.id)
                putExtra("quest_title", quest.title)
                putExtra("alarm_type", "START")
                putExtra("quest_cue", quest.cue)
                putExtra("quest_action", quest.action)
            }
            val pendingStart = PendingIntent.getBroadcast(
                context,
                quest.id * 10 + 1,
                intentStart,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            setExactAlarm(alarmManager, targetTimeMillis, pendingStart)
        }

        // 2. Exact 5-Min Pre-Deadline Warning Alarm
        val fiveMinWarningMillis = targetTimeMillis - 5 * 60 * 1000L
        if (fiveMinWarningMillis > now) {
            val intent5Min = Intent(context, AlarmReceiver::class.java).apply {
                action = ACTION_QUEST_ALARM
                putExtra("quest_id", quest.id)
                putExtra("quest_title", quest.title)
                putExtra("alarm_type", "5MIN_WARNING")
                putExtra("quest_time", quest.scheduledTime)
                putExtra("quest_cue", quest.cue)
                putExtra("quest_action", quest.action)
            }
            val pending5Min = PendingIntent.getBroadcast(
                context,
                quest.id * 10 + 2,
                intent5Min,
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )
            setExactAlarm(alarmManager, fiveMinWarningMillis, pending5Min)
        }
    }

    fun cancelQuestAlarms(context: Context, questId: Int) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager

        val intentStart = Intent(context, AlarmReceiver::class.java).apply { action = ACTION_QUEST_ALARM }
        val pendingStart = PendingIntent.getBroadcast(
            context,
            questId * 10 + 1,
            intentStart,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager.cancel(pendingStart)

        val intent5Min = Intent(context, AlarmReceiver::class.java).apply { action = ACTION_QUEST_ALARM }
        val pending5Min = PendingIntent.getBroadcast(
            context,
            questId * 10 + 2,
            intent5Min,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        alarmManager.cancel(pending5Min)
    }

    fun scheduleDailyDigest6AM(context: Context) {
        val alarmManager = context.getSystemService(Context.ALARM_SERVICE) as AlarmManager
        val cal = Calendar.getInstance().apply {
            set(Calendar.HOUR_OF_DAY, 6)
            set(Calendar.MINUTE, 0)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
            if (timeInMillis <= System.currentTimeMillis()) {
                add(Calendar.DAY_OF_YEAR, 1)
            }
        }

        val intentDigest = Intent(context, AlarmReceiver::class.java).apply {
            action = ACTION_DAILY_DIGEST_6AM
        }
        val pendingDigest = PendingIntent.getBroadcast(
            context,
            6000,
            intentDigest,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        setExactAlarm(alarmManager, cal.timeInMillis, pendingDigest)
    }

    private fun setExactAlarm(alarmManager: AlarmManager, triggerAtMillis: Long, pendingIntent: PendingIntent) {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                if (alarmManager.canScheduleExactAlarms()) {
                    alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
                } else {
                    alarmManager.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
                }
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
                alarmManager.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
            } else {
                alarmManager.setExact(AlarmManager.RTC_WAKEUP, triggerAtMillis, pendingIntent)
            }
        } catch (e: Exception) {
            e.printStackTrace()
        }
    }
}
