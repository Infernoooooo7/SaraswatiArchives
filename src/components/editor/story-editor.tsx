"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Editor } from "@tiptap/react";
import {
  AudioLines,
  FileText,
  ImagePlus,
  LoaderCircle,
  Mic,
  Sparkles,
  Trash2,
  Video,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { deleteStory, saveStory } from "@/actions/stories";
import { PolishButton } from "@/components/editor/polish-dialog";
import { RichTextEditor } from "@/components/editor/rich-text-editor";
import { TagInput } from "@/components/editor/tag-input";
import { AudioPlayer } from "@/components/story/audio-player";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  CATEGORIES,
  getLanguage,
  LANGUAGES,
  REGIONS,
  type CategoryValue,
  type LanguageCode,
  type MediaKind,
  type RegionValue,
} from "@/lib/constants";
import { liteToHtml } from "@/lib/text";
import { kindForFile, uploadFile, validateFile } from "@/lib/upload-client";
import type { StoryInput } from "@/lib/validation";

export type EditorMedia = {
  key: string;
  kind: MediaKind;
  url: string;
  pathname?: string | null;
  contentType?: string | null;
  size?: number | null;
  caption?: string | null;
  transcript?: string | null;
  name?: string;
  uploading?: boolean;
  progress?: number;
  transcribing?: boolean;
};

export type EditorInitial = {
  title: string;
  content: string;
  summary: string;
  category: CategoryValue;
  language: LanguageCode;
  region: RegionValue | null;
  place: string;
  tags: string[];
  coverImageUrl: string | null;
  media: EditorMedia[];
};

const EMPTY: EditorInitial = {
  title: "",
  content: "",
  summary: "",
  category: "folklore",
  language: "en",
  region: null,
  place: "",
  tags: [],
  coverImageUrl: null,
  media: [],
};

const NONE = "__none";

let keySeq = 0;
const newKey = () => `m${Date.now().toString(36)}${(keySeq++).toString(36)}`;

function subscribeToStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function readStorage(key: string) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function StoryEditor({
  mode,
  storyId,
  status,
  initial = EMPTY,
  userId,
  isModerator,
  aiEnabled,
}: {
  mode: "create" | "edit";
  storyId?: string;
  status?: string;
  initial?: EditorInitial;
  userId: string;
  isModerator: boolean;
  aiEnabled: boolean;
}) {
  const router = useRouter();
  const editorRef = useRef<Editor | null>(null);
  const [isSaving, startSaving] = useTransition();
  const [savingIntent, setSavingIntent] = useState<"draft" | "submit" | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});

  const [title, setTitle] = useState(initial.title);
  const [html, setHtml] = useState(initial.content);
  const [summary, setSummary] = useState(initial.summary);
  const [category, setCategory] = useState<CategoryValue>(initial.category);
  const [language, setLanguage] = useState<LanguageCode>(initial.language);
  const [region, setRegion] = useState<RegionValue | null>(initial.region);
  const [place, setPlace] = useState(initial.place);
  const [tags, setTags] = useState<string[]>(initial.tags);
  const [cover, setCover] = useState<EditorMedia | null>(
    initial.coverImageUrl ? { key: "cover", kind: "image", url: initial.coverImageUrl } : null,
  );
  const [media, setMedia] = useState<EditorMedia[]>(initial.media);
  const [suggesting, setSuggesting] = useState(false);

  const lang = getLanguage(language);
  const draftKey = `saraswati:draft:${userId}`;
  const uploading = media.some((m) => m.uploading) || Boolean(cover?.uploading);

  /* ----------------------------- local draft ------------------------------ */

  // A draft left in this browser from an earlier visit (create mode only).
  const savedDraftRaw = useSyncExternalStore(
    subscribeToStorage,
    () => (mode === "create" ? readStorage(draftKey) : null),
    () => null,
  );
  const [draftDismissed, setDraftDismissed] = useState(false);
  const savedDraft = useMemo(() => {
    if (!savedDraftRaw) return null;
    try {
      const parsed = JSON.parse(savedDraftRaw) as Partial<EditorInitial> & { savedAt?: number };
      return parsed.title || parsed.content ? parsed : null;
    } catch {
      return null;
    }
  }, [savedDraftRaw]);
  // Until the writer chooses, the old draft is shown as an offer and autosave
  // waits, so an earlier story is never silently overwritten.
  const offerRestore = mode === "create" && !draftDismissed && Boolean(savedDraft);

  const restoreDraft = () => {
    if (!savedDraft) return;
    setTitle(savedDraft.title ?? "");
    setHtml(savedDraft.content ?? "");
    setSummary(savedDraft.summary ?? "");
    if (savedDraft.category) setCategory(savedDraft.category);
    if (savedDraft.language) setLanguage(savedDraft.language);
    setRegion(savedDraft.region ?? null);
    setPlace(savedDraft.place ?? "");
    setTags(savedDraft.tags ?? []);
    if (savedDraft.content) editorRef.current?.commands.setContent(savedDraft.content, { emitUpdate: false });
    setDraftDismissed(true);
  };

  const discardDraft = () => {
    try {
      localStorage.removeItem(draftKey);
    } catch {
      // ignore
    }
    setDraftDismissed(true);
  };

  useEffect(() => {
    if (mode !== "create" || offerRestore) return;
    const id = window.setTimeout(() => {
      try {
        if (!title && !html) return;
        localStorage.setItem(
          draftKey,
          JSON.stringify({ title, content: html, summary, category, language, region, place, tags, savedAt: Date.now() }),
        );
      } catch {
        // storage full or blocked
      }
    }, 800);
    return () => window.clearTimeout(id);
  }, [mode, offerRestore, draftKey, title, html, summary, category, language, region, place, tags]);

  const onEditorReady = useCallback(
    (editor: Editor) => {
      editorRef.current = editor;
      if (html && editor.isEmpty) editor.commands.setContent(html, { emitUpdate: false });
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  /* -------------------------------- uploads -------------------------------- */

  const startUploads = async (files: FileList | File[], wanted: MediaKind | "cover") => {
    for (const file of Array.from(files)) {
      const kind = wanted === "cover" ? "image" : wanted;
      const detected = kindForFile(file);
      if (detected !== kind) {
        toast.error(`${file.name} isn't ${kind === "audio" ? "an audio recording" : `a ${kind}`}.`);
        continue;
      }
      const problem = validateFile(file, kind);
      if (problem) {
        toast.error(problem);
        continue;
      }
      const key = newKey();
      const placeholder: EditorMedia = { key, kind, url: "", name: file.name, uploading: true, progress: 0, size: file.size };
      if (wanted === "cover") setCover(placeholder);
      else setMedia((m) => [...m, placeholder]);

      try {
        const uploaded = await uploadFile(file, {
          kind,
          userId,
          onProgress: (progress) => {
            if (wanted === "cover") setCover((c) => (c?.key === key ? { ...c, progress } : c));
            else setMedia((m) => m.map((x) => (x.key === key ? { ...x, progress } : x)));
          },
        });
        const done: EditorMedia = { ...placeholder, ...uploaded, uploading: false, progress: 100 };
        if (wanted === "cover") setCover((c) => (c?.key === key ? done : c));
        else setMedia((m) => m.map((x) => (x.key === key ? done : x)));
      } catch (error) {
        toast.error(error instanceof Error ? error.message : `Couldn't upload ${file.name}.`);
        if (wanted === "cover") setCover((c) => (c?.key === key ? null : c));
        else setMedia((m) => m.filter((x) => x.key !== key));
      }
    }
  };

  const updateMedia = (key: string, patch: Partial<EditorMedia>) =>
    setMedia((m) => m.map((x) => (x.key === key ? { ...x, ...patch } : x)));

  /* ---------------------------------- AI ----------------------------------- */

  const transcribe = async (item: EditorMedia) => {
    updateMedia(item.key, { transcribing: true });
    try {
      const res = await fetch("/api/ai/transcribe", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: item.url, size: item.size ?? undefined }),
      });
      const json = (await res.json()) as { text?: string; error?: string };
      if (!res.ok || !json.text) throw new Error(json.error ?? "Transcription failed.");
      updateMedia(item.key, { transcript: json.text, transcribing: false });
      toast.success("Transcript ready. Check it, then add it to your story if you like.");
    } catch (error) {
      updateMedia(item.key, { transcribing: false });
      toast.error(error instanceof Error ? error.message : "Transcription failed.");
    }
  };

  const insertIntoStory = (text: string) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.chain().focus("end").insertContent(liteToHtml(text)).run();
    toast.success("Added to the end of your story.");
  };

  const suggest = async () => {
    setSuggesting(true);
    try {
      const res = await fetch("/api/ai/insights", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ title, html, language, category, region }),
      });
      const json = (await res.json()) as { summary?: string; tags?: string[]; error?: string };
      if (!res.ok) throw new Error(json.error ?? "Couldn't get suggestions.");
      if (json.summary) setSummary(json.summary);
      if (json.tags?.length) setTags((t) => Array.from(new Set([...t, ...json.tags!])).slice(0, 12));
      toast.success("Summary and tags suggested. Edit them as you like.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Couldn't get suggestions.");
    } finally {
      setSuggesting(false);
    }
  };

  /* --------------------------------- save ---------------------------------- */

  const save = (intent: "draft" | "submit") => {
    if (uploading) {
      toast.error("Wait for uploads to finish before saving.");
      return;
    }
    setSavingIntent(intent);
    startSaving(async () => {
      const input: StoryInput = {
        title,
        summary: summary || null,
        content: html,
        category,
        language,
        region,
        place: place || null,
        coverImageUrl: cover?.url || null,
        tags,
        media: media
          .filter((m) => m.url && !m.uploading)
          .map((m) => ({
            kind: m.kind,
            url: m.url,
            pathname: m.pathname ?? null,
            contentType: m.contentType ?? null,
            size: m.size ?? null,
            caption: m.caption ?? null,
            transcript: m.transcript ?? null,
          })),
        intent,
      };
      const res = await saveStory(input, storyId);
      setSavingIntent(null);
      if (!res.ok) {
        setErrors(res.fieldErrors ?? {});
        toast.error(res.error);
        return;
      }
      setErrors({});
      try {
        localStorage.removeItem(draftKey);
      } catch {
        // ignore
      }
      toast.success(res.data.message);
      if (intent === "submit") router.push(`/stories/${res.data.slug}`);
      else if (mode === "create") router.replace(`/stories/${res.data.slug}/edit`);
      else router.refresh();
    });
  };

  const remove = () => {
    if (!storyId) return;
    startSaving(async () => {
      const res = await deleteStory(storyId);
      if (!res.ok) return void toast.error(res.error);
      toast.success("Story deleted.");
      router.push("/me/stories");
    });
  };

  const err = (field: string) => errors[field]?.[0];
  const audio = media.filter((m) => m.kind === "audio");
  const photos = media.filter((m) => m.kind === "image");
  const videos = media.filter((m) => m.kind === "video");
  const submitLabel = isModerator
    ? "Publish"
    : status === "published"
      ? "Update story"
      : "Share story";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save("submit");
      }}
      className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]"
    >
      <div className="flex min-w-0 flex-col gap-6">
        {offerRestore ? (
          <div role="status" className="bg-haldi/15 border-haldi/40 flex flex-wrap items-center gap-3 rounded-lg border px-4 py-3 text-sm">
            <span className="flex-1">
              You have an unsaved story from an earlier visit
              {savedDraft?.title ? `: “${savedDraft.title}”` : ""}.
            </span>
            <Button type="button" size="sm" onClick={restoreDraft}>
              Continue writing it
            </Button>
            <Button type="button" size="sm" variant="ghost" onClick={discardDraft}>
              Discard
            </Button>
          </div>
        ) : null}
        <div>
          <Label htmlFor="title" className="sr-only">
            Title
          </Label>
          <Input
            id="title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title of the story"
            maxLength={140}
            aria-invalid={Boolean(err("title"))}
            lang={lang?.code}
            dir={lang?.dir}
            className="font-display h-auto border-0 bg-transparent px-0 py-2 text-3xl font-semibold shadow-none focus-visible:ring-0 md:text-4xl dark:bg-transparent"
          />
          {err("title") ? <p className="text-destructive text-sm">{err("title")}</p> : null}
        </div>

        <div className="flex flex-col gap-2">
          <RichTextEditor
            initialHtml={initial.content}
            onChange={setHtml}
            onReady={onEditorReady}
            invalid={Boolean(err("content"))}
            lang={lang?.code}
            dir={lang?.dir}
          />
          {err("content") ? <p className="text-destructive text-sm">{err("content")}</p> : null}
          {aiEnabled ? (
            <div className="flex flex-wrap items-center gap-2">
              <PolishButton
                getDraft={() => ({ title, html, language })}
                onAccept={(lite) =>
                  editorRef.current?.chain().focus().setContent(liteToHtml(lite), { emitUpdate: true }).run()
                }
                disabled={html.replace(/<[^>]+>/g, "").trim().length < 40}
              />
              <span className="text-muted-foreground text-xs">
                Tidies spelling and flow, keeps your voice. You choose whether to use it.
              </span>
            </div>
          ) : null}
        </div>

        <section aria-labelledby="recordings-heading" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="recordings-heading" className="font-display flex items-center gap-2 text-xl font-semibold">
              <AudioLines className="text-muted-foreground size-5" aria-hidden="true" /> Recordings
            </h2>
            <FilePicker accept="audio/*" multiple label="Add a recording" icon={<Mic className="size-4" />} onFiles={(f) => startUploads(f, "audio")} />
          </div>
          <p className="text-muted-foreground text-sm">
            A voice telling the story, a song, a chant. MP3, M4A, WAV or WebM up to 40 MB.
            {aiEnabled ? " Recordings up to 25 MB can be transcribed." : ""}
          </p>
          {audio.map((item) => (
            <div key={item.key} className="bg-card flex flex-col gap-3 rounded-lg border p-4">
              {item.uploading ? (
                <UploadProgress name={item.name} progress={item.progress} />
              ) : (
                <AudioPlayer url={item.url} size={item.size} />
              )}
              <div className="flex flex-col gap-1.5">
                <Label htmlFor={`cap-${item.key}`} className="text-muted-foreground text-xs">
                  Who is speaking, and where was it recorded?
                </Label>
                <Input
                  id={`cap-${item.key}`}
                  value={item.caption ?? ""}
                  maxLength={300}
                  onChange={(e) => updateMedia(item.key, { caption: e.target.value })}
                />
              </div>
              {item.transcript !== undefined && item.transcript !== null ? (
                <div className="flex flex-col gap-1.5">
                  <Label htmlFor={`tr-${item.key}`} className="text-muted-foreground text-xs">
                    Transcript
                  </Label>
                  <Textarea
                    id={`tr-${item.key}`}
                    value={item.transcript}
                    rows={5}
                    onChange={(e) => updateMedia(item.key, { transcript: e.target.value })}
                  />
                </div>
              ) : null}
              <div className="flex flex-wrap gap-2">
                {aiEnabled && !item.uploading ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => transcribe(item)} disabled={item.transcribing}>
                    {item.transcribing ? <LoaderCircle className="size-4 animate-spin" /> : <FileText className="size-4" />}
                    {item.transcript ? "Transcribe again" : "Transcribe"}
                  </Button>
                ) : null}
                {item.transcript ? (
                  <Button type="button" variant="outline" size="sm" onClick={() => insertIntoStory(item.transcript!)}>
                    Add transcript to story
                  </Button>
                ) : null}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground ml-auto"
                  onClick={() => setMedia((m) => m.filter((x) => x.key !== item.key))}
                >
                  <Trash2 className="size-4" /> Remove
                </Button>
              </div>
            </div>
          ))}
        </section>

        <section aria-labelledby="photos-heading" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="photos-heading" className="font-display flex items-center gap-2 text-xl font-semibold">
              <ImagePlus className="text-muted-foreground size-5" aria-hidden="true" /> Photographs
            </h2>
            <FilePicker accept="image/*" multiple label="Add photos" icon={<ImagePlus className="size-4" />} onFiles={(f) => startUploads(f, "image")} />
          </div>
          {photos.length > 0 ? (
            <ul className="grid gap-4 sm:grid-cols-2">
              {photos.map((item) => (
                <li key={item.key} className="bg-card flex flex-col gap-2 rounded-lg border p-3">
                  {item.uploading ? (
                    <UploadProgress name={item.name} progress={item.progress} />
                  ) : (
                    <div className="relative aspect-[4/3] overflow-hidden rounded-md">
                      <Image src={item.url} alt={item.caption ?? ""} fill sizes="320px" className="object-cover" />
                    </div>
                  )}
                  <Input
                    aria-label="Photo caption"
                    placeholder="Caption"
                    value={item.caption ?? ""}
                    maxLength={300}
                    onChange={(e) => updateMedia(item.key, { caption: e.target.value })}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="text-muted-foreground self-end"
                    onClick={() => setMedia((m) => m.filter((x) => x.key !== item.key))}
                  >
                    <Trash2 className="size-4" /> Remove
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm">People, places, objects, the dish on the plate. JPG, PNG or WebP up to 8 MB.</p>
          )}
        </section>

        <section aria-labelledby="video-heading" className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 id="video-heading" className="font-display flex items-center gap-2 text-xl font-semibold">
              <Video className="text-muted-foreground size-5" aria-hidden="true" /> Video
            </h2>
            <FilePicker accept="video/mp4,video/webm,video/quicktime" label="Add a video" icon={<Video className="size-4" />} onFiles={(f) => startUploads(f, "video")} />
          </div>
          {videos.map((item) => (
            <div key={item.key} className="bg-card flex flex-col gap-2 rounded-lg border p-3">
              {item.uploading ? (
                <UploadProgress name={item.name} progress={item.progress} />
              ) : (
                <video src={item.url} controls preload="metadata" className="w-full rounded-md bg-black" />
              )}
              <Input
                aria-label="Video caption"
                placeholder="Caption"
                value={item.caption ?? ""}
                maxLength={300}
                onChange={(e) => updateMedia(item.key, { caption: e.target.value })}
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground self-end"
                onClick={() => setMedia((m) => m.filter((x) => x.key !== item.key))}
              >
                <Trash2 className="size-4" /> Remove
              </Button>
            </div>
          ))}
          {videos.length === 0 ? <p className="text-muted-foreground text-sm">Short clips of a dance, a ritual or a craft in progress. MP4 or WebM up to 80 MB.</p> : null}
        </section>
      </div>

      <aside className="flex flex-col gap-5 lg:sticky lg:top-24 lg:self-start">
        <div className="bg-card flex flex-col gap-4 rounded-xl border p-5">
          <Field label="Tradition" htmlFor="category">
            <Select value={category} onValueChange={(v) => setCategory(v as CategoryValue)}>
              <SelectTrigger id="category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>
                    {c.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="Language it's written in" htmlFor="language">
            <Select value={language} onValueChange={(v) => setLanguage(v as LanguageCode)}>
              <SelectTrigger id="language" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((l) => (
                  <SelectItem key={l.code} value={l.code}>
                    {l.code === "en" ? l.name : `${l.native} (${l.name})`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field label="State or territory" htmlFor="region" error={err("region")}>
            <Select value={region ?? NONE} onValueChange={(v) => setRegion(v === NONE ? null : (v as RegionValue))}>
              <SelectTrigger id="region" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>Not specified</SelectItem>
                <SelectGroup>
                  <SelectLabel>States</SelectLabel>
                  {REGIONS.slice(0, 28).map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectGroup>
                  <SelectLabel>Union territories</SelectLabel>
                  {REGIONS.slice(28, 36).map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectGroup>
                <SelectItem value="diaspora">Diaspora</SelectItem>
              </SelectContent>
            </Select>
          </Field>

          <Field label="Village, town or city" htmlFor="place" error={err("place")}>
            <Input id="place" value={place} maxLength={120} onChange={(e) => setPlace(e.target.value)} placeholder="e.g. Udupi" />
          </Field>

          <Field label="Cover photo" htmlFor="cover-picker">
            {cover ? (
              <div className="relative overflow-hidden rounded-md border">
                {cover.uploading ? (
                  <div className="p-3">
                    <UploadProgress name={cover.name} progress={cover.progress} />
                  </div>
                ) : (
                  <div className="relative aspect-[16/9]">
                    <Image src={cover.url} alt="Cover" fill sizes="320px" className="object-cover" />
                  </div>
                )}
                <Button
                  type="button"
                  variant="secondary"
                  size="icon-sm"
                  className="absolute top-2 right-2"
                  onClick={() => setCover(null)}
                  aria-label="Remove cover photo"
                >
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <FilePicker id="cover-picker" accept="image/*" label="Choose a cover photo" icon={<ImagePlus className="size-4" />} onFiles={(f) => startUploads(f, "cover")} />
            )}
          </Field>
        </div>

        <div className="bg-card flex flex-col gap-4 rounded-xl border p-5">
          <Field label="Short summary" htmlFor="summary" error={err("summary")}>
            <Textarea
              id="summary"
              value={summary}
              maxLength={400}
              rows={4}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Two or three sentences for people browsing the archive."
              lang={lang?.code}
              dir={lang?.dir}
            />
          </Field>
          <Field label="Tags" htmlFor="tags">
            <TagInput id="tags" value={tags} onChange={setTags} />
          </Field>
          {aiEnabled ? (
            <Button type="button" variant="outline" size="sm" onClick={suggest} disabled={suggesting}>
              {suggesting ? <LoaderCircle className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Suggest summary and tags
            </Button>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Button type="submit" variant="haldi" size="lg" disabled={isSaving || uploading}>
            {isSaving && savingIntent === "submit" ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {submitLabel}
          </Button>
          {status !== "published" ? (
            <Button type="button" variant="outline" disabled={isSaving || uploading} onClick={() => save("draft")}>
              {isSaving && savingIntent === "draft" ? <LoaderCircle className="size-4 animate-spin" /> : null}
              Save draft
            </Button>
          ) : null}
          {!isModerator ? (
            <p className="text-muted-foreground text-xs leading-relaxed">
              Every story is checked before it appears. Most are published straight away; some wait
              for a moderator.
            </p>
          ) : null}
          {mode === "edit" && storyId ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button type="button" variant="ghost" className="text-destructive mt-2" disabled={isSaving}>
                  <Trash2 className="size-4" /> Delete story
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Delete this story?</AlertDialogTitle>
                  <AlertDialogDescription>
                    The story, its comments and translations are removed for good.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Keep it</AlertDialogCancel>
                  <AlertDialogAction onClick={remove} className="bg-destructive hover:bg-destructive/90 text-white">
                    Delete story
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      </aside>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-destructive text-xs">{error}</p> : null}
    </div>
  );
}

function FilePicker({
  id,
  accept,
  multiple,
  label,
  icon,
  onFiles,
}: {
  id?: string;
  accept: string;
  multiple?: boolean;
  label: string;
  icon: React.ReactNode;
  onFiles: (files: FileList) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        id={id}
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <Button type="button" variant="outline" size="sm" onClick={() => inputRef.current?.click()}>
        {icon}
        {label}
      </Button>
    </>
  );
}

function UploadProgress({ name, progress }: { name?: string; progress?: number }) {
  return (
    <div className="flex flex-col gap-1.5" role="status">
      <span className="text-muted-foreground flex items-center gap-2 truncate text-sm">
        <LoaderCircle className="size-4 shrink-0 animate-spin" /> Uploading {name}
      </span>
      <span className="bg-muted h-1.5 overflow-hidden rounded-full">
        <span className="bg-primary block h-full transition-[width]" style={{ width: `${Math.max(4, progress ?? 0)}%` }} />
      </span>
    </div>
  );
}
