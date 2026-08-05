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

// 1. Generate Reply Endpoint
app.post("/api/generate-reply", async (req, res) => {
  try {
    const { extractedText, tone, userName, designation, profile, language } = req.body;
    
    if (!extractedText) {
      return res.status(400).json({ success: false, error: "Extracted text is required" });
    }

    const senderName = userName && userName.trim() !== "" ? userName : (profile || "Authorized Signatory");
    const userTitle = designation && designation.trim() !== "" ? designation : "";
    const targetLanguage = language && language.trim() !== "" ? language : "English";

    const prompt = `You are an expert legal and professional assistant. Draft a formal and properly formatted professional reply/letter based on the following document text, using a "${tone || "Formal"}" tone and written in "${targetLanguage}" language. 

CRITICAL FORMATTING REQUIREMENTS:
1. Include a proper professional letter structure with placeholders or details for Subject, Date, and Salutation.
2. The tone must be strictly professional, polite, and legally sound.
3. At the very end of the letter, you MUST format the sign-off cleanly on the right side with the following exact details:
   - "Sincerely," or "Yours faithfully,"
   - Signature space (leave a line break)
   - Name: ${senderName}
   - Designation: ${userTitle}

Document Text:
"""
${extractedText}
"""

Provide a clean, well-structured response ready to be copied, shared, or exported.`;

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

// 2. Refine / Tweak Reply Endpoint (For Chat with Draft feature)
app.post("/api/refine-reply", async (req, res) => {
  try {
    const { currentReply, instruction, tone, language, userName, designation } = req.body;
    
    if (!currentReply || !instruction) {
      return res.status(400).json({ success: false, error: "Current reply and instruction are required" });
    }

    const senderName = userName || "Authorized Signatory";
    const userTitle = designation || "";
    const targetLanguage = language || "English";

    const prompt = `You are an expert legal and professional assistant. 
Here is an existing professional letter/reply written in "${targetLanguage}":
"""
${currentReply}
"""

The user wants the following modification or tweak applied to this letter:
" ${instruction} "

Please rewrite/modify the letter incorporating this instruction while maintaining a "${tone || "Formal"}" tone, the proper professional structure, and the right-aligned signature block for Name: ${senderName} and Designation: ${userTitle}. Output only the revised letter.`;

    const completion = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [{ role: "user", content: prompt }],
      temperature: 0.7,
    });

    const reply = completion.choices[0].message.content.trim();
    res.json({ success: true, reply });
  } catch (error) {
    console.error("Groq Refine API Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});
