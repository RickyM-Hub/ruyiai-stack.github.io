function escapeHtml(text) {
  return String(text || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function parseInlineMarkdown(text) {
  const tokens =
    /`([^`]+)`|(!?)\[([^\]]*)\]\(([^)]+)\)|<(https?:\/\/[^>]+)>|https?:\/\/[^\s<>]+|\*\*([^*]+)\*\*|\*([^*]+)\*/g;
  let html = "",
    start = 0;
  for (const match of text.matchAll(tokens)) {
    const [token, code, image, label, url, auto, bold, italic] = match;
    html += escapeHtml(text.slice(start, match.index));
    if (code) html += `<code>${escapeHtml(code)}</code>`;
    else if (image) html += `<img src="${escapeHtml(url)}" alt="${escapeHtml(label)}">`;
    else if (url) html += `<a href="${escapeHtml(url)}">${parseInlineMarkdown(label)}</a>`;
    else if (bold) html += `<strong>${parseInlineMarkdown(bold)}</strong>`;
    else if (italic) html += `<em>${escapeHtml(italic)}</em>`;
    else html += `<a href="${escapeHtml(auto || token)}">${escapeHtml(auto || token)}</a>`;
    start = match.index + token.length;
  }
  return html + escapeHtml(text.slice(start));
}

export function parseMarkdown(md) {
  if (window.marked?.parse) return window.marked.parse(md);
  let lines = String(md || "")
    .replace(/\r\n?/g, "\n")
    .split("\n");
  let out = [];
  let inCode = false;
  let codeLanguage = "";
  let inHtmlComment = false;
  let codeBuf = [];
  let paraBuf = [];
  const lists = [];

  function flushParagraph() {
    if (!paraBuf.length) return;
    out.push("<p>" + parseInlineMarkdown(paraBuf.join(" ")) + "</p>");
    paraBuf = [];
  }

  function flushList(indent = -1) {
    while (lists.length && lists.at(-1).indent > indent) {
      out.push(`</li></${lists.pop().tag}>`);
    }
  }

  function addListItem(indent, number, content) {
    const tag = number ? "ol" : "ul";
    flushList(indent);
    if (lists.at(-1)?.indent === indent && lists.at(-1).tag !== tag) flushList(indent - 1);
    if (lists.at(-1)?.indent !== indent) {
      lists.push({ indent, tag });
      out.push(number && number !== "1" ? `<ol start="${number}">` : `<${tag}>`);
    } else {
      out.push("</li>");
    }
    out.push("<li>" + parseInlineMarkdown(content));
  }

  function flushCode() {
    if (!inCode) return;
    out.push(
      '<pre><code class="language-' + codeLanguage + '">' + escapeHtml(codeBuf.join("\n")) + "</code></pre>",
    );
    inCode = false;
    codeBuf = [];
  }

  function isTableSeparator(line) {
    return /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line || "");
  }

  function parseTableCells(line) {
    let text = String(line || "").trim();
    if (text.startsWith("|")) text = text.slice(1);
    if (text.endsWith("|")) text = text.slice(0, -1);
    return text.split("|").map(function (c) {
      return c.trim();
    });
  }

  function isLikelyTableRow(line) {
    return /^\s*\|.*\|\s*$/.test(line || "");
  }

  function isHtmlStartWithoutClose(line) {
    return /^\s*<[A-Za-z][^>]*$/.test(line || "");
  }

  for (let i = 0; i < lines.length; i += 1) {
    let line = lines[i];
    if (!inCode) {
      if (inHtmlComment) {
        if (line.indexOf("-->") !== -1) inHtmlComment = false;
        continue;
      }
      if (line.indexOf("<!--") !== -1) {
        if (line.indexOf("-->") === -1 || line.indexOf("<!--") > line.indexOf("-->")) {
          inHtmlComment = true;
        }
        // Ignore HTML comments.
        continue;
      }
    }

    if (/^\s*```/.test(line)) {
      flushParagraph();
      flushList();
      if (inCode) {
        flushCode();
      } else {
        inCode = true;
        codeLanguage =
          line
            .trim()
            .slice(3)
            .trim()
            .match(/^[\w+-]+/)?.[0] || "";
        codeBuf = [];
      }
      continue;
    }

    if (inCode) {
      codeBuf.push(line);
      continue;
    }

    let heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      let level = heading[1].length;
      out.push("<h" + level + ">" + parseInlineMarkdown(heading[2]) + "</h" + level + ">");
      continue;
    }

    // Horizontal rules like --- *** ___
    if (/^\s*([-*_]\s*){3,}\s*$/.test(line)) {
      flushParagraph();
      flushList();
      out.push("<hr>");
      continue;
    }

    // Blockquote lines like: > note
    let blockquote = line.match(/^\s*>\s?(.*)$/);
    if (blockquote) {
      flushParagraph();
      flushList();
      out.push("<blockquote><p>" + parseInlineMarkdown(blockquote[1]) + "</p></blockquote>");
      continue;
    }

    // Keep raw HTML blocks (e.g. <img ... />) as-is.
    if (/^\s*<\/?(?:img|div|iframe|details|summary)\b[^>]*>.*$/.test(line)) {
      flushParagraph();
      flushList();
      out.push(line.trim());
      continue;
    }

    // Keep multi-line raw HTML tags (e.g. <iframe ... \n ... >).
    if (isHtmlStartWithoutClose(line)) {
      flushParagraph();
      flushList();
      let htmlBuf = [line];
      while (i + 1 < lines.length) {
        i += 1;
        htmlBuf.push(lines[i]);
        if (lines[i].indexOf(">") !== -1) break;
      }
      out.push(htmlBuf.join("\n"));
      continue;
    }

    // GitHub-style markdown table:
    // | h1 | h2 |
    // |----|----|
    // | c1 | c2 |
    if (isLikelyTableRow(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      flushParagraph();
      flushList();
      let headers = parseTableCells(line);
      out.push("<table>");
      out.push("<thead><tr>");
      headers.forEach(function (h) {
        out.push("<th>" + parseInlineMarkdown(h) + "</th>");
      });
      out.push("</tr></thead>");
      out.push("<tbody>");
      i += 2;
      while (i < lines.length && isLikelyTableRow(lines[i])) {
        let cells = parseTableCells(lines[i]);
        out.push("<tr>");
        for (let c = 0; c < headers.length; c += 1) {
          out.push("<td>" + parseInlineMarkdown(cells[c] || "") + "</td>");
        }
        out.push("</tr>");
        i += 1;
      }
      out.push("</tbody></table>");
      i -= 1;
      continue;
    }

    let listItem = line.match(/^(\s*)(?:[-*+]|(\d+)[.)])\s+(.*)$/);
    if (listItem) {
      flushParagraph();
      addListItem(listItem[1].length, listItem[2], listItem[3]);
      continue;
    }

    if (!line.trim()) {
      flushParagraph();
      flushList();
      continue;
    }

    flushList();
    paraBuf.push(line.trim());
  }

  flushParagraph();
  flushList();
  flushCode();
  return out.join("\n");
}
