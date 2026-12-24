package com.example.data

import kotlinx.coroutines.flow.Flow

class SoloSystemRepository(
    private val questDao: QuestDao,
    private val playerStatsDao: PlayerStatsDao,
    private val rewardDao: RewardDao,
    private val notificationLogDao: NotificationLogDao
) {
    val allQuests: Flow<List<QuestEntity>> = questDao.getAllQuests()
    val playerStats: Flow<PlayerStatsEntity?> = playerStatsDao.getPlayerStats()
    val allRewards: Flow<List<RewardEntity>> = rewardDao.getAllRewards()
    val notificationLogs: Flow<List<NotificationLogEntity>> = notificationLogDao.getAllLogs()

    suspend fun insertQuest(quest: QuestEntity): Long = questDao.insertQuest(quest)
    suspend fun updateQuest(quest: QuestEntity) = questDao.updateQuest(quest)
    suspend fun deleteQuest(quest: QuestEntity) = questDao.deleteQuest(quest)

    suspend fun getPlayerStatsSync(): PlayerStatsEntity? = playerStatsDao.getPlayerStatsSync()
    suspend fun updatePlayerStats(stats: PlayerStatsEntity) = playerStatsDao.insertOrUpdateStats(stats)

    suspend fun insertReward(reward: RewardEntity): Long = rewardDao.insertReward(reward)
    suspend fun updateReward(reward: RewardEntity) = rewardDao.updateReward(reward)
    suspend fun deleteReward(reward: RewardEntity) = rewardDao.deleteReward(reward)

    suspend fun logNotification(log: NotificationLogEntity) = notificationLogDao.insertLog(log)
    suspend fun clearNotificationLogs() = notificationLogDao.clearAll()
}
