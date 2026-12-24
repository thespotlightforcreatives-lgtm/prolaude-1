package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "quests")
data class QuestEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val title: String,
    val category: String,
    val rank: String = "E-Rank",
    val cue: String, // If-Then Cue: "If [cue]"
    val action: String, // If-Then Action / 2-Min Tiny Version: "then I will [action]"
    val fullGoal: String,
    val xpReward: Int = 50,
    val goldReward: Int = 30,
    val statType: String = "AGI",
    val statGain: Int = 1,
    val scheduledTime: String = "09:00",
    val isCompleted: Boolean = false,
    val lastCompletedTimestamp: Long = 0L,
    val streakCount: Int = 0,
    val missedCount: Int = 0,
    val scheduledDate: String = "", // e.g. "2026-07-30" or ""
    val repeatDays: String = "" // e.g. "MON,TUE", "MON,TUE,WED,THU,FRI,SAT,SUN", or ""
)
