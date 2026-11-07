package com.ieltsaitutor.research;

/**
 * Agreement statistics for ordinal IELTS-style bands.
 * Empty inputs return {@code null} for correlations and kappa, and {@code 0} for MAE and RMSE.
 * A single pair returns {@code null} for Pearson and Spearman. Quadratic weighted kappa returns
 * {@code 1} when that single pair falls in the same band after rounding, and {@code 0} when it does not.
 * Spearman returns {@code 1} when the average-rank vectors are identical, including an all-tied series.
 */
public final class ResearchMetrics {
    static final int BAND_BINS = 19;

    private ResearchMetrics() {}

    public static Double pearson(double[] x, double[] y) {
        if (!paired(x, y) || x.length < 2) return null;
        double meanX = mean(x);
        double meanY = mean(y);
        double numerator = 0;
        double squareX = 0;
        double squareY = 0;
        for (int i = 0; i < x.length; i++) {
            double dx = x[i] - meanX;
            double dy = y[i] - meanY;
            numerator += dx * dy;
            squareX += dx * dx;
            squareY += dy * dy;
        }
        if (squareX == 0 || squareY == 0) return null;
        return numerator / Math.sqrt(squareX * squareY);
    }

    public static Double spearman(double[] x, double[] y) {
        if (!paired(x, y) || x.length < 2) return null;
        double[] rankX = averageRanks(x);
        double[] rankY = averageRanks(y);
        boolean identical = true;
        for (int i = 0; i < rankX.length; i++) {
            if (Double.compare(rankX[i], rankY[i]) != 0) {
                identical = false;
                break;
            }
        }
        if (identical) return 1.0;
        return pearson(rankX, rankY);
    }

    public static Double mae(double[] x, double[] y) {
        if (!paired(x, y)) return null;
        if (x.length == 0) return 0.0;
        double total = 0;
        for (int i = 0; i < x.length; i++) total += Math.abs(x[i] - y[i]);
        return total / x.length;
    }

    public static Double rmse(double[] x, double[] y) {
        if (!paired(x, y)) return null;
        if (x.length == 0) return 0.0;
        double total = 0;
        for (int i = 0; i < x.length; i++) {
            double error = x[i] - y[i];
            total += error * error;
        }
        return Math.sqrt(total / x.length);
    }

    /**
     * Quadratic weighted kappa on bands 0.0, 0.5, …, 9.0.
     * Each score is rounded to the nearest 0.5 before it is placed in one of 19 bins.
     * Perfect agreement, including every score landing in one shared bin, returns {@code 1}.
     */
    public static Double quadraticWeightedKappa(double[] x, double[] y) {
        if (!paired(x, y)) return null;
        if (x.length == 0) return null;
        int bins = BAND_BINS;
        double[][] observed = new double[bins][bins];
        for (int i = 0; i < x.length; i++) {
            observed[bandBin(x[i])][bandBin(y[i])]++;
        }
        double[] row = new double[bins];
        double[] column = new double[bins];
        for (int i = 0; i < bins; i++) {
            for (int j = 0; j < bins; j++) {
                row[i] += observed[i][j];
                column[j] += observed[i][j];
            }
        }
        double numerator = 0;
        double denominator = 0;
        double norm = (bins - 1.0) * (bins - 1.0);
        for (int i = 0; i < bins; i++) {
            for (int j = 0; j < bins; j++) {
                double weight = ((i - j) * (i - j)) / norm;
                double expected = row[i] * column[j] / x.length;
                numerator += weight * observed[i][j];
                denominator += weight * expected;
            }
        }
        if (denominator == 0) return numerator == 0 ? 1.0 : null;
        return 1.0 - (numerator / denominator);
    }

    static int bandBin(double score) {
        if (!Double.isFinite(score)) return 0;
        double rounded = Math.round(score * 2.0) / 2.0;
        int bin = (int) Math.round(rounded * 2.0);
        if (bin < 0) return 0;
        if (bin > BAND_BINS - 1) return BAND_BINS - 1;
        return bin;
    }

    private static boolean paired(double[] x, double[] y) {
        if (x == null || y == null || x.length != y.length) return false;
        for (double value : x) if (!Double.isFinite(value)) return false;
        for (double value : y) if (!Double.isFinite(value)) return false;
        return true;
    }

    private static double mean(double[] values) {
        double total = 0;
        for (double value : values) total += value;
        return total / values.length;
    }

    static double[] averageRanks(double[] values) {
        Integer[] order = new Integer[values.length];
        for (int i = 0; i < values.length; i++) order[i] = i;
        java.util.Arrays.sort(order, (left, right) -> Double.compare(values[left], values[right]));
        double[] ranks = new double[values.length];
        int index = 0;
        while (index < order.length) {
            int end = index;
            while (end + 1 < order.length && Double.compare(values[order[end + 1]], values[order[index]]) == 0) {
                end++;
            }
            double average = ((index + 1) + (end + 1)) / 2.0;
            for (int cursor = index; cursor <= end; cursor++) ranks[order[cursor]] = average;
            index = end + 1;
        }
        return ranks;
    }
}
