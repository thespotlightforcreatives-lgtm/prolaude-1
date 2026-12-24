package com.example.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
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
import com.example.data.RewardEntity
import com.example.data.PlayerStatsEntity
import com.example.ui.theme.*

@Composable
fun RewardShopScreen(
    rewards: List<RewardEntity>,
    stats: PlayerStatsEntity?,
    onClaimReward: (RewardEntity) -> Unit,
    onAddRewardClick: () -> Unit,
    onDeleteReward: (RewardEntity) -> Unit
) {
    val gold = stats?.gold ?: 0
    val hunterLevel = stats?.level ?: 1
    val isPenaltyActive = stats?.isPenaltyActive == true

    var selectedCategory by remember { mutableStateOf("All") }
    val categories = listOf("All", "Gaming & Shows", "Food & Treats", "Real-World Wins", "Young Adult Perks")

    val filteredRewards = if (selectedCategory == "All") {
        rewards
    } else {
        rewards.filter { it.category == selectedCategory }
    }

    LazyColumn(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp),
        verticalArrangement = Arrangement.spacedBy(16.dp),
        contentPadding = PaddingValues(top = 16.dp, bottom = 90.dp)
    ) {
        // Gold Header Card
        item {
            RewardHeaderCard(gold = gold, hunterLevel = hunterLevel, isPenaltyActive = isPenaltyActive)
        }

        // Add Custom Reward CTA & Section Title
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
                        imageVector = Icons.Default.ShoppingBag,
                        contentDescription = null,
                        tint = SystemGold,
                        modifier = Modifier.size(24.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "REAL-WORLD REWARD CATALOG",
                        style = MaterialTheme.typography.titleMedium,
                        fontWeight = FontWeight.Bold,
                        color = SystemGold,
                        letterSpacing = 0.5.sp,
                        maxLines = 1,
                        softWrap = false
                    )
                }

                Spacer(modifier = Modifier.width(8.dp))

                TextButton(
                    onClick = onAddRewardClick,
                    contentPadding = PaddingValues(horizontal = 8.dp, vertical = 4.dp)
                ) {
                    Icon(Icons.Default.Add, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "ADD REWARD",
                        fontWeight = FontWeight.Bold,
                        color = SystemGold,
                        maxLines = 1,
                        softWrap = false
                    )
                }
            }
        }

        // Category Filter Pills
        item {
            LazyRow(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                items(categories) { cat ->
                    FilterChip(
                        selected = selectedCategory == cat,
                        onClick = { selectedCategory = cat },
                        label = { Text(cat) },
                        colors = FilterChipDefaults.filterChipColors(
                            selectedContainerColor = SystemGold,
                            selectedLabelColor = TextOnAccent
                        )
                    )
                }
            }
        }

        // Reward Items
        if (filteredRewards.isEmpty()) {
            item {
                EmptyRewardCard(onAddRewardClick)
            }
        } else {
            items(filteredRewards, key = { it.id }) { reward ->
                RewardItemCard(
                    reward = reward,
                    userGold = gold,
                    hunterLevel = hunterLevel,
                    isPenaltyActive = isPenaltyActive,
                    onClaim = { onClaimReward(reward) },
                    onDelete = { onDeleteReward(reward) }
                )
            }
        }
    }
}

@Composable
fun RewardHeaderCard(gold: Int, hunterLevel: Int, isPenaltyActive: Boolean) {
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
            Text(
                text = "AVAILABLE DISCIPLINE GOLD",
                style = MaterialTheme.typography.labelSmall,
                fontWeight = FontWeight.Bold,
                color = TextSecondary,
                letterSpacing = 1.sp
            )

            Spacer(modifier = Modifier.height(6.dp))

            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Default.MonetizationOn,
                    contentDescription = null,
                    tint = SystemGold,
                    modifier = Modifier.size(36.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "$gold GOLD",
                    style = MaterialTheme.typography.headlineLarge,
                    fontWeight = FontWeight.Black,
                    color = SystemGold
                )
            }

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = if (isPenaltyActive)
                    "⚠️ REWARDS LOCKED: Penalty zone active! Clear penalty mission first."
                else
                    "Hunter Level $hunterLevel • Rewards are level-gated and straight-forward! Level up by completing daily quests.",
                style = MaterialTheme.typography.bodySmall,
                color = if (isPenaltyActive) SystemCrimson else SystemCyan
            )
        }
    }
}

