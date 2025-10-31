// api/tts.js — FPT AI Text-to-Speech (giọng Ban Mai, tối ưu tốc độ)
const FPT_TTS_ENDPOINT = "https://api.fpt.ai/hmi/tts/v5";
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

export default async function handler(req, res) {
  if (req.method !== "POST")
    return res.status(405).send("Method Not Allowed");

  const { text } = req.body || {};
  if (!text || text.trim().length < 2)
    return res.status(400).json({ error: "No text provided" });

  const API_KEY = process.env.FPT_API_KEY;
  if (!API_KEY)
    return res.status(500).json({ error: "FPT_API_KEY not configured" });

  try {
    const headers = {
      "api_key": API_KEY,
      "voice": "banmai", // 👩 Giọng nữ miền Bắc
      "speed": "0",       // tốc độ bình thường
      "format": "mp3"
    };

    // 🚀 Gửi yêu cầu TTS đến FPT
    const ttsResp = await fetch(FPT_TTS_ENDPOINT, {
      method: "POST",
      headers,
      body: text
    });

    if (!ttsResp.ok) {
      const txt = await ttsResp.text().catch(() => "");
      console.error("❌ Lỗi FPT:", txt);
      return res.status(502).json({ error: "FPT request failed", detail: txt });
    }

    const data = await ttsResp.json().catch(() => null);
    const asyncUrl = data?.async || data?.message;
    if (!asyncUrl)
      return res.status(500).json({ error: "No async URL from FPT", data });

    // ⚡ Poll nhanh — chỉ tối đa 5 lần, mỗi lần cách 0.5s
    let audioResp = null;
    for (let i = 0; i < 5; i++) {
      await sleep(500);
      audioResp = await fetch(asyncUrl);
      if (audioResp.ok) break;
    }

    if (!audioResp || !audioResp.ok) {
      return res.status(202).json({
        message: "Audio not ready yet",
        asyncUrl
      });
    }

    // 🔊 Trả file âm thanh về frontend
    const buf = Buffer.from(await audioResp.arrayBuffer());
    res.setHeader("Content-Type", "audio/mpeg");
    res.send(buf);

  } catch (err) {
    console.error("💥 FPT TTS Error:", err);
    res.status(500).json({ error: err.message });
  }
}
