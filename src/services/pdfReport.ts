import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { ScanRecord, VulnerabilityFinding } from '../types/vexora';

export function generateVexoraPdfReport(
  scan: ScanRecord,
  findings: VulnerabilityFinding[],
  analystName: string,
  organization: string
): void {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Branded Midnight Navy Cover Header
  doc.setFillColor(6, 12, 28);
  doc.rect(0, 0, pageWidth, 44, 'F');

  // Electric Cyan Accent Bar
  doc.setFillColor(0, 240, 255);
  doc.rect(0, 44, pageWidth, 1.5, 'F');

  // Shield Vector Emblem in PDF Header
  doc.setDrawColor(0, 240, 255);
  doc.setLineWidth(0.7);
  doc.line(16, 12, 24, 15.5);
  doc.line(24, 15.5, 24, 23);
  doc.line(24, 23, 16, 30);
  doc.line(16, 30, 8, 23);
  doc.line(8, 23, 8, 15.5);
  doc.line(8, 15.5, 16, 12);
  doc.setDrawColor(167, 139, 250);
  doc.line(12.2, 18.5, 16, 25.5);
  doc.line(16, 25.5, 19.8, 18.5);

  // VEXORA Title & Tagline
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('VEXORA', 29, 20);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(125, 211, 252);
  doc.text('Intelligent Vulnerability Assessment & Security Monitoring Platform', 29, 26);
  doc.setTextColor(148, 163, 184);
  doc.setFontSize(8.5);
  doc.text('See the Risk. Secure the Future.', 29, 31.5);

  // Report Metadata Badge (Top Right)
  doc.setTextColor(0, 240, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text(`REPORT ID: ${scan.id}`, pageWidth - 14, 19, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(203, 213, 225);
  doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth - 14, 25, { align: 'right' });
  doc.text(`Analyst: ${analystName}`, pageWidth - 14, 30.5, { align: 'right' });

  let cursorY = 54;

  // Section 1: Assessment Overview
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('1. Assessment Overview', 14, cursorY);
  cursorY += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const overviewText = doc.splitTextToSize(
    `This vulnerability assessment report documents the non-invasive security posture analysis conducted by ${organization} using VEXORA (${scan.engineMode}). All inspections were executed within authorized assessment boundaries covering HTTP security headers, SSL/TLS configuration, software version banners, web misconfigurations, and safe local service port checks.`,
    pageWidth - 28
  );
  doc.text(overviewText, 14, cursorY);
  cursorY += overviewText.length * 4.6 + 6;

  // Section 2: Scan Details Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('2. Scan Details', 14, cursorY);
  cursorY += 3;

  autoTable(doc, {
    startY: cursorY,
    theme: 'grid',
    headStyles: { fillColor: [11, 18, 36], textColor: [0, 240, 255], fontStyle: 'bold', fontSize: 9 },
    styles: { fontSize: 8.8, cellPadding: 3, textColor: [30, 41, 59] },
    columnStyles: { 0: { fontStyle: 'bold', cellWidth: 46, fillColor: [241, 245, 249] } },
    body: [
      ['Scan Identifier', scan.id],
      ['Target Environment', `${scan.target} (${scan.environmentType})`],
      ['Scan Profile', scan.scanType],
      ['Assessment Date', new Date(scan.scanDate).toLocaleString()],
      ['Execution Status', `${scan.status} (${(scan.durationMs / 1000).toFixed(2)}s)`],
      ['Security Posture Score', `${scan.checkSummary.postureScore} / 100`],
      ['TLS Inspection', `${scan.checkSummary.tlsStatus}${scan.checkSummary.tlsProtocol ? ` (${scan.checkSummary.tlsProtocol})` : ''}`],
      ['Open Lab Ports', scan.checkSummary.openLabPorts.length > 0 ? scan.checkSummary.openLabPorts.join(', ') : 'None observed'],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 9;

  // Section 3: Severity Classification
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('3. Severity Classification Summary', 14, cursorY);
  cursorY += 3;

  const openCount = findings.filter((f) => f.status !== 'Resolved').length;
  const resolvedCount = findings.filter((f) => f.status === 'Resolved').length;

  autoTable(doc, {
    startY: cursorY,
    theme: 'striped',
    headStyles: { fillColor: [11, 18, 36], textColor: [255, 255, 255], fontSize: 9 },
    styles: { fontSize: 9, cellPadding: 3, halign: 'center' },
    head: [['Critical', 'High', 'Medium', 'Low', 'Total Findings', 'Open / Active', 'Resolved']],
    body: [
      [
        String(scan.findingsCount.critical),
        String(scan.findingsCount.high),
        String(scan.findingsCount.medium),
        String(scan.findingsCount.low),
        String(findings.length),
        String(openCount),
        String(resolvedCount),
      ],
    ],
  });

  cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;

  // Section 4: Detected Vulnerabilities
  if (cursorY > pageHeight - 45) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('4. Detected Vulnerabilities & Remediation Guidance', 14, cursorY);
  cursorY += 3;

  if (findings.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text('No vulnerabilities were recorded for this scan.', 14, cursorY + 6);
    cursorY += 14;
  } else {
    autoTable(doc, {
      startY: cursorY,
      theme: 'grid',
      headStyles: { fillColor: [11, 18, 36], textColor: [0, 240, 255], fontSize: 8.5 },
      styles: { fontSize: 8, cellPadding: 2.8, valign: 'top', overflow: 'linebreak' },
      columnStyles: {
        0: { cellWidth: 20, fontStyle: 'bold' },
        1: { cellWidth: 42 },
        2: { cellWidth: 30 },
        3: { cellWidth: 46 },
        4: { cellWidth: 44 },
      },
      head: [['Severity', 'Vulnerability', 'Component / Status', 'Risk Explanation', 'Recommended Remediation']],
      body: findings.map((f) => [
        f.severity.toUpperCase(),
        `${f.title}\n(${f.id})`,
        `${f.affectedComponent}\nStatus: ${f.status}`,
        f.riskExplanation,
        f.recommendedRemediation,
      ]),
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 0) {
          const val = String(data.cell.raw);
          if (val === 'CRITICAL') data.cell.styles.textColor = [220, 38, 38];
          else if (val === 'HIGH') data.cell.styles.textColor = [234, 88, 12];
          else if (val === 'MEDIUM') data.cell.styles.textColor = [202, 138, 4];
          else data.cell.styles.textColor = [2, 132, 199];
        }
      },
    });

    cursorY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 10;
  }

  // Section 5: Overall Security Summary
  if (cursorY > pageHeight - 40) {
    doc.addPage();
    cursorY = 18;
  }

  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('5. Overall Security Summary', 14, cursorY);
  cursorY += 5;

  const postureLabel =
    scan.checkSummary.postureScore >= 85
      ? 'Strong'
      : scan.checkSummary.postureScore >= 65
        ? 'Moderate — Action Recommended'
        : 'Elevated Risk — Immediate Hardening Required';

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(
    `Overall Security Rating: ${postureLabel} (${scan.checkSummary.postureScore}/100). ` +
      `Prioritize resolving Critical and High findings first—specifically TLS protocol hardening, ` +
      `Content-Security-Policy enforcement, and Strict-Transport-Security headers. Re-run a VEXORA ` +
      `assessment after applying configuration changes to verify remediation.`,
    pageWidth - 28
  );
  doc.text(summaryLines, 14, cursorY);

  // Page Footer across all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setDrawColor(226, 232, 240);
    doc.line(14, pageHeight - 12, pageWidth - 14, pageHeight - 12);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `VEXORA Security Assessment Report • Confidential • ${scan.target}`,
      14,
      pageHeight - 7
    );
    doc.text(`Page ${i} of ${totalPages}`, pageWidth - 14, pageHeight - 7, { align: 'right' });
  }

  doc.save(`VEXORA-Report-${scan.id}.pdf`);
}
