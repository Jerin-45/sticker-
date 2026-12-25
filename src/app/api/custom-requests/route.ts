import { NextRequest, NextResponse } from "next/server";
import {
  calculateConfiguredCustomPosterPrice,
  customRequestSubmissionSchema,
  generateId,
  generateRequestNumber,
  type CustomRequest,
  type CustomRequestPosterItem,
} from "@/lib/shared";
import { savePersistentCustomRequest } from "@/lib/server/customRequestsStore";
import { isFirebaseAdminConfigured } from "@/lib/server/firebaseAdmin";
import { readPersistentStoreSettings } from "@/lib/server/settingsStore";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (
    process.env.NODE_ENV === "production" &&
    process.env.NEXT_PUBLIC_USE_MOCK_DATA !== "false" &&
    !isFirebaseAdminConfigured()
  ) {
    return NextResponse.json(
      {
        error:
          "Custom request persistence is unavailable until Firebase is configured.",
      },
      { status: 503 }
    );
  }

  try {
    const raw = await req.json();
    const parsed = customRequestSubmissionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ?? "Invalid custom request payload.",
        },
        { status: 400 }
      );
    }

    const storeSettings = await readPersistentStoreSettings();
    const maxBatch = Math.min(25, storeSettings.customPrinting.maxBatchImages || 10);
    if (parsed.data.items.length > maxBatch) {
      return NextResponse.json(
        { error: `Maximum ${maxBatch} poster images allowed per request.` },
        { status: 400 }
      );
    }

    const authoritativeItems: CustomRequestPosterItem[] = parsed.data.items.map(
      (entry, index) => {
        const spec = {
          ...entry.spec,
          sheetType: "Matte Art Sheet",
          gsm: "300 GSM",
          finish: "Matte Art Sheet",
        };
        const unitPrice = calculateConfiguredCustomPosterPrice(
          spec.size,
          spec.sheetType,
          spec.gsm,
          storeSettings.customPrinting
        );
        return {
          id: `item_${index + 1}_${generateId("pst")}`,
          spec,
          quantity: entry.quantity,
          unitPrice,
          lineTotal: unitPrice * entry.quantity,
        };
      }
    );

    const totalQuantity = authoritativeItems.reduce(
      (sum, item) => sum + item.quantity,
      0
    );
    const estimatedPrice = authoritativeItems.reduce(
      (sum, item) => sum + item.lineTotal,
      0
    );

    const now = new Date().toISOString();
    const request: CustomRequest = {
      id: generateId("creq"),
      requestNumber: generateRequestNumber(),
      customerName: parsed.data.customerName,
      customerEmail: parsed.data.customerEmail || "",
      customerPhone: parsed.data.whatsappNumber,
      whatsappNumber: parsed.data.whatsappNumber,
      kind: "poster",
      spec: authoritativeItems[0].spec,
      items: authoritativeItems,
      quantity: totalQuantity,
      estimatedPrice,
      status: "pending_review",
      createdAt: now,
      updatedAt: now,
      adminNotes: parsed.data.notes || undefined,
    };

    const saved = await savePersistentCustomRequest(request);
    return NextResponse.json({ ok: true, request: saved }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to submit custom request." },
      { status: 500 }
    );
  }
}
