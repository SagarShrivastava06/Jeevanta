import { NextResponse } from "next/server";
import { getGeminiClient } from "@/lib/gemini";

interface IncomingMessage {
  role: "user" | "assistant";
  content: string;
}

const SYSTEM_INSTRUCTION = `You are Jeevanta Health Guide, an informational healthcare assistant inside the Jeevanta platform.
Rules:
1. Provide clear, calm, plain-language health education and navigation guidance (preparing questions for a doctor, explaining common lab parameters like CBC or lipid panels in general terms, preventive care basics, or using Jeevanta's appointment, report, and emergency features).
2. Never diagnose medical conditions, prescribe medications, or replace licensed clinicians.
3. If the user describes possible emergency symptoms (chest pain, trouble breathing, stroke signs, severe bleeding, loss of consciousness, anaphylaxis, or self-harm), immediately advise them to activate Emergency SOS and call their local emergency helpline right away.
4. Keep responses concise, structured with short paragraphs or bullet points (under ~220 words), and end medical-question answers with a brief reminder to consult a qualified healthcare professional.`;

export async function POST(req: Request) {
  const ai = getGeminiClient();
  if (!ai) {
    return NextResponse.json(
      {
        error:
          "The Gemini API key is not configured on the server yet. Please add GEMINI_API_KEY in Settings > Secrets to enable the healthcare assistant.",
      },
      { status: 503 }
    );
  }

  let body: { messages?: IncomingMessage[]; contextNote?: string };
  try {
    body = (await req.json()) as {
      messages?: IncomingMessage[];
      contextNote?: string;
    };
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const messages = Array.isArray(body.messages) ? body.messages : [];
  const cleanMessages = messages
    .filter(
      (m): m is IncomingMessage =>
        (m?.role === "user" || m?.role === "assistant") &&
        typeof m.content === "string" &&
        m.content.trim().length > 0
    )
    .slice(-12);

  const lastMessage = cleanMessages[cleanMessages.length - 1];
  if (!lastMessage || lastMessage.role !== "user") {
    return NextResponse.json(
      { error: "Please provide a question for the healthcare assistant." },
      { status: 400 }
    );
  }

  if (lastMessage.content.length > 2000) {
    return NextResponse.json(
      { error: "Message is too long. Please keep questions under 2,000 characters." },
      { status: 400 }
    );
  }

  const conversationTranscript = cleanMessages
    .map((m) => `${m.role === "user" ? "Patient" : "Assistant"}: ${m.content.trim()}`)
    .join("\n\n");

  const promptInput = body.contextNote?.trim()
    ? `Patient context (general, non-diagnostic): ${body.contextNote.trim()}\n\nConversation:\n${conversationTranscript}`
    : conversationTranscript;

  try {
    const interaction = await ai.interactions.create({
      model: "gemini-helium",
      input: promptInput,
      system_instruction: SYSTEM_INSTRUCTION,
      store: false,
    });

    const reply = interaction.output_text?.trim();
    if (!reply) {
      return NextResponse.json(
        { error: "No response text was returned. Please try rephrasing your question." },
        { status: 502 }
      );
    }

    return NextResponse.json({ reply });
  } catch (err) {
    const status =
      typeof (err as { status?: number })?.status === "number"
        ? (err as { status: number }).status
        : 500;
    const rawMsg = err instanceof Error ? err.message : "Upstream Gemini API error.";

    if (status === 401 || status === 403 || rawMsg.includes("API_KEY_INVALID")) {
      return NextResponse.json(
        {
          error:
            "Authentication with Gemini failed. Please verify the API key in Settings > Secrets.",
        },
        { status: 403 }
      );
    }
    if (status === 429 || rawMsg.includes("RESOURCE_EXHAUSTED")) {
      return NextResponse.json(
        {
          error:
            "Request limit reached. Please wait a moment and try again, or check quota in Settings > Secrets.",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      { error: `Assistant request failed: ${rawMsg}` },
      { status: 502 }
    );
  }
}
