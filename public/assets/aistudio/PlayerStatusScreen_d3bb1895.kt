package com.example.ui.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.PlayerStatsEntity
import com.example.ui.theme.*

@Composable
fun PlayerStatusScreen(
    stats: PlayerStatsEntity?,
    onAllocateStat: (String) -> Unit,
    onUseStreakRepair: () -> Unit,
    onUpdateProfile: (String, String, String) -> Unit = { _, _, _ -> },
    onRegisterForEvent: (String, String) -> Unit = { _, _ -> }
) {
    var showEditProfileDialog by remember { mutableStateOf(false) }

    val level = stats?.level ?: 1
    val title = stats?.title ?: "E-Rank Hunter"
    val unallocated = stats?.unallocatedStatPoints ?: 0
    val str = stats?.strength ?: 10
    val agi = stats?.agility ?: 10
    val intel = stats?.intelligence ?: 10
    val vit = stats?.vitality ?: 10
    val sen = stats?.sense ?: 10

    val maxStat = maxOf(str, agi, intel, vit, sen, 50).toFloat()

    if (showEditProfileDialog) {
        EditProfileDialog(
            currentName = stats?.playerName ?: "Sung Jin-Woo",
            currentAvatarId = stats?.avatarId ?: "avatar_shadow_monarch",
            currentEmail = stats?.playerEmail ?: "",
            onDismiss = { showEditProfileDialog = false },
            onSave = { newName, newAvatarId, newEmail ->
                onUpdateProfile(newName, newAvatarId, newEmail)
                showEditProfileDialog = false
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
        // Hero Rank Card (Profile Box)
        item {
            HunterRankCard(
                stats = stats,
                onEditProfileClick = { showEditProfileDialog = true }
            )
        }

        // Trophy Showcase (Directly below Profile Box)
        item {
            HunterTrophyCase(stats = stats)
        }

        // Unallocated Points Banner
        if (unallocated > 0) {
            item {
                UnallocatedPointsBanner(unallocated = unallocated)
            }
        }

        // Stat Allocation Section
        item {
            Text(
                text = "CORE ATTRIBUTES & STAT ALLOCATION",
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = SystemCyan,
                letterSpacing = 1.sp
            )
        }

        item {
            StatRowCard(
                name = "STR (Strength)",
                value = str,
                maxStat = maxStat,
                color = StatStr,
                icon = Icons.Default.FitnessCenter,
                description = "Physical endurance, workouts, stamina",
                unallocated = unallocated,
                onAllocate = { onAllocateStat("STR") }
            )
        }

        item {
            StatRowCard(
                name = "AGI (Agility)",
                value = agi,
                maxStat = maxStat,
                color = StatAgi,
                icon = Icons.Default.DirectionsRun,
                description = "Execution speed, prompt starts, inbox clearance",
                unallocated = unallocated,
                onAllocate = { onAllocateStat("AGI") }
            )
        }

        item {
            StatRowCard(
                name = "INT (Intelligence)",
                value = intel,
                maxStat = maxStat,
                color = StatInt,
                icon = Icons.Default.Psychology,
                description = "Study capacity, deep work, problem solving",
                unallocated = unallocated,
                onAllocate = { onAllocateStat("INT") }
            )
        }

        item {
            StatRowCard(
                name = "VIT (Vitality)",
                value = vit,
                maxStat = maxStat,
                color = StatVit,
                icon = Icons.Default.LocalHospital,
                description = "Sleep, hydration, stress management, recovery",
                unallocated = unallocated,
                onAllocate = { onAllocateStat("VIT") }
            )
        }

        item {
            StatRowCard(
                name = "SEN (Sense)",
                value = sen,
                maxStat = maxStat,
                color = StatSen,
                icon = Icons.Default.Visibility,
                description = "Self-reflection, planning, habit awareness",
                unallocated = unallocated,
                onAllocate = { onAllocateStat("SEN") }
            )
        }

        // Streak Protection & Repair Window
        item {
            StreakRepairCard(
                streakFreezes = stats?.streakFreezesCount ?: 2,
                onUseRepair = onUseStreakRepair
            )
        }
    }
}

@Composable
fun HunterRankCard(
    stats: PlayerStatsEntity?,
    onEditProfileClick: () -> Unit = {}
) {
    val level = stats?.level ?: 1
    val currentXp = stats?.currentXp ?: 0
    val maxXp = stats?.maxXp ?: 100
    val xpProgress = if (maxXp > 0) currentXp.toFloat() / maxXp else 0f
    val playerName = stats?.playerName ?: "Sung Jin-Woo"
    val avatarId = stats?.avatarId ?: "avatar_shadow_monarch"

    val avatarIcon = when (avatarId) {
        "avatar_monarch_aura" -> Icons.Default.AutoAwesome
        "avatar_valkyrie" -> Icons.Default.Psychology
        "avatar_cyber_samurai" -> Icons.Default.FlashOn
        "avatar_knight" -> Icons.Default.Security
        else -> Icons.Default.Person
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemGoldGlow, RoundedCornerShape(20.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(20.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            // Header Row with Edit Profile Action
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End
            ) {
                IconButton(
                    onClick = onEditProfileClick,
                    modifier = Modifier.size(32.dp)
                ) {
                    Icon(
                        imageVector = Icons.Default.Edit,
                        contentDescription = "Edit Profile",
                        tint = SystemCyan
                    )
                }
            }

            // Avatar & Rank Badge Overlay
            Box(
                contentAlignment = Alignment.BottomEnd
            ) {
                Box(
                    modifier = Modifier
                        .size(88.dp)
                        .background(SystemSurfaceVariant, CircleShape)
                        .border(3.dp, SystemGold, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = avatarIcon,
                        contentDescription = null,
                        tint = SystemGold,
                        modifier = Modifier.size(52.dp)
                    )
                }

                Box(
                    modifier = Modifier
                        .size(32.dp)
                        .background(SystemPurple, CircleShape)
                        .border(1.dp, Color.White, CircleShape),
                    contentAlignment = Alignment.Center
                ) {
                    Icon(
                        imageVector = Icons.Default.Shield,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(18.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(10.dp))

            // Hunter Name
            Text(
                text = playerName,
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.ExtraBold,
                color = TextPrimary
            )

            Spacer(modifier = Modifier.height(2.dp))

            Text(
                text = "${stats?.title?.uppercase() ?: "E-RANK HUNTER"} • LEVEL $level",
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Black,
                color = SystemGold,
                letterSpacing = 1.sp
            )

            if (!stats?.playerEmail.isNullOrBlank()) {
                Spacer(modifier = Modifier.height(2.dp))
                Text(
                    text = stats?.playerEmail ?: "",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary,
                    fontSize = 11.sp
                )
            }

            Spacer(modifier = Modifier.height(14.dp))

            // Gold & Total Quests
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.MonetizationOn, contentDescription = null, tint = SystemGold, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "${stats?.gold ?: 0} Gold",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.CheckCircle, contentDescription = null, tint = SystemCyan, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = "${stats?.totalQuestsCompleted ?: 0} Quests Cleared",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemCyan
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            // XP Progress Bar
            Column(modifier = Modifier.fillMaxWidth()) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Text("XP PROGRESSION", style = MaterialTheme.typography.labelSmall, color = TextSecondary, fontWeight = FontWeight.Bold)
                    Text("$currentXp / $maxXp XP", style = MaterialTheme.typography.labelSmall, color = SystemCyan, fontWeight = FontWeight.Bold)
                }
                Spacer(modifier = Modifier.height(6.dp))
                LinearProgressIndicator(
                    progress = { xpProgress },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(10.dp)
                        .clip(CircleShape),
                    color = SystemGold,
                    trackColor = SystemSurfaceVariant,
                )
            }
        }
    }
}

@Composable
fun EditProfileDialog(
    currentName: String,
    currentAvatarId: String,
    currentEmail: String = "",
    onDismiss: () -> Unit,
    onSave: (String, String, String) -> Unit
) {
    var nameInput by remember { mutableStateOf(currentName) }
    var emailInput by remember { mutableStateOf(currentEmail) }
    var selectedAvatar by remember { mutableStateOf(currentAvatarId) }

    val avatars = listOf(
        Pair("avatar_shadow_monarch", "Shadow Monarch"),
        Pair("avatar_monarch_aura", "Monarch Aura"),
        Pair("avatar_valkyrie", "Valkyrie"),
        Pair("avatar_cyber_samurai", "Cyber Samurai"),
        Pair("avatar_knight", "Knight")
    )

    AlertDialog(
        onDismissRequest = onDismiss,
        title = {
            Text("EDIT HUNTER PROFILE", color = SystemCyan, fontWeight = FontWeight.Bold)
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                OutlinedTextField(
                    value = nameInput,
                    onValueChange = { nameInput = it },
                    label = { Text("Hunter Name") },
                    placeholder = { Text("e.g. Sung Jin-Woo / Alex") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SystemCyan,
                        unfocusedBorderColor = SystemBorder
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                OutlinedTextField(
                    value = emailInput,
                    onValueChange = { emailInput = it },
                    label = { Text("Hunter Email (Calendar & Alerts)") },
                    placeholder = { Text("hunter@example.com") },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SystemCyan,
                        unfocusedBorderColor = SystemBorder
                    ),
                    modifier = Modifier.fillMaxWidth()
                )

                Text(
                    text = "SELECT HUNTER AVATAR:",
                    style = MaterialTheme.typography.labelMedium,
                    fontWeight = FontWeight.Bold,
                    color = TextSecondary
                )

                LazyRow(
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    items(avatars) { (id, label) ->
                        val isSelected = selectedAvatar == id
                        Box(
                            modifier = Modifier
                                .size(64.dp)
                                .clip(CircleShape)
                                .background(if (isSelected) SystemCyan.copy(alpha = 0.2f) else SystemSurfaceVariant)
                                .border(
                                    width = if (isSelected) 3.dp else 1.dp,
                                    color = if (isSelected) SystemCyan else SystemBorder,
                                    shape = CircleShape
                                )
                                .clickable { selectedAvatar = id },
                            contentAlignment = Alignment.Center
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Icon(
                                    imageVector = when(id) {
                                        "avatar_monarch_aura" -> Icons.Default.AutoAwesome
                                        "avatar_valkyrie" -> Icons.Default.Psychology
                                        "avatar_cyber_samurai" -> Icons.Default.FlashOn
                                        "avatar_knight" -> Icons.Default.Security
                                        else -> Icons.Default.Person
                                    },
                                    contentDescription = label,
                                    tint = if (isSelected) SystemCyan else TextSecondary,
                                    modifier = Modifier.size(28.dp)
                                )
                                Text(label.take(6), fontSize = 9.sp, color = if (isSelected) SystemCyan else TextMuted)
                            }
                        }
                    }
                }
            }
        },
        confirmButton = {
            Button(
                onClick = { onSave(nameInput, selectedAvatar, emailInput) },
                colors = ButtonDefaults.buttonColors(containerColor = SystemCyan)
            ) {
                Text("SAVE PROFILE", color = TextOnAccent, fontWeight = FontWeight.Bold)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("CANCEL", color = TextMuted)
            }
        },
        containerColor = SystemSurface
    )
}

@Composable
fun UnallocatedPointsBanner(unallocated: Int) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemGold, RoundedCornerShape(14.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemGoldGlow)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Stars, contentDescription = null, tint = SystemGold, modifier = Modifier.size(28.dp))
                Spacer(modifier = Modifier.width(10.dp))
                Column {
                    Text("UNALLOCATED STAT POINTS", style = MaterialTheme.typography.labelSmall, color = SystemGold, fontWeight = FontWeight.Bold)
                    Text("$unallocated Points Ready to Allocate!", style = MaterialTheme.typography.titleSmall, color = TextPrimary, fontWeight = FontWeight.Black)
                }
            }
        }
    }
}

