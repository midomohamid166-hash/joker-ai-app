// Exact numbered section retrieval for trusted project book files.
function digits(s) {
  return String(s || "").replace(/[٠-٩۰-۹]/g, c => String("٠١٢٣٤٥٦٧٨٩".includes(c) ? "٠١٢٣٤٥٦٧٨٩".indexOf(c) : "۰۱۲۳۴۵۶۷۸۹".indexOf(c)));
}
function requestedSection(query) {
  const m = digits(query).match(/(?:القسم|قسم|الفصل|فصل|section|chapter)\s*(?:رقم\s*)?#?\s*(\d{1,3})(?!\d)/i);
  return m ? Number(m[1]) : null;
}
function sectionFromText(content, number) {
  const lines = String(content).split(/\r?\n/);
  const heading = line => {
    const m = digits(line).match(/^\s*#{1,6}\s+(?:(?:القسم|الفصل|section|chapter)\s+)?(\d{1,3})\s*[.\-:：)]\s*(.*)$/i);
    return m ? {number:Number(m[1]), title:m[2]} : null;
  };
  let start = lines.findIndex(line => heading(line)?.number === number);
  if (start < 0) {
    const unnumbered = lines.map((line,index) => {
      const match = line.match(/^\s*#{2,6}\s+(.+?)\s*#*\s*$/);
      return match ? {index,title:match[1].trim()} : null;
    }).filter(Boolean);
    const selected = unnumbered[number - 1];
    if (!selected) return null;
    start = selected.index;
    let end = start + 1;
    while (end < lines.length && !/^\s*#{2,6}\s+/.test(lines[end])) end++;
    return {number,title:selected.title,startLine:start+1,endLine:end,text:lines.slice(start,end).join("\n").trim()};
  }
  let end = start + 1;
  while (end < lines.length && !heading(lines[end])) end++;
  return {number, title:heading(lines[start]).title, startLine:start+1, endLine:end, text:lines.slice(start,end).join("\n").trim()};
}
module.exports = {requestedSection, sectionFromText};
