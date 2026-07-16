export const generateImageWithCloudflare = async (
  prompt: string,
  options: { aspectRatio?: string; width?: number; height?: number } = {},
): Promise<Buffer> => {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const modelName =
    process.env.CLOUDFLARE_IMAGE_MODEL ||
    "@cf/black-forest-labs/flux-1-schnell";

  if (!apiToken || !accountId) {
    throw new Error("Missing CLOUDFLARE_API_TOKEN or CLOUDFLARE_ACCOUNT_ID");
  }

  const width = options.width ?? 1024;
  const height = options.height ?? 1024;

  const payload: Record<string, unknown> = {
    prompt,
    width,
    height,
  };

  const response = await fetch(
    `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/${modelName}`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(
      `Cloudflare AI request failed: ${response.status} ${errorText}`,
    );
  }

  const data = (await response.json()) as any;

  const imageBase64 =
    data?.result?.image ?? data?.image ?? data?.result?.[0]?.image;

  if (!imageBase64) {
    throw new Error("Cloudflare AI response did not contain an image");
  }

  return Buffer.from(imageBase64, "base64");
};

export default { generateImageWithCloudflare };