@Composable
fun StatRowCard(
    name: String,
    value: Int,
    maxStat: Float,
    color: Color,
    icon: ImageVector,
    description: String,
    unallocated: Int,
    onAllocate: () -> Unit
) {
    val progressAnimated by animateFloatAsState(targetValue = value.toFloat() / maxStat, label = "stat")

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemBorder, RoundedCornerShape(14.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(imageVector = icon, contentDescription = null, tint = color, modifier = Modifier.size(22.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = name,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "$value",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Black,
                        color = color
                    )

                    if (unallocated > 0) {
                        Spacer(modifier = Modifier.width(10.dp))
                        Button(
                            onClick = onAllocate,
                            colors = ButtonDefaults.buttonColors(containerColor = color),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 2.dp),
                            shape = RoundedCornerShape(8.dp)
                        ) {
                            Text("+1", color = TextOnAccent, fontWeight = FontWeight.Black, fontSize = 12.sp)
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(4.dp))
            Text(description, style = MaterialTheme.typography.bodySmall, color = TextMuted, fontSize = 11.sp)

            Spacer(modifier = Modifier.height(8.dp))

            LinearProgressIndicator(
                progress = { progressAnimated },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(6.dp)
                    .clip(CircleShape),
                color = color,
                trackColor = SystemSurfaceVariant,
            )
        }
    }
}

