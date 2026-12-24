package com.example.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import android.view.WindowManager
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.ui.platform.LocalFocusManager
import androidx.compose.ui.platform.LocalSoftwareKeyboardController
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import com.example.data.PlayerStatsEntity
import com.example.data.QuestEntity
import com.example.ui.DailyClockState
import com.example.ui.theme.*
import java.util.Calendar

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun RemindersScreen(
    quests: List<QuestEntity>,
    stats: PlayerStatsEntity?,
    dailyClock: DailyClockState = DailyClockState(),
    onAddPresetQuest: (
        title: String,
        category: String,
        rank: String,
        cue: String,
        action: String,
        fullGoal: String,
        statType: String,
        scheduledTime: String,
        scheduledDate: String,
        repeatDays: String
    ) -> Unit,
    onDeleteQuest: (QuestEntity) -> Unit = {},
    onToggleQuest: (QuestEntity) -> Unit = {},
    onUpdateQuest: (QuestEntity) -> Unit = {}
) {
    val nowCal = remember { Calendar.getInstance() }
    var selectedYear by remember { mutableIntStateOf(nowCal.get(Calendar.YEAR)) }
    var selectedMonthIndex by remember { mutableIntStateOf(nowCal.get(Calendar.MONTH)) }
    var selectedDayNum by remember { mutableStateOf<Int?>(null) }
    var showPresetDialog by remember { mutableStateOf(false) }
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

    val monthNames = listOf("JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER")
    val currentMonthName = monthNames[selectedMonthIndex]

    val cal = Calendar.getInstance().apply {
        set(Calendar.YEAR, selectedYear)
        set(Calendar.MONTH, selectedMonthIndex)
        set(Calendar.DAY_OF_MONTH, 1)
    }
    val daysInMonth = cal.getActualMaximum(Calendar.DAY_OF_MONTH)

    // Ensure selectedDayNum stays valid when switching months
    val safeSelectedDay = selectedDayNum?.coerceIn(1, daysInMonth)

    val daysOfWeekMap = mapOf(
        Calendar.MONDAY to "MON",
        Calendar.TUESDAY to "TUE",
        Calendar.WEDNESDAY to "WED",
        Calendar.THURSDAY to "THU",
        Calendar.FRIDAY to "FRI",
        Calendar.SATURDAY to "SAT",
        Calendar.SUNDAY to "SUN"
    )

    val selectedCal = remember(selectedYear, selectedMonthIndex, safeSelectedDay) {
        if (safeSelectedDay == null) {
            null
        } else {
            Calendar.getInstance().apply {
                set(Calendar.YEAR, selectedYear)
                set(Calendar.MONTH, selectedMonthIndex)
                set(Calendar.DAY_OF_MONTH, safeSelectedDay)
            }
        }
    }
    val selectedDayOfWeek = selectedCal?.let { daysOfWeekMap[it.get(Calendar.DAY_OF_WEEK)] } ?: "MON"

    val monthFormatted = (selectedMonthIndex + 1).toString().padStart(2, '0')
    val selectedDateString = if (safeSelectedDay != null) {
        val dayFormatted = safeSelectedDay.toString().padStart(2, '0')
        "$selectedYear-$monthFormatted-$dayFormatted"
    } else {
        dailyClock.todayDate
    }

    // Target values for the PresetQuestDialog (uses tapped date, or today if opened before tapping a day)
    val todayCalParts = remember(dailyClock.todayDate) {
        val parts = dailyClock.todayDate.split("-")
        Triple(
            parts.getOrNull(0)?.toIntOrNull() ?: selectedYear,
            ((parts.getOrNull(1)?.toIntOrNull() ?: (selectedMonthIndex + 1)) - 1).coerceIn(0, 11),
            parts.getOrNull(2)?.toIntOrNull() ?: 1
        )
    }
    val dialogDateString = if (safeSelectedDay != null) selectedDateString else dailyClock.todayDate
    val dialogDayNum = safeSelectedDay ?: todayCalParts.third
    val dialogMonthName = if (safeSelectedDay != null) currentMonthName else monthNames[todayCalParts.second]

    // Calculate actual completed and missed days based strictly on recorded data
    val joinedTime = stats?.joinedTimestamp ?: System.currentTimeMillis()
    val joinedCal = Calendar.getInstance().apply {
        timeInMillis = joinedTime
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
    }
    val startOfJoinedDayMillis = joinedCal.timeInMillis

    val todayStartCal = Calendar.getInstance().apply {
        set(Calendar.HOUR_OF_DAY, 0)
        set(Calendar.MINUTE, 0)
        set(Calendar.SECOND, 0)
        set(Calendar.MILLISECOND, 0)
    }
    val startOfTodayMillis = todayStartCal.timeInMillis

    val completedDays = remember(selectedYear, selectedMonthIndex, quests, stats, dailyClock.todayDate) {
        mutableSetOf<Int>().apply {
            for (day in 1..daysInMonth) {
                val cellStartCal = Calendar.getInstance().apply {
                    set(selectedYear, selectedMonthIndex, day, 0, 0, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val cellEndCal = Calendar.getInstance().apply {
                    set(selectedYear, selectedMonthIndex, day, 23, 59, 59)
                    set(Calendar.MILLISECOND, 999)
                }
                val cellStart = cellStartCal.timeInMillis
                val cellEnd = cellEndCal.timeInMillis

                // Days before joined day or strictly future days are not colored green
                if (cellEnd < startOfJoinedDayMillis || cellStart > (startOfTodayMillis + 86400000L - 1)) {
                    continue
                }

                val dateStr = "$selectedYear-${(selectedMonthIndex + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}"
                val hasCompletedData = quests.any { q ->
                    (q.scheduledDate == dateStr && q.isCompleted) ||
                    (q.lastCompletedTimestamp in cellStart..cellEnd)
                }
                if (hasCompletedData) add(day)
            }
        }
    }

    val missedDays = remember(selectedYear, selectedMonthIndex, quests, stats, dailyClock.todayDate, dailyClock.isPastDailyCutoff) {
        mutableSetOf<Int>().apply {
            for (day in 1..daysInMonth) {
                val cellStartCal = Calendar.getInstance().apply {
                    set(selectedYear, selectedMonthIndex, day, 0, 0, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val cellEndCal = Calendar.getInstance().apply {
                    set(selectedYear, selectedMonthIndex, day, 23, 59, 59)
                    set(Calendar.MILLISECOND, 999)
                }
                val cellStart = cellStartCal.timeInMillis
                val cellEnd = cellEndCal.timeInMillis
                val dateStr = "$selectedYear-${(selectedMonthIndex + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}"
                val isTodayAfterCutoff = (dateStr == dailyClock.todayDate) && dailyClock.isPastDailyCutoff

                // Days before joined day or future days (or today before 11:59 PM) are not marked missed
                if (cellEnd < startOfJoinedDayMillis || (cellStart >= startOfTodayMillis && !isTodayAfterCutoff)) {
                    continue
                }

                val hasCompletedData = quests.any { q ->
                    (q.scheduledDate == dateStr && q.isCompleted) ||
                    (q.lastCompletedTimestamp in cellStart..cellEnd)
                }
                if (!hasCompletedData) {
                    val hasScheduledUncompleted = quests.any { q ->
                        q.scheduledDate == dateStr && !q.isCompleted
                    }
                    if (hasScheduledUncompleted) add(day)
                }
            }
        }
    }

    val presetDays = remember(selectedYear, selectedMonthIndex, quests, completedDays, missedDays, startOfTodayMillis) {
        mutableSetOf<Int>().apply {
            for (day in 1..daysInMonth) {
                if (day in completedDays || day in missedDays) continue

                val cellStartCal = Calendar.getInstance().apply {
                    set(selectedYear, selectedMonthIndex, day, 0, 0, 0)
                    set(Calendar.MILLISECOND, 0)
                }
                val cellStart = cellStartCal.timeInMillis
                val dayOfWeekStr = daysOfWeekMap[cellStartCal.get(Calendar.DAY_OF_WEEK)] ?: "MON"
                val dateStr = "$selectedYear-${(selectedMonthIndex + 1).toString().padStart(2, '0')}-${day.toString().padStart(2, '0')}"

                val hasPresetScheduled = quests.any { q ->
                    if (q.isCompleted) {
                        false
                    } else if (q.scheduledDate.isNotBlank()) {
                        q.scheduledDate == dateStr
                    } else if (q.repeatDays.isNotBlank()) {
                        cellStart >= startOfTodayMillis && (
                            q.repeatDays.contains(dayOfWeekStr) ||
                            q.repeatDays.contains("ALL") ||
                            q.repeatDays.contains("REST_OF_WEEK")
                        )
                    } else {
                        false
                    }
                }
                if (hasPresetScheduled) add(day)
            }
        }
    }

    // Filter ONLY preset quests scheduled for the explicitly tapped date or matching weekday (never undated quests)
    val questsForSelectedDay = remember(quests, safeSelectedDay, selectedDateString, selectedDayOfWeek) {
        if (safeSelectedDay == null) {
            emptyList()
        } else {
            quests.filter { q ->
                if (q.scheduledDate.isNotBlank()) {
                    q.scheduledDate == selectedDateString
                } else if (q.repeatDays.isNotBlank()) {
                    q.repeatDays.contains(selectedDayOfWeek) ||
                    q.repeatDays.contains("ALL") ||
                    q.repeatDays.contains("REST_OF_WEEK")
                } else {
                    false
                }
            }
        }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 90.dp)
    ) {
        // Top Header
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
                    Box(
                        modifier = Modifier
                            .size(38.dp)
                            .background(SystemCyanGlow, CircleShape)
                            .border(1.dp, SystemCyan, CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.Event,
                            contentDescription = null,
                            tint = SystemCyan,
                            modifier = Modifier.size(20.dp)
                        )
                    }
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = "QUEST REMINDERS",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Black,
                            color = SystemCyan,
                            letterSpacing = 0.5.sp,
                            maxLines = 1,
                            softWrap = false
                        )
                        Text(
                            text = "Calendar Schedule & Repeating Tasks",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextMuted,
                            fontSize = 11.sp,
                            maxLines = 1,
                            softWrap = false
                        )
                    }
                }

                Spacer(modifier = Modifier.width(8.dp))

                Button(
                    onClick = { showPresetDialog = true },
                    colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                    shape = RoundedCornerShape(10.dp),
                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, tint = TextOnAccent, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "PRESET QUEST",
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = TextOnAccent,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }

        // Calendar Month Card with Month Navigation
        item {
            CalendarMonthCard(
                monthName = currentMonthName,
                year = selectedYear,
                daysInMonth = daysInMonth,
                firstDayOfWeek = cal.get(Calendar.DAY_OF_WEEK),
                completedDays = completedDays,
                missedDays = missedDays,
                presetDays = presetDays,
                selectedDay = safeSelectedDay,
                onSelectDay = { tappedDay ->
                    selectedDayNum = if (selectedDayNum == tappedDay) null else tappedDay
                },
                onPrevMonth = {
                    selectedDayNum = null
                    if (selectedMonthIndex == 0) {
                        selectedMonthIndex = 11
                        selectedYear -= 1
                    } else {
                        selectedMonthIndex -= 1
                    }
                },
                onNextMonth = {
                    selectedDayNum = null
                    if (selectedMonthIndex == 11) {
                        selectedMonthIndex = 0
                        selectedYear += 1
                    } else {
                        selectedMonthIndex += 1
                    }
                }
            )
        }

        // Show nothing scheduled below the calendar until the user explicitly taps a date
        if (safeSelectedDay == null) {
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemBorder, RoundedCornerShape(16.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface)
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 18.dp, vertical = 20.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.Center
                    ) {
                        Icon(
                            imageVector = Icons.Default.TouchApp,
                            contentDescription = "Select a date",
                            tint = SystemCyan,
                            modifier = Modifier.size(20.dp)
                        )
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "Tap a date on the calendar to view or schedule preset quests.",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextSecondary,
                            fontSize = 12.sp
                        )
                    }
                }
            }
        } else {
            // Selected Day Header & Add Preset Button
            item {
                AnimatedVisibility(
                    visible = true,
                    enter = fadeIn() + expandVertically(),
                    exit = fadeOut() + shrinkVertically()
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Column(modifier = Modifier.weight(1f, fill = false)) {
                            Text(
                                text = "SCHEDULED: $currentMonthName $safeSelectedDay, $selectedYear ($selectedDayOfWeek)",
                                style = MaterialTheme.typography.titleSmall,
                                fontWeight = FontWeight.Bold,
                                color = SystemCyan,
                                maxLines = 1,
                                softWrap = false
                            )
                            Text(
                                text = "${questsForSelectedDay.size} quest(s) set for this day",
                                style = MaterialTheme.typography.bodySmall,
                                color = TextSecondary,
                                fontSize = 11.sp,
                                maxLines = 1,
                                softWrap = false
                            )
                        }

                        Spacer(modifier = Modifier.width(8.dp))

                        OutlinedButton(
                            onClick = { showPresetDialog = true },
                            shape = RoundedCornerShape(8.dp),
                            border = BorderStroke(1.dp, SystemCyan),
                            contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                        ) {
                            Icon(Icons.Default.Schedule, null, tint = SystemCyan, modifier = Modifier.size(14.dp))
                            Spacer(modifier = Modifier.width(4.dp))
                            Text(
                                text = "+ ADD PRESET",
                                fontSize = 11.sp,
                                color = SystemCyan,
                                fontWeight = FontWeight.Bold,
                                maxLines = 1,
                                softWrap = false
                            )
                        }
                    }
                }
            }

            // List of Preset Quests for Selected Day
            if (questsForSelectedDay.isEmpty()) {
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
                                .padding(24.dp),
                            horizontalAlignment = Alignment.CenterHorizontally
                        ) {
                            Icon(Icons.Default.EventNote, null, tint = TextMuted, modifier = Modifier.size(36.dp))
                            Spacer(modifier = Modifier.height(8.dp))
                            Text("No Preset Quests for $currentMonthName $safeSelectedDay, $selectedYear", fontWeight = FontWeight.Bold, color = TextPrimary)
                            Spacer(modifier = Modifier.height(4.dp))
                            Text(
                                "Tap '+ ADD PRESET' above to schedule a quest or recurring reminder for this date.",
                                fontSize = 11.sp,
                                color = TextSecondary,
                                modifier = Modifier.padding(horizontal = 16.dp)
                            )
                        }
                    }
                }
            } else {
                items(questsForSelectedDay, key = { it.id }) { quest ->
                    PresetQuestCard(
                        quest = quest,
                        onToggle = { onToggleQuest(quest) },
                        onEdit = { editingQuest = quest },
                        onDelete = { onDeleteQuest(quest) }
                    )
                }
            }
        }
    }

    // Preset Quest Dialog
    if (showPresetDialog) {
        PresetQuestDialog(
            presetDateString = dialogDateString,
            presetDayNum = dialogDayNum,
            presetMonthName = dialogMonthName,
            onDismiss = { showPresetDialog = false },
            onConfirm = { title, cat, rank, cue, action, full, stat, time, date, repeats ->
                onAddPresetQuest(title, cat, rank, cue, action, full, stat, time, date, repeats)
            }
        )
    }
}

