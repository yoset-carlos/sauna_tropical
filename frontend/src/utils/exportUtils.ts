import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { format } from 'date-fns';

export interface PDFTableSection {
    title: string;
    columns: string[];
    rows: (string | number)[][];
    columnStyles?: { [key: string]: { halign?: 'left' | 'center' | 'right'; fontStyle?: 'normal' | 'bold' | 'italic' | 'bolditalic';[key: string]: unknown } | undefined };
}

export interface PDFExportOptions {
    title: string;
    subtitle?: string;
    sections: PDFTableSection[];
    filename: string;
    summary?: { label: string; value: string }[];
}

/**
 * Utility to format currency values safely, avoiding NaN
 */
export const formatCurrency = (value: number | string): string => {
    const num = parseFloat(String(value));
    if (isNaN(num)) return 'S/ 0.00';
    return `S/ ${num.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

export const exportToPDF = (options: PDFExportOptions) => {
    const { title, subtitle, sections, filename, summary } = options;
    const doc = new jsPDF({
        orientation: 'p',
        unit: 'mm',
        format: 'a4'
    });

    const pageWidth = doc.internal.pageSize.width;
    const margin = 14;

    // === NUEVO DISEÑO PROFESIONAL ===
    // Background Header - Emerald Gradient Effect
    doc.setFillColor(16, 185, 129); // Emerald-500
    doc.rect(0, 0, pageWidth, 60, 'F');

    // Darker overlay for depth
    doc.setFillColor(5, 150, 105); // Emerald-700
    doc.rect(0, 0, pageWidth, 15, 'F');

    // Company Name - Large and Bold
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(32);
    doc.setFont('helvetica', 'bold');
    doc.text('SAUNA TROPICAL', margin, 28);

    // Subtitle with icon effect
    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('REPORTE GERENCIAL FINANCIERO', margin, 42);

    // White separator line
    doc.setLineWidth(1);
    doc.setDrawColor(255, 255, 255);
    doc.line(margin, 48, margin + 100, 48);

    // Date & Context - Right aligned
    doc.setFontSize(9);
    doc.setTextColor(255, 255, 255);
    const now = new Date();
    doc.text(`Generado: ${format(now, 'dd/MM/yyyy HH:mm')}`, pageWidth - margin, 25, { align: 'right' });
    doc.text(`Reporte ID: ${Math.floor(Date.now() / 1000)}`, pageWidth - margin, 32, { align: 'right' });

    // --- Document Body ---
    doc.setTextColor(17, 24, 39); // Gray-900
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text(title, margin, 70);

    if (subtitle) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(107, 114, 128); // Gray-500
        doc.text(subtitle.toUpperCase(), margin, 77);
    }

    let currentY = subtitle ? 85 : 80;

    sections.forEach((section, index) => {
        if (index > 0) {
            currentY = (doc as typeof doc & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 15;
            if (currentY > 260) {
                doc.addPage();
                currentY = 20;
            }
        }

        // Section Title
        doc.setFillColor(249, 250, 251); // Gray-50
        doc.rect(margin, currentY - 5, pageWidth - margin * 2, 8, 'F');

        doc.setTextColor(31, 41, 55); // Gray-800
        doc.setFontSize(11);
        doc.setFont('helvetica', 'bold');
        doc.text(section.title.toUpperCase(), margin + 2, currentY);

        autoTable(doc, {
            head: [section.columns],
            body: section.rows,
            startY: currentY + 5,
            theme: 'plain', // Cleaner look
            styles: {
                fontSize: 9,
                cellPadding: 4,
                font: 'helvetica',
                textColor: [55, 65, 81], // Gray-700
                lineColor: [229, 231, 235], // Gray-200
                lineWidth: 0, // No vertical lines
            },
            headStyles: {
                fillColor: [16, 185, 129], // Emerald-500 background
                textColor: [255, 255, 255], // White text
                fontSize: 9,
                fontStyle: 'bold',
                halign: 'left',
                lineWidth: { bottom: 0.5 },
                lineColor: [5, 150, 105] // Emerald-700
            },
            bodyStyles: {
                lineWidth: { bottom: 0.1 },
                lineColor: [243, 244, 246]
            },
            alternateRowStyles: {
                fillColor: [255, 255, 255]
            },
            columnStyles: section.columnStyles as import('jspdf-autotable').UserOptions['columnStyles'],
            margin: { left: margin, right: margin }
        });
    });

    // --- Summary Box (Modern Clean) ---
    if (summary && summary.length > 0) {
        let finalY = (doc as typeof doc & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
        const boxHeight = (summary.length * 10) + 20;

        if (finalY + boxHeight > 280) {
            doc.addPage();
            finalY = 20;
        }

        // Minimalist container
        doc.setDrawColor(229, 231, 235); // Gray-200
        doc.setLineWidth(0.5);
        doc.roundedRect(margin, finalY, pageWidth - (margin * 2), boxHeight, 3, 3, 'S');

        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(17, 24, 39);
        doc.text('RESUMEN EJECUTIVO', margin + 8, finalY + 12);

        summary.forEach((item, idx) => {
            const yPos = finalY + 22 + (idx * 8);

            // Label
            doc.setFontSize(9);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(107, 114, 128); // Gray-500
            doc.text(item.label, margin + 8, yPos);

            // Dots leader
            doc.text('................................................................................', margin + 60, yPos);

            // Value
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(17, 24, 39); // Gray-900
            doc.text(item.value, pageWidth - margin - 8, yPos, { align: 'right' });
        });
    }

    // Footers
    const totalPages = doc.getNumberOfPages();
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(150);
        doc.text(`Sauna Tropical - Página ${i} de ${totalPages}`, pageWidth / 2, 285, { align: 'center' });
    }

    doc.save(`${filename}.pdf`);
};

export const exportToExcel = (data: object[], filename: string, sheetName: string = 'Reporte') => {
    try {
        const ws = XLSX.utils.json_to_sheet(data);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, sheetName);
        XLSX.writeFile(wb, `${filename}.xlsx`);
    } catch (error) {
        console.error('Error exporting to Excel:', error);
    }
};
