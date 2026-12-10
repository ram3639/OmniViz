//! src-tauri/src/ai/client.rs
//! ──────────────────────────
//! HTTP client for the local llama-server OpenAI-compatible API at
//! http://127.0.0.1:{port}/v1/chat/completions.
//! Supports non-streaming chat, quiz generation, hint generation,
//! viz injection, and "Prove It" diagnostic generation.
//! Resets the sidecar idle timer on every successful request.

use serde::{Deserialize, Serialize};

/// A single chat message in OpenAI format.
#[derive(Debug, Serialize, Deserialize, Clone)]
pub struct ChatMessage {
    pub role: String,
    pub content: String,
}

/// OpenAI-compatible chat completion request body.
#[derive(Debug, Serialize)]
struct ChatRequest {
    model: String,
    messages: Vec<ChatMessage>,
    temperature: f32,
    max_tokens: u32,
    stream: bool,
}

/// OpenAI-compatible chat completion response.
#[derive(Debug, Deserialize)]
struct ChatResponse {
    choices: Vec<ChatChoice>,
}

#[derive(Debug, Deserialize)]
struct ChatChoice {
    message: ChatChoiceMessage,
}

#[derive(Debug, Deserialize)]
struct ChatChoiceMessage {
    content: String,
}

/// HTTP client wrapping the local OpenAI-compatible AI endpoint (llama-server or Ollama).
pub struct AiClient {
    client: reqwest::Client,
    base_url: String,
    model_name: String,
}

impl AiClient {
    /// Create a new client pointing at the given port and explicit model name.
    pub fn with_model(port: u16, model_name: &str) -> Self {
        let client = reqwest::Client::builder()
            .timeout(std::time::Duration::from_secs(120))
            .build()
            .unwrap_or_default();

        Self {
            client,
            base_url: format!("http://127.0.0.1:{}", port),
            model_name: if model_name.is_empty() { "local".to_string() } else { model_name.to_string() },
        }
    }

    /// Send a chat completion request and return the response text.
    pub async fn chat(
        &self,
        messages: Vec<ChatMessage>,
        system_prompt: Option<&str>,
        temperature: f32,
        max_tokens: u32,
    ) -> Result<String, String> {
        let mut all_messages = Vec::new();

        // Prepend system prompt if provided
        if let Some(sys) = system_prompt {
            all_messages.push(ChatMessage {
                role: "system".to_string(),
                content: sys.to_string(),
            });
        }

        all_messages.extend(messages);

        let request = ChatRequest {
            model: self.model_name.clone(),
            messages: all_messages,
            temperature,
            max_tokens,
            stream: false,
        };

        let url = format!("{}/v1/chat/completions", self.base_url);

        let resp = self.client
            .post(&url)
            .json(&request)
            .send()
            .await
            .map_err(|e| {
                if e.is_connect() {
                    "AI model not loaded. Start it from Model Hub.".to_string()
                } else {
                    format!("AI request failed: {}", e)
                }
            })?;

        if !resp.status().is_success() {
            let status = resp.status();
            let body = resp.text().await.unwrap_or_default();
            return Err(format!("AI server error {}: {}", status, body));
        }

        let chat_resp: ChatResponse = resp.json().await
            .map_err(|e| format!("Failed to parse AI response: {}", e))?;

        chat_resp.choices.first()
            .map(|c| c.message.content.clone())
            .ok_or_else(|| "AI returned empty response".to_string())
    }

