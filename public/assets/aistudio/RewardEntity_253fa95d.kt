package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "rewards")
data class RewardEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val title: String,
    val category: String, // "Gaming & Shows", "Food & Treats", "Real-World Wins", "Young Adult Perks"
    val costGold: Int,
    val minLevelRequired: Int = 1,
    val description: String,
    val isClaimed: Boolean = false,
    val claimedTimestamp: Long = 0L,
    val isUserCustom: Boolean = true
)
