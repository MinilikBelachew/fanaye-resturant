export type ButcherPaperWidth = "58mm" | "80mm";

export function formatMeatTicketTime(issuedAt: string | Date): string {
    const issued = typeof issuedAt === "string" ? new Date(issuedAt) : issuedAt;
    if (Number.isNaN(issued.getTime())) return String(issuedAt);
    return issued.toLocaleString([], {
        timeZone: "Africa/Addis_Ababa",
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

/** Browser thermal iframe print (cashier-style 58/80mm). */
export function printButcherTicketThermal(args: {
    ticketNumber: number;
    issuedAt: string | Date;
    paperWidth?: ButcherPaperWidth;
}) {
    const paperWidth = args.paperWidth ?? "58mm";
    const timeLabel = formatMeatTicketTime(args.issuedAt);
    const pageMm = paperWidth === "58mm" ? "58mm" : "80mm";
    const widthMm = paperWidth === "58mm" ? "48mm" : "72mm";
    const numSize = paperWidth === "58mm" ? "56px" : "72px";

    const stale = document.getElementById("butcher-thermal-print-frame");
    if (stale) stale.remove();

    const iframe = document.createElement("iframe");
    iframe.id = "butcher-thermal-print-frame";
    iframe.style.position = "fixed";
    iframe.style.top = "-9999px";
    iframe.style.left = "-9999px";
    iframe.style.width = pageMm;
    iframe.style.height = "auto";
    iframe.style.border = "none";
    document.body.appendChild(iframe);

    const frameDoc = iframe.contentWindow?.document;
    if (!frameDoc) {
        iframe.remove();
        throw new Error("Could not open print frame.");
    }

    frameDoc.open();
    frameDoc.write(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Ticket ${args.ticketNumber}</title>
  <style>
    @page { size: ${pageMm} 70mm; margin: 0mm; }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 auto;
      padding: 3mm 1mm 4mm;
      background: #fff;
      color: #000;
      font-family: ui-monospace, "Courier New", monospace;
      text-align: center;
      width: ${widthMm};
      max-width: ${widthMm};
    }
    .label {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      margin-bottom: 4px;
    }
    .num {
      font-size: ${numSize};
      font-weight: 900;
      line-height: 1.05;
      letter-spacing: -0.04em;
      margin: 8px 0 10px;
    }
    .time {
      font-size: 12px;
      color: #111;
    }
  </style>
</head>
<body>
  <div class="label">Meat Ticket</div>
  <div class="num">${args.ticketNumber}</div>
  <div class="time">${timeLabel}</div>
</body>
</html>`);
    frameDoc.close();

    setTimeout(() => {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
        setTimeout(() => {
            try {
                iframe.remove();
            } catch {
                // ignore
            }
        }, 1500);
    }, 250);
}

/** @deprecated use printButcherTicketThermal */
export function printButcherTicketSlip(args: {
    ticketNumber: number;
    issuedAt: string | Date;
}) {
    printButcherTicketThermal({ ...args, paperWidth: "58mm" });
}

export function formatMeatWaitLabel(confirmedAt: string): string {
    const start = new Date(confirmedAt).getTime();
    if (Number.isNaN(start)) return "";
    const mins = Math.max(0, Math.floor((Date.now() - start) / 60000));
    if (mins < 1) return "Just now";
    if (mins < 60) return `${mins} min wait`;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return m > 0 ? `${h}h ${m}m wait` : `${h}h wait`;
}
