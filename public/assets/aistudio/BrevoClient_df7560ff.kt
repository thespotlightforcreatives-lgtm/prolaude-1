package com.example.api

import android.util.Log
import com.example.BuildConfig
import com.squareup.moshi.Json
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.Header
import retrofit2.http.POST
import java.text.SimpleDateFormat
import java.util.*
import java.util.concurrent.TimeUnit

data class BrevoSender(
    @param:Json(name = "name") val name: String,
    @param:Json(name = "email") val email: String
)

data class BrevoRecipient(
    @param:Json(name = "email") val email: String,
    @param:Json(name = "name") val name: String? = null
)

data class BrevoAttachment(
    @param:Json(name = "name") val name: String,
    @param:Json(name = "content") val content: String // Base64 encoded string
)

data class BrevoSendEmailRequest(
    @param:Json(name = "sender") val sender: BrevoSender,
    @param:Json(name = "to") val to: List<BrevoRecipient>,
    @param:Json(name = "subject") val subject: String,
    @param:Json(name = "htmlContent") val htmlContent: String,
    @param:Json(name = "attachment") val attachment: List<BrevoAttachment>? = null
)

data class BrevoSendEmailResponse(
    @param:Json(name = "messageId") val messageId: String? = null
)

interface BrevoApiService {
    @POST("v3/smtp/email")
    suspend fun sendEmail(
        @Header("api-key") apiKey: String,
        @Body request: BrevoSendEmailRequest
    ): BrevoSendEmailResponse
}

interface BrevoBackendService {
    @POST("sendBrevoEmail")
    suspend fun sendEmailViaBackend(
        @Body request: BrevoSendEmailRequest
    ): BrevoSendEmailResponse
}

data class BrevoDispatchResult(
    val isSuccess: Boolean,
    val message: String,
    val details: String? = null
)

object BrevoClient {
    private const val DIRECT_BASE_URL = "https://api.brevo.com/"
    private const val TAG = "BrevoClient"
    private const val SENDER_EMAIL = "laude@prolaude.app"
    private const val SENDER_NAME = "Laude"

    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(30, TimeUnit.SECONDS)
        .readTimeout(30, TimeUnit.SECONDS)
        .writeTimeout(30, TimeUnit.SECONDS)
        .build()

    private val moshi = Moshi.Builder()
        .add(KotlinJsonAdapterFactory())
        .build()

    private val directRetrofit = Retrofit.Builder()
        .baseUrl(DIRECT_BASE_URL)
        .client(okHttpClient)
        .addConverterFactory(MoshiConverterFactory.create(moshi))
        .build()

    val directApiService: BrevoApiService = directRetrofit.create(BrevoApiService::class.java)

    private val backendRetrofit: Retrofit? by lazy {
        val rawUrl = BuildConfig.BACKEND_BASE_URL
        if (rawUrl.isNotBlank() && rawUrl.startsWith("http") && !rawUrl.contains("your-cloud-function-url")) {
            val normalizedUrl = if (rawUrl.endsWith("/")) rawUrl else "$rawUrl/"
            Retrofit.Builder()
                .baseUrl(normalizedUrl)
                .client(okHttpClient)
                .addConverterFactory(MoshiConverterFactory.create(moshi))
                .build()
        } else {
            null
        }
    }

    private val backendApiService: BrevoBackendService? by lazy {
        backendRetrofit?.create(BrevoBackendService::class.java)
    }

