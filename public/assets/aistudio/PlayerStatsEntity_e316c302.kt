package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "player_stats")
data class PlayerStatsEntity(
    @PrimaryKey val id: Int = 1,
    val playerName: String = "Hunter",
    val playerEmail: String = "",
    val avatarId: String = "avatar_shadow_monarch",
    val level: Int = 1,
    val title: String = "E-Rank Novice",
    val currentXp: Int = 0,
    val maxXp: Int = 100,
    val unallocatedStatPoints: Int = 5,
    val strength: Int = 0,
    val agility: Int = 0,
    val intelligence: Int = 0,
    val vitality: Int = 0,
    val sense: Int = 0,
    val focusTokens: Int = 5,
    val maxFocusTokens: Int = 5,
    val gold: Int = 150,
    val streakFreezesCount: Int = 2,
    val isPenaltyActive: Boolean = false,
    val penaltyReason: String = "",
    val penaltyEndTime: Long = 0L,
    val totalQuestsCompleted: Int = 0,
    val dailyThresholdPercent: Int = 50,
    val preferredWhiteNoise: String = "Binaural Deep Focus Waves (432Hz)",
    val hasCompletedOnboarding: Boolean = false,
    val joinedTimestamp: Long = System.currentTimeMillis(),
    val lastActiveTimestamp: Long = System.currentTimeMillis(),
    val lastDailyDigestDate: String = "",
    val lastMidnightCheckDate: String = "",
    val inactivityEmail1DaySent: Boolean = false,
    val inactivityEmail3DaySent: Boolean = false,
    val inactivityEmail7DaySent: Boolean = false
)

