// api/chat.js — GPT phản hồi nhanh bằng streaming
import fetch from "node-fetch";

export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).send("Method Not Allowed");

  const { message, contextIndex } = req.body || {};
  if (!message) return res.status(400).json({ error: "No message provided" });

  const OPENAI_KEY = process.env.OPENAI_API_KEY;
  if (!OPENAI_KEY)
    return res.status(500).json({ error: "OPENAI_API_KEY not found" });

  // 🧩 Bộ câu hỏi phỏng vấn
  const QUESTIONS = [
    "Chào bạn, hôm nay bạn thế nào?",
    "Tôi thấy bạn thường đến họp hơi trễ vài phút. Bạn nghĩ sao về điều này?",
    "Tôi đã giúp bạn hoàn thành phần bài của bạn rồi đó.",
    "Cảm ơn bạn vì cuộc trao đổi hôm nay."
  ];

  const currentContext =
    QUESTIONS[Math.min(contextIndex || 0, QUESTIONS.length - 1)];

  // 🧠 Hướng dẫn hành vi chatbot
  const systemPrompt = `
  Bạn là Mỹ Tiên — một chuyên viên nhân sự chuyên nghiệp, giọng nữ nhẹ nhàng và thân thiện.
  Trả lời bằng **tiếng Việt**, ngắn gọn (1–2 câu), tự nhiên và đúng với nội dung người đối thoại nói.
  KHÔNG trả lời chung chung như "Tôi hiểu rồi" hay "Cảm ơn bạn đã chia sẻ".
  Hãy phản hồi phù hợp với **ngữ cảnh** và **cảm xúc** của người đối thoại.
  Nếu là câu hỏi cuối, hãy nói lời cảm ơn và tạm biệt tự nhiên.
  `;

  const userPrompt = `
  Câu hỏi hiện tại: "${currentContext}"
  Câu trả lời của ứng viên: "${message}"
  Hãy phản hồi một cách tự nhiên, thể hiện bạn hiểu rõ nội dung họ nói.
  `;

  try {
    // 🚀 Gọi OpenAI API với chế độ streaming
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${OPENAI_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model: "gpt-4o-mini", // nhanh và nhẹ
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ],
        temperature: 0.8,
        max_tokens: 120,
        stream: true // ⚡ bật
