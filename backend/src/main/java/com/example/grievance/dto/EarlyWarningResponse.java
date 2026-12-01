package com.example.grievance.dto;

import java.time.LocalDate;
import java.util.List;

public record EarlyWarningResponse(
        LocalDate asOf,
        LocalDate forecastThrough,
        Mode mode,
        int groupsEvaluated,
        List<Alert> alerts
) {
    public enum Mode { XGBOOST, RECENT_SPIKE, INSUFFICIENT_HISTORY, NO_ACTIVITY }

    public record Alert(
            Long districtId, String districtName, Long categoryId, String categoryName,
            long recentReports, double baseline, long surgeThreshold, Double modelScore
    ) {}
}
