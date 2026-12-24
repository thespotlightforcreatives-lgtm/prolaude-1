package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.FavoriteBorder
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.PlayerStatsEntity
import com.example.ui.theme.*
import kotlinx.coroutines.delay

data class DungeonActivity(
    val id: Int,
    val title: String,
    val isCompleted: Boolean = false
)

@Composable
fun FocusDungeonScreen(
    stats: PlayerStatsEntity?,
    onDepleteHeart: (String) -> Unit,
    onClearPenalty: () -> Unit,
    onAddHeart: () -> Unit
) {
    val isPenaltyActive = stats?.isPenaltyActive == true
    val hearts = stats?.focusTokens ?: 5

    var totalSeconds by remember { mutableIntStateOf(25 * 60) }
    var secondsRemaining by remember { mutableIntStateOf(25 * 60) }
    var isRunning by remember { mutableStateOf(false) }

    // Custom Timer Input
    var customMinsInput by remember { mutableStateOf("30") }
    var showCustomTimerDialog by remember { mutableStateOf(false) }

    // Productivity Wave Sound Player
    var isAudioPlaying by remember { mutableStateOf(false) }
    var selectedSoundTrack by remember(stats?.preferredWhiteNoise) {
        mutableStateOf(stats?.preferredWhiteNoise ?: "Binaural Deep Focus Waves (432Hz)")
    }

    // Separate List for Activities during Dungeon Focus - starts empty for user customization
    var dungeonActivities by remember {
        mutableStateOf(emptyList<DungeonActivity>())
    }
    var newActivityText by remember { mutableStateOf("") }

    // Timer coroutine
    LaunchedEffect(isRunning, secondsRemaining) {
        if (isRunning && secondsRemaining > 0) {
            delay(1000L)
            secondsRemaining -= 1
        } else if (secondsRemaining == 0 && isRunning) {
            isRunning = false
        }
    }

    val minutes = secondsRemaining / 60
    val seconds = secondsRemaining % 60
    val formattedTime = String.format("%02d:%02d", minutes, seconds)

    if (showCustomTimerDialog) {
        AlertDialog(
            onDismissRequest = { showCustomTimerDialog = false },
            title = { Text("SET CUSTOM DUNGEON TIMER", color = SystemCyan, fontWeight = FontWeight.Bold) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    Text("Enter duration in minutes to lock yourself in the Focus Dungeon:", style = MaterialTheme.typography.bodyMedium, color = TextSecondary)
                    OutlinedTextField(
                        value = customMinsInput,
                        onValueChange = { customMinsInput = it },
                        label = { Text("Duration (Minutes)") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true,
                        colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = SystemCyan),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                Button(
                    onClick = {
                        val mins = customMinsInput.toIntOrNull() ?: 25
                        val safeMins = maxOf(1, minOf(300, mins))
                        totalSeconds = safeMins * 60
                        secondsRemaining = safeMins * 60
                        isRunning = false
                        showCustomTimerDialog = false
                    },
                    colors = ButtonDefaults.buttonColors(containerColor = SystemCyan)
                ) {
                    Text("LOCK TIMER", color = TextOnAccent, fontWeight = FontWeight.Bold)
                }
            },
            dismissButton = {
                TextButton(onClick = { showCustomTimerDialog = false }) {
                    Text("CANCEL", color = TextMuted)
                }
            },
            containerColor = SystemSurface
        )
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 90.dp)
    ) {
        // Section Header
        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.Bedtime,
                        contentDescription = null,
                        tint = if (isPenaltyActive) SystemCrimson else SystemCyan,
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = if (isPenaltyActive) "PENALTY DUNGEON" else "FOCUS DUNGEON",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = if (isPenaltyActive) SystemCrimson else SystemCyan,
                        letterSpacing = 1.sp
                    )
                }

                // Hearts Indicator
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .background(SystemSurfaceVariant, RoundedCornerShape(20.dp))
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    repeat(5) { index ->
                        Icon(
                            imageVector = if (index < hearts) Icons.Default.Favorite else Icons.Outlined.FavoriteBorder,
                            contentDescription = "Heart",
                            tint = if (index < hearts) SystemCrimson else TextMuted,
                            modifier = Modifier.size(18.dp)
                        )
                    }
                }
            }
        }

        if (isPenaltyActive) {
            // PENALTY ZONE DUNGEON MODE
            item {
                PenaltyZoneDungeonCard(
                    reason = stats?.penaltyReason ?: "Focus tokens depleted",
                    onClearPenalty = onClearPenalty
                )
            }
        } else {
            // NORMAL FOCUS DUNGEON
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemCyanGlow, RoundedCornerShape(20.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(24.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = "SOLO FOCUS LOCK IN",
                            style = MaterialTheme.typography.labelMedium,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold,
                            letterSpacing = 1.sp
                        )

                        Spacer(modifier = Modifier.height(20.dp))

                        // Large Digital Timer Display
                        Box(
                            modifier = Modifier
                                .size(200.dp)
                                .background(SystemBackground, CircleShape)
                                .border(3.dp, if (isRunning) SystemCyan else SystemBorder, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(
                                    text = formattedTime,
                                    style = MaterialTheme.typography.headlineLarge,
                                    fontWeight = FontWeight.Black,
                                    color = if (isRunning) SystemCyan else TextPrimary,
                                    fontSize = 42.sp
                                )
                                Text(
                                    text = if (isRunning) "DUNGEON LOCKED" else "READY TO LOCK IN",
                                    style = MaterialTheme.typography.labelSmall,
                                    color = TextSecondary,
                                    fontSize = 10.sp
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(20.dp))

                        // Duration Selectors & Custom Duration Button
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            listOf(10, 25, 45, 60).forEach { mins ->
                                FilterChip(
                                    selected = totalSeconds == mins * 60,
                                    onClick = {
                                        if (!isRunning) {
                                            totalSeconds = mins * 60
                                            secondsRemaining = mins * 60
                                        }
                                    },
                                    label = { Text("${mins}m") },
                                    colors = FilterChipDefaults.filterChipColors(
                                        selectedContainerColor = SystemCyan,
                                        selectedLabelColor = TextOnAccent
                                    )
                                )
                            }

                            // Custom Timer Button
                            Button(
                                onClick = { showCustomTimerDialog = true },
                                colors = ButtonDefaults.buttonColors(containerColor = SystemGold),
                                contentPadding = PaddingValues(horizontal = 10.dp, vertical = 2.dp),
                                shape = RoundedCornerShape(8.dp)
                            ) {
                                Text("CUSTOM ⏱️", color = TextOnAccent, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                            }
                        }

                        Spacer(modifier = Modifier.height(20.dp))

                        // Start / Pause Controls
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceEvenly
                        ) {
                            Button(
                                onClick = { isRunning = !isRunning },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = if (isRunning) SystemGold else SystemCyan
                                ),
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier
                                    .weight(1f)
                                    .height(48.dp)
                            ) {
                                Icon(
                                    imageVector = if (isRunning) Icons.Default.Pause else Icons.Default.PlayArrow,
                                    contentDescription = null,
                                    tint = TextOnAccent
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (isRunning) "PAUSE" else "LOCK IN DUNGEON",
                                    color = TextOnAccent,
                                    fontWeight = FontWeight.Black
                                )
                            }

                            Spacer(modifier = Modifier.width(12.dp))

                            OutlinedButton(
                                onClick = {
                                    isRunning = false
                                    secondsRemaining = totalSeconds
                                },
                                shape = RoundedCornerShape(12.dp),
                                modifier = Modifier.height(48.dp)
                            ) {
                                Text("RESET", color = TextSecondary, fontWeight = FontWeight.Bold)
                            }
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        // Loss Aversion Button
                        TextButton(
                            onClick = {
                                onDepleteHeart("Distraction Defect / Gave up early")
                            }
                        ) {
                            Icon(Icons.Default.Warning, contentDescription = null, tint = SystemCrimson, modifier = Modifier.size(16.dp))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = "LOG DISTRACTION DEFECT (-1 FOCUS HEART)",
                                color = SystemCrimson,
                                style = MaterialTheme.typography.labelSmall,
                                fontWeight = FontWeight.Bold
                            )
                        }
                    }
                }
            }

            // Smooth Productivity Wave Sound Stream Player
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemCyan.copy(alpha = 0.5f), RoundedCornerShape(16.dp)),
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
                                    imageVector = Icons.Default.GraphicEq,
                                    contentDescription = null,
                                    tint = SystemCyan,
                                    modifier = Modifier.size(24.dp)
                                )
                                Spacer(modifier = Modifier.width(8.dp))
                                Text(
                                    text = "AD-FREE PRODUCTIVITY AUDIO WAVE STREAM",
                                    style = MaterialTheme.typography.titleSmall,
                                    fontWeight = FontWeight.Bold,
                                    color = SystemCyan
                                )
                            }

                            IconButton(
                                onClick = { isAudioPlaying = !isAudioPlaying }
                            ) {
                                Icon(
                                    imageVector = if (isAudioPlaying) Icons.Default.PauseCircle else Icons.Default.PlayCircle,
                                    contentDescription = "Play/Pause Sound",
                                    tint = SystemCyan,
                                    modifier = Modifier.size(36.dp)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(6.dp))

                        Text(
                            text = if (isAudioPlaying) "🔊 STREAMING: $selectedSoundTrack (Playing continuous ad-free focus waves)" else "🎵 Stream ad-free ambient alpha waves and lo-fi beats while locked in the dungeon.",
                            style = MaterialTheme.typography.bodySmall,
                            color = if (isAudioPlaying) SystemCyan else TextSecondary
                        )
                    }
                }
            }

            // Dungeon Quest Activities List
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemBorder, RoundedCornerShape(16.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(16.dp)
                    ) {
                        Text(
                            text = "DUNGEON ACTIVITIES LIST",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )
                        Spacer(modifier = Modifier.height(4.dp))
                        Text(
                            text = "Check off tasks you accomplish during this locked focus session:",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextMuted
                        )

                        Spacer(modifier = Modifier.height(12.dp))

                        if (dungeonActivities.isEmpty()) {
                            Text(
                                text = "No activities added yet. Type below to add your first dungeon goal for this focus session.",
                                style = MaterialTheme.typography.bodySmall,
                                color = TextSecondary,
                                modifier = Modifier.padding(vertical = 8.dp)
                            )
                        } else {
                            dungeonActivities.forEach { act ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(vertical = 2.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Checkbox(
                                        checked = act.isCompleted,
                                        onCheckedChange = { checked ->
                                            dungeonActivities = dungeonActivities.map {
                                                if (it.id == act.id) it.copy(isCompleted = checked) else it
                                            }
                                        },
                                        colors = CheckboxDefaults.colors(checkedColor = SystemCyan)
                                    )
                                    Spacer(modifier = Modifier.width(4.dp))
                                    Text(
                                        text = act.title,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = if (act.isCompleted) TextMuted else TextPrimary,
                                        fontWeight = if (act.isCompleted) FontWeight.Normal else FontWeight.Medium,
                                        modifier = Modifier.weight(1f)
                                    )
                                    IconButton(
                                        onClick = {
                                            dungeonActivities = dungeonActivities.filter { it.id != act.id }
                                        },
                                        modifier = Modifier.size(32.dp)
                                    ) {
                                        Icon(
                                            imageVector = Icons.Default.Close,
                                            contentDescription = "Delete Activity",
                                            tint = TextMuted,
                                            modifier = Modifier.size(16.dp)
                                        )
                                    }
                                }
                            }
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = newActivityText,
                                onValueChange = { newActivityText = it },
                                placeholder = { Text("Add dungeon activity...", fontSize = 12.sp) },
                                singleLine = true,
                                modifier = Modifier.weight(1f),
                                colors = OutlinedTextFieldDefaults.colors(focusedBorderColor = SystemGold)
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            IconButton(
                                onClick = {
                                    if (newActivityText.isNotBlank()) {
                                        val newAct = DungeonActivity(
                                            id = (dungeonActivities.maxOfOrNull { it.id } ?: 0) + 1,
                                            title = newActivityText.trim(),
                                            isCompleted = false
                                        )
                                        dungeonActivities = dungeonActivities + newAct
                                        newActivityText = ""
                                    }
                                }
                            ) {
                                Icon(Icons.Default.AddCircle, contentDescription = "Add Activity", tint = SystemGold, modifier = Modifier.size(32.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun PenaltyZoneDungeonCard(
    reason: String,
    onClearPenalty: () -> Unit
) {
    var penaltyTimer by remember { mutableIntStateOf(10 * 60) }
    var isTimerRunning by remember { mutableStateOf(true) }

    LaunchedEffect(isTimerRunning, penaltyTimer) {
        if (isTimerRunning && penaltyTimer > 0) {
            delay(1000L)
            penaltyTimer -= 1
        }
    }

    val pMins = penaltyTimer / 60
    val pSecs = penaltyTimer % 60
    val pTimeStr = String.format("%02d:%02d", pMins, pSecs)

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(2.dp, SystemCrimson, RoundedCornerShape(20.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemCrimsonGlow),
        shape = RoundedCornerShape(20.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(24.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Icon(
                imageVector = Icons.Default.Warning,
                contentDescription = null,
                tint = SystemCrimson,
                modifier = Modifier.size(54.dp)
            )

            Spacer(modifier = Modifier.height(12.dp))

            Text(
                text = "PENALTY MISSION ACTIVATED",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.Black,
                color = SystemCrimson,
                letterSpacing = 1.sp
            )

            Text(
                text = "Reason: $reason",
                style = MaterialTheme.typography.bodyMedium,
                color = TextPrimary
            )

            Spacer(modifier = Modifier.height(20.dp))

            Text(
                text = pTimeStr,
                style = MaterialTheme.typography.headlineLarge,
                fontWeight = FontWeight.Black,
                color = SystemCrimson,
                fontSize = 48.sp
            )

            Text(
                text = "MANDATORY DETOX / BREATHING SURVIVAL TIMER",
                style = MaterialTheme.typography.labelSmall,
                color = TextSecondary
            )

            Spacer(modifier = Modifier.height(24.dp))

            Button(
                onClick = onClearPenalty,
                colors = ButtonDefaults.buttonColors(containerColor = SystemCrimson),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp)
            ) {
                Text(
                    text = if (penaltyTimer == 0) "CLAIM FREEDOM & RESTORE HEARTS" else "CLEAR PENALTY MISSION NOW",
                    color = Color.White,
                    fontWeight = FontWeight.Black
                )
            }
        }
    }
}
