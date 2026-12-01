"use client";

import { useRef, useState } from "react";
import { LoaderCircle, WandSparkles } from "lucide-react";
import { toast } from "sonner";

import { LiteContent } from "@/components/story/lite-content";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

/**
 * Asks the AI editor for a gentler, clearer version of the draft and lets the
 * writer accept it or keep their own. Nothing changes until they choose.
 */
export function PolishButton({
  getDraft,
  onAccept,
  disabled,
}: {
  getDraft: () => { title: string; html: string; language: string };
  onAccept: (lite: string) => void;
  disabled?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [streaming, setStreaming] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  const start = async () => {
    const draft = getDraft();
    setText("");
    setOpen(true);
    setStreaming(true);
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const res = await fetch("/api/ai/polish", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(draft),
        signal: controller.signal,
      });
      if (!res.ok || !res.body) {
        const json = (await res.json().catch(() => ({}))) as { error?: string };
        throw new Error(json.error ?? "The writing helper failed.");
      }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let acc = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        acc += value;
        setText(acc);
      }
      if (!acc.trim()) throw new Error("The writing helper failed. Please try again.");
    } catch (error) {
      if (!controller.signal.aborted) {
        toast.error(error instanceof Error ? error.message : "The writing helper failed.");
        setOpen(false);
      }
    } finally {
      setStreaming(false);
    }
  };

  return (
    <>
      <Button type="button" variant="outline" size="sm" onClick={start} disabled={disabled || streaming}>
        {streaming ? <LoaderCircle className="size-4 animate-spin" /> : <WandSparkles className="size-4" />}
        Polish my writing
      </Button>
      <Dialog
        open={open}
        onOpenChange={(next) => {
          if (!next) abortRef.current?.abort();
          setOpen(next);
        }}
      >
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>A polished version</DialogTitle>
            <DialogDescription>
              Spelling, flow and paragraphs tidied, with your words and facts kept. Use it, or keep
              your own.
            </DialogDescription>
          </DialogHeader>
          <div className="max-h-[55vh] overflow-y-auto rounded-md border p-4">
            {text ? (
              <LiteContent text={text} streaming={streaming} />
            ) : (
              <p className="text-muted-foreground flex items-center gap-2 text-sm">
                <LoaderCircle className="size-4 animate-spin" /> Reading your story…
              </p>
            )}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Keep mine
            </Button>
            <Button
              type="button"
              disabled={streaming || !text.trim()}
              onClick={() => {
                onAccept(text);
                setOpen(false);
                toast.success("Your story now uses the polished version. Undo restores yours.");
              }}
            >
              Use this version
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
