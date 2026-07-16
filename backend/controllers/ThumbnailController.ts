import { Request, Response } from "express";
import Thumbnail from "../models/Thumbnail.js";
import { generateImageWithCloudflare } from "../configs/ai.js";
import path from "path";
import fs from "fs";
import { v2 as cloudinary } from "cloudinary";

const stylePrompts = {
  "Bold & Graphic":
    "a bold, high-impact thumbnail with oversized typography, strong focal subject, dramatic lighting, vibrant contrast, cinematic composition, and a premium click-worthy design that feels energetic and professional",
  "Tech/Futuristic":
    "a sleek futuristic thumbnail featuring glowing UI elements, neon accents, modern cyber-tech aesthetics, sharp lighting, high-tech visual motifs, and a polished sci-fi atmosphere",
  Minimalist:
    "a clean minimalist thumbnail with a simple composition, strong negative space, limited color palette, clear focal point, modern flat design, and an elegant uncluttered layout",
  Photorealistic:
    "a photorealistic thumbnail with cinematic lighting, realistic textures, natural skin tones, authentic human emotion, shallow depth of field, and a lifestyle-style composition that feels immersive",
  Illustrated:
    "a vibrant illustrated thumbnail with stylized characters, bold outlines, rich colors, playful or dramatic visual storytelling, artistic texture, and a polished digital-art look",
};

const colorSchemeDescriptions = {
  vibrant:
    "a vibrant and energetic palette with high saturation, bold contrast, striking warm-cool color balance, and an eye-catching visual punch",
  sunset:
    "a cinematic sunset palette with orange, pink, and purple gradients, warm glow, soft shadows, and a premium editorial mood",
  forest:
    "a rich forest palette with earthy greens, deep natural tones, organic textures, calm depth, and a refreshing outdoor atmosphere",
  neon: "a neon-lit palette with electric blue and pink highlights, glowing accents, cyberpunk energy, and high-contrast drama",
  purple:
    "a purple-dominant palette with magenta and violet tones, modern elegance, stylish contrast, and a luxurious mood",
  monochrome:
    "a monochrome palette with black, white, and grayscale tones, dramatic contrast, timeless sophistication, and striking simplicity",
  ocean:
    "an ocean-inspired palette with cool blue and teal tones, crisp highlights, refreshing depth, and a clean aquatic mood",
  pastel:
    "a soft pastel palette with low saturation, gentle tones, airy gradients, and a calm, friendly, approachable feel",
};
export const generateThumbnail = async (req: Request, res: Response) => {
  try {
    const { userId } = req.session;
    const {
      title,
      prompt: user_prompt,
      style,
      aspect_ratio,
      color_scheme,
      text_overlay,
    } = req.body;

    const thumbnail = await Thumbnail.create({
      userId,
      title,
      prompt_used: user_prompt,
      user_prompt,
      style,
      aspect_ratio,
      color_scheme,
      text_overlay,
      isGenerating: true,
    });

    const aspectRatio = aspect_ratio || "16:9";

    let prompt = `Create a ${stylePrompts[style as keyof typeof stylePrompts]} for: "${title}" `;

    if (color_scheme) {
      prompt += `Use a ${colorSchemeDescriptions[color_scheme as keyof typeof colorSchemeDescriptions]} color scheme. `;
    }

    if (user_prompt) {
      prompt += `Additional details: ${user_prompt} `;
    }

    prompt += `The Thumbnail should be ${aspect_ratio}, visually stunning, and
        designed to maximize click-through rate. Make it bold, professional, and 
        impossibale to ignore`;

    // Generate the image using Cloudflare Workers AI
    const finalBuffer = await generateImageWithCloudflare(prompt, {
      aspectRatio,
      width: 1024,
      height: 1024,
    });

    const filename = `final-output-${Date.now()}.png`;
    const filepath = path.join("/tmp/images", filename);

    // Create the directory if not exists

    fs.mkdirSync("/tmp/images", { recursive: true });

    // Write the final image to the file
    fs.writeFileSync(filepath, finalBuffer!);

    const uploadResult = await cloudinary.uploader.upload(filepath, {
      resource_type: "image",
    });

    thumbnail.image_url = uploadResult.secure_url;
    thumbnail.isGenerating = false;

    await thumbnail.save();

    res.json({ message: "Thumbnail generated successfully", thumbnail });

    //remove image file from disk
    fs.unlinkSync(filepath);
  } catch (error: any) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};

// Controller to delete a thumbnail
export const deleteThumbnail = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { userId } = req.session;

    await Thumbnail.findOneAndDelete({ _id: id, userId: userId });

    res.json({ message: "Thumbnail deleted successfully" });
  } catch (error: any) {
    console.log(error);
    res.status(500).json({ message: error.message });
  }
};
