/**
 * Document Template PDF Generator
 *
 * Converts rendered HTML documents to PDF using the browser's print API
 * (client-side) or a server-side headless renderer. Also handles uploading
 * the generated PDF to Supabase Storage.
 */

import type { SupabaseClient } from '@supabase/supabase-js';

const STORAGE_BUCKET = 'documents';

export interface PdfGenerationResult {
  success: boolean;
  fileUrl?: string;
  fileSize?: number;
  error?: string;
}

/**
 * Upload a PDF blob to Supabase Storage and update the output record.
 */
export async function uploadPdfToStorage(
  supabase: SupabaseClient,
  outputId: string,
  organizationId: string,
  pdfBlob: Blob,
  fileName: string,
): Promise<PdfGenerationResult> {
  const filePath = `${organizationId}/templates/${outputId}/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from(STORAGE_BUCKET)
    .upload(filePath, pdfBlob, {
      contentType: 'application/pdf',
      upsert: true,
    });

  if (uploadError) {
    return { success: false, error: `Upload failed: ${uploadError.message}` };
  }

  const { data: urlData } = supabase.storage
    .from(STORAGE_BUCKET)
    .getPublicUrl(filePath);

  const fileUrl = urlData.publicUrl;
  const fileSize = pdfBlob.size;

  // Update the output record with file info
  const { error: updateError } = await supabase
    .from('document_template_outputs')
    .update({
      file_url: fileUrl,
      file_size: fileSize,
    })
    .eq('id', outputId);

  if (updateError) {
    return { success: false, error: `Failed to update output record: ${updateError.message}` };
  }

  return { success: true, fileUrl, fileSize };
}

/**
 * Server-side PDF generation using HTML-to-PDF conversion.
 * This is a placeholder that returns the HTML for client-side rendering.
 * In production, integrate with a headless browser service (Puppeteer, Playwright)
 * or a PDF API (e.g., Gotenberg, html-pdf-node).
 */
export async function generatePdfFromHtml(
  html: string,
  _options?: { landscape?: boolean; format?: string },
): Promise<{ blob: Blob | null; error?: string }> {
  // Server-side PDF generation requires a headless browser or external service.
  // For now, we return the HTML as a blob that can be printed client-side.
  // Production implementation would use:
  //   - puppeteer/playwright for server-side rendering
  //   - @react-pdf/renderer for React-based PDF generation
  //   - External API like Gotenberg or DocRaptor

  try {
    const blob = new Blob([html], { type: 'text/html' });
    return { blob };
  } catch (err) {
    return { blob: null, error: String(err) };
  }
}

/**
 * Client-side helper: opens a print dialog for the rendered HTML.
 * This is the simplest PDF generation path — uses the browser's built-in
 * print-to-PDF functionality.
 */
export function openPrintDialog(html: string): void {
  const printWindow = window.open('', '_blank');
  if (!printWindow) return;

  printWindow.document.write(html);
  printWindow.document.close();

  // Wait for content to load before triggering print
  printWindow.onload = () => {
    printWindow.focus();
    printWindow.print();
  };
}