@Composable
fun CalendarMonthCard(
    monthName: String,
    year: Int,
    daysInMonth: Int,
    firstDayOfWeek: Int, // Calendar.SUNDAY = 1, MONDAY = 2...
    completedDays: Set<Int>,
    missedDays: Set<Int>,
    presetDays: Set<Int> = emptySet(),
    selectedDay: Int?,
    onSelectDay: (Int) -> Unit,
    onPrevMonth: () -> Unit,
    onNextMonth: () -> Unit
) {
    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, SystemBorder, RoundedCornerShape(16.dp)),
        colors = CardDefaults.cardColors(containerColor = SystemSurface),
        shape = RoundedCornerShape(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp)
        ) {
            // Month Navigation
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onPrevMonth) {
                    Icon(Icons.Default.ChevronLeft, contentDescription = "Prev Month", tint = SystemCyan)
                }
                Text(
                    text = "$monthName $year",
                    style = MaterialTheme.typography.titleSmall,
                    fontWeight = FontWeight.Black,
                    color = TextPrimary,
                    letterSpacing = 1.sp
                )
                IconButton(onClick = onNextMonth) {
                    Icon(Icons.Default.ChevronRight, contentDescription = "Next Month", tint = SystemCyan)
                }
            }

            // Legend: Green = Done, Red = Missed, White = Preset
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(modifier = Modifier.size(8.dp).background(SystemAgi, CircleShape))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Done", fontSize = 10.sp, color = SystemAgi, fontWeight = FontWeight.Bold)
                }
                Spacer(modifier = Modifier.width(14.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(modifier = Modifier.size(8.dp).background(SystemCrimson, CircleShape))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Missed", fontSize = 10.sp, color = SystemCrimson, fontWeight = FontWeight.Bold)
                }
                Spacer(modifier = Modifier.width(14.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(modifier = Modifier.size(8.dp).background(SystemPresetWhite, CircleShape))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text("Preset", fontSize = 10.sp, color = SystemPresetWhite, fontWeight = FontWeight.Bold)
                }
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

            // Days Grid
            // Convert Calendar firstDayOfWeek (1=Sun, 2=Mon...) to Mon-based offset (0=Mon...6=Sun)
            val startOffset = (firstDayOfWeek + 5) % 7

            val totalCells = startOffset + daysInMonth
            val totalWeeks = (totalCells + 6) / 7

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                for (week in 0 until totalWeeks) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        for (dayOfWeek in 0..6) {
                            val cellIndex = week * 7 + dayOfWeek
                            val dayNum = cellIndex - startOffset + 1

                            if (cellIndex >= startOffset && dayNum <= daysInMonth) {
                                val isCompleted = dayNum in completedDays
                                val isMissed = dayNum in missedDays
                                val isPreset = dayNum in presetDays
                                val isSelected = selectedDay != null && dayNum == selectedDay

                                val bg = when {
                                    isCompleted -> SystemAgiGlow
                                    isMissed -> SystemCrimsonGlow
                                    isPreset -> SystemPresetWhiteGlow
                                    isSelected -> SystemCyanGlow
                                    else -> SystemSurfaceVariant
                                }

                                val borderClr = when {
                                    isSelected -> SystemCyan
                                    isCompleted -> SystemAgi
                                    isMissed -> SystemCrimson
                                    isPreset -> SystemPresetWhite
                                    else -> SystemBorder
                                }

                                val borderWidth = if (isSelected) 2.dp else 1.dp

                                val txtClr = when {
                                    isCompleted -> SystemAgi
                                    isMissed -> SystemCrimson
                                    isPreset -> SystemPresetWhite
                                    isSelected -> SystemCyan
                                    else -> TextSecondary
                                }

                                Box(
                                    modifier = Modifier
                                        .weight(1f)
                                        .heightIn(min = 44.dp)
                                        .background(bg, RoundedCornerShape(8.dp))
                                        .border(borderWidth, borderClr, RoundedCornerShape(8.dp))
                                        .clickable { onSelectDay(dayNum) },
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
                                        } else if (isPreset) {
                                            Text("•", fontSize = 10.sp, lineHeight = 8.sp, color = SystemPresetWhite, fontWeight = FontWeight.Black)
                                        }
                                    }
                                }
                            } else {
                                Spacer(modifier = Modifier.weight(1f).heightIn(min = 44.dp))
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun PresetQuestCard(
    quest: QuestEntity,
    onToggle: () -> Unit,
    onEdit: () -> Unit = {},
    onDelete: () -> Unit
) {
    val isDone = quest.isCompleted

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                1.dp,
                if (isDone) SystemAgi else SystemBorder,
                RoundedCornerShape(14.dp)
            ),
        colors = CardDefaults.cardColors(
            containerColor = if (isDone) SystemAgiGlow else SystemSurface
        ),
        shape = RoundedCornerShape(14.dp)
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
                    Box(
                        modifier = Modifier
                            .background(SystemCyanGlow, RoundedCornerShape(6.dp))
                            .border(1.dp, SystemCyan, RoundedCornerShape(6.dp))
                            .padding(horizontal = 8.dp, vertical = 2.dp)
                    ) {
                        Text(quest.rank, fontSize = 10.sp, fontWeight = FontWeight.Black, color = SystemCyan)
                    }

                    Spacer(modifier = Modifier.width(8.dp))

                    if (quest.repeatDays.isNotBlank()) {
                        val repeatLabel = if (quest.repeatDays.contains("ALL") || quest.repeatDays.contains("REST_OF_WEEK") || quest.repeatDays.split(",").size == 7) {
                            "🔁 REPEATS FOR REST OF WEEK"
                        } else {
                            "🔁 REPEATS: ${quest.repeatDays}"
                        }
                        Text(
                            text = repeatLabel,
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )
                    } else if (quest.scheduledDate.isNotBlank()) {
                        Text(
                            text = "📅 ${quest.scheduledDate}",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = SystemCyan
                        )
                    }
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.Schedule, null, tint = SystemCyan, modifier = Modifier.size(12.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(quest.scheduledTime, fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemCyan)
                }
            }

            Spacer(modifier = Modifier.height(6.dp))

            Text(
                text = quest.title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = TextPrimary
            )

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = "• ${quest.cue}\n• ${quest.action}",
                style = MaterialTheme.typography.bodySmall,
                color = TextSecondary,
                fontSize = 11.sp
            )

            Spacer(modifier = Modifier.height(10.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = "+${quest.xpReward} XP | +${quest.goldReward} Gold",
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold,
                    color = SystemGold
                )

                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedButton(
                        onClick = onToggle,
                        colors = ButtonDefaults.outlinedButtonColors(
                            contentColor = if (isDone) SystemAgi else SystemCyan
                        ),
                        border = BorderStroke(1.dp, if (isDone) SystemAgi else SystemCyan),
                        shape = RoundedCornerShape(8.dp),
                        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Icon(
                            imageVector = if (isDone) Icons.Default.CheckCircle else Icons.Outlined.CheckCircleOutline,
                            contentDescription = null,
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = if (isDone) "CLEARED (TAP UNDO)" else "CLEAR QUEST",
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold
                        )
                    }

                    IconButton(onClick = onEdit, modifier = Modifier.size(30.dp)) {
                        Icon(Icons.Default.Edit, contentDescription = "Edit", tint = SystemCyan, modifier = Modifier.size(16.dp))
                    }

                    IconButton(onClick = onDelete, modifier = Modifier.size(30.dp)) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete", tint = SystemCrimson, modifier = Modifier.size(16.dp))
                    }
                }
            }
        }
    }
}

