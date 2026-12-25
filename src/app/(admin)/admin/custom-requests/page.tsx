"use client";

import { AdminDrawer } from "@/components/admin/AdminDrawer";

import React, { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Eye,
  MessageCircle,
  RefreshCw,
  X,
  XCircle,
} from "lucide-react";
import { collection, onSnapshot, orderBy, query } from "firebase/firestore";
import {
  buildCustomPaymentLink,
  COLLECTIONS,
  getFirebaseClient,
  getServices,
  sendWhatsAppNotification,
} from "@/lib/firebase";
import {
  CUSTOM_REQUEST_TRANSITIONS,
  formatINR,
  formatShortDate,
  getCustomRequestStatusMeta,
  type CustomDesignSpec,
  type CustomRequest,
  type CustomRequestStatus,
} from "@/lib/shared";

function drawRotatedCropToCanvas(
  img: HTMLImageElement,
  crop: CustomDesignSpec["cropCoordinates"],
  targetCanvas: HTMLCanvasElement,
  isCircle: boolean
) {
  const ctx = targetCanvas.getContext("2d");
  if (!ctx) return;
  const w = targetCanvas.width;
  const h = targetCanvas.height;
  ctx.clearRect(0, 0, w, h);
  if (isCircle) {
    ctx.beginPath();
    ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();
  }
  const rotation = crop?.rotation ?? 0;
  if (rotation !== 0) {
    const rotRad = (rotation * Math.PI) / 180;
    const nw = img.naturalWidth || 1200;
    const nh = img.naturalHeight || 1600;
    const bW = Math.max(1, Math.round(Math.abs(Math.cos(rotRad) * nw) + Math.abs(Math.sin(rotRad) * nh)));
    const bH = Math.max(1, Math.round(Math.abs(Math.sin(rotRad) * nw) + Math.abs(Math.cos(rotRad) * nh)));
    const temp = document.createElement("canvas");
    temp.width = bW;
    temp.height = bH;
    const tctx = temp.getContext("2d");
    if (tctx) {
      tctx.translate(bW / 2, bH / 2);
      tctx.rotate(rotRad);
      tctx.translate(-nw / 2, -nh / 2);
      tctx.drawImage(img, 0, 0);
      if (crop && crop.width > 0 && crop.height > 0) {
        ctx.drawImage(temp, crop.x, crop.y, crop.width, crop.height, 0, 0, w, h);
      } else {
        ctx.drawImage(temp, 0, 0, w, h);
      }
      return;
    }
  }
  if (crop && crop.width > 0 && crop.height > 0) {
    ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, w, h);
  } else {
    ctx.drawImage(img, 0, 0, w, h);
  }
}

function CroppedPreviewCanvas({ request }: { request: CustomRequest }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const src = request.spec.originalImageUrl || request.spec.imageUrl;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const crop = request.spec.cropCoordinates;
      const aspect = crop?.aspectRatio ?? (request.spec.orientation === "landscape" ? 1.414 : 0.707);
      const w = 220;
      const h = Math.round(w / aspect);
      canvas.width = w;
      canvas.height = h;
      drawRotatedCropToCanvas(img, crop, canvas, request.spec.shape === "circle");
    };
    img.src = src;
  }, [request]);

  return (
    <canvas
      ref={canvasRef}
      className="max-h-56 w-auto rounded-xl border border-[#E5E5E5] bg-[#FFFFFF]"
    />
  );
}

