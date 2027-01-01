package com.ieltsaitutor.practice.khode;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;

import com.ieltsaitutor.practice.PracticeParagraph;
import com.ieltsaitutor.practice.PracticePassage;

final class KhoDePdfSupport {
    private KhoDePdfSupport() {}

    static String extractText(Path pdfPath, int startPage, int endPage) throws IOException {
        try (PDDocument doc = Loader.loadPDF(pdfPath.toFile())) {
            int maxPage = doc.getNumberOfPages();
            int from = Math.max(1, startPage);
            int to = Math.min(maxPage, endPage);
            if (from > to) return "";
            PDFTextStripper stripper = new PDFTextStripper();
            stripper.setStartPage(from);
            stripper.setEndPage(to);
            return stripper.getText(doc);
        }
    }

    static PracticePassage toPassage(String setId, String title, String rawPdfText) {
        String normalized = rawPdfText == null ? "" : rawPdfText.replace("\r\n", "\n").replace("\r", "\n");
        String[] blocks = normalized.split("\n\\s*\n+");
        List<String> merged = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        for (String raw : blocks) {
            String cleaned = raw.replaceAll("\\s+", " ").trim();
            if (cleaned.isEmpty()) continue;
            if (cleaned.matches("\\d{1,2}")) continue; // skip standalone page numbers
            if (cleaned.equalsIgnoreCase("BLANK PAGE")) continue;
            if (cleaned.startsWith("© Cambridge") || cleaned.startsWith("Page ")) continue;
            if (current.length() > 0 && current.length() + cleaned.length() < 480) {
                current.append(' ').append(cleaned);
            } else {
                if (current.length() > 0) merged.add(current.toString());
                current = new StringBuilder(cleaned);
            }
        }
        if (current.length() > 0) {
            merged.add(current.toString());
        }
        List<PracticeParagraph> paragraphs = new ArrayList<>();
        for (int i = 0; i < merged.size(); i++) {
            paragraphs.add(new PracticeParagraph(setId + "-p" + (i + 1), merged.get(i)));
        }
        return new PracticePassage(title, paragraphs);
    }
}
