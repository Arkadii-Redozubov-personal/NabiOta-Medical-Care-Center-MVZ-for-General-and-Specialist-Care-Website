import { jsPDF } from "jspdf";
import {
  generalDownloads,
  specialtyDownloads,
  type DownloadItem,
} from "@/data/downloadsData";
import type { Locale } from "@/lib/i18n";

/**
 * NabiOta MVZ Brand Colors
 */
const COLOR_PRIMARY: [number, number, number] = [22, 55, 84]; // #163754 deep navy
const COLOR_GOLD: [number, number, number] = [157, 120, 47]; // #9D782F gold accent
const COLOR_SECONDARY: [number, number, number] = [33, 157, 216]; // #219DD8 sky blue
const COLOR_TEXT_DARK: [number, number, number] = [30, 41, 59]; // #1e293b
const COLOR_TEXT_BODY: [number, number, number] = [51, 65, 85]; // #334155
const COLOR_TEXT_MUTED: [number, number, number] = [100, 116, 139]; // #64748b
const COLOR_BORDER: [number, number, number] = [203, 213, 225]; // #cbd5e1
const COLOR_ROW_ALT: [number, number, number] = [248, 250, 252]; // #f8fafc
const COLOR_WARN_BG: [number, number, number] = [254, 249, 235];
const COLOR_WARN_BORDER: [number, number, number] = [217, 155, 38];

const PAGE_MARGIN_X = 16;
const CONTENT_WIDTH = 178; // 210 - 16*2

/**
 * Canonical German download catalog lookup so PDFs always render in clean
 * WinAnsi-safe German regardless of UI locale (prevents Cyrillic/Arabic glyph corruption
 * in jsPDF standard Helvetica while delivering official German MVZ forms).
 */
const CANONICAL_ITEMS_BY_ID: Record<string, DownloadItem> = (() => {
  const map: Record<string, DownloadItem> = {};
  for (const entry of generalDownloads) {
    map[entry.id] = entry;
  }
  for (const list of Object.values(specialtyDownloads)) {
    for (const entry of list) {
      map[entry.id] = entry;
    }
  }
  return map;
})();

function resolveCanonicalItem(item: DownloadItem): DownloadItem {
  return CANONICAL_ITEMS_BY_ID[item.id] ?? item;
}

/**
 * Draws the standard NabiOta MVZ header and returns the Y coordinate where body content can start.
 */
function drawHeader(
  doc: jsPDF,
  title: string,
  categoryBadge: string,
  instruction?: string
): number {
  // Top brand colored accent bars
  doc.setFillColor(...COLOR_PRIMARY);
  doc.rect(0, 0, 210, 4.5, "F");
  doc.setFillColor(...COLOR_GOLD);
  doc.rect(0, 4.5, 210, 1.2, "F");

  // Clinic title
  doc.setTextColor(...COLOR_PRIMARY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(17);
  doc.text("NabiOta MVZ", PAGE_MARGIN_X, 16);

  // Subtitle & locations
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_TEXT_MUTED);
  doc.text(
    "Medizinisches Versorgungszentrum für Allgemein- und Fachärztliche Versorgung",
    PAGE_MARGIN_X,
    21
  );
  doc.text(
    "Standorte: Mönchengladbach · Viersen · Düsseldorf  |  Tel: +49 2161 6782683  |  www.nabiota-mvz.de",
    PAGE_MARGIN_X,
    25.5
  );

  // Category Badge (top right, auto-sized)
  const badgeText = categoryBadge.toUpperCase();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.5);
  const badgeWidth = Math.max(42, Math.min(72, doc.getTextWidth(badgeText) + 10));
  const badgeX = 194 - badgeWidth;
  doc.setFillColor(235, 245, 255);
  doc.setDrawColor(...COLOR_SECONDARY);
  doc.setLineWidth(0.3);
  doc.roundedRect(badgeX, 11.5, badgeWidth, 7.5, 2, 2, "FD");
  doc.setTextColor(...COLOR_SECONDARY);
  doc.text(badgeText, badgeX + badgeWidth / 2, 16.5, { align: "center" });

  // Divider
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.4);
  doc.line(PAGE_MARGIN_X, 29, 194, 29);

  // Document Title (auto-wrapped)
  doc.setTextColor(...COLOR_PRIMARY);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  const titleLines = doc.splitTextToSize(title, CONTENT_WIDTH) as string[];
  doc.text(titleLines, PAGE_MARGIN_X, 36.5);

  const titleBottomY = 36.5 + (titleLines.length - 1) * 5.6;

  // Instruction banner (dynamically sized)
  const instrText =
    instruction ||
    "Bitte füllen Sie diesen Bogen leserlich aus und bringen Sie ihn zu Ihrem Untersuchungstermin mit.";
  doc.setFont("helvetica", "italic");
  doc.setFontSize(7.5);
  const instrLines = doc.splitTextToSize(instrText, CONTENT_WIDTH - 6) as string[];
  const instrH = Math.max(6.5, instrLines.length * 3.8 + 3);
  const instrY = titleBottomY + 3.5;

  doc.setFillColor(...COLOR_ROW_ALT);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(PAGE_MARGIN_X, instrY, CONTENT_WIDTH, instrH, 1.5, 1.5, "FD");
  doc.setTextColor(71, 85, 105);
  doc.text(instrLines, PAGE_MARGIN_X + 3, instrY + 4.3);

  return instrY + instrH + 6;
}

/**
 * Standard Footer with optional signature and date fields
 */
function drawFooter(doc: jsPDF, showSignature: boolean = true) {
  const y = 270;

  if (showSignature) {
    doc.setDrawColor(180, 190, 205);
    doc.setLineWidth(0.35);

    doc.line(PAGE_MARGIN_X, y, 75, y);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.5);
    doc.setTextColor(...COLOR_TEXT_MUTED);
    doc.text("Ort, Datum", PAGE_MARGIN_X, y + 4);

    doc.line(100, y, 194, y);
    doc.text("Unterschrift Patient(in) / gesetzl. Vertreter", 100, y + 4);
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(6.8);
  doc.setTextColor(148, 163, 184);
  doc.text(
    "NabiOta MVZ GmbH · Formular-Version 2026/2027 · Gültig für alle Praxisstandorte · Dokument vertraulich behandeln",
    105,
    289,
    { align: "center" }
  );
}

/**
 * Draws a section subheading and returns Y coordinate for content below it.
 */
function drawSectionHeading(doc: jsPDF, title: string, y: number): number {
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9.5);
  doc.setTextColor(...COLOR_PRIMARY);
  doc.text(title, PAGE_MARGIN_X, y);

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.25);
  doc.line(PAGE_MARGIN_X, y + 1.5, 194, y + 1.5);
  return y + 6.5;
}

/**
 * Draws a labeled input box for handwriting.
 */
function drawInputField(
  doc: jsPDF,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number = 7.5
) {
  doc.setFont("helvetica", "normal");
  doc.setFontSize(7.5);
  doc.setTextColor(71, 85, 105);
  doc.text(label, x, y - 1.2);

  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(...COLOR_BORDER);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, w, h, 1, 1, "FD");
}

/**
 * Draws a compact 1-row patient identification strip and returns Y below it.
 */
function drawPatientStrip(
  doc: jsPDF,
  y: number,
  thirdLabel: string = "Termindatum"
): number {
  const afterHeading = drawSectionHeading(doc, "Patienten-Stammdaten", y);
  const fieldY = afterHeading + 1.5;
  drawInputField(doc, "Name, Vorname", 16, fieldY, 92, 7.5);
  drawInputField(doc, "Geburtsdatum", 112, fieldY, 40, 7.5);
  drawInputField(doc, thirdLabel, 156, fieldY, 38, 7.5);
  return fieldY + 13;
}

/**
 * Draws a square checkbox with auto-wrapped label and returns the Y below it.
 */
function drawCheckbox(
  doc: jsPDF,
  label: string,
  x: number,
  y: number,
  maxWidth: number = 170,
  size: number = 3.6
): number {
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.rect(x, y, size, size);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_TEXT_DARK);
  const lines = doc.splitTextToSize(label, maxWidth - size - 3) as string[];
  doc.text(lines, x + size + 2.5, y + size - 0.6);

  return y + Math.max(6.2, lines.length * 4 + 2.2);
}

/**
 * Draws a dynamically-sized card box with optional bold title and wrapped body text.
 */
