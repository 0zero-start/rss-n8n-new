import { NextResponse, type NextRequest } from "next/server";
import { normalizeImageAsset } from "../../../../../../../assets/image-validation";
import { createConfiguredAssetStorage } from "../../../../../../../assets/storage";

type RouteContext = {
  params: Promise<{ id: string }>;
};

function jsonError(code: string, status: number) {
  return NextResponse.json(
    { error: { code, message: code, requestId: crypto.randomUUID() } },
    { status }
  );
}

export async function POST(request: NextRequest, context: RouteContext) {
  const { id: projectId } = await context.params;
  const formData = await request.formData();
  const file = formData.get("file");

  if (!(file instanceof File)) {
    return jsonError("ASSET_FILE_REQUIRED", 400);
  }

  const asset = await normalizeImageAsset(
    Buffer.from(await file.arrayBuffer())
  ).catch((error: unknown) => {
    if (error instanceof Error) return error;
    return new Error("IMAGE_INVALID");
  });

  if (asset instanceof Error) {
    return jsonError(asset.message, 422);
  }

  const storage = createConfiguredAssetStorage();
  if (storage) {
    await storage.put(asset);
  }

  return NextResponse.json(
    {
      projectId,
      asset: {
        stored: Boolean(storage),
        objectKey: asset.objectKey,
        sha256: asset.sha256,
        mime: asset.mime,
        width: asset.width,
        height: asset.height
      }
    },
    { status: 201 }
  );
}
