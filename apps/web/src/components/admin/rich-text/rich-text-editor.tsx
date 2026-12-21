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
      <span id={labelId} className="font-semibold leading-snug">
        {label}
      </span>
      {help ? (
        <p id={helpId} className="-mt-0.5 text-step--1 text-muted">
          {help}
        </p>
      ) : null}
      <div
        className={cx(
          "rt overflow-hidden rounded-control border-[1.5px] bg-surface focus-within:border-night",
          error ? "border-2 border-danger" : "border-control",
          readOnly && "bg-paper",
        )}
      >
        {editor && !readOnly ? <Toolbar editor={editor} /> : null}
        <EditorContent editor={editor} />
      </div>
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
        "inline-flex min-h-9 min-w-9 items-center justify-center rounded-control px-2 text-step--1 font-semibold",
        "hover:bg-mist disabled:opacity-40 aria-pressed:bg-night aria-pressed:text-paper",
      )}
    >
      {children}
    </button>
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
      <div role="toolbar" aria-label="Text formatting" className="flex flex-wrap items-center gap-0.5 px-1.5 py-1">
        <label className="sr-only" htmlFor={`${editor.instanceId}-style`}>
          Text style
        </label>
        <select
          id={`${editor.instanceId}-style`}
          value={blockStyle}
          onChange={(e) => setBlock(e.target.value as BlockStyle)}
          className="min-h-9 rounded-control border border-control bg-surface px-2 text-step--1"
        >
          <option value="paragraph">Normal text</option>
          <option value="h2">Heading</option>
          <option value="h3">Subheading</option>
        </select>
        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
        <ToolButton label="Bold" pressed={state.bold} onClick={() => editor.chain().focus().toggleBold().run()}>
          <b>B</b>
        </ToolButton>
        <ToolButton label="Italic" pressed={state.italic} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <i className="font-serif">I</i>
        </ToolButton>
        <ToolButton label="Link" pressed={state.link || linkOpen} onClick={() => setLinkOpen((o) => !o)}>
          Link
        </ToolButton>
        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
        <ToolButton label="Bulleted list" pressed={state.bullet} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          • List
        </ToolButton>
        <ToolButton label="Numbered list" pressed={state.ordered} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          1. List
        </ToolButton>
        <ToolButton label="Quote" pressed={state.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}>
          “ Quote
        </ToolButton>
        <span aria-hidden="true" className="mx-1 h-6 w-px bg-line" />
        <ToolButton label="Undo" disabled={!state.canUndo} onClick={() => editor.chain().focus().undo().run()}>
          Undo
        </ToolButton>
        <ToolButton label="Redo" disabled={!state.canRedo} onClick={() => editor.chain().focus().redo().run()}>
          Redo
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
