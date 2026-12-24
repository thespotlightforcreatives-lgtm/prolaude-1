package com.example.ui.screens

import androidx.compose.animation.*
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.QuestEntity
import com.example.data.PlayerStatsEntity
import com.example.ui.DailyClockState
import com.example.ui.theme.*
import java.util.Locale

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun QuestLogScreen(
    quests: List<QuestEntity>,
    stats: PlayerStatsEntity?,
    dailyClock: DailyClockState = DailyClockState(),
    onCompleteQuest: (QuestEntity) -> Unit,
    onUncompleteQuest: (QuestEntity) -> Unit = {},
    onUpdateQuest: (QuestEntity) -> Unit = {},
    onDeleteQuest: (QuestEntity) -> Unit = {},
    onAddQuestClick: () -> Unit,
    onDepleteHeart: () -> Unit,
    onClearPenaltyClick: () -> Unit,
    onTest1159PmCheck: () -> Unit = {},
    onSendMorningEmail: () -> Unit = {},
    onTestTaskStartNotification: (String) -> Unit = {},
    onSyncCalendarInvite: (QuestEntity) -> Unit = {}
) {
    // Strictly show only quests matching today's exact local date, cleared at exactly 11:59 PM
    val todayQuests = remember(quests, dailyClock.todayDate, dailyClock.isPastDailyCutoff) {
        if (dailyClock.isPastDailyCutoff) {
            emptyList()
        } else {
            quests.filter { it.scheduledDate == dailyClock.todayDate }
        }
    }

    val totalQuests = todayQuests.size
    val completedQuests = todayQuests.count { it.isCompleted }
    val progressFraction = if (totalQuests > 0) completedQuests.toFloat() / totalQuests else 0f
    val currentPercent = (progressFraction * 100).toInt()
    val targetThresholdPercent = stats?.dailyThresholdPercent ?: 50

    val isPenaltyActive = stats?.isPenaltyActive == true

    var editingQuest by remember { mutableStateOf<QuestEntity?>(null) }

    if (editingQuest != null) {
        com.example.ui.dialogs.EditQuestDialog(
            quest = editingQuest!!,
            onDismiss = { editingQuest = null },
            onConfirm = { updated ->
                onUpdateQuest(updated)
                editingQuest = null
            }
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 90.dp)
    ) {
        // Top System Status Bar, Hearts & Live 11:59 PM Countdown Header
        item {
            SystemHeaderCard(
                stats = stats,
                progressFraction = progressFraction,
                completedQuests = completedQuests,
                totalQuests = totalQuests,
                dailyClock = dailyClock
            )
        }

        // 11:59 PM Discipline Threshold Banner
        item {
            DisciplineThresholdCard(
                currentPercent = currentPercent,
                targetThresholdPercent = targetThresholdPercent
            )
        }

        // Penalty Zone Alert Banner (If Active)
        if (isPenaltyActive) {
            item {
                PenaltyZoneBanner(reason = stats?.penaltyReason ?: "Focus Hearts Depleted", onClearClick = onClearPenaltyClick)
            }
        }

        // Section Title
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(
                    modifier = Modifier.weight(1f, fill = false),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Icon(
                        imageVector = Icons.Default.Assignment,
                        contentDescription = "Quests",
                        tint = SystemCyan,
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "DAILY SYSTEM QUESTS",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = SystemCyan,
                        letterSpacing = 0.5.sp,
                        maxLines = 1,
                        softWrap = false
                    )
                }

                Spacer(modifier = Modifier.width(8.dp))

                TextButton(
                    onClick = onAddQuestClick,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "NEW QUEST",
                        fontWeight = FontWeight.Bold,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }

        // Quest Cards (cleared automatically at 11:59 PM)
        if (dailyClock.isPastDailyCutoff) {
            item {
                AnimatedVisibility(
                    visible = true,
                    enter = fadeIn() + expandVertically()
                ) {
                    DayClosedCard(todayDate = dailyClock.todayDate)
                }
            }
        } else if (todayQuests.isEmpty()) {
            item {
                EmptyQuestCard(onAddQuestClick)
            }
        } else {
            items(todayQuests, key = { it.id }) { quest ->
                QuestItemCard(
                    quest = quest,
                    onComplete = { onCompleteQuest(quest) },
                    onUncomplete = { onUncompleteQuest(quest) },
                    onEdit = { editingQuest = quest },
                    onDelete = { onDeleteQuest(quest) },
                    onTestNotification = { onTestTaskStartNotification(quest.title) },
                    onSyncCalendar = { onSyncCalendarInvite(quest) }
                )
            }
        }
    }
}

