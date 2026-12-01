package com.example.grievance.service;

import com.example.grievance.dto.EarlyWarningResponse;
import com.example.grievance.dto.EarlyWarningResponse.Alert;
import com.example.grievance.dto.EarlyWarningResponse.Mode;
import com.example.grievance.repository.ComplaintRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.stream.IntStream;

@Slf4j
@Service
public class EarlyWarningService {
    private static final int WEEK_DAYS = 7;
    private static final int HISTORY_DAYS = 28;
    private static final int EXPORT_DAYS = 365;
    private static final double SCORE_THRESHOLD = 0.65;

    private final ComplaintRepository complaints;
    private final RestClient modelClient;

    public EarlyWarningService(ComplaintRepository complaints, RestClient.Builder clientBuilder,
                               @Value("${ai.service.url:http://localhost:5000}") String serviceUrl) {
        this.complaints = complaints;
        var requestFactory = new SimpleClientHttpRequestFactory();
        requestFactory.setConnectTimeout(1500);
        requestFactory.setReadTimeout(3000);
        this.modelClient = clientBuilder.clone().baseUrl(serviceUrl).requestFactory(requestFactory).build();
    }

    public EarlyWarningResponse getWarnings() {
        LocalDate today = LocalDate.now();
        LocalDate start = today.minusDays(HISTORY_DAYS);
        LocalDate forecastThrough = today.plusDays(WEEK_DAYS - 1);
        var firstReport = complaints.findFirstReportTime();
        if (firstReport == null || firstReport.toLocalDate().isAfter(start)) {
            return new EarlyWarningResponse(today, forecastThrough, Mode.INSUFFICIENT_HISTORY, 0, List.of());
        }

        var totals = new LinkedHashMap<Group, long[]>();
        for (var day : complaints.countReportsByDay(start.atStartOfDay(), today.atStartOfDay())) {
            var group = new Group(day.getDistrictId(), day.getDistrictName(), day.getCategoryId(), day.getCategoryName());
            int week = (int) ChronoUnit.DAYS.between(start, day.getReportDate()) / WEEK_DAYS;
            totals.computeIfAbsent(group, ignored -> new long[4])[week] += day.getReportCount();
        }
        if (totals.isEmpty()) {
            return new EarlyWarningResponse(today, forecastThrough, Mode.NO_ACTIVITY, 0, List.of());
        }

        var groups = List.copyOf(totals.keySet());
        var scores = predict(List.copyOf(totals.values()));
        Mode mode = scores == null ? Mode.RECENT_SPIKE : Mode.XGBOOST;
        int baselineWeeks = scores == null ? 3 : 4;
        var alerts = IntStream.range(0, groups.size()).mapToObj(index -> {
            var group = groups.get(index);
            var counts = totals.get(group);
            long recent = counts[3];
            long baselineTotal = Arrays.stream(counts, 0, baselineWeeks).sum();
            double baseline = (double) baselineTotal / baselineWeeks;
            long divisor = 2L * baselineWeeks;
            long threshold = Math.max(3, (3 * baselineTotal + divisor - 1) / divisor);
            Double score = scores == null ? null : scores.get(index);
            return new Alert(group.districtId(), group.districtName(), group.categoryId(), group.categoryName(),
                    recent, baseline, threshold, score);
        }).filter(alert -> alert.modelScore() == null
                ? alert.recentReports() >= alert.surgeThreshold()
                : alert.modelScore() >= SCORE_THRESHOLD
        ).sorted(Comparator.comparingDouble((Alert alert) -> alert.modelScore() == null
                ? alert.recentReports() - alert.surgeThreshold()
                : alert.modelScore()).reversed()
                .thenComparing(Comparator.comparingLong(Alert::recentReports).reversed())
                .thenComparing(Alert::districtName).thenComparing(Alert::categoryName)
        ).toList();

        return new EarlyWarningResponse(today, forecastThrough, mode, groups.size(), alerts);
    }

    public String exportDailyCounts() {
        var csv = new StringBuilder("window_start,window_end,date,district_id,category_id,count\n");
        var firstReport = complaints.findFirstReportTime();
        if (firstReport == null) {
            return csv.toString();
        }
        LocalDate end = LocalDate.now();
        LocalDate start = end.minusDays(EXPORT_DAYS);
        if (firstReport.toLocalDate().isAfter(start)) {
            start = firstReport.toLocalDate();
        }

        var days = complaints.countReportsByDay(start.atStartOfDay(), end.atStartOfDay());
        for (var day : days) {
            csv.append(start).append(',').append(end).append(',').append(day.getReportDate()).append(',')
                    .append(day.getDistrictId()).append(',').append(day.getCategoryId()).append(',')
                    .append(day.getReportCount()).append('\n');
        }
        return csv.toString();
    }

    private List<Double> predict(List<long[]> weeklyCounts) {
        try {
            var response = modelClient.post().uri("/early-warning/predict")
                    .body(new ModelRequest(weeklyCounts)).retrieve().body(ModelResponse.class);
            if (response != null && response.scores() != null && response.scores().size() == weeklyCounts.size()
                    && response.scores().stream().allMatch(score -> score != null
                            && Double.isFinite(score) && score >= 0 && score <= 1)) {
                return response.scores();
            }
            log.warn("Early warning model returned invalid scores");
        } catch (RestClientException error) {
            log.debug("Early warning model unavailable: {}", error.getMessage());
        }
        return null;
    }

    private record Group(Long districtId, String districtName, Long categoryId, String categoryName) {}
    private record ModelRequest(List<long[]> weeklyCounts) {}
    private record ModelResponse(List<Double> scores) {}
}
