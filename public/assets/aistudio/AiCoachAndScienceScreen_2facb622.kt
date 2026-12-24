package com.example.ui.screens

import androidx.compose.animation.AnimatedVisibility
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
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.NotificationLogEntity
import com.example.ui.AiMessage
import com.example.ui.theme.*

@Composable
fun AiCoachAndScienceScreen(
    chatHistory: List<AiMessage>,
    isAiLoading: Boolean,
    notificationLogs: List<NotificationLogEntity>,
    onSendMessage: (String) -> Unit,
    onSimulateNotification: (channel: String, framingType: String) -> Unit,
    onClearLogs: () -> Unit,
    onAcceptQuest: (title: String, time: String, stat: String, xp: Int, gold: Int) -> Unit = { _, _, _, _, _ -> },
    onAcceptFocus: (title: String, mins: Int) -> Unit = { _, _ -> }
) {
    var subTab by remember { mutableIntStateOf(0) } // 0: AI Coach, 1: Behavioral Science, 2: Scheduled Notifications

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp)
    ) {
        Spacer(modifier = Modifier.height(16.dp))

        // Sub Tab Selector
        TabRow(
            selectedTabIndex = subTab,
            containerColor = SystemSurface,
            contentColor = SystemCyan,
            divider = {}
        ) {
            Tab(
                selected = subTab == 0,
                onClick = { subTab = 0 },
                text = { Text("AI COACH", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
            )
            Tab(
                selected = subTab == 1,
                onClick = { subTab = 1 },
                text = { Text("SCIENCE HUB", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
            )
            Tab(
                selected = subTab == 2,
                onClick = { subTab = 2 },
                text = { Text("NOTIFICATIONS", fontWeight = FontWeight.Bold, fontSize = 12.sp) }
            )
        }

        Spacer(modifier = Modifier.height(16.dp))

        when (subTab) {
            0 -> AiCoachChatView(
                chatHistory = chatHistory,
                isAiLoading = isAiLoading,
                onSendMessage = onSendMessage,
                onAcceptQuest = onAcceptQuest,
                onAcceptFocus = onAcceptFocus
            )
            1 -> BehavioralScienceHubView()
            2 -> ScheduledNotificationSimulatorView(
                logs = notificationLogs,
                onSimulate = onSimulateNotification,
                onClearLogs = onClearLogs
            )
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AiCoachChatView(
    chatHistory: List<AiMessage>,
    isAiLoading: Boolean,
    onSendMessage: (String) -> Unit,
    onAcceptQuest: (title: String, time: String, stat: String, xp: Int, gold: Int) -> Unit,
    onAcceptFocus: (title: String, mins: Int) -> Unit
) {
    var inputText by remember { mutableStateOf("") }

    val quickPrompts = listOf(
        "⚡ Suggest a Quest for me at 09:00 AM",
        "⏱️ Recommend a 15-Min Focus Session",
        "Break my task into a 2-minute micro action",
        "I'm procrastinating right now! Get me unstuck!"
    )

    Column(modifier = Modifier.fillMaxSize()) {
        Surface(
            color = SystemSurfaceVariant,
            shape = RoundedCornerShape(8.dp),
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 8.dp)
        ) {
            Row(
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Default.Info,
                    contentDescription = null,
                    tint = SystemGold,
                    modifier = Modifier.size(14.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "Note: The coach is AI and can make mistakes.",
                    style = MaterialTheme.typography.bodySmall,
                    color = TextSecondary,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Medium
                )
            }
        }

        LazyColumn(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth(),
            verticalArrangement = Arrangement.spacedBy(12.dp),
            contentPadding = PaddingValues(bottom = 12.dp)
        ) {
            items(chatHistory) { msg ->
                AiMessageBubble(
                    message = msg,
                    onAcceptQuest = onAcceptQuest,
                    onAcceptFocus = onAcceptFocus
                )
            }

            if (isAiLoading) {
                item {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        CircularProgressIndicator(modifier = Modifier.size(20.dp), color = SystemCyan)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text("【THE SYSTEM IS COMPUTING STRATEGY...】", style = MaterialTheme.typography.bodySmall, color = SystemCyan, fontWeight = FontWeight.Bold)
                    }
                }
            }
        }

        // Quick Prompt Chips
        LazyRow(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
            contentPadding = PaddingValues(vertical = 6.dp)
        ) {
            items(quickPrompts) { prompt ->
                Surface(
                    modifier = Modifier
                        .border(1.dp, SystemCyan.copy(alpha = 0.5f), RoundedCornerShape(16.dp))
                        .clickable(enabled = !isAiLoading) {
                            inputText = prompt
                            if (prompt.isNotBlank()) {
                                onSendMessage(prompt)
                                inputText = ""
                            }
                        },
                    color = SystemSurfaceVariant,
                    shape = RoundedCornerShape(16.dp)
                ) {
                    Text(
                        text = prompt,
                        fontSize = 11.sp,
                        color = SystemCyan,
                        fontWeight = FontWeight.SemiBold,
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp)
                    )
                }
            }
        }

        // Message Input Row
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(bottom = 80.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            OutlinedTextField(
                value = inputText,
                onValueChange = { inputText = it },
                placeholder = { Text("Ask System Coach how to get unstuck...") },
                modifier = Modifier.weight(1f),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SystemCyan,
                    unfocusedBorderColor = SystemBorder
                ),
                shape = RoundedCornerShape(12.dp),
                maxLines = 2
            )
            Spacer(modifier = Modifier.width(8.dp))
            IconButton(
                onClick = {
                    if (inputText.isNotBlank()) {
                        onSendMessage(inputText)
                        inputText = ""
                    }
                },
                modifier = Modifier
                    .size(50.dp)
                    .background(SystemCyan, RoundedCornerShape(12.dp))
            ) {
                Icon(Icons.Default.Send, contentDescription = "Send", tint = TextOnAccent)
            }
        }
    }
}

data class QuestProposalData(
    val title: String,
    val time: String,
    val stat: String,
    val xp: Int,
    val gold: Int
)

data class FocusProposalData(
    val title: String,
    val mins: Int
)

@Composable
fun AiMessageBubble(
    message: AiMessage,
    onAcceptQuest: (title: String, time: String, stat: String, xp: Int, gold: Int) -> Unit,
    onAcceptFocus: (title: String, mins: Int) -> Unit
) {
    val isSystem = message.sender == "System"

    // Parse raw text for embedded system proposal tags
    var questProposal: QuestProposalData? = null
    var focusProposal: FocusProposalData? = null
    var cleanText = message.content

    if (isSystem) {
        val questRegex = Regex("\\[SUGGEST_QUEST:\\s*([^|]+)\\|\\s*([^|]+)\\|\\s*([^|]+)\\|\\s*(\\d+)\\|\\s*(\\d+)\\]")
        val qMatch = questRegex.find(cleanText)
        if (qMatch != null) {
            val (title, time, stat, xpStr, goldStr) = qMatch.destructured
            questProposal = QuestProposalData(
                title = title.trim(),
                time = time.trim(),
                stat = stat.trim(),
                xp = xpStr.toIntOrNull() ?: 50,
                gold = goldStr.toIntOrNull() ?: 30
            )
            cleanText = cleanText.replace(qMatch.value, "").trim()
        }

        val focusRegex = Regex("\\[SUGGEST_FOCUS:\\s*([^|]+)\\|\\s*(\\d+)\\]")
        val fMatch = focusRegex.find(cleanText)
        if (fMatch != null) {
            val (title, minsStr) = fMatch.destructured
            focusProposal = FocusProposalData(
                title = title.trim(),
                mins = minsStr.toIntOrNull() ?: 15
            )
            cleanText = cleanText.replace(fMatch.value, "").trim()
        }
    }

    var isAccepted by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier.fillMaxWidth(),
        horizontalAlignment = if (isSystem) Alignment.Start else Alignment.End
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier = Modifier.padding(bottom = 2.dp)
        ) {
            Icon(
                imageVector = if (isSystem) Icons.Default.SmartToy else Icons.Default.Person,
                contentDescription = null,
                tint = if (isSystem) SystemCyan else SystemGold,
                modifier = Modifier.size(14.dp)
            )
            Spacer(modifier = Modifier.width(4.dp))
            Text(
                text = if (isSystem) "SYSTEM COACH" else "YOU",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = if (isSystem) SystemCyan else SystemGold,
                fontSize = 10.sp
            )
        }

        Box(
            modifier = Modifier
                .widthIn(max = 300.dp)
                .background(
                    if (isSystem) SystemSurface else SystemSurfaceVariant,
                    RoundedCornerShape(14.dp)
                )
                .border(
                    1.dp,
                    if (isSystem) SystemCyanGlow else SystemBorder,
                    RoundedCornerShape(14.dp)
                )
                .padding(12.dp)
        ) {
            Text(
                text = cleanText.ifBlank { "System Directive Assigned." },
                style = MaterialTheme.typography.bodyMedium,
                color = TextPrimary
            )
        }

        // Interactive Action Card for Quest Proposal
        if (questProposal != null) {
            Spacer(modifier = Modifier.height(6.dp))
            Card(
                modifier = Modifier
                    .widthIn(max = 300.dp)
                    .border(1.dp, SystemAgi, RoundedCornerShape(12.dp)),
                colors = CardDefaults.cardColors(containerColor = SystemAgiGlow)
            ) {
                Column(modifier = Modifier.padding(10.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.AddCircle, null, tint = SystemAgi, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "SYSTEM QUEST PROPOSAL",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Black,
                            color = SystemAgi
                        )
                    }

                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = questProposal.title,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    Text(
                        text = "Scheduled Time: ${questProposal.time} | Stat: +1 ${questProposal.stat} | +${questProposal.xp} XP",
                        fontSize = 10.sp,
                        color = TextSecondary
                    )

                    Spacer(modifier = Modifier.height(8.dp))
                    Button(
                        onClick = {
                            if (!isAccepted) {
                                isAccepted = true
                                onAcceptQuest(
                                    questProposal.title,
                                    questProposal.time,
                                    questProposal.stat,
                                    questProposal.xp,
                                    questProposal.gold
                                )
                            }
                        },
                        enabled = !isAccepted,
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(containerColor = SystemAgi),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = if (isAccepted) "✓ QUEST ACCEPTED & ADDED" else "+ ACCEPT & ADD TO TASKS",
                            color = TextOnAccent,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }

        // Interactive Action Card for Focus Proposal
        if (focusProposal != null) {
            Spacer(modifier = Modifier.height(6.dp))
            Card(
                modifier = Modifier
                    .widthIn(max = 300.dp)
                    .border(1.dp, SystemCyan, RoundedCornerShape(12.dp)),
                colors = CardDefaults.cardColors(containerColor = SystemCyanGlow)
            ) {
                Column(modifier = Modifier.padding(10.dp)) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.Bedtime, null, tint = SystemCyan, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "SYSTEM FOCUS SESSION PROPOSAL",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Black,
                            color = SystemCyan
                        )
                    }

                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        text = focusProposal.title,
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextPrimary
                    )
                    Text(
                        text = "Duration: ${focusProposal.mins} Minutes",
                        fontSize = 10.sp,
                        color = TextSecondary
                    )

                    Spacer(modifier = Modifier.height(8.dp))
                    Button(
                        onClick = {
                            if (!isAccepted) {
                                isAccepted = true
                                onAcceptFocus(
                                    focusProposal.title,
                                    focusProposal.mins
                                )
                            }
                        },
                        enabled = !isAccepted,
                        modifier = Modifier.fillMaxWidth(),
                        colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                        shape = RoundedCornerShape(8.dp)
                    ) {
                        Text(
                            text = if (isAccepted) "✓ SESSION ACTIVATED" else "⏱️ ACCEPT & START FOCUS",
                            color = TextOnAccent,
                            fontWeight = FontWeight.Bold,
                            fontSize = 11.sp
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun BehavioralScienceHubView() {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(bottom = 80.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            ScienceCard(
                title = "Piers Steel's Procrastination Equation",
                formula = "Motivation = (Expectancy × Value) / (1 + Impulsiveness × Delay)",
                description = "To beat procrastination: 1. Raise Expectancy (make micro step absurdly easy). 2. Raise Value (connect to real rewards). 3. Lower Delay. 4. Lower Impulsiveness (use Focus Hearts)."
            )
        }

        item {
            ScienceCard(
                title = "Gollwitzer's Implementation Intentions",
                formula = "If [Specific Cue], then I will [2-Minute Action]",
                description = "Meta-analysis of 94 studies shows specifying the exact time/place/cue doubles follow-through compared to generic goal setting."
            )
        }

        item {
            ScienceCard(
                title = "BJ Fogg's B=MAP Model",
                formula = "Behavior = Motivation × Ability × Prompt",
                description = "When motivation is low, increase Ability by shrinking the task into a 2-minute version. Never attempt a large goal on low motivation."
            )
        }

        item {
            ScienceCard(
                title = "Duhigg's Habit Loop & Atomic Habits",
                formula = "Cue ➔ Routine ➔ Reward ➔ Investment",
                description = "Atomic Habits 'Never Miss Twice' rule: One missed day is a slip, two missed days starts a new bad pattern. Use Streak Repair tokens to protect momentum."
            )
        }
    }
}

@Composable
fun ScienceCard(title: String, formula: String, description: String) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemBorder, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface)
    ) {
        Column(modifier = Modifier.padding(16.dp)) {
            Text(title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = SystemCyan)
            Spacer(modifier = Modifier.height(4.dp))
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(SystemSurfaceVariant, RoundedCornerShape(8.dp))
                    .padding(8.dp)
            ) {
                Text(formula, style = MaterialTheme.typography.labelSmall, color = SystemGold, fontWeight = FontWeight.Bold)
            }
            Spacer(modifier = Modifier.height(8.dp))
            Text(description, style = MaterialTheme.typography.bodySmall, color = TextSecondary)
        }
    }
}

