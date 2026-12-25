"use client";

import React, { useEffect, useRef } from "react";

/** Native modal semantics, focus containment and Escape support for admin drawers. */
export function AdminDrawer({
  children, label, onClose, side = "right", className = "", id,
}: {
  children: React.ReactNode;
  label: string;
  onClose: () => void;
  side?: "left" | "right";
  className?: string;
  id?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    dialog.querySelector<HTMLElement>("[data-drawer-close]")?.focus();
    return () => {
      if (dialog.open) dialog.close();
      document.body.style.overflow = previousOverflow;
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={ref}
      id={id}
      aria-label={label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Preserve the old backdrop-dismiss behaviour for navigation only.
        if (side === "left" && event.target === event.currentTarget) {
          const bounds = event.currentTarget.getBoundingClientRect();
          if (event.clientX < bounds.left || event.clientX > bounds.right ||
              event.clientY < bounds.top || event.clientY > bounds.bottom) onClose();
        }
      }}
      className={`admin-drawer fixed inset-y-0 !m-0 h-[100dvh] max-h-none border-0 p-0 overflow-y-auto overscroll-contain backdrop:bg-black/50 ${side === "left" ? "left-0 right-auto" : "right-0 left-auto"} ${className}`}
    >
      {children}
    </dialog>
  );
}
