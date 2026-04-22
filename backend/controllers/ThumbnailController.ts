import { Request, Response } from 'express';
import Thumbnail from '../models/Thumbnail.js';
import { GenerateContentConfig, HarmBlockThreshold, HarmCategory } from '@google/genai';
import ai from '../configs/ai.js';
import path from 'path';
import fs from 'fs';
import {v2 as cloudinary} from 'cloudinary';

const stylePrompts = {
    'Bold & Graphic': 'eye-catching thumbnail, bold typography, vibrant colors, expressive facial reaction, dramatic lighting, high contrast, click-worthy composition, professional style',
    'Tech/Futuristic': 'futuristic thumbnail, sleek modern design, digital UI elements, glowing accents, holographic effects, cyber-tech aesthetic, sharp lighting, high-tech atmosphere',
    'Minimalist': 'minimalist thumbnail, clean layout, simple shapes, limited color palette, plenty of negative space, modern flat design, clear focal point',
    'Photorealistic': 'photorealistic thumbnail, ultra-realistic lighting, natural skin tones, candid moment, DSLR-style photography, lifestyle realism, shallow depth of field',
    'Illustrated': 'illustrated thumbnail, custom digital illustration, stylized characters, bold outlines, vibrant colors, creative cartoon or vector art style',
}

const colorSchemeDescriptions = {
    vibrant: 'vibrant and energetic colors, high saturation, bold contrasts, eye-catching palette',
    sunset: 'warm sunset tones, orange pink and purple hues, soft gradients, cinematic glow',
    forest: 'natural green tones, earthy colors, calm and organic palette, fresh atmosphere',
    neon: 'neon glow effects, electric blues and pinks, cyberpunk lighting, high contrast glow',
    purple: 'purple-dominant color palette, magenta and violet tones, modern and stylish mood',
    monochrome: 'black and white color scheme, high contrast, dramatic lighting, timeless aesthetic',
    ocean: 'cool blue and teal tones, aquatic color palette, fresh and clean atmosphere',
    pastel: 'soft pastel colors, low saturation, gentle tones, calm and friendly aesthetic',
}
export const generateThumbnail = async (req: Request, res: Response) => {
    try {
        
        const { userId } = req.session;
        const {title, prompt: user_prompt, style, aspect_ratio, color_scheme, text_overlay} = req.body;

        const thumbnail = await Thumbnail.create({
            userId,
            title,
            prompt_used: user_prompt,
            user_prompt,
            style,
            aspect_ratio,
            color_scheme,
            text_overlay,
            isGenerating: true
        })

        const model = 'gemini-3-pro-image-preview';
        const generationConfig: GenerateContentConfig = {
            maxOutputTokens: 32768,
            temperature: 1,
            topP: 0.95,
            responseModalities: ['IMAGE'],
            imageConfig: {
                aspectRatio: aspect_ratio || '16:9',
                imageSize: '1k'
            },
            safetySettings: [
                { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.OFF},
                { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.OFF},
                { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.OFF},
                { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.OFF}
            ]
        }
        
        let prompt = `Create a ${stylePrompts[style as keyof typeof stylePrompts]} for: "${title}" `;

        if(color_scheme) {
            prompt += `Use a ${colorSchemeDescriptions[color_scheme as keyof typeof colorSchemeDescriptions]} color scheme. `
        }

        if(user_prompt) {
            prompt += `Additional details: ${user_prompt} `
        }

        prompt += `The Thumbnail should be ${aspect_ratio}, visually stunning, and
        designed to maximize click-through rate. Make it bold, professional, and 
        impossibale to ignore`;

        // Generate the image using AI Models

        const response: any = await ai.models.generateContent({
            model,
            contents: [prompt],
            config: generationConfig
        })

        // Check if the response is valid

        if(!response?.candidates[0]?.content?.parts){
            throw new Error('Unexpected response');
        }

        const parts = response.candidates[0].content.parts;

        let finalBuffer: Buffer | null = null;

        for (const part of parts) {
            const inlineData = part.inlineData;
            if (!inlineData) continue;

            const data = inlineData.data;

            if (typeof data === 'string') {
                // base64 string
                finalBuffer = Buffer.from(data, 'base64');
            } 
            else if (Buffer.isBuffer(data)) {
                // already a Buffer
                finalBuffer = data;
            }
            else if (data instanceof Uint8Array) {
                // binary Uint8Array
                finalBuffer = Buffer.from(data);
            } 
            else if (data?.data instanceof Uint8Array) {
                // wrapped binary
                finalBuffer = Buffer.from(data.data);
            }
            else if (typeof data === 'object' && data !== null) {
                // Handle plain object with potential buffer data
                if (data._buf && data._buf instanceof Uint8Array) {
                    finalBuffer = Buffer.from(data._buf);
                } else if (Array.isArray(data)) {
                    finalBuffer = Buffer.from(data);
                } else {
                    // Try to convert object to Uint8Array
                    console.log('Unexpected data format:', typeof data, data);
                    const values = Object.values(data);
                    if (values.length > 0 && typeof values[0] === 'number') {
                        finalBuffer = Buffer.from(Object.values(data) as number[]);
                    }
                }
            }
            
            if (finalBuffer) break; // Found valid data, exit loop
        }

        const filename = `final-output-${Date.now()}.png`;
        const filepath = path.join('/tmp/images', filename);

        // Create the directory if not exists

        fs.mkdirSync('/tmp/images', { recursive: true });

        // Write the final image to the file
        fs.writeFileSync(filepath, finalBuffer!);

        const uploadResult = await cloudinary.uploader.upload(filepath, {resource_type: "image"});

        thumbnail.image_url = uploadResult.secure_url;
        thumbnail.isGenerating = false;
        
        await thumbnail.save();

        res.json({ message: 'Thumbnail generated successfully', thumbnail });

        //remove image file from disk
        fs.unlinkSync(filepath);

    } catch (error: any) {
        console.log(error);
        res.status(500).json({ message: error.message });
    }
}

// Controller to delete a thumbnail
export const deleteThumbnail = async (req: Request, res: Response) => {
    try {

        const { id } = req.params;
        const { userId } = req.session;

        await Thumbnail.findOneAndDelete({_id: id, userId: userId});

        res.json({ message: 'Thumbnail deleted successfully' });
        
    } catch (error: any) {
        console.log(error);
        res.status(500).json({ message: error.message });
        
    }

}