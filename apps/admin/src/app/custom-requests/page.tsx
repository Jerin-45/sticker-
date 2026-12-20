"use client";

import React, { useEffect, useState } from "react";
import { Check, Printer, RefreshCw } from "lucide-react";
import { getServices } from "@genz/firebase";
import { formatINR, formatShortDate, type CustomRequest } from "@genz/shared";

export default function AdminCustomRequestsPage() {
  const services = getServices();
  const [requests, setRequests] = useState<CustomRequest[]>([]);

  const load = () => {
    services.customRequests.listRequests().then(setRequests);
  };

  useEffect(() => {
    load();
  }, []);

  const updateStatus = async (id: string, status: CustomRequest["status"]) => {
    await services.customRequests.updateRequestStatus(id, status);
    load();
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-vermilion mb-1">
          Custom Studio Queue
        </p>
        <h1 className="font-display font-black uppercase text-3xl">
          Proof Requests ({requests.length})
        </h1>
      </div>

      <div className="grid md:grid-cols-2 gap-5">
        {requests.map((req) => (
          <div key={req.id} className="border border-hairline bg-surface p-5 space-y-4">
            <div className="flex gap-4">
              <img
                src={req.spec.imageUrl}
                alt={req.requestNumber}
                className="h-32 w-24 object-cover border border-hairline shrink-0"
              />
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-xs">{req.requestNumber}</span>
                  <span className="font-mono text-[10px] uppercase bg-lime px-2 py-0.5 font-bold">
                    {req.status.replace("_", " ")}
                  </span>
                </div>
                <p className="font-display font-bold text-lg">{req.customerName}</p>
                <p className="font-mono text-[11px] text-ink-muted truncate">
                  {req.customerEmail}
                </p>
                <p className="font-mono text-xs pt-1">
                  {req.kind.toUpperCase()} · {req.spec.size} · {req.spec.finish} · Qty {req.quantity}
                </p>
                <p className="font-mono text-sm font-bold text-vermilion">
                  Est. {formatINR(req.estimatedPrice)}
                </p>
              </div>
            </div>

            {req.spec.notes && (
              <p className="text-xs bg-canvas border border-hairline p-3 text-ink-muted">
                “{req.spec.notes}”
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-hairline">
              <span className="font-mono text-[10px] text-ink-muted">
                {formatShortDate(req.createdAt)}
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => updateStatus(req.id, "approved")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-600 text-white font-mono text-[10px] uppercase"
                >
                  <Check className="w-3 h-3" /> Approve
                </button>
                <button
                  onClick={() => updateStatus(req.id, "revision_requested")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 border border-ink font-mono text-[10px] uppercase hover:bg-canvas"
                >
                  <RefreshCw className="w-3 h-3" /> Revision
                </button>
                <button
                  onClick={() => updateStatus(req.id, "printed")}
                  className="inline-flex items-center gap-1 px-3 py-1.5 bg-ink text-lime font-mono text-[10px] uppercase"
                >
                  <Printer className="w-3 h-3" /> Printed
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