@Composable
fun RewardItemCard(
    reward: RewardEntity,
    userGold: Int,
    hunterLevel: Int,
    isPenaltyActive: Boolean,
    onClaim: () -> Unit,
    onDelete: () -> Unit
) {
    val isLevelMet = hunterLevel >= reward.minLevelRequired
    val canAfford = userGold >= reward.costGold && isLevelMet && !isPenaltyActive && !reward.isClaimed

    val icon = when (reward.category) {
        "Gaming & Shows" -> Icons.Default.SportsEsports
        "Food & Treats" -> Icons.Default.Restaurant
        "Young Adult Perks" -> Icons.Default.ConfirmationNumber
        else -> Icons.Default.CardGiftcard
    }

    Card(
        modifier = Modifier
            .fillMaxWidth()
            .border(
                width = 1.dp,
                color = when {
                    reward.isClaimed -> TextMuted
                    !isLevelMet -> SystemCrimson.copy(alpha = 0.5f)
                    else -> SystemBorder
                },
                shape = RoundedCornerShape(16.dp)
            ),
        colors = CardDefaults.cardColors(
            containerColor = if (reward.isClaimed) SystemBackground else SystemSurface
        ),
        shape = RoundedCornerShape(16.dp)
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
                    Icon(imageVector = icon, contentDescription = null, tint = SystemGold, modifier = Modifier.size(20.dp))
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = reward.category.uppercase(),
                        style = MaterialTheme.typography.labelSmall,
                        color = TextSecondary,
                        fontWeight = FontWeight.Bold
                    )
                }

                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Default.MonetizationOn, contentDescription = null, tint = SystemGold, modifier = Modifier.size(16.dp))
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = "${reward.costGold} GOLD",
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = FontWeight.Black,
                        color = SystemGold
                    )
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            Text(
                text = reward.title,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                color = if (reward.isClaimed) TextMuted else TextPrimary
            )

            Spacer(modifier = Modifier.height(4.dp))

            Text(
                text = reward.description,
                style = MaterialTheme.typography.bodySmall,
                color = TextMuted
            )

            if (reward.minLevelRequired > 1) {
                Spacer(modifier = Modifier.height(6.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = if (isLevelMet) Icons.Default.CheckCircle else Icons.Default.Lock,
                        contentDescription = null,
                        tint = if (isLevelMet) SystemCyan else SystemCrimson,
                        modifier = Modifier.size(14.dp)
                    )
                    Spacer(modifier = Modifier.width(4.dp))
                    Text(
                        text = if (isLevelMet) "REQUIRES HUNTER LEVEL ${reward.minLevelRequired} (UNLOCKED)" else "LOCKED: REQUIRES HUNTER LEVEL ${reward.minLevelRequired}",
                        style = MaterialTheme.typography.labelSmall,
                        fontWeight = FontWeight.Bold,
                        color = if (isLevelMet) SystemCyan else SystemCrimson,
                        fontSize = 11.sp
                    )
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (reward.isUserCustom) {
                    IconButton(onClick = onDelete, modifier = Modifier.size(24.dp)) {
                        Icon(Icons.Default.Delete, contentDescription = "Delete", tint = TextMuted, modifier = Modifier.size(18.dp))
                    }
                } else {
                    Spacer(modifier = Modifier.width(1.dp))
                }

                if (reward.isClaimed) {
                    Box(
                        modifier = Modifier
                            .background(SystemSurfaceVariant, RoundedCornerShape(8.dp))
                            .padding(horizontal = 12.dp, vertical = 6.dp)
                    ) {
                        Text("UNLOCKED & CLAIMED", style = MaterialTheme.typography.labelMedium, color = TextMuted, fontWeight = FontWeight.Bold)
                    }
                } else if (!isLevelMet) {
                    Button(
                        onClick = {},
                        enabled = false,
                        colors = ButtonDefaults.buttonColors(disabledContainerColor = SystemSurfaceVariant),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Default.Lock, contentDescription = null, tint = TextMuted, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("LEVEL ${reward.minLevelRequired} LOCKED", color = TextMuted, fontWeight = FontWeight.Bold)
                    }
                } else {
                    Button(
                        onClick = onClaim,
                        enabled = canAfford,
                        colors = ButtonDefaults.buttonColors(containerColor = SystemGold),
                        shape = RoundedCornerShape(10.dp)
                    ) {
                        Icon(Icons.Default.Redeem, contentDescription = null, tint = TextOnAccent, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("REDEEM REWARD", color = TextOnAccent, fontWeight = FontWeight.Black)
                    }
                }
            }
        }
    }
}

@Composable
fun EmptyRewardCard(onAddClick: () -> Unit) {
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
            Icon(Icons.Default.CardGiftcard, contentDescription = null, tint = TextMuted, modifier = Modifier.size(48.dp))
            Spacer(modifier = Modifier.height(12.dp))
            Text("No Rewards in Category", style = MaterialTheme.typography.titleMedium, color = TextPrimary, fontWeight = FontWeight.Bold)
            Spacer(modifier = Modifier.height(4.dp))
            Text("Add your own personal real-life rewards (games, food, shows, tech)!", style = MaterialTheme.typography.bodySmall, color = TextMuted)
            Spacer(modifier = Modifier.height(16.dp))
            Button(onClick = onAddClick, colors = ButtonDefaults.buttonColors(containerColor = SystemGold)) {
                Text("ADD REWARD", color = TextOnAccent, fontWeight = FontWeight.Bold)
            }
        }
    }
}
