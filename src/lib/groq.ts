import Groq from 'groq-sdk';
import type { GroqResponse } from '../types';

const groq = new Groq({
  apiKey: import.meta.env.VITE_GROQ_API_KEY,
});

export const generateTailoredContent = async (
  jobDescription: string,
  baseResume: string
): Promise<GroqResponse> => {
  if (!import.meta.env.VITE_GROQ_API_KEY) {
    throw new Error('Groq API key not configured');
  }

  const prompt = `You are a specialized AI component within an automated job application system. Your sole function is to generate application materials in a structured format. Your output will be parsed by a script, so accuracy and strict adherence to the specified format are critical.

Based on the provided [BASE_RESUME] and [JOB_DESCRIPTION], you must generate a valid JSON object.

The JSON object must contain the following three keys exactly:
1.  \`professionalSummary\`: A 2-3 sentence professional summary, tailored from the resume to perfectly match the key requirements of the job description.
2.  \`coverLetterBody\`: A concise and professional cover letter body (3 paragraphs maximum). It must directly connect the user's experience in the resume to the top 2-3 qualifications listed in the job description. Do not include a greeting or closing; provide only the body text.
3.  \`resumeBulletPoints\`: An array of 3-5 strings. Each string is a tailored bullet point that rephrases an accomplishment from the user's resume using keywords and metrics found in the job description.

Do not include any explanations, apologies, or text outside of the single, valid JSON object.

Here is the job description:
---
${jobDescription}
---

Here is my base resume:
---
${baseResume}
---`;

  try {
    const completion = await groq.chat.completions.create({
      messages: [
        {
          role: 'user',
          content: prompt,
        },
      ],
      model: 'llama-3.1-70b-versatile',
      temperature: 0.7,
      max_tokens: 2000,
    });

    const response = completion.choices[0]?.message?.content;
    if (!response) {
      throw new Error('No response from Groq API');
    }

    // Parse the JSON response
    const parsedResponse = JSON.parse(response) as GroqResponse;
    
    // Validate the response structure
    if (!parsedResponse.professionalSummary || 
        !parsedResponse.coverLetterBody || 
        !Array.isArray(parsedResponse.resumeBulletPoints)) {
      throw new Error('Invalid response structure from Groq API');
    }

    return parsedResponse;
  } catch (error) {
    console.error('Error generating tailored content:', error);
    throw new Error(`Failed to generate tailored content: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
};
