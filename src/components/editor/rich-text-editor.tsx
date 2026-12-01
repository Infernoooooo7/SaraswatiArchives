"use client";

import { useEffect } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import {
  Bold,
  Heading2,
  Heading3,
  Italic,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Undo2,
} from "lucide-react";

import { Toggle } from "@/components/ui/toggle";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function RichTextEditor({
  initialHtml,
  onChange,
  onReady,
  invalid,
  lang,
  dir,
}: {
  initialHtml: string;
  onChange: (html: string) => void;
  onReady?: (editor: Editor) => void;
  invalid?: boolean;
  lang?: string;
  dir?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        code: false,
        codeBlock: false,
        heading: { levels: [2, 3] },
        link: { openOnClick: false, autolink: true, defaultProtocol: "https" },
      }),
      Placeholder.configure({
        placeholder:
          "Begin the way the story is told to you. Who told it, where, and on what occasion?",
      }),
      CharacterCount,
    ],
    content: initialHtml,
    editorProps: {
      attributes: {
        class: "tiptap prose-story min-h-[22rem] px-5 py-4 focus:outline-none",
        "aria-label": "Story text",
        "aria-multiline": "true",
        role: "textbox",
        ...(lang ? { lang } : {}),
        ...(dir ? { dir } : {}),
      },
    },
    onUpdate: ({ editor: e }) => onChange(e.getHTML()),
  });

  useEffect(() => {
    if (editor && onReady) onReady(editor);
  }, [editor, onReady]);

  const state = useEditorState({
    editor,
    selector: ({ editor: e }) =>
      e
        ? {
            bold: e.isActive("bold"),
            italic: e.isActive("italic"),
            h2: e.isActive("heading", { level: 2 }),
            h3: e.isActive("heading", { level: 3 }),
            bullet: e.isActive("bulletList"),
            ordered: e.isActive("orderedList"),
            quote: e.isActive("blockquote"),
            canUndo: e.can().undo(),
            canRedo: e.can().redo(),
            words: e.storage.characterCount.words() as number,
          }
        : null,
  });

  return (
    <div
      className={cn(
        "bg-paper focus-within:border-ring focus-within:ring-ring/50 rounded-lg border shadow-xs transition-[box-shadow] focus-within:ring-[3px]",
        invalid && "border-destructive",
      )}
    >
      <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b p-1.5">
        <Toggle size="sm" aria-label="Bold" pressed={state?.bold ?? false} onPressedChange={() => editor?.chain().focus().toggleBold().run()}>
          <Bold />
        </Toggle>
        <Toggle size="sm" aria-label="Italic" pressed={state?.italic ?? false} onPressedChange={() => editor?.chain().focus().toggleItalic().run()}>
          <Italic />
        </Toggle>
        <span className="bg-border mx-1 h-5 w-px" aria-hidden="true" />
        <Toggle size="sm" aria-label="Heading" pressed={state?.h2 ?? false} onPressedChange={() => editor?.chain().focus().toggleHeading({ level: 2 }).run()}>
          <Heading2 />
        </Toggle>
        <Toggle size="sm" aria-label="Subheading" pressed={state?.h3 ?? false} onPressedChange={() => editor?.chain().focus().toggleHeading({ level: 3 }).run()}>
          <Heading3 />
        </Toggle>
        <Toggle size="sm" aria-label="Quote or verse" pressed={state?.quote ?? false} onPressedChange={() => editor?.chain().focus().toggleBlockquote().run()}>
          <Quote />
        </Toggle>
        <Toggle size="sm" aria-label="Bulleted list" pressed={state?.bullet ?? false} onPressedChange={() => editor?.chain().focus().toggleBulletList().run()}>
          <List />
        </Toggle>
        <Toggle size="sm" aria-label="Numbered list" pressed={state?.ordered ?? false} onPressedChange={() => editor?.chain().focus().toggleOrderedList().run()}>
          <ListOrdered />
        </Toggle>
        <span className="bg-border mx-1 h-5 w-px" aria-hidden="true" />
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Undo" disabled={!state?.canUndo} onClick={() => editor?.chain().focus().undo().run()}>
          <Undo2 />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Redo" disabled={!state?.canRedo} onClick={() => editor?.chain().focus().redo().run()}>
          <Redo2 />
        </Button>
        <span className="text-muted-foreground ml-auto px-2 text-xs tabular-nums">
          {state?.words ?? 0} words
        </span>
      </div>
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="min-h-[22rem] px-5 py-4" aria-hidden="true" />
      )}
    </div>
  );
}
