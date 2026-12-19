"use client";

import { useRef, useState, useTransition } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Youtube from "@tiptap/extension-youtube";
import {
  Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Minus, Quote, Redo2, Underline, Undo2, Unlink, Clapperboard as YoutubeIcon,
} from "lucide-react";
import { uploadMediaAction } from "@/app/admin/actions/upload";
import { cn } from "@/lib/utils";

function ToolButton({ onClick, active, label, children, disabled }: { onClick: () => void; active?: boolean; label: string; children: React.ReactNode; disabled?: boolean }) {
  return (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      disabled={disabled}
      className={cn("grid h-8 w-8 place-items-center rounded-lg transition disabled:opacity-30", active ? "bg-brand text-white" : "hover:bg-white/10")}
    >
      {children}
    </button>
  );
}

function Toolbar({ editor, folder }: { editor: Editor; folder: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const s = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      h3: e.isActive("heading", { level: 3 }),
      ul: e.isActive("bulletList"),
      ol: e.isActive("orderedList"),
      quote: e.isActive("blockquote"),
      link: e.isActive("link"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
    }),
  });

  const setLink = () => {
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("الرابط (https://…)", prev ?? "https://");
    if (url === null) return;
    if (!url || url === "https://") return editor.chain().focus().extendMarkRange("link").unsetLink().run();
    if (!/^(https?:\/\/|\/|mailto:)/i.test(url)) return setError("رابط غير صالح");
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addYoutube = () => {
    const url = window.prompt("رابط فيديو YouTube");
    if (!url) return;
    if (!/youtu\.?be/.test(url)) return setError("يدعم المحرر روابط YouTube فقط. للروابط الأخرى استخدم حقل الفيديو.");
    editor.commands.setYoutubeVideo({ src: url });
  };

  const upload = (file: File) => {
    const fd = new FormData();
    fd.set("file", file);
    fd.set("folder", folder);
    setError(null);
    start(async () => {
      const res = await uploadMediaAction(fd);
      if (res.ok && res.mime.startsWith("image/")) editor.chain().focus().setImage({ src: res.url }).run();
      else setError(res.ok ? "يمكن إدراج الصور فقط داخل النص" : res.error);
    });
  };

  return (
    <div className="sticky top-0 z-10 border-b border-line bg-surface-2/95 backdrop-blur">
      <div className="flex flex-wrap items-center gap-0.5 p-1.5" role="toolbar" aria-label="أدوات التنسيق">
        <ToolButton label="عريض" active={s.bold} onClick={() => editor.chain().focus().toggleBold().run()}><Bold size={16} /></ToolButton>
        <ToolButton label="مائل" active={s.italic} onClick={() => editor.chain().focus().toggleItalic().run()}><Italic size={16} /></ToolButton>
        <ToolButton label="تسطير" active={s.underline} onClick={() => editor.chain().focus().toggleUnderline().run()}><Underline size={16} /></ToolButton>
        <span className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="عنوان رئيسي" active={s.h2} onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}><Heading2 size={16} /></ToolButton>
        <ToolButton label="عنوان فرعي" active={s.h3} onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}><Heading3 size={16} /></ToolButton>
        <ToolButton label="قائمة نقطية" active={s.ul} onClick={() => editor.chain().focus().toggleBulletList().run()}><List size={16} /></ToolButton>
        <ToolButton label="قائمة مرقمة" active={s.ol} onClick={() => editor.chain().focus().toggleOrderedList().run()}><ListOrdered size={16} /></ToolButton>
        <ToolButton label="اقتباس" active={s.quote} onClick={() => editor.chain().focus().toggleBlockquote().run()}><Quote size={16} /></ToolButton>
        <ToolButton label="فاصل" onClick={() => editor.chain().focus().setHorizontalRule().run()}><Minus size={16} /></ToolButton>
        <span className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="رابط" active={s.link} onClick={setLink}><Link2 size={16} /></ToolButton>
        {s.link && <ToolButton label="إزالة الرابط" onClick={() => editor.chain().focus().unsetLink().run()}><Unlink size={16} /></ToolButton>}
        <ToolButton label="إدراج صورة" onClick={() => fileRef.current?.click()} disabled={pending}>
          {pending ? <Loader2 size={16} className="animate-spin" /> : <ImagePlus size={16} />}
        </ToolButton>
        <ToolButton label="فيديو YouTube" onClick={addYoutube}><YoutubeIcon size={16} /></ToolButton>
        <span className="mx-1 h-5 w-px bg-line" />
        <ToolButton label="تراجع" disabled={!s.canUndo} onClick={() => editor.chain().focus().undo().run()}><Undo2 size={16} /></ToolButton>
        <ToolButton label="إعادة" disabled={!s.canRedo} onClick={() => editor.chain().focus().redo().run()}><Redo2 size={16} /></ToolButton>
        <input
          ref={fileRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) upload(f);
            e.target.value = "";
          }}
        />
      </div>
      {error && (
        <p role="alert" className="px-3 pb-2 text-xs font-bold text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function RichTextEditor({ id, value, onChange, dir, folder, invalid }: { id: string; value: string; onChange: (html: string) => void; dir?: "rtl" | "ltr"; folder: string; invalid?: boolean }) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer", target: null } } }),
      Image.configure({ HTMLAttributes: { loading: "lazy" } }),
      Youtube.configure({ nocookie: true, width: 640, height: 360 }),
    ],
    content: value || "",
    editorProps: { attributes: { id, dir: dir ?? "rtl", class: "tiptap prose-article min-h-64 px-4 py-3 focus:outline-none", "aria-multiline": "true", role: "textbox" } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });

  return (
    <div className={cn("overflow-hidden rounded-xl border bg-surface-2", invalid ? "border-red-500" : "border-line focus-within:border-brand")}>
      {editor ? <Toolbar editor={editor} folder={folder} /> : <div className="h-11 border-b border-line" />}
      <EditorContent editor={editor} />
    </div>
  );
}