export default function AdminCustomRequestsPage() {
  const services = getServices();
  const [requests, setRequests] = useState<CustomRequest[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selected, setSelected] = useState<CustomRequest | null>(null);

  // Editable admin fields
  const [finalPrice, setFinalPrice] = useState("");
  const [shippingFee, setShippingFee] = useState("");
  const [adminNotes, setAdminNotes] = useState("");
  const [reasonInput, setReasonInput] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await fetch("/api/admin/custom-requests", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as { requests?: CustomRequest[] };
        if (Array.isArray(data.requests)) {
          setRequests(data.requests);
          return;
        }
      }
    } catch {
      // fallback to client service
    }
    services.customRequests.listRequests().then(setRequests).catch(() => {});
  };

  useEffect(() => {
    void load();
    const client = getFirebaseClient();
    let unsubscribe: (() => void) | undefined;
    if (client && services.mode === "firebase") {
      try {
        const q = query(
          collection(client.db, COLLECTIONS.customRequests),
          orderBy("createdAt", "desc")
        );
        unsubscribe = onSnapshot(q, (snap) => {
          const live = snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<CustomRequest, "id">),
          }));
          setRequests(live);
        });
      } catch {
        // Fallback to interval refresh
      }
    }
    const timer = window.setInterval(() => {
      void load();
    }, 10000);
    return () => {
      unsubscribe?.();
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openDetail = (req: CustomRequest) => {
    setSelected(req);
    setFinalPrice(String(req.finalPrice ?? req.estimatedPrice));
    setShippingFee(String(req.shippingFee ?? 0));
    setAdminNotes(req.adminNotes ?? "");
    setReasonInput(req.rejectionReason ?? "");
    setActionMsg(null);
  };

  const visible =
    statusFilter === "all"
      ? requests
      : requests.filter((r) => r.status === statusFilter);

  const patchRequestOnServer = async (
    id: string,
    payload: {
      status: CustomRequestStatus;
      finalPrice: number;
      shippingFee: number;
      adminNotes?: string;
      rejectionReason?: string;
    }
  ): Promise<CustomRequest> => {
    const res = await fetch(`/api/admin/custom-requests/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = (await res.json()) as { request: CustomRequest };
      return data.request;
    }
    if (res.status === 404) {
      return services.customRequests.updateRequestStatus(id, payload.status, payload);
    }
    const err = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(err.error || "Could not update custom request.");
  };

  const handleTransition = async (
    nextStatus: CustomRequestStatus,
    extraReason?: string
  ) => {
    if (!selected) return;
    setActionMsg(null);
    try {
      const updated = await patchRequestOnServer(selected.id, {
        status: nextStatus,
        finalPrice: Number(finalPrice) || selected.estimatedPrice,
        shippingFee: Math.max(0, Number(shippingFee) || 0),
        adminNotes: adminNotes.trim() || undefined,
        rejectionReason: extraReason ?? (reasonInput.trim() || undefined),
      });
      setSelected(updated);
      void load();
      setActionMsg(`Status updated to ${getCustomRequestStatusMeta(updated.status).label}.`);
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Invalid status transition.");
    }
  };

  const handleApproveAndGenerateLink = async () => {
    if (!selected) return;
    try {
      let current = selected;
      if (current.status !== "approved" && current.status !== "awaiting_payment") {
        current = await patchRequestOnServer(current.id, {
          status: "approved",
          finalPrice: Number(finalPrice) || current.estimatedPrice,
          shippingFee: Math.max(0, Number(shippingFee) || 0),
          adminNotes: adminNotes.trim() || undefined,
        });
      }
      if (current.status === "approved") {
        current = await patchRequestOnServer(current.id, {
          status: "awaiting_payment",
          finalPrice: Number(finalPrice) || current.estimatedPrice,
          shippingFee: Math.max(0, Number(shippingFee) || 0),
          adminNotes: adminNotes.trim() || undefined,
        });
      }
      setSelected(current);
      void load();
      setActionMsg("Request approved & secure customer payment link generated.");
    } catch (err) {
      setActionMsg(err instanceof Error ? err.message : "Could not approve request.");
    }
  };

  const resolvePrivateArtworkUrl = async (
    spec: CustomDesignSpec,
    forDownload = false
  ): Promise<string> => {
    if (spec.cloudinaryPublicId && !spec.cloudinaryPublicId.startsWith("demo_")) {
      try {
        const res = await fetch("/api/cloudinary/private-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ publicId: spec.cloudinaryPublicId }),
        });
        if (res.ok) {
          const data = (await res.json()) as {
            signedUrl?: string;
            downloadUrl?: string;
          };
          if (forDownload && data.downloadUrl) return data.downloadUrl;
          if (data.signedUrl) return data.signedUrl;
        }
      } catch {
        // Fallback below
      }
    }
    return spec.originalImageUrl || spec.imageUrl;
  };

  const handlePreviewSpec = async (spec: CustomDesignSpec) => {
    const url = await resolvePrivateArtworkUrl(spec, false);
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleDownloadSpec = async (req: CustomRequest, spec: CustomDesignSpec) => {
    const url = await resolvePrivateArtworkUrl(spec, true);
    const a = document.createElement("a");
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.download = `${req.requestNumber}-original-${spec.fileName}`;
    a.click();
  };

  const handleDownloadOriginal = (req: CustomRequest) => {
    void handleDownloadSpec(req, req.spec);
  };

  const handleDownloadCroppedPrintReady = (req: CustomRequest) => {
    const url = req.spec.originalImageUrl || req.spec.imageUrl;
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const crop = req.spec.cropCoordinates;
      const outW = crop?.width ? Math.round(crop.width) : img.naturalWidth || 1200;
      const outH = crop?.height ? Math.round(crop.height) : img.naturalHeight || 1600;
      const offscreen = document.createElement("canvas");
      offscreen.width = outW;
      offscreen.height = outH;
      const ctx = offscreen.getContext("2d");
      if (!ctx) return;
      if (req.spec.shape === "circle") {
        ctx.beginPath();
        ctx.arc(outW / 2, outH / 2, Math.min(outW, outH) / 2, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
      }
      if (crop && crop.width > 0 && crop.height > 0) {
        ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, outW, outH);
      } else {
        ctx.drawImage(img, 0, 0, outW, outH);
      }
      const dataUrl = offscreen.toDataURL("image/png");
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `${req.requestNumber}-print-ready.png`;
      a.click();
    };
    img.src = url;
  };

  const handleSendWhatsApp = async (
    event: "custom_approved" | "custom_revision_required" | "custom_rejected"
  ) => {
    if (!selected) return;
    const res = await sendWhatsAppNotification(event, selected);
    if (res.dispatchedVia === "wa_me_deep_link") {
      window.open(res.deepLinkUrl, "_blank", "noopener,noreferrer");
    }
    setActionMsg(
      res.dispatchedVia === "whatsapp_cloud_api"
        ? "WhatsApp notification sent via Cloud API."
        : "Opened pre-filled WhatsApp approval message."
    );
  };

  const allowedNext = selected ? CUSTOM_REQUEST_TRANSITIONS[selected.status] ?? [] : [];

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-[#111111] mb-1">
          Custom Studio Workflow
        </p>
        <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#111111]">
          Custom Poster &amp; Sticker Requests ({requests.length})
        </h1>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: "All" },
          { id: "pending_review", label: "Pending Review" },
          { id: "awaiting_payment", label: "Awaiting Payment" },
          { id: "payment_verification", label: "Payment Verification" },
          { id: "payment_confirmed", label: "Payment Confirmed" },
          { id: "printing", label: "Printing" },
          { id: "packed", label: "Packed" },
          { id: "shipped", label: "Shipped" },
          { id: "delivered", label: "Delivered" },
          { id: "completed", label: "Completed" },
          { id: "revision_required", label: "Revision Required" },
          { id: "rejected", label: "Rejected" },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setStatusFilter(f.id)}
            aria-pressed={statusFilter === f.id}
            className={`rounded-xl min-h-[44px] px-3.5 py-2 text-xs font-semibold border transition-colors ${
              statusFilter === f.id
                ? "bg-[#111111] text-white border-[#111111]"
                : "bg-white border-[#E5E5E5] text-[#111111] hover:border-[#111111]"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Mobile Card List */}
      <div className="md:hidden space-y-3">
        {visible.map((req) => {
          const meta = getCustomRequestStatusMeta(req.status);
          return (
            <div
              key={`mob_${req.id}`}
              className="rounded-2xl border border-[#E5E5E5] bg-white p-4 space-y-3"
            >
              <div className="flex items-start gap-3">
                <img
                  src={req.spec.imageUrl}
                  alt={req.requestNumber}
                  className="h-16 w-12 rounded-lg object-cover border border-[#E5E5E5] shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono font-bold text-xs">{req.requestNumber}</span>
                    <span className={`rounded-full text-[10px] font-semibold px-2 py-0.5 border ${meta.colorClass}`}>
                      {meta.label}
                    </span>
                  </div>
                  <p className="font-semibold text-sm mt-0.5 truncate">{req.customerName}</p>
                  <p className="text-xs text-[#6B6B6B] capitalize">
                    {req.kind} · {req.spec.size} · {req.spec.effectiveDpi ?? 300} DPI
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => openDetail(req)}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] text-white py-2.5 text-xs font-semibold"
              >
                <Eye className="w-3.5 h-3.5" /> Inspect &amp; Review
              </button>
            </div>
          );
        })}
      </div>

      {/* Desktop Requests Table */}
      <div className="hidden md:block rounded-2xl border border-[#E5E5E5] bg-white overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-[#FFFFFF] border-b border-[#E5E5E5] text-xs font-semibold text-[#6B6B6B]">
            <tr>
              <th className="px-5 py-3">Request ID</th>
              <th className="px-5 py-3">Customer &amp; WhatsApp</th>
              <th className="px-5 py-3">Spec</th>
              <th className="px-5 py-3">Print DPI</th>
              <th className="px-5 py-3">Submitted</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E5E5]">
            {visible.map((req) => {
              const meta = getCustomRequestStatusMeta(req.status);
              return (
                <tr key={req.id} className="hover:bg-[#FFFFFF]/60">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <img
                        src={req.spec.imageUrl}
                        alt={req.requestNumber}
                        className="h-12 w-10 rounded-lg object-cover border border-[#E5E5E5] shrink-0"
                      />
                      <span className="font-mono font-bold text-xs">{req.requestNumber}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <p className="font-semibold">{req.customerName}</p>
                    <p className="text-xs text-[#6B6B6B]">
                      {req.whatsappNumber || req.customerPhone}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    <p className="font-semibold capitalize">
                      {req.kind} · {req.spec.size}
                    </p>
                    <p className="text-[#6B6B6B]">
                      {req.spec.finish} · Qty {req.quantity}
                    </p>
                  </td>
                  <td className="px-5 py-3.5 text-xs">
                    {req.spec.effectiveDpi ? (
                      <span
                        className={`font-mono font-semibold ${
                          req.spec.effectiveDpi >= 300 ? "text-[#111111]" : "text-[#111111]"
                        }`}
                      >
                        {req.spec.effectiveDpi} DPI
                      </span>
                    ) : (
                      <span className="text-[#6B6B6B]">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-xs text-[#6B6B6B]">
                    {formatShortDate(req.createdAt)}
                  </td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`rounded-full text-[11px] font-semibold px-2.5 py-0.5 border ${meta.colorClass}`}
                    >
                      {meta.label}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => openDetail(req)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#111111] text-white px-3.5 py-2 text-xs font-semibold hover:bg-[#FFD600] transition-colors"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Full Request Detail Drawer */}
      {selected && (
        <AdminDrawer label="Custom request details" onClose={() => setSelected(null)} className="w-full max-w-2xl bg-white text-[#111111]">
          <div className="admin-drawer-content min-w-0 p-3 min-[360px]:p-4 sm:p-8 space-y-6">
            <div className="sticky top-0 z-10 flex items-start justify-between gap-2 bg-white border-b border-[#E5E5E5] py-3">
              <div className="min-w-0 break-words">
                <p className="text-xs font-semibold uppercase text-[#111111]">
                  {selected.kind} Custom Request
                </p>
                <h2 className="font-display font-bold text-2xl">
                  {selected.requestNumber} · {selected.customerName}
                </h2>
                <p className="text-xs text-[#6B6B6B] mt-0.5">
                  WhatsApp: {selected.whatsappNumber || selected.customerPhone} · Submitted{" "}
                  {formatShortDate(selected.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center hover:bg-[#F7F7F7]"
                data-drawer-close
                aria-label="Close drawer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Multi-Image Batch Items (when submitted via /customize multi-poster studio) */}
            {selected.items && selected.items.length > 0 && (
              <div className="space-y-3">
                <p className="text-xs font-semibold text-[#111111]">
                  Submitted Artwork Batch ({selected.items.length} image
                  {selected.items.length > 1 ? "s" : ""})
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {selected.items.map((item, idx) => (
                    <div
                      key={item.id || idx}
                      className="rounded-xl border border-[#E5E5E5] bg-white p-3 space-y-2.5 text-xs"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={item.spec.imageUrl}
                          alt={item.spec.fileName}
                          className="h-16 w-14 rounded-lg object-contain border border-[#E5E5E5] bg-[#FAF9F6] shrink-0"
                        />
                        <div className="flex-1 min-w-0 space-y-0.5">
                          <p className="font-bold truncate">
                            #{idx + 1} · {item.spec.fileName}
                          </p>
                          <p className="text-[#6B6B6B]">
                            Size: {item.spec.size} · {item.spec.sheetType || item.spec.finish}
                            {item.spec.gsm ? ` · ${item.spec.gsm}` : ""}
                          </p>
                          <p className="text-[#6B6B6B]">
                            {item.spec.orientation || "landscape"} ·{" "}
                            {item.spec.fitMode === "fit-with-border"
                              ? "White Border"
                              : "Edge-to-Edge"}{" "}
                            · Qty {item.quantity} · {formatINR(item.lineTotal)}
                          </p>
                          {item.spec.cloudinaryPublicId && (
                            <p className="font-mono text-[10px] text-[#6B6B6B] truncate">
                              ID: {item.spec.cloudinaryPublicId}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void handlePreviewSpec(item.spec)}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-[#E5E5E5] bg-white py-1.5 text-[11px] font-semibold hover:border-[#111111]"
                        >
                          <Eye className="w-3 h-3" /> Preview Original
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDownloadSpec(selected, item.spec)}
                          className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[#111111] text-white py-1.5 text-[11px] font-semibold hover:bg-[#FFD600] hover:text-[#111111]"
                        >
                          <Download className="w-3 h-3" /> Download
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Original & Cropped Previews + Secure Downloads */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#111111]">Original Uploaded Image</p>
                <img
                  src={selected.spec.originalImageUrl || selected.spec.imageUrl}
                  alt="Original upload"
                  className="max-h-56 w-auto rounded-xl border border-[#E5E5E5] bg-white"
                />
                <button
                  type="button"
                  onClick={() => handleDownloadOriginal(selected)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#111111] bg-white py-2 text-xs font-semibold hover:bg-[#111111] hover:text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Download Original
                </button>
              </div>

              <div className="rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 space-y-3">
                <p className="text-xs font-semibold text-[#111111]">Cropped Print Preview</p>
                <CroppedPreviewCanvas request={selected} />
                <button
                  type="button"
                  onClick={() => handleDownloadCroppedPrintReady(selected)}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#111111] text-white py-2 text-xs font-semibold hover:bg-[#FFD600] transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Generate &amp; Download Print PNG
                </button>
              </div>
            </div>

            {/* Technical Specs */}
            <div className="rounded-2xl border border-[#E5E5E5] bg-[#FFFFFF] p-4 grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <span className="text-[#6B6B6B] block">Dimensions</span>
                <strong className="text-[#111111]">
                  {selected.spec.size} {selected.spec.orientation ? `(${selected.spec.orientation})` : ""}
                </strong>
              </div>
              <div>
                <span className="text-[#6B6B6B] block">Finish &amp; Qty</span>
                <strong className="text-[#111111] capitalize">
                  {selected.spec.finish} · {selected.quantity} pcs
                </strong>
              </div>
              <div>
                <span className="text-[#6B6B6B] block">Original Pixels</span>
                <strong className="font-mono text-[#111111]">
                  {selected.spec.originalWidthPx
                    ? `${selected.spec.originalWidthPx}×${selected.spec.originalHeightPx}`
                    : "Standard"}
                </strong>
              </div>
              <div>
                <span className="text-[#6B6B6B] block">Effective Print DPI</span>
                <strong className="font-mono text-[#111111]">
                  {selected.spec.effectiveDpi ?? 300} DPI
                </strong>
              </div>
              <div>
                <span className="text-[#6B6B6B] block">Quality Check</span>
                <strong className="inline-flex items-center gap-1 text-[#111111]">
                  {selected.spec.qualityTier === "review_flagged" ? (
                    <>
                      <AlertTriangle className="w-3.5 h-3.5 text-[#111111]" /> Flagged
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#111111]" /> Validated
                    </>
                  )}
                </strong>
              </div>
              <div>
                <span className="text-[#6B6B6B] block">Status</span>
                <strong>{getCustomRequestStatusMeta(selected.status).label}</strong>
              </div>
            </div>

            {selected.spec.notes && (
              <div className="rounded-xl border border-[#E5E5E5] bg-white p-3.5 text-xs">
                <span className="font-semibold text-[#111111] block mb-1">
                  Customer Instructions
                </span>
                <p className="text-[#6B6B6B]">{selected.spec.notes}</p>
              </div>
            )}

            {/* Pricing & Admin Notes */}
            <div className="rounded-2xl border border-[#E5E5E5] bg-white p-5 space-y-4">
              <h3 className="font-display font-bold text-base">
                Pricing, Notes &amp; Approval
              </h3>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Final Price (₹)</label>
                  <input
                    type="number"
                    value={finalPrice}
                    onChange={(e) => setFinalPrice(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold mb-1">Shipping Charges (₹)</label>
                  <input
                    type="number"
                    value={shippingFee}
                    onChange={(e) => setShippingFee(e.target.value)}
                    className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div className="rounded-xl bg-[#FFFFFF] border border-[#E5E5E5] px-3 py-2 flex flex-col justify-center">
                  <span className="text-[10px] text-[#6B6B6B]">Locked Total Payable</span>
                  <strong className="font-display text-lg">
                    {formatINR((Number(finalPrice) || 0) + (Number(shippingFee) || 0))}
                  </strong>
                </div>
              </div>

              <textarea
                rows={2}
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Internal admin notes..."
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-xs"
              />

              <input
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder="Reason (required if rejecting or requesting replacement image)"
                className="w-full rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3.5 py-2.5 text-xs"
              />

              {/* Primary Approval / Reject / Replacement Actions */}
              <div className="flex flex-wrap gap-2">
                {(allowedNext.includes("approved") || allowedNext.includes("awaiting_payment")) && (
                  <button
                    type="button"
                    onClick={handleApproveAndGenerateLink}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#FFD600] text-[#111111] px-4 py-2.5 text-xs font-semibold hover:bg-[#E6C100]"
                  >
                    <Check className="w-3.5 h-3.5" /> Approve &amp; Generate Payment Link
                  </button>
                )}
                {allowedNext.includes("revision_required") && (
                  <button
                    type="button"
                    onClick={() => handleTransition("revision_required")}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#FFD600] text-[#111111] bg-[#FFD600]/20 px-4 py-2.5 text-xs font-semibold"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Request Replacement Image
                  </button>
                )}
                {allowedNext.includes("rejected") && (
                  <button
                    type="button"
                    onClick={() =>
                      handleTransition(
                        "rejected",
                        reasonInput.trim() || "Does not meet print guidelines."
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#111111]/25 text-[#111111] bg-[#111111]/5 px-4 py-2.5 text-xs font-semibold"
                  >
                    <XCircle className="w-3.5 h-3.5" /> Reject Request
                  </button>
                )}
                <a
                  href={`https://wa.me/${(
                    selected.whatsappNumber || selected.customerPhone
                  ).replace(/[^\d]/g, "")}?text=${encodeURIComponent(
                    `Hi ${selected.customerName}, regarding your GENZ POSTERS custom request ${selected.requestNumber} (${getCustomRequestStatusMeta(selected.status).label}).`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#111111] bg-white text-[#111111] px-4 py-2.5 text-xs font-semibold hover:bg-[#FFD600] transition-colors"
                >
                  <MessageCircle className="w-3.5 h-3.5" /> Contact via WhatsApp
                </a>
              </div>

              {/* Secure Payment Link & WhatsApp Hook */}
              {selected.paymentToken && (
                <div className="rounded-xl border border-[#FFD600] bg-[#FFD600]/25 p-4 space-y-2.5">
                  <p className="text-xs font-semibold text-[#111111]">
                    Secure Customer Payment Link (Pricing Locked)
                  </p>
                  <div className="flex items-center gap-2">
                    <input
                      readOnly
                      value={buildCustomPaymentLink(selected)}
                      className="flex-1 rounded-lg border border-[#FFD600] bg-white px-2.5 py-1.5 font-mono text-[11px]"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(buildCustomPaymentLink(selected));
                        setActionMsg("Payment link copied to clipboard.");
                      }}
                      className="rounded-lg border border-[#FFD600] bg-white p-2 text-[#111111]"
                      title="Copy payment link"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <a
                      href={buildCustomPaymentLink(selected)}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded-lg border border-[#FFD600] bg-white p-2 text-[#111111]"
                      title="Open payment page"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSendWhatsApp("custom_approved")}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#111111] text-white px-4 py-2 text-xs font-semibold hover:bg-[#FFD600]"
                  >
                    <MessageCircle className="w-4 h-4" /> Send Approval via WhatsApp
                  </button>
                </div>
              )}

              {/* Valid Next Pipeline Transitions */}
              {allowedNext.length > 0 && (
                <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                  <p className="text-[11px] font-semibold text-[#6B6B6B] uppercase">
                    Valid Next Status Transitions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {allowedNext.map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleTransition(st)}
                        className="rounded-xl border border-[#E5E5E5] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold hover:border-[#111111]"
                      >
                        Move to {getCustomRequestStatusMeta(st).label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {actionMsg && (
                <p className="text-xs font-semibold text-[#111111]">{actionMsg}</p>
              )}
            </div>
          </div>
        </AdminDrawer>
      )}
    </div>
  );
}
