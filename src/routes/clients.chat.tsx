import { createFileRoute } from "@tanstack/react-router";
import { lazy, Suspense, useState } from "react";
import { Headphones, Loader2, Users } from "lucide-react";
import { PortalShell } from "@/components/portal/PortalShell";
import { ClientDedicatedChat } from "@/components/chat/ClientDedicatedChat";

const ChatPanel = lazy(() =>
  import("@/components/chat/ChatPanel").then((m) => ({ default: m.ChatPanel }))
);

export const Route = createFileRoute("/clients/chat")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Live Delivery & Support Chat — AYMO DIGITAL Client Portal" },
      { name: "description", content: "Real-time direct messaging with the AYMO DIGITAL delivery team, architects, and support." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClientChat,
});

function ClientChat() {
  const [tab, setTab] = useState<"desk" | "rooms">("desk");

  return (
    <PortalShell>
      {(client) => (
        <div className="space-y-3">
          <div className="inline-flex rounded-xl border border-border bg-card p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab("desk")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === "desk"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Headphones className="h-3.5 w-3.5" />
              Delivery Desk
            </button>
            <button
              type="button"
              onClick={() => setTab("rooms")}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-bold transition ${
                tab === "rooms"
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Team Rooms &amp; DMs
            </button>
          </div>

          {tab === "desk" ? (
            <ClientDedicatedChat
              clientId={client.id}
              clientName={client.name}
              clientEmail={client.email}
            />
          ) : (
            <div className="h-[calc(100vh-10rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
              <Suspense
                fallback={
                  <div className="grid h-full place-items-center">
                    <Loader2 className="h-6 w-6 animate-spin text-primary" />
                  </div>
                }
              >
                <ChatPanel />
              </Suspense>
            </div>
          )}
        </div>
      )}
    </PortalShell>
  );
}
