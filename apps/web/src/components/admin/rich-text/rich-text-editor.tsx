"use client";

import { isSafeHref, type RichText } from "@create/contract";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { cx } from "@/components/ui/cx";
import { FieldError } from "../fields";
import { docToRichText, richTextToDoc, type PMNode } from "./convert";

/**
 * A word-processor-style editor limited to what the site can show: normal
 * text, two heading sizes, bold, italic, links, bulleted and numbered lists,
 * and quotes. No HTML is stored; the value is the contract's block format.
 */
export function RichTextEditor({
  label,
  help,
  value,
  onValue,
  error,
  readOnly,
  minRows = 6,
}: {
  label: ReactNode;
  help?: ReactNode;
  value: RichText;
  onValue: (value: RichText) => void;
  error?: string | null;
  readOnly?: boolean;
  minRows?: number;
}) {
  const labelId = useId();
  const helpId = useId();
  const lastEmitted = useRef<string>(JSON.stringify(value ?? []));
  const onValueRef = useRef(onValue);
  useEffect(() => {
    onValueRef.current = onValue;
  }, [onValue]);

  const editor = useEditor({
    immediatelyRender: false,
    editable: !readOnly,
    extensions: [
      StarterKit.configure({
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        underline: false,
        hardBreak: false,
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          autolink: true,
          linkOnPaste: true,
          defaultProtocol: "https",
          isAllowedUri: (url) => isSafeHref(url),
          HTMLAttributes: { rel: null, target: null },
        },
      }),
    ],
    content: richTextToDoc(value),
    editorProps: {
      attributes: {
        role: "textbox",
        "aria-multiline": "true",
        "aria-labelledby": labelId,
        ...(help ? { "aria-describedby": helpId } : {}),
        class: "rt-content",
        style: `min-height:${minRows * 1.6}em`,
      },
    },
    onUpdate: ({ editor: ed }) => {
      const next = docToRichText(ed.getJSON() as PMNode);
      const serialised = JSON.stringify(next);
      // TipTap also fires updates that change nothing (e.g. toggling editable).
      if (serialised === lastEmitted.current) return;
      lastEmitted.current = serialised;
      onValueRef.current(next);
    },
  });

  // Outside changes (restoring a revision, reloading after a conflict).
  useEffect(() => {
    if (!editor) return;
    const incoming = JSON.stringify(value ?? []);
    if (incoming === lastEmitted.current) return;
    lastEmitted.current = incoming;
    editor.commands.setContent(richTextToDoc(value), { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (editor && editor.isEditable === readOnly) editor.setEditable(!readOnly, false);
  }, [editor, readOnly]);

  return (
    <div className="flex flex-col gap-1.5">
      <span id={labelId} className="text-step--1 leading-snug font-semibold text-night">
        {label}
      </span>
      <div
        className={cx(
          "rt overflow-hidden rounded-control border bg-surface focus-within:border-teal-ink",
          error ? "border-danger" : "border-control/85 hover:border-control",
          readOnly && "bg-paper",
        )}
      >
        {editor && !readOnly ? <Toolbar editor={editor} /> : null}
        <EditorContent editor={editor} />
      </div>
      {help ? (
        <p id={helpId} className="text-[0.8125rem] leading-snug text-muted">
          {help}
        </p>
      ) : null}
      {error ? <FieldError message={error} /> : null}
    </div>
  );
}

function ToolButton({
  pressed,
  onClick,
  children,
  label,
  disabled,
}: {
  pressed?: boolean;
  onClick: () => void;
  children: ReactNode;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      aria-pressed={pressed === undefined ? undefined : pressed}
      disabled={disabled}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className={cx(
        "inline-flex size-9 items-center justify-center rounded-[8px] text-night transition-colors duration-(--dur-feedback)",
        "hover:bg-surface disabled:opacity-35 disabled:hover:bg-transparent aria-pressed:bg-night aria-pressed:text-paper",
      )}
    >
      {children}
    </button>
  );
}

function ToolIcon({ d }: { d: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4">
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

type BlockStyle = "paragraph" | "h2" | "h3";

function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      bold: ed.isActive("bold"),
      italic: ed.isActive("italic"),
      link: ed.isActive("link"),
      bullet: ed.isActive("bulletList"),
      ordered: ed.isActive("orderedList"),
      quote: ed.isActive("blockquote"),
      h2: ed.isActive("heading", { level: 2 }),
      h3: ed.isActive("heading", { level: 3 }),
      canUndo: ed.can().undo(),
      canRedo: ed.can().redo(),
      href: (ed.getAttributes("link").href as string | undefined) ?? "",
    }),
  });
  const [linkOpen, setLinkOpen] = useState(false);

  let blockStyle: BlockStyle = "paragraph";
  if (state.h2) blockStyle = "h2";
  else if (state.h3) blockStyle = "h3";

  const setBlock = (style: BlockStyle) => {
    const chain = editor.chain().focus();
    if (style === "paragraph") chain.setParagraph().run();
    else chain.setHeading({ level: style === "h2" ? 2 : 3 }).run();
  };

  return (
    <div className="border-b border-line bg-paper">
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap items-center gap-1 px-1.5 py-1.5">
        <label className="sr-only" htmlFor={`${editor.instanceId}-style`}>
          Text style
        </label>
        <select
          id={`${editor.instanceId}-style`}
          value={blockStyle}
          onChange={(e) => setBlock(e.target.value as BlockStyle)}
          className="h-9 rounded-[8px] border border-line bg-surface px-2 text-step--1 font-semibold hover:border-control"
        >
          <option value="paragraph">Normal text</option>
          <option value="h2">Heading</option>
          <option value="h3">Subheading</option>
        </select>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="Bold" pressed={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <ToolIcon d="M5 3h4a2.5 2.5 0 010 5H5zM5 8h4.6a2.5 2.5 0 010 5H5z" />
        </ToolButton>
        <ToolButton label="Italic" pressed={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <ToolIcon d="M10 3H6.5M9.5 13H6M8.8 3L7.2 13" />
        </ToolButton>
        <ToolButton label="Link" pressed={state.link || linkOpen} onClick={() => setLinkOpen((o) => !o)}>
          <ToolIcon d="M6.8 9.2a2.6 2.6 0 003.7 0l2-2a2.6 2.6 0 00-3.7-3.7l-.8.8M9.2 6.8a2.6 2.6 0 00-3.7 0l-2 2a2.6 2.6 0 003.7 3.7l.8-.8" />
        </ToolButton>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="Bulleted list" pressed={state.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <ToolIcon d="M6.5 4.5H13M6.5 8H13M6.5 11.5H13M3.2 4.5h.1M3.2 8h.1M3.2 11.5h.1" />
        </ToolButton>
        <ToolButton label="Numbered list" pressed={state.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ToolIcon d="M7 4.5h6M7 8h6M7 11.5h6M3 3.5l1-.5v3M2.8 9.2c.3-.5 1.7-.6 1.7.3 0 .7-1.7 1.3-1.7 2h1.8" />
        </ToolButton>
        <ToolButton label="Quote" pressed={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          <ToolIcon d="M3.5 4v8M7 5h6M7 8h6M7 11h4" />
        </ToolButton>
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}>
          <ToolIcon d="M5.5 4L3 6.5 5.5 9M3 6.5h6.5a3.5 3.5 0 010 7H7" />
        </ToolButton>
        <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}>
          <ToolIcon d="M10.5 4L13 6.5 10.5 9M13 6.5H6.5a3.5 3.5 0 000 7H9" />
        </ToolButton>
      </div>
      {linkOpen ? <LinkBar editor={editor} initial={state.href} onDone={() => setLinkOpen(false)} /> : null}
    </div>
  );
}

function LinkBar({ editor, initial, onDone }: { editor: Editor; initial: string; onDone: () => void }) {
  const [href, setHref] = useState(initial);
  const [error, setError] = useState<string | null>(null);
  const inputId = useId();

  const apply = () => {
    const value = href.trim();
    if (!isSafeHref(value)) {
      setError("Use a link starting with /, https://, mailto: or tel:");
      return;
    }
    const chain = editor.chain().focus().extendMarkRange("link");
    if (editor.state.selection.empty && !editor.isActive("link")) {
      chain.insertContent({ type: "text", text: value, marks: [{ type: "link", attrs: { href: value } }] }).run();
    } else {
      chain.setLink({ href: value }).run();
    }
    onDone();
  };

  return (
    <div className="flex flex-wrap items-end gap-2 border-t border-line px-2 py-2">
      <div className="flex min-w-[14rem] flex-1 flex-col gap-1">
        <label htmlFor={inputId} className="text-step--1 font-semibold">
          Link address
        </label>
        <input
          id={inputId}
          autoFocus
          value={href}
          placeholder="https://… or /programmes/chsset"
          onChange={(e) => {
            setHref(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              onDone();
            }
          }}
          aria-invalid={error ? true : undefined}
          className="min-h-9 rounded-control border-[1.5px] border-control bg-surface px-2 text-step--1 aria-invalid:border-danger"
        />
        {error ? <FieldError message={error} /> : null}
      </div>
      <button type="button" onClick={apply} className="min-h-9 rounded-control bg-night px-3 text-step--1 font-semibold text-paper">
        Apply link
      </button>
      {initial ? (
        <button
          type="button"
          onClick={() => {
            editor.chain().focus().extendMarkRange("link").unsetLink().run();
            onDone();
          }}
          className="min-h-9 rounded-control border border-night px-3 text-step--1 font-semibold"
        >
          Remove link
        </button>
      ) : null}
      <button type="button" onClick={onDone} className="min-h-9 px-2 text-step--1 underline underline-offset-2">
        Cancel
      </button>
    </div>
  );
}
