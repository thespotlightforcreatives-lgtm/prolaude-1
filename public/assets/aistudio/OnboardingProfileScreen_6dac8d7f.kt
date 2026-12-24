package com.example.ui.screens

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
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.example.data.RewardEntity
import com.example.ui.theme.*

data class AvatarOption(
    val id: String,
    val title: String,
    val description: String,
    val iconVector: androidx.compose.ui.graphics.vector.ImageVector
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OnboardingProfileScreen(
    initialEmail: String = "",
    onCompleteSetup: (
        name: String,
        email: String,
        avatarId: String,
        whiteNoise: String,
        customRewards: List<RewardEntity>
    ) -> Unit
) {
    var hunterName by remember { mutableStateOf("") }
    var hunterEmail by remember { mutableStateOf(initialEmail) }
    var selectedAvatarId by remember { mutableStateOf("avatar_shadow_monarch") }
    var selectedWhiteNoise by remember { mutableStateOf("Binaural Deep Focus Waves (432Hz)") }

    // Custom Initial Reward Input
    var rewardTitleInput by remember { mutableStateOf("") }
    var rewardCostInput by remember { mutableStateOf("100") }
    val customRewardsList = remember { mutableStateListOf<RewardEntity>() }

    // Walkthrough Carousel Overlay State
    var showWalkthroughCarousel by remember { mutableStateOf(false) }
    var walkthroughPage by remember { mutableIntStateOf(0) }

    val avatarOptions = listOf(
        AvatarOption("avatar_shadow_monarch", "Shadow Monarch", "Supreme Commander of Shadows", Icons.Default.Shield),
        AvatarOption("avatar_necromancer", "Shadow Summoner", "Master of Shadow Extraction", Icons.Default.AutoAwesome),
        AvatarOption("avatar_mage", "High Arcane Mage", "Intelligence & Deep Focus", Icons.Default.Psychology),
        AvatarOption("avatar_assassin", "Swift Assassin", "Speed & Agility Specialist", Icons.Default.FlashOn),
        AvatarOption("avatar_knight", "Unyielding Knight", "Endurance & Vitality Tank", Icons.Default.FitnessCenter)
    )

    val whiteNoiseOptions = listOf(
        "Binaural Deep Focus Waves (432Hz)" to "🌊 Gamma Waves for Deep Productivity",
        "Cyberpunk Rainstorm & Thunder" to "🌧️ Calming Ambient Rain with Heavy Thunder",
        "Deep Space White Noise Drone" to "🌌 Low Frequency Cosmic Hums",
        "Soft Fireplace & Crackling Ember" to "🔥 Cozy Warm Fireplace Crackling",
        "Bamboo Forest Wind & Water" to "🍃 Peaceful Nature Ambience"
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(SystemBackground)
            .padding(16.dp)
    ) {
        LazyColumn(
            modifier = Modifier
                .fillMaxSize(),
            verticalArrangement = Arrangement.spacedBy(20.dp),
            contentPadding = PaddingValues(top = 24.dp, bottom = 40.dp)
        ) {
            // Header Banner
            item {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.dp, SystemCyan, RoundedCornerShape(20.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface),
                    shape = RoundedCornerShape(20.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Box(
                            modifier = Modifier
                                .size(50.dp)
                                .background(SystemCyanGlow, CircleShape)
                                .border(1.dp, SystemCyan, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(Icons.Default.Bolt, contentDescription = null, tint = SystemCyan, modifier = Modifier.size(30.dp))
                        }

                        Spacer(modifier = Modifier.height(12.dp))

                        Text(
                            text = "【 SYSTEM AWAKENING PROTOCOL 】",
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Black,
                            color = SystemCyan,
                            letterSpacing = 1.sp
                        )

                        Spacer(modifier = Modifier.height(6.dp))

                        Text(
                            text = "Welcome Hunter. You have been chosen by the Solo Leveling System. Set up your Hunter Profile, initial real-world rewards, and preferred focus noise before initializing.",
                            style = MaterialTheme.typography.bodySmall,
                            color = TextSecondary,
                            fontSize = 12.sp,
                            modifier = Modifier.padding(horizontal = 8.dp)
                        )
                    }
                }
            }

            // STEP 1: Hunter Identity
            item {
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
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "STEP 1: ENTER HUNTER IDENTITY",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        OutlinedTextField(
                            value = hunterName,
                            onValueChange = { hunterName = it },
                            label = { Text("Hunter Name") },
                            placeholder = { Text("e.g. Sung Jin-Woo or Your Name") },
                            leadingIcon = { Icon(Icons.Default.Person, contentDescription = null, tint = SystemCyan) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = SystemCyan,
                                unfocusedBorderColor = SystemBorder
                            )
                        )

                        OutlinedTextField(
                            value = hunterEmail,
                            onValueChange = { hunterEmail = it },
                            label = { Text("Hunter Email (for Automatic Calendar Invites & Sync)") },
                            placeholder = { Text("e.g. hunter@example.com") },
                            leadingIcon = { Icon(Icons.Default.Email, contentDescription = null, tint = SystemCyan) },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedBorderColor = SystemCyan,
                                unfocusedBorderColor = SystemBorder
                            )
                        )
                    }
                }
            }

            // STEP 2: Avatar & Class
            item {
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
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "STEP 2: CHOOSE HUNTER AVATAR CLASS",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        avatarOptions.forEach { opt ->
                            val isSelected = selectedAvatarId == opt.id
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { selectedAvatarId = opt.id },
                                shape = RoundedCornerShape(12.dp),
                                color = if (isSelected) SystemCyanGlow else SystemSurfaceVariant,
                                border = BorderStroke(1.dp, if (isSelected) SystemCyan else SystemBorder)
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Box(
                                        modifier = Modifier
                                            .size(36.dp)
                                            .background(if (isSelected) SystemCyan else SystemSurface, CircleShape),
                                        contentAlignment = Alignment.Center
                                    ) {
                                        Icon(
                                            imageVector = opt.iconVector,
                                            contentDescription = null,
                                            tint = if (isSelected) TextOnAccent else SystemCyan,
                                            modifier = Modifier.size(20.dp)
                                        )
                                    }

                                    Spacer(modifier = Modifier.width(12.dp))

                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(opt.title, fontWeight = FontWeight.Bold, fontSize = 13.sp, color = TextPrimary)
                                        Text(opt.description, fontSize = 11.sp, color = TextSecondary)
                                    }

                                    if (isSelected) {
                                        Icon(Icons.Default.CheckCircle, contentDescription = null, tint = SystemCyan)
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // STEP 3: Preferred White Noise
            item {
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
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "STEP 3: PREFERRED WHITE NOISE / FOCUS AMBIENCE",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        whiteNoiseOptions.forEach { (trackTitle, trackSub) ->
                            val isSelected = selectedWhiteNoise == trackTitle
                            Surface(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { selectedWhiteNoise = trackTitle },
                                shape = RoundedCornerShape(12.dp),
                                color = if (isSelected) SystemCyanGlow else SystemSurfaceVariant,
                                border = BorderStroke(1.dp, if (isSelected) SystemCyan else SystemBorder)
                            ) {
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .padding(12.dp),
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Icon(
                                        imageVector = if (isSelected) Icons.Default.VolumeUp else Icons.Default.VolumeMute,
                                        contentDescription = null,
                                        tint = if (isSelected) SystemCyan else TextMuted
                                    )

                                    Spacer(modifier = Modifier.width(12.dp))

                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(trackTitle, fontWeight = FontWeight.Bold, fontSize = 12.sp, color = TextPrimary)
                                        Text(trackSub, fontSize = 10.sp, color = TextSecondary)
                                    }

                                    RadioButton(
                                        selected = isSelected,
                                        onClick = { selectedWhiteNoise = trackTitle },
                                        colors = RadioButtonDefaults.colors(selectedColor = SystemCyan)
                                    )
                                }
                            }
                        }
                    }
                }
            }

            // STEP 4: Initial Custom Rewards
            item {
                val presetRewards = listOf(
                    RewardEntity(title = "🎮 1 Hour Gaming", category = "Entertainment", costGold = 350, minLevelRequired = 1, description = "1 hour uninterrupted gaming session", isUserCustom = true),
                    RewardEntity(title = "🧋 Boba / Coffee Treat", category = "Treats", costGold = 250, minLevelRequired = 1, description = "Enjoy a delicious drink reward", isUserCustom = true),
                    RewardEntity(title = "🎬 Movie / Show Episode", category = "Entertainment", costGold = 450, minLevelRequired = 1, description = "Watch 1 episode or movie guilt-free", isUserCustom = true),
                    RewardEntity(title = "🍕 Cheat Meal / Favorite Food", category = "Treats", costGold = 850, minLevelRequired = 1, description = "Reward your discipline with a favorite meal", isUserCustom = true),
                    RewardEntity(title = "😴 30-Min Power Nap", category = "Rest", costGold = 200, minLevelRequired = 1, description = "Rest and recharge guilt-free", isUserCustom = true)
                )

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
                            .padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text(
                            text = "STEP 4: INITIAL REAL-WORLD REWARDS",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        Text(
                            text = "Quick-add popular rewards or enter custom rewards for your Reward Shop:",
                            fontSize = 11.sp,
                            color = TextSecondary
                        )

                        // Quick-Add Presets
                        Text("Popular Reward Options (Tap + to add):", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemCyan)
                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            presetRewards.forEach { preset ->
                                val isAdded = customRewardsList.any { it.title == preset.title }
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(if (isAdded) SystemCyanGlow else SystemSurfaceVariant, RoundedCornerShape(10.dp))
                                        .border(1.dp, if (isAdded) SystemCyan else SystemBorder, RoundedCornerShape(10.dp))
                                        .padding(horizontal = 10.dp, vertical = 8.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Column(modifier = Modifier.weight(1f)) {
                                        Text(preset.title, fontSize = 12.sp, fontWeight = FontWeight.Bold, color = TextPrimary)
                                        Text("${preset.costGold} Gold", fontSize = 10.sp, color = SystemGold, fontWeight = FontWeight.SemiBold)
                                    }

                                    OutlinedButton(
                                        onClick = {
                                            if (!isAdded) {
                                                customRewardsList.add(preset)
                                            } else {
                                                customRewardsList.removeAll { it.title == preset.title }
                                            }
                                        },
                                        shape = RoundedCornerShape(8.dp),
                                        border = BorderStroke(1.dp, if (isAdded) SystemCrimson else SystemGold),
                                        contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                                        modifier = Modifier.height(28.dp)
                                    ) {
                                        Text(
                                            text = if (isAdded) "REMOVE" else "+ ADD",
                                            fontSize = 10.sp,
                                            fontWeight = FontWeight.Bold,
                                            color = if (isAdded) SystemCrimson else SystemGold
                                        )
                                    }
                                }
                            }
                        }

                        HorizontalDivider(modifier = Modifier.padding(vertical = 4.dp), color = SystemBorder)

                        Text("Or Create Custom Reward:", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemGold)

                        // Add Custom Reward Row
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            OutlinedTextField(
                                value = rewardTitleInput,
                                onValueChange = { rewardTitleInput = it },
                                placeholder = { Text("e.g. Weekend Trip, Concert") },
                                modifier = Modifier.weight(1f),
                                singleLine = true
                            )

                            OutlinedTextField(
                                value = rewardCostInput,
                                onValueChange = { rewardCostInput = it },
                                placeholder = { Text("Gold") },
                                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                                modifier = Modifier.width(80.dp),
                                singleLine = true
                            )

                            Button(
                                onClick = {
                                    if (rewardTitleInput.isNotBlank()) {
                                        customRewardsList.add(
                                            RewardEntity(
                                                title = rewardTitleInput,
                                                category = "Custom Setup Perks",
                                                costGold = rewardCostInput.toIntOrNull() ?: 100,
                                                minLevelRequired = 1,
                                                description = "Personal reward created during System Awakening",
                                                isUserCustom = true
                                            )
                                        )
                                        rewardTitleInput = ""
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = SystemGold),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Text("+ ADD", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = TextOnAccent)
                            }
                        }

                        if (customRewardsList.isNotEmpty()) {
                            Text("Your Selected Initial Rewards (${customRewardsList.size}):", fontSize = 11.sp, fontWeight = FontWeight.Bold, color = SystemCyan)
                            customRewardsList.forEach { r ->
                                Row(
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .background(SystemSurfaceVariant, RoundedCornerShape(8.dp))
                                        .padding(horizontal = 10.dp, vertical = 6.dp),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically
                                ) {
                                    Text("🎁 ${r.title} (${r.costGold} Gold)", fontSize = 11.sp, color = TextPrimary, fontWeight = FontWeight.Bold)
                                    IconButton(
                                        onClick = { customRewardsList.remove(r) },
                                        modifier = Modifier.size(24.dp)
                                    ) {
                                        Icon(Icons.Default.Close, contentDescription = "Remove", tint = SystemCrimson, modifier = Modifier.size(14.dp))
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // Initialize Button
            item {
                Button(
                    onClick = {
                        showWalkthroughCarousel = true
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(54.dp),
                    colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                    shape = RoundedCornerShape(14.dp)
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Default.PowerSettingsNew, contentDescription = null, tint = TextOnAccent)
                        Spacer(modifier = Modifier.width(8.dp))
                        Text(
                            text = "AWAKEN SYSTEM & CONTINUE ⚡",
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Black,
                            color = TextOnAccent
                        )
                    }
                }
            }
        }

        // Post-Onboarding Walkthrough Carousel Dialog Overlay
        if (showWalkthroughCarousel) {
            val finalName = if (hunterName.isBlank()) "Sung Jin-Woo" else hunterName
            val slides = listOf(
                WalkthroughSlideData(
                    title = "SYSTEM QUESTS & STREAKS",
                    subtitle = "Daily Discipline & Goal Management",
                    icon = Icons.Default.Task,
                    description = "Welcome Hunter $finalName! Complete your daily quests to earn XP, Gold, and Stat Points. Achieve your daily discipline threshold before 11:59 PM to maintain your active streak and build momentum."
                ),
                WalkthroughSlideData(
                    title = "PRE-DEADLINE & DIGEST ALERTS",
                    subtitle = "Never Miss A System Goal",
                    icon = Icons.Default.NotificationsActive,
                    description = "The System schedules exact push notifications 5 minutes before scheduled tasks. Every morning at 6:00 AM, you'll receive a System Briefing summarizing today's active quests."
                ),
                WalkthroughSlideData(
                    title = "STAT ALLOCATION & TROPHIES",
                    subtitle = "E-Rank to Shadow Monarch",
                    icon = Icons.Default.EmojiEvents,
                    description = "Level up to earn unallocated Stat Points. Distribute points into STR, AGI, INT, VIT, and SEN. Unlock prestigious Hunter Trophies showcased directly on your status board."
                ),
                WalkthroughSlideData(
                    title = "REAL REWARDS & FOCUS AUDIO",
                    subtitle = "Work Hard, Reward Yourself",
                    icon = Icons.Default.Storefront,
                    description = "Spend earned Gold in the System Shop on real-life custom rewards you created. Activate built-in Binaural Focus Audio and ambient noise during study and workout sessions."
                )
            )

            androidx.compose.ui.window.Dialog(
                onDismissRequest = { /* Force explicit completion */ }
            ) {
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(12.dp)
                        .border(1.dp, SystemCyan, RoundedCornerShape(24.dp)),
                    colors = CardDefaults.cardColors(containerColor = SystemSurface),
                    shape = RoundedCornerShape(24.dp)
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(20.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        val currentSlide = slides[walkthroughPage]

                        // Slide Icon Header
                        Box(
                            modifier = Modifier
                                .size(64.dp)
                                .background(SystemCyanGlow, CircleShape)
                                .border(1.5.dp, SystemCyan, CircleShape),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(
                                imageVector = currentSlide.icon,
                                contentDescription = null,
                                tint = SystemCyan,
                                modifier = Modifier.size(34.dp)
                            )
                        }

                        Spacer(modifier = Modifier.height(16.dp))

                        Text(
                            text = currentSlide.title,
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.Black,
                            color = SystemCyan,
                            letterSpacing = 1.sp
                        )

                        Text(
                            text = currentSlide.subtitle,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Bold,
                            color = SystemGold
                        )

                        Spacer(modifier = Modifier.height(12.dp))

                        Text(
                            text = currentSlide.description,
                            style = MaterialTheme.typography.bodyMedium,
                            color = TextPrimary,
                            fontSize = 13.sp,
                            lineHeight = 18.sp
                        )

                        Spacer(modifier = Modifier.height(24.dp))

                        // Page Indicators (Dots)
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            slides.indices.forEach { index ->
                                val isActive = index == walkthroughPage
                                Box(
                                    modifier = Modifier
                                        .size(if (isActive) 10.dp else 8.dp)
                                        .background(if (isActive) SystemCyan else SystemBorder, CircleShape)
                                )
                            }
                        }

                        Spacer(modifier = Modifier.height(20.dp))

                        // Navigation Buttons
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            if (walkthroughPage > 0) {
                                OutlinedButton(
                                    onClick = { walkthroughPage-- },
                                    border = BorderStroke(1.dp, SystemCyan),
                                    shape = RoundedCornerShape(10.dp)
                                ) {
                                    Text("◀ BACK", fontSize = 11.sp, color = SystemCyan, fontWeight = FontWeight.Bold)
                                }
                            } else {
                                Spacer(modifier = Modifier.width(1.dp))
                            }

                            Button(
                                onClick = {
                                    if (walkthroughPage < slides.size - 1) {
                                        walkthroughPage++
                                    } else {
                                        onCompleteSetup(
                                            finalName,
                                            hunterEmail.trim(),
                                            selectedAvatarId,
                                            selectedWhiteNoise,
                                            customRewardsList.toList()
                                        )
                                    }
                                },
                                colors = ButtonDefaults.buttonColors(containerColor = SystemCyan),
                                shape = RoundedCornerShape(10.dp)
                            ) {
                                Text(
                                    text = if (walkthroughPage < slides.size - 1) "NEXT ▶" else "ENTER SYSTEM ⚔️",
                                    fontSize = 11.sp,
                                    fontWeight = FontWeight.Black,
                                    color = TextOnAccent
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}

data class WalkthroughSlideData(
    val title: String,
    val subtitle: String,
    val icon: androidx.compose.ui.graphics.vector.ImageVector,
    val description: String
)
