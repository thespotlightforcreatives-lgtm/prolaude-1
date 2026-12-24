package com.example.data

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.sqlite.db.SupportSQLiteDatabase
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch

@Database(
    entities = [
        QuestEntity::class,
        PlayerStatsEntity::class,
        RewardEntity::class,
        NotificationLogEntity::class
    ],
    version = 6,
    exportSchema = false
)
abstract class AppDatabase : RoomDatabase() {
    abstract fun questDao(): QuestDao
    abstract fun playerStatsDao(): PlayerStatsDao
    abstract fun rewardDao(): RewardDao
    abstract fun notificationLogDao(): NotificationLogDao

    companion object {
        @Volatile
        private var INSTANCE: AppDatabase? = null

        fun getDatabase(context: Context, scope: CoroutineScope): AppDatabase {
            return INSTANCE ?: synchronized(this) {
                val instance = Room.databaseBuilder(
                    context.applicationContext,
                    AppDatabase::class.java,
                    "solo_system_database"
                )
                .fallbackToDestructiveMigration()
                .addCallback(AppDatabaseCallback(scope))
                .build()
                INSTANCE = instance
                instance
            }
        }
    }

    private class AppDatabaseCallback(
        private val scope: CoroutineScope
    ) : RoomDatabase.Callback() {
        override fun onCreate(db: SupportSQLiteDatabase) {
            super.onCreate(db)
            INSTANCE?.let { database ->
                scope.launch(Dispatchers.IO) {
                    populateInitialData(database)
                }
            }
        }

        private suspend fun populateInitialData(db: AppDatabase) {
            // Initial Player Stats
            db.playerStatsDao().insertOrUpdateStats(
                PlayerStatsEntity(
                    id = 1,
                    playerName = "Hunter",
                    avatarId = "avatar_shadow_monarch",
                    level = 1,
                    title = "E-Rank Hunter",
                    currentXp = 20,
                    maxXp = 100,
                    unallocatedStatPoints = 3,
                    strength = 0,
                    agility = 0,
                    intelligence = 0,
                    vitality = 0,
                    sense = 0,
                    focusTokens = 5,
                    maxFocusTokens = 5,
                    gold = 150,
                    streakFreezesCount = 2,
                    isPenaltyActive = false,
                    dailyThresholdPercent = 50,
                    joinedTimestamp = System.currentTimeMillis()
                )
            )

            // Initial Real-World Rewards Categorized with Level-Gated Unlocks & Realistic Gold Costs
            val initialRewards = listOf(
                RewardEntity(
                    title = "Favorite Boba / Coffee Treat",
                    category = "Food & Treats",
                    costGold = 250,
                    minLevelRequired = 1,
                    description = "Grab your favorite specialty drink or cheat snack.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "1 Hour Gaming Session",
                    category = "Gaming & Shows",
                    costGold = 350,
                    minLevelRequired = 2,
                    description = "Play your favorite game guilt-free after clearing daily quests.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "Binge 2 Anime / Show Episodes",
                    category = "Gaming & Shows",
                    costGold = 500,
                    minLevelRequired = 3,
                    description = "Watch 2 episodes of your favorite current series.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "Cheat Meal / Favorite Dinner",
                    category = "Food & Treats",
                    costGold = 850,
                    minLevelRequired = 4,
                    description = "Enjoy a delicious cheat meal or favorite restaurant dinner.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "Movie Night with Friends",
                    category = "Young Adult Perks",
                    costGold = 1200,
                    minLevelRequired = 5,
                    description = "Go to cinema or host a movie stream night.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "Buy New Manga / Book / Tech Accessory",
                    category = "Real-World Wins",
                    costGold = 2500,
                    minLevelRequired = 8,
                    description = "Invest in a physical reward that upgrades your setup or mind.",
                    isUserCustom = false
                ),
                RewardEntity(
                    title = "S-Rank Weekend Getaway Pass",
                    category = "Real-World Wins",
                    costGold = 5000,
                    minLevelRequired = 10,
                    description = "A full weekend off grid or mini trip - unlocked only for High-Rank Hunters!",
                    isUserCustom = false
                )
            )

            initialRewards.forEach { db.rewardDao().insertReward(it) }
        }
    }
}