function drawInfoCard(
  doc: jsPDF,
  y: number,
  title: string | null,
  body: string,
  variant: "neutral" | "warn" = "neutral"
): number {
  const innerW = CONTENT_WIDTH - 6;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  const bodyLines = doc.splitTextToSize(body, innerW) as string[];

  const titleHeight = title ? 5.5 : 0;
  const boxH = 4.5 + titleHeight + bodyLines.length * 3.85 + 2.5;

  if (variant === "warn") {
    doc.setFillColor(...COLOR_WARN_BG);
    doc.setDrawColor(...COLOR_WARN_BORDER);
  } else {
    doc.setFillColor(...COLOR_ROW_ALT);
    doc.setDrawColor(...COLOR_BORDER);
  }
  doc.setLineWidth(0.3);
  doc.roundedRect(PAGE_MARGIN_X, y, CONTENT_WIDTH, boxH, 1.5, 1.5, "FD");

  let textY = y + 5;
  if (title) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(8.5);
    doc.setTextColor(...COLOR_PRIMARY);
    doc.text(title, PAGE_MARGIN_X + 3, textY);
    textY += 4.8;
  }

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8);
  doc.setTextColor(...COLOR_TEXT_BODY);
  doc.text(bodyLines, PAGE_MARGIN_X + 3, textY);

  return y + boxH + 3.2;
}

/**
 * Draws a bullet list and returns the Y below it.
 */
function drawBulletList(
  doc: jsPDF,
  items: string[],
  startY: number,
  lineStep: number = 3.9
): number {
  let y = startY;
  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.2);

  for (const item of items) {
    doc.setFillColor(...COLOR_SECONDARY);
    doc.circle(PAGE_MARGIN_X + 1.5, y - 1, 0.9, "F");

    doc.setTextColor(...COLOR_TEXT_DARK);
    const lines = doc.splitTextToSize(item, CONTENT_WIDTH - 6) as string[];
    doc.text(lines, PAGE_MARGIN_X + 5, y);
    y += lines.length * lineStep + 2.4;
  }

  return y;
}

interface TableCol {
  title: string;
  w: number;
}

/**
 * Draws a clean full-width (178mm) table with automatic column clamping and returns Y below it.
 */
function drawTable(
  doc: jsPDF,
  cols: TableCol[],
  numRows: number,
  startY: number,
  rowH: number,
  rowLabelPrefix?: string
): number {
  const headerH = 8;
  doc.setFillColor(...COLOR_PRIMARY);
  doc.rect(PAGE_MARGIN_X, startY, CONTENT_WIDTH, headerH, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(7.2);
  doc.setTextColor(255, 255, 255);

  let curX = PAGE_MARGIN_X;
  for (const col of cols) {
    const fitted = doc.splitTextToSize(col.title, col.w - 2.5) as string[];
    if (fitted.length > 1) {
      doc.text(fitted.slice(0, 2), curX + 1.4, startY + 3.3);
    } else {
      doc.text(fitted[0] ?? "", curX + 1.4, startY + 5.2);
    }
    curX += col.w;
  }

  let rowY = startY + headerH;
  for (let r = 0; r < numRows; r++) {
    if (r % 2 === 1) {
      doc.setFillColor(...COLOR_ROW_ALT);
      doc.rect(PAGE_MARGIN_X, rowY, CONTENT_WIDTH, rowH, "F");
    }

    doc.setDrawColor(...COLOR_BORDER);
    doc.setLineWidth(0.2);
    doc.rect(PAGE_MARGIN_X, rowY, CONTENT_WIDTH, rowH);

    if (rowLabelPrefix) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(7.3);
      doc.setTextColor(...COLOR_TEXT_MUTED);
      doc.text(`${rowLabelPrefix} ${r + 1}:`, PAGE_MARGIN_X + 1.8, rowY + rowH * 0.62);
    }

    let lineX = PAGE_MARGIN_X;
    for (let i = 0; i < cols.length - 1; i++) {
      lineX += cols[i].w;
      doc.line(lineX, rowY, lineX, rowY + rowH);
    }

    rowY += rowH;
  }

  return rowY + 4;
}

/* ============================================================================
 * 1. ALLGEMEINE UNTERLAGEN (6)
 * ========================================================================== */

function renderAufnahmebogen(doc: jsPDF, startY: number) {
  let y = drawSectionHeading(doc, "1. Persönliche Angaben / Personal Details", startY);
  y += 1.5;
  drawInputField(doc, "Name / Nachname", 16, y, 86);
  drawInputField(doc, "Vorname", 108, y, 86);
  y += 14;
  drawInputField(doc, "Geburtsdatum", 16, y, 56);
  drawInputField(doc, "Geschlecht (m / w / d)", 76, y, 54);
  drawInputField(doc, "Staatsangehörigkeit", 134, y, 60);
  y += 14;
  drawInputField(doc, "Straße und Hausnummer", 16, y, 126);
  drawInputField(doc, "PLZ / Ort", 146, y, 48);
  y += 14;
  drawInputField(doc, "Telefon / Mobilfunk", 16, y, 86);
  drawInputField(doc, "E-Mail-Adresse", 108, y, 86);
  y += 15;

  y = drawSectionHeading(doc, "2. Krankenversicherung / Health Insurance", y);
  drawCheckbox(doc, "Gesetzlich versichert (GKV)", 16, y, 65);
  drawCheckbox(doc, "Privat versichert (PKV)", 85, y, 60);
  drawCheckbox(doc, "Selbstzahler", 150, y, 44);
  y += 10.5;
  drawInputField(doc, "Name der Krankenkasse / Versicherung", 16, y, 108);
  drawInputField(doc, "Versichertennummer", 128, y, 66);
  y += 15;

  y = drawSectionHeading(doc, "3. Hausarzt & Notfallkontakt", y);
  y += 1.5;
  drawInputField(doc, "Hausarzt / Überweisende Praxis", 16, y, 108);
  drawInputField(doc, "Ort der Praxis", 128, y, 66);
  y += 14;
  drawInputField(doc, "Notfallkontakt: Name & Verwandtschaftsgrad", 16, y, 108);
  drawInputField(doc, "Notfallkontakt Telefon", 128, y, 66);
  y += 15;

  y = drawSectionHeading(doc, "4. Einwilligung & Bestätigung", y);
  y = drawCheckbox(doc, "Ich bin mit der telefonischen Kontaktaufnahme für Terminabsprachen einverstanden.", 16, y);
  y = drawCheckbox(doc, "Ich bin mit dem Erhalt von Terminerinnerungen per SMS / E-Mail einverstanden.", 16, y);
  drawCheckbox(doc, "Ich bestätige die Richtigkeit der Angaben und erkenne die Datenschutzhinweise an.", 16, y);

  drawFooter(doc, true);
}

function renderAnamnesebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Größe / Gewicht");

  y = drawSectionHeading(doc, "2. Vorerkrankungen (Zutreffendes bitte ankreuzen)", y);
  const col1 = [
    "Bluthochdruck (Hypertonie)",
    "Koronare Herzkrankheit / Herzinfarkt",
    "Herzrhythmusstörungen / Vorhofflimmern",
    "Diabetes mellitus (Zuckerkrankheit)",
    "Asthma bronchiale / COPD",
    "Schilddrüsenerkrankung",
  ];
  const col2 = [
    "Schlaganfall / TIA",
    "Nierenfunktionsstörung",
    "Magen- / Darmerkrankung",
    "Krebserkrankung / Tumor",
    "Infektionskrankheit (z.B. Hepatitis)",
    "Epilepsie / Krampfanfälle",
  ];

  let y1 = y;
  for (const c of col1) y1 = drawCheckbox(doc, c, 16, y1, 88);
  let y2 = y;
  for (const c of col2) y2 = drawCheckbox(doc, c, 108, y2, 86);
  y = Math.max(y1, y2) + 4;

  y = drawSectionHeading(doc, "3. Allergien & Unverträglichkeiten", y);
  drawCheckbox(doc, "Keine bekannten Allergien", 16, y, 56);
  drawCheckbox(doc, "Penicillin / Antibiotika", 76, y, 56);
  drawCheckbox(doc, "Röntgenkontrastmittel", 136, y, 58);
  y += 10.5;
  drawInputField(doc, "Sonstige Allergien (z.B. Pflaster, Latex, Nahrungsmittel, Pollen)", 16, y, 178, 8.5);
  y += 15;

  y = drawSectionHeading(doc, "4. Frühere Operationen & Implantate", y);
  y += 1.5;
  drawInputField(doc, "Bisherige Operationen (mit ungefährem Jahr)", 16, y, 178, 10);
  y += 13;
  drawCheckbox(doc, "Herzschrittmacher / Defibrillator", 16, y, 64);
  drawCheckbox(doc, "Künstliche Gelenke / Metall", 82, y, 66);
  drawCheckbox(doc, "Gefäßstents", 150, y, 44);
  y += 10;

  y = drawSectionHeading(doc, "5. Besondere Medikamente & Lebensgewohnheiten", y);
  y = drawCheckbox(doc, "Ich nehme Blutverdünner ein (z.B. Marcumar, Eliquis, Xarelto, ASS, Clopidogrel)", 16, y);
  y = drawCheckbox(doc, "Ich nehme regelmäßig Schmerzmittel, Kortison oder Immunsuppressiva ein", 16, y);
  drawCheckbox(doc, "Raucher(in) / Ex-Raucher(in)", 16, y, 70);
  drawCheckbox(doc, "Regelmäßiger Alkoholkonsum", 95, y, 90);

  drawFooter(doc, true);
}