@Composable
fun ScheduledNotificationSimulatorView(
    logs: List<NotificationLogEntity>,
    onSimulate: (channel: String, framingType: String) -> Unit,
    onClearLogs: () -> Unit
) {
    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(bottom = 80.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        item {
            Card(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.dp, SystemCyanGlow, RoundedCornerShape(16.dp)),
                colors = CardDefaults.cardColors(containerColor = SystemSurface)
            ) {
                Column(modifier = Modifier.padding(16.dp)) {
                    Text("AUTOMATED BEHAVIORAL NOTIFICATION ENGINE", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = SystemCyan)
                    Spacer(modifier = Modifier.height(4.dp))
                    Text(
                        "No manual Firebase entries needed! Notifications are dynamically generated in code using real user data & psychological triggers:",
                        style = MaterialTheme.typography.bodySmall,
                        color = TextSecondary
                    )

                    Spacer(modifier = Modifier.height(12.dp))

                    // Row 1: Specificity & Curiosity Gap
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { onSimulate("Push", "Specificity") },
                            colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("1. Task Specificity", color = TextOnAccent, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                        }

                        Button(
                            onClick = { onSimulate("Push", "Curiosity Gap") },
                            colors = ButtonDefaults.buttonColors(containerColor = SystemPurple),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("2. Curiosity Gap", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    // Row 2: Loss Aversion & Nir Eyal Hook
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Button(
                            onClick = { onSimulate("Push", "Loss Aversion") },
                            colors = ButtonDefaults.buttonColors(containerColor = SystemCrimson),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("3. Loss Aversion (23.5h)", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                        }

                        Button(
                            onClick = { onSimulate("Email", "Nir Eyal Hook") },
                            colors = ButtonDefaults.buttonColors(containerColor = SystemGold),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("4. Nir Eyal Hook", color = TextOnAccent, fontWeight = FontWeight.Bold, fontSize = 11.sp)
                        }
                    }

                    Spacer(modifier = Modifier.height(8.dp))

                    // Row 3: Micro Action & Identity Framing
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(
                            onClick = { onSimulate("Push", "Micro Action") },
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, SystemCyan),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Micro Action", color = SystemCyan, fontWeight = FontWeight.Bold, fontSize = 10.sp)
                        }

                        OutlinedButton(
                            onClick = { onSimulate("Email", "Identity") },
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, SystemPurple),
                            modifier = Modifier.weight(1f)
                        ) {
                            Text("Identity Framing", color = SystemPurple, fontWeight = FontWeight.Bold, fontSize = 10.sp)
                        }
                    }
                }
            }
        }

        item {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("NOTIFICATION DISPATCH LOGS", style = MaterialTheme.typography.titleSmall, color = TextPrimary, fontWeight = FontWeight.Bold)
                TextButton(onClick = onClearLogs) {
                    Text("CLEAR LOGS", color = TextMuted, fontSize = 11.sp)
                }
            }
        }

        if (logs.isEmpty()) {
            item {
                Text("No notifications fired yet. Tap a button above to test!", style = MaterialTheme.typography.bodySmall, color = TextMuted)
            }
        } else {
            items(logs) { log ->
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemBorder, RoundedCornerShape(12.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface)
                ) {
                    Column(modifier = Modifier.padding(12.dp)) {
                        Text(log.title, style = MaterialTheme.typography.labelLarge, fontWeight = FontWeight.Bold, color = SystemCyan)
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(log.message, style = MaterialTheme.typography.bodySmall, color = TextPrimary)
                    }
                }
            }
        }
    }
}