@Composable
fun EventRegistrationCard(onRegister: (String, String) -> Unit) {
    var emailInput by remember { mutableStateOf("") }
    var nameInput by remember { mutableStateOf("") }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemCyanGlow, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Default.Event, contentDescription = null, tint = SystemCyan, modifier = Modifier.size(24.dp))
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "UPCOMING EVENT REGISTRATION",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Bold,
                    color = SystemCyan
                )
            }

            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "Register for the Wednesday Build Hour to receive a calendar invite directly in your inbox.",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary
            )

            Spacer(modifier = Modifier.height(12.dp))

            OutlinedTextField(
                value = nameInput,
                onValueChange = { nameInput = it },
                label = { Text("Your Name", fontSize = 12.sp) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SystemCyan,
                    unfocusedBorderColor = SystemBorder
                ),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(8.dp))

            OutlinedTextField(
                value = emailInput,
                onValueChange = { emailInput = it },
                label = { Text("Your Email Address", fontSize = 12.sp) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SystemCyan,
                    unfocusedBorderColor = SystemBorder
                ),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(12.dp))

            Button(
                onClick = { onRegister(emailInput, nameInput) },
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                shape = RoundedCornerShape(10.dp)
            ) {
                Text("SEND CALENDAR INVITE", color = TextOnAccent, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun StreakRepairCard(
    streakFreezes: Int,
    onUseRepair: () -> Unit
) {
    var showHowItWorks by remember { mutableStateOf(false) }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemCyanGlow, RoundedCornerShape(16.dp)),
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
                    Icon(Icons.Default.BuildCircle, contentDescription = null, tint = SystemCyan, modifier = Modifier.size(24.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "STREAK REPAIR SYSTEM",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemCyan
                    )
                }

                Box(
                    modifier = Modifier
                        .background(SystemSurfaceVariant, RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = "$streakFreezes TOKENS LEFT",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
            Text(
                text = "Atomic Habits Science: Don't let a bad day destroy your momentum. Use a repair token to retroactively cover 1 missed day without breaking streak.",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary
            )

            Spacer(modifier = Modifier.height(6.dp))

            TextButton(
                onClick = { showHowItWorks = !showHowItWorks },
                contentPadding = PaddingValues(0.dp)
            ) {
                Icon(
                    imageVector = if (showHowItWorks) Icons.Default.ExpandLess else Icons.Default.Info,
                    contentDescription = null,
                    tint = SystemCyan,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = if (showHowItWorks) "HIDE DETAILS" else "HOW STREAK REPAIR WORKS",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = SystemCyan
                )
            }

            if (showHowItWorks) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(SystemSurfaceVariant, RoundedCornerShape(10.dp))
                        .padding(12.dp),
                    verticalArrangement = Arrangement.spacedBy(6.dp)
                ) {
                    Text("🛡️ How Streak Repair Tokens Work:", fontSize = 12.sp, fontWeight = FontWeight.Bold, color = SystemGold)
                    Text("1. Never Miss Twice Rule: A single missed day is a slip, but two missed days breaks momentum. Tokens give you a buffer to recover.", fontSize = 11.sp, color = TextPrimary)
                    Text("2. Retroactive Shielding: Applying a token instantly repairs your missed daily discipline threshold and preserves your streak counter & multiplier.", fontSize = 11.sp, color = TextPrimary)
                    Text("3. Monthly Refill: Every Hunter gets 2 free repair tokens automatically replenished at the start of each month.", fontSize = 11.sp, color = TextPrimary)
                    Text("4. Level Bonuses & Shop: You can earn bonus tokens by reaching Level 5 & 10 milestones or purchasing extras in the Reward Shop.", fontSize = 11.sp, color = TextPrimary)
                }
                Spacer(modifier = Modifier.height(10.dp))
            }

            Spacer(modifier = Modifier.height(6.dp))

            Button(
                onClick = onUseRepair,
                enabled = streakFreezes > 0,
                modifier = Modifier.fillMaxWidth(),
                colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                shape = RoundedCornerShape(10.dp)
            ) {
                Text("APPLY STREAK REPAIR TOKEN", color = TextOnAccent, fontWeight = FontWeight.Bold)
            }
        }
    }
}