function renderMedikamentenplan(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Stand / Datum");

  y = drawSectionHeading(doc, "Aktuelle Medikation (Regelmäßig und bei Bedarf)", y);

  // Sum: 56 + 22 + 16 + 16 + 16 + 16 + 36 = 178 mm
  const cols: TableCol[] = [
    { title: "Medikament / Wirkstoff", w: 56 },
    { title: "Stärke", w: 22 },
    { title: "Morg.", w: 16 },
    { title: "Mitt.", w: 16 },
    { title: "Abends", w: 16 },
    { title: "Nacht", w: 16 },
    { title: "Grund / Hinweis", w: 36 },
  ];

  y = drawTable(doc, cols, 12, y, 11);

  drawInfoCard(
    doc,
    y,
    "Wichtiger Hinweis",
    "Bitte tragen Sie auch rezeptfreie Präparate, Vitamine, pflanzliche Mittel und Bedarfsmedikamente ein und bringen Sie zu Ihrem Termin nach Möglichkeit die Originalverpackungen mit.",
    "neutral"
  );

  drawFooter(doc, true);
}

function renderDatenschutzinformationen(doc: jsPDF, startY: number) {
  let y = drawSectionHeading(doc, "1. Verantwortliche Stelle im Sinne der DSGVO", startY);
  y = drawInfoCard(
    doc,
    y,
    "NabiOta MVZ für hausärztliche und fachärztliche Versorgung GmbH",
    "Standorte: Bismarckstr. 106 (41061 Mönchengladbach) · Theodor-Heuss-Platz 10 (41747 Viersen) · Münsterstr. 519 (40472 Düsseldorf) | Tel.: +49 2161 6782683 | E-Mail: info@nabiota-mvz.de"
  );

  y = drawSectionHeading(doc, "2. Zweck und Rechtsgrundlage der Verarbeitung", y + 1);
  y = drawBulletList(
    doc,
    [
      "Die Verarbeitung Ihrer Personen- und Gesundheitsdaten erfolgt zur Erfüllung des medizinischen Behandlungsvertrages sowie gesetzlicher Dokumentations- und Abrechnungspflichten (Art. 6 Abs. 1 lit. b, c DSGVO i.V.m. Art. 9 Abs. 2 lit. h DSGVO und § 630f BGB).",
      "Ohne die Erhebung dieser Daten ist eine sorgfältige ärztliche Diagnose, Behandlung und Abrechnung gegenüber Ihrer Krankenkasse oder Versicherung nicht möglich.",
    ],
    y
  );

  y = drawSectionHeading(doc, "3. Empfänger, Schweigepflicht & Standortverbund", y + 2);
  y = drawBulletList(
    doc,
    [
      "Alle Ärztinnen, Ärzte und Mitarbeitenden des MVZ unterliegen der gesetzlichen ärztlichen Schweigepflicht (§ 203 StGB).",
      "Eine Übermittlung an Labore, Krankenkassen, die Kassenärztliche Vereinigung oder mit- und weiterbehandelnde Ärztinnen/Ärzte erfolgt ausschließlich im gesetzlich zulässigen Rahmen oder auf Grundlage Ihrer schriftlichen Einwilligung.",
      "Innerhalb unseres MVZ werden Befunde über eine gemeinsam gesicherte Patientenakte nur für Ihre konkrete Behandlung bereitgestellt.",
    ],
    y
  );

  y = drawSectionHeading(doc, "4. Speicherdauer und Ihre Betroffenenrechte", y + 2);
  y = drawBulletList(
    doc,
    [
      "Patientenunterlagen werden gemäß § 630f Abs. 3 BGB mindestens 10 Jahre nach Abschluss der Behandlung aufbewahrt (sofern keine längeren gesetzlichen Fristen gelten).",
      "Sie haben jederzeit das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung (Art. 16 DSGVO), Löschung im Rahmen der gesetzlichen Vorgaben (Art. 17 DSGVO), Einschränkung der Verarbeitung (Art. 18 DSGVO) sowie Beschwerde bei der zuständigen Datenschutzaufsichtsbehörde (LDI NRW, Düsseldorf).",
    ],
    y
  );

  drawFooter(doc, false);
}

function renderBefunduebermittlung(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Telefon (für Rückfragen)");

  y = drawSectionHeading(doc, "2. Art der Befundübermittlung (bitte ankreuzen)", y);
  y = drawCheckbox(doc, "Anforderung von Vorbefunden AN das NabiOta MVZ (von vorbehandelnder Praxis / Klinik)", 16, y);
  y = drawCheckbox(doc, "Übermittlung von Befunden DES NabiOta MVZ an mit-/weiterbehandelnde Praxis oder mich selbst", 16, y);
  y += 2;

  y = drawSectionHeading(doc, "3. Beteiligte Praxis / Klinik / Empfänger", y);
  y += 1.5;
  drawInputField(doc, "Name der Praxis / Klinik / Ärztin / Arzt", 16, y, 118);
  drawInputField(doc, "Telefon / Fax (falls bekannt)", 138, y, 56);
  y += 14;
  drawInputField(doc, "Anschrift (Straße, PLZ, Ort)", 16, y, 178);
  y += 15;

  y = drawSectionHeading(doc, "4. Gewünschte Unterlagen & Zeitraum", y);
  drawCheckbox(doc, "Arztbriefe / Entlassungsberichte", 16, y, 64);
  drawCheckbox(doc, "Laborwerte", 84, y, 42);
  drawCheckbox(doc, "EKG / Langzeitmessungen / Lufu", 130, y, 64);
  y += 7;
  drawCheckbox(doc, "Endoskopiebefunde / Histologie", 16, y, 64);
  drawCheckbox(doc, "Bildgebung (MRT/CT/Röntgen inkl. CD)", 84, y, 110);
  y += 11;
  drawInputField(doc, "Behandlungszeitraum / Sonstige angeforderte Unterlagen", 16, y, 178, 8.5);
  y += 15;

  y = drawSectionHeading(doc, "5. Schweigepflichtentbindung & Übergabeweg", y);
  y = drawCheckbox(
    doc,
    "Ich entbinde die oben genannte Stelle bzw. das NabiOta MVZ für die Übermittlung der angegebenen medizinischen Unterlagen ausdrücklich von der ärztlichen Schweigepflicht.",
    16,
    y
  );
  drawCheckbox(doc, "Persönliche Abholung in der Praxis", 16, y, 75);
  drawCheckbox(doc, "Postversand an genannte Anschrift", 96, y, 95);

  drawFooter(doc, true);
}

function renderTerminvorbereitung(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Uhrzeit / Standort");

  y = drawSectionHeading(doc, "Checkliste: Bitte zum Arzttermin mitbringen", y);
  const items = [
    "Elektronische Gesundheitskarte (Versichertenkarte) bzw. Versicherungsnachweis (PKV).",
    "Aktuelle Überweisung der Haus- oder Facharztpraxis (falls vorhanden).",
    "Vorbefunde, Entlassungsberichte aus Krankenhäusern und aktuelle Laborergebnisse.",
    "Röntgen-, CT- oder MRT-Aufnahmen auf CD/DVD oder als QR-Code inkl. schriftlichem Befund.",
    "Vollständigen, aktuellen Medikamentenplan (inkl. rezeptfreier Präparate).",
    "Bei Bedarf: Impfpass, Allergiepass, Schrittmacherausweis, Lesebrille oder Hörgerät.",
  ];
  for (const item of items) {
    y = drawCheckbox(doc, item, 16, y);
  }

  y = drawSectionHeading(doc, "Organisatorische Hinweise für einen reibungslosen Ablauf", y + 4);
  y = drawBulletList(
    doc,
    [
      "Bitte erscheinen Sie etwa 10 Minuten vor Ihrem vereinbarten Termin zur Anmeldung.",
      "Falls Blutuntersuchungen oder Bauch-Ultraschall geplant sind, beachten Sie bitte eventuelle Nüchtern-Vorgaben.",
      "Sollten Sie einen Termin nicht wahrnehmen können, sagen Sie diesen bitte mindestens 24 Stunden vorher ab.",
    ],
    y
  );

  y = drawSectionHeading(doc, "Meine wichtigsten Fragen an das Ärzteteam", y + 2);
  drawInputField(doc, "Notizen / Symptome / offene Fragen:", 16, y + 3, 178, 36);

  drawFooter(doc, false);
}