    /// Generate quiz questions from text chunks with optional difficulty level.
    pub async fn generate_quiz(
        &self,
        chunks: Vec<String>,
        num_questions: i32,
        covered_concepts: Vec<String>,
        difficulty: Option<&str>,
    ) -> Result<serde_json::Value, String> {
        let level = difficulty.unwrap_or("intermediate");
        let system = format!(
            "You are a quiz generator for educational content. Generate exactly {} {} difficulty multiple-choice questions \
             from the provided text/document. Each question must have 4 options. Avoid duplicating concepts already covered: {:?}.\n\
             Return ONLY a JSON array: [{{\"question\": \"...\", \"options\": [\"a\",\"b\",\"c\",\"d\"], \
             \"correct\": 0, \"explanation\": \"...\"}}]",
            num_questions, level, covered_concepts
        );

        let user_content = chunks.join("\n\n---\n\n");

        let messages = vec![ChatMessage {
            role: "user".to_string(),
            content: user_content,
        }];

        let response = self.chat(messages, Some(&system), 0.7, 2048).await?;

        // Try to parse as JSON — the LLM should return a JSON array
        // Strip markdown code fences if present
        let cleaned = response
            .trim()
            .trim_start_matches("```json")
            .trim_start_matches("```")
            .trim_end_matches("```")
            .trim();

        serde_json::from_str(cleaned)
            .map_err(|e| format!("Failed to parse quiz JSON: {}. Raw: {}", e, &response[..200.min(response.len())]))
    }

    /// Generate a contextual hint for a student struggling with a module.
    pub async fn generate_hint(
        &self,
        module_id: &str,
        error_context: &str,
        attempt_num: i32,
    ) -> Result<String, String> {
        let system = "You are a friendly CS tutor. Give a short, encouraging hint \
                       without revealing the full solution. Adjust hint detail based on attempt number.";

        let user_msg = format!(
            "Module: {}\nAttempt: #{}\nStudent's error:\n{}\n\nGive a {} hint.",
            module_id, attempt_num, error_context,
            if attempt_num <= 1 { "subtle conceptual" }
            else if attempt_num == 2 { "more specific" }
            else { "detailed with partial code scaffold" }
        );

        let messages = vec![ChatMessage {
            role: "user".to_string(),
            content: user_msg,
        }];

        self.chat(messages, Some(system), 0.5, 512).await
    }

    /// Ask the LLM to inject viz SDK calls into user code.
    pub async fn inject_viz(
        &self,
        source_code: &str,
        language: &str,
    ) -> Result<String, String> {
        let system = format!(
            "You are a code instrumentation assistant. Add OmniViz visualization calls to the {} code below.\n\
             Available viz functions:\n\
             - viz.swap(arr, i, j) — animate array swap\n\
             - viz.highlight_cells([indices]) — highlight cells\n\
             - viz.visit(node_id) — highlight graph node\n\
             - viz.plot(x, y, label) — add scatter point\n\
             - viz.loss(epoch, value) — append to loss curve\n\
             Return ONLY the instrumented code, no explanations.",
            language
        );

        let messages = vec![ChatMessage {
            role: "user".to_string(),
            content: source_code.to_string(),
        }];

        let response = self.chat(messages, Some(&system), 0.3, 2048).await?;

        // Strip markdown code fences if present
        let cleaned = response
            .trim()
            .trim_start_matches(&format!("```{}", language))
            .trim_start_matches("```python")
            .trim_start_matches("```cpp")
            .trim_start_matches("```c")
            .trim_start_matches("```java")
            .trim_start_matches("```")
            .trim_end_matches("```")
            .trim()
            .to_string();

        Ok(cleaned)
    }

    /// Generate a "Prove It" diagnostic: 1 coding task + 3 MCQ questions.
    pub async fn prove_it(
        &self,
        module_id: &str,
    ) -> Result<serde_json::Value, String> {
        let system = "You are a CS diagnostic test generator. Create a quick 2-minute diagnostic \
                       for a student claiming mastery of a topic. Return JSON with:\n\
                       {\"coding_task\": {\"description\": \"...\", \"starter_code\": \"...\", \"test_input\": \"...\", \"expected_output\": \"...\"},\n\
                        \"questions\": [{\"question\": \"...\", \"options\": [\"a\",\"b\",\"c\",\"d\"], \"correct\": 0}]}";

        let messages = vec![ChatMessage {
            role: "user".to_string(),
            content: format!("Generate a mastery diagnostic for module: {}", module_id),
        }];

        let response = self.chat(messages, Some(system), 0.5, 1024).await?;

        let cleaned = response
            .trim()
            .trim_start_matches("```json")
            .trim_start_matches("```")
            .trim_end_matches("```")
            .trim();

        serde_json::from_str(cleaned)
            .map_err(|e| format!("Failed to parse diagnostic JSON: {}", e))
    }
}