data class HunterTrophyData(
    val id: String,
    val title: String,
    val desc: String,
    val icon: ImageVector,
    val isUnlocked: (PlayerStatsEntity) -> Boolean
)

@Composable
fun HunterTrophyCase(stats: PlayerStatsEntity?) {
    val allTrophies = remember {
        listOf(
            HunterTrophyData("first_blood", "First Blood", "Completed 1st Quest", Icons.Default.EmojiEvents) { (it.totalQuestsCompleted) >= 1 },
            HunterTrophyData("apprentice", "Quest Apprentice", "Completed 5+ Quests", Icons.Default.AssignmentTurnedIn) { (it.totalQuestsCompleted) >= 5 },
            HunterTrophyData("slayer", "Quest Slayer", "Completed 15+ Quests", Icons.Default.CheckCircle) { (it.totalQuestsCompleted) >= 15 },
            HunterTrophyData("conqueror", "Dungeon Master", "Completed 30+ Quests", Icons.Default.Shield) { (it.totalQuestsCompleted) >= 30 },
            HunterTrophyData("lvl_3", "Rising Hunter", "Reached Level 3", Icons.Default.TrendingUp) { it.level >= 3 },
            HunterTrophyData("lvl_5", "S-Rank Prospect", "Reached Level 5", Icons.Default.Star) { it.level >= 5 },
            HunterTrophyData("lvl_10", "Monarch Awakening", "Reached Level 10", Icons.Default.AutoAwesome) { it.level >= 10 },
            HunterTrophyData("str_5", "Iron Will", "Strength 5+", Icons.Default.FitnessCenter) { it.strength >= 5 },
            HunterTrophyData("int_5", "Grand Strategist", "Intelligence 5+", Icons.Default.Psychology) { it.intelligence >= 5 },
            HunterTrophyData("agi_5", "Phantom Speed", "Agility 5+", Icons.Default.Speed) { it.agility >= 5 },
            HunterTrophyData("vit_5", "Titan Endurance", "Vitality 5+", Icons.Default.Favorite) { it.vitality >= 5 },
            HunterTrophyData("sen_5", "Perceptive Eye", "Sense 5+", Icons.Default.Visibility) { it.sense >= 5 },
            HunterTrophyData("gold_500", "Gold Stash", "Accumulated 500+ Gold", Icons.Default.MonetizationOn) { it.gold >= 500 },
            HunterTrophyData("gold_1000", "Wealthy Hunter", "Accumulated 1,000+ Gold", Icons.Default.Paid) { it.gold >= 1000 }
        )
    }

    val unlockedTrophies = if (stats != null) {
        allTrophies.filter { it.isUnlocked(stats) }
    } else {
        emptyList()
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemGoldGlow, RoundedCornerShape(16.dp)),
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
                    Icon(Icons.Default.EmojiEvents, contentDescription = null, tint = SystemGold, modifier = Modifier.size(22.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "ACHIEVED HUNTER TROPHIES",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                }

                Box(
                    modifier = Modifier
                        .background(if (unlockedTrophies.isNotEmpty()) SystemGoldGlow else SystemSurfaceVariant, RoundedCornerShape(10.dp))
                        .padding(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = "${unlockedTrophies.size} UNLOCKED",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Secret trophies are awarded for achievements and are revealed ONLY when achieved.",
                style = MaterialTheme.typography.bodySmall,
                color = TextMuted,
                fontSize = 11.sp
            )

            Spacer(modifier = Modifier.height(12.dp))

            if (unlockedTrophies.isEmpty()) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .background(SystemSurfaceVariant, RoundedCornerShape(12.dp))
                        .padding(16.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Column(horizontalAlignment = Alignment.CenterHorizontally) {
                        Icon(Icons.Default.Lock, contentDescription = null, tint = TextMuted, modifier = Modifier.size(28.dp))
                        Spacer(modifier = Modifier.height(6.dp))
                        Text(
                            text = "Secret Hunter Trophies Hidden",
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = TextSecondary
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = "Complete daily quests, level up, hoard gold, and train stats to reveal your trophies!",
                            fontSize = 11.sp,
                            color = TextMuted,
                            textAlign = androidx.compose.ui.text.style.TextAlign.Center
                        )
                    }
                }
            } else {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    unlockedTrophies.chunked(3).forEach { rowTrophies ->
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.Start
                        ) {
                            rowTrophies.forEach { trophy ->
                                TrophyItem(
                                    title = trophy.title,
                                    desc = trophy.desc,
                                    icon = trophy.icon
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun TrophyItem(title: String, desc: String, icon: ImageVector) {
    Card(
        modifier = Modifier
            .width(105.dp)
            .border(1.dp, SystemGold, RoundedCornerShape(12.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurfaceVariant),
        shape = RoundedCornerShape(12.dp)
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            modifier = Modifier
                .fillMaxWidth()
                .padding(8.dp)
        ) {
            Box(
                modifier = Modifier
                    .size(38.dp)
                    .background(SystemGoldGlow, CircleShape)
                    .border(1.dp, SystemGold, CircleShape),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = SystemGold,
                    modifier = Modifier.size(20.dp)
                )
            }
            Spacer(modifier = Modifier.height(6.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = TextPrimary,
                fontSize = 10.sp,
                maxLines = 1,
                textAlign = androidx.compose.ui.text.style.TextAlign.Center
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = desc,
                style = MaterialTheme.typography.labelSmall,
                color = SystemGold,
                fontSize = 9.sp,
                maxLines = 2,
                textAlign = androidx.compose.ui.text.style.TextAlign.Center
            )
        }
    }
}

@Composable
fun HunterActivityCalendarCard(stats: PlayerStatsEntity?) {
    var isExpanded by remember { mutableStateOf(false) }
    var selectedDay by remember { mutableIntStateOf(30) }

    // Simulated Calendar Data
    val missedDays = setOf(8, 20)
    val completedDays = (1..29).filter { it !in missedDays }.toSet()
    val accumulatedXp = (completedDays.size * 75) + ((stats?.level ?: 1) * 50)
    val accumulatedGold = (completedDays.size * 30) + (stats?.gold ?: 0)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = 1.dp,
                color = if (isExpanded) SystemCyan else SystemBorder,
                shape = RoundedCornerShape(16.dp)
            )
            .clickable { isExpanded = !isExpanded },
        colors = CardDefaults.cardColors(containerColor = SystemSurface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(38.dp)
                            .background(SystemCyanGlow, CircleShape)
                            .border(1.dp, SystemCyan, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.DateRange,
                            contentDescription = null,
                            tint = SystemCyan,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = "HUNTER CALENDAR LOG",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemCyan,
                            letterSpacing = 1.sp
                        )
                        Text(
                            text = if (isExpanded) "Tap to collapse calendar" else "Tap to expand days & points log",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextMuted,
                            fontSize = 11.sp
                        )
                    }
                }

                IconButton(onClick = { isExpanded = !isExpanded }) {
                    Icon(
                        imageVector = if (isExpanded) Icons.Default.ExpandLess else Icons.Default.ExpandMore,
                        contentDescription = "Expand Calendar",
                        tint = SystemCyan
                    )
                }
            }

            // Collapsed Preview Badges
            if (!isExpanded) {
                Spacer(modifier = Modifier.height(10.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Surface(
                        color = SystemAgiGlow,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            modifier = Modifier.padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.CheckCircle, null, tint = SystemAgi, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("${completedDays.size} Days Done", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemAgi)
                        }
                    }

                    Surface(
                        color = SystemCrimsonGlow,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            modifier = Modifier.padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Cancel, null, tint = SystemCrimson, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("${missedDays.size} Days Missed", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemCrimson)
                        }
                    }

                    Surface(
                        color = SystemGoldGlow,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.weight(1f)
                    ) {
                        Row(
                            modifier = Modifier.padding(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(Icons.Default.Stars, null, tint = SystemGold, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text("${accumulatedXp} XP", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemGold)
                        }
                    }
                }
            }

            // Expanded Calendar Section
            if (isExpanded) {
                Spacer(modifier = Modifier.height(16.dp))
                Divider(color = SystemBorder)
                Spacer(modifier = Modifier.height(12.dp))

                // Calendar Month Header & Summary Stats
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "JULY 2026",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Black,
                        color = TextPrimary
                    )
                    Text(
                        text = "TOTAL: ${accumulatedXp} XP | +${accumulatedGold} Gold",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold
                    )
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Days Header (M T W T F S S)
                val daysOfWeek = listOf("M", "T", "W", "T", "F", "S", "S")
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceAround
                ) {
                    daysOfWeek.forEach { day ->
                        Text(
                            text = day,
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = TextMuted,
                            fontSize = 11.sp
                        )
                    }
                }

                Spacer(modifier = Modifier.height(8.dp))

                // 31 Days Grid
                val totalDays = 31
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    for (week in 0..4) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceAround
                        ) {
                            for (dayOfWeek in 1..7) {
                                val dayNum = week * 7 + dayOfWeek
                                if (dayNum <= totalDays) {
                                    val isCompleted = dayNum in completedDays
                                    val isMissed = dayNum in missedDays
                                    val isToday = dayNum == 30
                                    val isSelected = dayNum == selectedDay

                                    val bg = when {
                                        isSelected -> SystemCyanGlow
                                        isToday -> SystemGoldGlow
                                        isCompleted -> SystemAgiGlow
                                        isMissed -> SystemCrimsonGlow
                                        else -> SystemSurfaceVariant
                                    }

                                    val borderClr = when {
                                        isSelected -> SystemCyan
                                        isToday -> SystemGold
                                        isCompleted -> SystemAgi
                                        isMissed -> SystemCrimson
                                        else -> SystemBorder
                                    }

                                    val txtClr = when {
                                        isSelected -> SystemCyan
                                        isToday -> SystemGold
                                        isCompleted -> SystemAgi
                                        isMissed -> SystemCrimson
                                        else -> TextSecondary
                                    }

                                    Box(
                                        modifier = Modifier
                                            .size(36.dp)
                                            .background(bg, RoundedCornerShape(8.dp))
                                            .border(1.dp, borderClr, RoundedCornerShape(8.dp))
                                            .clickable { selectedDay = dayNum },
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                            Text(
                                                text = "$dayNum",
                                                fontSize = 11.sp,
                                                fontWeight = FontWeight.Bold,
                                                color = txtClr
                                            )
                                            if (isCompleted) {
                                                Text("✓", fontSize = 8.sp, color = SystemAgi, fontWeight = FontWeight.Black)
                                            } else if (isMissed) {
                                                Text("✗", fontSize = 8.sp, color = SystemCrimson, fontWeight = FontWeight.Black)
                                            } else if (isToday) {
                                                Text("★", fontSize = 8.sp, color = SystemGold, fontWeight = FontWeight.Black)
                                            }
                                        }
                                    }
                                } else {
                                    Spacer(modifier = Modifier.size(36.dp))
                                }
                            }
                        }
                    }
                }

                Spacer(modifier = Modifier.height(16.dp))

                // Day Detail Breakdown Box
                Surface(
                    color = SystemSurfaceVariant,
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, SystemBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.SpaceBetween,
                            modifier = Modifier.fillMaxWidth()
                        ) {
                            Text(
                                text = "DAY LOG: JULY $selectedDay, 2026",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = SystemCyan
                            )

                            val statusTag = when {
                                selectedDay == 30 -> "TODAY (IN PROGRESS)"
                                selectedDay in completedDays -> "CLEARED (+75 XP)"
                                selectedDay in missedDays -> "MISSED (-50 GOLD)"
                                else -> "UPCOMING"
                            }
                            val tagClr = when {
                                selectedDay == 30 -> SystemGold
                                selectedDay in completedDays -> SystemAgi
                                selectedDay in missedDays -> SystemCrimson
                                else -> TextMuted
                            }

                            Text(
                                text = statusTag,
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Black,
                                color = tagClr
                            )
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        val detailMsg = when {
                            selectedDay == 30 -> "Current Active Day. Complete today's daily threshold before 11:59 PM to maintain streak!"
                            selectedDay in completedDays -> "Completed all required system daily quests. Earned +75 XP and +30 Gold."
                            selectedDay in missedDays -> "Failed daily discipline threshold. Penalty triggered (-50 Gold, -1 Focus Token)."
                            else -> "Future date in hunter schedule."
                        }

                        Text(
                            text = detailMsg,
                            style = MaterialTheme.typography.bodySmall,
                            color = TextSecondary,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }
    }
}