/* ============================================================================
 * 2. ALLGEMEINMEDIZIN (3)
 * ========================================================================== */

function renderBlutdrucktagebuch(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Ziel-Blutdruck (Arzt)");

  y = drawSectionHeading(doc, "14-Tage-Protokoll (Morgens & Abends vor Einnahme der Medikamente)", y);

  // Sum: 32 + 28 + 18 + 28 + 18 + 54 = 178 mm
  const cols: TableCol[] = [
    { title: "Tag / Datum", w: 32 },
    { title: "Morgens RR", w: 28 },
    { title: "Puls", w: 18 },
    { title: "Abends RR", w: 28 },
    { title: "Puls", w: 18 },
    { title: "Bemerkung (z.B. Stress)", w: 54 },
  ];

  y = drawTable(doc, cols, 14, y, 9.5, "Tag");

  drawInfoCard(
    doc,
    y,
    "So messen Sie richtig",
    "Vor jeder Messung 5 Minuten ruhig sitzen. Nicht direkt nach Kaffee, Nikotin oder körperlicher Belastung messen. Manschette auf Herzhöhe anlegen und nicht sprechen.",
    "neutral"
  );

  drawFooter(doc, false);
}

function renderVorsorgeCheckliste(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Standort");

  y = drawSectionHeading(doc, "1. Gewünschte Vorsorgeuntersuchung", y);
  drawCheckbox(doc, "Gesundheits-Check-up (ab 35 J. / 18-34 J.)", 16, y, 86);
  drawCheckbox(doc, "Hautkrebs-Screening", 108, y, 86);
  y += 7;
  drawCheckbox(doc, "Krebsfrüherkennung / Stuhltest", 16, y, 86);
  drawCheckbox(doc, "DMP / Chroniker-Kontrolle", 108, y, 86);
  y += 10;

  y = drawSectionHeading(doc, "2. Vorbereitung auf den Vorsorgetermin", y);
  y = drawCheckbox(doc, "Bei geplanter Blutentnahme: 8-12 Stunden vorher nüchtern bleiben (stilles Wasser ist erlaubt).", 16, y);
  y = drawCheckbox(doc, "Gelben Impfpass zur Überprüfung des Impfstatus mitbringen.", 16, y);
  y = drawCheckbox(doc, "Aktuellen Medikamentenplan sowie eventuelle Vorbefunde anderer Praxen bereithalten.", 16, y);
  y += 3;

  y = drawSectionHeading(doc, "3. Kurz-Check für das ärztliche Gespräch", y);
  y = drawCheckbox(doc, "Haben sich Gewicht, Schlaf oder Leistungsfähigkeit in den letzten Monaten verändert?", 16, y);
  y = drawCheckbox(doc, "Gibt es in der nahen Familie Herzinfarkte, Schlaganfälle, Diabetes oder Tumorerkrankungen?", 16, y);
  y = drawCheckbox(doc, "Wünschen Sie eine Beratung zu Ernährung, Bewegung, Stressabbau oder Raucherentwöhnung?", 16, y);

  y += 3;
  drawInputField(doc, "Weitere Themen oder Beschwerden, die Sie ansprechen möchten:", 16, y + 3, 178, 34);

  drawFooter(doc, false);
}

function renderImpfberatungVorbereitung(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termindatum");

  y = drawSectionHeading(doc, "1. Anlass der Impfberatung", y);
  drawCheckbox(doc, "Prüfung / Auffrischung der Standardimpfungen (STIKO)", 16, y, 92);
  drawCheckbox(doc, "Reiseimpfberatung", 112, y, 82);
  y += 10.5;

  drawInputField(doc, "Falls Reiseimpfung: Reiseziel(e) / Länder", 16, y, 108);
  drawInputField(doc, "Abreisedatum & Reisedauer", 128, y, 66);
  y += 14;

  y = drawSectionHeading(doc, "2. Wichtige medizinische Vorab-Fragen", y);
  y = drawCheckbox(doc, "Mein Impfpass (auch ältere Ausweise) liegt mir vor und wird zum Termin mitgebracht.", 16, y);
  y = drawCheckbox(doc, "Es bestehen aktuell akute Infekte, Fieber oder eine Antibiotikatherapie.", 16, y);
  y = drawCheckbox(doc, "Es sind Allergien gegen Impfbestandteile (z.B. Hühnereiweiß, Neomycin, Latex) bekannt.", 16, y);
  y = drawCheckbox(doc, "Es bestand nach einer früheren Impfung einmal eine stärkere Impfreaktion.", 16, y);
  y = drawCheckbox(doc, "Aktuell liegt eine Schwangerschaft oder Stillzeit vor.", 16, y);
  y = drawCheckbox(doc, "Einnahme von Blutverdünnern oder Medikamenten, die das Immunsystem beeinflussen.", 16, y);

  y += 3;
  drawInputField(doc, "Bisherige Allergien, Vorerkrankungen oder konkrete Impfwünsche:", 16, y + 3, 178, 22);

  drawFooter(doc, true);
}

/* ============================================================================
 * 3. KARDIOLOGIE (3)
 * ========================================================================== */

function renderHerzKreislaufFragebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Größe / Gewicht");

  y = drawSectionHeading(doc, "Kardiale Leitsymptome (Zutreffendes bitte ankreuzen)", y);
  const cardioSymptoms = [
    "Druck-, Engegefühl oder Brennen hinter dem Brustbein (Brustschmerz)",
    "Ausstrahlung von Schmerzen in linken Arm, Hals, Unterkiefer oder Rücken",
    "Atemnot bei körperlicher Belastung (z.B. Treppensteigen)",
    "Atemnot im Liegen / Notwendigkeit mit erhöhtem Oberkörper zu schlafen",
    "Herzrasen, unregelmäßiger Puls oder spürbares Herzstolpern",
    "Schwindelattacken, Schwarzwerden vor den Augen oder kurze Ohnmachten (Synkopen)",
    "Wassereinlagerungen / geschwollene Beine oder Knöchel (Ödeme)",
    "Nächtliches Wasserlassen (mehrmaliges Aufstehen pro Nacht)",
  ];
  for (const s of cardioSymptoms) {
    y = drawCheckbox(doc, s, 16, y);
  }

  y = drawSectionHeading(doc, "Kardiovaskuläre Risikofaktoren", y + 3);
  drawCheckbox(doc, "Bekannter Bluthochdruck", 16, y, 60);
  drawCheckbox(doc, "Erhöhte Cholesterinwerte", 80, y, 60);
  drawCheckbox(doc, "Diabetes mellitus", 145, y, 49);
  y += 7;
  drawCheckbox(doc, "Raucher(in) / Ex-Raucher(in)", 16, y, 62);
  drawCheckbox(doc, "Herzinfarkt / Schlaganfall in der Familie vor dem 60. Lebensjahr", 80, y, 114);
  y += 10;

  y = drawSectionHeading(doc, "Aktuelle Beschwerden & Dauer", y);
  drawInputField(doc, "Seit wann bestehen die Beschwerden und in welchen Situationen treten sie auf?", 16, y + 3, 178, 18);

  drawFooter(doc, true);
}

function renderLangzeitEkgBlutdruckHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Untersuchungsdatum");

  y = drawSectionHeading(doc, "1. Wichtige Verhaltensregeln während der 24-Stunden-Messung", y);
  y = drawBulletList(
    doc,
    [
      "Bitte duschen oder baden Sie vor dem Anlegen des Geräts - während der Tragezeit darf das Gerät nicht nass werden.",
      "Tragen Sie bequeme, lockere Oberbekleidung (z.B. Hemd oder T-Shirt mit weiterem Ärmel für die Blutdruckmanschette).",
      "Gestalten Sie Ihren Tagesablauf möglichst normal, damit aussagekräftige Alltagsdaten aufgezeichnet werden.",
      "Bei Langzeit-Blutdruckmessung: Wenn die Manschette aufpumpt, halten Sie den Arm kurz ruhig und entspannt.",
      "Bitte entfernen Sie keine Elektroden oder Kabel eigenständig und schalten Sie das Gerät nicht aus.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Ihr 24-Stunden-Tätigkeitsprotokoll (bitte beim Tragen ausfüllen)", y + 2);
  // Sum: 26 + 56 + 56 + 40 = 178 mm
  const cols: TableCol[] = [
    { title: "Uhrzeit", w: 26 },
    { title: "Tätigkeit (z.B. Gehen, Ruhe, Schlaf)", w: 56 },
    { title: "Beschwerden (z.B. Herzrasen, Schwindel)", w: 56 },
    { title: "Medikamente", w: 40 },
  ];
  y = drawTable(doc, cols, 9, y, 9.5);

  drawInfoCard(
    doc,
    y,
    "Geräte-Rückgabe",
    "Bitte bringen Sie das Messgerät nebst diesem ausgefüllten Protokoll pünktlich zum vereinbarten Rückgabetermin in unsere Praxis zurück.",
    "neutral"
  );

  drawFooter(doc, false);
}

function renderBelastungstestHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termin / Uhrzeit");

  y = drawSectionHeading(doc, "1. Kleidung & Vorbereitung am Untersuchungstag", y);
  y = drawBulletList(
    doc,
    [
      "Bitte bringen Sie bequeme Sportkleidung (Hose/Shorts) sowie feste Sportschuhe (keine offenen Sandalen oder Absätze) mit.",
      "Nehmen Sie gern ein kleines Handtuch und bei Bedarf etwas stilles Wasser für nach der Untersuchung mit.",
      "Essen Sie etwa 2 Stunden vor der Belastungsuntersuchung keine schwere oder üppige Mahlzeit (bitte auch nicht völlig nüchtern erscheinen).",
      "Verzichten Sie 2-3 Stunden vor dem Test auf Kaffee, Energy-Drinks und Nikotin.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Hinweise zur Medikamenteneinnahme", y + 3);
  y = drawInfoCard(
    doc,
    y,
    "Wichtig: Medikamente nicht eigenmächtig absetzen",
    "Bestimmte Herz-Kreislauf-Medikamente (z.B. Betablocker) beeinflussen die Herzfrequenz unter Belastung. Ob Ihre Medikamente vor dem Test pausiert werden sollen, entscheidet Ihre Ärztin / Ihr Arzt individuell bei der Terminvereinbarung.",
    "warn"
  );

  y = drawSectionHeading(doc, "3. Wann der Test verschoben werden muss", y + 2);
  y = drawBulletList(
    doc,
    [
      "Bei akutem fieberhaftem Infekt, starker Erkältung oder Magen-Darm-Infekt.",
      "Bei neu aufgetretenen Brustschmerzen in Ruhe oder starkem Schwindel am Untersuchungstag.",
      "In diesem Fall bitten wir um rechtzeitige telefonische Mitteilung vor Ihrem Termin.",
    ],
    y
  );

  y = drawSectionHeading(doc, "Praxisvermerk zur Medikamenten-Einnahme vor diesem Termin", y + 2);
  drawCheckbox(doc, "Medikamente wie gewohnt einnehmen", 16, y, 85);
  drawCheckbox(doc, "Folgende Präparate am Testtag pausieren:", 105, y, 89);
  drawInputField(doc, "Präparat(e) / ärztlicher Hinweis:", 16, y + 11, 178, 11);

  drawFooter(doc, false);
}

/* ============================================================================
 * 4. GASTROENTEROLOGIE (4)
 * ========================================================================== */

function renderVerdauungsFragebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termindatum");

  y = drawSectionHeading(doc, "1. Aktuelle Magen-Darm-Beschwerden (bitte ankreuzen)", y);
  const gastroCol1 = [
    "Sodbrennen / saures Aufstoßen (Reflux)",
    "Oberbauchschmerzen / Magendruck",
    "Übelkeit, Völlegefühl oder Erbrechen",
    "Schluckbeschwerden / Kloßgefühl",
    "Blähungen / schmerzhafte Darmkrämpfe",
  ];
  const gastroCol2 = [
    "Durchfall (akut / chronisch)",
    "Verstopfung / erschwerter Stuhlgang",
    "Sichtbares Blut oder Schleim im Stuhl",
    "Ungewollter Gewichtsverlust",
    "Appetitlosigkeit / nächtliche Beschwerden",
  ];
  let y1 = y;
  for (const g of gastroCol1) y1 = drawCheckbox(doc, g, 16, y1, 88);
  let y2 = y;
  for (const g of gastroCol2) y2 = drawCheckbox(doc, g, 108, y2, 86);
  y = Math.max(y1, y2) + 3;

  y = drawSectionHeading(doc, "2. Verdacht auf Unverträglichkeiten & Stuhlgang", y);
  drawCheckbox(doc, "Laktose (Milchzucker)", 16, y, 56);
  drawCheckbox(doc, "Fruktose (Fruchtzucker)", 75, y, 58);
  drawCheckbox(doc, "Gluten / Weizen", 138, y, 56);
  y += 7;
  drawCheckbox(doc, "Histamin", 16, y, 48);
  drawCheckbox(doc, "Wechsel zwischen Durchfall und Verstopfung", 75, y, 115);
  y += 11;

  y = drawSectionHeading(doc, "3. Voruntersuchungen & familiäre Vorgeschichte", y);
  drawCheckbox(doc, "Magenspiegelung (Gastroskopie) in den letzten 5 Jahren durchgeführt", 16, y, 178);
  y += 6.5;
  drawCheckbox(doc, "Darmspiegelung (Koloskopie) in den letzten 10 Jahren durchgeführt", 16, y, 178);
  y += 6.5;
  drawCheckbox(doc, "Chronisch-entzündliche Darmerkrankung oder Darmkrebs in der Familie", 16, y, 178);
  y += 10;

  drawInputField(doc, "Seit wann bestehen die Beschwerden und wodurch werden sie ausgelöst / gelindert?", 16, y, 178, 16);

  drawFooter(doc, true);
}

function renderEndoskopieVorbereitung(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Uhrzeit");

  y = drawSectionHeading(doc, "Wichtige Schritt-für-Schritt-Vorbereitung vor der Endoskopie", y);

  const steps = [
    {
      time: "3 Tage vor dem Termin (bei Darmspiegelung):",
      text: "Keine körner- oder kernhaltigen Lebensmittel verzehren (z.B. Vollkornbrot, Müsli, Leinsamen, Tomaten, Weintrauben, Kiwis, Mohn). Körner und Schalen verstopfen das Endoskop.",
    },
    {
      time: "1 Tag vor dem Termin (Vortag):",
      text: "Leichtes Frühstück (z.B. Weißbrot mit Honig/Gelee). Danach keine feste Nahrung mehr. Ab dem Nachmittag Beginn mit der verordneten Darmlösung streng nach Praxisplan bzw. Packungsbeilage.",
    },
    {
      time: "Trinkmenge am Vortag:",
      text: "Zusätzlich zur Spüllösung reichlich klare Flüssigkeiten trinken (stilles Wasser, klarer Apfelsaft, heller Tee, klare Brühe). Keine Milch, kein Kaffee mit Milch, keine roten oder trüben Säfte.",
    },
    {
      time: "Am Untersuchungstag:",
      text: "Morgens zweite Dosis der Spüllösung trinken (bei Koloskopie). Bis 2 Stunden vor dem Termin ist nur noch klares Wasser erlaubt, danach absolut nüchtern bleiben (kein Kaugummi, kein Rauchen).",
    },
    {
      time: "Bei Magenspiegelung (Gastroskopie) ohne Darmspiegelung:",
      text: "Am Vorabend leichtes Abendessen bis 20:00 Uhr. Mindestens 6 Stunden vor der Untersuchung nichts mehr essen; bis 2 Stunden vorher noch schluckweise klares Wasser.",
    },
  ];

  for (const s of steps) {
    y = drawInfoCard(doc, y, s.time, s.text, "neutral");
  }

  drawInfoCard(
    doc,
    y + 1,
    "Hinweis zur Kurznarkose (Sedierung)",
    "Bei geplanter Sedierung müssen Sie von einer volljährigen Begleitperson abgeholt werden und dürfen 24 Stunden nicht aktiv am Straßenverkehr teilnehmen.",
    "warn"
  );

  drawFooter(doc, false);
}

