// Renderizador Markdown completo y seguro contra XSS para mensajes del chat
// Compatible con <script defer> y Node.js (UMD)
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.RumboMarkdown = factory();
  }
})(typeof self !== "undefined" ? self : this, function () {
  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatInline(escapedText) {
    const codeTokens = [];
    let out = escapedText.replace(/`([^`\n]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push(`<code>${code}</code>`);
      return `\u0000CODE_${idx}\u0000`;
    });

    // Enlaces seguros solo http(s)://
    out = out.replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, (_, label, url) => {
      return `<a href="${url}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    // Negrita + cursiva, negrita, cursiva, tachado
    out = out.replace(/\*\*\*([^*\n]+)\*\*\*/g, "<strong><em>$1</em></strong>");
    out = out.replace(/\*\*([^*\n]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/__([^_\n]+)__/g, "<strong>$1</strong>");
    out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, "$1<em>$2</em>");
    out = out.replace(/(^|[\s(])_([^_\n]+)_(?=[\s).,!?:;]|$)/g, "$1<em>$2</em>");
    out = out.replace(/~~([^~\n]+)~~/g, "<del>$1</del>");

    out = out.replace(/\u0000CODE_(\d+)\u0000/g, (_, idx) => codeTokens[Number(idx)] || "");
    return out;
  }

  function isTableSeparator(line) {
    const t = line.trim();
    if (!t.includes("|") || !t.includes("-")) return false;
    return /^\|?(?:\s*:?-{2,}:?\s*\|)+\s*(?:\s*:?-{2,}:?\s*\|?)?$/.test(t);
  }

  function splitTableRow(line) {
    let t = line.trim();
    if (t.startsWith("|")) t = t.slice(1);
    if (t.endsWith("|")) t = t.slice(0, -1);
    return t.split("|").map((cell) => cell.trim());
  }

  function isHeading(line) {
    return /^(#{1,4})\s+(.+)$/.test(line.trim());
  }

  function isHr(line) {
    return /^(?:-{3,}|\*{3,}|_{3,})$/.test(line.trim());
  }

  function isQuote(line) {
    return /^&gt;\s?(.*)$/.test(line.trim());
  }

  function isUlItem(line) {
    return /^(?:[-*•])\s+(.+)$/.test(line.trim());
  }

  function isOlItem(line) {
    return /^\d+[.)]\s+(.+)$/.test(line.trim());
  }

  function renderMarkdown(rawText) {
    const escaped = escHtml(String(rawText || "").replace(/\r\n?/g, "\n"));
    const lines = escaped.split("\n");
    const html = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // 1. Bloque de código ```
      if (trimmed.startsWith("```")) {
        const codeLines = [];
        i += 1;
        while (i < lines.length && !lines[i].trim().startsWith("```")) {
          codeLines.push(lines[i]);
          i += 1;
        }
        if (i < lines.length && lines[i].trim().startsWith("```")) i += 1;
        html.push(`<pre class="msg-pre"><code>${codeLines.join("\n")}</code></pre>`);
        continue;
      }

      // 2. Tabla Markdown
      if (
        trimmed.includes("|") &&
        i + 1 < lines.length &&
        isTableSeparator(lines[i + 1])
      ) {
        const headers = splitTableRow(trimmed);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim().includes("|") && !isHr(lines[i])) {
          rows.push(splitTableRow(lines[i]));
          i += 1;
        }
        const thead = `<thead><tr>${headers
          .map((h) => `<th>${formatInline(h)}</th>`)
          .join("")}</tr></thead>`;
        const tbody = rows.length
          ? `<tbody>${rows
              .map(
                (r) =>
                  `<tr>${headers
                    .map((_, idx) => `<td>${formatInline(r[idx] || "")}</td>`)
                    .join("")}</tr>`
              )
              .join("")}</tbody>`
          : "";
        html.push(`<div class="msg-table-wrap"><table class="msg-table">${thead}${tbody}</table></div>`);
        continue;
      }

      // 3. Línea horizontal
      if (isHr(trimmed)) {
        html.push(`<hr class="msg-hr" />`);
        i += 1;
        continue;
      }

      // 4. Encabezados # .. ####
      const hMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
      if (hMatch) {
        const level = Math.min(3, hMatch[1].length);
        html.push(`<div class="msg-heading msg-h${level}">${formatInline(hMatch[2])}</div>`);
        i += 1;
        continue;
      }

      // 5. Cita >
      if (isQuote(trimmed)) {
        const quoteLines = [];
        while (i < lines.length && isQuote(lines[i].trim())) {
          const m = lines[i].trim().match(/^&gt;\s?(.*)$/);
          quoteLines.push(formatInline(m ? m[1] : ""));
          i += 1;
        }
        html.push(`<blockquote class="msg-quote">${quoteLines.join("<br />")}</blockquote>`);
        continue;
      }

      // 6. Lista con viñetas (-, *, •)
      if (isUlItem(trimmed)) {
        const items = [];
        while (i < lines.length && isUlItem(lines[i].trim())) {
          const m = lines[i].trim().match(/^(?:[-*•])\s+(.+)$/);
          items.push(`<li>${formatInline(m ? m[1] : "")}</li>`);
          i += 1;
        }
        html.push(`<ul class="msg-list">${items.join("")}</ul>`);
        continue;
      }

      // 7. Lista numerada (1. 2.)
      if (isOlItem(trimmed)) {
        const items = [];
        while (i < lines.length && isOlItem(lines[i].trim())) {
          const m = lines[i].trim().match(/^\d+[.)]\s+(.+)$/);
          items.push(`<li>${formatInline(m ? m[1] : "")}</li>`);
          i += 1;
        }
        html.push(`<ol class="msg-list">${items.join("")}</ol>`);
        continue;
      }

      // 8. Párrafo estándar
      const paraLines = [];
      while (i < lines.length) {
        const cur = lines[i];
        const curT = cur.trim();
        if (
          !curT ||
          curT.startsWith("```") ||
          isHr(curT) ||
          isHeading(curT) ||
          isQuote(curT) ||
          isUlItem(curT) ||
          isOlItem(curT) ||
          (curT.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
        ) {
          break;
        }
        paraLines.push(formatInline(curT));
        i += 1;
      }
      if (paraLines.length) {
        html.push(`<p class="msg-p">${paraLines.join("<br />")}</p>`);
      }
    }

    return html.join("");
  }

  return {
    escHtml,
    formatInline,
    renderMarkdown,
  };
});