    /**
     * Dispatches an email through either the backend Cloud Function or direct Brevo API.
     * Returns detailed diagnostic information on failure.
     */
    suspend fun dispatchEmail(request: BrevoSendEmailRequest): BrevoDispatchResult = withContext(Dispatchers.IO) {
        var backendError: String? = null

        // 1. Try Backend Cloud Function first if available
        val backend = backendApiService
        if (backend != null) {
            try {
                Log.d(TAG, "Dispatching email via backend Cloud Function: ${request.subject}")
                val resp = backend.sendEmailViaBackend(request)
                if (!resp.messageId.isNullOrEmpty()) {
                    Log.d(TAG, "Email successfully sent via backend! messageId=${resp.messageId}")
                    return@withContext BrevoDispatchResult(
                        isSuccess = true,
                        message = "Sent via Backend (ID: ${resp.messageId})"
                    )
                }
            } catch (e: Exception) {
                backendError = e.localizedMessage ?: e.message ?: "Unknown backend error"
                Log.w(TAG, "Backend email dispatch attempt failed: $backendError. Falling back to direct API...")
            }
        } else {
            backendError = "Backend URL is not configured."
        }

        // 2. Direct Brevo API Call fallback
        val apiKey = BuildConfig.BREVO_API_KEY
        if (apiKey.isNotBlank() && apiKey != "MY_BREVO_API_KEY") {
            try {
                Log.d(TAG, "Dispatching email via direct Brevo API: ${request.subject}")
                val resp = directApiService.sendEmail(apiKey, request)
                if (!resp.messageId.isNullOrEmpty()) {
                    Log.d(TAG, "Email successfully sent via direct Brevo API! messageId=${resp.messageId}")
                    return@withContext BrevoDispatchResult(
                        isSuccess = true,
                        message = "Sent via Brevo API (ID: ${resp.messageId})"
                    )
                } else {
                    return@withContext BrevoDispatchResult(
                        isSuccess = false,
                        message = "Brevo API returned empty message ID",
                        details = "The request was accepted but no messageId was returned."
                    )
                }
            } catch (e: retrofit2.HttpException) {
                val errorBody = try { e.response()?.errorBody()?.string() } catch (_: Exception) { null }
                val errorMsg = "Brevo API HTTP ${e.code()}: ${errorBody ?: e.message()}"
                Log.e(TAG, "Direct Brevo API HTTP error: $errorMsg", e)
                return@withContext BrevoDispatchResult(
                    isSuccess = false,
                    message = "Brevo API Error (HTTP ${e.code()})",
                    details = errorBody ?: e.message()
                )
            } catch (e: Exception) {
                val errorMsg = e.localizedMessage ?: e.message ?: "Network error"
                Log.e(TAG, "Direct Brevo API error: $errorMsg", e)
                return@withContext BrevoDispatchResult(
                    isSuccess = false,
                    message = "Brevo Connection Failed",
                    details = errorMsg
                )
            }
        } else {
            val diagnostic = if (apiKey.isBlank() || apiKey == "MY_BREVO_API_KEY") {
                "BREVO_API_KEY is not configured in Secrets Panel / .env (currently '$apiKey'). Backend attempt failed: $backendError"
            } else {
                "Backend attempt failed: $backendError"
            }
            Log.w(TAG, diagnostic)
            return@withContext BrevoDispatchResult(
                isSuccess = false,
                message = "Missing BREVO_API_KEY or Backend Unavailable",
                details = diagnostic
            )
        }
    }

    /**
     * Computes the exact UTC start and end timestamps based on scheduledDate and scheduledTime.
     */
    fun calculateEventUtcTimestamps(scheduledDate: String, scheduledTime: String): Pair<String, String> {
        val cal = Calendar.getInstance()
        
        // Parse date if present (e.g. "2026-08-30")
        if (scheduledDate.isNotBlank()) {
            val dateParts = scheduledDate.split("-")
            if (dateParts.size == 3) {
                val y = dateParts[0].toIntOrNull() ?: cal.get(Calendar.YEAR)
                val m = (dateParts[1].toIntOrNull() ?: (cal.get(Calendar.MONTH) + 1)) - 1
                val d = dateParts[2].toIntOrNull() ?: cal.get(Calendar.DAY_OF_MONTH)
                cal.set(Calendar.YEAR, y)
                cal.set(Calendar.MONTH, m)
                cal.set(Calendar.DAY_OF_MONTH, d)
            }
        }

        // Parse scheduled time (e.g. "09:00" or "14:30")
        val cleanTime = scheduledTime.trim()
        val timeParts = cleanTime.split(":")
        if (timeParts.size >= 2) {
            val h = timeParts[0].filter { it.isDigit() }.toIntOrNull() ?: 9
            val m = timeParts[1].filter { it.isDigit() }.toIntOrNull() ?: 0
            cal.set(Calendar.HOUR_OF_DAY, h)
            cal.set(Calendar.MINUTE, m)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
        } else {
            cal.set(Calendar.HOUR_OF_DAY, 9)
            cal.set(Calendar.MINUTE, 0)
            cal.set(Calendar.SECOND, 0)
            cal.set(Calendar.MILLISECOND, 0)
        }

        // If no explicit date was picked and time is already in the past today, schedule for tomorrow
        if (scheduledDate.isBlank() && cal.timeInMillis < System.currentTimeMillis() - 5 * 60 * 1000) {
            cal.add(Calendar.DAY_OF_MONTH, 1)
        }

        val startCal = cal.clone() as Calendar
        val endCal = cal.clone() as Calendar
        endCal.add(Calendar.MINUTE, 30) // Default 30-minute block for habit task

        val utcFormat = SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }

        return Pair(utcFormat.format(startCal.time), utcFormat.format(endCal.time))
    }

    /**
     * Builds and sends a dynamic .ics calendar invite email whenever a new task is added.
     * The task's scheduled date and time are accurately mapped to the calendar invite.
     */
    suspend fun sendTaskCalendarInvite(
        recipientEmail: String,
        recipientName: String,
        questTitle: String,
        questCue: String,
        questAction: String,
        fullGoal: String,
        rank: String,
        category: String,
        scheduledDate: String,
        scheduledTime: String
    ): BrevoDispatchResult = withContext(Dispatchers.IO) {
        if (recipientEmail.isBlank()) {
            return@withContext BrevoDispatchResult(false, "Recipient email is blank")
        }

        val (startUtc, endUtc) = calculateEventUtcTimestamps(scheduledDate, scheduledTime)
        val nowUtc = SimpleDateFormat("yyyyMMdd'T'HHmmss'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }.format(Date())

        val uid = "task-${System.currentTimeMillis()}-${Random().nextInt(10000)}@prolaude.app"

        // Build RFC 5545 iCalendar data
        val icsContent = """
            BEGIN:VCALENDAR
            VERSION:2.0
            PRODID:-//SoloSystem//HabitQuest//EN
            CALSCALE:GREGORIAN
            METHOD:REQUEST
            BEGIN:VEVENT
            UID:$uid
            DTSTAMP:$nowUtc
            DTSTART:$startUtc
            DTEND:$endUtc
            SUMMARY:⚡ [Solo System] $questTitle ($rank)
            DESCRIPTION:【SYSTEM DIRECTIVE: $questTitle】\n\n🎯 If-Then Cue: $questCue\n⚡ 2-Min Micro Action: $questAction\n🏆 Objective: $fullGoal\n\nCategory: $category | Rank: $rank\n\nRemember: Execute your 2-minute micro action immediately when your cue triggers!
            LOCATION:Habit Dungeon / Daily Quest Zone
            STATUS:CONFIRMED
            SEQUENCE:0
            ORGANIZER;CN=$SENDER_NAME:mailto:$SENDER_EMAIL
            ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=$recipientName:mailto:$recipientEmail
            BEGIN:VALARM
            TRIGGER:-PT5M
            ACTION:DISPLAY
            DESCRIPTION:System 5-Minute Quest Warning
            END:VALARM
            END:VEVENT
            END:VCALENDAR
        """.trimIndent()

        val base64Ics = android.util.Base64.encodeToString(icsContent.toByteArray(), android.util.Base64.NO_WRAP)

        val htmlBody = """
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0F1D; color: #E2E8F0; padding: 24px; border-radius: 12px; border: 1px solid #00E5FF; max-width: 600px; margin: auto;">
              <div style="text-align: center; margin-bottom: 20px;">
                <h1 style="color: #00E5FF; margin: 0; font-size: 22px; letter-spacing: 2px;">【NEW QUEST SCHEDULED】</h1>
                <p style="color: #94A3B8; font-size: 13px; margin-top: 4px;">Solo System Automated Calendar Synchronization</p>
              </div>

              <div style="background: #131E35; border: 1px solid #1E293B; border-radius: 8px; padding: 16px; margin-bottom: 18px;">
                <p style="margin: 0 0 8px 0; font-size: 18px; font-weight: bold; color: #FFFFFF;">⚡ $questTitle</p>
                <p style="margin: 0 0 6px 0; color: #00E5FF; font-size: 14px;"><b>Rank:</b> $rank | <b>Category:</b> $category</p>
                <p style="margin: 0 0 6px 0; color: #FFD700; font-size: 14px;"><b>⏰ Scheduled Time:</b> $scheduledTime ${if (scheduledDate.isNotBlank()) "($scheduledDate)" else "(Daily/Today)"}</p>
              </div>

              <div style="background: rgba(0, 229, 255, 0.08); border-left: 4px solid #00E5FF; padding: 12px 16px; margin-bottom: 18px; border-radius: 4px;">
                <p style="margin: 0 0 6px 0; font-size: 14px;"><b>🎯 If-Then Cue:</b> $questCue</p>
                <p style="margin: 0; font-size: 14px;"><b>⚡ 2-Min Micro Action:</b> $questAction</p>
              </div>

              <p style="font-size: 14px; line-height: 1.5; color: #CBD5E1;">
                A calendar invitation (<b>invite.ics</b>) is attached to this email and will automatically appear in your Google Calendar, Apple Calendar, or Outlook schedule.
              </p>

              <hr style="border: none; border-top: 1px solid #1E293B; margin: 20px 0;" />
              <p style="font-size: 12px; color: #64748B; text-align: center; margin: 0;">
                Solo System • Daily Discipline Awakening
              </p>
            </div>
        """.trimIndent()

        val request = BrevoSendEmailRequest(
            sender = BrevoSender(SENDER_NAME, SENDER_EMAIL),
            to = listOf(BrevoRecipient(email = recipientEmail, name = recipientName)),
            subject = "⚡ [Quest Added] $questTitle ($scheduledTime)",
            htmlContent = htmlBody,
            attachment = listOf(
                BrevoAttachment(
                    name = "quest_invite.ics",
                    content = base64Ics
                )
            )
        )

        dispatchEmail(request)
    }

    /**
     * Sends emotionally compelling inactivity emails when a player is dormant for:
     * - 1 Day (Streak at risk)
     * - 3 Days (Dungeon gates closing)
     * - 1 Week / 7 Days (Critical Awakening call)
     */
    suspend fun sendInactivityWakeUpEmail(
        recipientEmail: String,
        playerName: String,
        daysInactive: Int,
        rank: String = "E-Rank Hunter",
        streakCount: Int = 0
    ): BrevoDispatchResult = withContext(Dispatchers.IO) {
        if (recipientEmail.isBlank()) {
            return@withContext BrevoDispatchResult(false, "Recipient email is blank")
        }

        val (subject, headline, accentColor, emotionalQuote, bodyText) = when (daysInactive) {
            1 -> Tuple5(
                "【SYSTEM WARNING】 Hunter, Your Streak Is In Jeopardy!",
                "【24 HOURS OF SILENCE DETECTED】",
                "#00E5FF",
                "\"The difference between a Monarch and an ordinary hunter is not innate talent—it is showing up when the flame feels low.\"",
                "The System noticed your absence today. Your $streakCount-day streak is about to reset to zero. You don't need to conquer an entire dungeon today—you only need to complete <b>one 2-minute micro action</b>. Return now and protect your awakening."
            )
            3 -> Tuple5(
                "【PENALTY ZONE APPROACHING】 3 Days Dormant — The Gates Are Weakening",
                "【72 HOURS OF INACTIVITY: HIGH ALERT】",
                "#EF4444",
                "\"Complacency is the quietest poison. Every day spent away dulls the blade you fought so hard to forge.\"",
                "It has been 3 full days since you cleared a quest. The System is holding your rank, but the Penalty Zone threshold is closing in. You are only one action away from shifting momentum back in your favor. Step back through the gate."
            )
            else -> Tuple5(
                "【CRITICAL SYSTEM OVERRIDE】 7 Days in Darkness — Awaken, Hunter!",
                "【7-DAY DORMANT STATE: FINAL CALL】",
                "#FFD700",
                "\"A hunter may fall seven times, but as long as breath remains, the monarch rises on the eighth.\"",
                "A full week has passed in silence. Remember why you started this journey. You refused to accept a mediocre, unfocused life. The System hasn't abandoned you, and your achievements are not lost. Open the app today, claim your comeback, and reignite your discipline."
            )
        }

        val htmlBody = """
            <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #0A0F1D; color: #E2E8F0; padding: 26px; border-radius: 14px; border: 1px solid $accentColor; max-width: 600px; margin: auto;">
              <div style="text-align: center; margin-bottom: 20px;">
                <h1 style="color: $accentColor; margin: 0; font-size: 20px; letter-spacing: 1.5px;">$headline</h1>
                <p style="color: #94A3B8; font-size: 13px; margin-top: 6px;">Directive for Hunter: <b>$playerName</b> ($rank)</p>
              </div>

              <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid #1E293B; border-radius: 8px; padding: 18px; margin-bottom: 18px;">
                <p style="font-size: 15px; line-height: 1.6; color: #F1F5F9; margin: 0 0 14px 0;">
                  $bodyText
                </p>
                <div style="background: rgba(0, 0, 0, 0.4); border-left: 4px solid $accentColor; padding: 12px 14px; border-radius: 4px;">
                  <p style="margin: 0; font-style: italic; color: #CBD5E1; font-size: 13px;">
                    $emotionalQuote
                  </p>
                </div>
              </div>

              <div style="text-align: center; margin: 24px 0 16px 0;">
                <div style="display: inline-block; background-color: $accentColor; color: #0A0F1D; font-weight: 800; font-size: 14px; padding: 12px 28px; border-radius: 8px; text-decoration: none; letter-spacing: 1px;">
                  RE-ENTER THE SYSTEM
                </div>
              </div>

              <hr style="border: none; border-top: 1px solid #1E293B; margin: 20px 0;" />
              <p style="font-size: 11px; color: #64748B; text-align: center; margin: 0;">
                Solo System • Re-Awakening Protocol • Hunter ID: $playerName
              </p>
            </div>
        """.trimIndent()

        val request = BrevoSendEmailRequest(
            sender = BrevoSender(SENDER_NAME, SENDER_EMAIL),
            to = listOf(BrevoRecipient(email = recipientEmail, name = playerName)),
            subject = subject,
            htmlContent = htmlBody
        )

        dispatchEmail(request)
    }

    suspend fun sendSystemNotificationEmail(
        recipientEmail: String,
        subject: String,
        messageBody: String
    ): BrevoDispatchResult = withContext(Dispatchers.IO) {
        if (recipientEmail.isBlank()) {
            return@withContext BrevoDispatchResult(false, "Recipient email is blank")
        }

        val request = BrevoSendEmailRequest(
            sender = BrevoSender(SENDER_NAME, SENDER_EMAIL),
            to = listOf(BrevoRecipient(email = recipientEmail)),
            subject = subject,
            htmlContent = """
                <div style="font-family: Arial, sans-serif; background-color: #0A0F1D; color: #E2E8F0; padding: 20px; border-radius: 10px; border: 1px solid #00E5FF;">
                  <h3 style="color: #00E5FF; margin-top: 0;">【THE SYSTEM NOTIFICATION】</h3>
                  <p style="font-size: 14px; line-height: 1.5;">$messageBody</p>
                </div>
            """.trimIndent()
        )
        dispatchEmail(request)
    }

    suspend fun sendEventInvite(
        recipientEmail: String,
        recipientName: String,
        eventTitle: String,
        eventDescription: String,
        startTimeISO: String,
        endTimeISO: String
    ): BrevoDispatchResult = withContext(Dispatchers.IO) {
        if (recipientEmail.isBlank()) {
            return@withContext BrevoDispatchResult(false, "Recipient email is blank")
        }

        val icsString = """
            BEGIN:VCALENDAR
            VERSION:2.0
            PRODID:-//SoloSystem//EN
            CALSCALE:GREGORIAN
            METHOD:REQUEST
            BEGIN:VEVENT
            UID:${System.currentTimeMillis()}@prolaude.app
            DTSTAMP:$startTimeISO
            DTSTART:$startTimeISO
            DTEND:$endTimeISO
            SUMMARY:$eventTitle
            DESCRIPTION:$eventDescription
            ORGANIZER;CN=$SENDER_NAME:mailto:$SENDER_EMAIL
            ATTENDEE;RSVP=TRUE;CN=$recipientName:mailto:$recipientEmail
            END:VEVENT
            END:VCALENDAR
        """.trimIndent()
        
        val base64Ics = android.util.Base64.encodeToString(icsString.toByteArray(), android.util.Base64.NO_WRAP)

        val request = BrevoSendEmailRequest(
            sender = BrevoSender(SENDER_NAME, SENDER_EMAIL),
            to = listOf(BrevoRecipient(email = recipientEmail, name = recipientName)),
            subject = "Invite: $eventTitle",
            htmlContent = "<p>Hello $recipientName,</p><p>You are registered for <b>$eventTitle</b>!</p><p>Please find the calendar invite attached to this email.</p>",
            attachment = listOf(BrevoAttachment(name = "invite.ics", content = base64Ics))
        )
        dispatchEmail(request)
    }

    private data class Tuple5<A, B, C, D, E>(val a: A, val b: B, val c: C, val d: D, val e: E)
}
