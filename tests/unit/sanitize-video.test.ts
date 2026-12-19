import { describe, expect, it } from "vitest";
import { sanitizePlain, sanitizeRichText } from "@/lib/sanitize";
import { embedUrlFor, isDirectVideoFile, vimeoId, youtubeId } from "@/lib/video";

describe("sanitizeRichText (XSS boundary)", () => {
  it("removes scripts, event handlers and javascript: URLs", () => {
    const out = sanitizeRichText('<p onclick="x()">Hi<script>alert(1)</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">x</a></p>');
    expect(out).not.toMatch(/script|onerror|onclick|javascript:/i);
    expect(out).toContain("Hi");
  });
  it("keeps allowed formatting", () => {
    const out = sanitizeRichText("<h2>Title</h2><p><strong>bold</strong> <em>it</em></p><ul><li>a</li></ul><blockquote>q</blockquote>");
    expect(out).toContain("<h2>Title</h2>");
    expect(out).toContain("<strong>bold</strong>");
    expect(out).toContain("<li>a</li>");
  });
  it("only allows iframes from trusted video hosts", () => {
    expect(sanitizeRichText('<iframe src="https://www.youtube-nocookie.com/embed/abcdefghijk"></iframe>')).toContain("youtube-nocookie.com");
    expect(sanitizeRichText('<iframe src="https://evil.example/embed"></iframe>')).not.toContain("evil.example");
  });
  it("hardens external links", () => {
    const out = sanitizeRichText('<a href="https://example.com" target="_blank">x</a>');
    expect(out).toMatch(/rel="[^"]*noopener/);
  });
  it("plain sanitizer strips all tags", () => {
    expect(sanitizePlain("<b>hi</b><script>x</script>")).toBe("hi");
  });
});

describe("video helpers", () => {
  it("extracts YouTube ids from common URL shapes", () => {
    for (const url of [
      "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
      "https://youtu.be/dQw4w9WgXcQ",
      "https://www.youtube.com/embed/dQw4w9WgXcQ",
      "https://youtube.com/shorts/dQw4w9WgXcQ",
      "https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=10",
    ]) {
      expect(youtubeId(url)).toBe("dQw4w9WgXcQ");
    }
    expect(youtubeId("https://evil.com/watch?v=dQw4w9WgXcQ")).toBeNull();
    expect(youtubeId("not a url")).toBeNull();
  });
  it("builds privacy-friendly embed URLs and rejects unknown providers", () => {
    expect(embedUrlFor("https://youtu.be/dQw4w9WgXcQ")).toBe("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0");
    expect(embedUrlFor("https://vimeo.com/123456789")).toBe("https://player.vimeo.com/video/123456789");
    expect(vimeoId("https://vimeo.com/abc")).toBeNull();
    expect(embedUrlFor("https://fake-stream.example/live")).toBeNull();
  });
  it("detects direct video files", () => {
    expect(isDirectVideoFile("https://cdn.example/a.mp4")).toBe(true);
    expect(isDirectVideoFile("https://cdn.example/a.mp4?x=1")).toBe(true);
    expect(isDirectVideoFile("https://cdn.example/a.mov")).toBe(false);
  });
});