@Composable
fun PresetQuestDialog(
    presetDateString: String,
    presetDayNum: Int,
    presetMonthName: String = "JULY",
    onDismiss: () -> Unit,
    onConfirm: (
        title: String,
        category: String,
        rank: String,
        cue: String,
        action: String,
        fullGoal: String,
        statType: String,
        scheduledTime: String,
        scheduledDate: String,
        repeatDays: String
    ) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var cue by remember { mutableStateOf("") }
    var action by remember { mutableStateOf("") }
    var scheduledTime by remember { mutableStateOf("09:00") }
    var statType by remember { mutableStateOf("INT") }
    var rank by remember { mutableStateOf("E-Rank") }

    // Repeat Days Selection
    val allDaysList = listOf("MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN")
    var selectedDays by remember { mutableStateOf(setOf<String>()) }

    val isAllDaysSelected = selectedDays.size == 7

    val focusManager = LocalFocusManager.current
    val keyboardController = LocalSoftwareKeyboardController.current
    val hideKeyboardOnly: () -> Unit = {
        focusManager.clearFocus()
        keyboardController?.hide()
    }

    Dialog(
        onDismissRequest = onDismiss,
        properties = DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
            dismissOnClickOutside = false
        )
    ) {
        val dialogWindow = (LocalView.current.parent as? DialogWindowProvider)?.window
        SideEffect {
            @Suppress("DEPRECATION")
            dialogWindow?.setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_ADJUST_RESIZE)
        }

        Box(
            modifier = Modifier
                .fillMaxSize()
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = hideKeyboardOnly
                )
                .systemBarsPadding()
                .imePadding()
                .padding(16.dp),
            contentAlignment = Alignment.Center
        ) {
        Card(
            modifier = Modifier
                .fillMaxWidth()
                .widthIn(max = 560.dp)
                .border(1.dp, SystemCyan, RoundedCornerShape(20.dp))
                .clickable(
                    interactionSource = remember { MutableInteractionSource() },
                    indication = null,
                    onClick = hideKeyboardOnly
                ),
            colors = CardDefaults.cardColors(containerColor = SystemSurface),
            shape = RoundedCornerShape(20.dp)
        ) {
            Column(modifier = Modifier.fillMaxWidth()) {
                // Header
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(start = 18.dp, end = 8.dp, top = 12.dp, bottom = 8.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "PRESET QUEST / REMINDER",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Black,
                        color = SystemCyan
                    )
                    IconButton(onClick = {
                        hideKeyboardOnly()
                        onDismiss()
                    }) {
                        Icon(Icons.Default.Close, contentDescription = "Close", tint = TextSecondary)
                    }
                }

                HorizontalDivider(color = SystemBorder)

                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .weight(1f, fill = false)
                        .verticalScroll(rememberScrollState())
                        .padding(horizontal = 18.dp, vertical = 12.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp)
                ) {

                Text(
                    text = "Preset for $presetMonthName $presetDayNum ($presetDateString) or select repeating days below.",
                    fontSize = 11.sp,
                    color = TextSecondary
                )

                // Title
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    label = { Text("Quest Title") },
                    placeholder = { Text("e.g. Tuesday Code Review & Study") },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true
                )

                // Cue
                OutlinedTextField(
                    value = cue,
                    onValueChange = { cue = it },
                    label = { Text("If [Cue / Trigger]") },
                    placeholder = { Text("When my alarm goes off at 09:00 AM") },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true
                )

                // Action
                OutlinedTextField(
                    value = action,
                    onValueChange = { action = it },
                    label = { Text("Then I will [2-Min Action]") },
                    placeholder = { Text("Open study material & review 1 topic") },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true
                )

                // Repeat Days Selection Header & Quick Buttons
                Column {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = "REPEAT DAYS",
                            style = MaterialTheme.typography.labelSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        TextButton(
                            onClick = {
                                if (isAllDaysSelected) {
                                    selectedDays = emptySet()
                                } else {
                                    selectedDays = allDaysList.toSet()
                                }
                            }
                        ) {
                            Text(
                                text = if (isAllDaysSelected) "DESELECT ALL" else "SELECT ALL WEEK",
                                fontSize = 10.sp,
                                fontWeight = FontWeight.Black,
                                color = SystemCyan
                            )
                        }
                    }

                    // Repeat Days Chips
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        allDaysList.forEach { day ->
                            val isSelected = day in selectedDays
                            FilterChip(
                                selected = isSelected,
                                onClick = {
                                    selectedDays = if (isSelected) selectedDays - day else selectedDays + day
                                },
                                label = { Text(day, fontSize = 9.sp, fontWeight = FontWeight.Bold) },
                                colors = FilterChipDefaults.filterChipColors(
                                    selectedContainerColor = SystemCyan,
                                    selectedLabelColor = TextOnAccent
                                ),
                                modifier = Modifier.weight(1f)
                            )
                        }
                    }

                    // Summary Badge for Repeat Mode
                    Spacer(modifier = Modifier.height(4.dp))
                    Surface(
                        color = SystemSurfaceVariant,
                        shape = RoundedCornerShape(8.dp),
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Text(
                            text = when {
                                isAllDaysSelected -> "🔁 REPEATING FOR THE REST OF THE WEEK (Mon - Sun)"
                                selectedDays.isNotEmpty() -> "🔁 REPEATS EVERY: ${selectedDays.joinToString(", ")}"
                                else -> "📅 ONE-TIME PRESET FOR $presetDateString ONLY"
                            },
                            fontSize = 10.sp,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold,
                            modifier = Modifier.padding(8.dp)
                        )
                    }
                }

                // Scheduled Time
                OutlinedTextField(
                    value = scheduledTime,
                    onValueChange = { scheduledTime = it },
                    label = { Text("Scheduled Time (HH:MM)") },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true
                )
            }

            HorizontalDivider(color = SystemBorder)

            // Save Button
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 18.dp, vertical = 12.dp)
            ) {
                Button(
                    onClick = {
                        if (title.isNotBlank() && cue.isNotBlank() && action.isNotBlank()) {
                            hideKeyboardOnly()
                            val repeatStr = if (isAllDaysSelected) "REST_OF_WEEK" else selectedDays.joinToString(",")
                            onConfirm(
                                title,
                                "Scheduled Preset",
                                rank,
                                cue,
                                action,
                                title,
                                statType,
                                scheduledTime,
                                if (selectedDays.isEmpty()) presetDateString else "",
                                repeatStr
                            )
                            onDismiss()
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .heightIn(min = 48.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                    shape = RoundedCornerShape(12.dp)
                ) {
                    Text("SAVE PRESET REMINDER", fontWeight = FontWeight.Black, color = TextOnAccent)
                }
            }
            }
        }
        }
    }
}