@Composable
fun DisciplineThresholdCard(
    currentPercent: Int,
    targetThresholdPercent: Int
) {
    val isPassing = currentPercent >= targetThresholdPercent

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                1.dp,
                if (isPassing) SystemCyan.copy(alpha = 0.5f) else SystemCrimson,
                RoundedCornerShape(16.dp)
            ),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.AccessTime,
                        contentDescription = null,
                        tint = if (isPassing) SystemCyan else SystemCrimson,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "11:59 PM DISCIPLINE THRESHOLD",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = if (isPassing) SystemCyan else SystemCrimson
                    )
                }

                Box(
                    modifier = Modifier
                        .background(
                            if (isPassing) SystemCyan.copy(alpha = 0.2f) else SystemCrimson.copy(alpha = 0.2f),
                            RoundedCornerShape(8.dp)
                        )
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = "$currentPercent% / $targetThresholdPercent% MIN",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Black,
                        color = if (isPassing) SystemCyan else SystemCrimson
                    )
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = if (isPassing)
                    "✅ Threshold passed! System automatically evaluates at 11:59 PM."
                else
                    "⚠️ DANGER: You are below the $targetThresholdPercent% completion threshold. Uncompleted tasks at 11:59 PM trigger mandatory penalty zone!",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary
            )
        }
    }
}

@Composable
fun SystemHeaderCard(
    stats: PlayerStatsEntity?,
    progressFraction: Float,
    completedQuests: Int,
    totalQuests: Int,
    dailyClock: DailyClockState = DailyClockState()
) {
    val totalSecs = dailyClock.secondsUntilCutoff.coerceAtLeast(0L)
    val hrs = totalSecs / 3600L
    val mins = (totalSecs % 3600L) / 60L
    val secs = totalSecs % 60L
    val countdownText = String.format(Locale.US, "%02d:%02d:%02d", hrs, mins, secs)

    val timerAccent = when {
        dailyClock.isPastDailyCutoff -> SystemCrimson
        totalSecs <= 1800L -> SystemCrimson // <= 30 mins
        totalSecs <= 7200L -> SystemGold    // <= 2 hours
        else -> SystemCyan
    }
    val timerBg = when {
        dailyClock.isPastDailyCutoff -> SystemCrimsonGlow
        totalSecs <= 1800L -> SystemCrimsonGlow
        totalSecs <= 7200L -> SystemGoldGlow
        else -> SystemCyanGlow
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemCyanGlow, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            // Live 11:59 PM Daily Reset Countdown Pill
            Surface(
                color = timerBg,
                shape = RoundedCornerShape(10.dp),
                border = BorderStroke(1.dp, timerAccent.copy(alpha = 0.7f)),
                modifier = Modifier
                    .fillMaxWidth()
                    .testTag("daily_reset_timer_badge")
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 12.dp, vertical = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Default.Timer,
                            contentDescription = "Daily Reset Timer",
                            tint = timerAccent,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = if (dailyClock.isPastDailyCutoff) {
                                "DAY CLOSED • RESETS 12:00 AM"
                            } else {
                                "RESETS AT 11:59 PM"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Black,
                            color = timerAccent,
                            letterSpacing = 0.6.sp
                        )
                    }

                    Text(
                        text = if (dailyClock.isPastDailyCutoff) "00:00:00" else countdownText,
                        style = MaterialTheme.typography.labelMedium.copy(
                            fontFeatureSettings = "tnum"
                        ),
                        fontWeight = FontWeight.Black,
                        color = timerAccent,
                        letterSpacing = 1.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Player Rank & Hearts Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Column {
                    Text(
                        text = stats?.title?.uppercase() ?: "E-RANK HUNTER",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Black,
                        color = SystemGold,
                        letterSpacing = 1.sp
                    )
                    Text(
                        text = "LEVEL ${stats?.level ?: 1}",
                        style = MaterialTheme.typography.headlineMedium,
                        fontWeight = FontWeight.ExtraBold,
                        color = TextPrimary
                    )
                }

                // Focus Lives / Hearts Row
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .background(SystemSurfaceVariant, RoundedCornerShape(20.dp))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    val hearts = stats?.focusTokens ?: 5
                    repeat(5) { index ->
                        Icon(
                            imageVector = if (index < hearts) Icons.Default.Favorite else Icons.Outlined.FavoriteBorder,
                            contentDescription = "Heart",
                            tint = if (index < hearts) SystemCrimson else TextMuted,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // XP Bar & Quests Progress
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "XP: ${stats?.currentXp ?: 0} / ${stats?.maxXp ?: 100}",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary,
                    fontWeight = FontWeight.Medium
                )
                Text(
                    text = if (dailyClock.isPastDailyCutoff) {
                        "DAY CLOSED"
                    } else {
                        "QUESTS: $completedQuests/$totalQuests CLEARED"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = if (dailyClock.isPastDailyCutoff) SystemCrimson else SystemCyan,
                    fontWeight = FontWeight.Bold
                )
            }

            Spacer(modifier = Modifier.height(6.dp))

            LinearProgressIndicator(
                progress = { progressFraction },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(8.dp)
                    .clip(CircleShape),
                color = SystemCyan,
                trackColor = SystemSurfaceVariant,
            )
        }
    }
}

@Composable
fun DayClosedCard(todayDate: String) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemCrimson.copy(alpha = 0.6f), RoundedCornerShape(16.dp))
            .testTag("daily_closed_card"),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(28.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Default.EventAvailable,
                contentDescription = "Day closed",
                tint = SystemCrimson,
                modifier = Modifier.size(44.dp)
            )
            Spacer(modifier = Modifier.height(10.dp))
            Text(
                text = "Day Closed at 11:59 PM",
                style = MaterialTheme.typography.titleMedium,
                color = TextPrimary,
                fontWeight = FontWeight.Black
            )
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = "Today's quests ($todayDate) have been cleared from your daily view and locked on the Reminders calendar. Tomorrow's quests will appear at 12:00 AM.",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary
            )
        }
    }
}

