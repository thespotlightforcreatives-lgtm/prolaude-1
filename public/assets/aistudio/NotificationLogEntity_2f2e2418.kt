package com.example.data

import androidx.room.Entity
import androidx.room.PrimaryKey

@Entity(tableName = "notification_logs")
data class NotificationLogEntity(
    @PrimaryKey(autoGenerate = true) val id: Int = 0,
    val title: String,
    val message: String,
    val channel: String, // "Push", "Email"
    val framingType: String, // "Identity", "Loss Aversion", "Never Miss Twice", "Micro Action"
    val timestamp: Long = System.currentTimeMillis()
)