function renderMedikamenteneinnahmeGastro(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Eingriffsdatum");

  y = drawInfoCard(
    doc,
    y,
    "Wichtiger Grundsatz vor endoskopischen Eingriffen",
    "Bitte setzen Sie Blutverdünner oder Diabetesmedikamente niemals eigenmächtig ab. Die individuelle Pausierung oder Umstellung wird ausschließlich ärztlich anhand Ihres persönlichen Risikos festgelegt.",
    "warn"
  );

  y = drawSectionHeading(doc, "1. Blutverdünnende Medikamente (Antikoagulanzien / Thrombozytenhemmer)", y + 1);
  y = drawBulletList(
    doc,
    [
      "ASS 100 mg: Bei rein diagnostischer Spiegelung oft fortführbar; vor größerer Polypenabtragung nach ärztlicher Rücksprache.",
      "Clopidogrel, Prasugrel, Ticagrelor: Pausierung nur nach vorheriger Rücksprache mit Kardiologie / Hausarzt.",
      "Marcumar / Falithrom: Benötigt i.d.R. zeitnahen INR-Kontrollwert und ggf. Überbrückung (Bridging).",
      "DOAK (Eliquis, Xarelto, Lixiana, Pradaxa): Einnahmepause meist 24-48 Stunden vorher je nach Nierenfunktion und Eingriffsrisiko.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Diabetes-, Eisen- und Dauermedikamente", y + 1);
  y = drawBulletList(
    doc,
    [
      "Diabetes-Medikamente & Insulin: Während der Nüchternphase droht Unterzuckerung - Metformin, SGLT2-Hemmer sowie Insulindosen müssen für den Vorbereitungstag angepasst werden.",
      "Eisenpräparate (Tabletten/Kapseln): Bitte 5-7 Tage vor einer Darmspiegelung pausieren (färben den Stuhl schwarz und erschweren die Beurteilung).",
      "Blutdruck- & Schilddrüsenmedikamente: Morgens am Untersuchungstag i.d.R. mit einem kleinen Schluck klarem Wasser einnehmen.",
    ],
    y
  );

  y = drawSectionHeading(doc, "3. Ärztliche Festlegung für Ihren Termin", y + 2);
  drawInputField(doc, "Vom Praxisteam / Arzt eingetragene individuelle Medikamenten-Anweisung:", 16, y + 3, 178, 22);

  drawFooter(doc, true);
}

function renderNachSedierungHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Untersuchungsdatum");

  y = drawInfoCard(
    doc,
    y,
    "24 Stunden nach einer Sedierung (Kurznarkose) unbedingt beachten",
    "Auch wenn Sie sich nach dem Aufwachen bereits wieder wach und orientiert fühlen, sind Reaktionsvermögen, Konzentration und Urteilsfähigkeit durch die Medikamente noch bis zu 24 Stunden eingeschränkt.",
    "warn"
  );

  y = drawSectionHeading(doc, "Verhaltensregeln am Untersuchungstag (24 Stunden nach Eingriff)", y + 2);
  y = drawBulletList(
    doc,
    [
      "Keine aktive Teilnahme am Straßenverkehr: Weder Auto, Motorrad, Fahrrad noch E-Scooter selbst fahren.",
      "Abholung: Sie dürfen die Praxis ausschließlich in Begleitung einer volljährigen Vertrauensperson verlassen (kein unbegleiteter Heimweg mit öffentlichen Verkehrsmitteln).",
      "Keine gefährlichen Maschinen bedienen und keine rechtlich bindenden Verträge oder wichtigen Entscheidungen treffen.",
      "Kein Alkohol und keine zusätzlichen Beruhigungs- oder Schlafmittel am Untersuchungstag einnehmen.",
      "Kostaufbau: Beginnen Sie nach Abklingen der Rachenbetäubung (ca. 1-2 Std.) zunächst mit stillem Wasser und leichter Schonkost.",
    ],
    y
  );

  y = drawSectionHeading(doc, "Wann Sie sofort ärztliche Hilfe kontaktieren müssen (Praxis oder Notruf 112)", y + 2);
  y = drawBulletList(
    doc,
    [
      "Starke oder zunehmende Bauch- bzw. Brustschmerzen, harter Bauch, Fieber oder Schüttelfrost.",
      "Anhaltendes Erbrechen, Kreislaufprobleme oder Blutabgang über den Stuhl / beim Erbrechen.",
    ],
    y
  );

  y = drawSectionHeading(doc, "Bestätigung & Abholperson", y + 2);
  y = drawCheckbox(doc, "Ich habe die Hinweise verstanden; eine volljährige Begleitperson holt mich in der Praxis ab.", 16, y);
  drawInputField(doc, "Name und Mobilnummer Ihrer Begleitperson", 16, y + 4, 178, 8);

  drawFooter(doc, true);
}

/* ============================================================================
 * 5. PNEUMOLOGIE (3)
 * ========================================================================== */

function renderAtemwegsFragebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termindatum");

  y = drawSectionHeading(doc, "1. Atemwegssymptome (Zutreffendes bitte ankreuzen)", y);
  const col1 = [
    "Atemnot bei körperlicher Belastung",
    "Atemnot in Ruhe / nachts im Liegen",
    "Trockener Reizhusten (länger als 3 Wochen)",
    "Husten mit Auswurf (weiß / gelb-grün)",
  ];
  const col2 = [
    "Pfeifende / brummende Atmung (Giemen)",
    "Brustenge oder Druckgefühl beim Atmen",
    "Heiserkeit / Räusperzwang",
    "Schnarchen / Tagesmüdigkeit / Atemaussetzer",
  ];
  let y1 = y;
  for (const s of col1) y1 = drawCheckbox(doc, s, 16, y1, 88);
  let y2 = y;
  for (const s of col2) y2 = drawCheckbox(doc, s, 108, y2, 86);
  y = Math.max(y1, y2) + 3;

  y = drawSectionHeading(doc, "2. Auslöser, Allergien & Umweltfaktoren", y);
  drawCheckbox(doc, "Pollen / Gräser / Bäume", 16, y, 56);
  drawCheckbox(doc, "Hausstaubmilben", 75, y, 50);
  drawCheckbox(doc, "Tierhaare / Schimmelpilze", 130, y, 64);
  y += 7;
  drawCheckbox(doc, "Kalte Luft / Nebel / Sport", 16, y, 56);
  drawCheckbox(doc, "Berufliche Stäube / Dämpfe / Gase", 75, y, 118);
  y += 10;

  y = drawSectionHeading(doc, "3. Rauchgewohnheiten & Vortherapie", y);
  drawCheckbox(doc, "Nieraucher(in)", 16, y, 42);
  drawCheckbox(doc, "Ex-Raucher(in)", 62, y, 44);
  drawCheckbox(doc, "Aktiver Raucher / E-Zigarette", 110, y, 84);
  y += 10.5;
  drawInputField(doc, "Falls Ex-Raucher/Raucher: Zeitraum & ca. Zigaretten pro Tag", 16, y, 178, 8);
  y += 13;
  drawInputField(doc, "Welche Inhalationssprays oder Allergietabletten nutzen Sie aktuell?", 16, y, 178, 12);

  drawFooter(doc, true);
}

function renderLufuHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termin / Uhrzeit");

  y = drawSectionHeading(doc, "1. Pause von Inhalationssprays vor der Lungenfunktionsprüfung", y);
  y = drawInfoCard(
    doc,
    y,
    "Warum ist eine Inhalator-Pause wichtig?",
    "Um die echte, unbeeinflusste Lungenfunktion (Spirometrie / Bodyplethysmographie) messen und ggf. einen Bronchospasmolysetest durchführen zu können, sollten atemwegserweiternde Sprays vorher pausiert werden.",
    "warn"
  );

  y = drawBulletList(
    doc,
    [
      "Kurzwirksame Notfallsprays (z.B. Salbutamol, Sultanol, Berodual): mindestens 4-6 Stunden vor dem Termin pausieren.",
      "Langwirksame Bronchodilatatoren (z.B. Formoterol, Salmeterol, Tiotropium / Spiriva): i.d.R. 12-24 Stunden vor dem Termin pausieren (nur nach ärztlicher Absprache).",
      "Wichtig: Bei akuter Atemnot dürfen Sie Ihr Notfallspray selbstverständlich jederzeit anwenden - bitte teilen Sie uns die Uhrzeit der Einnahme bei der Anmeldung mit!",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Weitere Vorbereitung am Untersuchungstag", y + 2);
  y = drawBulletList(
    doc,
    [
      "Bitte mindestens 2 Stunden vor der Messung nicht rauchen (auch keine E-Zigarette).",
      "Vor der Untersuchung keine sehr üppige Mahlzeit einnehmen und keine eng sitzende Kleidung / enge Gürtel tragen.",
      "Bringen Sie alle Ihre derzeit verwendeten Inhalationsgeräte bitte zum Termin mit, damit wir bei Bedarf die Anwendung überprüfen können.",
      "Bitte teilen Sie uns vorab mit, falls kürzlich eine Augen-, Brust- oder Bauchoperation stattfand.",
    ],
    y
  );

  drawFooter(doc, false);
}

function renderInhalationsgeraeteAnleitung(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Verordnetes Gerät");

  y = drawSectionHeading(doc, "1. Dosieraerosol (Spray-Inhalator)", y);
  y = drawBulletList(
    doc,
    [
      "Schutzkappe abnehmen, Spray vor Gebrauch kräftig schütteln und senkrecht halten (Mundstück unten).",
      "Tief und ruhig ausatmen (nicht in das Gerät hinein!).",
      "Mundstück fest mit den Lippen umschließen; zu Beginn eines langsamen, tiefen Einatmens den Sprühstoß auslösen.",
      "Atem für 5-10 Sekunden anhalten, danach ruhig über die Nase oder gespitzte Lippen ausatmen.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Pulverinhalator (z.B. Turbohaler, Diskus, Breezhaler, Ellipta)", y + 2);
  y = drawBulletList(
    doc,
    [
      "Dosis genau nach Geräteanleitung laden / aktivieren. Niemals vor der Inhalation in das Mundstück pusten (Feuchtigkeit verklumpt das Pulver!).",
      "Vor dem Ansetzen tief und vollständig ausatmen.",
      "Mundstück fest umschließen und kräftig, zügig und tief einatmen (nicht langsam wie beim Spray).",
      "Atem ebenfalls 5-10 Sekunden anhalten und anschließend ruhig ausatmen.",
    ],
    y
  );

  y = drawInfoCard(
    doc,
    y + 2,
    "Wichtig bei kortisonhaltigen Inhalatoren (ICS)",
    "Nach jeder Inhalation mit einem kortisonhaltigen Präparat bitte sofort den Mund gründlich mit Wasser ausspülen (ausspucken) oder etwas essen / Zähne putzen. So vermeiden Sie Heiserkeit und Pilzbeläge im Mund (Mundsoor).",
    "warn"
  );

  drawFooter(doc, false);
}

/* ============================================================================
 * 6. NEUROLOGIE (4)
 * ========================================================================== */

function renderKopfschmerztagebuch(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Behandelnder Neurologe");

  y = drawSectionHeading(doc, "Kopfschmerz-Dokumentation (Schmerzskala 1 = leicht bis 10 = unerträglich)", y);

  // Sum: 28 + 18 + 18 + 38 + 38 + 38 = 178 mm
  const cols: TableCol[] = [
    { title: "Datum / Zeit", w: 28 },
    { title: "Dauer (Std.)", w: 18 },
    { title: "Stärke 1-10", w: 18 },
    { title: "Schmerzart / Ort", w: 38 },
    { title: "Begleitsymptome", w: 38 },
    { title: "Medikament & Wirkung", w: 38 },
  ];

  y = drawTable(doc, cols, 14, y, 9.5);

  drawInfoCard(
    doc,
    y,
    "Ausfüllhilfe",
    "Notieren Sie bei Schmerzart/Ort z.B. 'pochend, einseitig rechts' oder 'drückend, beidseitig'; bei Begleitsymptomen z.B. Übelkeit, Licht-/Lärmempfindlichkeit oder Sehstörungen (Aura).",
    "neutral"
  );

  drawFooter(doc, false);
}

function renderAnfallstagebuch(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Aktuelle Medikation");

  y = drawSectionHeading(doc, "Protokoll epileptischer Anfälle & unklarer Bewusstseinsstörungen", y);

  // Sum: 28 + 18 + 32 + 36 + 32 + 32 = 178 mm
  const cols: TableCol[] = [
    { title: "Datum / Zeit", w: 28 },
    { title: "Dauer", w: 18 },
    { title: "Vorgefühl / Auslöser", w: 32 },
    { title: "Ablauf (Zuckungen, Blick)", w: 36 },
    { title: "Bewusstsein / Sturz", w: 32 },
    { title: "Notfallmed. / Danach", w: 32 },
  ];

  y = drawTable(doc, cols, 12, y, 10.5);

  drawInfoCard(
    doc,
    y,
    "Wichtige Hinweise für Angehörige und Beobachter",
    "Bei einem Anfall Ruhe bewahren, auf die Uhr schauen (Dauer), Gegenstände aus dem Umfeld entfernen, nichts in den Mund schieben und nach dem Anfall in die stabile Seitenlage bringen. Bei Anfallsdauer > 5 Minuten oder Serienanfällen sofort Notruf 112 wählen.",
    "warn"
  );

  drawFooter(doc, false);
}

function renderNeurologieFragebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termindatum");

  y = drawSectionHeading(doc, "1. Neurologische Beschwerden (Zutreffendes bitte ankreuzen)", y);
  const col1 = [
    "Kopfschmerzen / Migräne",
    "Schwindel / Gleichgewichtsstörung",
    "Taubheitsgefühle / Kribbeln (Parästhesien)",
    "Muskelschwäche / Lähmungserscheinungen",
    "Muskelkrämpfe oder -zuckungen",
  ];
  const col2 = [
    "Zittern (Tremor) / Bewegungsstörung",
    "Gangunsicherheit / häufige Stürze",
    "Sehstörungen (Doppelbilder, Ausfälle)",
    "Sprach- oder Wortfindungsstörungen",
    "Gedächtnis- oder Konzentrationsstörungen",
  ];
  let y1 = y;
  for (const n of col1) y1 = drawCheckbox(doc, n, 16, y1, 88);
  let y2 = y;
  for (const n of col2) y2 = drawCheckbox(doc, n, 108, y2, 86);
  y = Math.max(y1, y2) + 3;

  y = drawSectionHeading(doc, "2. Zeitlicher Verlauf & Lokalisation", y);
  drawCheckbox(doc, "Plötzlicher Beginn", 16, y, 50);
  drawCheckbox(doc, "Schleichend zunehmend", 70, y, 58);
  drawCheckbox(doc, "Anfallsweise / wiederkehrend", 132, y, 62);
  y += 7;
  drawCheckbox(doc, "Überwiegend rechts", 16, y, 50);
  drawCheckbox(doc, "Überwiegend links", 70, y, 50);
  drawCheckbox(doc, "Beidseitig / wechselnd", 132, y, 62);
  y += 11;

  y = drawSectionHeading(doc, "3. Vorbefunde & Beschreibung", y);
  y = drawCheckbox(doc, "Aktuelle MRT- oder CT-Bilder (Kopf / Wirbelsäule) auf CD bzw. mit Befund liegen vor.", 16, y);
  drawInputField(doc, "Beginn, Verlauf und besondere Auslöser Ihrer Beschwerden:", 16, y + 4, 178, 22);

  drawFooter(doc, true);
}

function renderElektrophysiologieHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Termin / Uhrzeit");

  y = drawSectionHeading(doc, "1. Vorbereitung auf ein EEG (Hirnstrommessung)", y);
  y = drawBulletList(
    doc,
    [
      "Bitte waschen Sie Ihre Haare am Vorabend oder Morgen der Untersuchung gründlich mit normalem Shampoo.",
      "Verwenden Sie am Untersuchungstag KEIN Haarspray, Haargel, Haarwachs, Schaumfestiger oder Haaröl (verschlechtert die Leitfähigkeit der Elektroden).",
      "Entfernen Sie nach Möglichkeit Haarnadeln, Zopfgummis und Ohrringe vor der Messung.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Vorbereitung auf NLG / EMG / Evozierte Potenziale", y + 2);
  y = drawBulletList(
    doc,
    [
      "Cremen Sie Arme, Hände, Beine und Füße am Untersuchungstag bitte NICHT mit Bodylotion, Salben oder Öl ein.",
      "Achten Sie insbesondere im Winter auf warme Hände und Füße (kalte Haut verfälscht die Nervenleitgeschwindigkeit).",
      "Tragen Sie bequeme, lockere Kleidung, die sich leicht bis über Ellenbogen bzw. Knie hochschieben lässt.",
    ],
    y
  );

  y = drawInfoCard(
    doc,
    y + 2,
    "Wichtiger Hinweis vor einer EMG-Untersuchung (Nadel-Elektromyographie)",
    "Falls Sie blutverdünnende Medikamente einnehmen (z.B. Marcumar, Eliquis, Xarelto, Lixiana, Clopidogrel) oder einen Herzschrittmacher / Defibrillator tragen, informieren Sie unser Team bitte unbedingt vor Beginn der Messung!",
    "warn"
  );

  drawFooter(doc, false);
}

/* ============================================================================
 * 7. ENDOKRINOLOGIE (3)
 * ========================================================================== */

function renderHormonFragebogen(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Größe / Gewicht");

  y = drawSectionHeading(doc, "1. Hormon- und Stoffwechsel-Symptome (bitte ankreuzen)", y);
  const col1 = [
    "Ausgeprägte Müdigkeit / Antriebslosigkeit",
    "Innere Unruhe, Nervosität oder Herzrasen",
    "Starkes Frieren / Kälteempfindlichkeit",
    "Vermehrtes Schwitzen / Hitzeintoleranz",
    "Ungewollte Gewichtszu- oder -abnahme",
  ];
  const col2 = [
    "Haarausfall, trockene Haut oder brüchige Nägel",
    "Starker Durst / häufiges Wasserlassen",
    "Kloß- oder Druckgefühl am Hals (Schilddrüse)",
    "Zyklus-, Fruchtbarkeits- oder Libidostörungen",
    "Knochen-, Gelenk- oder Muskelschmerzen",
  ];
  let y1 = y;
  for (const h of col1) y1 = drawCheckbox(doc, h, 16, y1, 88);
  let y2 = y;
  for (const h of col2) y2 = drawCheckbox(doc, h, 108, y2, 86);
  y = Math.max(y1, y2) + 3;

  y = drawSectionHeading(doc, "2. Familiäre Belastung & bestehende Diagnosen", y);
  drawCheckbox(doc, "Schilddrüsenerkrankung in der Familie", 16, y, 86);
  drawCheckbox(doc, "Diabetes mellitus in der Familie", 108, y, 86);
  y += 7;
  drawCheckbox(doc, "Osteoporose / häufige Knochenbrüche", 16, y, 86);
  drawCheckbox(doc, "Hypophysen- oder Nebennierenerkrankung", 108, y, 86);
  y += 10.5;

  drawInputField(doc, "Gewichtsveränderung in den letzten 12 Monaten (ca. kg) & Hauptanliegen für das Gespräch:", 16, y, 178, 22);

  drawFooter(doc, true);
}

function renderHormontherapieUebersicht(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Stand / Datum");

  y = drawSectionHeading(doc, "Chronologische Übersicht früherer und aktueller Hormonbehandlungen", y);

  // Sum: 32 + 46 + 24 + 36 + 40 = 178 mm
  const cols: TableCol[] = [
    { title: "Zeitraum (von-bis)", w: 32 },
    { title: "Präparat / Wirkstoff", w: 46 },
    { title: "Dosis", w: 24 },
    { title: "Grund / Diagnose", w: 36 },
    { title: "Verträglichkeit / Wechselgrund", w: 40 },
  ];

  y = drawTable(doc, cols, 10, y, 11.5);

  drawInfoCard(
    doc,
    y,
    "Bitte zum Termin mitbringen",
    "Falls vorhanden, bringen Sie bitte ältere Schilddrüsen- oder Hormon-Laborwerte, Ultraschallberichte sowie Ergebnisse früherer Szintigraphien oder Knochendichtemessungen (DXA) mit.",
    "neutral"
  );

  drawFooter(doc, false);
}

function renderFunktionstestsHinweise(doc: jsPDF, startY: number) {
  let y = drawPatientStrip(doc, startY, "Testtermin / Uhrzeit");

  y = drawSectionHeading(doc, "1. Vorbereitung auf hormonelle Funktionstests (z.B. oGTT, ACTH-, Hemmtest)", y);
  y = drawBulletList(
    doc,
    [
      "Nüchternzeit: Bitte bleiben Sie am Vorabend ab 22:00 Uhr (ca. 8-12 Stunden vor Testbeginn) strikt nüchtern.",
      "Erlaubt vor dem Test ist ausschließlich stilles Wasser in moderater Menge - kein Kaffee, kein Tee, kein Saft, kein Kaugummi und kein Nikotin.",
      "Vermeiden Sie am Morgen vor dem Test starke körperliche Anstrengung (z.B. Joggen oder schnelles Radfahren zur Praxis).",
      "Planen Sie ausreichend Zeit ein (je nach Test ca. 1 bis 3 Stunden mit wiederholten Blutentnahmen) - bringen Sie gern etwas zu lesen mit.",
    ],
    y
  );

  y = drawSectionHeading(doc, "2. Hinweise zu Medikamenten vor Hormontests", y + 2);
  y = drawInfoCard(
    doc,
    y,
    "Einnahme am Testmorgen nur nach Praxisanweisung",
    "Schilddrüsenhormone (L-Thyroxin), Kortisonpräparate, Östrogene/Pille sowie Biotin-Nahrungsergänzungsmittel können Testergebnisse beeinflussen. Bitte nehmen Sie diese am Testmorgen nur nach ausdrücklicher Rücksprache mit unserem Team ein.",
    "warn"
  );

  y = drawSectionHeading(doc, "3. Praxisvorgaben für Ihren konkreten Test", y + 2);
  drawCheckbox(doc, "Oraler Glukosetoleranztest (oGTT)", 16, y, 64);
  drawCheckbox(doc, "ACTH- / Synacthen-Test", 84, y, 52);
  drawCheckbox(doc, "Dexamethason-Hemmtest", 140, y, 54);
  drawInputField(doc, "Spezielle Vorbereitungshinweise / Einnahmezeiten (vom Praxisteam ausgefüllt):", 16, y + 10, 178, 16);

  drawFooter(doc, false);
}

/* ============================================================================
 * DISPATCHER & DOWNLOAD HELPER
 * ========================================================================== */

/**
 * Generates a tailored, printable A4 medical PDF for any of the 26 document items.
 */
export function generateMedicalPdf(item: DownloadItem, _locale: Locale = "de"): Blob {
  const canonical = resolveCanonicalItem(item);

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const startY = drawHeader(
    doc,
    canonical.title,
    canonical.badge || canonical.categoryLabel
  );

  switch (canonical.id) {
    // 1. Allgemeine Unterlagen
    case "aufnahmebogen":
      renderAufnahmebogen(doc, startY);
      break;
    case "anamnesebogen":
      renderAnamnesebogen(doc, startY);
      break;
    case "medikamentenplan-vorlage":
      renderMedikamentenplan(doc, startY);
      break;
    case "datenschutzinformationen":
      renderDatenschutzinformationen(doc, startY);
      break;
    case "befunduebermittlung-formular":
      renderBefunduebermittlung(doc, startY);
      break;
    case "terminvorbereitung-hinweise":
      renderTerminvorbereitung(doc, startY);
      break;

    // 2. Allgemeinmedizin
    case "blutdrucktagebuch":
      renderBlutdrucktagebuch(doc, startY);
      break;
    case "vorsorge-checkliste":
      renderVorsorgeCheckliste(doc, startY);
      break;
    case "impfberatung-vorbereitung":
      renderImpfberatungVorbereitung(doc, startY);
      break;

    // 3. Kardiologie
    case "herz-kreislauf-fragebogen":
      renderHerzKreislaufFragebogen(doc, startY);
      break;
    case "langzeit-ekg-blutdruck-hinweise":
      renderLangzeitEkgBlutdruckHinweise(doc, startY);
      break;
    case "belastungstest-hinweise":
      renderBelastungstestHinweise(doc, startY);
      break;

    // 4. Gastroenterologie
    case "verdauungs-fragebogen":
      renderVerdauungsFragebogen(doc, startY);
      break;
    case "endoskopie-vorbereitung":
      renderEndoskopieVorbereitung(doc, startY);
      break;
    case "medikamenteneinnahme-gastro":
      renderMedikamenteneinnahmeGastro(doc, startY);
      break;
    case "nach-sedierung-hinweise":
      renderNachSedierungHinweise(doc, startY);
      break;

    // 5. Pneumologie
    case "atemwegs-fragebogen":
      renderAtemwegsFragebogen(doc, startY);
      break;
    case "lufu-hinweise":
      renderLufuHinweise(doc, startY);
      break;
    case "inhalationsgeraete-anleitung":
      renderInhalationsgeraeteAnleitung(doc, startY);
      break;

    // 6. Neurologie
    case "kopfschmerztagebuch":
      renderKopfschmerztagebuch(doc, startY);
      break;
    case "anfallstagebuch":
      renderAnfallstagebuch(doc, startY);
      break;
    case "neurologie-fragebogen":
      renderNeurologieFragebogen(doc, startY);
      break;
    case "elektrophysiologie-hinweise":
      renderElektrophysiologieHinweise(doc, startY);
      break;

    // 7. Endokrinologie
    case "hormon-fragebogen":
      renderHormonFragebogen(doc, startY);
      break;
    case "hormontherapie-uebersicht":
      renderHormontherapieUebersicht(doc, startY);
      break;
    case "funktionstests-hinweise":
      renderFunktionstestsHinweise(doc, startY);
      break;

    default:
      renderTerminvorbereitung(doc, startY);
      break;
  }

  return doc.output("blob");
}

/**
 * Generates and triggers browser download for a medical PDF item.
 */
export function triggerMedicalPdfDownload(
  item: DownloadItem,
  locale: Locale = "de"
): void {
  const blob = generateMedicalPdf(item, locale);
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${item.id}-nabiota-mvz.pdf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
