"use client";

import React, { useState } from "react";
import { CheckCircle2, Clock, Instagram, Mail, MapPin, Phone, Send } from "lucide-react";
import { getServices } from "@/lib/firebase";
import { contactInquirySchema } from "@/lib/shared";
import { useToast } from "@/components/ToastProvider";
import { useStoreSettings } from "@/components/SettingsProvider";
import { Button, Input, Select, Textarea } from "@/components/ui";

export default function ContactPage() {
  const { showToast } = useToast();
  const settings = useStoreSettings();
  const { contact, general, social } = settings;
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [topic, setTopic] = useState<"general" | "custom_bulk" | "college_fest" | "order_help">("custom_bulk");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = contactInquirySchema.safeParse({ name, email, phone, topic, message });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Please complete all required fields.");
      return;
    }
    setError(null);
    await getServices().customers.submitInquiry(parsed.data);
    setSent(true);
    showToast("Message sent to studio!");
  };

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14 lg:py-20 grid lg:grid-cols-12 gap-12">
      <div className="lg:col-span-5 space-y-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-accent">
          Contact &amp; Bulk Studio
        </p>
        <h1 className="font-display font-bold text-4xl sm:text-5xl text-primary">
          Got a custom wall or club drop?
        </h1>
        <p className="text-sm text-muted leading-relaxed">
          Reach out for bulk custom posters, college fest sticker packs, café/studio wall
          curation, or help with an existing order.
        </p>
        <div className="space-y-4 pt-4 border-t border-secondary text-sm">
          <p className="flex items-center gap-3 text-xs font-medium">
            <Mail className="w-4 h-4 text-accent shrink-0" /> {contact.supportEmail}
          </p>
          <p className="flex items-center gap-3 text-xs font-medium">
            <Phone className="w-4 h-4 text-accent shrink-0" /> {contact.primaryPhone}
            {contact.alternativePhone ? ` · ${contact.alternativePhone}` : ""}
          </p>
          <p className="flex items-center gap-3 text-xs font-medium">
            <Clock className="w-4 h-4 text-accent shrink-0" /> {contact.operatingHours}
          </p>
          {social.instagram.enabled && social.instagram.url.trim() && (
            <a
              href={social.instagram.url}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 text-xs font-medium hover:text-primary"
            >
              <Instagram className="w-4 h-4 text-accent shrink-0" /> Instagram
            </a>
          )}
          <p className="flex items-center gap-3 text-xs font-medium">
            <MapPin className="w-4 h-4 text-accent shrink-0" />
            {contact.googleMapsUrl ? (
              <a
                href={contact.googleMapsUrl}
                target="_blank"
                rel="noreferrer"
                className="hover:text-primary underline underline-offset-2"
              >
                {general.city}, {general.state} — View on Google Maps
              </a>
            ) : (
              <span>
                {general.city}, {general.state}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="lg:col-span-7 rounded-2xl border border-secondary bg-surface p-8 shadow-subtle">
        {sent ? (
          <div className="py-12 text-center space-y-3">
            <CheckCircle2 className="w-10 h-10 text-[#111111] mx-auto" />
            <h2 className="font-display font-bold text-2xl">We got your note!</h2>
            <p className="text-sm text-muted">
              Our studio typically replies within 24 hours on email and Instagram DM.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h2 className="font-display font-bold text-xl">Send an Inquiry</h2>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Your Name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
              />
              <Input
                label="Email"
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <Input
                label="Phone"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Optional"
              />
              <Select
                label="Topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as typeof topic)}
              >
                <option value="custom_bulk">Bulk Custom Posters / Stickers</option>
                <option value="college_fest">College Fest / Merch Drop</option>
                <option value="order_help">Order Support</option>
                <option value="general">General Question</option>
              </Select>
            </div>
            <Textarea
              label="Message"
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us quantity, sizes, deadlines, or share your idea..."
              rows={5}
            />
            {error && <p className="text-xs text-accent font-medium">{error}</p>}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              leftIcon={<Send className="w-4 h-4" />}
            >
              Send Message
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
