// Apify Actor: Summarize YouTube Video from Transcript
import { Actor } from 'apify';

import axios from 'axios';

// CONFIG: Set these as environment variables or input
const YOUTUBE_VIDEO_URL = process.env.YOUTUBE_VIDEO_URL || 'https://www.youtube.com/watch?v=XXXXX'; // Set dynamically
const OPENAI_API_KEY = process.env.OPENAI_API_KEY; // for summarization

Actor.main(async () => {
    const input = await Actor.getInput(); // { videoUrl: ... }
    const videoUrl = input?.videoUrl || YOUTUBE_VIDEO_URL;
    
    // STEP 1: Get transcript from Apify's YoutubeTranscript Actor (replace ACTOR_ID and TOKEN)
    const transcriptRes = await axios.post(
        'https://api.apify.com/v2/acts/ACTOR_ID/run-sync?token=APIFY_API_TOKEN',
        {
            "startUrls": [videoUrl]
        }
    );
    const transcript = transcriptRes.data.result?.transcriptText || '';
    
    if (!transcript) {
        throw new Error('No transcript found for video.');
    }
    
    // STEP 2: Summarize transcript with OpenAI (GPT)
    const completionRes = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
            model: "gpt-3.5-turbo", // or "gpt-4"
            messages: [
                { role: "system", content: "You are a helpful assistant that summarizes YouTube transcripts into concise, actionable insights." },
                { role: "user", content: transcript }
            ],
            max_tokens: 1024,
            temperature: 0.5,
        },
        {
            headers: {
                Authorization: `Bearer ${OPENAI_API_KEY}`,
            },
        }
    );
    const summary = completionRes.data.choices?.[0]?.message?.content || 'Summary not found.';
    
    // STEP 3: Output summary
    await Actor.pushData({ videoUrl, summary });
});
