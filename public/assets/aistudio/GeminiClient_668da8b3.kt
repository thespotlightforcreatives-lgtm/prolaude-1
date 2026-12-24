package com.example.api

import com.example.BuildConfig
import com.squareup.moshi.Json
import com.squareup.moshi.Moshi
import com.squareup.moshi.kotlin.reflect.KotlinJsonAdapterFactory
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import okhttp3.OkHttpClient
import retrofit2.HttpException
import retrofit2.Retrofit
import retrofit2.converter.moshi.MoshiConverterFactory
import retrofit2.http.Body
import retrofit2.http.POST
import retrofit2.http.Path
import retrofit2.http.Query
import java.util.concurrent.TimeUnit

data class GeminiPart(
    @param:Json(name = "text") val text: String? = null
)

data class GeminiContent(
    @param:Json(name = "parts") val parts: List<GeminiPart>,
    @param:Json(name = "role") val role: String? = null
)

data class GeminiRequest(
    @param:Json(name = "contents") val contents: List<GeminiContent>,
    @param:Json(name = "systemInstruction") val systemInstruction: GeminiContent? = null
)

data class GeminiCandidate(
    @param:Json(name = "content") val content: GeminiContent? = null
)

data class GeminiResponse(
    @param:Json(name = "candidates") val candidates: List<GeminiCandidate>? = null
)

interface GeminiApiService {
    @POST("v1beta/models/{model}:generateContent")
    suspend fun generateContent(
        @Path("model") model: String,
        @Query("key") apiKey: String,
        @Body request: GeminiRequest
    ): GeminiResponse
}

object GeminiClient {
    private const val BASE_URL = "https://generativelanguage.googleapis.com/"

    private val okHttpClient = OkHttpClient.Builder()
        .connectTimeout(60, TimeUnit.SECONDS)
        .readTimeout(60, TimeUnit.SECONDS)
        .writeTimeout(60, TimeUnit.SECONDS)
        .build()

    private val moshi = Moshi.Builder()
        .add(KotlinJsonAdapterFactory())
        .build()

    private val retrofit = Retrofit.Builder()
        .baseUrl(BASE_URL)
        .client(okHttpClient)
        .addConverterFactory(MoshiConverterFactory.create(moshi))
        .build()

    val apiService: GeminiApiService = retrofit.create(GeminiApiService::class.java)

    suspend fun askSystemCoach(
        userPrompt: String,
        contextMessage: String = ""
    ): String = withContext(Dispatchers.IO) {
        val apiKey = BuildConfig.GEMINI_API_KEY
        if (apiKey.isBlank() || apiKey == "MY_GEMINI_API_KEY") {
            return@withContext "【SYSTEM ERROR】: Gemini API Key is missing. Please set your GEMINI_API_KEY in the AI Studio Secrets panel."
        }

        val systemPromptText = """
            You are 'THE SYSTEM' - an AI Coach inspired by Solo Leveling and grounded in behavioral science.
            
            RULES:
            1. DO NOT echo or list the user's current status or player context metrics (Level, Gold, Hearts, etc.) in your response unless directly asked.
            2. ULTRA-CONCISE RESPONSES ONLY: Keep all answers summarized to a maximum of 2 to 3 short, punchy sentences total.
            3. When suggesting a specific task to perform or a focus session, append a system proposal tag at the VERY END of your response in one of these exact formats:
               - For a task/quest suggestion:
                 [SUGGEST_QUEST: <Title> | <Scheduled Time e.g. 09:00> | <Stat AGI/STR/INT/VIT/SEN> | <XP e.g. 50> | <Gold e.g. 30>]
               - For a focus session suggestion:
                 [SUGGEST_FOCUS: <Session Name> | <Minutes e.g. 15>]
            
            Example response:
            To crush procrastination, start with 2 minutes of writing code now before the timer hits 09:00 AM.
            [SUGGEST_QUEST: Code Sprint Micro-Step | 09:00 | INT | 50 | 30]
        """.trimIndent()

        val requestBody = GeminiRequest(
            contents = listOf(
                GeminiContent(
                    parts = listOf(GeminiPart(text = userPrompt))
                )
            ),
            systemInstruction = GeminiContent(
                parts = listOf(GeminiPart(text = systemPromptText))
            )
        )

        val candidateModels = listOf("gemini-2.5-flash", "gemini-flash-latest", "gemini-2.5-flash-lite")
        var lastException: Exception? = null

        for (model in candidateModels) {
            for (attempt in 1..2) {
                try {
                    val response = apiService.generateContent(model, apiKey, requestBody)
                    val text = response.candidates?.firstOrNull()?.content?.parts?.firstOrNull()?.text
                    if (!text.isNullOrBlank()) {
                        return@withContext text
                    }
                } catch (e: HttpException) {
                    lastException = e
                    if (e.code() == 503 || e.code() == 429 || e.code() == 500 || e.code() == 504) {
                        delay(1000L * attempt)
                    } else {
                        break
                    }
                } catch (e: Exception) {
                    lastException = e
                    delay(1000L * attempt)
                }
            }
        }

        val errorMessage = when (val e = lastException) {
            is HttpException -> {
                if (e.code() == 503) {
                    "【SYSTEM NOTICE】: Gemini AI servers are currently experiencing heavy traffic (HTTP 503: Service Unavailable). Please retry in a few moments."
                } else if (e.code() == 429) {
                    "【SYSTEM NOTICE】: Gemini API request limit reached (HTTP 429). Please wait briefly before retrying."
                } else {
                    "【SYSTEM ALERT】: Gemini API returned status code ${e.code()}. Please check your API key or try again."
                }
            }
            null -> "【SYSTEM UI】: The System was unable to compute a response. Please try again."
            else -> "【SYSTEM ALERT】: Connection error - ${e.localizedMessage ?: "Unknown error"}. Focus on your 2-minute micro action in the meantime!"
        }

        errorMessage
    }
}