@Composable
fun PenaltyZoneBanner(
    reason: String,
    onClearClick: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(2.dp, SystemCrimson, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemCrimsonGlow),
        shape = RoundedCornerShape(16.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Icon(
                imageVector = Icons.Default.Warning,
                contentDescription = "Penalty",
                tint = SystemCrimson,
                modifier = Modifier.size(36.dp)
            )
            Spacer(modifier = Modifier.width(12.dp))
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "🚨 PENALTY ZONE ACTIVE",
                    style = MaterialTheme.typography.titleMedium,
                    fontWeight = FontWeight.Black,
                    color = SystemCrimson
                )
                Text(
                    text = "All focus hearts lost ($reason). Rewards locked until penalty mission cleared!",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextPrimary
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
            Button(
                onClick = onClearClick,
                colors = ButtonDefaults.buttonColors(containerColor = SystemCrimson),
                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
            ) {
                Text("CLEAR", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 12.sp)
            }
        }
    }
}

@Composable
fun QuestItemCard(
    quest: QuestEntity,
    onComplete: () -> Unit,
    onUncomplete: () -> Unit = {},
    onEdit: () -> Unit = {},
    onDelete: () -> Unit = {},
    onTestNotification: () -> Unit = {},
    onSyncCalendar: () -> Unit = {}
) {
    val rankColor = when (quest.rank) {
        "S-Rank" -> SystemGold
        "A-Rank" -> SystemPurple
        "B-Rank" -> SystemCyan
        "C-Rank" -> StatAgi
        else -> TextSecondary
    }

    val isDone = quest.isCompleted

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                1.dp,
                if (isDone) TextMuted else SystemBorder,
                RoundedCornerShape(16.dp)
            ),
        colors = CardDefaults.cardColors(
            containerColor = if (isDone) SystemBackground else SystemSurface
        ),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            // Quest Header Row: Rank, Time Pill, Category
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    // Rank Pill
                    Box(
                        modifier = Modifier
                            .background(rankColor.copy(alpha = 0.2f), RoundedCornerShape(6.dp))
                            .border(1.dp, rankColor, RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text(
                            text = quest.rank,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Black,
                            color = rankColor
                        )
                    }

                    Spacer(modifier = Modifier.width(8.dp))

                    Text(
                        text = quest.category.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = TextSecondary,
                        fontWeight = FontWeight.SemiBold
                    )
                }

                // Time Pill, Calendar Sync, Edit & Delete Buttons Row
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .background(SystemSurfaceVariant, RoundedCornerShape(12.dp))
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Schedule,
                            contentDescription = null,
                            tint = SystemCyan,
                            modifier = Modifier.size(12.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = quest.scheduledTime,
                            style = MaterialTheme.typography.labelSmall,
                            color = SystemCyan,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    Spacer(modifier = Modifier.width(4.dp))

                    IconButton(
                        onClick = onSyncCalendar,
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Event,
                            contentDescription = "Sync to Calendar via Email",
                            tint = SystemGold,
                            modifier = Modifier.size(18.dp)
                        )
                    }

                    Spacer(modifier = Modifier.width(4.dp))

                    IconButton(
                        onClick = onEdit,
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.Edit,
                            contentDescription = "Edit Quest",
                            tint = SystemCyan,
                            modifier = Modifier.size(18.dp)
                        )
                    }

                    Spacer(modifier = Modifier.width(4.dp))

                    IconButton(
                        onClick = onDelete,
                        modifier = Modifier.size(24.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.DeleteOutline,
                            contentDescription = "Delete Quest",
                            tint = SystemCrimson.copy(alpha = 0.8f),
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            // Quest Title
            Text(
                text = quest.title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = if (isDone) TextMuted else TextPrimary
            )

            Spacer(modifier = Modifier.height(6.dp))

            // Forced If-Then Implementation Intention Box
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SystemSurfaceVariant, RoundedCornerShape(8.dp))
                    .border(1.dp, SystemBorder, RoundedCornerShape(8.dp))
                    .padding(10.dp)
            ) {
                Column {
                    Text(
                        text = "⚡ IF-THEN CUE & 2-MIN MICRO ACTION:",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold,
                        fontSize = 10.sp
                    )
                    Spacer(modifier = Modifier.height(2.dp))
                    Text(
                        text = "• ${quest.cue}",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextPrimary,
                        fontWeight = FontWeight.Medium
                    )
                    Text(
                        text = "• ${quest.action}",
                        style = MaterialTheme.typography.bodySmall,
                        color = SystemCyan,
                        fontWeight = FontWeight.Bold
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            // Rewards & Complete Button Row
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "+${quest.xpReward} XP",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = SystemCyan
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = "+${quest.goldReward} Gold",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                    Spacer(modifier = Modifier.width(12.dp))
                    Text(
                        text = "+${quest.statGain} ${quest.statType}",
                        style = MaterialTheme.typography.labelMedium,
                        fontWeight = FontWeight.Bold,
                        color = StatAgi
                    )
                }

                if (!isDone) {
                    Button(
                        onClick = onComplete,
                        colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 6.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Default.CheckCircle,
                            contentDescription = "Complete",
                            tint = TextOnAccent,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "CLEAR",
                            color = TextOnAccent,
                            fontWeight = FontWeight.Black,
                            fontSize = 12.sp
                        )
                    }
                } else {
                    OutlinedButton(
                        onClick = onUncomplete,
                        colors = ButtonDefaults.outlinedButtonColors(contentColor = SystemCyan),
                        border = BorderStroke(1.dp, SystemCyan),
                        shape = RoundedCornerShape(10.dp),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Icon(Icons.Default.DoneAll, contentDescription = "Cleared - Tap to Undo", tint = SystemCyan, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text("CLEARED (UNDO)", fontSize = 11.sp, color = SystemCyan, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}

@Composable
fun EmptyQuestCard(onAddQuestClick: () -> Unit) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemBorder, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(32.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Default.Checklist,
                contentDescription = null,
                tint = TextMuted,
                modifier = Modifier.size(48.dp)
            )
            Spacer(modifier = Modifier.height(12.dp))
            Text(
                text = "No Active Quests",
                style = MaterialTheme.typography.titleMedium,
                color = TextPrimary,
                fontWeight = FontWeight.Bold
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Create your first quest with an If-Then implementation intention to unlock daily XP and stat gains.",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary,
                modifier = Modifier.padding(horizontal = 16.dp)
            )
            Spacer(modifier = Modifier.height(16.dp))
            Button(
                onClick = onAddQuestClick,
                colors = ButtonDefaults.buttonColors(containerColor = SystemCyan)
            ) {
                Text("CREATE QUEST", color = TextOnAccent, fontWeight = FontWeight.Bold)
            }
        }
    }
}
