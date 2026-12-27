// OpenAI wrapper with graceful template fallback when no API key is configured.

type ContentType = "CAPTION" | "BLOG" | "AD_COPY" | "COMMUNITY";

const FALLBACKS: Record<ContentType, (topic: string, platform?: string) => string> = {
  CAPTION: (topic, platform) =>
    `🌿 ${topic}\n\nYour health is our priority! Visit us for genuine medicines at the best prices. Free home delivery on orders above ₹499.\n\n#Pharmacy #HealthFirst #${(platform || "Health").replace(/\s/g, "")} #Wellness`,
  BLOG: (topic) =>
    `# ${topic}\n\n## Introduction\n${topic} is an important aspect of everyday healthcare. In this article we explore its benefits, safe usage and tips to get the most out of it.\n\n## Key Points\n- Always consult a doctor or pharmacist before starting any medication.\n- Store medicines in a cool, dry place away from direct sunlight.\n- Check expiry dates before purchase.\n\n*This content is for informational purposes only.*`,
  AD_COPY: (topic) =>
    `Headline: Trusted Pharmacy for ${topic}\n\nDescription: Genuine medicines, fast delivery, expert pharmacist advice. Order online or visit your nearest store today!`,
  COMMUNITY: (topic) =>
    `Question: ${topic} - what's the best approach?\n\nHelpful answer: Great question! Generally it's best to consult a qualified pharmacist or doctor. Key factors include dosage, frequency, and any existing conditions. Always check for drug interactions before combining medicines.`,
};

export async function generateContent(
  type: ContentType,
  topic: string,
  platform?: string
): Promise<{ content: string; ai: boolean }> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { content: FALLBACKS[type](topic, platform), ai: false };
  }
  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a marketing copywriter for an Indian retail pharmacy. Write accurate, compliant, professional content. Never make medical claims beyond general wellness advice.",
          },
          {
            role: "user",
            content: `Create ${type} content about: ${topic}${platform ? ` for platform: ${platform}` : ""}`,
          },
        ],
        max_tokens: 800,
        temperature: 0.7,
      }),
    });
    if (!res.ok) throw new Error(`OpenAI ${res.status}`);
    const data = await res.json();
    return { content: data.choices[0].message.content.trim(), ai: true };
  } catch {
    return { content: FALLBACKS[type](topic, platform), ai: false };
  }
}
