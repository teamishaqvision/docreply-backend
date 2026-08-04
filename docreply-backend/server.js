const express = require("express");
const cors = require("cors");
require("dotenv").config();
const { OpenAI } = require("openai");

const app = express();
app.use(cors());
app.use(express.json());

const groq = new OpenAI({
  apiKey: process.env.GROQ_API_KEY,
  baseURL: "https://api.groq.com/openai/v1",
});

app.post("/api/generate-reply", async (req, res) => {
  try {
    const { extractedText, tone } = req.body;
    if (!extractedText) {
      return res.status(400).json({ success: false, error: "Extracted text is required" });
    }
    const prompt = `You are an expert professional assistant. Based on the following document text, draft a professional reply using a "${tone || "Formal"}" tone. 

Document Text:
"""
${extractedText}
"""

Provide a clear, well-structured response that the user can directly use or copy.`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    const reply = completion.choices[0].message.content.trim();
    res.json({ success: true, reply });
  } catch (error) {
    console.error("Groq API Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
